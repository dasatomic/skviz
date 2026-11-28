// Zajedničko za alate koji grade podatke iz Wikidate (gradi-bonus.js, gradi-poredaj.js, gradi-detalj.js):
// SPARQL upit (QLever kopija ili, uz --wdqs, zvanični query.wikidata.org), preslovljavanje srpske latinice u ćirilicu,
// i podaci o slikama sa Wikimedia Commons-a (veličina, autor, licenca).
const WDQS = process.argv.includes('--wdqs');
const ENDPOINT = WDQS ? 'https://query.wikidata.org/sparql' : 'https://qlever.dev/api/wikidata';
const UA = 'SkvizBonus/1.0 (porodicni kviz)';

const PREFIKSI = `PREFIX wdt: <http://www.wikidata.org/prop/direct/> PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX schema: <http://schema.org/> PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#> PREFIX p: <http://www.wikidata.org/prop/>
PREFIX ps: <http://www.wikidata.org/prop/statement/> PREFIX psn: <http://www.wikidata.org/prop/statement/value-normalized/>
PREFIX pq: <http://www.wikidata.org/prop/qualifier/>`;

const pauza = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function upit(telo, pokusaj = 0) {
  const r = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'query=' + encodeURIComponent(PREFIKSI + '\n' + telo),
  });
  if (!r.ok) {
    const t = await r.text();
    if (pokusaj < 6 && (r.status === 429 || r.status >= 500)) {
      await pauza(4000 * (pokusaj + 1));
      return upit(telo, pokusaj + 1);
    }
    throw new Error(`${r.status} za upit:\n${telo.replace(/VALUES ?x { [^}]* }/, 'VALUES …').slice(0, 600)}\n${t.slice(0, 200)}`);
  }
  // vrednost, a jezik oznake kao <ime>_jezik (npr. l_jezik: 'sr-el')
  return (await r.json()).results.bindings.map((b) => Object.fromEntries(Object.entries(b).flatMap(([k, v]) => [[k, v.value], ...(v['xml:lang'] ? [[k + '_jezik', v['xml:lang']]] : [])])));
}

// srpska oznaka je ponegde latinicom (Beograd) – prevodi se u ćirilicu (ako je pisana srpskom latinicom)
const CIR = { a: 'а', b: 'б', v: 'в', g: 'г', d: 'д', đ: 'ђ', e: 'е', ž: 'ж', z: 'з', i: 'и', j: 'ј', k: 'к', l: 'л', m: 'м',
  n: 'н', o: 'о', p: 'п', r: 'р', s: 'с', t: 'т', ć: 'ћ', u: 'у', f: 'ф', h: 'х', c: 'ц', č: 'ч', š: 'ш' };
function uCirilicu(t) {
  if (/[а-яђјљњћџ]/i.test(t)) return t;
  if (/[qwxyäöüéèáàíóúßñ]/i.test(t)) return null;
  let out = '';
  for (let i = 0; i < t.length; i++) {
    const c = t[i], m = c.toLowerCase(), d = (t[i + 1] || '').toLowerCase();
    const veliko = c !== m;
    let x;
    if (m === 'l' && d === 'j') { x = 'љ'; i++; } else if (m === 'n' && d === 'j') { x = 'њ'; i++; } else if (m === 'd' && d === 'ž') { x = 'џ'; i++; }
    else if (CIR[m]) x = CIR[m];
    else if (/[a-z]/.test(m)) return null;
    else x = c;
    out += veliko ? x.toUpperCase() : x;
  }
  return out;
}

const qid = (u) => u.replace('http://www.wikidata.org/entity/', '');
const godina = (d) => {
  const m = /^(-?)0*(\d+)-/.exec(d || '');
  // XSD datumi u Wikidati broje i godinu 0 (-0042 = 43. p. n. e.)
  return m ? (m[1] ? -(+m[2] + 1) : +m[2]) : null;
};
// naziv datoteke na Commons-u iz vrednosti P18 (…/Special:FilePath/Ime%20slike.jpg)
const datoteka = (u) => decodeURIComponent(String(u).replace(/^.*\/Special:FilePath\//, '')).replace(/_/g, ' ');

// stavke po članku engleske Vikipedije → { naslov: { q, … } } (ručni spiskovi se pišu naslovima, ne Q brojevima)
async function poClanku(naslovi) {
  const out = {};
  for (let i = 0; i < naslovi.length; i += 200) {
    const deo = naslovi.slice(i, i + 200);
    const red = await upit(`SELECT ?x ?n WHERE { VALUES ?n { ${deo.map((n) => JSON.stringify(n) + '@en').join(' ')} }
      ?a schema:about ?x ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?n . }`);
    for (const b of red) out[b.n] = qid(b.x);
  }
  return out;
}

module.exports = { ENDPOINT, UA, PREFIKSI, upit, uCirilicu, qid, godina, datoteka, poClanku, pauza };
