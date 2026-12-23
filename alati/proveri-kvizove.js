#!/usr/bin/env node
// Provera svih kvizova:  node alati/proveri-kvizove.js   (ili: npm run proveri)
// Proverava format, broj odgovora, duplikate, postojanje slika, poznate vrste medija i pojam za krug reči.
const fs = require('fs');
const path = require('path');
const KOREN = process.env.KVIZOVI ? path.resolve(process.env.KVIZOVI) : path.join(__dirname, '..', 'kvizovi'); // KVIZOVI=dir – provera kopije
const recnik = require('../lib/recnik');
const MAT = require('./mat-zapis');
const VRSTE = ['slika', 'svg', 'melodija', 'morze', 'molekul', 'telo', 'atom', 'planeta', 'dnk', 'mapa', 'sat', 'formula', 'emodzi', 'geo', 'kod', 'fizika', 'biologija', 'hemija', 'laboratorija', 'lenta', 'citat'];
const SCENE = require('../public/fizika.js').SCENE;
const BIO_SCENE = require('../public/biologija.js').SCENE;
const MOLEKULI3D = require('../public/molekuli.js');
const HEM3D = require('../public/hemija3d.js');
const LAB = require('../public/laboratorija.js');
const Otprilike = require('../public/otprilike.js');
const ISTORIJA = require('../public/istorija.js');
const SVET = require('../public/geo/svet.json');
const PRIRODA = require('../public/geo/priroda.json');
const MAPE = ['svet', 'evropa', 'balkan', 'srbija', 'afrika', 'azija', 'j-amerika', 's-amerika', 'australija', 'bliski-istok', 'juzna-evropa', 'srednja-evropa',
  'zapadna-evropa', 'severna-evropa', 'istocna-evropa', 'sfrj', 'jugozapadna-azija', 'juzna-azija', 'jugoistocna-azija', 'istocna-azija', 'centralna-azija',
  'severna-afrika', 'podsaharska-afrika', 'srednja-amerika', 'okeanija', 'novi-zeland', 'arktik', 'antarktik'];
const MOLEKULI = ['voda', 'ugljen-dioksid', 'metan', 'amonijak', 'kiseonik', 'azot', 'vodonik', 'ozon', 'hlorovodonik', 'vodonik-peroksid', 'etanol', 'benzen', 'sumporna-kiselina', 'so', 'dijamant', 'glukoza'];

let greske = 0, upozorenja = 0, ukupno = 0, brojProcena = 0;
const svaPitanja = new Map();
const g = (k, p) => { greske++; console.log(`  ✗ ${k}: ${p}`); };
const u = (k, p) => { upozorenja++; console.log(`  ⚠ ${k}: ${p}`); };

for (const dir of fs.readdirSync(KOREN).sort()) {
  const f = path.join(KOREN, dir, 'kviz.json');
  if (!fs.existsSync(f)) continue;
  let k;
  try { k = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { g(dir, 'neispravan JSON – ' + e.message); continue; }
  const t = { 1: 0, 2: 0, 3: 0 };
  const lekcije = k.lekcije || [];
  const teme = k.teme && typeof k.teme === 'object' && !Array.isArray(k.teme) ? k.teme : null;
  if (k.teme !== undefined && !teme) g(dir, '„teme“ mora biti objekat { id: naziv }');
  if (teme && lekcije.length) g(dir, 'kviz ima i „lekcije“ i „teme“ – pitanja se grupišu po lekcijama');
  const poLekciji = lekcije.map(() => ({ 1: 0, 2: 0, 3: 0, n: 0 }));
  if (k.razred && !k.oblast) u(dir, 'kviz ima razred, a nema oblast (npr. "biologija")');
  // pitanja za procenu (bonus „Otprilike“)
  if (k.procene !== undefined && !Array.isArray(k.procene)) g(dir, '„procene“ mora biti lista');
  const vecProcena = new Set();
  (Array.isArray(k.procene) ? k.procene : []).forEach((p, i) => {
    const oz = `${dir} procena #${i + 1}`;
    const m = Otprilike.mana(p);
    if (m) return g(oz, m);
    if (vecProcena.has(p.pitanje.trim())) g(oz, 'isto pitanje se ponavlja');
    vecProcena.add(p.pitanje.trim());
    if (!/\?$/.test(p.pitanje.trim())) u(oz, 'pitanje ne završava upitnikom');
    brojProcena++;
  });
  (k.pitanja || []).forEach((p, i) => {
    const oz = `${dir} #${i + 1}`;
    ukupno++;
    if (lekcije.length) {
      if (!Number.isInteger(p.lekcija) || p.lekcija < 1 || p.lekcija > lekcije.length) g(oz, `lekcija mora biti broj od 1 do ${lekcije.length}`);
      else { poLekciji[p.lekcija - 1].n++; poLekciji[p.lekcija - 1][p.tezina]++; }
    } else if (p.lekcija !== undefined) g(oz, 'pitanje ima lekciju, a kviz nema spisak „lekcije“');
    // teme pitanja (kviz bez lekcija, npr. „Zabava“): izbor pitanja ih smenjuje, da jedna tema ne preplavi partiju
    if (teme) {
      if (p.tema === undefined) u(oz, `pitanje nema temu (postoje: ${Object.keys(teme).join(', ')})`);
      else if (!Object.hasOwn(teme, p.tema)) g(oz, `nepoznata tema „${p.tema}“ (postoje: ${Object.keys(teme).join(', ')})`);
    } else if (p.tema !== undefined) g(oz, 'pitanje ima temu, a kviz nema spisak „teme“');
    if (!p.pitanje) g(oz, 'nema teksta pitanja');
    if (p.vrsta !== undefined && !['izbor', 'uljez', 'spoji', 'dokaz'].includes(p.vrsta)) g(oz, 'nepoznata vrsta pitanja: ' + p.vrsta);
    if (p.vrsta === 'spoji') {
      // „spoj pojmove“: 3–5 parova [levo, desno], bez ponavljanja ni levo ni desno
      const P = p.parovi;
      if (!Array.isArray(P) || P.length < 3 || P.length > 5 || P.some((x) => !Array.isArray(x) || x.length !== 2 || x.some((y) => typeof y !== 'string' || !y.trim())))
        g(oz, 'spoji: „parovi“ mora imati 3–5 parova oblika ["levo", "desno"]');
      else {
        if (new Set(P.map((x) => x[0].trim().toLowerCase())).size !== P.length) g(oz, 'spoji: pojmovi levo se ponavljaju');
        if (new Set(P.map((x) => x[1].trim().toLowerCase())).size !== P.length) g(oz, 'spoji: pojmovi desno se ponavljaju');
      }
      if (p.odgovori) u(oz, 'spoji: „odgovori“ se ne koriste (samo „parovi“)');
    } else if (p.vrsta === 'dokaz') {
      // dokazni zadatak: bez ponuđenih odgovora, dokaz je „resenje“ (samo u zadacima)
      if (!k.zadaci) g(oz, 'dokaz: samo u kvizu sa zadacima („zadaci“: true)');
      if (p.odgovori) g(oz, 'dokaz: „odgovori“ se ne koriste');
    } else {
      if (!Array.isArray(p.odgovori) || p.odgovori.length !== 4 || p.odgovori.some((x) => typeof x !== 'string' || !x.trim())) g(oz, 'mora imati tačno 4 odgovora (prvi je tačan), svaki kao neprazan tekst');
      else if (new Set(p.odgovori.map((x) => x.trim().toLowerCase())).size !== 4) g(oz, 'odgovori se ponavljaju');
      if (p.vrsta === 'uljez' && !p.objasnjenje) u(oz, 'uljez: dodaj „objasnjenje“ – zašto je baš to uljez');
    }
    if (p.autor !== undefined && (typeof p.autor !== 'string' || !p.autor.trim())) g(oz, '„autor“ mora biti tekst (ime i prezime)');
    if (![1, 2, 3].includes(p.tezina)) u(oz, 'tezina treba da bude 1, 2 ili 3');
    else t[p.tezina]++;
    if (k.zadaci) {
      // matematički zadatak: umesto zanimljivosti ide rešenje korak po korak
      if (!Array.isArray(p.resenje) || !p.resenje.length || p.resenje.some((x) => !x || typeof x.t !== 'string' || !x.t.trim())) g(oz, 'zadatak mora imati „resenje“: [{ "t": "korak" }, …]');
      for (const tekst of [p.pitanje, ...(p.odgovori || []), ...(p.resenje || []).map((x) => x?.t || '')])
        if (((tekst || '').match(/\$/g) || []).length % 2) g(oz, 'neuparen znak $ u: ' + tekst);
      // osnovni crtež rešenja (gradi se korak po korak): „resenjeCrtez“ ili geo crtež pitanja
      const osnova = p.resenjeCrtez || (p.mediji?.vrsta === 'geo' ? p.mediji : null);
      if (p.resenjeCrtez && p.resenjeCrtez.vrsta !== 'geo') g(oz, '„resenjeCrtez“ mora biti geo crtež');
      for (const x of p.resenje || []) if (x?.crtez) {
        if (x.crtez.vrsta === 'fizika' && !SCENE.includes(x.crtez.scena)) g(oz, 'rešenje: nepoznata fizička scena ' + x.crtez.scena);
        else if (!VRSTE.includes(x.crtez.vrsta)) g(oz, 'rešenje: nepoznata vrsta crteža ' + x.crtez.vrsta);
      }
      const crtezi = [p.mediji, p.resenjeCrtez, ...(p.resenje || []).map((x) => x?.crtez)].filter((m) => m && m.vrsta === 'geo');
      for (const m of crtezi) {
        const T = m.t || {};
        const imena = (x) => (Array.isArray(x) ? x : String(x).match(/[A-Z][0-9₀-₉']*|[a-z][0-9]*/g) || []);
        for (const e of m.e || []) {
          for (const kljuc of ['p', 'd', 'u', 'pu', 'tacka']) if (e[kljuc]) for (const n of imena(e[kljuc])) if (!T[n]) g(oz, `crtež: nema tačke ${n} (${kljuc}: ${e[kljuc]})`);
          for (const kljuc of ['kr', 'l', 'kroz', 'is', 'oko']) if (e[kljuc] && !T[e[kljuc]]) g(oz, `crtež: nema tačke ${e[kljuc]}`);
          if (e.k > (p.resenje || []).length) g(oz, `crtež: element se pojavljuje u koraku ${e.k}, a rešenje ima ${(p.resenje || []).length} koraka`);
        }
        const idjevi = new Set((m.e || []).map((e) => e.id).filter(Boolean));
        if (m === osnova) for (const x of p.resenje || []) if (!x.crtez) for (const id of x.i || []) if (!idjevi.has(id)) g(oz, `rešenje ističe nepoznat element „${id}“`);
      }
    } else if (!p.zanimljivost) u(oz, 'nema zanimljivosti');
    // matematika i fizika: formula napisana kao običan tekst (popravka: node alati/sredi-mat-zapis.js)
    if (/matematika|fizika/.test(k.oblast || dir)) {
      const q = MAT.umotajPitanje(JSON.parse(JSON.stringify(p)));
      if (JSON.stringify(q) !== JSON.stringify(p)) u(oz, 'formula van $…$ (node alati/sredi-mat-zapis.js)');
    }
    if (k.zadaci && p.rec === undefined) {} else if (p.rec !== undefined) {
      // pojam za krug „Najduža reč“: latinica ili ćirilica, 3–11 slova (ćirilična slova; lj/nj/dž su po jedno)
      const c = recnik.uCirilicu(String(p.rec));
      if (!c) g(oz, `pojam „${p.rec}“ sadrži slova kojih nema u srpskoj azbuci`);
      else if ([...c].length < 3 || [...c].length > 11) g(oz, `pojam „${p.rec}“ mora imati 3–11 slova`);
    } else u(oz, 'nema pojma „rec“ za krug reči (biće izabran automatski)');
    const kljuc = (p.pitanje || '').toLowerCase().replace(/\W+/g, ' ').trim() + '|' + (p.odgovori || p.parovi || [])[0];
    if (svaPitanja.has(kljuc)) u(oz, 'isto pitanje postoji i u ' + svaPitanja.get(kljuc));
    svaPitanja.set(kljuc, oz);
    // natpis tačke na mapi uz pitanje koji sadrži tačan odgovor → treba "tajna": true (ime se vidi tek pri otkrivanju)
    if (p.odgovori && p.vrsta !== 'uljez' && Array.isArray(p.mediji?.tacke)) {
      const n = (s) => String(s).toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[̀-ͯ]/g, '');
      const koren = (w) => w.slice(0, Math.max(4, w.length - 2));
      const q = n(p.pitanje), ostali = p.odgovori.slice(1).map(n).join(' ');
      const reci = n(p.odgovori[0]).split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !q.includes(koren(w)) && !ostali.includes(koren(w)));
      for (const t of p.mediji.tacke) if (t.oznaka && !t.tajna && reci.some((w) => n(t.oznaka).includes(koren(w))))
        u(oz, `natpis „${t.oznaka}“ na mapi odaje odgovor – dodaj tački "tajna": true`);
    }
    // mapa koja označava samo tačan odgovor, a pitanje na nju ne upućuje („označeno na mapi“) → "skriveno": true
    if (p.odgovori && p.vrsta !== 'uljez' && p.mediji?.vrsta === 'mapa' && !p.mediji.skriveno && !/ozna[cč]en|prikazan|istaknut|koj[aeiu] je ovo|obris/i.test(p.pitanje)) {
      const koreni = (s) => String(s).toLowerCase().normalize('NFD').replace(/[^a-z ]/g, '').split(' ').filter((w) => w.length > 3).map((w) => w.slice(0, Math.max(4, w.length - 2)));
      const m = p.mediji, oznake = [...(m.tacke || []).map((t) => t.oznaka || ''), ...['predeli', 'mora', 'jezera', 'reke'].flatMap((v) => m[v] || [])].map((s) => koreni(s).join(' '));
      const ima = (o) => koreni(o).some((w) => oznake.some((x) => x.includes(w)));
      if (ima(p.odgovori[0]) && !p.odgovori.slice(1).some(ima)) u(oz, 'mapa označava samo tačan odgovor – dodaj mapi "skriveno": true');
    }
    for (const [polje, m] of [['mediji', p.mediji], ['medijiOdgovora', p.medijiOdgovora]]) {
      if (m !== undefined && (!m || typeof m !== 'object' || Array.isArray(m))) g(oz, `„${polje}“ mora biti objekat sa poljem „vrsta“`);
      else if (m) {
        if (!VRSTE.includes(m.vrsta)) g(oz, 'nepoznata vrsta medija: ' + m.vrsta);
        // SVG kôd se ubacuje u stranicu: skripte, obrade događaja i ugrađene stranice ne smeju u kviz
        // (igra ih ionako uklanja pri crtanju – public/mediji.js → bezbedanSVG – ali predlog sa njima ne treba prihvatiti)
        if (m.kod !== undefined && (typeof m.kod !== 'string' || /<\s*(script|iframe|object|embed|foreignObject|style|link|meta|a|image|animate|set)\b|\son[a-z]+\s*=|javascript:|data:text/i.test(m.kod)))
          g(oz, 'svg: „kod“ sme da sadrži samo crtež (bez skripti, onload/onclick, stilova, veza i ugrađenih sadržaja)');
        if (m.src !== undefined && typeof m.src !== 'string') g(oz, '„src“ mora biti tekst (putanja do slike)');
        else if (m.src && !/^https?:/.test(m.src)) {
          const put = m.src.startsWith('/kvizovi/') ? path.join(KOREN, m.src.slice('/kvizovi/'.length)) : path.join(KOREN, dir, m.src);
          const baza = put.replace(/\.[^.]+$/, '');
          const postoji = fs.existsSync(put) || (fs.existsSync(path.dirname(put)) && fs.readdirSync(path.dirname(put)).some((x) => path.join(path.dirname(put), x).replace(/\.[^.]+$/, '') === baza));
          if (!postoji) g(oz, 'nema fajla ' + m.src);
        }
        if (m.vrsta === 'fizika' && !SCENE.includes(m.scena)) g(oz, 'nepoznata fizička scena ' + m.scena + ' (postoje: ' + SCENE.join(', ') + ')');
        if (m.vrsta === 'biologija' && !BIO_SCENE.includes(m.scena)) g(oz, 'nepoznata biološka scena ' + m.scena + ' (postoje: ' + BIO_SCENE.join(', ') + ')');
        if (m.vrsta === 'molekul' && !m.atomi && !MOLEKULI.includes(m.ime) && !MOLEKULI3D.IMENA.includes(m.ime)) g(oz, 'nepoznat molekul ' + m.ime);
        if (m.vrsta === 'hemija') {
          if (!HEM3D.SCENE.includes(m.scena)) g(oz, 'nepoznata scena hemije ' + m.scena + ' (postoje: ' + HEM3D.SCENE.join(', ') + ')');
          if (m.scena === 'reakcija') { try { const e = HEM3D.proveriReakciju(m); if (e) g(oz, 'reakcija: ' + e); } catch (e) { g(oz, 'reakcija: ' + e.message); } }
          if (m.scena === 'kovalentna' && !MOLEKULI3D.IMENA.includes(m.ime)) g(oz, 'kovalentna: nepoznat molekul ' + m.ime);
          if (m.scena === 'atom' && !(m.z >= 1 && m.z <= 83)) g(oz, 'atom: z mora biti redni broj elementa');
        }
        if (m.vrsta === 'laboratorija') {
          if (!LAB.SCENE.includes(m.scena)) g(oz, 'nepoznata laboratorijska scena ' + m.scena + ' (postoje: ' + LAB.SCENE.join(', ') + ')');
          if (m.scena === 'epruvete' && m.preset && !LAB.PRESETI.includes(m.preset)) g(oz, 'nepoznat preset epruveta ' + m.preset + ' (postoje: ' + LAB.PRESETI.join(', ') + ')');
          if (m.scena === 'pribor') for (const x of m.stavke || []) if (!LAB.PRIBOR.includes(x)) g(oz, 'nepoznat pribor ' + x + ' (postoje: ' + LAB.PRIBOR.join(', ') + ')');
        }
        if (m.vrsta === 'mapa' && m.karta && !ISTORIJA.karte[m.karta]) g(oz, 'nepoznata istorijska karta ' + m.karta + ' (postoje: ' + Object.keys(ISTORIJA.karte).join(', ') + ')');
        if (m.vrsta === 'mapa') for (const s of m.slojevi || []) if (typeof s.o === 'string' && !ISTORIJA.oblasti[s.o]) g(oz, 'nepoznata istorijska oblast ' + s.o);
        if (m.vrsta === 'mapa') for (const l of m.linije || []) if (typeof l.l === 'string' && !ISTORIJA.linije[l.l]) g(oz, 'nepoznata istorijska linija ' + l.l);
        if (m.vrsta === 'mapa') {
          if (m.oblast && !MAPE.includes(m.oblast)) g(oz, 'nepoznata oblast mape ' + m.oblast);
          for (const r of m.reke || []) if (!SVET.reke[r] && !PRIRODA.reke[r]) g(oz, 'nepoznata reka ' + r);
          for (const v of ['predeli', 'mora', 'jezera']) for (const x of m[v] || []) if (!PRIRODA[v][x]) g(oz, `nepoznat naziv u "${v}": ${x} (alati/gradi-prirodu.js)`);
          for (const x of m.istakni || []) if (!m.karta && !SVET.drzave[x] && !['predeli', 'mora', 'jezera'].some((v) => (m[v] || []).includes(x))) g(oz, 'istakni: nepoznata država/oblik ' + x);
        }
        if (m.vrsta === 'lenta' && (typeof m.od !== 'number' || typeof m.do !== 'number' || !(m.od < m.do) || !Array.isArray(m.dogadjaji) || m.dogadjaji.some((d) => typeof d.g !== 'number' || d.g < m.od || d.g > m.do || !d.t)))
          g(oz, 'lenta: potrebni su „od“ < „do“ i „dogadjaji“ [{g, t}] sa godinama unutar raspona');
        if (m.vrsta === 'melodija' && !/^[A-HR#b0-9+/.\s]+$/.test(m.note || '')) g(oz, 'neispravan zapis nota');
      }
    }
  });
  lekcije.forEach((l, i) => {
    const x = poLekciji[i];
    const ime = typeof l === 'string' ? l : l.naziv;
    // takmičenja: lekcija = jedno takmičenje (godina), ima koliko i zadataka na takmičenju (do 5)
    if (k.zadaci) { if (x.n && x.n < 10 && !k.izborTeme) u(`${dir} lekcija ${i + 1}`, `„${ime}“ ima samo ${x.n} zadataka (preporuka: bar 10)`); return; }
    if (x.n < 15) u(`${dir} lekcija ${i + 1}`, `„${ime}“ ima samo ${x.n} pitanja (preporuka: bar 15)`);
    else if (!x[1] || !x[3]) u(`${dir} lekcija ${i + 1}`, `„${ime}“ nema i lakih i teških pitanja`);
  });
  console.log(`✓ ${dir}: ${k.pitanja?.length || 0} pitanja (lako ${t[1]}, srednje ${t[2]}, teško ${t[3]})${lekcije.length ? `, ${lekcije.length} lekcija` : ''}`);
}
console.log(`\nUkupno ${ukupno} pitanja (i ${brojProcena} za procenu – „Otprilike“) · ${greske} grešaka · ${upozorenja} upozorenja`);
process.exit(greske ? 1 : 0);
