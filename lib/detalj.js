// Bonus igra „Detalj“ – izbor slike i četiri ponuđena odgovora iz podaci/detalj.json (gradi alati/gradi-detalj.js).
// Kategorije se biraju po oblasti kviza (umetnost → slike, građevine i freske; manastiri → manastiri i freske;
// biologija → životinje; zabava → slike, građevine i životinje; „Opšte znanje“ – sve). Netačni odgovori su iz iste
// kategorije (kod životinja iz iste klase, ako ih ima dovoljno), a kod fresaka su to drugi manastiri.
const fs = require('fs');
const path = require('path');
const Detalj = require('../public/detalj.js');

const DATOTEKA = path.join(__dirname, '..', 'podaci', 'detalj.json');
let podaci = null;
const poId = new Map();
function ucitaj() {
  try {
    podaci = JSON.parse(fs.readFileSync(DATOTEKA, 'utf8'));
  } catch (e) {
    console.error('podaci/detalj.json:', e.message);
    podaci = { kategorije: [] };
  }
  poId.clear();
  for (const k of podaci.kategorije) for (const s of k.stavke) poId.set(s.q, s);
}
const svi = () => { if (!podaci) ucitaj(); return podaci; };

const promesaj = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function kategorije(oblast) {
  const k = svi().kategorije.filter((x) => x.stavke.length >= 4);
  // oblast bez svojih kategorija – sve
  const svoje = oblast ? k.filter((x) => x.oblasti.includes(oblast)) : k;
  return svoje.length ? svoje : k;
}
const dostupno = (oblast) => kategorije(oblast).length > 0;

// tri netačna odgovora: različiti nazivi iz iste grupe (klasa životinja), pa iz cele kategorije
function netacni(K, s) {
  const izvor = K.odgovoriIz ? svi().kategorije.find((x) => x.id === K.odgovoriIz) : K;
  const imena = (lista) => promesaj([...new Set(lista.map((x) => x.ime))]).filter((x) => x !== s.ime);
  const ista = s.grupa ? imena(izvor.stavke.filter((x) => x.grupa === s.grupa)) : [];
  const ostala = imena([...izvor.stavke, ...(K.odgovoriIz ? K.stavke : [])]);
  return [...new Set([...ista, ...ostala])].slice(0, 3);
}

// runda: slika (id), kategorija, odgovori (promešani), tacan (indeks), tačka uvećanja i početno uvećanje
// bilo = već odigrano ('k:<kat>' i 's:<id>'); kesirano(id) – kad je zadato, prednost imaju već preuzete slike
// (npr. posle neuspelog preuzimanja, kad server nema internet)
function napravi(oblast, bilo = [], kesirano = null) {
  const sve = kategorije(oblast);
  if (!sve.length) return null;
  const vec = new Set(bilo);
  const zadnje = (K) => bilo.lastIndexOf('k:' + K.id);
  const min = Math.min(...sve.map(zadnje));
  const K = promesaj(sve.filter((x) => zadnje(x) === min))[0];
  let skup = K.stavke.filter((s) => !vec.has('s:' + s.q));
  if (skup.length < 3) skup = K.stavke;
  if (kesirano) { const k = skup.filter((s) => kesirano(s.q)); if (k.length) skup = k; }
  // poznatije slike češće: prednost polovini sa više Vikipedija
  const po = [...skup].sort((a, b) => b.sl - a.sl);
  const s = promesaj(po.slice(0, Math.max(3, Math.ceil(po.length * 0.6))))[0];
  const odgovori = promesaj([s.ime, ...netacni(K, s)]);
  // tačka uvećanja: oko sredine slike (tamo je obično ono što je na slici), ne na samoj ivici
  const tacka = { x: Math.round((0.33 + Math.random() * 0.34) * 1000) / 1000, y: Math.round((0.3 + Math.random() * 0.38) * 1000) / 1000 };
  return {
    id: s.q, kat: { id: K.id, naziv: K.naziv, ikona: K.ikona, pitanje: K.pitanje },
    odgovori, tacan: odgovori.indexOf(s.ime), tacka, zum: Detalj.pocetniZum(s.w, s.h), w: s.w, h: s.h,
    info: {
      ime: s.ime, ...(s.naslov && { naslov: s.naslov }), ...(s.autor && { autor: s.autor }), ...(s.godina && { godina: s.godina }),
      ...(s.opis && { opis: s.opis }), ...(s.clanak && { clanak: s.clanak }),
      autorSlike: s.autorSlike || '', licenca: s.licenca || '', commons: s.slika,
    },
  };
}

// za keš slika (lib/slike-bonus.js): datoteka na Commons-u i širina umanjene slike
function slikaZa(id) {
  svi();
  const s = poId.get(String(id));
  return s ? { datoteka: s.slika, sirina: Detalj.sirinaSlike(s.w, s.h) } : null;
}

module.exports = { ucitaj, kategorije, dostupno, napravi, slikaZa };
