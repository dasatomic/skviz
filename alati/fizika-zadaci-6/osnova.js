// Zajednički alati za zadatke iz fizike za 6. razred: spisak lekcija (po udžbenicima Fizika 6 sa zbirkom –
// Arhiknjiga/Fondacija Kavčić 2026 (V. Jovanović, T. Marinković) i Zavod za udžbenike 2019 (M. Raspopović)),
// kompaktan zapis zadataka i pomoćne funkcije za crteže. Zadaci su sopstveni (ideje iz zbirki, sopstveni brojevi).
// Svaki fajl teme izvozi funkciju koja dobija ovaj objekat: module.exports = ({ L, Z, K, G, S, … }) => { … }
//
// Mediji zadatka (isto kao u 7. razredu, alati/fizika-zadaci-7/osnova.js):
//   – uz pitanje: animirana fizička scena (S('kretanje', {...}) → public/fizika.js) ili geo crtež (G)
//   – „crtez“ (resenjeCrtez): geo crtež koji se gradi korak po korak u rešenju (elementi sa k, isticanje i)
//   – korak rešenja može imati i svoj crtež: K(tekst, istaknuti, S(...)) – npr. ista scena sa brojevima koji bi u pitanju odali odgovor
//   – „odgovor“ (medijiOdgovora): medij uz tačan odgovor
// Scena uz pitanje ne sme da oda odgovor (lenjir bez brojeva, bez sata, skrij…).
// Tekst: veličine, brojevi i jedinice idu između $…$ (ostaju latinicom); u natpisima crteža reči počinju sa „~“.

const A7 = require('../fizika-zadaci-7/osnova');
const { G, K, S, proveri, blizu, b, r, F, telo, tlo, T, mera, grafik, stubovi } = A7;
const { kvadar, kocka } = require('../zadaci-8/prostor');

const lekcije = [
  ['Brzina i jedinice brzine', 'Kretanje'],
  ['Ravnomerno pravolinijsko kretanje: put i vreme', 'Kretanje'],
  ['Relativnost kretanja', 'Kretanje'],
  ['Promenljivo kretanje i srednja brzina', 'Kretanje'],
  ['Grafičko predstavljanje kretanja', 'Kretanje'],
  ['Susret i sustizanje', 'Kretanje'],
  ['Slaganje sila istog pravca', 'Sila'],
  ['Sila elastičnosti i dinamometar', 'Sila'],
  ['Gravitaciona sila i težina tela', 'Sila'],
  ['Sila trenja i sila otpora sredine', 'Sila'],
  ['Merne jedinice i pretvaranje', 'Merenje'],
  ['Merenje dužine i površine', 'Merenje'],
  ['Merenje zapremine', 'Merenje'],
  ['Merenje vremena', 'Merenje'],
  ['Greške merenja i srednja vrednost', 'Merenje'],
  ['Masa i merenje mase', 'Masa i gustina'],
  ['Gustina', 'Masa i gustina'],
  ['Masa i zapremina pomoću gustine', 'Masa i gustina'],
  ['Pritisak čvrstih tela', 'Pritisak'],
  ['Hidrostatički pritisak i spojeni sudovi', 'Pritisak'],
  ['Atmosferski pritisak', 'Pritisak'],
  ['Paskalov zakon i hidraulična presa', 'Pritisak'],
].map(([naziv, tema]) => ({ naziv, tema }));

const zadaci = [];
let lek = 0;

// Z(težina, pitanje, odgovori [prvi tačan], rešenje [koraci], medij uz pitanje, { crtez, odgovor })
const Z = (tezina, pitanje, odgovori, resenje, mediji, x = {}) => {
  if (new Set(odgovori).size !== 4) throw new Error('Odgovori moraju biti 4 različita: ' + pitanje);
  if (!lek) throw new Error('Zadatak pre L(): ' + pitanje);
  zadaci.push({
    lekcija: lek, tezina, pitanje, odgovori, ...(mediji ? { mediji } : {}), resenje,
    ...(x.crtez ? { resenjeCrtez: x.crtez } : {}), ...(x.odgovor ? { medijiOdgovora: x.odgovor } : {}),
  });
};
const L = (naziv) => { lek = lekcije.findIndex((l) => l.naziv === naziv) + 1; if (!lek) throw new Error(naziv); };

// kvadar sa merama (cigla, akvarijum, kutija): a duž x, b u dubinu, c visina; o = [natpis a, natpis b, natpis c]
// x.boja (0–5) senči strane, x.e dodatni elementi, x.velicina
const kutija = (a, bb, c, o = [], x = {}) => kvadar(a, bb, c, [
  o[0] ? { tx: o[0], at3: [a / 2, -0.12 * Math.max(a, bb, c), 0], b: 3 } : null,
  o[1] ? { tx: o[1], at3: [a + 0.12 * Math.max(a, bb, c), bb / 2, 0], b: 3 } : null,
  o[2] ? { tx: o[2], at3: [-0.16 * Math.max(a, bb, c), 0, c / 2], b: 3 } : null,
  ...(x.e || []),
].filter(Boolean), { imena: false, velicina: x.velicina || 220, ...(x.b !== undefined ? { b: x.b } : {}) });

module.exports = { lekcije, zadaci, G, K, S, Z, L, proveri, blizu, b, r, F, telo, tlo, T, mera, grafik, stubovi, kutija, kvadar, kocka, A5: require('../zadaci-5/osnova') };
