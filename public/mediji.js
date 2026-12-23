// Prikaz interaktivnih medija u pitanjima: slike, melodije, Morzeova azbuka, 3D molekuli,
// geometrijska tela, Borov model atoma, planete, DNK, mape, sat, emodži-rebusi, SVG.
// Svaki prikazivač vraća funkciju za čišćenje (zaustavlja animacije/zvuk).
'use strict';
(() => {

// tekst iz kviz.json koji ulazi u HTML (opis, oznake na mapi, formula) – uvek kao tekst, ne kao oznake
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const Zvuk = (() => {
  let ctx = null;
  let ugaseno = false;
  try { ugaseno = localStorage.getItem('tiho') === '1'; } catch {}
  let bus = null, reverb = null;
  const aktivni = new Set();

  // veštački odjek (dvorana): stereo šum koji se postepeno gasi – daje „snimljen“ zvuk umesto zujalice
  function napraviOdjek(a) {
    const len = Math.floor(a.sampleRate * 1.4);
    const buf = a.createBuffer(2, len, a.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      // šum kroz niskopropusni filter koji se vremenom zatvara (visoki tonovi se u dvorani brže gase)
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        lp += (0.6 - 0.5 * t) * ((Math.random() * 2 - 1) - lp);
        d[i] = lp * Math.pow(1 - t, 2.4) * 1.6;
      }
    }
    return buf;
  }

  function c() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const kompresor = ctx.createDynamicsCompressor();
      kompresor.threshold.value = -16;
      kompresor.knee.value = 24;
      kompresor.ratio.value = 6;
      kompresor.attack.value = 0.004;
      kompresor.release.value = 0.25;
      bus = ctx.createGain();
      bus.gain.value = 0.9;
      bus.connect(kompresor);
      kompresor.connect(ctx.destination);
      reverb = ctx.createConvolver();
      reverb.buffer = napraviOdjek(ctx);
      const vlazan = ctx.createGain();
      vlazan.gain.value = 1;
      reverb.connect(vlazan);
      vlazan.connect(bus);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function prati(s) {
    aktivni.add(s);
    const prethodni = s.onended;
    s.onended = () => { aktivni.delete(s); if (typeof prethodni === 'function') prethodni(); };
    return s;
  }

  // suvi signal ide na glavni izlaz, deo i u odjek
  function izlaz(a, node, odjek = 0.3) {
    node.connect(bus);
    if (odjek > 0 && reverb) {
      const s = a.createGain();
      s.gain.value = odjek;
      node.connect(s);
      s.connect(reverb);
    }
  }

  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, H: 11 };
  function frekv(n) {
    const m = /^([A-H])([#b]?)(\d)$/.exec(n);
    if (!m) return 0;
    let s = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    const midi = 12 * (+m[3] + 1) + s;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function vibrato(a, parametri, dubina, brzina, t0) {
    const lfo = a.createOscillator();
    lfo.frequency.value = brzina;
    const g = a.createGain();
    g.gain.value = dubina;
    lfo.connect(g);
    for (const p of parametri) g.connect(p);
    lfo.start(t0);
    lfo.stop(t0 + 120);
    prati(lfo);
  }

  // običan ton za efekte i Morzeovu azbuku
  function ton(f, t0, dur, tip = 'triangle', jacina = 0.25) {
    const a = c();
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = tip;
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(jacina, t0 + 0.015);
    g.gain.setTargetAtTime(jacina * 0.6, t0 + 0.05, 0.1);
    g.gain.setTargetAtTime(0, t0 + Math.max(0.05, dur - 0.06), 0.03);
    o.connect(g);
    izlaz(a, g, 0.15);
    o.start(t0);
    o.stop(t0 + dur + 0.2);
    prati(o);
    return o;
  }

  // klavir: ton se računa unapred u JS-u (aditivna sinteza) i čuva po visini.
  // (Ranija trzana žica preko DelayNode-a u povratnoj petlji nije radila: Web Audio u petlji
  // ne dozvoljava kašnjenje kraće od 128 uzoraka, pa su svi tonovi iznad ~F#4 imali pogrešnu
  // visinu, a petlja se raspirivala u izobličen šum.)
  // Uzorci se računaju na 44,1 kHz bez audio konteksta (može i pre prvog dodira – `pripremi`);
  // izvor bafera sam preračuna na frekvenciju uređaja.
  const KLAVIR_SR = 44100;
  const klavirUzorci = new Map(), klavirBaferi = new Map();
  function klavirTon(f) {
    const kljuc = Math.round(f * 100);
    if (klavirUzorci.has(kljuc)) return klavirUzorci.get(kljuc);
    const sr = KLAVIR_SR;
    const r = f / 261.63; // odnos prema C4
    const trajanje = Math.min(4.5, Math.max(1.1, 3.2 / Math.pow(r, 0.55)));
    const n = Math.floor(sr * trajanje);
    const d = new Float32Array(n);
    // neharmoničnost žice (alikvoti malo viši od celih umnožaka), jača u visokim tonovima
    const B = Math.min(0.0015, 0.00018 * Math.pow(r, 1.1));
    const T0 = Math.min(5, Math.max(0.5, 2.6 / Math.pow(r, 0.65))); // gašenje osnovnog tona (s)
    const granica = Math.min(0.45 * sr, 9000);
    const dve = [Math.pow(2, -0.35 / 1200), Math.pow(2, 0.45 / 1200)]; // dve žice istog tona
    for (let k = 1; k <= 28; k++) {
      const fk = k * f * Math.sqrt(1 + B * k * k);
      if (fk > granica) break;
      // čekić udara na ~1/7 žice → spektar „češlja“; viši alikvoti tiši, u visini još tiši
      let am = (0.3 + Math.abs(Math.sin(Math.PI * k / 7.3))) / Math.pow(k, 1.15) * Math.exp(-fk / (2500 + 1.6 * f));
      if (k === 1) am *= 1.4;
      const tau = T0 / (1 + 0.35 * (k - 1) * Math.sqrt(r + 0.3));
      // dvostepeno gašenje: brzi „udar“ pa duži ostatak tona
      const r1 = Math.exp(-1 / (sr * tau * 0.22)), r2 = Math.exp(-1 / (sr * tau));
      for (const dz of dve) {
        const w = 2 * Math.PI * fk * dz / sr;
        const c = Math.cos(w), sn = Math.sin(w);
        let x = 1, y = 0, e1 = 0.62 * am, e2 = 0.38 * am;
        // viši alikvoti se brzo ugase – računaj ih samo dok se čuju
        const m = Math.min(n, Math.ceil(sr * tau * Math.log(Math.max(2, 0.38 * am / 2e-5))));
        for (let i = 0; i < m; i++) {
          d[i] += y * (e1 + e2);
          const nx = x * c - y * sn; y = x * sn + y * c; x = nx;
          e1 *= r1; e2 *= r2;
        }
      }
    }
    // udar čekića: kratak prigušen šum
    const tn = Math.floor(sr * 0.018);
    let lp = 0, seme = 12345 + kljuc;
    const koef = Math.min(0.9, 0.15 + f / 4000);
    for (let i = 0; i < tn; i++) {
      seme = (seme * 1103515245 + 12345) & 0x7fffffff;
      lp += koef * ((seme / 0x3fffffff - 1) - lp);
      d[i] += lp * 0.05 * (1 - i / tn);
    }
    // blag početak (bez pucketanja) i kraj
    const nap = Math.floor(sr * 0.002);
    for (let i = 0; i < nap; i++) d[i] *= i / nap;
    const kraj = Math.floor(sr * 0.05);
    for (let i = 0; i < kraj; i++) d[n - 1 - i] *= i / kraj;
    let vrh = 0;
    for (let i = 0; i < n; i++) vrh = Math.max(vrh, Math.abs(d[i]));
    // visoki tonovi se čuju glasnije – malo ih utišaj
    const jacina = 0.42 / Math.pow(Math.max(1, r), 0.25);
    for (let i = 0; i < n; i++) d[i] *= jacina / (vrh || 1);
    klavirUzorci.set(kljuc, d);
    return d;
  }
  function klavirBafer(a, f) {
    const kljuc = Math.round(f * 100);
    let buf = klavirBaferi.get(kljuc);
    if (!buf || buf.ctx !== a) {
      const d = klavirTon(f);
      buf = a.createBuffer(1, d.length, KLAVIR_SR);
      buf.getChannelData(0).set(d);
      buf.ctx = a;
      klavirBaferi.set(kljuc, buf);
    }
    return buf;
  }

  function klavir(f, t0, dur) {
    if (!f) return;
    const a = c();
    const izvor = a.createBufferSource();
    izvor.buffer = klavirBafer(a, f);
    const g = a.createGain();
    g.gain.setValueAtTime(1, t0);
    // pušten taster: prigušivač gasi žicu za desetak delova sekunde (kao blaga pedala)
    g.gain.setTargetAtTime(0, t0 + Math.max(0.05, dur), 0.12);
    izvor.connect(g);
    izvor.start(t0);
    izvor.stop(Math.min(t0 + izvor.buffer.duration, t0 + dur + 1));
    prati(izvor);
    izlaz(a, g, 0.3);
  }

  // flauta: mek sinus sa blagim višim tonovima + dah
  function flauta(f, t0, dur) {
    const a = c();
    const izl = a.createGain();
    izl.gain.setValueAtTime(0, t0);
    izl.gain.linearRampToValueAtTime(0.3, t0 + 0.08);
    izl.gain.setTargetAtTime(0, t0 + dur, 0.09);
    const o1 = a.createOscillator(); o1.type = 'sine'; o1.frequency.value = f;
    const o2 = a.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2;
    const g2 = a.createGain(); g2.gain.value = 0.2;
    const o3 = a.createOscillator(); o3.type = 'sine'; o3.frequency.value = f * 3;
    const g3 = a.createGain(); g3.gain.value = 0.06;
    o1.connect(izl);
    o2.connect(g2); g2.connect(izl);
    o3.connect(g3); g3.connect(izl);
    vibrato(a, [o1.detune, o2.detune, o3.detune], 6, 5, t0);
    const dn = Math.floor(a.sampleRate * 0.06);
    const dbuf = a.createBuffer(1, dn, a.sampleRate);
    const dd = dbuf.getChannelData(0);
    for (let i = 0; i < dn; i++) dd[i] = (Math.random() * 2 - 1) * (1 - i / dn);
    const dah = a.createBufferSource();
    dah.buffer = dbuf;
    const df = a.createBiquadFilter(); df.type = 'highpass'; df.frequency.value = 2200;
    const dg = a.createGain(); dg.gain.value = 0.14;
    dah.connect(df); df.connect(dg); dg.connect(izl);
    [o1, o2, o3, dah].forEach((o) => { o.start(t0); o.stop(t0 + dur + 0.2); prati(o); });
    izlaz(a, izl, 0.35);
  }

  // violina: dva lagano raštimovana testerasta tona + vibrato
  function violina(f, t0, dur) {
    const a = c();
    const izl = a.createGain();
    izl.gain.setValueAtTime(0, t0);
    izl.gain.linearRampToValueAtTime(0.2, t0 + 0.1);
    izl.gain.setTargetAtTime(0, t0 + dur, 0.1);
    const mk = (raz) => {
      const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = raz;
      const fi = a.createBiquadFilter(); fi.type = 'bandpass'; fi.frequency.value = Math.min(3200, f * 2.5); fi.Q.value = 0.7;
      o.connect(fi); fi.connect(izl);
      return o;
    };
    const a1 = mk(-5), a2 = mk(5);
    vibrato(a, [a1.detune, a2.detune], 8, 5.5, t0);
    [a1, a2].forEach((o) => { o.start(t0); o.stop(t0 + dur + 0.2); prati(o); });
    izlaz(a, izl, 0.45);
  }

  // orgulje: dodati alikvoti, stalan ton
  function orgulje(f, t0, dur) {
    const a = c();
    const izl = a.createGain();
    izl.gain.setValueAtTime(0, t0);
    izl.gain.linearRampToValueAtTime(0.15, t0 + 0.05);
    izl.gain.setTargetAtTime(0, t0 + dur, 0.05);
    [1, 0.5, 0.33, 0.22, 0.12, 0.07].forEach((am, i) => {
      const o = a.createOscillator(); o.type = 'sine'; o.frequency.value = f * (i + 1);
      const g = a.createGain(); g.gain.value = am;
      o.connect(g); g.connect(izl);
      o.start(t0); o.stop(t0 + dur + 0.2); prati(o);
    });
    izlaz(a, izl, 0.3);
  }

  // truba: svetao spoj testerastog i pravougaonog tona
  function truba(f, t0, dur) {
    const a = c();
    const izl = a.createGain();
    izl.gain.setValueAtTime(0, t0);
    izl.gain.linearRampToValueAtTime(0.22, t0 + 0.04);
    izl.gain.setTargetAtTime(0, t0 + dur, 0.09);
    const o1 = a.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = f;
    const o2 = a.createOscillator(); o2.type = 'square'; o2.frequency.value = f;
    const g2 = a.createGain(); g2.gain.value = 0.4;
    const fi = a.createBiquadFilter(); fi.type = 'bandpass'; fi.frequency.value = Math.min(4200, f * 3); fi.Q.value = 0.6;
    o1.connect(fi); o2.connect(g2); g2.connect(fi); fi.connect(izl);
    vibrato(a, [o1.detune, o2.detune], 7, 4.5, t0);
    [o1, o2].forEach((o) => { o.start(t0); o.stop(t0 + dur + 0.2); prati(o); });
    izlaz(a, izl, 0.35);
  }

  // fagot: dubok, pomalo „drven“ ton
  function fagot(f, t0, dur) {
    const a = c();
    const izl = a.createGain();
    izl.gain.setValueAtTime(0, t0);
    izl.gain.linearRampToValueAtTime(0.15, t0 + 0.12);
    izl.gain.setTargetAtTime(0, t0 + dur, 0.08);
    const o1 = a.createOscillator(); o1.type = 'square'; o1.frequency.value = f;
    const o2 = a.createOscillator(); o2.type = 'square'; o2.frequency.value = f * 2;
    const g2 = a.createGain(); g2.gain.value = 0.18;
    const fi = a.createBiquadFilter(); fi.type = 'lowpass'; fi.frequency.value = Math.min(1800, f * 1.5); fi.Q.value = 1;
    o1.connect(fi); o2.connect(g2); g2.connect(fi); fi.connect(izl);
    vibrato(a, [o1.detune, o2.detune], 5, 4, t0);
    [o1, o2].forEach((o) => { o.start(t0); o.stop(t0 + dur + 0.2); prati(o); });
    izlaz(a, izl, 0.3);
  }

  const INSTRUMENTI = { klavir, flauta, violina, orgulje, truba, fagot };
  // note: "E4 E4 F4 G4/2 R/0.5 ..." – trajanje u dobama (podrazumevano 1)
  function melodija(zapis, tempo = 120, instrument = 'klavir', naNotu) {
    const a = c();
    const doba = 60 / tempo;
    const tajmeri = [];
    const sviraj = INSTRUMENTI[instrument] || INSTRUMENTI.klavir;
    const tokeni = zapis.trim().split(/\s+/);
    // tonovi klavira se računaju unapred, da prva nota ne zakasni
    if (sviraj === klavir) visine(zapis).forEach((f) => klavirBafer(a, f));
    let t = a.currentTime + 0.1;
    tokeni.forEach((tok, i) => {
      const [n, d] = tok.split('/');
      const dur = (d ? +d : 1) * doba;
      if (n !== 'R') {
        // akord: C4+E4+G4
        n.split('+').forEach((x) => sviraj(frekv(x), t, dur * 0.95));
        if (naNotu) tajmeri.push(setTimeout(() => naNotu(i, n), (t - a.currentTime) * 1000));
      }
      t += dur;
    });
    return { trajanje: (t - a.currentTime) * 1000, tajmeri };
  }
  const visine = (zapis) => [...new Set(zapis.trim().split(/\s+/).flatMap((tok) => tok.split('/')[0].split('+').map(frekv)))].filter((f) => f > 0);
  // izračunaj tonove klavira unapred, po jedan u svakom koraku (da se ekran ne zakoči)
  function pripremi(zapis, instrument = 'klavir') {
    if ((INSTRUMENTI[instrument] || klavir) !== klavir) return;
    const red = visine(zapis);
    const korak = () => { if (red.length) { klavirTon(red.shift()); setTimeout(korak, 0); } };
    setTimeout(korak, 0);
  }
  function morze(tekst, naZnak) {
    const K = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', 0: '-----' };
    const a = c();
    const j = 0.09;
    let t = a.currentTime + 0.1;
    const tajmeri = [];
    for (const z of tekst.toUpperCase()) {
      if (z === ' ') { t += j * 4; continue; }
      for (const s of K[z] || '') {
        const d = s === '.' ? j : j * 3;
        ton(700, t, d, 'sine', 0.2);
        if (naZnak) {
          const start = (t - a.currentTime) * 1000;
          tajmeri.push(setTimeout(() => naZnak(true), start), setTimeout(() => naZnak(false), start + d * 1000));
        }
        t += d + j;
      }
      t += j * 2;
    }
    return { trajanje: (t - a.currentTime) * 1000, tajmeri };
  }
  function efekat(vrsta) {
    if (ugaseno) return;
    try {
      const a = c();
      const t = a.currentTime;
      if (vrsta === 'tacno') { ton(660, t, 0.12, 'triangle', 0.2); ton(880, t + 0.12, 0.25, 'triangle', 0.2); }
      else if (vrsta === 'netacno') { ton(200, t, 0.3, 'sawtooth', 0.07); ton(150, t + 0.15, 0.35, 'sawtooth', 0.07); }
      else if (vrsta === 'klik') ton(520, t, 0.05, 'sine', 0.12);
      else if (vrsta === 'tik') ton(1000, t, 0.03, 'sine', 0.05);
      else if (vrsta === 'fanfare') [523, 659, 784, 1046].forEach((f, i) => ton(f, t + i * 0.13, i === 3 ? 0.6 : 0.14, 'triangle', 0.18));
      else if (vrsta === 'bubanj') for (let i = 0; i < 12; i++) ton(90 + Math.random() * 30, t + i * 0.07, 0.05, 'square', 0.04);
    } catch {}
  }
  function stop() { aktivni.forEach((o) => { try { o.stop(); } catch {} }); aktivni.clear(); }
  return {
    melodija, pripremi, morze, efekat, stop, otkljucaj: () => { try { c(); } catch {} },
    get tiho() { return ugaseno; },
    set tiho(v) { ugaseno = v; try { localStorage.setItem('tiho', v ? '1' : '0'); } catch {} },
  };
})();

// ───────────────────────── 3D pomoćnici ─────────────────────────
function rotiraj([x, y, z], ax, ay) {
  let c = Math.cos(ay), s = Math.sin(ay);
  [x, z] = [x * c + z * s, -x * s + z * c];
  c = Math.cos(ax); s = Math.sin(ax);
  [y, z] = [y * c - z * s, y * s + z * c];
  return [x, y, z];
}

function platno(kontejner, visina = 260) {
  const cv = document.createElement('canvas');
  cv.className = 'medij-platno';
  kontejner.appendChild(cv);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const sirina = Math.min(kontejner.clientWidth || 340, 640);
  cv.width = sirina * dpr;
  cv.height = visina * dpr;
  cv.style.width = sirina + 'px';
  cv.style.height = visina + 'px';
  const g = cv.getContext('2d');
  g.scale(dpr, dpr);
  return { cv, g, w: sirina, h: visina };
}

// rotacija prevlačenjem prsta + automatsko okretanje
function okretanje(cv, crtaj, { brzina = 0.008, nagib = -0.35 } = {}) {
  let ax = nagib, ay = 0, auto = true, vuce = null, ziv = true, t0 = performance.now();
  const dole = (e) => { const p = e.touches ? e.touches[0] : e; vuce = { x: p.clientX, y: p.clientY, ax, ay }; auto = false; };
  const pomeri = (e) => {
    if (!vuce) return;
    const p = e.touches ? e.touches[0] : e;
    ay = vuce.ay + (p.clientX - vuce.x) * 0.012;
    ax = Math.max(-1.5, Math.min(1.5, vuce.ax + (p.clientY - vuce.y) * 0.012));
    if (e.cancelable) e.preventDefault();
  };
  const gore = () => { vuce = null; setTimeout(() => (auto = true), 2500); };
  cv.addEventListener('pointerdown', dole);
  window.addEventListener('pointermove', pomeri);
  window.addEventListener('pointerup', gore);
  cv.style.touchAction = 'none';
  function petlja(t) {
    if (!ziv) return;
    if (auto && !vuce) ay += brzina * Math.min(3, (t - t0) / 16);
    t0 = t;
    crtaj(ax, ay, t);
    requestAnimationFrame(petlja);
  }
  requestAnimationFrame(petlja);
  return () => { ziv = false; window.removeEventListener('pointermove', pomeri); window.removeEventListener('pointerup', gore); };
}

// ───────────────────────── molekuli ─────────────────────────
const ATOMI = {
  H: { boja: '#f5f6fa', r: 0.32, ime: 'vodonik' }, C: { boja: '#3d3d3d', r: 0.5, ime: 'ugljenik' },
  O: { boja: '#e84118', r: 0.48, ime: 'kiseonik' }, N: { boja: '#3867d6', r: 0.48, ime: 'azot' },
  Cl: { boja: '#4cd137', r: 0.6, ime: 'hlor' }, Na: { boja: '#8c7ae6', r: 0.62, ime: 'natrijum' },
  S: { boja: '#fbc531', r: 0.6, ime: 'sumpor' }, F: { boja: '#7bed9f', r: 0.42, ime: 'fluor' },
  Fe: { boja: '#e67e22', r: 0.6, ime: 'gvožđe' }, Ca: { boja: '#a4b0be', r: 0.62, ime: 'kalcijum' },
  P: { boja: '#ff9f43', r: 0.58, ime: 'fosfor' },
};

function tetraH(c, d, bez = 0) {
  // vodonici u tetraedarskom rasporedu oko tačke c
  const dirs = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]].slice(bez);
  const k = d / Math.sqrt(3);
  return dirs.map(([x, y, z]) => ['H', c[0] + x * k, c[1] + y * k, c[2] + z * k]);
}

const MOLEKULI = {
  voda: { atomi: [['O', 0, 0, 0], ['H', 0.76, 0.59, 0], ['H', -0.76, 0.59, 0]], veze: [[0, 1], [0, 2]] },
  'ugljen-dioksid': { atomi: [['O', -1.16, 0, 0], ['C', 0, 0, 0], ['O', 1.16, 0, 0]], veze: [[0, 1, 2], [1, 2, 2]] },
  metan: { atomi: [['C', 0, 0, 0], ...tetraH([0, 0, 0], 1.09)], veze: [[0, 1], [0, 2], [0, 3], [0, 4]] },
  amonijak: { atomi: [['N', 0, 0.12, 0], ['H', 0.94, -0.26, 0], ['H', -0.47, -0.26, 0.81], ['H', -0.47, -0.26, -0.81]], veze: [[0, 1], [0, 2], [0, 3]] },
  kiseonik: { atomi: [['O', -0.6, 0, 0], ['O', 0.6, 0, 0]], veze: [[0, 1, 2]] },
  azot: { atomi: [['N', -0.55, 0, 0], ['N', 0.55, 0, 0]], veze: [[0, 1, 3]] },
  vodonik: { atomi: [['H', -0.37, 0, 0], ['H', 0.37, 0, 0]], veze: [[0, 1]] },
  ozon: { atomi: [['O', 0, 0.3, 0], ['O', 1.08, -0.36, 0], ['O', -1.08, -0.36, 0]], veze: [[0, 1, 2], [0, 2]] },
  hlorovodonik: { atomi: [['Cl', 0, 0, 0], ['H', 1.27, 0, 0]], veze: [[0, 1]] },
  'vodonik-peroksid': { atomi: [['O', 0, 0.72, 0], ['O', 0, -0.72, 0], ['H', 0.9, 0.95, 0.2], ['H', -0.2, -0.95, 0.9]], veze: [[0, 1], [0, 2], [1, 3]] },
  etanol: {
    atomi: [['C', -0.75, 0, 0], ['C', 0.75, 0, 0], ['O', 1.25, 1.3, 0], ['H', 2.2, 1.3, 0],
      ['H', -1.15, -1.0, 0.1], ['H', -1.15, 0.5, 0.88], ['H', -1.15, 0.5, -0.88], ['H', 1.12, -0.5, 0.88], ['H', 1.12, -0.5, -0.88]],
    veze: [[0, 1], [1, 2], [2, 3], [0, 4], [0, 5], [0, 6], [1, 7], [1, 8]],
  },
  benzen: (() => {
    const atomi = [], veze = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      atomi.push(['C', 1.39 * Math.cos(a), 1.39 * Math.sin(a), 0]);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      atomi.push(['H', 2.47 * Math.cos(a), 2.47 * Math.sin(a), 0]);
      veze.push([i, (i + 1) % 6, i % 2 ? 1 : 2], [i, i + 6]);
    }
    return { atomi, veze };
  })(),
  'sumporna-kiselina': {
    atomi: [['S', 0, 0, 0], ['O', 0.83, 0.83, 0.83], ['O', -0.83, -0.83, 0.83], ['O', -0.83, 0.83, -0.83], ['O', 0.83, -0.83, -0.83], ['H', -1.5, 1.6, -0.9], ['H', 1.6, -1.5, -0.9]],
    veze: [[0, 1, 2], [0, 2, 2], [0, 3], [0, 4], [3, 5], [4, 6]],
  },
  so: (() => {
    const atomi = [], veze = [], idx = {};
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      idx[[x, y, z]] = atomi.length;
      atomi.push([(x + y + z) % 2 === 0 ? 'Cl' : 'Na', x * 1.4, y * 1.4, z * 1.4]);
    }
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      if (x < 1) veze.push([idx[[x, y, z]], idx[[x + 1, y, z]]]);
      if (y < 1) veze.push([idx[[x, y, z]], idx[[x, y + 1, z]]]);
      if (z < 1) veze.push([idx[[x, y, z]], idx[[x, y, z + 1]]]);
    }
    return { atomi, veze, tanke: true };
  })(),
  dijamant: (() => {
    const baza = [[0, 0, 0], [0, 2, 2], [2, 0, 2], [2, 2, 0], [1, 1, 1], [1, 3, 3], [3, 1, 3], [3, 3, 1]];
    const atomi = [];
    for (const [x, y, z] of baza) atomi.push(['C', (x - 1.5) * 0.9, (y - 1.5) * 0.9, (z - 1.5) * 0.9]);
    const veze = [];
    for (let i = 0; i < atomi.length; i++) for (let j = i + 1; j < atomi.length; j++) {
      const d = Math.hypot(atomi[i][1] - atomi[j][1], atomi[i][2] - atomi[j][2], atomi[i][3] - atomi[j][3]);
      if (d < 1.6) veze.push([i, j]);
    }
    return { atomi, veze };
  })(),
  glukoza: (() => {
    // pojednostavljen šestočlani prsten (piranoza)
    const atomi = [], veze = [];
    const prsten = ['O', 'C', 'C', 'C', 'C', 'C'];
    prsten.forEach((e, i) => {
      const a = (i * Math.PI) / 3;
      atomi.push([e, 1.45 * Math.cos(a), 1.45 * Math.sin(a), i % 2 ? 0.25 : -0.25]);
    });
    for (let i = 0; i < 6; i++) veze.push([i, (i + 1) % 6]);
    [1, 2, 3, 4].forEach((ci, k) => {
      const a = (ci * Math.PI) / 3;
      const o = atomi.length;
      atomi.push(['O', 2.6 * Math.cos(a), 2.6 * Math.sin(a), k % 2 ? 0.9 : -0.9]);
      atomi.push(['H', 3.3 * Math.cos(a), 3.3 * Math.sin(a), k % 2 ? 1.3 : -1.3]);
      veze.push([ci, o], [o, o + 1]);
    });
    const c6 = atomi.length;
    atomi.push(['C', 2.7 * Math.cos(5 * Math.PI / 3), 2.7 * Math.sin(5 * Math.PI / 3), 1.0]);
    atomi.push(['O', 3.4, -2.9, 0.4], ['H', 4.2, -2.9, 0.8]);
    veze.push([5, c6], [c6, c6 + 1], [c6 + 1, c6 + 2]);
    return { atomi, veze };
  })(),
};

// Molekul se okreće tako da mu je najduži pravac vodoravan, a najtanji ka posmatraču (glavne ose, Jakobijeva metoda) –
// inače se ravan molekul (estar, benzen) može videti „sa ivice“ i atomi se poklope.
function usmeri(at) {
  const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const { p } of at) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += p[i] * p[j];
  const V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let it = 0; it < 30; it++) {
    let p = 0, q = 1;
    for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) if (Math.abs(C[i][j]) > Math.abs(C[p][q])) { p = i; q = j; }
    if (Math.abs(C[p][q]) < 1e-9) break;
    const th = 0.5 * Math.atan2(2 * C[p][q], C[q][q] - C[p][p]), c = Math.cos(th), s = Math.sin(th);
    for (let k = 0; k < 3; k++) { const a = C[k][p], b = C[k][q]; C[k][p] = c * a - s * b; C[k][q] = s * a + c * b; }
    for (let k = 0; k < 3; k++) { const a = C[p][k], b = C[q][k]; C[p][k] = c * a - s * b; C[q][k] = s * a + c * b; }
    for (let k = 0; k < 3; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; }
  }
  const ose = [0, 1, 2].sort((a, b) => C[b][b] - C[a][a]); // od najvećeg rasipanja: x, y, pa z (ka posmatraču)
  const [u, v, w] = ose.map((o) => [V[0][o], V[1][o], V[2][o]]);
  const det = u[0] * (v[1] * w[2] - v[2] * w[1]) - u[1] * (v[0] * w[2] - v[2] * w[0]) + u[2] * (v[0] * w[1] - v[1] * w[0]);
  const zn = det < 0 ? -1 : 1; // bez ogledanja – hiralni molekul ostaje isti
  for (const a of at) { const [x, y, z] = a.p; a.p = [u, v, w].map((e, i) => (i === 2 ? zn : 1) * (x * e[0] + y * e[1] + z * e[2])); }
}

function prikaziMolekul(k, m) {
  const def = m.atomi ? m : MOLEKULI[m.ime] || (window.Molekuli && window.Molekuli.dohvati(m.ime));
  if (!def) return prikaziTekst(k, { tekst: m.formula || '?' });
  const { cv, g, w, h } = platno(k, m.visina || 270);
  const at = def.atomi.map(([e, x, y, z, o]) => ({ e, p: [x, y, z], q: o && o.q }));
  // centriranje i razmera
  const cx = at.reduce((s, a) => s + a.p[0], 0) / at.length;
  const cy = at.reduce((s, a) => s + a.p[1], 0) / at.length;
  const cz = at.reduce((s, a) => s + a.p[2], 0) / at.length;
  at.forEach((a) => (a.p = [a.p[0] - cx, a.p[1] - cy, a.p[2] - cz]));
  if (!m.atomi && def.s && at.length > 2) usmeri(at); // samo molekuli iz SMILES-a – ručno složeni (rešetke, grafit) imaju svoj ugao
  const R = Math.max(1, ...at.map((a) => Math.hypot(...a.p) + (ATOMI[a.e]?.r || 0.5)));
  // okreće se oko uspravne ose: vodoravno staje rastojanje od ose (x, z), uspravno visina (y) uz malo nagiba
  const Rxz = Math.max(1, ...at.map((a) => Math.hypot(a.p[0], a.p[2]) + (ATOMI[a.e]?.r || 0.5)));
  const Ry = Math.max(1, ...at.map((a) => Math.abs(a.p[1]) + (ATOMI[a.e]?.r || 0.5)));
  const sk = Math.min(w / 2.2 / Rxz, h / 2.3 / Math.min(R, Ry + 0.35 * Rxz), (Math.min(w, h) / 2.3 / R) * 2.2);
  const legenda = document.createElement('div');
  legenda.className = 'legenda';
  const elementi = [...new Set(at.map((a) => a.e))];
  legenda.innerHTML = (m.formula && m.prikaziFormulu ? `<b class="formula-mala">${esc(m.formula)}</b>` : '') +
    (m.legenda === false ? '' : elementi.map((e) => `<span><i style="background:${ATOMI[e]?.boja || '#ccc'}"></i>${m.skrijImena ? `<span data-lat>${e}</span>` : ATOMI[e]?.ime || e}</span>`).join(''));
  k.appendChild(legenda);
  const n = def.atomi.length;
  const fr = n < 6 ? 0.72 : n > 40 ? 0.6 : n > 24 ? 0.68 : 0.85;
  const tanke = def.tanke || n > 40;
  return okretanje(cv, (ax, ay) => {
    g.clearRect(0, 0, w, h);
    const P = at.map((a) => {
      const [x, y, z] = rotiraj(a.p, ax, ay);
      const f = 1 / (1 + z * 0.06);
      const info = ATOMI[a.e] || { boja: '#ccc', r: 0.5 };
      return { x: w / 2 + x * sk * f, y: h / 2 + y * sk * f, z: z * sk, f, a, boja: info.boja, r: info.r * sk * f * fr };
    });
    // veze: valjci u boji svojih atoma (polovina – polovina); dvostruke/trostruke razmaknute normalno na vezu
    const valjci = [];
    for (const [i, j, red = 1] of def.veze) {
      const A = P[i], B = P[j];
      const f = (A.f + B.f) / 2;
      const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      const r = (tanke ? 0.045 : red > 1 ? 0.062 : 0.1) * sk * f;
      const raz = (red > 2 ? 0.15 : 0.19) * sk * f;
      for (let q = 0; q < red; q++) {
        const o = (q - (red - 1) / 2) * raz;
        valjci.push({
          a: [A.x + nx * o, A.y + ny * o, A.z], b: [B.x + nx * o, B.y + ny * o, B.z], r,
          boja: def.tanke ? '#8a8fa3' : A.boja, boja2: def.tanke ? '#8a8fa3' : B.boja,
        });
      }
    }
    const kugle = P.map((p) => ({ x: p.x, y: p.y, z: p.z, r: p.r, boja: p.boja }));
    window.Scena3D.crtaj(g, w, h, { kugle, valjci });
    // natpisi (naboj jona, simbol) – samo na atomima koji se vide spreda
    if (!m.oznake && !P.some((p) => p.a.q)) return;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const p of [...P].sort((a, b) => b.z - a.z)) {
      if (window.Scena3D.zaklonjen(p.x, p.y, p.z - p.r, kugle)) continue;
      if (p.a.q) {
        // naboj jona: „+“, „−“, „2+“ …
        const q = p.a.q, tekst = (Math.abs(q) > 1 ? Math.abs(q) : '') + (q > 0 ? '+' : '−');
        g.font = `bold ${Math.max(13, p.r * 0.95)}px system-ui`;
        g.lineWidth = 3; g.strokeStyle = '#0b1826'; g.strokeText(tekst, p.x, p.y);
        g.fillStyle = q > 0 ? '#ff7675' : '#74b9ff'; g.fillText(tekst, p.x, p.y);
      }
      if (m.oznake) {
        g.fillStyle = p.a.e === 'H' ? '#333' : '#fff';
        g.font = `bold ${Math.max(10, p.r * 0.8)}px system-ui`;
        g.fillText(p.a.e, p.x, p.y);
      }
    }
  });
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
  const t = f < 0 ? 0 : 255, p = Math.abs(f);
  r = Math.round((t - r) * p + r); gg = Math.round((t - gg) * p + gg); b = Math.round((t - b) * p + b);
  return `rgb(${r},${gg},${b})`;
}

// ───────────────────────── geometrijska tela ─────────────────────────
const FI = (1 + Math.sqrt(5)) / 2;
function temenaTela(oblik) {
  const T = [];
  const pm = [1, -1];
  switch (oblik) {
    case 'tetraedar': return [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
    case 'kocka': for (const x of pm) for (const y of pm) for (const z of pm) T.push([x, y, z]); return T;
    case 'kvadar': for (const x of pm) for (const y of pm) for (const z of pm) T.push([x * 1.5, y * 0.8, z]); return T;
    case 'oktaedar': return [[1.4, 0, 0], [-1.4, 0, 0], [0, 1.4, 0], [0, -1.4, 0], [0, 0, 1.4], [0, 0, -1.4]];
    case 'ikosaedar': for (const a of pm) for (const b of pm) T.push([0, a, b * FI], [a, b * FI, 0], [b * FI, 0, a]); return T;
    case 'dodekaedar':
      for (const x of pm) for (const y of pm) for (const z of pm) T.push([x, y, z]);
      for (const a of pm) for (const b of pm) T.push([0, a / FI, b * FI], [a / FI, b * FI, 0], [b * FI, 0, a / FI]);
      return T;
    default: {
      let m;
      if ((m = /^prizma(\d+)$/.exec(oblik))) {
        const n = +m[1];
        for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n; T.push([Math.cos(a) * 1.2, -1, Math.sin(a) * 1.2], [Math.cos(a) * 1.2, 1, Math.sin(a) * 1.2]); }
        return T;
      }
      if ((m = /^piramida(\d+)$/.exec(oblik))) {
        const n = +m[1];
        for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n + Math.PI / 4; T.push([Math.cos(a) * 1.4, 1, Math.sin(a) * 1.4]); }
        T.push([0, -1.3, 0]);
        return T;
      }
      if ((m = /^bipiramida(\d+)$/.exec(oblik))) {
        const n = +m[1];
        for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n; T.push([Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3]); }
        T.push([0, -1.5, 0], [0, 1.5, 0]);
        return T;
      }
      return [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
    }
  }
}

// strane konveksnog tela iz temena
function straneTela(V) {
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const kr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sk = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const strane = [];
  const vidjene = new Set();
  const n = V.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    let nor = kr(sub(V[j], V[i]), sub(V[k], V[i]));
    const L = Math.hypot(...nor);
    if (L < 1e-6) continue;
    nor = nor.map((x) => x / L);
    const d = sk(nor, V[i]);
    let poz = 0, neg = 0;
    const na = [];
    V.forEach((v, q) => { const s = sk(nor, v) - d; if (Math.abs(s) < 1e-4) na.push(q); else if (s > 0) poz++; else neg++; });
    if (poz && neg) continue;
    const kljuc = na.slice().sort((a, b) => a - b).join(',');
    if (vidjene.has(kljuc)) continue;
    vidjene.add(kljuc);
    if (poz) nor = nor.map((x) => -x);
    const c = na.reduce((s, q) => [s[0] + V[q][0] / na.length, s[1] + V[q][1] / na.length, s[2] + V[q][2] / na.length], [0, 0, 0]);
    const u = sub(V[na[0]], c);
    const vv = kr(nor, u);
    na.sort((a, b) => Math.atan2(sk(sub(V[a], c), vv), sk(sub(V[a], c), u)) - Math.atan2(sk(sub(V[b], c), vv), sk(sub(V[b], c), u)));
    strane.push({ t: na, n: nor });
  }
  return strane;
}

function prikaziTelo(k, m) {
  const { cv, g, w, h } = platno(k, m.visina || 270);
  let V, F, krive = null;
  if (m.oblik === 'valjak' || m.oblik === 'kupa' || m.oblik === 'lopta') krive = m.oblik;
  else { V = temenaTela(m.oblik); F = straneTela(V); }
  const R = V ? Math.max(...V.map((v) => Math.hypot(...v))) : 1.6;
  const sk = Math.min(w, h) / 2.4 / R;
  const boja = m.boja || '#6c5ce7';
  return okretanje(cv, (ax, ay) => {
    g.clearRect(0, 0, w, h);
    if (krive) return crtajKrivo(g, w, h, krive, ax, ay, boja);
    const P = V.map((v) => rotiraj(v, ax, ay));
    const lista = F.map((f) => ({ f, z: f.t.reduce((s, q) => s + P[q][2], 0) / f.t.length, nz: rotiraj(f.n, ax, ay)[2] }));
    lista.sort((a, b) => b.z - a.z);
    for (const { f, nz } of lista) {
      const prednja = nz < 0;
      g.beginPath();
      f.t.forEach((q, i) => { const x = w / 2 + P[q][0] * sk, y = h / 2 + P[q][1] * sk; i ? g.lineTo(x, y) : g.moveTo(x, y); });
      g.closePath();
      const svetlo = Math.max(0.15, -nz);
      g.fillStyle = prednja ? hexA(boja, 0.25 + 0.45 * svetlo) : hexA(boja, 0.08);
      g.fill();
      g.strokeStyle = prednja ? '#fff' : 'rgba(255,255,255,.35)';
      g.setLineDash(prednja ? [] : [4, 4]);
      g.lineWidth = prednja ? 2.2 : 1.2;
      g.stroke();
    }
    g.setLineDash([]);
    if (m.temena !== false) for (const p of P) { g.fillStyle = '#ffeaa7'; g.beginPath(); g.arc(w / 2 + p[0] * sk, h / 2 + p[1] * sk, 4, 0, 7); g.fill(); }
  });
}

function crtajKrivo(g, w, h, oblik, ax, ay, boja) {
  const sk = Math.min(w, h) / 3.4;
  const N = 40;
  const tacka = (x, y, z) => { const p = rotiraj([x, y, z], ax, ay); return [w / 2 + p[0] * sk, h / 2 + p[1] * sk, p[2]]; };
  g.strokeStyle = '#fff';
  g.lineWidth = 1.5;
  g.fillStyle = hexA(boja, 0.35);
  if (oblik === 'lopta') {
    const gr = g.createRadialGradient(w / 2 - sk * 0.4, h / 2 - sk * 0.4, 5, w / 2, h / 2, sk * 1.3);
    gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, boja); gr.addColorStop(1, shade(boja, -0.6));
    g.fillStyle = gr; g.beginPath(); g.arc(w / 2, h / 2, sk * 1.3, 0, 7); g.fill();
    for (let m = 0; m < 6; m++) {
      g.beginPath();
      for (let i = 0; i <= N; i++) { const t = (i / N) * Math.PI * 2, f = (m / 6) * Math.PI; const p = tacka(1.3 * Math.cos(t) * Math.cos(f), 1.3 * Math.sin(t), 1.3 * Math.cos(t) * Math.sin(f)); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
      g.strokeStyle = 'rgba(255,255,255,.3)'; g.stroke();
    }
    return;
  }
  const gornji = oblik === 'kupa' ? 0 : 1;
  const krug = (y, r) => { g.beginPath(); for (let i = 0; i <= N; i++) { const t = (i / N) * Math.PI * 2; const p = tacka(r * Math.cos(t), y, r * Math.sin(t)); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } };
  krug(1, 1.1); g.fill(); g.stroke();
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2, t2 = ((i + 1) / N) * Math.PI * 2;
    const a = tacka(1.1 * Math.cos(t), 1, 1.1 * Math.sin(t)), b = tacka(1.1 * Math.cos(t2), 1, 1.1 * Math.sin(t2));
    const c = tacka(gornji * 1.1 * Math.cos(t2), -1.2, gornji * 1.1 * Math.sin(t2)), d = tacka(gornji * 1.1 * Math.cos(t), -1.2, gornji * 1.1 * Math.sin(t));
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath();
    g.fillStyle = hexA(boja, 0.12 + 0.25 * Math.abs(Math.cos(t + ay))); g.fill();
  }
  if (gornji) { krug(-1.2, 1.1); g.fillStyle = hexA(boja, 0.5); g.fill(); g.stroke(); }
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

// ───────────────────────── Borov model atoma ─────────────────────────
function prikaziAtom(k, m) {
  const { cv, g, w, h } = platno(k, 270);
  const ljuske = m.ljuske || [2, 4];
  const Rmax = Math.min(w, h) / 2 - 14;
  let ziv = true;
  function crtaj(t) {
    if (!ziv) return;
    g.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    const jez = 16 + Math.min(10, ljuske.length * 2);
    const gr = g.createRadialGradient(cx - 5, cy - 5, 2, cx, cy, jez);
    gr.addColorStop(0, '#ffd3b4'); gr.addColorStop(1, '#d35400');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, jez, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = 'bold 13px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(m.jezgro || '?', cx, cy);
    ljuske.forEach((n, i) => {
      const r = jez + 14 + ((Rmax - jez - 14) * (i + 1)) / ljuske.length;
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.2;
      g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
      for (let e = 0; e < n; e++) {
        const a = (e / n) * Math.PI * 2 + (t / 1000) * (1.4 / (i + 1)) * (i % 2 ? -1 : 1);
        g.fillStyle = '#74b9ff';
        g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 5.5, 0, 7); g.fill();
        g.strokeStyle = '#fff'; g.lineWidth = 1; g.stroke();
      }
    });
    requestAnimationFrame(crtaj);
  }
  requestAnimationFrame(crtaj);
  return () => (ziv = false);
}

// ───────────────────────── planete ─────────────────────────
const PLANETE = {
  merkur: { b: ['#9e9e9e', '#6d6d6d'], krateri: true }, venera: { b: ['#f5d6a0', '#d9a55b'] },
  zemlja: { b: ['#2e86de', '#1b4f8a'], kopno: '#27ae60', oblaci: true }, mesec: { b: ['#cfcfcf', '#8a8a8a'], krateri: true },
  mars: { b: ['#e2734a', '#9c3d1d'], kape: true }, jupiter: { b: ['#d8b48a', '#a67c52'], trake: ['#c9905d', '#f1dcc1', '#b97b4b', '#e8cfae'], pega: true },
  saturn: { b: ['#f0d9a0', '#c8a96a'], trake: ['#e6c98b', '#f7e6bd'], prstenovi: true }, uran: { b: ['#a8e6f0', '#5fbfcf'], prstenovi: 'tanki', nagib: 1.4 },
  neptun: { b: ['#4b70dd', '#2a3f9e'], trake: ['#3d5fc9'] }, sunce: { b: ['#fff3a0', '#ff9f1a'], sjaj: true },
};
function prikaziPlanetu(k, m) {
  const { cv, g, w, h } = platno(k, 260);
  const P = PLANETE[m.ime] || PLANETE.zemlja;
  const r = Math.min(w, h) / (P.prstenovi ? 4.2 : 2.8);
  let ziv = true;
  const zvezde = Array.from({ length: 60 }, () => [Math.random() * w, Math.random() * h, Math.random()]);
  const kopno = Array.from({ length: 7 }, () => [Math.random() * 6.28, (Math.random() - 0.5) * 1.6, 0.25 + Math.random() * 0.35]);
  const krateri = Array.from({ length: 14 }, () => [Math.random() * 6.28, (Math.random() - 0.5) * 2.2, 0.05 + Math.random() * 0.12]);
  function prsten(prednji, t) {
    const nag = P.nagib || 0.35;
    g.save(); g.translate(w / 2, h / 2); g.rotate(P.nagib ? 1.3 : -0.25);
    for (let i = 0; i < (P.prstenovi === 'tanki' ? 2 : 5); i++) {
      g.beginPath();
      g.ellipse(0, 0, r * (1.45 + i * 0.16), r * (1.45 + i * 0.16) * 0.28, 0, prednji ? 0 : Math.PI, prednji ? Math.PI : Math.PI * 2);
      g.strokeStyle = P.prstenovi === 'tanki' ? 'rgba(200,240,255,.5)' : `rgba(${220 - i * 15},${195 - i * 15},${150 - i * 10},${0.85 - i * 0.1})`;
      g.lineWidth = P.prstenovi === 'tanki' ? 1.5 : r * 0.1;
      g.stroke();
    }
    g.restore();
  }
  function crtaj(t) {
    if (!ziv) return;
    g.fillStyle = '#0b0f2a'; g.fillRect(0, 0, w, h);
    zvezde.forEach(([x, y, s]) => { g.fillStyle = `rgba(255,255,255,${0.3 + 0.7 * Math.abs(Math.sin(t / 900 + s * 9))})`; g.fillRect(x, y, 1.6, 1.6); });
    const cx = w / 2, cy = h / 2;
    if (P.sjaj) { const s = g.createRadialGradient(cx, cy, r * 0.8, cx, cy, r * 1.8); s.addColorStop(0, 'rgba(255,200,50,.6)'); s.addColorStop(1, 'rgba(255,150,0,0)'); g.fillStyle = s; g.beginPath(); g.arc(cx, cy, r * 1.8, 0, 7); g.fill(); }
    if (P.prstenovi) prsten(false, t);
    g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip();
    const gr = g.createRadialGradient(cx - r * 0.4, cy - r * 0.4, r * 0.1, cx, cy, r);
    gr.addColorStop(0, P.b[0]); gr.addColorStop(1, P.b[1]); g.fillStyle = gr; g.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    const rot = t / 4000;
    if (P.trake) P.trake.forEach((b, i) => { for (let j = -3; j <= 3; j++) { g.fillStyle = b + '99'; g.fillRect(cx - r, cy + j * r * 0.28 + i * r * 0.07, 2 * r, r * 0.09); } });
    if (P.pega) { const x = cx + Math.sin(rot) * r * 0.8; if (Math.cos(rot) > 0) { g.fillStyle = '#c0392b'; g.beginPath(); g.ellipse(x, cy + r * 0.3, r * 0.18 * Math.cos(rot), r * 0.1, 0, 0, 7); g.fill(); } }
    const povrs = (lista, boja) => lista.forEach(([lon, lat, s]) => {
      const a = lon + rot; if (Math.cos(a) <= 0) return;
      g.fillStyle = boja; g.beginPath(); g.ellipse(cx + Math.sin(a) * r * Math.cos(lat * 0.7), cy + lat * r * 0.55, s * r * Math.cos(a), s * r * 0.8, 0, 0, 7); g.fill();
    });
    if (P.kopno) povrs(kopno, P.kopno);
    if (P.krateri) povrs(krateri, 'rgba(0,0,0,.18)');
    if (P.kape) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(cx, cy - r * 0.95, r * 0.4, r * 0.12, 0, 0, 7); g.fill(); }
    if (P.oblaci) povrs(krateri, 'rgba(255,255,255,.55)');
    const senka = g.createRadialGradient(cx - r * 0.5, cy - r * 0.5, r * 0.3, cx, cy, r * 1.15);
    senka.addColorStop(0, 'rgba(0,0,0,0)'); senka.addColorStop(1, 'rgba(0,0,0,.65)');
    if (!P.sjaj) { g.fillStyle = senka; g.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
    g.restore();
    if (P.prstenovi) prsten(true, t);
    requestAnimationFrame(crtaj);
  }
  requestAnimationFrame(crtaj);
  return () => (ziv = false);
}

// ───────────────────────── DNK ─────────────────────────
function prikaziDNK(k) {
  const { cv, g, w, h } = platno(k, 280);
  const BAZE = ['#e84118', '#4cd137', '#0097e6', '#fbc531'];
  const parovi = Array.from({ length: 22 }, () => Math.floor(Math.random() * 4));
  return okretanje(cv, (ax, ay) => {
    g.clearRect(0, 0, w, h);
    const st = [];
    parovi.forEach((b, i) => {
      const y = (i - parovi.length / 2) * 0.32, a = i * 0.6;
      const p1 = rotiraj([Math.cos(a), y, Math.sin(a)], 0.1, ay + Math.PI / 2);
      const p2 = rotiraj([Math.cos(a + Math.PI), y, Math.sin(a + Math.PI)], 0.1, ay + Math.PI / 2);
      st.push({ z: (p1[2] + p2[2]) / 2, l: [p1, p2, b] }, { z: p1[2], s: [p1, '#dfe6e9'] }, { z: p2[2], s: [p2, '#a29bfe'] });
    });
    st.sort((a, b) => b.z - a.z);
    const sk = h / 8.5, X = (p) => w / 2 + p[1] * sk, Y = (p) => h / 2 + p[0] * sk * 1.1;
    for (const s of st) {
      if (s.l) {
        const [a, b, t] = s.l, mx = (X(a) + X(b)) / 2, my = (Y(a) + Y(b)) / 2;
        g.lineWidth = 5; g.strokeStyle = BAZE[t]; g.beginPath(); g.moveTo(X(a), Y(a)); g.lineTo(mx, my); g.stroke();
        g.strokeStyle = BAZE[3 - t]; g.beginPath(); g.moveTo(mx, my); g.lineTo(X(b), Y(b)); g.stroke();
      } else {
        const [p, c] = s.s; const r = 7 / (1 + p[2] * 0.15);
        g.fillStyle = c; g.beginPath(); g.arc(X(p), Y(p), r, 0, 7); g.fill();
      }
    }
  }, { brzina: 0.02, nagib: 0 });
}

// ───────────────────────── mape ─────────────────────────
let geoPodaci = null;
async function geo() {
  if (!geoPodaci) geoPodaci = await (await fetch('/geo/svet.json')).json();
  return geoPodaci;
}
// prirodni oblici (alati/gradi-prirodu.js): predeli, mora, jezera i dodatne reke – učitavaju se tek kad zatrebaju
let prirodaPodaci = null;
async function priroda() {
  if (!prirodaPodaci) prirodaPodaci = fetch('/geo/priroda.json').then((r) => r.json()).catch(() => ({}));
  return prirodaPodaci;
}
const OBLASTI = {
  svet: [-170, -58, 180, 80], evropa: [-25, 34, 45, 71], balkan: [13, 39, 30, 47.5], srbija: [18.6, 41.75, 23.2, 46.3],
  afrika: [-20, -36, 53, 38], azija: [25, -11, 150, 75], 'j-amerika': [-85, -57, -32, 14], 's-amerika': [-170, 5, -50, 75],
  australija: [110, -48, 180, -8], 'bliski-istok': [25, 12, 63, 43],
  // regije (Geografija 7)
  'juzna-evropa': [-10.5, 34.5, 30, 47.5], 'srednja-evropa': [4, 44.5, 25, 55.5], 'zapadna-evropa': [-11, 41.5, 10, 59.5],
  'severna-evropa': [-25, 53.5, 33, 71.5], 'istocna-evropa': [20, 41, 62, 70], 'sfrj': [13, 40.6, 23.2, 46.9],
  'jugozapadna-azija': [25, 11, 75, 44], 'juzna-azija': [60, 5, 98, 37.5], 'jugoistocna-azija': [91, -11.5, 142, 28.5],
  'istocna-azija': [72, 17, 147, 54], 'centralna-azija': [45, 34.5, 88, 56], 'severna-afrika': [-18, 14, 40, 38], 'podsaharska-afrika': [-18, -36, 52, 18],
  'srednja-amerika': [-118, 6, -59, 33], 'okeanija': [110, -48, 205, 22], 'novi-zeland': [165.5, -47.5, 179, -34],
};
// polarne oblasti: azimutna ekvidistantna projekcija oko pola (r = ugaono rastojanje od pola)
const POLARNE = { arktik: { pol: 1, do: 33 }, antarktik: { pol: -1, do: 32 } };
async function prikaziMapu(k, m) {
  const D = await geo();
  const I = window.IstorijskeKarte || { oblasti: {}, linije: {}, karte: {} };
  const karta = m.karta ? I.karte[m.karta] || {} : null;
  const trebaPriroda = m.predeli || m.mora || m.jezera || (m.reke || []).some((r) => !D.reke[r]);
  const N = trebaPriroda ? await priroda() : {};
  const polar = POLARNE[m.oblast];
  const kutija = m.kutija || (!m.oblast && karta?.kutija) || OBLASTI[m.oblast] || OBLASTI.evropa;
  const [x0, y0, x1, y1] = polar ? [-180, -90, 180, 90] : kutija;
  const kos = Math.cos((((y0 + y1) / 2) * Math.PI) / 180);
  const W = 1000, H = polar ? 1000 : Math.round((1000 * (y1 - y0)) / ((x1 - x0) * kos));
  // okvir preko 180. meridijana (Okeanija): zapadne dužine se nastavljaju iza 180°
  const L = x1 > 180 ? (a) => (a < 0 && a + 360 <= x1 + 15 ? a + 360 : a) : (a) => a;
  const ravno = (lon, lat) => [((lon - x0) / (x1 - x0)) * W, ((y1 - lat) / (y1 - y0)) * H];
  const px = polar
    ? (lon, lat) => {
      const r = ((90 - polar.pol * lat) / polar.do) * 500, a = (lon * Math.PI) / 180;
      return [500 + r * Math.sin(a), 500 + polar.pol * r * Math.cos(a)];
    }
    : (lon, lat) => ravno(L(lon), lat);
  const uOkviru = polar ? (a, b) => (90 - polar.pol * b) < polar.do + 15 : (a, b) => L(a) > x0 - 15 && L(a) < x1 + 15 && b > y0 - 15 && b < y1 + 15;
  // u polarnoj projekciji: bez tačke na samom polu (inače linija iz centra) i sa zgusnutim dugim ivicama (paralele su lukovi)
  const gusto = (pr) => {
    if (!polar) return pr;
    const o = [];
    pr.forEach(([a, b], i) => {
      if (polar.pol * b > 89.5) return;
      const p = o[o.length - 1];
      if (p && i && Math.abs(a - p[0]) < 180) { const n = Math.min(60, Math.floor(Math.max(Math.abs(a - p[0]), Math.abs(b - p[1])) / 2)); for (let j = 1; j < n; j++) o.push([p[0] + ((a - p[0]) * j) / n, p[1] + ((b - p[1]) * j) / n]); }
      o.push([a, b]);
    });
    return o;
  };
  // ceo prsten prelazi iza 180° ili nijedna njegova tačka (inače pruge preko mape): prelaze samo oni cele zapadne dužine
  const tackaPrstena = (prsten) => {
    if (polar || x1 <= 180) return px;
    const preko = prsten.every(([a]) => a <= 0) && prsten.some(([a]) => a + 360 <= x1 + 15);
    return preko ? (a, b) => ravno(a + 360, b) : ravno;
  };
  const putanja = (prsten, p = tackaPrstena(prsten)) => 'M' + gusto(prsten).map(([a, b]) => p(a, b).map((v) => v.toFixed(1)).join(',')).join('L') + 'Z';
  const linija = (l) => 'M' + l.map(([a, b]) => px(a, b).map((v) => v.toFixed(1)).join(',')).join('L');
  const istakni = new Set(m.istakni || (m.silueta ? [m.silueta] : []));
  // unutrašnji <svg> seče sve što izlazi iz okvira (kad je mapa niža od širine ekrana, spoljni se proširi)
  let svg = `<svg viewBox="0 0 ${W} ${H}" class="mapa" xmlns="http://www.w3.org/2000/svg"><svg width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="var(--more)"/>`;
  if (m.silueta) {
    // samo obris države, bez suseda – uvećano
    // samo glavno kopno i obližnja ostrva (bez prekomorskih teritorija, npr. Francuske Gvajane)
    const sve = D.drzave[m.silueta] || [];
    const bbox = (r) => r.reduce(([a, b, c, d], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(d, y)], [1e9, 1e9, -1e9, -1e9]);
    const vel = (r) => { const [a, b, c, d] = bbox(r); return (c - a) * (d - b); };
    const glavni = sve.reduce((x, r) => (vel(r) > vel(x) ? r : x), sve[0] || []);
    const [ga, gb, gc, gd] = bbox(glavni);
    const doseg = m.doseg ?? Math.max(4, (gc - ga + gd - gb) * 0.6);
    const rings = sve.filter((r) => { const [a, b, c, d] = bbox(r); return a < gc + doseg && c > ga - doseg && b < gd + doseg && d > gb - doseg; });
    let mx = 1e9, my = 1e9, Mx = -1e9, My = -1e9;
    rings.flat().forEach(([a, b]) => { mx = Math.min(mx, a); Mx = Math.max(Mx, a); my = Math.min(my, b); My = Math.max(My, b); });
    const kk = Math.cos(((my + My) / 2) * Math.PI / 180);
    const sw = (Mx - mx) * kk, sh = My - my, s = Math.min(900 / sw, 600 / sh);
    const P = (a, b) => [50 + ((a - mx) * kk) * s + (900 - sw * s) / 2, 50 + (My - b) * s + (600 - sh * s) / 2];
    svg = `<svg viewBox="0 0 1000 700" class="mapa silueta" xmlns="http://www.w3.org/2000/svg"><rect width="1000" height="700" fill="var(--kartica)"/>`;
    svg += `<path d="${rings.map((r) => 'M' + r.map(([a, b]) => P(a, b).map((v) => v.toFixed(1)).join(',')).join('L') + 'Z').join('')}" fill="var(--istaknuto)" stroke="#fff" stroke-width="4"/>`;
    k.insertAdjacentHTML('beforeend', svg + '</svg>');
    return () => {};
  }
  // istorijska karta (public/istorija.js): savremene granice se ne crtaju, preko kopna idu slojevi
  // (države/oblasti iz tog doba), linije (fronte, pohodi) i natpisi
  const natpis = (n) => {
    const [x, y] = px(n.lon, n.lat);
    const vel = n.vel === 'm' ? 24 : n.vel === 'v' ? 40 : 30;
    return `<text x="${x.toFixed(1)}" y="${(y + vel / 3).toFixed(1)}" class="nat${n.more ? ' more' : ''}" style="font-size:${vel}px${n.boja ? ';fill:' + esc(n.boja) : ''}" text-anchor="middle">${esc(n.t)}</text>`;
  };
  const slojevi = [...(karta?.slojevi || []), ...(m.slojevi || [])];
  const istorijska = !!(karta || slojevi.length);
  // prirodni oblici: istaknuti (treperi) su oni iz `istakni`, a ako nijedan nije naveden – svi navedeni
  const prirodno = (lista) => { const l = lista || []; const ima = l.some((x) => istakni.has(x)); return l.map((x) => [x, ima ? istakni.has(x) : true]); };
  const vidi = (rings) => rings.some((r) => r.some(([a, b]) => uOkviru(a, b)));
  for (const [ime, ist] of prirodno(m.mora)) {
    const r = (N.mora || {})[ime] || [];
    if (vidi(r)) svg += `<path d="${r.map((r) => putanja(r)).join('')}" class="mor${ist ? ' ist' : ''}"/>`;
  }
  const kopno = [];
  for (const [kod, rings] of Object.entries(D.drzave)) {
    const ist = istakni.has(kod);
    const vidljivo = rings.some((r) => r.some(([a, b]) => uOkviru(a, b)));
    if (!vidljivo) continue;
    const d = rings.map((r) => putanja(r)).join('');
    kopno.push(d);
    const dom = !ist && !istorijska && kod === 'SRB' && !istakni.size && ['srbija', 'balkan'].includes(m.oblast);
    svg += `<path d="${d}" class="${ist ? 'drz ist' : dom ? 'drz dom' : istorijska ? 'drz kop' : 'drz'}"/>`;
  }
  if (istorijska) {
    const id = 'kopno' + Math.random().toString(36).slice(2, 8);
    svg += `<clipPath id="${id}"><path d="${kopno.join('')}"/></clipPath><g clip-path="url(#${id})">`;
    const nat = [];
    for (const s of slojevi) {
      const o = typeof s.o === 'string' ? I.oblasti[s.o] || {} : s;
      // država (sa svojim rupama) je jedna putanja, a svaki dodatni prsten posebna – da se preklopljeni ne ponište
      const delovi = [...(o.d || []).map((kod) => D.drzave[kod] || []).filter((x) => x.length), ...(o.r || []).map((r) => [r])];
      const prst = delovi.flat();
      if (!prst.length) continue;
      const ist = s.kljuc && istakni.has(s.kljuc);
      svg += `<g class="sl${ist ? ' ist' : ''}" style="fill:${esc(s.boja || '#888')}">${delovi.map((d) => `<path d="${d.map((r) => putanja(r)).join('')}"/>`).join('')}</g>`;
      const sakrij = m.bezNatpisa === true || (m.sakrij || []).includes(s.kljuc);
      if (s.natpis && !sakrij) {
        let na = s.na || o.na;
        if (!na) {
          const g = prst.reduce((x, r) => (r.length > x.length ? r : x), []);
          const [a, b, c, e] = g.reduce(([a, b, c, e], [x, y]) => [Math.min(a, x), Math.min(b, y), Math.max(c, x), Math.max(e, y)], [1e9, 1e9, -1e9, -1e9]);
          na = [(a + c) / 2, (b + e) / 2];
        }
        nat.push({ lon: na[0], lat: na[1], t: s.natpis, vel: s.vel });
      }
    }
    svg += '</g>';
    for (const n of [...nat, ...(karta?.natpisi || [])]) svg += natpis(n);
  }
  // predeli (planine, pustinje, poluostrva…) i jezera preko kopna
  for (const [ime, ist] of prirodno(m.predeli)) {
    const r = (N.predeli || {})[ime] || [];
    if (vidi(r)) svg += `<path d="${r.map((r) => putanja(r)).join('')}" class="pred${ist ? ' ist' : ''}"/>`;
  }
  for (const [ime, ist] of prirodno(m.jezera)) {
    const r = (N.jezera || {})[ime] || [];
    if (vidi(r)) svg += `<path d="${r.map((r) => putanja(r)).join('')}" class="jez${ist ? ' ist' : ''}"/>`;
  }
  for (const r of [...(karta?.reke || []), ...(m.reke || [])]) for (const l of D.reke[r] || (N.reke || {})[r] || []) svg += `<path d="${linija(l)}" class="reka${istorijska ? ' tiha' : ''}"/>`;
  // linije: pohodi, fronte, putovanja (iz istorijske karte ili sopstvene `tacke`)
  const lid = 'lin' + Math.random().toString(36).slice(2, 8), natLin = [];
  const linije = [...(karta?.linije || []), ...(m.linije || [])];
  linije.forEach((l, i) => {
    const tt = typeof l.l === 'string' ? I.linije[l.l] || [] : l.tacke || [];
    if (tt.length < 2) return;
    const boja = esc(l.boja || '#ff4757'), mid = `${lid}s${i}`;
    if (l.strelica) svg += `<marker id="${mid}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0,0L10,5L0,10Z" fill="${boja}"/></marker>`;
    svg += `<path d="${linija(tt)}" pathLength="1" class="lin${l.isprekidana ? ' isp' : ' crtaj'}" style="stroke:${boja};stroke-width:${l.debljina || 4}px;animation-delay:${(l.kasni || 0) + 0.3}s"${l.strelica ? ` marker-end="url(#${mid})"` : ''}/>`;
    if (l.natpis) { const [a, b] = l.na || tt[Math.floor(tt.length / 2)]; natLin.push({ lon: a, lat: b, t: l.natpis, vel: 'm', boja: l.boja }); }
  });
  for (const n of natLin) svg += natpis(n);
  if (polar) { const [, y] = px(0, polar.pol * 66.56); svg += `<circle cx="500" cy="500" r="${Math.abs(y - 500).toFixed(1)}" class="polarni"/>`; }
  for (const n of m.natpisi || []) svg += natpis(n);
  // natpis bliske tačke koji bi pao preko već ispisanog ide ispod svoje tačke
  const zauzeto = [];
  let natTacaka = '';
  const visinaNatpisa = (x, y, t) => {
    const w = String(t.oznaka).length * (t.znak ? 24 : 21), sudar = (v) => zauzeto.some((z) => Math.abs(z.x - x) < (z.w + w) / 2 && Math.abs(z.v - v) < 34);
    const v = [y - W / 40, y + W / 55 + 34, y - W / 40 - 36, y + W / 55 + 70].find((q) => !sudar(q)) ?? y - W / 40;
    zauzeto.push({ x, w, v });
    return v;
  };
  for (const t of m.tacke || []) {
    const [x, y] = px(t.lon, t.lat);
    if (t.znak) svg += `<g class="pin znak"><text x="${x}" y="${y + 14}" text-anchor="middle" font-size="40">${esc(t.znak)}</text>`;
    else svg += `<g class="pin"><circle cx="${x}" cy="${y}" r="${W / 55}" /><circle cx="${x}" cy="${y}" r="${W / 55}" class="talas"/>`;
    if (t.oznaka) natTacaka += `<g class="pin"><text x="${x}" y="${visinaNatpisa(x, y, t)}" text-anchor="middle">${esc(t.oznaka)}</text></g>`;
    svg += '</g>';
  }
  svg += natTacaka; // natpisi preko svih tačaka
  const leg = m.legenda ?? karta?.legenda;
  k.insertAdjacentHTML('beforeend', svg + '</svg></svg>' + (leg && leg.length ? `<div class="legenda">${leg.map(([b, t]) => `<span><i style="background:${esc(b)}"></i>${esc(t)}</span>`).join('')}</div>` : ''));
  return () => {};
}

// ───────────────────────── vremenska lenta ─────────────────────────
// {"vrsta":"lenta","od":1800,"do":1840,"dogadjaji":[{"g":1804,"t":"Prvi srpski ustanak"},{"g":1815,"t":"?","ist":true}],
//  "periodi":[{"od":1804,"do":1813,"t":"Karađorđe","boja":"#4a90d9"}]}
function prikaziLentu(k, m) {
  const od = m.od, dok = m.do, W = 1000, P = 70;
  const X = (g) => P + ((g - od) / (dok - od)) * (W - 2 * P);
  const raspon = dok - od;
  const korak = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000].find((s) => raspon / s <= (od < 0 ? 4 : 10)) || 5000;
  // godine pre nove ere: „500. p. n. e.“ (oznaka na osi i podrazumevani natpis događaja)
  const godina = (g) => (g < 0 ? `${-Math.floor(g)}. p. n. e.` : `${Math.floor(g)}.`);
  const prelomi = (t) => {
    const reci = String(t).split(' '), red = [];
    for (const r of reci) { if (red.length && (red[red.length - 1] + ' ' + r).length <= 14) red[red.length - 1] += ' ' + r; else red.push(r); }
    return red.slice(0, 3);
  };
  const ev = (m.dogadjaji || []).map((d, i) => ({ ...d, i, x: X(d.g), redovi: prelomi(d.t) })).sort((a, b) => a.x - b.x);
  const nivoi = [1, -1, 2, -2, 3, -3, 4, -4], kraj = {};
  for (const e of ev) {
    const sir = Math.max(...e.redovi.map((r) => r.length), 6) * 19 + 24;
    e.tx = Math.min(Math.max(e.x, sir / 2 + 4), W - sir / 2 - 4);
    const nv = nivoi.find((n) => (kraj[n] ?? -1e9) < e.tx - sir / 2) ?? nivoi[e.i % 2];
    e.nivo = nv; kraj[nv] = e.tx + sir / 2;
  }
  const LV = 150;
  const gore = Math.max(0, ...ev.map((e) => e.nivo)), dole = Math.max(0, ...ev.map((e) => -e.nivo));
  const Y0 = gore * LV + 24, H = Y0 + Math.max(dole * LV, 30) + 30;
  let s = `<svg viewBox="0 0 ${W} ${H}" class="lenta" xmlns="http://www.w3.org/2000/svg">`;
  s += `<line x1="${P - 30}" y1="${Y0}" x2="${W - P + 30}" y2="${Y0}" class="osa"/><path d="M${W - P + 30},${Y0 - 12}L${W - P + 52},${Y0}L${W - P + 30},${Y0 + 12}Z" class="osa-vrh"/>`;
  for (const p of m.periodi || []) {
    const a = X(p.od), b = X(p.do);
    s += `<rect x="${a}" y="${Y0 - 14}" width="${Math.max(4, b - a)}" height="28" rx="6" style="fill:${esc(p.boja || '#5cc8ff')}" class="period"/>`;
    if (p.t && (b - a) > p.t.length * 13) s += `<text x="${(a + b) / 2}" y="${Y0 + 8}" text-anchor="middle" class="period-t">${esc(p.t)}</text>`;
  }
  for (let g = Math.ceil(od / korak) * korak; g <= dok; g += korak) {
    s += `<line x1="${X(g)}" y1="${Y0 - 8}" x2="${X(g)}" y2="${Y0 + 8}" class="crtica"/>`;
    if (g !== 0 && !ev.some((e) => Math.abs(e.x - X(g)) < 40)) s += `<text x="${X(g)}" y="${Y0 + (dole ? -22 : 40)}" text-anchor="middle" class="god-osa">${godina(g)}</text>`;
  }
  ev.forEach((e, j) => {
    const gor = e.nivo > 0, n = Math.abs(e.nivo);
    const yTekst = gor ? Y0 - n * LV + 32 : Y0 + (n - 1) * LV + 54;
    const yStub = gor ? yTekst + 33 * e.redovi.length + 10 : yTekst - 30;
    s += `<g class="dog${e.ist ? ' ist' : ''}" style="animation-delay:${0.2 + j * 0.25}s">`;
    s += `<line x1="${e.x}" y1="${Y0}" x2="${e.tx}" y2="${yStub}" class="stub"/><circle cx="${e.x}" cy="${Y0}" r="11" class="tackaL"/>`;
    s += `<text x="${e.tx}" y="${yTekst}" text-anchor="middle" class="god">${esc(e.n || godina(e.g))}</text>`;
    e.redovi.forEach((r, ri) => (s += `<text x="${e.tx}" y="${yTekst + 33 * (ri + 1)}" text-anchor="middle" class="opis${r === '?' ? ' upit' : ''}">${esc(r)}</text>`));
    s += '</g>';
  });
  k.insertAdjacentHTML('beforeend', s + '</svg>');
  return () => {};
}

// ───────────────────────── sat ─────────────────────────
function prikaziSat(k, m) {
  const [hh, mm] = String(m.vreme || '3:00').split(':').map(Number);
  const ugaoM = mm * 6, ugaoH = (hh % 12) * 30 + mm * 0.5;
  let s = '<svg viewBox="-110 -110 220 220" class="sat"><circle r="100" fill="var(--kartica)" stroke="#fff" stroke-width="5"/>';
  for (let i = 0; i < 60; i++) {
    const a = (i * 6 * Math.PI) / 180, d = i % 5 ? 92 : 84;
    s += `<line x1="${Math.sin(a) * d}" y1="${-Math.cos(a) * d}" x2="${Math.sin(a) * 97}" y2="${-Math.cos(a) * 97}" stroke="#fff" stroke-width="${i % 5 ? 1 : 3}"/>`;
  }
  for (let i = 1; i <= 12; i++) { const a = (i * 30 * Math.PI) / 180; s += `<text x="${Math.sin(a) * 70}" y="${-Math.cos(a) * 70 + 6}" text-anchor="middle" font-size="17" fill="#fff" font-weight="700">${i}</text>`; }
  s += `<line x1="0" y1="0" x2="0" y2="-50" stroke="#ffeaa7" stroke-width="7" stroke-linecap="round" transform="rotate(${ugaoH})"/>`;
  s += `<line x1="0" y1="0" x2="0" y2="-80" stroke="#74b9ff" stroke-width="4" stroke-linecap="round" transform="rotate(${ugaoM})"/>`;
  s += '<circle r="6" fill="#fff"/></svg>';
  k.insertAdjacentHTML('beforeend', s);
  return () => {};
}

// ───────────────────────── ostalo ─────────────────────────
function prikaziTekst(k, m) {
  const d = document.createElement('div');
  // formula sa rečima („…, pa je x = 3“) uz "pismo": true preslovljava se po pravilima iz pismo.js
  // (klasa formula-tekst nije u NE_DIRAJ, a formule, promenljive i jedinice pismo.js ostavlja latinicom)
  d.className = m.vrsta === 'emodzi' ? 'emodzi' : m.vrsta === 'citat' ? 'citat' : m.pismo ? 'formula-tekst' : 'formula';
  if (m.vrsta === 'formula' && [...String(m.tekst)].length > 22) d.classList.add('formula-duga');
  // formula (bez reči) se crta kao matematika: kurziv promenljivih, koren, razlomci
  if (m.vrsta === 'formula' && !m.pismo && !String(m.tekst).includes('$')) d.innerHTML = matTekst('$' + m.tekst + '$');
  else d.textContent = m.tekst;
  k.appendChild(d);
  return () => {};
}

// izvorni kôd (npr. TLA+ specifikacija): monospace, poravnat levo, uvek latinicom (.kod je u NE_DIRAJ)
// Prikaz u stilu „Carbon“: tamni prozor sa tri tačkice i bojenjem sintakse (Rust ili TLA+, `m.jezik` ili pogađanje).
const KOD_JEZICI = {
  rust: {
    kljucne: /^(as|async|await|break|const|continue|crate|dyn|else|enum|extern|fn|for|if|impl|in|let|loop|match|mod|move|mut|pub|ref|return|self|Self|static|struct|super|trait|type|unsafe|use|where|while|true|false)$/,
    tipovi: /^([A-Z][A-Za-z0-9_]*|i8|i16|i32|i64|i128|isize|u8|u16|u32|u64|u128|usize|f32|f64|bool|char|str)$/,
    komentar: /^\/\/[^\n]*/,
    niska: /^(b?"(?:\\.|[^"\\])*"|b?'(?:\\.|[^'\\])'|'[a-z_][a-z0-9_]*)/,
  },
  tla: {
    kljucne: /^(MODULE|EXTENDS|CONSTANT|CONSTANTS|VARIABLE|VARIABLES|ASSUME|THEOREM|LET|IN|IF|THEN|ELSE|CASE|OTHER|CHOOSE|EXCEPT|UNCHANGED|ENABLED|SUBSET|UNION|DOMAIN|INSTANCE|WITH|LOCAL|RECURSIVE|WF_|SF_|TRUE|FALSE|BOOLEAN)$/,
    tipovi: /^(Nat|Int|Real|Seq|Len|Append|Head|Tail|Cardinality)$/,
    komentar: /^(\\\*[^\n]*|\(\*[\s\S]*?\*\))/,
    niska: /^"(?:\\.|[^"\\])*"/,
    op: /^(\\[A-Za-z]+|[∧∨¬≜∈∉⊆⊂∪∩↦→←⇒≡□◇≠≤≥×∀∃′⟨⟩#]+)/, // \in, \A, \cup…, unicode simboli
  },
};
// tekst sa matematikom ($…$) – zajedničko za igru (app.js) i urednik (urednik.js), opis oznaka je u app.js
// Matematika u tekstu ($…$): matematički font, promenljive u kurzivu (kao u udžbeniku), brojevi i jedinice
// uspravno, pravi znak korena čija crta pokriva ceo izraz, razlomci {a|b} jedan iznad drugog, vektori, stepeni.
//   √{x}, √(x + 1), √2, √x  → koren      {a|b}, 3/4 → razlomak      ^{n}, _{n} → stepen, indeks      \vec{a} → vektor
//   \ce{O}, \ce{H₂O} → hemijski simbol/formula uspravno (A_r(\ce{O}), M_r(\ce{CO₂}))
const MAT_JEDINICE = /^(?:km|dm|cm|mm|m|kg|g|t|s|h|min|N|kN|J|kJ|MJ|W|kW|MW|Wh|kWh|Pa|kPa|Hz|V|A|mA|Ω|kΩ|K|l|ml|dl|din|cal|kcal)$/;
const MAT_RECI = new Set(['sin', 'cos', 'tg', 'ctg', 'log', 'ln', 'max', 'min', 'mod', 'nzd', 'nzs', 'lim', 'ili', 'je', 'pa', 'za', 'od', 'do', 'na', 'sa', 'ako', 'tj', 'npr']);
function kurziv(html) {
  // slova van oznaka i HTML entiteta; odluka po tekstu ispred (bez oznaka)
  return html.replace(/(<[^>]+>|&[#\w]+;)|([A-Za-zα-ωΔ]+)/g, (m, tag, rec, poz) => {
    if (tag) return m;
    const pre = html.slice(Math.max(0, poz - 40), poz).replace(/<[^>]*>/g, '').replace(/&[#\w]+;/g, '·').slice(-3);
    // jedinica: iza broja ili upitnika i razmaka („5 cm“, „? m/s“) ili iza „/“ posle jedinice („km/h“, „m/s“)
    if ((/[\d?][\s\u00a0]$/.test(pre) || /[A-Za-z]\/$/.test(pre)) && MAT_JEDINICE.test(rec)) return `<span class="jed">${rec}</span>`;
    // promenljiva: jedno slovo (x, a, α) ili oznaka tačaka velikim slovima (AB, ABC, ABCD)
    if ((rec.length === 1 && rec !== 'Δ') || /^[A-Z]{2,4}$/.test(rec)) return `<i class="v">${rec}</i>`;
    // proizvod promenljivih bez znaka („2gh“, „√{ab}“): svako slovo u kurzivu, ali ne funkcije i jedinice
    if (/^[a-z]{2,3}$/.test(rec) && !MAT_JEDINICE.test(rec) && !MAT_RECI.has(rec)) return [...rec].map((c) => `<i class="v">${c}</i>`).join('');
    return rec;
  });
}
function matTekst(t) {
  return esc(t).replace(/\$([^$]+)\$/g, (_, m0) => {
    let m = m0.replace(/\{,\}/g, ','); // LaTeX decimalni zarez „2{,}9“
    // dugačka formula: sme da se prelomi, ali samo posle znaka (=, +, ·…) – broj i jedinica ostaju zajedno
    const duga = m.replace(/[{}|^_\\]/g, '').length > 26;
    if (duga) m = m.split(/(?<=[=+−≈·×÷<>→⇒≤≥,;]) /).map((d) => d.replace(/ /g, '\u00a0')).join(' ');
    // hemijski zapis \ce{H₂O}: uspravno, bez kurziva (slova kao HTML entiteti – kurziv() ih preskače) – „$A_r(\ce{O})$“, „$\ce{H}$“
    m = m.replace(/\\ce\{([^{}]*)\}/g, (_, f) => `<span class="hem">${f.replace(/[A-Za-z]/g, (c) => '&#' + c.charCodeAt(0) + ';')}</span>`);
    let x = m.replace(/\\\|/g, '\u0001').replace(/\\\{/g, '\u0002').replace(/\\\}/g, '\u0003'), pre;
    // koren bez vitičastih zagrada: √(…), √144, √2,5, √x, √a₁ → √{…}
    x = x.replace(/√\(([^()]*)\)/g, '√{$1}').replace(/√(\d+(?:,\d+)?|[A-Za-zα-ω][₀-₉]?)(?![{\w])/g, '√{$1}');
    // prost razlomak od cifara „3/4“ (ne „1/0,5“ ni jedinice „km/h“)
    x = x.replace(/(?<![\w.,{|/])(\d+)\/(\d+)(?![\w.,}/])/g, '{$1|$2}');
    do {
      pre = x;
      x = x.replace(/√\{([^{}]*)\}/g, '<span class="koren"><span class="pod-korenom">$1</span></span>').replace(/\\vec\{([^{}]*)\}/g, '<span class="vektor">$1</span>')
        .replace(/\^\{([^{}|]*)\}/g, '<sup>$1</sup>').replace(/_\{([^{}|]*)\}/g, '<sub>$1</sub>')
        .replace(/\{([^{}|]*)\|([^{}|]*)\}/g, '<span class="razlomak"><span>$1</span><span>$2</span></span>');
    } while (x !== pre);
    // stepen i indeks bez zagrada: „x^2“, „1,4^2“, „A_1“, „h_a“
    x = x.replace(/\^(\d+|[a-zA-Z])/g, '<sup>$1</sup>').replace(/_(\d+|[a-zA-Z])/g, '<sub>$1</sub>');
    x = x.replace(/\u0001/g, '|').replace(/\u0002/g, '{').replace(/\u0003/g, '}');
    // sam broj (sa jedinicom) – „$3$“, „$20 N$“, „$0,4 m/s²$“: font teksta, bez pločice
    const broj = /^[−-]?\d[\d.,\s]*(?:\s?(?:[A-Za-zΩ°%]{1,3}(?:\/[A-Za-z]{1,2})?(?:[²³]|\^\{?[23]\}?)?))?$/.test(m.trim()) && !/^\d+[a-z]$/.test(m.trim());
    return `<span class="mat${broj ? ' broj' : ''}${duga ? ' duga' : ''}">${kurziv(x)}</span>`;
  }).replace(/\n/g, '<br>');
}

function bojiKod(tekst, jezik) {
  const J = KOD_JEZICI[jezik] || KOD_JEZICI.rust;
  const out = [];
  const span = (kl, s) => out.push(`<span class="k-${kl}">${esc(s)}</span>`);
  let t = tekst, m;
  while (t) {
    if ((m = t.match(J.komentar))) span('kom', m[0]);
    else if (J.op && (m = t.match(J.op))) span('op', m[0]);
    else if ((m = t.match(J.niska))) span('niz', m[0]);
    else if ((m = t.match(/^\d[\d_]*(\.\d+)?([iuf](8|16|32|64|128|size))?/))) span('br', m[0]);
    else if ((m = t.match(/^[A-Za-z_][A-Za-z0-9_]*!?/))) {
      const r = m[0], dalje = t.slice(r.length);
      if (r.endsWith('!')) span('makro', r);
      else if (J.kljucne.test(r)) span('klj', r);
      else if (J.tipovi.test(r)) span('tip', r);
      else if (/^\s*\(/.test(dalje)) span('fn', r);
      else out.push(esc(r));
    } else if ((m = t.match(/^(::|->|=>|==|\/\\|\\\/|\[\]|<>|~>|'|[&*?<>=!+\-|%^~]+)/))) span('op', m[0]);
    else { m = [t[0]]; out.push(esc(t[0])); }
    t = t.slice(m[0].length);
  }
  return out.join('');
}
function pogodiJezik(tekst) {
  return (/MODULE|VARIABLES?\b|\/\\|\\\/|==/.test(tekst) && !/\bfn\b|\blet\b/.test(tekst) ? 'tla' : 'rust');
}
function prikaziKod(k, m, auto, paket, kod) {
  const tekst = m.tekst || '';
  const jezik = KOD_JEZICI[m.jezik] ? m.jezik : KOD_JEZICI[kod] ? kod : pogodiJezik(tekst);
  const d = document.createElement('div');
  d.className = 'kod-prozor';
  d.innerHTML = `<div class="kod-traka"><i></i><i></i><i></i><span>${jezik === 'tla' ? 'TLA⁺' : 'Rust'}</span></div><pre class="kod">${bojiKod(tekst, jezik)}</pre>`;
  k.appendChild(d);
  return () => {};
}

function dugmeZvuk(k, natpis, pokreni) {
  const b = document.createElement('button');
  b.className = 'dugme-zvuk';
  b.innerHTML = `<span class="ikona-zvuk">▶</span> ${natpis}`;
  const vis = document.createElement('div');
  vis.className = 'vizuelizator';
  k.append(vis, b);
  let posao = null;
  const pusti = () => {
    Zvuk.stop();
    if (posao) posao.tajmeri.forEach(clearTimeout);
    b.classList.add('svira');
    posao = pokreni(vis);
    setTimeout(() => b.classList.remove('svira'), posao.trajanje);
  };
  b.onclick = pusti;
  return { pusti, stop: () => { Zvuk.stop(); posao?.tajmeri.forEach(clearTimeout); } };
}

function prikaziMelodiju(k, m, auto) {
  const boje = ['#ff7675', '#74b9ff', '#55efc4', '#ffeaa7', '#a29bfe', '#fd79a8'];
  Zvuk.pripremi(m.note, m.instrument);
  const d = dugmeZvuk(k, m.natpis || 'Pusti melodiju', (vis) => Zvuk.melodija(m.note, m.tempo || 120, m.instrument, (i) => {
    const n = document.createElement('span');
    n.className = 'nota';
    n.textContent = ['♪', '♫', '♩', '♬'][i % 4];
    n.style.left = 10 + Math.random() * 80 + '%';
    n.style.color = boje[i % boje.length];
    vis.appendChild(n);
    setTimeout(() => n.remove(), 1600);
  }));
  // automatsko puštanje se otkazuje ako se ekran promeni pre nego što krene
  const odlozeno = auto ? setTimeout(d.pusti, 400) : null;
  return () => { clearTimeout(odlozeno); d.stop(); };
}

function prikaziMorze(k, m, auto) {
  const d = dugmeZvuk(k, 'Pusti signal', (vis) => {
    vis.innerHTML = '<div class="morze-svetlo"></div>';
    const s = vis.firstChild;
    return Zvuk.morze(m.tekst, (on) => s.classList.toggle('upaljeno', on));
  });
  // automatsko puštanje se otkazuje ako se ekran promeni pre nego što krene
  const odlozeno = auto ? setTimeout(d.pusti, 400) : null;
  return () => { clearTimeout(odlozeno); d.stop(); };
}

function prikaziSliku(k, m, auto, paket) {
  const img = document.createElement('img');
  img.className = 'medij-slika' + (m.zamagljeno ? ' zamagljeno' : '');
  img.alt = '';
  img.src = /^(https?:|\/)/.test(m.src) ? m.src : `/kvizovi/${paket}/${m.src}`;
  if (m.isecak) img.style.objectPosition = m.isecak;
  img.onclick = () => img.classList.toggle('uvecano');
  k.appendChild(img);
  if (m.zamagljeno) setTimeout(() => img.classList.add('izostri'), 50);
  return () => {};
}

// SVG crtež iz kviz.json (pitanja predlažu i ljudi spolja, preko urednika): propuštaju se samo crtački
// elementi – bez skripti, obrada događaja (onload…), ugrađenih stranica i spoljnih veza
const SVG_ELEMENTI = new Set(['svg', 'g', 'path', 'polygon', 'polyline', 'line', 'rect', 'circle', 'ellipse', 'text', 'tspan', 'defs', 'marker',
  'lineargradient', 'radialgradient', 'stop', 'clippath', 'mask', 'pattern', 'symbol', 'use', 'title', 'desc']);
function bezbedanSVG(kod) {
  const t = document.createElement('template'); // sadržaj šablona je „mrtav“ dok se ne ubaci u stranicu
  t.innerHTML = typeof kod === 'string' ? kod : '';
  for (const el of [...t.content.querySelectorAll('*')]) {
    if (!SVG_ELEMENTI.has(el.localName.toLowerCase())) { el.remove(); continue; }
    for (const a of [...el.attributes]) {
      const ime = a.name.toLowerCase(), v = a.value.replace(/\s+/g, '');
      const veza = ime === 'href' || ime.endsWith(':href') || ime === 'src';
      if (ime.startsWith('on') || (veza && !v.startsWith('#')) || /javascript:/i.test(v) || /url\((?!['"]?#)/i.test(v)) el.removeAttribute(a.name);
    }
  }
  return t.content;
}

function prikaziSVG(k, m, auto, paket) {
  if (m.src) return prikaziSliku(k, m, auto, paket);
  const d = document.createElement('div');
  d.className = 'medij-svg';
  d.appendChild(bezbedanSVG(m.kod));
  // „~“ (oznaka natpisa koji se preslovljava, iz scena fizike) nije deo teksta
  for (const t of d.querySelectorAll('text, tspan')) if (t.firstChild?.nodeType === 3) t.firstChild.data = t.firstChild.data.replace(/^~/, '');
  k.appendChild(d);
  return () => {};
}

// geometrijski crtež zadatka (public/geo.js)
function prikaziGeo(k, m) {
  const d = document.createElement('div');
  d.className = 'medij-svg medij-geo';
  d.innerHTML = window.Geo.crtajGeo(m, { korak: 0 });
  k.appendChild(d);
  return () => {};
}

// animirana fizička scena (public/fizika.js)
function prikaziFiziku(k, m) {
  return window.Fizika ? window.Fizika.prikazi(k, m) : () => {};
}

// animirana biološka scena (public/biologija.js)
function prikaziBiologiju(k, m) {
  return window.Biologija ? window.Biologija.prikazi(k, m) : () => {};
}

// 3D hemija: atomi, jonske veze, reakcije (public/hemija3d.js) i laboratorija (public/laboratorija.js)
function prikaziHemiju(k, m) {
  return window.Hemija3D ? window.Hemija3D.prikazi(k, m) : () => {};
}
function prikaziLaboratoriju(k, m) {
  return window.Laboratorija ? window.Laboratorija.prikazi(k, m) : () => {};
}

const PRIKAZI = {
  slika: prikaziSliku, svg: prikaziSVG, melodija: prikaziMelodiju, morze: prikaziMorze, molekul: prikaziMolekul,
  telo: prikaziTelo, atom: prikaziAtom, planeta: prikaziPlanetu, dnk: prikaziDNK, mapa: prikaziMapu,
  sat: prikaziSat, lenta: prikaziLentu, formula: prikaziTekst, citat: prikaziTekst, emodzi: prikaziTekst, geo: prikaziGeo, kod: prikaziKod, fizika: prikaziFiziku,
  biologija: prikaziBiologiju, hemija: prikaziHemiju, laboratorija: prikaziLaboratoriju,
};

// glavna funkcija: vraća funkciju za čišćenje
function prikaziMedij(kontejner, m, { auto = false, paket = '', kod = null } = {}) {
  if (!m) return () => {};
  const f = Object.hasOwn(PRIKAZI, m.vrsta) ? PRIKAZI[m.vrsta] : null;
  if (!f) return () => {};
  kontejner.classList.add('medij', 'medij-' + m.vrsta);
  let ciscenje = () => {}, gasen = false;
  try {
    const r = f(kontejner, m, auto, paket, kod);
    // async medij (učitavanje) koji se završi posle gašenja ne sme da ostane da radi (animacija bi trošila telefon)
    if (r && r.then) r.then((c) => { if (gasen) c?.(); else ciscenje = c || ciscenje; }).catch((e) => console.error(e));
    else if (typeof r === 'function') ciscenje = r;
  } catch (e) { console.error(e); }
  if (m.opis) kontejner.insertAdjacentHTML('beforeend', `<div class="medij-opis">${matTekst(m.opis)}</div>`);
  return () => { gasen = true; ciscenje(); };
}

window.Mediji = { prikaziMedij, Zvuk, MOLEKULI, ATOMI, bojiKod, matTekst, rotiraj, platno, okretanje, shade, hexA };
})();
