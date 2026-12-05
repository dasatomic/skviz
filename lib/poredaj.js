// Bonus igra „Poređaj!“ – izbor teme i pet stavki iz podaci/poredaj.json (gradi alati/gradi-poredaj.js).
// Teme se biraju po oblasti kviza (geografija, biologija, sport…; „Opšte znanje“ – sve), a stavke među najpoznatijima
// u temi, tako da se susedne vrednosti jasno razlikuju (odnos/razlika iz teme) – podaci iz Wikidate i zaokružene
// vrednosti za životinje ne smeju da odluče redosled.
const fs = require('fs');
const path = require('path');
const Poredaj = require('../public/poredaj.js');

const DATOTEKA = path.join(__dirname, '..', 'podaci', 'poredaj.json');
let podaci = null;
const poQ = new Map();
function ucitaj() {
  try {
    podaci = JSON.parse(fs.readFileSync(DATOTEKA, 'utf8'));
  } catch (e) {
    console.error('podaci/poredaj.json:', e.message);
    podaci = { teme: [] };
  }
  poQ.clear();
  for (const t of podaci.teme) for (const s of t.stavke) if (s.slika && !poQ.has(s.q)) poQ.set(s.q, s.slika);
}
const svi = () => { if (!podaci) ucitaj(); return podaci; };

const promesaj = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// teme za oblast (null = sve)
function teme(oblast) {
  const t = svi().teme.filter((x) => x.stavke.length >= 8);
  // oblast bez svojih tema (npr. „Zabava“, koja igra sve igre) – sve teme
  const svoje = oblast ? t.filter((x) => x.oblasti.includes(oblast)) : t;
  return svoje.length ? svoje : t;
}
const dostupno = (oblast) => teme(oblast).length > 0;

// dve vrednosti se „jasno razlikuju“
function razlikuju(T, a, b) {
  if (T.razlika) return Math.abs(a - b) >= T.razlika;
  return Math.max(a, b) / Math.min(a, b) >= (T.odnos || 1.2);
}

// pet stavki iz najpoznatijih u temi, sve međusobno jasno različite
function izaberiStavke(T, bilo) {
  const n = Poredaj.PO_RUNDI;
  const po = [...T.stavke].sort((a, b) => b.sl - a.sl);
  // krug poznatih (T.izbor iz alati/gradi-poredaj.js, inače 25–70) – deca treba da znaju bar većinu
  let skup = po.slice(0, T.izbor || Math.max(25, Math.min(70, Math.round(po.length * 0.45))));
  const sveze = skup.filter((s) => !bilo.has(`${T.id}:${s.q}`));
  if (sveze.length >= 12) skup = sveze;
  for (let pokusaj = 0; pokusaj < 200; pokusaj++) {
    const izbor = [];
    for (const s of promesaj(skup)) {
      if (izbor.every((x) => razlikuju(T, x.v, s.v))) izbor.push(s);
      if (izbor.length === n) return izbor;
    }
  }
  // pomoć za male teme: iz cele teme
  const izbor = [];
  for (const s of promesaj(po)) { if (izbor.every((x) => razlikuju(T, x.v, s.v))) izbor.push(s); if (izbor.length === n) return izbor; }
  return null;
}

// početni raspored: izmešan, ali ne tačan, ne obrnut i ne „skoro tačan“ (3–7 dobrih parova od 10)
// red[k] = mesto (u tačnom redosledu) stavke koja je prikazana k-ta
function pocetniRed(n) {
  const id = [...Array(n).keys()];
  let red = id;
  for (let i = 0; i < 100; i++) {
    red = promesaj(id);
    const { dobro, ukupno } = Poredaj.parovi(red, id);
    if (dobro >= Math.round(ukupno * 0.3) && dobro <= Math.round(ukupno * 0.7)) break;
  }
  return red;
}

// runda: { tema, stavke (redom kojim ih igrač prvo vidi), tacno (indeksi stavki u tačnom redosledu) }
// bilo = već odigrano ('t:<tema>' i '<tema>:<Q>') – teme se smenjuju, stavke ne ponavljaju dok ima svežih
function napravi(oblast, bilo = []) {
  const sve = teme(oblast);
  if (!sve.length) return null;
  const vec = new Set(bilo);
  // tema koja se najduže nije igrala (pa nasumično među jednakima)
  const zadnje = (T) => bilo.lastIndexOf('t:' + T.id);
  const min = Math.min(...sve.map(zadnje));
  const kandidati = promesaj(sve.filter((T) => zadnje(T) === min));
  for (const T of [...kandidati, ...promesaj(sve)]) {
    const izbor = izaberiStavke(T, vec);
    if (!izbor) continue;
    const opada = T.smer === 'opada';
    const tacnoS = [...izbor].sort((a, b) => (opada ? b.v - a.v : a.v - b.v));
    const red = pocetniRed(tacnoS.length);
    const stavke = red.map((i) => tacnoS[i]);
    return {
      tema: { id: T.id, naziv: T.naziv, ikona: T.ikona, gore: T.gore, dole: T.dole, jed: T.jed },
      stavke: stavke.map((s) => ({ q: s.q, ime: s.ime, v: s.v, ...(s.opis && { opis: s.opis }), ...(s.kako && { kako: s.kako }), ...(s.clanak && { clanak: s.clanak }), slika: s.slika ? `/api/slika-bonus?q=${s.q}` : null })),
      tacno: tacnoS.map((s) => stavke.indexOf(s)),
    };
  }
  return null;
}

const slikaZa = (q) => { svi(); return poQ.get(q) || null; };

module.exports = { ucitaj, teme, dostupno, napravi, slikaZa };
