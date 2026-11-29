// Slike za bonus igre (Wikimedia Commons, naziv datoteke iz podataka igre). Server preuzima umanjenu sliku jednom i
// čuva je u podaci/<keš>/<id>.<ext>, pa je telefoni dobijaju sa našeg servera (i kad sami nemaju pristup internetu).
//   • ličnosti u „Na slovo…“ i stavke u „Poređaj!“ – 320 px, podaci/bonus-slike/<Q>.<ext> (GET /api/slika-bonus?q=Q…);
//     preuzima se čim igrač navede ličnost / čim počne runda, da bude spremna za kraj runde;
//   • slike igre „Detalj“ – do 1280 px (uvećavaju se), podaci/detalj-slike/<id>.<ext> (GET /api/slika-detalj?id=…);
//     runda počinje tek kad je slika preuzeta (Soba.pripremiDetalj);
//   • slike događaja „Vremeplova“ po imenu datoteke (podaci/vremeplov.txt) – 320 px sa en. Vikipedije (daje i datoteke
//     sa Commons-a i one koje su samo na engleskoj Vikipediji), podaci/bonus-slike/f<heš imena>.<ext>.
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');
const bonus = require('./bonus');
const poredaj = require('./poredaj');
const detalj = require('./detalj');

const TIPOVI = { jpg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp' };

function vrsta(b) {
  if (b[0] === 0xff && b[1] === 0xd8) return 'jpg';
  if (b[0] === 0x89 && b[1] === 0x50) return 'png';
  if (b[0] === 0x47 && b[1] === 0x49) return 'gif';
  if (b.slice(8, 12).toString() === 'WEBP') return 'webp';
  return null;
}

// keš: dir – fascikla u podaci/; dozvoljen – oblik id-ja; izvor(id) → { datoteka, sirina, sajt? } ili null
function napraviKes({ dir, dozvoljen, izvor, maks }) {
  const DIR = path.join(__dirname, '..', 'podaci', dir);
  const uToku = new Map(); // id -> Promise<putanja|null>
  const neuspeh = new Map(); // id -> vreme neuspeha (ne pokušavaj ponovo 10 min)
  // već nađene datoteke (u otkrivanju 40 telefona traži iste slike – bez četiri provere diska po zahtevu)
  const nadjeno = new Map(); // id -> putanja
  function nadji(id) {
    const f0 = nadjeno.get(id);
    if (f0) return f0;
    for (const ext of Object.keys(TIPOVI)) {
      const f = path.join(DIR, `${id}.${ext}`);
      if (fs.existsSync(f)) { nadjeno.set(id, f); return f; }
    }
    return null;
  }
  function pripremi(id) {
    id = String(id);
    if (!dozvoljen.test(id)) return Promise.resolve(null);
    const ima = nadji(id);
    if (ima) return Promise.resolve(ima);
    if (uToku.has(id)) return uToku.get(id);
    if (Date.now() - (neuspeh.get(id) || 0) < 600e3) return Promise.resolve(null);
    const iz = izvor(id);
    if (!iz) return Promise.resolve(null);
    const p = (async () => {
      try {
        const url = `https://${iz.sajt || 'commons.wikimedia.org'}/wiki/Special:FilePath/${encodeURIComponent(iz.datoteka.replace(/ /g, '_'))}?width=${iz.sirina}`;
        const r = await fetch(url, { headers: { 'User-Agent': 'SkvizBonus/1.0 (porodicni kviz)' }, signal: AbortSignal.timeout(20000) });
        if (!r.ok) throw new Error(r.status);
        const b = Buffer.from(await r.arrayBuffer());
        const ext = b.length <= maks && vrsta(b);
        if (!ext) throw new Error('nije slika');
        fs.mkdirSync(DIR, { recursive: true });
        const f = path.join(DIR, `${id}.${ext}`);
        fs.writeFileSync(f + '.tmp', b);
        fs.renameSync(f + '.tmp', f);
        return f;
      } catch (e) {
        neuspeh.set(id, Date.now());
        return null;
      } finally {
        uToku.delete(id);
      }
    })();
    uToku.set(id, p);
    return p;
  }
  async function posalji(res, id) {
    const f = await pripremi(id);
    if (!f) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('nema'); }
    const ext = path.extname(f).slice(1);
    res.writeHead(200, { 'Content-Type': TIPOVI[ext], 'Cache-Control': 'public, max-age=2592000' });
    // datoteka obrisana ispod nas (ručno čišćenje keša) – sledeći zahtev je preuzima ponovo
    fs.createReadStream(f).on('error', () => { nadjeno.delete(String(id)); res.destroy(); }).pipe(res);
  }
  return { pripremi, posalji, ima: (id) => dozvoljen.test(String(id)) && !!nadji(String(id)) };
}

// GET /api/slika-bonus?q=Q123 – ličnosti („Na slovo…“) i stavke igre „Poređaj!“
const zaBonus = napraviKes({
  dir: 'bonus-slike', dozvoljen: /^Q\d+$/, maks: 3e6,
  // slika iz „Poređaj!“ ima prednost: za države je to zastava (u rečniku „Na slovo…“ je pejzaž)
  izvor: (q) => { const d = poredaj.slikaZa(q) || bonus.slikaZa(q); return d ? { datoteka: d, sirina: 320 } : null; },
});
// GET /api/slika-detalj?id=Q123 (ili F3 – freske) – igra „Detalj“
const zaDetalj = napraviKes({ dir: 'detalj-slike', dozvoljen: /^[QF]\d+$/, maks: 8e6, izvor: (id) => detalj.slikaZa(id) });

// Vremeplov: slika po imenu datoteke; ime u kešu je heš imena datoteke
const poDatoteci = new Map(); // id → datoteka
const zaDatoteke = napraviKes({
  dir: 'bonus-slike', dozvoljen: /^f[0-9a-f]{16}$/, maks: 3e6,
  izvor: (id) => (poDatoteci.has(id) ? { datoteka: poDatoteci.get(id), sirina: 320, sajt: 'en.wikipedia.org' } : null),
});
function idDatoteke(datoteka) {
  const id = 'f' + crypto.createHash('sha1').update(datoteka).digest('hex').slice(0, 16);
  poDatoteci.set(id, datoteka);
  return id;
}
const pripremiDatoteku = (datoteka) => (datoteka ? zaDatoteke.pripremi(idDatoteke(datoteka)) : Promise.resolve(null));

// GET /api/slika-bonus?q=Q123  (i /api/slika-vremeplov?f=<datoteka> – server.js proveri da je datoteka iz zbirke)
const posalji = (res, q, datoteka) => (datoteka ? zaDatoteke.posalji(res, idDatoteke(datoteka)) : zaBonus.posalji(res, q));

module.exports = { pripremi: zaBonus.pripremi, pripremiDatoteku, posalji, detalj: zaDetalj };
