// Bonus igra „Spoj ulicu sa ličnošću“: tri ulice iz naših gradova (mapa sa istaknutom ulicom), a igrač za svaku bira
// po kome je dobila ime – od četiri ličnosti sličnog imena ili titule (tri Aleksandra uz „Bulevar kralja Aleksandra“).
// Na otkrivanju: tačna ličnost sa slikom i pričom o njoj.
// Isti kôd koristi server (izbor ulica, bodovanje, crtanje mape – lib/soba.js, server.js) i telefon;
// ulice su u podaci/ulice.txt, a mape (iz OpenStreetMap-a) u podaci/ulice-mape.json – gradi ih alati/gradi-ulice.js.
(function (koren, f) {
  const U = f();
  if (typeof module === 'object' && module.exports) module.exports = U;
  else koren.Ulice = U;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const PO_RUNDI = 3;
  const TACNO = 300; // poena za tačnu ličnost
  const SVE = 200; // bonus kad su sve tri tačne
  const NAJVISE_IZ_GRADA = 2; // u jednoj rundi – da ne bude sve iz Beograda

  const LAT = { č: 'c', ć: 'c', š: 's', ž: 'z', đ: 'dj' };
  const slug = (s) => String(s).toLowerCase().replace(/[čćšžđ]/g, (c) => LAT[c]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  // „grad|naziv|naziv u OSM-u|tačan|netačan|netačan|netačan|zanimljivost|Q“ po redu (# = komentar)
  function parsiraj(tekst) {
    const ulice = [], greske = [], ids = new Set(), licnosti = new Set();
    String(tekst).split('\n').forEach((red, i) => {
      red = red.trim();
      if (!red || red.startsWith('#')) return;
      const k = red.split('|').map((x) => x.trim());
      const [grad, naziv, osm, tacan, n1, n2, n3, opis, q] = k;
      const odgovori = [tacan, n1, n2, n3];
      if (k.length !== 9) return greske.push(`red ${i + 1}: treba 9 kolona, ima ${k.length}`);
      if (!grad || !naziv || !osm || odgovori.some((o) => !o) || !opis) return greske.push(`red ${i + 1}: prazna kolona`);
      if (new Set(odgovori).size !== 4) return greske.push(`red ${i + 1}: odgovori se ponavljaju`);
      if (q && !/^Q\d+$/.test(q)) return greske.push(`red ${i + 1}: Wikidata „${q}“`);
      const id = slug(`${grad} ${naziv}`);
      if (ids.has(id)) return greske.push(`red ${i + 1}: ulica „${naziv}“ (${grad}) se ponavlja`);
      if (licnosti.has(tacan)) greske.push(`red ${i + 1}: ličnost „${tacan}“ je već tačan odgovor za drugu ulicu`);
      ids.add(id); licnosti.add(tacan);
      ulice.push({ id, grad, naziv, osm, tacan, netacni: [n1, n2, n3], opis, ...(q && { q }) });
    });
    return { ulice, greske };
  }

  // „Ulica kneza Miloša je dobila ime po:“ / „Bulevar despota Stefana je dobio ime po:“
  function pitanje(naziv) {
    const muski = /^(Bulevar|Trg|Kej|Put|Sokak|Venac)\b/i.test(naziv) || /\b(venac|bulevar|trg)$/i.test(naziv);
    return `${naziv} je ${muski ? 'dobio' : 'dobila'} ime po:`;
  }

  const promesaj = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // tri ulice (najviše dve iz istog grada, svaka ličnost jednom); bilo = id-jevi već odigranih ulica.
  // Odgovori su izmešani (isti redosled za sve igrače), `tacan` = indeks tačnog – telefon ga dobija tek na otkrivanju.
  function napravi(svi, bilo = []) {
    const vec = new Set(bilo);
    let izbor = svi.filter((u) => !vec.has(u.id));
    if (izbor.length < PO_RUNDI * 2) izbor = svi;
    const red = promesaj(izbor);
    const uzeto = [];
    const iz = (g) => uzeto.filter((u) => u.grad === g).length;
    const slobodna = (u) => !uzeto.includes(u) && !uzeto.some((x) => x.tacan === u.tacan || x.netacni.includes(u.tacan) || u.netacni.includes(x.tacan));
    for (const u of red) if (uzeto.length < PO_RUNDI && slobodna(u) && iz(u.grad) < NAJVISE_IZ_GRADA) uzeto.push(u);
    for (const u of red) if (uzeto.length < PO_RUNDI && slobodna(u)) uzeto.push(u);
    for (const u of red) if (uzeto.length < PO_RUNDI && !uzeto.includes(u)) uzeto.push(u);
    return uzeto.map((u) => {
      const odgovori = promesaj([u.tacan, ...u.netacni]);
      return { id: u.id, grad: u.grad, naziv: u.naziv, pitanje: pitanje(u.naziv), odgovori, tacan: odgovori.indexOf(u.tacan), opis: u.opis };
    });
  }

  // izbori: [indeks odgovora | null] po ulici
  function bodovi(ulice, izbori) {
    const po = ulice.map((u, i) => (izbori[i] === u.tacan ? TACNO : 0));
    const tacnih = po.filter(Boolean).length;
    return { po, tacnih, poeni: po.reduce((a, b) => a + b, 0), bonus: tacnih === ulice.length ? SVE : 0 };
  }

  // ───────── mapa (SVG) iz podaci/ulice-mape.json ─────────
  // m = metara po jedinici crteža; debljine puteva su u metrima, ali sa granicama da se vide i na velikoj mapi
  const SIRINE = [[6, 1.2, 8], [10, 2, 14], [15, 3, 20], [22, 4.5, 28]]; // [metara, najmanje, najviše] po klasi 0–3
  const BOJE = { pozadina: '#efe9df', zeleno: '#cde7b0', voda: '#9fcbed', ivica: '#c9bfae', put: ['#faf7f2', '#ffffff', '#fff3c4', '#fcd98b'], pruga: '#8d8a85' };
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function svg(m) {
    const sir = (k) => { const [mm, a, b] = SIRINE[k]; return Math.max(a, Math.min(b, mm / m.m)); };
    const putanja = (d, stil) => (d ? `<path d="${d}" ${stil}/>` : '');
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.w} ${m.h}">`;
    s += `<rect width="${m.w}" height="${m.h}" fill="${BOJE.pozadina}"/>`;
    s += putanja(m.zeleno, `fill="${BOJE.zeleno}"`);
    s += putanja(m.voda, `fill="${BOJE.voda}" fill-rule="evenodd"`);
    s += '<g fill="none" stroke-linecap="round" stroke-linejoin="round">';
    s += putanja(m.pruga, `stroke="${BOJE.pruga}" stroke-width="${Math.max(1.5, 3 / m.m).toFixed(1)}" stroke-dasharray="10 7"`);
    for (let k = 0; k <= 3; k++) s += putanja(m.put[k], `stroke="${BOJE.ivica}" stroke-width="${(sir(k) + 2).toFixed(1)}"`);
    for (let k = 0; k <= 3; k++) s += putanja(m.put[k], `stroke="${BOJE.put[k]}" stroke-width="${sir(k).toFixed(1)}"`);
    // istaknuta ulica: oreol, tamna ivica, jarka crvena
    const su = Math.max(9, Math.min(30, sir(m.k ?? 1) * 1.5));
    s += putanja(m.ulica, `stroke="#ff2d55" stroke-opacity=".25" stroke-width="${(su * 3).toFixed(1)}"`);
    s += putanja(m.ulica, `stroke="#7d0a1e" stroke-width="${(su + 4).toFixed(1)}"`);
    s += putanja(m.ulica, `stroke="#ff2d55" stroke-width="${su.toFixed(1)}"`);
    s += '</g>';
    // razmernik i izvor podataka
    const cilj = m.w * 0.22 * m.m;
    const metara = [50, 100, 200, 250, 500, 1000, 2000, 2500, 5000].reduce((a, b) => (Math.abs(b - cilj) < Math.abs(a - cilj) ? b : a));
    const d = metara / m.m, x = 24, y = m.h - 26;
    s += `<g font-family="sans-serif" font-size="26" fill="#333"><rect x="${x - 10}" y="${y - 40}" width="${(d + 20).toFixed(0)}" height="56" rx="8" fill="#fff" fill-opacity=".75"/>`;
    s += `<path d="M${x} ${y - 10}v10h${d.toFixed(1)}v-10" fill="none" stroke="#333" stroke-width="3"/><text x="${x + d / 2}" y="${y - 14}" text-anchor="middle">${metara >= 1000 ? metara / 1000 + ' km' : metara + ' m'}</text>`;
    s += `<text x="${m.w - 12}" y="${m.h - 12}" text-anchor="end" font-size="18" fill="#555" fill-opacity=".85">© OpenStreetMap</text></g>`;
    return s + '</svg>';
  }

  return { PO_RUNDI, TACNO, SVE, slug, parsiraj, pitanje, napravi, bodovi, svg, esc };
});
