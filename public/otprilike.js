// Bonus igra „Otprilike“: pitanja na koja skoro niko ne zna tačan odgovor, ali se može proceniti
// („Koliko kostiju ima mačka?“, „Koliko je Dunav dugačak?“). Igrač upiše broj, a poeni zavise od toga
// KOLIKO PUTA je promašio (logaritamsko odstupanje): 2 000 umesto 1 000 je isti promašaj kao 20 umesto 10.
// Zato dete koje dobro proceni red veličine može da pobedi odraslog.
// Pitanja su u kviz.json predmeta (polje "procene" – lib/kvizovi.js), svaki predmet ima svoja, a „Opšte znanje“ meša sve.
// Isti kôd koristi server (izbor pitanja, bodovanje – lib/soba.js) i telefon (unos, skala na otkrivanju).
(function (koren, f) {
  const O = f();
  if (typeof module === 'object' && module.exports) module.exports = O;
  else koren.Otprilike = O;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const PO_RUNDI = 3;
  const MAX = 300; // poena po pitanju
  const TACNO = 100; // bonus za pogodak (do 2% od tačnog)
  const NAJVISE = 1e100; // najveći broj koji se može upisati (52! ≈ 8·10⁶⁷)

  // proveri jednu stavku iz kviz.json → poruka o grešci ili null
  function mana(p) {
    if (!p || typeof p !== 'object') return 'nije objekat';
    if (typeof p.pitanje !== 'string' || !p.pitanje.trim()) return 'nema pitanja';
    if (typeof p.odgovor !== 'number' || !(p.odgovor > 0) || p.odgovor >= NAJVISE) return `odgovor mora biti pozitivan broj („${p.odgovor}“)`;
    if (p.jedinica !== undefined && typeof p.jedinica !== 'string') return 'jedinica mora biti tekst';
    if (typeof p.zanimljivost !== 'string' || !p.zanimljivost.trim()) return 'nema zanimljivosti';
    return null;
  }

  const promesaj = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // tri pitanja (iz različitih predmeta, kad ih ima više), bez već odigranih dok ima svežih
  function napravi(svi, bilo = []) {
    const vec = new Set(bilo);
    let izbor = svi.filter((p) => !vec.has(p.id));
    if (izbor.length < PO_RUNDI) izbor = svi;
    const red = promesaj(izbor);
    const uzeto = [];
    const oblasti = new Set();
    for (const p of red) { if (uzeto.length >= PO_RUNDI) break; if (!oblasti.has(p.oblast)) { uzeto.push(p); oblasti.add(p.oblast); } }
    for (const p of red) { if (uzeto.length >= PO_RUNDI) break; if (!uzeto.includes(p)) uzeto.push(p); }
    return uzeto;
  }

  // ───────── unos broja ─────────
  // „2 850“, „2.850“ (tačka kao razdvajač hiljada), „2,5“ i „2.5“ (decimale), „1e6“ → broj; inače null
  function citaj(s) {
    s = String(s ?? '').trim().replace(/[\s  '_]/g, '');
    if (!s) return null;
    // 8·10^67, 8*10^67, 10^6
    const st = s.match(/^(\d+(?:[.,]\d+)?)?[*x×·]?10\^(\d{1,2})$/i);
    if (st) { const x = (st[1] ? Number(st[1].replace(',', '.')) : 1) * 10 ** Number(st[2]); return x > 0 && x < NAJVISE ? x : null; }
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) && !/^0\./.test(s)) s = s.replace(/\./g, '').replace(',', '.'); // 2.850 / 1.500.000,5
    else if (/^\d{1,3}(,\d{3}){2,}$/.test(s)) s = s.replace(/,/g, ''); // 1,500,000
    else s = s.replace(',', '.');
    if (!/^(\d+\.?\d*|\.\d+)(e\d{1,2})?$/i.test(s)) return null;
    const x = Number(s);
    return Number.isFinite(x) && x > 0 && x < NAJVISE ? x : null;
  }

  // ───────── bodovanje ─────────
  // faktor promašaja (uvek ≥ 1): 2 = dvostruko više ili upola manje
  const faktor = (tacno, procena) => Math.max(tacno, procena) / Math.min(tacno, procena);
  // 300 · (1 − log₁₀ faktora): ×1,1 → 290, ×1,5 → 250, ×2 → 210, ×3 → 160, ×5 → 90, ×10 i više → 0
  function bodovi(tacno, procena) {
    const f = faktor(tacno, procena);
    const poeni = Math.round((MAX * Math.max(0, 1 - Math.log10(f))) / 10) * 10;
    let bonus = 0, oznaka = '';
    if (f <= 1.02) { bonus = TACNO; oznaka = 'Pogodak!'; }
    else if (f <= 1.1) oznaka = 'Za dlaku!';
    else if (f <= 1.3) oznaka = 'Blizu!';
    else if (f >= 10) oznaka = 'Promašen red veličine';
    return { f, poeni, bonus, oznaka };
  }

  // ───────── prikaz brojeva ─────────
  // 2850 → „2 850“, 0,35 → „0,35“, 3,7·10²³ za ogromne
  const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
  function broj(x) {
    if (!Number.isFinite(x)) return '';
    if (x >= 1e15 || (x > 0 && x < 1e-4)) {
      const e = Math.floor(Math.log10(x));
      const m = +(x / 10 ** e).toPrecision(3);
      return `${String(m).replace('.', ',')}·10${String(e).split('').map((c) => SUP[c]).join('')}`;
    }
    const z = x >= 100 ? Math.round(x * 100) / 100 : +x.toPrecision(4);
    const [ceo, dec] = String(z).split('.');
    const grupe = ceo.length > 4 ? ceo.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : ceo;
    return dec ? `${grupe},${dec}` : grupe;
  }
  // čitanje velikog broja rečima: 150000000 → „150 miliona“ (ispod 10 000 – prazno)
  function recima(x) {
    if (!Number.isFinite(x) || x < 1e4 || x >= 1e15) return '';
    const [d, oblici] = x >= 1e12 ? [1e12, ['bilion', 'biliona', 'biliona']] : x >= 1e9 ? [1e9, ['milijarda', 'milijarde', 'milijardi']] : x >= 1e6 ? [1e6, ['milion', 'miliona', 'miliona']] : [1e3, ['hiljada', 'hiljade', 'hiljada']];
    const m = +(x / d).toPrecision(3);
    const ceo = Number.isInteger(m);
    const j = m % 10, s = m % 100;
    const oblik = !ceo ? oblici[2] : j === 1 && s !== 11 ? oblici[0] : j >= 2 && j <= 4 && (s < 12 || s > 14) ? oblici[1] : oblici[2];
    return `${String(m).replace('.', ',')} ${oblik}`;
  }
  // „×3“ / „÷3“ – koliko puta je procena veća ili manja od tačnog
  function promasaj(tacno, procena) {
    const f = faktor(tacno, procena);
    if (f <= 1.02) return 'pogodak';
    if (f < 2) return procena > tacno ? `${Math.round((procena / tacno - 1) * 100)}% više` : `${Math.round((1 - procena / tacno) * 100)}% manje`;
    const t = f < 10 ? String(+f.toFixed(1)).replace('.', ',') : broj(Math.round(f));
    return `${t} puta ${procena > tacno ? 'više' : 'manje'}`;
  }

  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ───────── skala na otkrivanju (samo klijent) ─────────
  // logaritamska prava od tačno/100 do tačno·100; tacke: [{ x, boja, ja }] – procene igrača (dalje od ×100 stoje na ivici)
  const W = 1000, P = 50, Y = 70;
  const xSkale = (tacno, x) => {
    const r = Math.max(-2, Math.min(2, Math.log10(x / tacno)));
    return P + ((r + 2) / 4) * (W - 2 * P);
  };
  function skala(tacno, tacke = []) {
    let s = `<svg viewBox="0 0 ${W} 130" class="ot-skala" xmlns="http://www.w3.org/2000/svg">`;
    s += `<rect x="${xSkale(tacno, tacno / 2)}" y="${Y - 16}" width="${xSkale(tacno, tacno * 2) - xSkale(tacno, tacno / 2)}" height="32" rx="16" class="ot-blizu"/>`;
    s += `<line x1="${P}" y1="${Y}" x2="${W - P}" y2="${Y}" class="osa"/>`;
    for (const [k, t] of [[0.01, '÷100'], [0.1, '÷10'], [10, '×10'], [100, '×100']]) {
      const x = xSkale(tacno, tacno * k);
      s += `<line x1="${x}" y1="${Y - 10}" x2="${x}" y2="${Y + 10}" class="crtica"/><text x="${x}" y="${Y + 48}" text-anchor="middle" class="oznaka" data-lat>${t}</text>`;
    }
    // tuđe tačke prvo, moja preko njih
    for (const t of [...tacke].sort((a, b) => !!a.ja - !!b.ja)) {
      const x = xSkale(tacno, t.x).toFixed(1);
      const ivica = Math.abs(Math.log10(t.x / tacno)) > 2;
      s += `<circle cx="${x}" cy="${Y}" r="${t.ja ? 17 : 12}" style="fill:${esc(t.boja)}" class="ot-tacka${t.ja ? ' ja' : ''}${ivica ? ' ivica' : ''}"/>`;
    }
    const x0 = xSkale(tacno, tacno);
    s += `<g class="ot-tacan"><line x1="${x0}" y1="${Y - 34}" x2="${x0}" y2="${Y + 22}" class="stub"/><circle cx="${x0}" cy="${Y - 40}" r="11"/></g>`;
    return s + '</svg>';
  }

  return { PO_RUNDI, MAX, TACNO, NAJVISE, mana, napravi, citaj, faktor, bodovi, broj, recima, promasaj, skala };
});
