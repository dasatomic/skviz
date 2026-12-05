#!/usr/bin/env node
// Test opterećenja i stres test: pokrene server (radni folder) na slobodnom portu i odigra PARTIJE celih partija
// (pitanja + bonus igre) u SOBE soba istovremeno, sa simuliranim telefonima (SSE tok sa ziv=1&d=1 i puls na 10 s, kao
// pravi telefon). Telefoni odgovaraju posle nasumične pauze, igraju sve bonus igre (i iks-oks), a deo njih usred partije
// nestane (zatvori tok) – i vođa, pa vođstvo mora da pređe na drugog. Soba posle kraja igra sledeću partiju.
// Meri: procesorsko vreme i memoriju servera, kašnjenje petlje događaja (ping /api/info), kašnjenje od odgovora do
// stanja na svim telefonima, poslate bajtove, greške servera i partije koje nisu stigle do kraja.
//   node alati/opterecenje.js [--partije 1000] [--sobe 100] [--igraci 2-40] [--pitanja 5] [--bonus 3]
//                             [--ispadanje 0.05] [--kviz opste,oblast:zabava,…] [--profil <folder>]
//   --igraci: broj ili raspon (podrazumevano: mešavina malih, srednjih i velikih soba do 40)
//   --log <fajl>: izlaz servera u fajl; --node "<argumenti>": dodatni argumenti za node servera (npr. --trace-gc)
//   --profil: server radi sa --cpu-prof, profil (.cpuprofile, otvara se u Chrome DevTools) ide u zadati folder
// Slike se ne preuzimaju (BEZ_PREUZIMANJA=1), telemetrija ide u privremenu bazu, a istorija odigranih pitanja se
// posle testa vraća na staro. Izlaz 1 ako je bilo grešaka servera ili nedovršenih partija.
'use strict';
const { spawn } = require('child_process');
const http = require('http');
const net = require('net');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const XO = require('../public/xo.js');

const argv = process.argv.slice(2);
const arg = (ime, pod) => { const i = argv.indexOf(ime); return i >= 0 && argv[i + 1] ? argv[i + 1] : pod; };
const PARTIJA = +arg('--partije', 1000), SOBA = +arg('--sobe', 100), PITANJA = +arg('--pitanja', 5), BONUS = +arg('--bonus', 3);
const ISPADANJE = +arg('--ispadanje', 0.05), PROFIL = arg('--profil', ''), LOG = arg('--log', ''), NODE = arg('--node', '');
const KVIZOVI = arg('--kviz', 'opste,oblast:zabava,oblast:matematika,oblast:fizika,oblast:biologija,oblast:geografija,oblast:istorija,oblast:hemija,oblast:srpski-jezik,oblast:sport,oblast:umetnost').split(',');
const IGRACI = arg('--igraci', '');
const brojIgraca = () => {
  if (/^\d+$/.test(IGRACI)) return +IGRACI;
  if (/^\d+-\d+$/.test(IGRACI)) { const [a, b] = IGRACI.split('-').map(Number); return a + Math.floor(Math.random() * (b - a + 1)); }
  const r = Math.random(); // porodica / razred / velika soba
  return r < 0.15 ? 2 : r < 0.25 ? 4 : r < 0.6 ? 3 + Math.floor(Math.random() * 6) : r < 0.85 ? 9 + Math.floor(Math.random() * 12) : 21 + Math.floor(Math.random() * 20);
};
const spavaj = (ms) => new Promise((ok) => setTimeout(ok, ms));
const nasumicno = (a) => a[Math.floor(Math.random() * a.length)];
const permutacija = (n) => { const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const agent = new http.Agent({ keepAlive: true, maxSockets: Infinity });
let URL_S, srv;

function zahtev(metod, put, telo) {
  return new Promise((ok, ne) => {
    const req = http.request(URL_S + put, { method: metod, agent, headers: telo ? { 'Content-Type': 'application/json' } : {} }, (res) => {
      const d = []; res.on('data', (c) => d.push(c)); res.on('end', () => { try { ok({ status: res.statusCode, ...JSON.parse(Buffer.concat(d).toString()) }); } catch { ok({ status: res.statusCode }); } });
    });
    req.setTimeout(30000, () => req.destroy(new Error('rok')));
    req.on('error', ne);
    if (telo) req.write(JSON.stringify(telo));
    req.end();
  });
}

const stat = { ponovo: 0, bajtova: 0, poruka: 0, kasnjenja: [], akcija: 0, odbijeno: {}, mreza: {}, igre: {} };
class Telefon {
  constructor(i) { this.tajni = crypto.randomBytes(16).toString('hex'); this.ime = 'Igrač ' + i; this.V = null; this.cekam = null; this.uradio = new Set(); }
  // kao akcija() u public/app.js: posle mrežne greške ponovo, do 5 puta (server zanemaruje dvostruke akcije)
  async akcija(tip, p = {}) {
    stat.akcija++;
    for (let i = 0; ; i++) {
      try {
        const r = await zahtev('POST', '/api/akcija', { tip, igrac: this.tajni, soba: this.kod, ...p });
        if (r.status !== 200 || r.ok === false) stat.odbijeno[tip] = (stat.odbijeno[tip] || 0) + 1;
        return r;
      } catch (e) {
        stat.mreza[e.code || e.message] = (stat.mreza[e.code || e.message] || 0) + 1;
        if (i >= 5) { stat.odbijeno[tip + ' (mreža)'] = (stat.odbijeno[tip + ' (mreža)'] || 0) + 1; return {}; }
        await spavaj(800);
      }
    }
  }
  povezi(soba) {
    this.otisao = false;
    let prethodna = null;
    this.req = http.get(`${URL_S}/api/dogadjaji?soba=${this.kod}&igrac=${this.tajni}&ziv=1&d=1`, (res) => {
      let buf = '';
      res.setEncoding('utf8');
      res.on('data', (d) => {
        stat.bajtova += Buffer.byteLength(d);
        buf += d;
        for (let i; (i = buf.indexOf('\n\n')) >= 0; buf = buf.slice(i + 2)) {
          for (const red of buf.slice(0, i).split('\n')) {
            if (!red.startsWith('data: ')) continue;
            const v = JSON.parse(red.slice(6));
            stat.poruka++;
            if (v.isto) { if (!prethodna) throw new Error('isto bez prethodne poruke'); for (const k of v.isto) v[k] = prethodna[k]; }
            delete v.isto;
            prethodna = v; this.V = v;
            if (this.cekam && this.cekam.uslov(v)) { stat.kasnjenja.push(Date.now() - this.cekam.od); this.cekam = null; }
            if (!this.otisao) potez(this, soba);
          }
        }
      });
      res.on('error', () => {});
      // tok je pukao (server ga je zatvorio, mreža) – kao EventSource: nova veza za 1,5 s donosi celo stanje
      res.on('close', () => { if (!this.otisao && this.req === req) { stat.ponovo++; setTimeout(() => !this.otisao && this.req === req && this.povezi(soba), 1500); } });
    });
    const req = this.req;
    this.req.on('error', () => { if (!this.otisao && this.req === req) { stat.ponovo++; setTimeout(() => !this.otisao && this.req === req && this.povezi(soba), 1500); } });
    clearInterval(this.puls);
    this.puls = setInterval(() => zahtev('GET', `/api/ziv?soba=${this.kod}&igrac=${this.tajni}`).catch(() => {}), 10e3);
  }
  // telefon nestane (zaključan ekran, izašao iz aplikacije): tok se zatvara, puls prestaje
  nestani() { this.otisao = true; this.cekam = null; clearInterval(this.puls); this.req?.destroy(); }
}

// šta telefon radi u kojoj fazi (jednom po rundi); vođa još pritiska „Dalje“
function potez(x, soba) {
  const V = x.V;
  const f = V.faza, ja = V.ja;
  const runda = V[f.replace(/-otkrivanje$/, '')];
  const kljuc = `${V.krug}:${f}:${V.pitanje?.rb ?? runda?.rb ?? ''}`;
  if (f === 'kraj' || f === 'lobi') return x.uradio.clear(); // sledeća partija ima iste ključeve krugova
  if (/otkrivanje$/.test(f) || f === 'uvod' || f === 'tabela') {
    if (V.domacin === ja && !x.uradio.has(kljuc)) { x.uradio.add(kljuc); setTimeout(() => !x.otisao && x.V?.faza === f && x.akcija('dalje', { faza: f }), 150 + Math.random() * 400); }
    return;
  }
  if (f === 'xo') return potezXO(x);
  if (x.uradio.has(kljuc)) return;
  x.uradio.add(kljuc);
  const posle = (ms, fn) => setTimeout(() => { if (!x.otisao && x.V?.faza === f) fn(x.V); }, ms);
  const pauza = 200 + Math.random() * 2500;
  if (f === 'pitanje') posle(pauza, (V) => {
    const P = V.pitanje;
    const izbor = P.vrsta === 'spoji' ? permutacija(P.levo.length) : P.vrsta === 'dokaz' ? 0 : Math.floor(Math.random() * P.odgovori.length);
    const od = Date.now();
    for (const y of soba) if (!y.cekam && !y.otisao) y.cekam = { od, uslov: (W) => W.odgovorili?.includes(ja) || W.faza !== 'pitanje' };
    x.akcija('odgovor', { izbor });
  });
  else if (f === 'reci') posle(pauza, async () => { await x.akcija('rec', { indeksi: [0, 1, 2, 3].slice(0, 2 + Math.floor(Math.random() * 3)) }); x.akcija('gotov'); });
  else if (f === 'slovo') posle(pauza, async () => { await x.akcija('pojam', { tekst: nasumicno(['Srbija', 'Beograd', 'Dunav', 'Tesla', 'Pupin', 'Ajnštajn', 'Đoković', 'Jokić']) }); x.akcija('gotov'); });
  else if (f === 'raptori') posle(pauza, () => x.akcija('beg', { ugao: Math.random() * 6.28, jacina: 0.5 + Math.random() / 2 }));
  else if (f === 'trojka') posle(pauza, () => x.akcija('sut', { sila: 40 + Math.random() * 40, ugao: 30 + Math.random() * 40 }));
  else if (f === 'hemija') posle(pauza, (V) => x.akcija('hemija', { izbor: { vrednost: V.hemija.vrednost.elementi.slice(0, 3).map((e) => e.simbol), radio: V.hemija.radio.elementi.slice(0, 3).map((e) => e.simbol) } }));
  else if (f === 'karta') posle(pauza, () => x.akcija('grad', { lon: 15 + Math.random() * 10, lat: 42 + Math.random() * 5 }));
  else if (f === 'vremeplov') posle(pauza, (V) => x.akcija('godine', { godine: V.vremeplov.dogadjaji.map(() => 1000 + Math.floor(Math.random() * 1000)) }));
  else if (f === 'telo') posle(pauza, async (V) => { for (const _ of V.telo.delovi) await x.akcija('dodir', { x: 50 + Math.random() * 100, y: 50 + Math.random() * 150 }); });
  else if (f === 'greske') posle(pauza, (V) => x.akcija('greske', { oznake: V.greske.recenice.map(() => (Math.random() < 0.5 ? [0] : [])) }));
  else if (f === 'otprilike') posle(pauza, (V) => x.akcija('procene', { procene: V.otprilike.pitanja.map(() => 1 + Math.random() * 1000) }));
  else if (f === 'poredaj') posle(pauza, async (V) => { const red = permutacija(V.poredaj.stavke.length); await x.akcija('poredak', { red }); if (Math.random() < 0.8) x.akcija('poredak', { red, konacno: true }); });
  else if (f === 'ulice') posle(pauza, (V) => x.akcija('ulice', { odgovori: V.ulice.ulice.map(() => (Math.random() < 0.1 ? null : Math.floor(Math.random() * 4))) }));
  else if (f === 'detalj') {
    // odgovor tek kad slika krene (spremno i počelo odbrojavanje) – inače server odbija
    const cekaj = () => {
      const D = x.V?.detalj;
      if (x.otisao || x.V?.faza !== 'detalj') return;
      if (!D?.spremno || Date.now() < D.pocetak) return setTimeout(cekaj, 300);
      posle(Math.random() * 4000, (V) => x.akcija('detalj', { izbor: Math.floor(Math.random() * V.detalj.odgovori.length) }));
    };
    cekaj();
  }
}
function potezXO(x) {
  const g = x.V.xo.igre.find((g) => !g.kraj && g.na && (g.na === 'X' ? g.x : g.o) === x.V.ja);
  if (!g) return;
  const k = `xo:${x.V.krug}:${x.V.xo.rb}:${g.poslednji?.n || 0}`;
  if (x.uradio.has(k)) return;
  x.uradio.add(k);
  setTimeout(() => { if (!x.otisao && x.V?.faza === 'xo') x.akcija('xo', { polje: XO.potezAI(g.polja, g.na, g.cilj) }); }, 100 + Math.random() * 600);
}

const rezultat = { gotovo: 0, neuspelo: [], trajanja: [], igraca: 0 };
let preostalo = PARTIJA;
async function soba() {
  const n = brojIgraca();
  const t = Array.from({ length: n }, (_, i) => new Telefon(i + 1));
  const r = await t[0].akcija('nova-soba', { ime: t[0].ime, avatar: '🦊' });
  if (!r.kod) throw new Error('nova soba: ' + JSON.stringify(r));
  for (const x of t) x.kod = r.kod;
  for (const x of t.slice(1)) await x.akcija('udji', { ime: x.ime, avatar: '🐼' });
  for (const x of t) x.povezi(t);
  while (preostalo > 0) {
    preostalo--;
    const kviz = nasumicno(KVIZOVI);
    // telefoni koji su nestali u prošloj partiji se vraćaju
    for (const x of t) if (x.otisao) x.povezi(t);
    await spavaj(800);
    const v = t.find((x) => x.V?.domacin === x.V?.ja) || t[0];
    if (v.V?.faza !== 'lobi') await v.akcija('lobi');
    await v.akcija('podesavanja', { podesavanja: { kviz, brojPitanja: PITANJA, krugovi: 'oba', brojReci: BONUS, vreme: 20, vremeReci: 60 } });
    const od = Date.now();
    const p = await v.akcija('pokreni');
    if (p.greska) { rezultat.neuspelo.push(`${kviz}: pokreni – ${p.greska}`); continue; }
    // deo telefona nestane usred partije (i vođa)
    const nestaju = t.filter(() => Math.random() < ISPADANJE);
    if (nestaju.length >= t.length) nestaju.pop();
    for (const x of nestaju) setTimeout(() => x.nestani(), 3000 + Math.random() * 30000);
    let V;
    for (const kraj = Date.now() + 8 * 60e3; ; await spavaj(250)) {
      V = (t.find((x) => !x.otisao && x.V) || {}).V;
      if (V?.faza === 'kraj') break;
      if (Date.now() > kraj) { rezultat.neuspelo.push(`${kviz} (${n} igrača): zaglavljeno u fazi ${V?.faza}`); break; }
    }
    if (V?.faza === 'kraj') {
      rezultat.gotovo++; rezultat.trajanja.push(Date.now() - od); rezultat.igraca += n;
      for (const k of V.krugovi) stat.igre[k] = (stat.igre[k] || 0) + 1;
    }
  }
  for (const x of t) x.nestani();
}

const ps = (pid) => new Promise((ok) => {
  const p = spawn('ps', ['-o', 'time=,rss=', '-p', String(pid)]);
  let s = ''; p.stdout.on('data', (d) => (s += d)); p.on('close', () => {
    const [vreme, rss] = s.trim().split(/\s+/);
    ok({ ms: vreme.split(':').map(parseFloat).reduce((a, b) => a * 60 + b, 0) * 1000, rss: +rss * 1024 });
  });
});

// istorija odigranih pitanja se vraća na staro posle testa (test ne sme da „potroši“ sveža pitanja)
const ISTORIJA = path.join(__dirname, '..', 'podaci', 'odigrana-pitanja.json');
const staraIstorija = fs.existsSync(ISTORIJA) ? fs.readFileSync(ISTORIJA) : null;
const vratiIstoriju = () => { try { if (staraIstorija) fs.writeFileSync(ISTORIJA, staraIstorija); else fs.rmSync(ISTORIJA, { force: true }); } catch {} };
const SOBE_DAT = path.join(__dirname, '..', 'podaci', 'sobe.json');
const bileSobe = fs.existsSync(SOBE_DAT);
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'skviz-opt-'));
const q = (niz, x) => { const k = [...niz].sort((a, b) => a - b); return k.length ? k[Math.min(k.length - 1, Math.floor(k.length * x))] : 0; };

(async () => {
  const port = await new Promise((ok) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => ok(p)); }); });
  URL_S = `http://127.0.0.1:${port}`;
  srv = spawn(process.execPath, [...(PROFIL ? ['--cpu-prof', '--cpu-prof-dir', path.resolve(PROFIL)] : []), ...NODE.split(' ').filter(Boolean), path.join(__dirname, '..', 'server.js')], {
    env: { ...process.env, PORT: String(port), LIMIT_SOBA: '1000000', LIMIT_NEMA: '1000000', BEZ_PREUZIMANJA: '1', TELEMETRIJA_BAZA: path.join(TMP, 't.db') },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const greske = [];
  const log = LOG ? fs.createWriteStream(LOG) : null;
  srv.stdout.on('data', (d) => log?.write(d));
  srv.stderr.on('data', (d) => {
    log?.write(d); for (const r of String(d).split('\n')) if (r.trim() && !/ExperimentalWarning|--trace-warnings/.test(r)) greske.push(r); });
  for (let i = 0; i < 200; i++) { try { await zahtev('GET', '/api/info'); break; } catch { await spavaj(100); } }
  await spavaj(2500); // rečnici za „Na slovo…“ se učitavaju posle pokretanja
  console.log(`Server na ${port}; ${PARTIJA} partija u ${SOBA} soba istovremeno (${PITANJA} pitanja + ${BONUS} bonus runde, ispadanje ${ISPADANJE * 100}%)`);
  // kašnjenje petlje događaja: koliko čeka jednostavan zahtev
  const petlja = [];
  let maksRss = 0;
  const ping = setInterval(async () => { const od = Date.now(); try { await zahtev('GET', '/api/info'); petlja.push(Date.now() - od); } catch {} }, 250);
  // kašnjenje petlje meri i sam server (monitorEventLoopDelay) – ping uključuje i zauzetost ovog procesa
  const petljaServera = { p99: [], maks: 0 };
  await zahtev('GET', '/api/zdravlje');
  const zdr = setInterval(async () => { try { const z = await zahtev('GET', '/api/zdravlje'); if (z.petlja) { petljaServera.p99.push(z.petlja.p99); petljaServera.maks = Math.max(petljaServera.maks, z.petlja.maks); } } catch {} }, 5000);
  const mem = setInterval(async () => { maksRss = Math.max(maksRss, (await ps(srv.pid)).rss); }, 2000);
  const tok = setInterval(() => process.stdout.write(`\r  odigrano ${rezultat.gotovo}/${PARTIJA}, neuspelo ${rezultat.neuspelo.length}, RSS ${(maksRss / 1e6).toFixed(0)} MB   `), 3000);
  const c0 = await ps(srv.pid), t0 = Date.now();
  await Promise.all(Array.from({ length: SOBA }, () => soba().catch((e) => rezultat.neuspelo.push('soba: ' + e.message))));
  const c1 = await ps(srv.pid), dt = Date.now() - t0;
  clearInterval(ping); clearInterval(mem); clearInterval(tok); clearInterval(zdr);
  process.stdout.write('\n');
  await spavaj(1000);
  const c2 = await ps(srv.pid);
  const k = stat.kasnjenja;
  console.log(`Odigrano ${rezultat.gotovo}/${PARTIJA} partija (prosečno ${(rezultat.igraca / Math.max(1, rezultat.gotovo)).toFixed(1)} igrača), za ${(dt / 1000).toFixed(0)} s; partija p50 ${(q(rezultat.trajanja, 0.5) / 1000).toFixed(0)} s, maks ${(q(rezultat.trajanja, 1) / 1000).toFixed(0)} s`);
  console.log(`Krugovi: ${Object.entries(stat.igre).map(([g, n]) => `${g} ${n}`).join(', ')}`);
  console.log(`CPU servera ${((c1.ms - c0.ms) / 1000).toFixed(1)} s (${((c1.ms - c0.ms) / dt * 100).toFixed(1)}% jednog jezgra), memorija ${(c0.rss / 1e6).toFixed(0)} → najviše ${(maksRss / 1e6).toFixed(0)} → posle ${(c2.rss / 1e6).toFixed(0)} MB`);
  console.log(`Petlja događaja servera: p99 (po 5 s) medijana ${q(petljaServera.p99, 0.5)} ms, najgori ${q(petljaServera.p99, 1)} ms, najduži zastoj ${petljaServera.maks} ms; ping sa strane: p50 ${q(petlja, 0.5)} ms, p99 ${q(petlja, 0.99)} ms, maks ${q(petlja, 1)} ms`);
  console.log(`Poslato ${(stat.bajtova / 1e6).toFixed(0)} MB u ${stat.poruka} poruka, ${stat.akcija} akcija; odbijeno: ${JSON.stringify(stat.odbijeno)}; mrežne greške (ponovljeno): ${JSON.stringify(stat.mreza)}; tokova ponovo povezano: ${stat.ponovo}`);
  console.log(`Kašnjenje odgovor → svi telefoni: p50 ${q(k, 0.5)} ms, p90 ${q(k, 0.9)} ms, p99 ${q(k, 0.99)} ms, maks ${q(k, 1)} ms`);
  if (rezultat.neuspelo.length) console.log('Neuspele partije:\n  ' + [...new Set(rezultat.neuspelo)].slice(0, 20).join('\n  '));
  if (greske.length) console.log(`Greške servera (${greske.length}):\n  ` + [...new Set(greske)].slice(0, 30).join('\n  '));
  if (PROFIL) {
    // profil se upisuje samo pri urednom gašenju – a ono čuva sobe, pa se sobe.json posle briše
    await new Promise((ok) => { srv.on('exit', ok); srv.kill('SIGTERM'); });
    if (!bileSobe) fs.rmSync(SOBE_DAT, { force: true });
    console.log('Profil:', fs.readdirSync(PROFIL).filter((f) => f.endsWith('.cpuprofile')).map((f) => path.join(PROFIL, f)).join(', '));
  } else srv.kill('SIGKILL'); // bez SIGTERM-a: sobe se ne čuvaju u podaci/sobe.json
  vratiIstoriju(); fs.rmSync(TMP, { recursive: true, force: true });
  process.exit(rezultat.neuspelo.length || greske.length ? 1 : 0);
})().catch((e) => { console.error(e); srv?.kill('SIGKILL'); vratiIstoriju(); process.exit(1); });
