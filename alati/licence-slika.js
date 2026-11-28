#!/usr/bin/env node
// Za sve slike u kvizovima i u bonus igri „Detalj“ (podaci/detalj.json) proverava autora i licencu na
// Wikimedia Commons-u i piše SLIKE.md
//   node alati/licence-slika.js
// Slike koje nisu na Commons-u ili nemaju slobodnu licencu su istaknute na vrhu fajla.
// Kao modul: licence(nazivi) → { naziv: { autor, licenca, besplatna, slobodna, sirina, visina } } (koristi alati/gradi-detalj.js).
const fs = require('fs');
const path = require('path');
const KOREN = path.join(__dirname, '..', 'kvizovi');
const DETALJ = path.join(__dirname, '..', 'podaci', 'detalj.json');
const UA = 'GricKviz/1.0 (otvoreni skolski kviz; licence slika)';
const pauza = (ms) => new Promise((r) => setTimeout(r, ms));

function nazivDatoteke(url) {
  let m = /\/wikipedia\/commons\/thumb\/[0-9a-f]\/[0-9a-f]{2}\/([^/]+)\//.exec(url) || /\/wikipedia\/commons\/[0-9a-f]\/[0-9a-f]{2}\/([^/?]+)/.exec(url) || /Special:FilePath\/([^?]+)/.exec(url);
  return m ? decodeURIComponent(m[1]) : null;
}
const bezHtml = (s) => String(s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/\s+/g, ' ').trim();

// slobodne licence za slike igre „Detalj“ (slobodna); za slike u kvizovima važi samo da Commons ne kaže NonFree (besplatna)
const SLOBODNA = /^(public domain|pd\b|cc0|cc[ -]by(-sa)?\b|attribution|gfdl|fal\b|free art|no restrictions|copyrighted free use)/i;

// autor, licenca i veličina za datoteke na Commons-u (nazivi bez „File:“); strogo – ako Commons ni posle ponavljanja
// ne odgovori, baca grešku (umesto da slike izgledaju kao da ih nema)
async function licence(nazivi, strogo = false) {
  const info = {};
  nazivi = [...new Set(nazivi.filter(Boolean))];
  for (let i = 0; i < nazivi.length; i += 40) {
    const deo = nazivi.slice(i, i + 40);
    const url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=extmetadata|size&titles=' + encodeURIComponent(deo.map((n) => 'File:' + n).join('|'));
    let j;
    // Commons ograničava broj zahteva („You are making too many requests“) – čeka se sve duže
    for (let p = 0; p < 8 && !j; p++) {
      const r = await fetch(url, { headers: { 'User-Agent': UA } }).catch(() => null);
      if (r?.ok && /json/.test(r.headers.get('content-type') || '')) j = await r.json(); else await pauza(5000 * (p + 1));
    }
    if (!j) { if (strogo) throw new Error('Commons ne odgovara (licence slika)'); console.log('✗ neuspešan upit', i); continue; }
    const norm = Object.fromEntries((j.query.normalized || []).map((n) => [n.to, n.from]));
    for (const pg of Object.values(j.query.pages)) {
      const ii = pg.imageinfo?.[0];
      const em = ii?.extmetadata;
      const ime = (norm[pg.title] || pg.title).replace(/^File:/, '').replace(/_/g, ' ');
      const licenca = em ? bezHtml(em.LicenseShortName?.value) : '';
      info[ime] = em ? {
        autor: bezHtml(em.Artist?.value), licenca, besplatna: em.NonFree?.value !== 'true', slobodna: em.NonFree?.value !== 'true' && SLOBODNA.test(licenca),
        sirina: ii.width, visina: ii.height, url: pg.title,
      } : null;
    }
    await pauza(1500);
  }
  return info;
}

async function main() {
  const slike = [];
  for (const dir of fs.readdirSync(KOREN).sort()) {
    const f = path.join(KOREN, dir, 'slike', 'izvori.json');
    if (!fs.existsSync(f)) continue;
    const izv = JSON.parse(fs.readFileSync(f, 'utf8'));
    for (const [fajl, v] of Object.entries(izv)) slike.push({ paket: dir, fajl, izvor: v.izvor, naziv: nazivDatoteke(v.slika) });
  }
  // slike bonus igre „Detalj“ (preuzimaju se sa Commons-a pri igri, ne čuvaju se u git-u)
  const detalj = fs.existsSync(DETALJ) ? JSON.parse(fs.readFileSync(DETALJ, 'utf8')).kategorije.flatMap((k) => k.stavke.map((s) => ({ ...s, kat: k.id }))) : [];
  const info = await licence([...slike.map((s) => s.naziv), ...detalj.map((s) => s.slika)]);
  const redovi = [], problemi = [];
  for (const s of slike) {
    const m = s.naziv ? info[s.naziv.replace(/_/g, ' ')] : null;
    if (!m || !m.licenca || !m.besplatna) problemi.push(s);
    redovi.push(`| ${s.paket} | ${s.fajl} | ${m ? (m.autor || '—').slice(0, 80).replace(/\|/g, '/') : '?'} | ${m ? m.licenca || '?' : '?'} | [izvor](${s.izvor}) |`);
  }
  const redoviD = [];
  for (const s of detalj) {
    const m = info[s.slika];
    if (!m || !m.licenca || !m.slobodna) problemi.push({ paket: 'detalj/' + s.kat, fajl: s.slika, izvor: 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(s.slika.replace(/ /g, '_')) });
    redoviD.push(`| ${s.kat} | ${s.slika.replace(/\|/g, '/')} | ${m ? (m.autor || '—').slice(0, 80).replace(/\|/g, '/') : '?'} | ${m ? m.licenca || '?' : '?'} |`);
  }
  const md = `# Slike – autori i licence

Slike u \`kvizovi/*/slike/\` preuzete su sa Wikimedia Commons-a / Vikipedije i **zadržavaju svoje izvorne licence**
(najčešće javno vlasništvo, CC BY ili CC BY-SA). Ovaj spisak je generisan alatom \`alati/licence-slika.js\`.
Ako smatrate da neka slika ne bi trebalo da bude ovde, otvorite issue i biće uklonjena.

${problemi.length ? '## ⚠ Proveriti ručno\n\n' + problemi.map((s) => `- ${s.paket}/${s.fajl} – ${s.izvor}`).join('\n') + '\n\n' : ''}## Spisak

| Paket | Fajl | Autor | Licenca | Izvor |
|---|---|---|---|---|
${redovi.join('\n')}
${detalj.length ? `
## Bonus igra „Detalj“

Slike iz \`podaci/detalj.json\` server preuzima sa Wikimedia Commons-a tek u igri (keš \`podaci/detalj-slike/\`, nije u git-u);
autor i licenca se prikazuju i igračima, ispod slike na otkrivanju. Umetnička dela su u javnom vlasništvu (autor je umro pre 1956).

| Kategorija | Datoteka na Commons-u | Autor | Licenca |
|---|---|---|---|
${redoviD.join('\n')}
` : ''}`;
  fs.writeFileSync(path.join(__dirname, '..', 'SLIKE.md'), md);
  console.log(`${slike.length + detalj.length} slika, za ručnu proveru: ${problemi.length}`);
  problemi.forEach((s) => console.log('  ⚠', s.paket, s.fajl));
}

if (require.main === module) main();
module.exports = { licence, SLOBODNA };
