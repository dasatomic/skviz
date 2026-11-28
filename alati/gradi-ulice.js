#!/usr/bin/env node
// Mape za bonus igru „Spoj ulicu sa ličnošću“: za svaku ulicu iz podaci/ulice.txt preuzima njenu geometriju i okolinu
// (ulice, reke, parkove, prugu) sa OpenStreetMap-a (Overpass) i sliku ličnosti (Wikidata P18), pa sve upisuje
// u podaci/ulice-mape.json – kompaktne SVG putanje u okviru širine 1000 (crta ih public/ulice.js → Ulice.svg).
//   node alati/gradi-ulice.js            – samo ulice koje još nemaju mapu
//   node alati/gradi-ulice.js --sve      – ponovo sve
//   node alati/gradi-ulice.js <deo id-a> – samo ulice čiji id sadrži zadati tekst
//   node alati/gradi-ulice.js --provera  – bez interneta: da li svaka ulica ima mapu i sliku (npm run proveri)
// Proverava i da li se ličnost (Wikidata u poslednjoj koloni) slaže sa oznakom name:etymology:wikidata ulice u OSM-u.
// Podaci © OpenStreetMap saradnici (ODbL) – natpis je na svakoj mapi.
'use strict';
const fs = require('fs');
const path = require('path');
const Ulice = require('../public/ulice.js');

const KOREN = path.join(__dirname, '..');
const IZVOR = path.join(KOREN, 'podaci', 'ulice.txt');
const CILJ = path.join(KOREN, 'podaci', 'ulice-mape.json');
const OVERPASS = process.env.OVERPASS || 'https://maps.mail.ru/osm/tools/overpass/api/interpreter';
const UA = { 'User-Agent': 'SkvizAlat/1.0 (porodicni kviz, gradi-ulice.js)' };
// okvir grada (jug, zapad, sever, istok) – ulica se traži samo u njemu
const GRADOVI = {
  Beograd: [44.70, 20.25, 44.92, 20.62],
  'Novi Sad': [45.20, 19.70, 45.31, 19.93],
  'Niš': [43.27, 21.80, 43.36, 22.00],
  Kragujevac: [43.97, 20.85, 44.06, 20.97],
  Subotica: [46.05, 19.60, 46.13, 19.72],
};
const W = 1000; // širina mape u jedinicama crteža

const spavaj = (ms) => new Promise((r) => setTimeout(r, ms));
async function overpass(upit) {
  for (let pokusaj = 0; pokusaj < 6; pokusaj++) {
    try {
      const r = await fetch(OVERPASS, { method: 'POST', headers: { ...UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(upit), signal: AbortSignal.timeout(180000) });
      const t = await r.text();
      if (r.ok && t.startsWith('{')) return JSON.parse(t);
      process.stderr.write(` [overpass ${r.status}]`);
    } catch (e) { process.stderr.write(` [overpass ${e.message}]`); }
    await spavaj(5000 * 2 ** pokusaj);
  }
  throw new Error('Overpass ne odgovara');
}
async function wikidata(ids) {
  const r = await fetch(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids.join('|')}&props=labels|claims&languages=sr&format=json`, { headers: UA });
  return (await r.json()).entities || {};
}

// ───────── geometrija ─────────
// lokalna projekcija u metrima (dovoljno tačna za nekoliko kilometara)
function projekcija(lat0, lon0) {
  const kx = 111320 * Math.cos((lat0 * Math.PI) / 180), ky = 110574;
  return (p) => [(p.lon - lon0) * kx, (lat0 - p.lat) * ky];
}
const duzina = (l) => l.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0);

// Ramer–Douglas–Peucker
function uprosti(l, eps) {
  if (l.length < 3) return l;
  const [a, b] = [l[0], l[l.length - 1]];
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  let max = 0, k = 0;
  for (let i = 1; i < l.length - 1; i++) {
    const r = Math.abs(dy * l[i][0] - dx * l[i][1] + b[0] * a[1] - b[1] * a[0]) / d;
    if (r > max) { max = r; k = i; }
  }
  if (max <= eps) return [a, b];
  return [...uprosti(l.slice(0, k + 1), eps).slice(0, -1), ...uprosti(l.slice(k), eps)];
}

// zatvoren prsten (prva = poslednja tačka): deli se na dve polovine kod najdalje tačke, pa svaka uprošćava
function uprostiPrsten(l, eps) {
  let k = 0, max = -1;
  for (let i = 1; i < l.length - 1; i++) { const d = Math.hypot(l[i][0] - l[0][0], l[i][1] - l[0][1]); if (d > max) { max = d; k = i; } }
  if (k === 0) return l;
  return [...uprosti(l.slice(0, k + 1), eps).slice(0, -1), ...uprosti(l.slice(k), eps)];
}

// isecanje linije pravougaonikom [x0,y0,x1,y1] (Liang–Barsky po duži) → više linija
function iseciLiniju(l, [x0, y0, x1, y1]) {
  const delovi = [];
  let cur = null;
  for (let i = 1; i < l.length; i++) {
    let [ax, ay] = l[i - 1], [bx, by] = l[i];
    const dx = bx - ax, dy = by - ay;
    let t0 = 0, t1 = 1, ok = true;
    for (const [p, q] of [[-dx, ax - x0], [dx, x1 - ax], [-dy, ay - y0], [dy, y1 - ay]]) {
      if (p === 0) { if (q < 0) { ok = false; break; } continue; }
      const t = q / p;
      if (p < 0) { if (t > t1) { ok = false; break; } if (t > t0) t0 = t; }
      else { if (t < t0) { ok = false; break; } if (t < t1) t1 = t; }
    }
    if (!ok) { cur = null; continue; }
    const A = [ax + t0 * dx, ay + t0 * dy], B = [ax + t1 * dx, ay + t1 * dy];
    if (!cur || t0 > 0) { cur = [A]; delovi.push(cur); }
    cur.push(B);
    if (t1 < 1) cur = null;
  }
  return delovi.filter((d) => d.length > 1);
}
// isecanje poligona pravougaonikom (Sutherland–Hodgman)
function iseciPoligon(p, [x0, y0, x1, y1]) {
  const ivice = [
    [(t) => t[0] >= x0, (a, b) => [x0, a[1] + ((b[1] - a[1]) * (x0 - a[0])) / (b[0] - a[0])]],
    [(t) => t[0] <= x1, (a, b) => [x1, a[1] + ((b[1] - a[1]) * (x1 - a[0])) / (b[0] - a[0])]],
    [(t) => t[1] >= y0, (a, b) => [a[0] + ((b[0] - a[0]) * (y0 - a[1])) / (b[1] - a[1]), y0]],
    [(t) => t[1] <= y1, (a, b) => [a[0] + ((b[0] - a[0]) * (y1 - a[1])) / (b[1] - a[1]), y1]],
  ];
  let izlaz = p;
  for (const [unutra, presek] of ivice) {
    const ulaz = izlaz;
    izlaz = [];
    if (!ulaz.length) break;
    let s = ulaz[ulaz.length - 1];
    for (const e of ulaz) {
      if (unutra(e)) { if (!unutra(s)) izlaz.push(presek(s, e)); izlaz.push(e); }
      else if (unutra(s)) izlaz.push(presek(s, e));
      s = e;
    }
  }
  return izlaz.length >= 3 ? izlaz : null;
}
// spajanje delova (članova relacije) u zatvorene prstenove
function prstenovi(delovi) {
  const kljuc = (p) => p[0].toFixed(7) + ',' + p[1].toFixed(7);
  const ostalo = delovi.map((d) => [...d]);
  const gotovi = [];
  while (ostalo.length) {
    let r = ostalo.shift();
    let promena = true;
    while (kljuc(r[0]) !== kljuc(r[r.length - 1]) && promena) {
      promena = false;
      for (let i = 0; i < ostalo.length; i++) {
        const d = ostalo[i];
        const kraj = kljuc(r[r.length - 1]);
        if (kljuc(d[0]) === kraj) r = [...r, ...d.slice(1)];
        else if (kljuc(d[d.length - 1]) === kraj) r = [...r, ...[...d].reverse().slice(1)];
        else continue;
        ostalo.splice(i, 1); promena = true; break;
      }
    }
    if (r.length >= 4) gotovi.push(r);
  }
  return gotovi;
}

// putanja u relativnim celobrojnim koracima („M12 30l5 -3 …“)
function putanja(linije, zatvori) {
  let s = '';
  for (const l of linije) {
    const t = l.map((p) => [Math.round(p[0]), Math.round(p[1])]).filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
    if (t.length < 2) continue;
    s += `M${t[0][0]} ${t[0][1]}l` + t.slice(1).map((p, i) => `${p[0] - t[i][0]} ${p[1] - t[i][1]}`).join(' ') + (zatvori ? 'z' : '');
  }
  return s.replace(/ -/g, '-');
}

// klase puteva: 3 – magistralni, 2 – sabirni, 1 – stambeni, 0 – pešački
const KLASA = { motorway: 3, trunk: 3, primary: 3, motorway_link: 2, trunk_link: 2, primary_link: 2, secondary: 2, secondary_link: 2, tertiary: 2, tertiary_link: 1, unclassified: 1, residential: 1, living_street: 1, road: 1, pedestrian: 0 };

// delovi ulice istog imena: grupe spojenih (ili do 60 m udaljenih) puteva; uzima se najduža grupa
function grupisi(putevi) {
  const g = putevi.map((_, i) => i);
  const nadji = (i) => (g[i] === i ? i : (g[i] = nadji(g[i])));
  const blizu = (a, b) => a.some((p) => b.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 60));
  for (let i = 0; i < putevi.length; i++) for (let j = i + 1; j < putevi.length; j++) if (blizu(putevi[i].m, putevi[j].m)) g[nadji(i)] = nadji(j);
  const grupe = {};
  putevi.forEach((p, i) => (grupe[nadji(i)] ||= []).push(p));
  return Object.values(grupe).sort((a, b) => b.reduce((s, p) => s + duzina(p.m), 0) - a.reduce((s, p) => s + duzina(p.m), 0));
}

async function napraviMapu(u) {
  const okvir = GRADOVI[u.grad];
  if (!okvir) throw new Error(`nepoznat grad „${u.grad}“ (dodaj ga u GRADOVI)`);
  const [osmIme, tacka] = u.osm.split('@');
  const ime = osmIme.trim().replace(/"/g, '\\"');
  const d = await overpass(`[out:json][timeout:120];way(${okvir})[highway][name="${ime}"];out geom tags;`);
  const nadjeni = d.elements.filter((e) => e.geometry);
  if (!nadjeni.length) throw new Error(`nema ulice „${u.osm}“ u OSM-u (${u.grad})`);
  const c0 = nadjeni[0].geometry[0];
  const pr0 = projekcija(c0.lat, c0.lon);
  const putevi = nadjeni.map((e) => ({ e, m: e.geometry.map(pr0) }));
  let grupe = grupisi(putevi);
  // više odvojenih ulica istog imena: prednost ima ona sa oznakom ličnosti iz ulice.txt, zatim najbliža tački „@lat,lon“
  // (ako je zadata), pa najduža
  const imaQ = (g) => g.some((p) => p.e.tags['name:etymology:wikidata'] === u.q);
  const sredina = (g) => { const s = g.flatMap((p) => p.e.geometry); return [s.reduce((a, p) => a + p.lat, 0) / s.length, s.reduce((a, p) => a + p.lon, 0) / s.length]; };
  if (grupe.length > 1) {
    const [tl, tn] = tacka ? tacka.split(',').map(Number) : [];
    const daleko = (g) => (tacka ? Math.hypot(sredina(g)[0] - tl, (sredina(g)[1] - tn) * 0.7) : 0);
    grupe = [...grupe].sort((a, b) => imaQ(b) - imaQ(a) || daleko(a) - daleko(b));
    if (process.env.DELOVI) for (const g of grupe) console.log(`\n   deo: ${Math.round(g.reduce((s, p) => s + duzina(p.m), 0))} m, ${sredina(g).map((x) => x.toFixed(4)).join(',')}${imaQ(g) ? ' ✓Q' : ''}`);
  }
  const ulica = grupe[0].map((p) => p.e);
  const etimologija = [...new Set(ulica.map((e) => e.tags['name:etymology:wikidata']).filter(Boolean))];

  // okvir ulice sa marginom; odnos širine i visine između 4:5 i 3:2
  const lat = ulica.flatMap((e) => e.geometry.map((p) => p.lat)), lon = ulica.flatMap((e) => e.geometry.map((p) => p.lon));
  const latC = (Math.min(...lat) + Math.max(...lat)) / 2, lonC = (Math.min(...lon) + Math.max(...lon)) / 2;
  const pr = projekcija(latC, lonC);
  const tacke = ulica.flatMap((e) => e.geometry.map(pr));
  const xs = tacke.map((p) => p[0]), ys = tacke.map((p) => p[1]);
  let sir = Math.max(...xs) - Math.min(...xs), vis = Math.max(...ys) - Math.min(...ys);
  const margina = Math.max(0.16 * Math.max(sir, vis), 220);
  sir += 2 * margina; vis += 2 * margina;
  if (sir / vis < 0.8) sir = vis * 0.8;
  if (sir / vis > 1.5) vis = sir / 1.5;
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const s = W / sir; // jedinica crteža po metru
  const H = Math.round(vis * s);
  const uMapu = (p) => { const [x, y] = pr(p); return [(x - cx) * s + W / 2, (y - cy) * s + H / 2]; };
  const ky = 110574, kx = 111320 * Math.cos((latC * Math.PI) / 180);
  const bbox = [latC - (vis / 2 + 50) / ky, lonC - (sir / 2 + 50) / kx, latC + (vis / 2 + 50) / ky, lonC + (sir / 2 + 50) / kx].map((x) => x.toFixed(5)).join(',');

  const o = await overpass(`[out:json][timeout:170];(
    way(${bbox})[highway~"^(${Object.keys(KLASA).join('|')})$"];
    way(${bbox})[railway=rail][!service];
    way(${bbox})[natural=water]; way(${bbox})[waterway=riverbank];
    rel(${bbox})[natural=water]; rel(${bbox})[waterway=riverbank];
    way(${bbox})[leisure~"^(park|garden)$"]; way(${bbox})[landuse~"^(forest|grass|recreation_ground|cemetery)$"]; way(${bbox})[natural=wood];
    rel(${bbox})[leisure=park]; rel(${bbox})[landuse=forest]; rel(${bbox})[natural=wood];
  );out geom;`);

  const rez = [-30, -30, W + 30, H + 30];
  const eps = 0.8; // uprošćavanje (jedinice crteža)
  const linije = (geom) => iseciLiniju(uprosti(geom.map(uMapu), eps), rez);
  const poligon = (geom) => { const p = iseciPoligon(uprostiPrsten(geom.map(uMapu), eps).slice(0, -1), rez); return p ? [p] : []; };
  const sloj = { put0: [], put1: [], put2: [], put3: [], pruga: [], voda: [], zeleno: [] };
  const ulicaId = new Set(ulica.map((e) => e.id));
  for (const e of o.elements) {
    const t = e.tags || {};
    const voda = t.natural === 'water' || t.waterway === 'riverbank';
    const zeleno = /^(park|garden)$/.test(t.leisure) || /^(forest|grass|recreation_ground|cemetery)$/.test(t.landuse) || t.natural === 'wood';
    if (e.type === 'way' && t.highway && KLASA[t.highway] !== undefined) {
      if (ulicaId.has(e.id) || t.area === 'yes') continue;
      sloj['put' + KLASA[t.highway]].push(...linije(e.geometry));
    } else if (e.type === 'way' && t.railway === 'rail') {
      if (t.tunnel === 'yes') continue;
      sloj.pruga.push(...linije(e.geometry));
    } else if (e.type === 'way' && (voda || zeleno)) {
      if (e.geometry.length < 4) continue;
      sloj[voda ? 'voda' : 'zeleno'].push(...poligon(e.geometry));
    } else if (e.type === 'relation' && (voda || zeleno)) {
      const delovi = e.members.filter((m) => m.type === 'way' && m.geometry && (m.role === 'outer' || m.role === 'inner' || !m.role));
      for (const r of prstenovi(delovi.map((m) => m.geometry.map((p) => [p.lon, p.lat])))) {
        sloj[voda ? 'voda' : 'zeleno'].push(...poligon(r.map(([lon, lat]) => ({ lat, lon }))));
      }
    }
  }
  // istaknuta ulica: sve njene deonice u najdužoj grupi; klasa za debljinu linije
  const klasaUlice = Math.max(...ulica.map((e) => KLASA[e.tags.highway] ?? 1));
  const istaknuta = ulica.flatMap((e) => linije(e.geometry));
  const mapa = {
    w: W, h: H, m: +(1 / s).toFixed(3), k: klasaUlice,
    voda: putanja(sloj.voda, true), zeleno: putanja(sloj.zeleno, true),
    put: [0, 1, 2, 3].map((k) => putanja(sloj['put' + k])), pruga: putanja(sloj.pruga),
    ulica: putanja(istaknuta),
  };
  return { mapa, etimologija, duzina: Math.round(ulica.reduce((a, e) => a + duzina(e.geometry.map(pr)), 0)), grupa: grupe.length };
}

(async () => {
  const { ulice, greske } = Ulice.parsiraj(fs.readFileSync(IZVOR, 'utf8'));
  for (const g of greske) console.error('podaci/ulice.txt: ' + g);
  const arg = process.argv.slice(2);
  if (arg.includes('--provera')) {
    const mape = fs.existsSync(CILJ) ? JSON.parse(fs.readFileSync(CILJ, 'utf8')) : {};
    const bez = ulice.filter((u) => !mape[u.id]), bezSlike = ulice.filter((u) => mape[u.id] && !mape[u.id].slika);
    const visak = Object.keys(mape).filter((id) => !ulice.some((u) => u.id === id));
    if (bez.length) console.error(`ulice bez mape (node alati/gradi-ulice.js): ${bez.map((u) => u.id).join(', ')}`);
    if (bezSlike.length) console.log(`ulice bez slike ličnosti: ${bezSlike.map((u) => u.id).join(', ')}`);
    if (visak.length) console.log(`mape bez ulice u ulice.txt (obrisaće ih sledeća gradnja): ${visak.join(', ')}`);
    console.log(`Ulice: ${ulice.length} u podaci/ulice.txt, ${ulice.length - bez.length} sa mapom.`);
    process.exit(greske.length || bez.length ? 1 : 0);
  }
  const sve = arg.includes('--sve');
  const filter = arg.find((a) => !a.startsWith('--'));
  const staro = fs.existsSync(CILJ) ? JSON.parse(fs.readFileSync(CILJ, 'utf8')) : {};
  const novo = {};
  for (const u of ulice) if (staro[u.id]) novo[u.id] = staro[u.id];

  // slike i imena ličnosti (Wikidata)
  const qs = [...new Set(ulice.map((u) => u.q).filter(Boolean))];
  const ent = {};
  for (let i = 0; i < qs.length; i += 40) Object.assign(ent, await wikidata(qs.slice(i, i + 40)));

  let problema = greske.length;
  for (const u of ulice) {
    if (filter ? !u.id.includes(filter) : !sve && novo[u.id]) {
      if (novo[u.id] && ent[u.q]) novo[u.id].slika = ent[u.q].claims?.P18?.[0]?.mainsnak?.datavalue?.value || null;
      continue;
    }
    process.stdout.write(`${u.id} …`);
    try {
      const { mapa, etimologija, duzina: dz, grupa } = await napraviMapu(u);
      const slika = ent[u.q]?.claims?.P18?.[0]?.mainsnak?.datavalue?.value || null;
      novo[u.id] = { ...mapa, slika };
      const vel = JSON.stringify(novo[u.id]).length;
      console.log(` ${dz} m${grupa > 1 ? ` (${grupa} odvojenih delova istog imena – izabran jedan)` : ''}, ${(vel / 1024).toFixed(0)} KB${slika ? '' : ', BEZ SLIKE'}`);
      if (etimologija.length && !etimologija.includes(u.q)) {
        problema++;
        console.log(`   ⚠ OSM kaže da je ulica nazvana po ${etimologija.join(', ')}, a u ulice.txt je ${u.q} (${ent[u.q]?.labels?.sr?.value || '?'})`);
      }
    } catch (e) {
      problema++;
      console.log(` ⚠ ${e.message}`);
    }
    fs.writeFileSync(CILJ, JSON.stringify(novo, null, 0).replace(/\},"/g, '},\n"') + '\n');
    await spavaj(1500);
  }
  fs.writeFileSync(CILJ, JSON.stringify(novo, null, 0).replace(/\},"/g, '},\n"') + '\n');
  const bez = ulice.filter((u) => !novo[u.id]);
  console.log(`\n${Object.keys(novo).length} mapa u podaci/ulice-mape.json (${(fs.statSync(CILJ).size / 1024).toFixed(0)} KB)${bez.length ? `; bez mape: ${bez.map((u) => u.id).join(', ')}` : ''}`);
  process.exit(problema ? 1 : 0);
})();
