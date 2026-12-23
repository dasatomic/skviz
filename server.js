#!/usr/bin/env node
// Skviz – kućni kviz za igru preko telefona u kućnoj mreži.
// Pokretanje:  node server.js   (ili: npm start)   – port se menja sa PORT=8080 node server.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { monitorEventLoopDelay } = require('perf_hooks');

const kvizovi = require('./lib/kvizovi');
const recnik = require('./lib/recnik');
const Soba = require('./lib/soba');
const predlozi = require('./lib/predlozi');
const telemetrija = require('./lib/telemetrija');
const upisi = require('./lib/upis');
const bonus = require('./lib/bonus');
const slikeBonus = require('./lib/slike-bonus');

const PORT = +process.env.PORT || 3000;
const JAVNO = path.join(__dirname, 'public');
const KVIZOVI = path.join(__dirname, 'kvizovi');
const PODACI = path.join(__dirname, 'podaci');
const SOBE_DAT = path.join(PODACI, 'sobe.json'); // sobe sačuvane pri gašenju (deploy), vraćaju se pri pokretanju
const MAKS_PAUZA = 10 * 60e3; // starije sačuvane sobe se ne vraćaju (server je dugo stajao – igrači su otišli)
const POKRENUT = Date.now();
// kašnjenje petlje događaja (koliko dugo je server bio zauzet jednim poslom) – u /api/zdravlje, od prethodnog upita
const petlja = monitorEventLoopDelay({ resolution: 10 });
petlja.enable();

const greske = kvizovi.ucitajSve();
greske.forEach((g) => console.warn('⚠ Greška u kvizu', g));
// predlozi iz urednika koji su ostali neposlati pri prethodnom gašenju idu na GitHub sada
predlozi.nastaviPoslove((id) => kvizovi.paket(id));
// pitanja objavljena bez restarta (`deploy/objavi.sh … --pitanja`) server pokupi najkasnije za 10 s
// (i odmah pri /api/kvizovi i „Pokreni“); sobe u toku zadržavaju već izabrana pitanja
setInterval(() => {
  const pre = kvizovi.svi();
  const g = kvizovi.ucitajSve();
  if (kvizovi.svi() === pre) return;
  const sve = Object.values(kvizovi.svi());
  console.log(`Kvizovi osveženi: ${sve.length} kvizova, ${sve.reduce((s, k) => s + k.pitanja.length, 0)} pitanja`);
  g.forEach((x) => console.warn('⚠ Greška u kvizu', x));
}, 10e3).unref();
const brojReci = recnik.ucitaj();

const sobe = new Map(); // kod -> Soba
Soba.zabelezi = telemetrija.dogadjaj;
// BEZ_PREUZIMANJA=1 (stres test, alati/opterecenje.js): slike za bonus igre se ne preuzimaju sa Commons-a unapred,
// a „Detalj“ odmah kreće – hiljade partija ne sme da zatrpa Wikimediju zahtevima
if (process.env.BEZ_PREUZIMANJA !== '1') {
  Soba.pripremiSliku = (q) => slikeBonus.pripremi(q).catch(() => {});
  Soba.pripremiDatoteku = (f) => slikeBonus.pripremiDatoteku(f).catch(() => {});
  // „Detalj“: runda kreće tek kad je slika preuzeta (Promise<putanja|null>); ima – da li je već u kešu
  Soba.pripremiDetalj = (id) => slikeBonus.detalj.pripremi(id).catch(() => null);
  Soba.imaDetalj = (id) => slikeBonus.detalj.ima(id);
}
telemetrija.pokreni(sobe);
const tokovi = new Map(); // kod -> Set<{res, id}>

const cekaci = new Map(); // kod -> Set<{res, id, tajmer}>  (long-polling, kad SSE ne prolazi – npr. Cloudflare tunel)

// Telefon šalje svoj TAJNI id (čuva ga u localStorage); ostali igrači vide samo javni id izveden iz njega.
// Tako niko ne može da se predstavi kao drugi igrač ili vođa samo zato što mu vidi id u stanju sobe.
// Ključ se pravi jednom i čuva u podaci/kljuc-id: posle restarta (deploy) isti telefon mora da dobije isti javni id,
// inače ga vraćena soba ne bi prepoznala ni kao igrača ni kao vođu. deploy/izuzeci-rsync.txt ga štiti od brisanja.
function kljucId() {
  const f = path.join(PODACI, 'kljuc-id');
  try { const k = Buffer.from(fs.readFileSync(f, 'utf8').trim(), 'hex'); if (k.length === 32) return k; } catch {}
  const k = crypto.randomBytes(32);
  try { fs.mkdirSync(PODACI, { recursive: true }); fs.writeFileSync(f, k.toString('hex') + '\n', { mode: 0o600 }); }
  catch (e) { console.warn('⚠ Ključ za id igrača nije sačuvan – posle restarta sobe neće prepoznati igrače:', e.message); }
  return k;
}
const KLJUC_ID = kljucId();
const javniId = (tajni) => (tajni ? crypto.createHmac('sha256', KLJUC_ID).update(String(tajni)).digest('hex').slice(0, 16) : '');
// broj otvorenih SSE tokova jednog igrača (računa se iz skupa tokova, pa ne može da se „raštimuje“).
// Tokovi sa pulsom (`ziv`, vidi /api/ziv) se ne broje: prisutnost tih telefona određuje puls, ne otvoren tok.
const brojVeza = (kod, id) => { let n = 0; for (const t of tokovi.get(kod) || []) if (t.id === id && !t.ziv) n++; return n; };
const imaTok = (kod, id) => { for (const t of tokovi.get(kod) || []) if (t.id === id) return true; return false; };

// Svaka promena (npr. svaki odgovor) šalje svakom telefonu u sobi njegov pogled – u sobi od 40 igrača to je 40 × 40
// poruka po pitanju (a Caddy svaku još šifruje). Zato se slanje proređuje: prva promena ide odmah, a sve promene u
// narednom razmaku se spoje u jedno slanje najnovijeg stanja. Razmak raste sa brojem telefona u sobi (5 → 135 ms,
// 40 → 240 ms): u velikoj sobi odgovori stižu gušće, a brojač „N / M odgovorilo“ ne mora da se pomeri za svaki.
// Promena faze (novo pitanje, otkrivanje) ide odmah, bez čekanja.
const RAZMAK_EMITOVANJA = +process.env.RAZMAK_EMITOVANJA || 120;
const razmak = (n) => RAZMAK_EMITOVANJA * Math.min(2, 1 + n / 40);
const emitovanje = new WeakMap(); // soba -> { posle (ms), tajmer, faza }
function emituj(soba) {
  let e = emitovanje.get(soba);
  if (!e) emitovanje.set(soba, (e = { posle: 0, tajmer: null, faza: null }));
  const novaFaza = soba.faza !== e.faza;
  if (e.tajmer && !novaFaza) return; // slanje je već zakazano – poslaće se najnovije stanje
  const ceka = novaFaza ? 0 : e.posle - Date.now();
  if (ceka <= 0) { clearTimeout(e.tajmer); e.tajmer = null; return emitujOdmah(soba, e); }
  e.tajmer = setTimeout(() => { e.tajmer = null; emitujOdmah(soba, e); }, ceka);
}
function emitujOdmah(soba, e) {
  if (sobe.get(soba.kod) !== soba) return; // soba je u međuvremenu obrisana
  const set = tokovi.get(soba.kod);
  const c = cekaci.get(soba.kod);
  e.posle = Date.now() + razmak((set?.size || 0) + (c?.size || 0));
  e.faza = soba.faza;
  if (set) for (const t of set) posaljiToku(soba, t);
  if (c && c.size) {
    cekaci.set(soba.kod, new Set());
    for (const w of c) { clearTimeout(w.tajmer); kraj(w.res, 200, soba.pogled(w.id)); }
  }
}
// Stanje jednom telefonu preko SSE-a. Telefon na slabom Wi-Fi-ju ne stiže da primi sve: ranije su se njegova zastarela
// stanja gomilala u baferu i on ih je primao redom, pa je kasnio za ostalima sve više (u sobi od 10+ igrača svaki
// odgovor je novo stanje). Zato:
//  - dok prethodna poruka nije otišla (bafer pun), ne šalje se ništa; kad se isprazni – samo NAJNOVIJE stanje;
//  - telefon koji to traži (`d=1`, public/app.js) ne dobija ponovo delove stanja koji su isti kao u prethodnoj poruci
//    na istom toku (pitanje sa medijima, igrači…) – umesto njih `isto: [ključevi]`, a telefon ih uzme iz prethodne.
// Delovi stižu već kao JSON (Soba.delovi): deljeni su isti stringovi za sve telefone, pa se ni poređenje ni slanje
// ne plaćaju ponovnim pretvaranjem celog stanja u JSON za svaki telefon.
const MIN_ISTO = 48; // kraći delovi stanja se uvek šalju (ušteda je manja od spiska `isto`)
function posaljiToku(soba, t) {
  const res = t.res;
  if (res.destroyed) return;
  if (res.writableNeedDrain) {
    if (!t.ceka) {
      t.ceka = Date.now();
      res.once('drain', () => { t.ceka = 0; if (sobe.get(soba.kod) === soba && tokovi.get(soba.kod)?.has(t)) posaljiToku(soba, t); });
    }
    return;
  }
  const delovi = soba.delovi(t.id);
  let out = '';
  if (t.poslato) {
    const isto = [], ima = new Set();
    for (const [k, j] of delovi) {
      ima.add(k);
      if (j.length < MIN_ISTO) t.poslato.delete(k);
      else if (t.poslato.get(k) === j) { isto.push(k); continue; } else t.poslato.set(k, j);
      out += `,"${k}":${j}`;
    }
    for (const k of t.poslato.keys()) if (!ima.has(k)) t.poslato.delete(k);
    if (isto.length) out += `,"isto":${JSON.stringify(isto)}`;
  } else for (const [k, j] of delovi) out += `,"${k}":${j}`;
  pisi(res, `{${out.slice(1)}}`);
}
// Mrtva veza (telefon zaključan ili van mreže, a TCP veza „poluotvorena“) ne prima ništa, pa se sve poslato gomila u
// memoriji servera. Kad se nagomila previše, veza se prekida – telefon se, kad se probudi, sam poveže ponovo.
const MAKS_BAFER = 1e6;
function pisi(res, json) {
  try {
    if (res.writableLength > MAKS_BAFER) return res.destroy();
    res.write(`data: ${json}\n\n`);
  } catch {}
}
const posalji = (res, podaci) => pisi(res, JSON.stringify(podaci));

const MAKS_SOBA = 20000; // 4 slova = 160.000 kodova; iznad ovoga nova soba se odbija (umesto beskonačne petlje)
const LIMIT_SOBA = +process.env.LIMIT_SOBA || 20; // novih soba po minutu po adresi
const LIMIT_NEMA = +process.env.LIMIT_NEMA || 120; // pogrešnih kodova soba po minutu po adresi
const LIMIT_PREDLOGA = +process.env.LIMIT_PREDLOGA || 100; // predloga (pull request-ova) po satu po adresi
const LIMIT_PREDLOGA_DAN = +process.env.LIMIT_PREDLOGA_DAN || 1000; // ukupno predloga dnevno (zaštita od zloupotrebe)
const LIMIT_PRIJAVA_PITANJA = +process.env.LIMIT_PRIJAVA_PITANJA || 300; // prijava pogrešnih pitanja po satu po adresi
const LIMIT_STANJA = +process.env.LIMIT_STANJA || 200; // provera stanja predloga („Moji predlozi“) po minutu po adresi
function novKod() {
  const A = 'ABCDEFGHJKLMNPRSTUVZ';
  if (sobe.size >= MAKS_SOBA) return null;
  for (let i = 0; i < 200; i++) {
    const k = Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join('');
    if (!sobe.has(k)) return k;
  }
  return null;
}

// ───── /admin: pregled soba uživo i istorija (lib/telemetrija.js), samo uz lozinku ADMIN_LOZINKA ─────
// Bez postavljene lozinke stranica ne postoji (404). Prijava daje nasumičan token u HttpOnly kolačiću;
// sesije žive u memoriji (restart servera = nova prijava).
const ADMIN_LOZINKA = process.env.ADMIN_LOZINKA || '';
const LIMIT_PRIJAVA = +process.env.LIMIT_PRIJAVA || 10; // pokušaja prijave na 15 minuta po adresi
const ADMIN_TRAJE = 12 * 3600e3;
const adminSesije = new Map(); // token -> ističe (ms)
const otisakLozinke = (x) => crypto.createHash('sha256').update(String(x)).digest();
function tacnaLozinka(x) {
  return !!ADMIN_LOZINKA && typeof x === 'string' && crypto.timingSafeEqual(otisakLozinke(x), otisakLozinke(ADMIN_LOZINKA));
}
function kolacic(req, ime) {
  for (const deo of String(req.headers.cookie || '').split(';')) {
    const [k, ...v] = deo.trim().split('=');
    if (k === ime) return v.join('=');
  }
  return '';
}
function jeAdmin(req) {
  const t = kolacic(req, 'skviz_admin');
  const istice = t && adminSesije.get(t);
  if (!istice) return false;
  if (Date.now() > istice) { adminSesije.delete(t); return false; }
  return true;
}
// iza Caddy-ja (HTTPS) kolačić sme samo preko HTTPS-a
const preko_https = (req) => adresaJeLokalna(req) && req.headers['x-forwarded-proto'] === 'https';
setInterval(() => { const sad = Date.now(); for (const [t, d] of adminSesije) if (sad > d) adminSesije.delete(t); }, 3600e3).unref();

// ograničenje učestalosti po adresi (iza Caddy-ja prava adresa je u X-Forwarded-For)
const brojaci = new Map(); // kljuc -> { n, od }
function adresaJeLokalna(req) {
  const l = req.socket.remoteAddress || '';
  return l === '127.0.0.1' || l === '::1' || l === '::ffff:127.0.0.1';
}
function adresa(req) {
  const l = req.socket.remoteAddress || '';
  const xf = adresaJeLokalna(req) && req.headers['x-forwarded-for'];
  return xf ? String(xf).split(',').pop().trim() : l;
}
function previse(req, vrsta, maks, prozorMs) {
  const k = vrsta + '|' + adresa(req), sad = Date.now();
  let b = brojaci.get(k);
  if (!b || sad - b.od > prozorMs) { b = { n: 0, od: sad, prozor: prozorMs }; brojaci.set(k, b); }
  return ++b.n > maks;
}
setInterval(() => { const sad = Date.now(); for (const [k, b] of brojaci) if (sad - b.od > Math.max(300e3, b.prozor)) brojaci.delete(k); }, 60e3);

process.on('uncaughtException', (e) => console.error('Neuhvaćena greška:', e));
process.on('unhandledRejection', (e) => console.error('Neobrađeno odbijanje:', e));

// brisanje napuštenih soba
setInterval(() => {
  for (const [k, s] of sobe) {
    const nikog = !(tokovi.get(k)?.size) && !(cekaci.get(k)?.size);
    const dokle = s.igraci.size === 0 || s.faza === 'lobi' ? 30 * 60e3 : 3 * 3600e3; // prazne i nepokrenute sobe brže nestaju
    if (nikog && Date.now() - s.zadnjaAktivnost > dokle) {
      if (s.faza !== 'lobi' && s.faza !== 'kraj') s.zabelezi('igra-prekinuta', Date.now() - s.igraPocela);
      s.zabelezi('soba-zatvorena', Date.now() - s.napravljena);
      clearTimeout(s.tajmer); sobe.delete(k); tokovi.delete(k); cekaci.delete(k);
    }
  }
}, 60e3);
// vođa koji je nestao (ugašen telefon, zatvorena stranica) predaje vođstvo prvom prisutnom igraču
setInterval(() => { for (const s of sobe.values()) s.proveriDomacina(); }, 4000);

const TIPOVI = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.gif': 'image/gif', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg',
  '.wav': 'audio/wav', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
};

// verzija klijenta (otisak fajlova iz public/) – telefon koji je otvorio staru verziju stranice sam se osveži.
// Na javnom serveru (production) računa se jednom, iz SADRŽAJA fajlova: novi kod stiže samo punim deploy-om (restart),
// pa se telefoni osvežavaju tek kad novi server radi, i to samo ako se klijent zaista promenio (git archive svakom
// commitu daje novo vreme izmene). Lokalno se prati vreme izmene, da se vidi i izmena bez restarta.
const PRODUKCIJA = process.env.NODE_ENV === 'production';
let otisak = { do: 0, v: '' };
function verzijaKlijenta() {
  if (Date.now() < otisak.do || (otisak.v && PRODUKCIJA)) return otisak.v;
  const h = crypto.createHash('md5');
  for (const f of ['index.html', 'app.js', 'geo.js', 'fizika.js', 'biologija.js', 'istorija.js', 'scena3d.js', 'mediji.js', 'molekuli.js', 'hemija3d.js', 'laboratorija.js', 'pismo.js', 'raptori.js', 'trojka.js', 'hemija.js', 'karta.js', 'xo.js', 'vremeplov.js', 'anatomija.js', 'greske.js', 'otprilike.js', 'poredaj.js', 'detalj.js', 'ulice.js', 'ikone.js', 'style.css']) {
    try {
      if (PRODUKCIJA) h.update(fs.readFileSync(path.join(JAVNO, f)));
      else { const st = fs.statSync(path.join(JAVNO, f)); h.update(st.size.toString(36) + st.mtimeMs.toString(36)); }
    } catch {}
  }
  otisak = { do: Date.now() + 5000, v: h.digest('hex').slice(0, 10) };
  return otisak.v;
}
Soba.verzijaKlijenta = verzijaKlijenta;

function staticki(res, koren, rel, zaglavlja = {}) {
  const f = path.normalize(path.join(koren, rel));
  // sme samo unutar korena („public-x“ pored „public“ nije unutra, iako počinje isto)
  if (f !== koren && !f.startsWith(koren + path.sep)) return kraj(res, 403, 'zabranjeno');
  fs.stat(f, (e, st) => {
    if (e || !st.isFile()) return kraj(res, 404, 'nema');
    // „no-cache“ znači „proveri pre upotrebe“: bez ETag-a/Last-Modified svaka provera je bila celo preuzimanje
    // (~1 MB skripti pri svakom otvaranju stranice) – sada nepromenjen fajl dobija samo 304
    const etag = `W/"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`;
    const izmenjen = new Date(Math.floor(st.mtimeMs / 1000) * 1000).toUTCString();
    const kes = zaglavlja['Cache-Control'] || (koren === KVIZOVI || rel.startsWith('/geo/') ? 'public, max-age=3600' : 'no-cache');
    const h = res.req?.headers || {};
    // Caddy (encode) sažetom odgovoru dopisuje nastavak u ETag („…-gzip“) – pri proveri se skida
    if (h['if-none-match'] ? h['if-none-match'].split(',').some((x) => x.trim().replace(/-(gzip|zstd|br)"$/, '"') === etag)
      : Date.parse(h['if-modified-since'] || '') >= Date.parse(izmenjen)) {
      res.writeHead(304, { ETag: etag, 'Last-Modified': izmenjen, 'Cache-Control': kes });
      return res.end();
    }
    res.writeHead(200, {
      ETag: etag, 'Last-Modified': izmenjen,
      'Content-Type': TIPOVI[path.extname(f).toLowerCase()] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': kes,
      'X-Content-Type-Options': 'nosniff',
      // fajlovi kvizova (slike, SVG) su samo sadržaj: ako se otvore direktno u pregledaču, ne smeju da pokreću skripte
      ...(koren === KVIZOVI ? { 'Content-Security-Policy': "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'" } : {}),
      ...zaglavlja,
    });
    fs.createReadStream(f).on('error', () => res.destroy()).pipe(res);
  });
}

function kraj(res, kod, telo) {
  const json = typeof telo !== 'string';
  res.writeHead(kod, { 'Content-Type': json ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
  res.end(json ? JSON.stringify(telo) : telo);
}

function citajTelo(req) {
  return new Promise((ok) => {
    const delovi = [];
    let n = 0;
    // delovi se spajaju kao bajtovi – višebajtno slovo (š, ћ, emodži) može da bude presečeno između dva dela
    req.on('data', (c) => { n += c.length; if (n > 1e5) { req.destroy(); return ok({}); } delovi.push(c); });
    req.on('end', () => { try { const o = JSON.parse(Buffer.concat(delovi).toString('utf8') || '{}'); ok(o && typeof o === 'object' && !Array.isArray(o) ? o : {}); } catch { ok({}); } });
    req.on('error', () => ok({}));
    req.on('close', () => ok({})); // prekinuta veza – da obrada ne ostane da visi
  });
}

const server = http.createServer(async (req, res) => {
  try { await obradi(req, res); } catch (e) {
    console.error('Greška u zahtevu:', req.method, req.url, e);
    if (!res.headersSent) kraj(res, 400, { greska: 'Loš zahtev' }); else res.end();
  }
});

async function obradi(req, res) {
  let url, p;
  try { url = new URL(req.url, 'http://x'); p = decodeURIComponent(url.pathname); } catch { return kraj(res, 400, { greska: 'Loša adresa' }); }

  if (p === '/api/dogadjaji') {
    const soba = sobe.get((url.searchParams.get('soba') || '').toUpperCase());
    const tajni = url.searchParams.get('igrac') || '';
    if (!soba) return kraj(res, previse(req, 'nema', LIMIT_NEMA, 60e3) ? 429 : 404, { greska: 'Soba ne postoji' });
    if (tajni.length > 64) return kraj(res, 400, { greska: 'Loš ID' });
    const id = javniId(tajni);
    // ziv=1: telefon šalje i puls (/api/ziv) – samo otvoren tok ne znači da je igrač tu: zaključan telefon često ostavi
    // „poluotvorenu“ vezu koju server ne vidi kao prekinutu, pa bi vođa ostao vođa, a soba čekala njegovo „Dalje“
    const ziv = url.searchParams.get('ziv') === '1';
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write('retry: 1500\n\n');
    // d=1: telefon spaja poruke sa prethodnom (`isto`, vidi posaljiToku); stari klijenti i alati dobijaju celo stanje
    const t = { res, id, ziv, poslato: url.searchParams.get('d') === '1' ? new Map() : null, ceka: 0 };
    if (!tokovi.has(soba.kod)) tokovi.set(soba.kod, new Set());
    tokovi.get(soba.kod).add(t);
    if (ziv) soba.vidjen(id); else soba.povezan(id, brojVeza(soba.kod, id));
    posaljiToku(soba, t);
    // tok koji minut ne prima ništa (bafer se ne prazni) je mrtav – telefon se, kad se probudi, poveže ponovo
    const puls = setInterval(() => {
      try { if (res.writableLength > MAKS_BAFER || (t.ceka && Date.now() - t.ceka > 60e3)) res.destroy(); else if (!t.ceka) res.write(': puls\n\n'); } catch {}
    }, 15000);
    req.on('close', () => {
      clearInterval(puls);
      tokovi.get(soba.kod)?.delete(t);
      // soba je možda u međuvremenu obrisana (ili je pod istim kodom napravljena nova)
      if (sobe.get(soba.kod) !== soba) return;
      if (!ziv) soba.povezan(id, brojVeza(soba.kod, id));
      else if (!imaTok(soba.kod, id)) soba.otisao(id);
    });
    return;
  }

  // puls telefona (na ~10 s, dok je stranica vidljiva): igrač je prisutan; odgovor nosi verziju sobe, pa telefon
  // prepozna tok koji je tiho prestao da prima promene i poveže se ponovo
  if (p === '/api/ziv') {
    const soba = sobe.get((url.searchParams.get('soba') || '').toUpperCase());
    const tajni = url.searchParams.get('igrac') || '';
    if (!soba) return kraj(res, previse(req, 'nema', LIMIT_NEMA, 60e3) ? 429 : 404, { greska: 'Soba ne postoji' });
    if (tajni.length > 64) return kraj(res, 400, { greska: 'Loš ID' });
    soba.vidjen(javniId(tajni));
    return kraj(res, 200, { v: soba.verzija });
  }

  if (p === '/api/stanje') {
    const soba = sobe.get((url.searchParams.get('soba') || '').toUpperCase());
    const tajni = url.searchParams.get('igrac') || '';
    if (!soba) return kraj(res, previse(req, 'nema', LIMIT_NEMA, 60e3) ? 429 : 404, { greska: 'Soba ne postoji' });
    if (tajni.length > 64) return kraj(res, 400, { greska: 'Loš ID' });
    const id = javniId(tajni);
    soba.vidjen(id);
    const v = +(url.searchParams.get('v') ?? -1);
    if (v < soba.verzija) return kraj(res, 200, soba.pogled(id));
    if (!cekaci.has(soba.kod)) cekaci.set(soba.kod, new Set());
    const w = { res, id };
    w.tajmer = setTimeout(() => { cekaci.get(soba.kod)?.delete(w); kraj(res, 200, soba.pogled(id)); }, 20000);
    cekaci.get(soba.kod).add(w);
    req.on('close', () => { clearTimeout(w.tajmer); cekaci.get(soba.kod)?.delete(w); });
    return;
  }

  // stanje servera za deploy skriptu (deploy/objavi.sh: --kad-niko-ne-igra, provera posle restarta) – samo sa samog
  // servera, ne preko Caddy-ja (Caddy uvek dodaje X-Forwarded-For)
  if (p === '/api/zdravlje') {
    if (!adresaJeLokalna(req) || req.headers['x-forwarded-for']) return kraj(res, 404, 'nema');
    const ms = (x) => Math.round(x / 1e5) / 10;
    const kasni = { p50: ms(petlja.percentile(50)), p99: ms(petlja.percentile(99)), maks: ms(petlja.max) };
    petlja.reset();
    return kraj(res, 200, { ...telemetrija.presek(sobe).ukupno, format: Soba.FORMAT, pokrenut: POKRENUT, vraceno: vraceno.sobe, petlja: kasni });
  }
  if (p === '/api/kvizovi') { kvizovi.ucitajSve(); return kraj(res, 200, kvizovi.spisak()); }
  // slika ličnosti iz bonus runde (preuzima se sa Wikimedia Commons jednom i čuva u podaci/bonus-slike/)
  if (p === '/api/slika-bonus') return slikeBonus.posalji(res, url.searchParams.get('q') || '');
  // slika događaja iz „Vremeplova“ – samo datoteke iz podaci/vremeplov.txt (nije opšti posrednik za Vikipediju)
  if (p === '/api/slika-vremeplov') {
    const f = url.searchParams.get('f') || '';
    if (!Soba.slikaVremeplova(f)) return kraj(res, 404, 'nema');
    return slikeBonus.posalji(res, null, f);
  }
  // „Spoj ulicu sa ličnošću“: slika ličnosti (samo iz podaci/ulice-mape.json) i mapa ulice kao SVG
  if (p === '/api/slika-ulice') {
    const f = url.searchParams.get('f') || '';
    if (!Soba.slikaUlice(f)) return kraj(res, 404, 'nema');
    return slikeBonus.posalji(res, null, f);
  }
  if (p === '/api/mapa-ulice') {
    const svg = Soba.mapaUlice(url.searchParams.get('id') || '');
    if (!svg) return kraj(res, 404, 'nema');
    res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=86400' });
    return res.end(svg);
  }
  // slika za bonus igru „Detalj“ (veća – uvećava se; keš u podaci/detalj-slike/)
  if (p === '/api/slika-detalj') return slikeBonus.detalj.posalji(res, url.searchParams.get('id') || '');
  // adrese računara trebaju samo u kućnoj mreži (lobi ih ispisuje za telefone); javni server ih ne otkriva
  if (p === '/api/info') return kraj(res, 200, { adrese: process.env.NODE_ENV === 'production' ? [] : lanAdrese(), port: PORT, reci: brojReci });

  // ───── urednik pitanja: predlozi izmena → pull request na GitHub-u (lib/predlozi.js) ─────
  // prijavljena pitanja za urednik – javno: samo pitanje i broj prijava (bez soba i igrača)
  if (p === '/api/prijave') {
    kvizovi.ucitajSve();
    return kraj(res, 200, telemetrija.prijave().prijave.map(({ pitanje_id, paket, lekcija, broj, poslednja, tekst, odgovor, kviz, nazivLekcije, izmenjeno, nema }) =>
      ({ id: pitanje_id, paket, lekcija, broj, poslednja, tekst, odgovor, kviz, nazivLekcije, izmenjeno, nema })));
  }
  if (p === '/api/predlog/info') return kraj(res, 200, { ukljuceno: predlozi.ukljuceno(), repo: predlozi.REPO });
  if (p === '/api/predlog' && req.method === 'POST') {
    const b = await citajTelo(req);
    if (previse(req, 'predlog', LIMIT_PREDLOGA, 3600e3) || previse({ socket: {}, headers: {} }, 'predlog-dan', LIMIT_PREDLOGA_DAN, 86400e3))
      return kraj(res, 429, { greska: 'Previše predloga za kratko vreme. Pokušaj ponovo za sat vremena.' });
    try {
      // brza provera, a pull request se otvara u pozadini – urednik ne čeka GitHub (lib/predlozi.js → posalji)
      kvizovi.ucitajSve();
      return kraj(res, 200, predlozi.posalji(b, kvizovi.paket(String(b.paket || ''))));
    } catch (e) {
      if (e instanceof predlozi.Greska) return kraj(res, e.kod, { greska: e.message });
      console.error('Predlog nije uspeo:', e);
      return kraj(res, 502, { greska: 'GitHub trenutno ne odgovara kako treba. Pokušaj ponovo za nekoliko minuta.' });
    }
  }
  if (p === '/api/predlog/poslovi') {
    if (previse(req, 'stanje', LIMIT_STANJA, 60e3)) return kraj(res, 429, { greska: 'Previše zahteva. Pokušaj za minut.' });
    const ids = (url.searchParams.get('id') || '').slice(0, 1000).split(',').filter((x) => /^[\w-]{8,40}$/.test(x));
    return kraj(res, 200, predlozi.stanjePoslova(ids));
  }
  if (p === '/api/predlog/stanje') {
    // svaki nepoznat broj je jedan poziv GitHub-u sa robotovog naloga – ne dati da se limit potroši spolja
    if (previse(req, 'stanje', LIMIT_STANJA, 60e3)) return kraj(res, 429, { greska: 'Previše zahteva. Pokušaj za minut.' });
    const brojevi = (url.searchParams.get('brojevi') || '').slice(0, 400).split(',').map(Number).filter((n) => Number.isSafeInteger(n) && n > 0);
    try { return kraj(res, 200, await predlozi.stanje(brojevi)); } catch (e) { return kraj(res, e.kod || 502, { greska: e.message }); }
  }
  if (p === '/admin' || p.startsWith('/api/admin/')) return admin(req, res, p, url);
  // politika privatnosti (na engleskom) – adresa se navodi u App Store-u i Google Play-u, ne menjati je
  if (p === '/privacy') return staticki(res, JAVNO, '/privacy.html');
  if (p === '/urednik') return staticki(res, JAVNO, '/urednik.html', { 'X-Robots-Tag': 'noindex' });

  if (p === '/api/akcija' && req.method === 'POST') {
    const b = await citajTelo(req);
    const tajni = typeof b.igrac === 'string' ? b.igrac : '';
    // prekratak id bi mogao da se pogodi; klijent pravi nasumičan od 32 znaka
    if (tajni.length < 8 || tajni.length > 64) return kraj(res, 400, { greska: 'Loš ID igrača' });
    const id = javniId(tajni);
    if (b.tip === 'nova-soba') {
      if (previse(req, 'soba', LIMIT_SOBA, 60e3)) return kraj(res, 429, { greska: 'Previše novih soba. Pokušaj za minut.' });
      const kod = novKod();
      if (!kod) return kraj(res, 503, { greska: 'Server je pun. Pokušaj malo kasnije.' });
      const s = new Soba(kod, emituj);
      sobe.set(kod, s);
      if (b.pismo === 'latinica') s.podesavanja.pismo = 'latinica';
      s.dodajIgraca(id, b.ime, b.avatar);
      if (b.gledam === true) s.postaviGledanje(id, true); // vođa samo prikazuje igru (npr. nastavnik na velikom ekranu)
      s.zabelezi('soba-nova');
      return kraj(res, 200, { kod });
    }
    const soba = sobe.get(String(b.soba || '').toUpperCase());
    if (!soba) return kraj(res, previse(req, 'nema', LIMIT_NEMA, 60e3) ? 429 : 404, { greska: 'Soba ne postoji. Proveri kod.' });
    const domacin = soba.domacin === id;
    switch (b.tip) {
      case 'udji':
        if (!soba.dodajIgraca(id, b.ime, b.avatar)) return kraj(res, 403, { greska: 'Soba je puna (najviše 40 igrača).' });
        return kraj(res, 200, { kod: soba.kod });
      case 'odgovor':
        soba.odgovori_(id, b.izbor);
        break;
      case 'rec':
        return kraj(res, 200, soba.posaljiRec(id, b.indeksi) || { ok: false, poruka: 'Ne može sad' });
      case 'sut':
        return kraj(res, 200, soba.posaljiSut(id, b.sila, b.ugao) || { ok: false, poruka: 'Ne može sad' });
      case 'beg':
        return kraj(res, 200, soba.posaljiBeg(id, b.ugao, b.jacina) || { ok: false, poruka: 'Ne može sad' });
      case 'hemija':
        return kraj(res, 200, soba.posaljiHemiju(id, b.izbor) || { ok: false, poruka: 'Ne može sad' });
      case 'grad':
        return kraj(res, 200, soba.posaljiGrad(id, b.lon, b.lat) || { ok: false, poruka: 'Ne može sad' });
      case 'godine':
        return kraj(res, 200, soba.posaljiGodine(id, b.godine) || { ok: false, poruka: 'Ne može sad' });
      case 'ulice':
        return kraj(res, 200, soba.posaljiUlice(id, b.odgovori) || { ok: false, poruka: 'Ne može sad' });
      case 'procene':
        return kraj(res, 200, soba.posaljiProcene(id, b.procene) || { ok: false, poruka: 'Ne može sad' });
      case 'dodir':
        return kraj(res, 200, soba.posaljiDodir(id, b.x, b.y) || { ok: false, poruka: 'Ne može sad' });
      case 'poredak':
        return kraj(res, 200, soba.posaljiPoredak(id, b.red, !!b.konacno) || { ok: false, poruka: 'Ne može sad' });
      case 'detalj':
        return kraj(res, 200, soba.posaljiDetalj(id, b.izbor) || { ok: false, poruka: 'Ne može sad' });
      case 'greske':
        return kraj(res, 200, soba.posaljiGreske(id, b.oznake) || { ok: false, poruka: 'Ne može sad' });
      case 'xo':
        return kraj(res, 200, soba.potezXO(id, b.polje) || { ok: false, poruka: 'Ne može sad' });
      case 'pojam':
        return kraj(res, 200, soba.posaljiPojam(id, b.tekst) || { ok: false, poruka: 'Ne može sad' });
      case 'gotov':
        soba.gotovSaRecima(id);
        break;
      case 'izadji':
        soba.izbaci(id);
        break;
      case 'prijavi': {
        // „Prijavi pogrešno pitanje“: tiho se beleži za /admin, igra ide dalje; igrač uvek dobije „ok“
        const rb = Number(b.rb);
        const p = soba.faza !== 'lobi' && soba.igraci.has(id) && Number.isInteger(rb) ? soba.pitanja[rb - 1] : null;
        if (p && !previse(req, 'prijavi', LIMIT_PRIJAVA_PITANJA, 3600e3)) telemetrija.prijavi(soba, p, id);
        return kraj(res, 200, { ok: true });
      }
      case 'preskoci':
        // samo vlasnik sobe (ko ju je napravio), ne i igrač kome je vođstvo privremeno prešlo
        if ((soba.vlasnik || soba.domacin) !== id) return kraj(res, 403, { greska: 'Samo vlasnik sobe može da preskoči pitanje' });
        soba.preskoci(Number(b.rb));
        break;
      default:
        if (!domacin) return kraj(res, 403, { greska: 'Samo vođa igre ovo može' });
        if (b.tip === 'podesavanja') soba.postavi(b.podesavanja || {});
        else if (b.tip === 'gledam') soba.postaviGledanje(id, b.da === true);
        else if (b.tip === 'pokreni') {
          if (soba.faza === 'lobi' && !soba.takmicari().length) return kraj(res, 409, { greska: 'Još nema igrača – sačekaj da uđu ili uključi „Učestvujem u igri“.' });
          kvizovi.ucitajSve(); // pokupi nove kvizove bez restartovanja servera
          if (!soba.pokreni()) return kraj(res, 409, { greska: 'Za ovaj izbor nema pitanja. Izaberi drugi kviz.' });
        } else if (b.tip === 'dalje') soba.dalje(typeof b.faza === 'string' ? b.faza : undefined);
        else if (b.tip === 'lobi') soba.uLobi();
        else if (b.tip === 'izbaci') soba.izbaci(String(b.koga));
    }
    return kraj(res, 200, { ok: true });
  }

  if (p.startsWith('/kvizovi/')) return staticki(res, KVIZOVI, p.slice('/kvizovi'.length));
  if (p === '/') return staticki(res, JAVNO, '/index.html');
  // TV ekran je ista stranica – pretraživači neka indeksiraju samo početnu
  if (p === '/ekran') return staticki(res, JAVNO, '/index.html', { 'X-Robots-Tag': 'noindex' });
  // iOS aplikacija (ios/): linkovi https://skviz.rs/?soba=ABCD je otvaraju (Universal Links); fajl nema nastavak, a mora biti JSON
  if (p === '/.well-known/apple-app-site-association') return staticki(res, JAVNO, p, { 'Content-Type': 'application/json' });
  return staticki(res, JAVNO, p);
}

async function admin(req, res, p, url) {
  if (!ADMIN_LOZINKA) return kraj(res, 404, 'nema');
  if (p === '/admin') {
    return staticki(res, path.join(__dirname, 'admin'), '/admin.html', {
      'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store', 'X-Frame-Options': 'DENY',
      'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'",
    });
  }
  if (p === '/api/admin/prijava' && req.method === 'POST') {
    if (previse(req, 'prijava', LIMIT_PRIJAVA, 15 * 60e3)) return kraj(res, 429, { greska: 'Previše pokušaja. Pokušaj ponovo za 15 minuta.' });
    const b = await citajTelo(req);
    if (!tacnaLozinka(b.lozinka)) return kraj(res, 403, { greska: 'Pogrešna lozinka' });
    const t = crypto.randomBytes(32).toString('hex');
    adminSesije.set(t, Date.now() + ADMIN_TRAJE);
    res.setHeader('Set-Cookie', `skviz_admin=${t}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${ADMIN_TRAJE / 1000}${preko_https(req) ? '; Secure' : ''}`);
    return kraj(res, 200, { ok: true });
  }
  if (p === '/api/admin/odjava' && req.method === 'POST') {
    adminSesije.delete(kolacic(req, 'skviz_admin'));
    res.setHeader('Set-Cookie', 'skviz_admin=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0');
    return kraj(res, 200, { ok: true });
  }
  if (!jeAdmin(req)) return kraj(res, 401, { greska: 'Potrebna je prijava' });
  if (p === '/api/admin/istorija') return kraj(res, 200, telemetrija.istorija(url.searchParams.get('dana') || 14));
  if (p === '/api/admin/partije') return kraj(res, 200, telemetrija.partije(url.searchParams.get('dana') || 14));
  if (p === '/api/admin/prijave') return kraj(res, 200, telemetrija.prijave());
  if (p === '/api/admin/prijave/resi' && req.method === 'POST') {
    const b = await citajTelo(req);
    return kraj(res, 200, { reseno: telemetrija.resiPrijavu(b.pitanje) });
  }
  if (p === '/api/admin/uzivo') {
    // presek svih soba na svake 2 s, dok je stranica otvorena
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write('retry: 3000\n\n');
    let tik = null;
    const salji = () => {
      if (!jeAdmin(req)) { clearInterval(tik); return res.end(); } // sesija je istekla ili je odjavljen
      posalji(res, telemetrija.presek(sobe));
    };
    salji();
    tik = setInterval(salji, 2000);
    req.on('close', () => clearInterval(tik));
    return;
  }
  return kraj(res, 404, { greska: 'nema' });
}

function lanAdrese() {
  const out = [];
  for (const [ime, lista] of Object.entries(os.networkInterfaces())) {
    if (/docker|br-|veth|virbr|lo/.test(ime)) continue;
    for (const a of lista || []) if (a.family === 'IPv4' && !a.internal) out.push(a.address);
  }
  return out;
}

// ───── sobe preko restarta (deploy): sačuvaj pri gašenju, vrati pri pokretanju ─────
// Map/Set se u JSON-u čuvaju kao { "__Map": [...] } / { "__Set": [...] }
const uJson = (k, v) => (v instanceof Map ? { __Map: [...v] } : v instanceof Set ? { __Set: [...v] } : v);
const izJsona = (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? (Array.isArray(v.__Map) ? new Map(v.__Map) : Array.isArray(v.__Set) ? new Set(v.__Set) : v) : v);

function sacuvajSobe() {
  const lista = [...sobe.values()].filter((s) => s.igraci.size).map((s) => s.uStanje());
  upisi(SOBE_DAT, JSON.stringify({ format: Soba.FORMAT, sacuvano: Date.now(), sobe: lista }, uJson));
  console.log(`Sačuvano ${lista.length} soba za sledeće pokretanje.`);
}

// vraćene sobe pamte se do kraja rada (za /api/zdravlje i test deploy-a)
const vraceno = { sobe: 0 };
function vratiSobe() {
  let z;
  try { z = JSON.parse(fs.readFileSync(SOBE_DAT, 'utf8'), izJsona); } catch (e) { if (e.code !== 'ENOENT') console.warn('⚠ Sačuvane sobe se ne mogu pročitati:', e.message); return; }
  // zapis se briše odmah: ako se server posle sruši i sam podigne, ne vraćaju se ponovo stare sobe
  try { fs.unlinkSync(SOBE_DAT); } catch {}
  const pauza = Date.now() - (+z?.sacuvano || 0);
  // stariji format se prevodi migracijama korak po korak (Soba.MIGRACIJE, lib/soba.js); bez migracije sobe se odbacuju
  let format = z?.format;
  try {
    while (Number.isInteger(format) && format < Soba.FORMAT && Soba.MIGRACIJE[format] && Array.isArray(z.sobe)) {
      z.sobe = z.sobe.map(Soba.MIGRACIJE[format]);
      console.log(`Sačuvane sobe prevedene iz formata ${format} u ${++format}.`);
    }
  } catch (e) { return console.error(`⚠ Migracija soba iz formata ${format} nije uspela – sobe odbačene:`, e); }
  if (format !== Soba.FORMAT) return console.warn(`⚠ Sačuvane sobe su u formatu ${z?.format}, a server traži ${Soba.FORMAT} (nema migracije) – odbačene.`);
  if (!(pauza >= 0 && pauza < MAKS_PAUZA)) return console.warn(`⚠ Sačuvane sobe su stare ${Math.round(pauza / 1000)} s – odbačene.`);
  for (const o of Array.isArray(z.sobe) ? z.sobe : []) {
    try {
      const s = Soba.izStanja(o, emituj, pauza);
      if (s.kod && !sobe.has(s.kod)) { sobe.set(s.kod, s); vraceno.sobe++; }
    } catch (e) { console.error('Soba nije vraćena:', o?.kod, e); }
  }
  console.log(`Vraćeno ${vraceno.sobe} soba (server je stajao ${pauza} ms).`);
}
vratiSobe();

// systemctl restart / stop šalje SIGTERM (Ctrl+C lokalno – SIGINT): sobe se sačuvaju, a otvorene veze zatvore,
// pa se telefoni odmah povezuju ponovo (na novi server)
let gasenje = false;
function ugasi(signal) {
  if (gasenje) return;
  gasenje = true;
  console.log(`${signal}: gasim server…`);
  server.close();
  try { sacuvajSobe(); } catch (e) { console.error('Sobe nisu sačuvane:', e); }
  kvizovi.sacuvajIstoriju();
  for (const set of tokovi.values()) for (const t of set) { try { t.res.end(); } catch {} }
  for (const set of cekaci.values()) for (const w of set) { clearTimeout(w.tajmer); try { w.res.destroy(); } catch {} }
  process.exit(0);
}
process.on('SIGTERM', () => ugasi('SIGTERM'));
process.on('SIGINT', () => ugasi('SIGINT'));

server.listen(PORT, '0.0.0.0', () => {
  const ukupno = Object.values(kvizovi.svi()).reduce((s, k) => s + k.pitanja.length, 0);
  console.log(`\n  🎉 Skviz radi!  (${Object.keys(kvizovi.svi()).length} kvizova, ${ukupno} pitanja, ${brojReci} reči u rečniku)\n`);
  console.log('  Na telefonima (ista Wi-Fi mreža) otvori:');
  for (const a of lanAdrese()) console.log(`     http://${a}:${PORT}`);
  console.log(`  Na ovom računaru:  http://localhost:${PORT}`);
  console.log('  TV / veliki ekran: dodaj  /ekran  na adresu\n');
  // rečnici za bonus „Na slovo…“ (podaci/bonus/*.json, ~1 s) se učitavaju tek kad server već prima zahteve – da restart
  // pri deploy-u ne traje duže nego što telefoni ponavljaju akcije (soba vraćena usred runde ih učita sama, pri prvoj upotrebi)
  setTimeout(() => console.log(`  ${bonus.ucitaj()} pojmova za bonus „Na slovo…“`), 50);
});
