// Bonus igra „Detalj“: kreće se od jako uvećanog isečka slike (umetnička slika, freska, građevina, manastir,
// životinja), pa se slika polako odzumira. Igrač bira jedan od četiri odgovora kad god hoće: raniji tačan odgovor
// donosi više poena, a pogrešan ga isključuje iz runde (jedan odgovor po rundi).
// Isti kôd koristi server (bodovanje po vremenu – lib/soba.js, izbor slike – lib/detalj.js) i telefon (uvećanje):
// svi telefoni i TV računaju isti kadar iz serverskog vremena početka, pa svi vide isto u istom trenutku.
(function (koren, f) {
  const D = f();
  if (typeof module === 'object' && module.exports) module.exports = D;
  else koren.Detalj = D;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const PRIPREMA = 2500; // ms od „slika spremna“ do početka (telefoni za to vreme učitaju sliku)
  const ZUM = 22000; // ms odzumiranja (od najvećeg uvećanja do cele slike)
  const DRZI = 5000; // ms cele slike posle odzumiranja
  const TRAJANJE = ZUM + DRZI;
  const MAX = 500, MIN = 100; // poena za tačan odgovor: odmah → MAX, na celoj slici → MIN
  const NAJBRZI = 100; // bonus za najbržeg tačnog

  const ogr = (x, a, b) => Math.max(a, Math.min(b, x));
  // širina umanjene slike koju server preuzima: najviše 1280 px u širinu i 1600 px po dužoj strani
  const sirinaSlike = (w, h) => Math.round(Math.min(w, 1280, (1600 * w) / h));
  // početno uvećanje: što je slika veća, to se više uvećava (manja slika bi bila samo mutna mrlja)
  function pocetniZum(w, h) {
    const sw = sirinaSlike(w, h), sh = (h * sw) / w;
    return Math.round(ogr(Math.min(sw, sh) / 110, 2.5, 6) * 10) / 10;
  }
  // uvećanje u trenutku t (ms od početka): eksponencijalno – oko ravnomerno „odlazi“ od detalja
  function zum(t, Z0) {
    const p = ogr(t / ZUM, 0, 1);
    return Z0 ** (1 - p);
  }
  function bodovi(ms) {
    const p = ogr(ms / ZUM, 0, 1);
    return Math.round((MIN + (MAX - MIN) * (1 - p)) / 10) * 10;
  }

  // okvir na ekranu: odnos širine i visine (preduge slike dobijaju trake sa strane) i položaj slike u okviru (0–1)
  function okvir(w, h) {
    const a = w / h;
    const odnos = ogr(a, 0.62, 1.9);
    const slika = a > odnos ? { x: 0, y: (1 - odnos / a) / 2, w: 1, h: odnos / a } : { x: (1 - a / odnos) / 2, y: 0, w: a / odnos, h: 1 };
    return { odnos, slika };
  }
  // CSS transformacija pozornice (transform-origin 0 0) za uvećanje s: na najvećem uvećanju u sredini je tačka
  // (udeo slike 0–1), a kako se odzumira, kadar klizi ka sredini slike; kadar ne izlazi van slike
  function pogled(s, Z0, tacka, ok) {
    const R = ok.slika;
    const k = Z0 > 1 ? ogr((s - 1) / (Z0 - 1), 0, 1) : 0;
    const pola = 1 / (2 * s);
    const osa = (o, d, t) => {
      let c = 0.5 + (o + t * d - 0.5) * k;
      if (d >= 2 * pola) c = ogr(c, o + pola, o + d - pola); else c = o + d / 2;
      return c;
    };
    const cx = osa(R.x, R.w, tacka.x), cy = osa(R.y, R.h, tacka.y);
    return `scale(${s.toFixed(4)}) translate(${((pola - cx) * 100).toFixed(3)}%, ${((pola - cy) * 100).toFixed(3)}%)`;
  }

  return { PRIPREMA, ZUM, DRZI, TRAJANJE, MAX, MIN, NAJBRZI, sirinaSlike, pocetniZum, zum, bodovi, okvir, pogled };
});
