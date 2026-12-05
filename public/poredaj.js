// Bonus igra „Poređaj!“: pet stavki (države, planine, planete, životinje, stadioni…) treba prevući u tačan redosled
// po zadatom broju (broj stanovnika, visina, prečnik, brzina…). Bodovanje meri koliko je PAROVA u dobrom redosledu
// (od 10 parova za 5 stavki), pa i delimično tačan redosled donosi poene.
// Isti kôd koristi server (bodovanje – lib/soba.js, izbor teme i stavki – lib/poredaj.js) i telefon (prikaz vrednosti).
(function (koren, f) {
  const P = f();
  if (typeof module === 'object' && module.exports) module.exports = P;
  else koren.Poredaj = P;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const PO_RUNDI = 5;
  const PO_PARU = 50; // poena po paru u dobrom redosledu (10 parova → 500)
  const SAVRSENO = 150; // bonus za ceo tačan redosled
  const VREME = 45000; // ms za ređanje

  // red = indeksi stavki odozgo nadole (kako ih je igrač poređao); tacno = indeksi u tačnom redosledu
  function parovi(red, tacno) {
    const rang = new Map(tacno.map((x, i) => [x, i]));
    let dobro = 0, ukupno = 0;
    for (let i = 0; i < red.length; i++) for (let j = i + 1; j < red.length; j++) {
      ukupno++;
      if (rang.get(red[i]) < rang.get(red[j])) dobro++;
    }
    return { dobro, ukupno };
  }
  function bodovi(red, tacno) {
    const { dobro, ukupno } = parovi(red, tacno);
    return { dobro, ukupno, poeni: dobro * PO_PARU, savrseno: dobro === ukupno };
  }
  // red mora biti permutacija 0..n-1
  function ispravanRed(red, n) {
    return Array.isArray(red) && red.length === n && red.every((x) => Number.isInteger(x) && x >= 0 && x < n) && new Set(red).size === n;
  }

  // ───────── prikaz vrednosti (srpski zapis: 1.234.567 i 3,5) ─────────
  function broj(v, dec = 0) {
    const [c, d] = Math.abs(v).toFixed(dec).split('.');
    return (v < 0 ? '−' : '') + c.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d && +d ? ',' + d.replace(/0+$/, '') : '');
  }
  // do 3 značajne cifre za decimalne brojeve
  const znacajno = (v) => broj(v, v >= 100 ? 0 : v >= 10 ? 1 : 2);
  const godinaRec = (n) => (Number.isInteger(n) && n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'godine' : 'godina');
  function vrednost(v, jed) {
    if (v == null) return '';
    switch (jed) {
      case 'stanovnika':
        if (v >= 1e9) return `${znacajno(v / 1e9)} mlrd. stanovnika`;
        if (v >= 1e6) return `${znacajno(v / 1e6)} mil. stanovnika`;
        return `${broj(v)} stanovnika`;
      case 'kg':
        if (v >= 1000) return `${znacajno(v / 1000)} t`;
        if (v >= 1) return `${znacajno(v)} kg`;
        if (v >= 0.001) return `${znacajno(v * 1000)} g`;
        return `${znacajno(v * 1e6)} mg`;
      case 'godina':
        if (v < 1) { const n = Math.round(v * 52); return `oko ${n} ${n === 1 ? 'nedelja' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'nedelje' : 'nedelja'}`; }
        return `oko ${znacajno(v)} ${godinaRec(v)}`;
      case 'godina osnivanja': return `${v}.`;
      case 'km/h': return `${znacajno(v)} km/h`;
      case 'mil. km': return `${znacajno(v)} mil. km`;
      case 'mesta': return `${broj(v)} mesta`;
      default: return `${v >= 100 ? broj(Math.round(v)) : znacajno(v)} ${jed}`;
    }
  }

  return { PO_RUNDI, PO_PARU, SAVRSENO, VREME, parovi, bodovi, ispravanRed, vrednost, broj };
});
