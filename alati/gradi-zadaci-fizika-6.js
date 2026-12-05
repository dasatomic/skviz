// Gradi kvizovi/razred6-fizika-zadaci/kviz.json
// Izvor zadataka iz fizike za 6. razred (kompaktan zapis + pomoćne funkcije za crteže i scene) je u alati/fizika-zadaci-6/.
// Posle izmene:  node alati/gradi-zadaci-fizika-6.js && npm run proveri      (--suvo = samo provera, bez upisa)
const fs = require('fs');
const path = require('path');
const KOREN = path.join(__dirname, '..');

const A = require('./fizika-zadaci-6/osnova');
const { lekcije, zadaci } = A;

// teme redom (svaki fajl dodaje zadatke svojih lekcija)
for (const tema of ['1-kretanje', '2-sila', '3-merenje', '4-masa-i-gustina', '5-pritisak']) {
  const f = path.join(__dirname, 'fizika-zadaci-6', tema + '.js');
  if (fs.existsSync(f)) require(f)(A);
}
zadaci.sort((a, b) => a.lekcija - b.lekcija);
for (const [i, l] of lekcije.entries()) { const n = zadaci.filter((z) => z.lekcija === i + 1).length; if (n && n < 10) console.warn('⚠ lekcija', i + 1, l.naziv, 'ima samo', n, 'zadataka'); }
if (process.argv.includes('--suvo')) { console.log(zadaci.length, 'zadataka (bez upisa)'); process.exit(0); }

// ════════════════ upis ════════════════
const kviz = {
  naziv: '6. razred · Fizika – zadaci',
  ikona: '🧮',
  boja: '#4834d4',
  opis: 'Računski zadaci iz fizike za rešavanje na papiru, sa animacijama i detaljnim rešenjem korak po korak',
  redosled: 18.4,
  oblast: 'fizika-zadaci',
  razred: 6,
  zadaci: true,
  uOpstem: false,
  lekcije,
  pitanja: zadaci,
};
const dir = path.join(KOREN, 'kvizovi', 'razred6-fizika-zadaci');
fs.mkdirSync(dir, { recursive: true });
// formule napisane kao običan tekst idu u $…$ (alati/mat-zapis.js)
for (const p of kviz.pitanja) require('./mat-zapis').umotajPitanje(p);
fs.writeFileSync(path.join(dir, 'kviz.json'), JSON.stringify(kviz, null, 1) + '\n');
const po = {};
for (const z of zadaci) po[z.lekcija] = (po[z.lekcija] || []).concat(z.tezina);
for (const [l, t] of Object.entries(po)) console.log(l, lekcije[l - 1].naziv, t.length, 'težine', t.join(''));
const sc = zadaci.filter((z) => z.mediji?.vrsta === 'fizika' || z.resenje.some((k) => k.crtez?.vrsta === 'fizika')).length;
console.log(zadaci.length, 'zadataka;', sc, 'sa animiranom scenom;', zadaci.filter((z) => z.mediji || z.resenjeCrtez).length, 'sa crtežom');
