#!/usr/bin/env node
// Gradi podatke za bonus igru „Poređaj!“ (podaci/poredaj.json): teme sa stavkama i brojem po kome se ređaju
// (države po broju stanovnika, planine po visini, planete po prečniku, stadioni po kapacitetu…), iz Wikidate (CC0),
// istim putem kao rečnici za „Na slovo…“ (alati/gradi-bonus.js). Brojevi za životinje su iz ručnog spiska
// alati/zivotinje.js (Wikidata ih nema pouzdano), a naziv, slika i opis i za njih iz Wikidate.
//
// Upotreba: node alati/gradi-poredaj.js            (sve teme)
//           node alati/gradi-poredaj.js planine-visina reke-duzina
//           node alati/gradi-poredaj.js --wdqs     (zvanični query.wikidata.org umesto QLever kopije)
//
// Vrednost svojstva: najbolje rangirana izjava (preferred, inače normal); kod broja stanovnika najnovija (P585),
// inače medijana. Jedinice se normalizuju (psn:) – visina u stopama postaje metri.
const fs = require('fs');
const path = require('path');
const { upit, uCirilicu, qid, godina, datoteka, poClanku } = require('./wikidata');
const ZIVOTINJE = require('./zivotinje');

const IZLAZ = path.join(__dirname, '..', 'podaci', 'poredaj.json');
const EXYU = 'wd:Q403 wd:Q225 wd:Q236 wd:Q224 wd:Q221 wd:Q215 wd:Q1246';
const SRBIJA = 'wd:Q403 wd:Q838261 wd:Q83286 wd:Q191077 wd:Q37024 wd:Q36704 wd:Q241748';

// skup – deo upita koji vezuje ?x; sl – najmanji broj Vikipedija (poznatost); svojstvo + puta (m = mnozilac za prikaz);
// datum: vrednost je datum → godina; gore/dole – natpisi na vrhu i dnu spiska; smer 'opada' = najveći gore.
// odnos – susedne stavke u rundi moraju se razlikovati bar toliko puta; razlika – ili bar toliko (godine, cm).
// izbor – runda bira samo među toliko najpoznatijih (po broju Vikipedija) – deca treba da znaju većinu.
const TEME = [
  {
    id: 'drzave-stanovnici', izbor: 110, naziv: 'Države po broju stanovnika', ikona: '👥', oblasti: ['geografija'],
    gore: 'najviše stanovnika', dole: 'najmanje stanovnika', smer: 'opada', jed: 'stanovnika', odnos: 1.3,
    skup: `?x wdt:P463 wd:Q1065 . FILTER NOT EXISTS { ?x wdt:P576 ?kraj }`, sl: 0, svojstvo: 'P1082', najnovije: true, slika: 'P41',
  },
  {
    id: 'drzave-povrsina', izbor: 110, naziv: 'Države po površini', ikona: '🗺️', oblasti: ['geografija'],
    gore: 'najveća', dole: 'najmanja', smer: 'opada', jed: 'km²', odnos: 1.3,
    skup: `?x wdt:P463 wd:Q1065 . FILTER NOT EXISTS { ?x wdt:P576 ?kraj }`, sl: 0, svojstvo: 'P2046', normalizuj: true, m: 1e-6, slika: 'P41',
  },
  {
    id: 'gradovi-stanovnici', izbor: 70, naziv: 'Gradovi Evrope po broju stanovnika', ikona: '🏙️', oblasti: ['geografija'],
    gore: 'najviše stanovnika', dole: 'najmanje stanovnika', smer: 'opada', jed: 'stanovnika', odnos: 1.3,
    // prestonice evropskih država, gradovi bivše Jugoslavije sa 50.000+ i par velikih evropskih gradova koji nisu prestonice
    skup: `{ ?d wdt:P463 wd:Q1065 ; wdt:P30 wd:Q46 ; wdt:P36 ?x . FILTER NOT EXISTS { ?d wdt:P576 ?k } }
      UNION { ?x wdt:P31/wdt:P279* wd:Q486972 ; wdt:P17 ?c ; wdt:P1082 ?p0 . VALUES ?c { ${EXYU} } FILTER(?p0 >= 50000) }
      UNION { VALUES ?x { wd:Q406 wd:Q656 wd:Q490 wd:Q1492 wd:Q1726 wd:Q1055 } }`,
    sl: 0, svojstvo: 'P1082', najnovije: true,
    izuzmi: /^(Општина|Град|Округ)\s/,
  },
  {
    id: 'planine-visina', izbor: 55, naziv: 'Planine po visini', ikona: '⛰️', oblasti: ['geografija'],
    gore: 'najviša', dole: 'najniža', smer: 'opada', jed: 'm', odnos: 1.1,
    skup: `?x wdt:P31/wdt:P279* ?t . VALUES ?t { wd:Q8502 } ?x wikibase:sitelinks ?sl0 .
      OPTIONAL { ?x wdt:P17 ?c . VALUES ?c { ${EXYU} } BIND(1 AS ?blizu) } FILTER(?sl0 >= 45 || (BOUND(?blizu) && ?sl0 >= 14))`,
    sl: 0, svojstvo: 'P2044', normalizuj: true, min: 1000, // bez brda i stena (Uluru, Hramovna gora)
  },
  {
    id: 'reke-duzina', izbor: 55, naziv: 'Reke po dužini', ikona: '🌊', oblasti: ['geografija'],
    gore: 'najduža', dole: 'najkraća', smer: 'opada', jed: 'km', odnos: 1.2,
    skup: `?x wdt:P31/wdt:P279* wd:Q4022 ; wikibase:sitelinks ?sl0 .
      OPTIONAL { ?x wdt:P17 ?c . VALUES ?c { ${EXYU} } BIND(1 AS ?blizu) } FILTER(?sl0 >= 60 || (BOUND(?blizu) && ?sl0 >= 25))`,
    sl: 0, svojstvo: 'P2043', normalizuj: true, m: 1e-3,
  },
  {
    id: 'jezera-povrsina', izbor: 35, naziv: 'Jezera po površini', ikona: '🏞️', oblasti: ['geografija'],
    gore: 'najveće', dole: 'najmanje', smer: 'opada', jed: 'km²', odnos: 1.4,
    skup: `?x wdt:P31/wdt:P279* wd:Q23397 ; wikibase:sitelinks ?sl0 .
      OPTIONAL { ?x wdt:P17 ?c . VALUES ?c { ${EXYU} } BIND(1 AS ?blizu) } FILTER(?sl0 >= 55 || (BOUND(?blizu) && ?sl0 >= 20))`,
    sl: 0, svojstvo: 'P2046', normalizuj: true, m: 1e-6,
  },
  {
    // Sunce, planete, patuljaste planete i najveći meseci (poluprečnik → prečnik)
    id: 'tela-precnik', naziv: 'Nebeska tela po prečniku', ikona: '🪐', oblasti: ['geografija', 'fizika'],
    gore: 'najveće', dole: 'najmanje', smer: 'opada', jed: 'km', odnos: 1.15,
    skup: `VALUES ?x { wd:Q525 wd:Q308 wd:Q313 wd:Q2 wd:Q111 wd:Q319 wd:Q193 wd:Q324 wd:Q332 wd:Q339 wd:Q405 wd:Q3169 wd:Q2565 wd:Q3123 wd:Q3143 wd:Q3134 wd:Q596 wd:Q3359 }`,
    sl: 0, svojstvo: 'P2120', normalizuj: true, m: 2e-3, svi: true,
  },
  {
    id: 'planete-udaljenost', naziv: 'Planete po udaljenosti od Sunca', ikona: '☀️', oblasti: ['geografija', 'fizika'],
    gore: 'najbliža Suncu', dole: 'najdalja od Sunca', smer: 'raste', jed: 'mil. km', odnos: 1.15,
    skup: `VALUES ?x { wd:Q308 wd:Q313 wd:Q2 wd:Q111 wd:Q319 wd:Q193 wd:Q324 wd:Q332 wd:Q339 wd:Q596 }`,
    sl: 0, svojstvo: 'P2233', normalizuj: true, m: 1e-9, svi: true,
  },
  {
    id: 'zivotinje-brzina', naziv: 'Životinje po najvećoj brzini', ikona: '🐆', oblasti: ['biologija'],
    gore: 'najbrža', dole: 'najsporija', smer: 'opada', jed: 'km/h', odnos: 1.5, zivotinje: 'brzina',
  },
  {
    id: 'zivotinje-masa', naziv: 'Životinje po masi odrasle jedinke', ikona: '🐘', oblasti: ['biologija'],
    gore: 'najteža', dole: 'najlakša', smer: 'opada', jed: 'kg', odnos: 1.8, zivotinje: 'masa',
  },
  {
    id: 'zivotinje-vek', naziv: 'Životinje po dužini života', ikona: '🐢', oblasti: ['biologija'],
    gore: 'živi najduže', dole: 'živi najkraće', smer: 'opada', jed: 'godina', odnos: 1.5, zivotinje: 'vek',
  },
  {
    id: 'stadioni-kapacitet', izbor: 30, naziv: 'Stadioni po broju mesta', ikona: '🏟️', oblasti: ['sport'],
    gore: 'najviše mesta', dole: 'najmanje mesta', smer: 'opada', jed: 'mesta', odnos: 1.12,
    // stadioni sa klubom ili reprezentacijom koja na njima igra (ne antički Koloseum)
    skup: `?x wdt:P31/wdt:P279* wd:Q483110 ; wdt:P466 ?o ; wikibase:sitelinks ?sl0 .
      OPTIONAL { ?x wdt:P17 ?c . VALUES ?c { ${EXYU} } BIND(1 AS ?blizu) } FILTER(?sl0 >= 40 || (BOUND(?blizu) && ?sl0 >= 10))`,
    sl: 0, svojstvo: 'P1083',
  },
  {
    id: 'klubovi-osnivanje', izbor: 40, naziv: 'Fudbalski klubovi po godini osnivanja', ikona: '⚽', oblasti: ['sport'],
    gore: 'najstariji', dole: 'najmlađi', smer: 'raste', jed: 'godina osnivanja', razlika: 5,
    skup: `?x wdt:P31 wd:Q476028 ; wikibase:sitelinks ?sl0 .
      OPTIONAL { ?x wdt:P17 ?c . VALUES ?c { ${EXYU} } BIND(1 AS ?blizu) } FILTER(?sl0 >= 90 || (BOUND(?blizu) && ?sl0 >= 45))`,
    sl: 0, svojstvo: 'P571', datum: true,
    // Wikidata za njih navodi godinu ponovnog osnivanja (Torino 2005, a klub postoji od 1906)
    izuzmi: /^(Торино|Кауно Жалгирис|Парма|Фјорентина|Наполи|Палермо|Олимпија Љубљана)$/,
    skrati: /^(Фудбалски клуб |ФК |НК |ХНК |ГНК |ХШК |ОФК |РНК )+/,
  },
  {
    id: 'kosarkasi-visina', izbor: 50, naziv: 'Košarkaši po visini', ikona: '🏀', oblasti: ['sport'],
    gore: 'najviši', dole: 'najniži', smer: 'opada', jed: 'cm', razlika: 4,
    // igrali u NBA (tim iz NBA lige) ili naši košarkaši – ne glumci i atletičari kojima Wikidata navodi i košarku
    skup: `?x wdt:P106 wd:Q3665646 ; wikibase:sitelinks ?sl0 .
      OPTIONAL { ?x wdt:P54 ?tim . ?tim wdt:P118 wd:Q155223 . BIND(1 AS ?nba) }
      OPTIONAL { ?x wdt:P27 ?c . VALUES ?c { ${SRBIJA} } BIND(1 AS ?nas) } FILTER((BOUND(?nba) && ?sl0 >= 45) || (BOUND(?nas) && ?sl0 >= 20))`,
    sl: 0, svojstvo: 'P2048', normalizuj: true, m: 100,
  },
];

const medijana = (a) => { a = [...a].sort((x, y) => x - y); return a[Math.floor((a.length - 1) / 2)]; };
const ocisti = (ime) => ime.replace(/\s*\(.*\)\s*$/, '').trim();

// stavke koje pripadaju skupu teme, sa vrednošću svojstva
async function vrednosti(T) {
  const vrednost = T.datum ? `?st ps:${T.svojstvo} ?v .` : T.normalizuj ? `?st psn:${T.svojstvo} ?nv . ?nv wikibase:quantityAmount ?v .` : `?st ps:${T.svojstvo} ?v .`;
  const red = await upit(`SELECT ?x ?ime ?sl ?v ?rank ?datum WHERE {
    ${T.skup}
    ?x wikibase:sitelinks ?sl . FILTER(?sl >= ${T.sl})
    ?x rdfs:label ?ime . FILTER(LANG(?ime) = "sr")
    ?x p:${T.svojstvo} ?st . ?st wikibase:rank ?rank . FILTER(?rank != wikibase:DeprecatedRank)
    ${vrednost}
    OPTIONAL { ?st pq:P585 ?datum }
  }`);
  const po = new Map();
  for (const b of red) {
    const q = qid(b.x);
    const v = T.datum ? godina(b.v) : +b.v;
    if (v == null || !Number.isFinite(v) || (!T.datum && v <= 0)) continue;
    if (!po.has(q)) po.set(q, { q, ime: b.ime, sl: +b.sl, izjave: [] });
    po.get(q).izjave.push({ v, pref: /PreferredRank/.test(b.rank), datum: b.datum || '' });
  }
  const out = [];
  for (const s of po.values()) {
    let iz = s.izjave.some((x) => x.pref) ? s.izjave.filter((x) => x.pref) : s.izjave;
    let v;
    if (T.najnovije && iz.some((x) => x.datum)) { const d = iz.reduce((a, x) => (x.datum > a ? x.datum : a), ''); v = medijana(iz.filter((x) => x.datum === d).map((x) => x.v)); }
    else if (T.datum) v = Math.min(...iz.map((x) => x.v)); // godina osnivanja: najranija navedena
    else v = medijana(iz.map((x) => x.v));
    const ime = uCirilicu(ocisti(s.ime).replace(T.skrati || /^$/, ''));
    if (!ime || T.izuzmi?.test(ime) || (T.min && v * (T.m || 1) < T.min)) continue;
    out.push({ q: s.q, ime, sl: s.sl, v: zaokruzi(v * (T.m || 1)) });
  }
  return out;
}
// zaokruživanje na 3 značajne cifre (bez lažne preciznosti), osim celih godina i malih brojeva
function zaokruzi(v) {
  if (Number.isInteger(v) && Math.abs(v) < 1e4) return v;
  const e = Math.floor(Math.log10(Math.abs(v))) - 2;
  const k = 10 ** e;
  return e >= 0 ? Math.round(v / k) * k : +(Math.round(v / k) * k).toFixed(-e);
}

// slika i opis (po paketima od 400 stavki)
async function dopuni(T, stavke) {
  const svojstvo = T.slika || 'P18';
  for (let i = 0; i < stavke.length; i += 400) {
    const deo = stavke.slice(i, i + 400);
    const red = await upit(`SELECT ?x (SAMPLE(?s) AS ?slika) (SAMPLE(?s2) AS ?slika2) (SAMPLE(?o) AS ?opis) (SAMPLE(?c) AS ?clanak) WHERE {
      VALUES ?x { ${deo.map((s) => 'wd:' + s.q).join(' ')} }
      OPTIONAL { ?x wdt:${svojstvo} ?s } OPTIONAL { ?x wdt:P18 ?s2 }
      OPTIONAL { ?x schema:description ?o . FILTER(LANG(?o) = "sr") }
      OPTIONAL { ?c schema:about ?x ; schema:isPartOf <https://sr.wikipedia.org/> }
    } GROUP BY ?x`);
    const po = new Map(red.map((b) => [qid(b.x), b]));
    for (const s of deo) {
      const b = po.get(s.q);
      if (!b) continue;
      const sl = b.slika || b.slika2;
      if (sl) s.slika = datoteka(sl);
      if (b.opis && /[а-я]/i.test(b.opis)) s.opis = b.opis;
      if (b.clanak) s.clanak = decodeURIComponent(b.clanak.replace('https://sr.wikipedia.org/wiki/', ''));
    }
  }
}

// životinje: brojevi iz ručnog spiska, a Q (preko članka en. Vikipedije), poznatost, slika i opis iz Wikidate
let zivotinjeQ = null;
async function zivotinje(T) {
  if (!zivotinjeQ) {
    zivotinjeQ = await poClanku(ZIVOTINJE.map((z) => z.en));
    const nema = ZIVOTINJE.filter((z) => !zivotinjeQ[z.en]);
    if (nema.length) console.log('  ⚠ nema članka na en. Vikipediji: ' + nema.map((z) => z.en).join(', '));
  }
  const stavke = ZIVOTINJE.filter((z) => z[T.zivotinje] != null && zivotinjeQ[z.en]).map((z) => ({
    q: zivotinjeQ[z.en], ime: uCirilicu(z.ime), v: z[T.zivotinje], ...(T.zivotinje === 'brzina' && z.kako && { kako: uCirilicu(z.kako) }),
  }));
  const sl = await upit(`SELECT ?x ?sl WHERE { VALUES ?x { ${stavke.map((s) => 'wd:' + s.q).join(' ')} } ?x wikibase:sitelinks ?sl }`);
  const po = new Map(sl.map((b) => [qid(b.x), +b.sl]));
  for (const s of stavke) s.sl = po.get(s.q) || 0;
  return stavke;
}

(async () => {
  const trazene = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const staro = fs.existsSync(IZLAZ) ? JSON.parse(fs.readFileSync(IZLAZ, 'utf8')) : { teme: [] };
  const teme = [];
  for (const T of TEME) {
    if (trazene.length && !trazene.includes(T.id)) { const s = staro.teme.find((x) => x.id === T.id); if (s) teme.push(s); continue; }
    const t0 = Date.now();
    let stavke = T.zivotinje ? await zivotinje(T) : await vrednosti(T);
    // ista stavka pod dva imena (dupli zapisi) – zadržava se poznatija
    const vidjeno = new Set();
    stavke = stavke.sort((a, b) => b.sl - a.sl).filter((s) => !vidjeno.has(s.ime) && vidjeno.add(s.ime));
    await dopuni(T, stavke);
    const { skup, sl, svojstvo, normalizuj, m, min, najnovije, slika, izuzmi, skrati, datum, zivotinje: _, ...opis } = T;
    teme.push({ ...opis, stavke });
    console.log(`${T.id}: ${stavke.length} stavki (${((Date.now() - t0) / 1000).toFixed(1)} s) – npr. ${stavke.slice(0, 6).map((s) => `${s.ime} ${s.v}`).join(', ')}`);
  }
  const out = { izvor: 'Wikidata (CC0), ' + new Date().toISOString().slice(0, 10) + '; brojevi za životinje: alati/zivotinje.js', teme };
  fs.writeFileSync(IZLAZ, JSON.stringify(out));
  console.log(`→ ${path.relative(process.cwd(), IZLAZ)} (${(fs.statSync(IZLAZ).size / 1e3).toFixed(0)} kB)`);
})().catch((e) => { console.error(e.message); process.exit(1); });
