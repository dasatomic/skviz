// Skviz – klijent (telefon ili TV ekran)
'use strict';
const { prikaziMedij, Zvuk } = window.Mediji;
const $ = (s, el = document) => el.querySelector(s);
const app = $('#app');
const EKRAN = location.pathname.startsWith('/ekran');
if (EKRAN) document.body.classList.add('ekran');
// TV = prikaz za veliki ekran: /ekran, ili vođa koji ne učestvuje u igri (V.gledam – npr. nastavnik pokazuje kviz)
let TV = EKRAN;
function postaviTV(da) {
  if (TV === da) return;
  TV = da;
  document.body.classList.toggle('ekran', da);
  kljucEkrana = ''; // drugačiji prikaz – ekran se crta iznova
}

const AVATARI = ['🦉', '🦊', '🐼', '🐯', '🦁', '🐸', '🐙', '🦄', '🐧', '🐨', '🐵', '🐶', '🐱', '🐰', '🦖', '🐢', '🦋', '🐝', '🦈', '🐳', '🌻', '🚀', '⚽', '🎸', '👑', '🧙', '🦸', '🤖', '👽', '🍕', '🌈', '⭐'];
const LAT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'đ', е: 'e', ж: 'ž', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'ć', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'č', џ: 'dž', ш: 'š' };

const ls = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
// ja.id je TAJNI ključ ovog uređaja (šalje se samo serveru); ostali igrači vide javni id koji server izvodi iz njega (V.ja)
function noviId() {
  try { return 'p-' + Array.from(crypto.getRandomValues(new Uint8Array(15)), (b) => b.toString(16).padStart(2, '0')).join(''); } catch {}
  return 'p-' + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12);
}
let ja = ls.get('ja', null);
if (!ja || typeof ja !== 'object' || typeof ja.id !== 'string' || ja.id.length < 8 || ja.id.length > 60)
  ja = { id: noviId(), ime: typeof ja?.ime === 'string' ? ja.ime : '', avatar: AVATARI[Math.floor(Math.random() * 12)] };
if (typeof ja.ime !== 'string') ja.ime = '';
if (typeof ja.avatar !== 'string') ja.avatar = AVATARI[0];
if (EKRAN && !ja.id.startsWith('tv-')) ja.id = 'tv-' + ja.id;
const sacuvajJa = () => { if (!EKRAN) ls.set('ja', ja); };

// ───── pismo: ćirilica (podrazumevano) ili latinica – važi za ceo prikaz ─────
// Kod i podaci ostaju na latinici; ceo ekran (tekst čvorovi, placeholder/title) se preslovljava u hodu.
let PISMO = ls.get('pismo', 'cirilica') === 'latinica' ? 'latinica' : 'cirilica';
const NE_DIRAJ = 'script,style,textarea,input,[data-lat],[lang="en"],.formula,.formula-mala,.kod-sobe,.adresa,.mat,.kod,.kod-prozor,.kod-uz';
const tr = (t) => (PISMO === 'cirilica' ? window.Pismo.uCirilicu(t) : String(t)); // pravila u pismo.js
function prevedi(koren) {
  if (PISMO !== 'cirilica') return;
  if (koren.nodeType === 3) { if (!koren.parentElement?.closest(NE_DIRAJ)) { const n = tr(koren.data); if (n !== koren.data) koren.data = n; } return; }
  if (koren.nodeType !== 1 || koren.closest(NE_DIRAJ)) return;
  for (const a of ['placeholder', 'title']) if (koren.hasAttribute?.(a)) koren.setAttribute(a, tr(koren.getAttribute(a)));
  koren.querySelectorAll('[placeholder],[title]').forEach((e) => { if (!e.closest(NE_DIRAJ) || e.matches('input,textarea')) for (const a of ['placeholder', 'title']) if (e.hasAttribute(a)) e.setAttribute(a, tr(e.getAttribute(a))); });
  const w = document.createTreeWalker(koren, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    if (n.parentElement?.closest(NE_DIRAJ)) continue;
    const t = tr(n.data);
    if (t !== n.data) n.data = t;
  }
}
new MutationObserver((lista) => {
  if (PISMO !== 'cirilica') return;
  for (const m of lista) {
    if (m.type === 'characterData') prevedi(m.target);
    else m.addedNodes.forEach(prevedi);
  }
}).observe(document.body, { childList: true, subtree: true, characterData: true });
function postaviPismo(p, crtajPonovo = true) {
  p = p === 'latinica' ? 'latinica' : 'cirilica';
  document.title = p === 'cirilica' ? 'Квиз' : 'Kviz';
  if (p === PISMO) return;
  PISMO = p;
  ls.set('pismo', p);
  if (!crtajPonovo) return;
  if (V) { kljucEkrana = ''; crtaj(); } else pocetna();
}
// kod sobe je uvek latinicom; ako se ukuca ćirilicom (ЗГЛА), pretvori u ZGLA
const kodSobe = (t) => [...String(t).trim().toLowerCase()].map((c) => LAT[c] ?? c).join('').toUpperCase();
const slovaOdg = () => (PISMO === 'cirilica' ? ['А', 'Б', 'В', 'Г'] : ['A', 'B', 'C', 'D']);

let V = null;          // poslednje stanje sa servera
let pomak = 0;         // razlika satova server - klijent
let izvor = null;      // EventSource
let kljucEkrana = '';  // kad se promeni – ekran se crta iznova
let ciscenje = [];     // funkcije za gašenje animacija
let kvizovi = [];
let tikTajmer = null;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// avatar i ikona predmeta kao sopstveni crtež (public/ikone.js); ključ ostaje emodži
const av = (a) => (window.Ikone ? Ikone.av(a) : esc(a));
const ik = (e) => (window.Ikone ? Ikone.ik(e) : esc(e));
const ui = (ime) => (window.Ikone ? Ikone.ui(ime) : '');
const MENI_IKONA = window.Ikone ? Ikone.ui('meni') : '☰';
// tekst sa matematikom: $…$ ostaje latinicom (oznake tačaka, promenljive), √{x} – koren sa crtom, {a|b} – razlomak, ^{n} – izložilac, _{c} – indeks,
// \vec{AB} – vektor, \| – obična crta (skup zadat osobinom: {n \| n ∈ N}), \{ \} – obične zagrade
// sadržaj kviza na stranom jeziku ("jezik": "en", npr. TLA+) ide u <span lang> – ne preslovljava se u ćirilicu
const strano = (html, jezik = V?.pitanje?.jezik) => (jezik ? `<span lang="${esc(jezik)}">${html}</span>` : html);
function mat(t) {
  return strano(V?.pitanje?.kod ? kodTekst(t, V.pitanje.kod) : matTekst(t));
}
// kviz o programiranju ("kod": "rust" | "tla"): $…$ je kôd u redu teksta – obojen, monospace, bez matematičkih zamena
function kodTekst(t, jezik) {
  return String(t ?? '').split(/\$([^$]+)\$/).map((deo, i) => (i % 2
    ? `<code class="kod-uz">${Mediji.bojiKod(deo, jezik)}</code>`
    : esc(deo).replace(/\n/g, '<br>'))).join('');
}
const matTekst = (t) => Mediji.matTekst(t);
const slovo = (c) => (PISMO === 'cirilica' ? c : LAT[c] ?? c);
const rec = (r) => [...(r || '')].map(slovo).join('');
const igrac = (id) => V?.igraci.find((x) => x.id === id);
const jaDomacin = () => !!V && !!V.ja && V.domacin === V.ja;
const sada = () => Date.now() + pomak;
// innerHTML samo kad se HTML promenio: stanje sa servera stiže i po nekoliko puta u sekundi (tokom pitanja svaki odgovor),
// a ponovno pisanje spor telefon skupo plaća (parsiranje, preslovljavanje, restart CSS animacija). Vraća da li je pisano.
function postaviHTML(el, html) {
  if (!el || el.dataset.h === html) return false;
  el.innerHTML = html;
  el.dataset.h = html;
  return true;
}

function poruka(t, ms = 2200) {
  const p = $('#poruka');
  p.textContent = t;
  p.classList.add('vidljiva');
  clearTimeout(poruka.t);
  poruka.t = setTimeout(() => p.classList.remove('vidljiva'), ms);
}

// Dok se server restartuje (deploy, ~1 s) zahtev ne prolazi: bez veze ili 502/503/504 od Caddy-ja. Akcija se tada
// ponavlja još nekoliko puta (ukupno ~4 s), da se ne izgubi odgovor ili reč poslata baš u tom trenutku. Ponavljanje je
// bezbedno: server zanemaruje drugi odgovor na isto pitanje, „Dalje“ nosi fazu, „Pokreni“ ne kreće dvaput.
// Zahtev sa rokom: na telefonu koji je promenio mrežu ili se probudio iz sna fetch ume da visi minutima (poluotvorena
// veza) – tada dodir „ne radi“ ništa. Posle roka zahtev se prekida i ponavlja (ili prijavljuje grešku).
function fetchRok(url, opcije = {}, ms = 10000) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  return fetch(url, { ...opcije, signal: ac.signal }).finally(() => clearTimeout(t));
}

async function akcija(tip, podaci = {}) {
  const telo = JSON.stringify({ tip, igrac: ja.id, soba: V?.kod || ls.get('soba', ''), ...podaci });
  // restart servera (deploy) ume da potraje nekoliko sekundi – zahtev se ponavlja do 6 s
  const kraj = Date.now() + 6000;
  for (;;) {
    try {
      const r = await fetchRok('/api/akcija', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: telo });
      if (r.status >= 502 && r.status <= 504 && Date.now() < kraj) throw new Error('restart');
      const j = await r.json();
      if (j.greska) poruka(j.greska);
      return j;
    } catch {
      if (Date.now() >= kraj) { poruka('Nema veze sa serverom'); return {}; }
      await new Promise((ok) => setTimeout(ok, 800));
    }
  }
}

// odgovor na pitanje: odmah se prikazuje kao zaključan, a pamti se dok ga server ne potvrdi (vidi primi)
let poslatOdgovor = null; // { kod, krug, rb, izbor }
async function posaljiOdgovor(izbor) {
  const o = (poslatOdgovor = { kod: V.kod, krug: V.krug, rb: V.pitanje.rb, izbor });
  V.mojOdgovor = izbor;
  const r = await akcija('odgovor', { izbor });
  // nije stigao do servera – otključaj, da igrač može ponovo
  if (r.ok !== true && poslatOdgovor === o) {
    poslatOdgovor = null;
    if (V && V.faza === 'pitanje' && V.kod === o.kod && V.krug === o.krug && V.pitanje.rb === o.rb) { V.mojOdgovor = null; crtaj(); }
  }
}

// ───────────────────────── veza ─────────────────────────
let nacin = 'sse';      // 'sse' ili 'poll' (long-polling kad SSE ne prolazi, npr. kroz Cloudflare tunel)
let generacija = 0;
let sseRadi = false;    // SSE je bar jednom proradio na ovoj stranici

// verzija koda sa servera pri prvom stanju; ako se kasnije promeni (server je dobio novi kod), stranica se osveži
let mojaVerzija = null;
// Razlika satova server − telefon. Svaka poruka nosi `sada` servera, ali stiže sa zakašnjenjem (mreža, zagušen Wi-Fi),
// pa je izmerena razlika uvek manja od prave. Od skorašnjih merenja važi najveće (ono sa najmanje kašnjenja) – inače
// telefon kome poruke kasne vidi više preostalih sekundi nego ostali.
const uzorciPomaka = [];
function izmeriPomak(sadaServera, primljeno) {
  if (typeof sadaServera !== 'number') return;
  uzorciPomaka.push(sadaServera - primljeno);
  if (uzorciPomaka.length > 12) uzorciPomaka.shift();
  pomak = Math.max(...uzorciPomaka);
}
let videnoPreskoceno = '';
function primi(v, izmereno) {
  if (v.klijent) {
    if (mojaVerzija === null) mojaVerzija = v.klijent;
    else if (v.klijent !== mojaVerzija) {
      // TV ekran posle osvežavanja ne zna sobu (telefon je pamti u localStorage) – zato ide na adresu sa kodom
      if (EKRAN && v.kod) location.replace('/ekran?soba=' + encodeURIComponent(v.kod)); else location.reload();
      return;
    }
  }
  if (!izmereno) izmeriPomak(v.sada, Date.now()); // long-polling (SSE meri pri prijemu poruke)
  // Odgovor je poslat, a server ga još nije zabeležio: stanje izazvano TUĐIM odgovorom (u velikoj sobi stižu jedno za
  // drugim) ne sme da „vrati“ dugmad – inače igrač misli da dodir nije uspeo i bira ponovo, a važi prvi izbor.
  if (poslatOdgovor) {
    const o = poslatOdgovor;
    if (v.faza === 'pitanje' && v.kod === o.kod && v.krug === o.krug && v.pitanje?.rb === o.rb && v.mojOdgovor === null) v.mojOdgovor = o.izbor;
    else poslatOdgovor = null; // server ga je potvrdio (ili je pitanje prošlo)
  }
  const staro = V;
  V = v;
  // vlasnik je preskočio pitanje – svima kratko obaveštenje (jednom, i ne posle ponovnog povezivanja)
  if (v.preskoceno) {
    const k = `${v.kod}|${v.preskoceno.krug}|${v.preskoceno.rb}`;
    if (k !== videnoPreskoceno && staro?.kod === v.kod) poruka('⏩ Pitanje je preskočeno – niko ne dobija poene');
    videnoPreskoceno = k;
  }
  if (v.podesavanja?.pismo && v.podesavanja.pismo !== PISMO) { postaviPismo(v.podesavanja.pismo, false); kljucEkrana = ''; }
  postaviTV(EKRAN || !!v.gledam);
  if (!EKRAN && !v.gledam && !v.igraci.some((x) => x.id === v.ja)) {
    // izbačen ili soba nova – vrati na početak
    if (staro) { prekiniVezu(); V = null; ls.set('soba', ''); poruka('Nisi više u sobi'); pocetna(); return; }
  }
  crtaj(staro);
}

// Poruke sa SSE toka: svaka se odmah spoji sa prethodnom (`isto` – delovi stanja koje server nije ponovio, vidi
// posaljiToku u server.js), a crta se samo najnovija. Spor telefon (ili zauzet crtanjem medija) inače bi crtao jedno po
// jedno zastarelo stanje i kasnio za ostalima; ovako odmah preskoči na trenutno.
let naCekanju = null, primljenaVerzija = -1;
function primiSaToka(v, gen) {
  const bilo = naCekanju;
  naCekanju = { v, gen };
  if (bilo) return;
  setTimeout(() => {
    const x = naCekanju;
    naCekanju = null;
    if (x && x.gen === generacija) primi(x.v, true);
  }, 0);
}

function prekiniVezu() {
  generacija++;
  naCekanju = null;
  primljenaVerzija = -1;
  if (izvor) { izvor.close(); izvor = null; }
}

async function anketa(kod, gen) {
  while (gen === generacija) {
    try {
      // server drži zahtev najviše 20 s – duže čekanje znači mrtvu vezu
      const r = await fetchRok(`/api/stanje?soba=${encodeURIComponent(kod)}&igrac=${encodeURIComponent(ja.id)}&v=${V && V.kod === kod ? V.verzija : -1}`, { cache: 'no-store' }, 30000);
      if (gen !== generacija) return;
      if (r.status === 404) { prekiniVezu(); V = null; ls.set('soba', ''); poruka('Soba više ne postoji'); return pocetna(); }
      if (!r.ok) { await new Promise((ok) => setTimeout(ok, r.status === 429 ? 5000 : 1500)); continue; }
      const v = await r.json();
      if (gen !== generacija) return;
      primi(v);
    } catch { await new Promise((ok) => setTimeout(ok, 1500)); }
  }
}

function povezi(kod) {
  prekiniVezu();
  const gen = generacija;
  ls.set('soba', kod);
  if (nacin === 'poll') return anketa(kod, gen);
  let stiglo = false, prethodna = null;
  izvor = new EventSource(`/api/dogadjaji?soba=${encodeURIComponent(kod)}&igrac=${encodeURIComponent(ja.id)}&ziv=1&d=1`);
  izvor.onmessage = (e) => {
    if (gen !== generacija) return;
    const primljeno = Date.now();
    stiglo = sseRadi = true;
    const v = JSON.parse(e.data);
    if (v.isto) {
      // nema prethodne poruke na ovom toku (ne bi smelo da se desi) – nova veza donosi celo stanje
      if (!prethodna) return povezi(kod);
      for (const k of v.isto) v[k] = prethodna[k];
      delete v.isto;
    }
    prethodna = { ...v }; // kopija: primi menja polja poruke (npr. mojOdgovor), a sledeća poruka se spaja sa poslatim
    primljenaVerzija = v.verzija;
    izmeriPomak(v.sada, primljeno);
    primiSaToka(v, gen);
  };
  izvor.onerror = async () => {
    // v=-1: server odgovara odmah (ne drži zahtev otvoren kao kod long-pollinga)
    const r = await fetchRok(`/api/stanje?soba=${encodeURIComponent(kod)}&igrac=x&v=-1`, { method: 'HEAD', cache: 'no-store' }, 5000).catch(() => null);
    if (gen !== generacija) return;
    if (r && r.status === 404) { prekiniVezu(); V = null; ls.set('soba', ''); poruka('Soba više ne postoji'); return pocetna(); }
    // Pregledač sam ponovo otvara tok samo posle mrežne greške. Ako je odgovor bio greška (502 od Caddy-ja dok se
    // server restartuje), EventSource se trajno zatvara (readyState 2) – tada se povezujemo sami.
    if (izvor && izvor.readyState === 2) setTimeout(() => { if (gen === generacija) povezi(kod); }, 1500);
  };
  // ako za 3 s ne stigne ništa preko SSE-a, prelazimo na long-polling (samo ako SSE nikad nije proradio –
  // inače je to samo restart servera, a ne mreža koja ne propušta SSE)
  setTimeout(() => {
    if (!stiglo && !sseRadi && gen === generacija) { nacin = 'poll'; povezi(kod); }
  }, 3000);
}

// ───── puls: „tu sam“ serveru + provera da tok zaista radi ─────
// Zaključan telefon (ili promena Wi-Fi ↔ mobilni) često ostavi SSE vezu „otvorenom“ (readyState 1), a ništa više ne
// stiže – ekran se zamrzne. Puls na 10 s javlja serveru da je igrač tu (bez pulsa server ga posle ~35 s smatra
// odsutnim i vođstvo prelazi na drugog), a odgovor nosi verziju sobe: ako je i posle sledećeg pulsa naše stanje
// starije od verzije koju je server već imao, tok je mrtav – povezujemo se ponovo.
let ocekivanaVerzija = -1, pulsRadi = false;
async function puls() {
  // šalje se i kad je stranica u pozadini (dok god pregledač pušta tajmere) – kratko prebacivanje u drugu aplikaciju
  // ne čini igrača odsutnim; zaključan telefon zamrzne tajmere i tek tada puls izostane
  if (pulsRadi || !V || nacin !== 'sse' || !izvor) return;
  const kod = V.kod, gen = generacija;
  if (izvor.readyState === 2 && !document.hidden) { ocekivanaVerzija = -1; return povezi(kod); }
  pulsRadi = true;
  try {
    const r = await fetchRok(`/api/ziv?soba=${encodeURIComponent(kod)}&igrac=${encodeURIComponent(ja.id)}`, { cache: 'no-store' }, 8000);
    if (gen !== generacija || !V || V.kod !== kod) return;
    if (r.status === 404) { prekiniVezu(); V = null; ls.set('soba', ''); poruka('Soba više ne postoji'); return pocetna(); }
    if (!r.ok) return;
    const { v } = await r.json();
    if (gen !== generacija || !V) return;
    if (document.hidden) { ocekivanaVerzija = -1; return; } // obnova veze tek kad se ekran vidi (probudi)
    const imam = Math.max(V.verzija, primljenaVerzija);
    if (ocekivanaVerzija >= 0 && imam < ocekivanaVerzija) { ocekivanaVerzija = -1; return povezi(kod); }
    ocekivanaVerzija = v > imam ? v : -1;
    // server već ima novije stanje: ako ni za 3 s ne stigne, tok je mrtav ili zatrpan – nova veza odmah donosi
    // trenutno stanje (ranije se čekao sledeći puls, pa je ekran stajao i do 20 s)
    if (ocekivanaVerzija >= 0) setTimeout(puls, 3000);
  } catch {
    // puls nije prošao (mreža) – ako tok ipak radi, sve je u redu; ako ne radi, sledeći puls ga obnavlja
  } finally { pulsRadi = false; }
}
setInterval(puls, 10000);

// „O igri“ (statični tekst iz index.html, i za pretraživače) – samo na početnom ekranu telefona
function ocisti() {
  $('.meni')?.remove();
  app.classList.remove('na-pocetnoj');
  ciscenje.forEach((f) => { try { f(); } catch {} });
  ciscenje = [];
  clearInterval(tikTajmer);
  Zvuk.stop();
}

function crtaj(staro) {
  const f = V.faza;
  let kljuc = f;
  if (f === 'pitanje' || f === 'otkrivanje') kljuc = 'p' + V.pitanje.rb + V.krug;
  if (f === 'reci' || f === 'reci-otkrivanje') kljuc = 'r' + V.reci.rb + V.krug;
  if (f === 'slovo' || f === 'slovo-otkrivanje') kljuc = 's' + V.slovo.rb + V.krug;
  if (f === 'raptori' || f === 'raptori-otkrivanje') kljuc = 'x' + V.raptori.rb + V.krug;
  if (f === 'trojka' || f === 'trojka-otkrivanje') kljuc = 't' + V.trojka.rb + V.krug;
  if (f === 'hemija' || f === 'hemija-otkrivanje') kljuc = 'h' + V.hemija.rb + V.krug;
  if (f === 'karta' || f === 'karta-otkrivanje') kljuc = 'k' + V.karta.rb + V.krug;
  if (f === 'xo' || f === 'xo-otkrivanje') kljuc = 'o' + V.xo.rb + V.krug;
  if (f === 'vremeplov' || f === 'vremeplov-otkrivanje') kljuc = 'v' + V.vremeplov.rb + V.krug;
  if (f === 'telo' || f === 'telo-otkrivanje') kljuc = 'a' + V.telo.rb + V.krug;
  if (f === 'greske' || f === 'greske-otkrivanje') kljuc = 'g' + V.greske.rb + V.krug;
  if (f === 'otprilike' || f === 'otprilike-otkrivanje') kljuc = 'n' + V.otprilike.rb + V.krug;
  if (f === 'poredaj' || f === 'poredaj-otkrivanje') kljuc = 'e' + V.poredaj.rb + V.krug;
  if (f === 'detalj' || f === 'detalj-otkrivanje') kljuc = 'd' + V.detalj.rb + V.krug;
  if (f === 'ulice' || f === 'ulice-otkrivanje') kljuc = 'u' + V.ulice.rb + V.krug;
  const nov = kljuc !== kljucEkrana;
  if (nov) { ocisti(); kljucEkrana = kljuc; app.innerHTML = ''; window.scrollTo(0, 0); }
  ({ lobi: ekranLobi, uvod: ekranUvod, pitanje: ekranPitanje, otkrivanje: ekranPitanje, tabela: ekranTabela,
    reci: ekranReci, 'reci-otkrivanje': ekranReci, slovo: ekranSlovo, 'slovo-otkrivanje': ekranSlovo,
    raptori: ekranRaptori, 'raptori-otkrivanje': ekranRaptori, trojka: ekranTrojka, 'trojka-otkrivanje': ekranTrojka,
    hemija: ekranHemija, 'hemija-otkrivanje': ekranHemija, karta: ekranKarta, 'karta-otkrivanje': ekranKarta, xo: ekranXO, 'xo-otkrivanje': ekranXO,
    vremeplov: ekranVremeplov, 'vremeplov-otkrivanje': ekranVremeplov, telo: ekranTelo, 'telo-otkrivanje': ekranTelo, greske: ekranGreske, 'greske-otkrivanje': ekranGreske, otprilike: ekranOtprilike, 'otprilike-otkrivanje': ekranOtprilike,
    poredaj: ekranPoredaj, 'poredaj-otkrivanje': ekranPoredaj, detalj: ekranDetalj, 'detalj-otkrivanje': ekranDetalj, ulice: ekranUlice, 'ulice-otkrivanje': ekranUlice, kraj: ekranKraj }[f] || ekranLobi)(nov, staro);
  meniDugme();
}

// ───────────────────────── početna ─────────────────────────
let linkIskoriscen = false; // kod sobe iz adrese (/ekran?soba=ABCD) koristi se samo jednom – inače mrtva soba vrti u krug
function pocetna() {
  ocisti();
  postaviTV(EKRAN);
  kljucEkrana = '';
  $('.meni-dugme')?.remove();
  const qs = new URLSearchParams(location.search);
  const kodIzLinka = (qs.get('soba') || '').toUpperCase();
  if (EKRAN) {
    app.innerHTML = `<h1 class="naslov-igre"><img class="logo" src="/logo.svg" alt="Сквиз"></h1><div class="podnaslov">📺 TV ekran – prikazuje igru za sve</div>
      <div class="kartica"><label>Kod sobe</label><input class="polje kod" id="kod" maxlength="4" value="${esc(kodIzLinka)}" placeholder="ABCD">
      <div style="height:12px"></div><button class="dugme zuto siroko" id="gledaj">Prikaži sobu</button></div>`;
    const kreni = () => { const k = kodSobe($('#kod').value); if (k.length === 4) povezi(k); };
    $('#gledaj').onclick = kreni;
    if (kodIzLinka && !linkIskoriscen) { linkIskoriscen = true; kreni(); }
    return;
  }
  // početna: samo ime, avatar, „Napravi sobu“ i ulaz kodom; sve ostalo je u meniju ☰ u uglu
  app.innerHTML = `
    <h1 class="naslov-igre"><img class="logo" src="/logo.svg" alt="Сквиз"></h1>
    <div class="kartica ulaz-ja">
      <input class="polje ime" id="ime" maxlength="16" value="${esc(ja.ime)}" placeholder="Tvoje ime" autocomplete="off" aria-label="Ime">
      <div class="avatari">${AVATARI.map((a) => `<button data-a="${a}" class="${a === ja.avatar ? 'izabran' : ''}" aria-label="${a}">${av(a)}</button>`).join('')}</div>
    </div>
    <button class="dugme glavno siroko" id="nova">Napravi sobu</button>
    <p class="ili-udji">ili uđi u postojeću</p>
    <div class="ulaz-kod"><input class="polje kod" id="kod" maxlength="4" placeholder="KOD" value="${esc(kodIzLinka || ls.get('soba', ''))}" aria-label="Kod sobe" autocomplete="off">
      <button class="dugme sivo" id="udji">Uđi</button></div>
    <section class="kako-se-igra">
      <h2>Kako se igra?</h2>
      <ol>
        <li>Svako na svom telefonu otvori <b data-lat>${esc(location.host)}</b> i upiše ime.</li>
        <li><b>Samo jedna osoba</b> dodirne <b>„Napravi sobu“</b>. Dobiće kod od 4 slova – neka ga kaže ostalima.</li>
        <li>Ostali upišu taj kod i dodirnu <b>„Uđi“</b>.</li>
        <li>Kad svi uđu, osoba koja je napravila sobu bira kviz i pokreće igru.</li>
      </ol>
    </section>
    <div class="pocetna-dno"><button class="dugme-aplikacija" id="aplikacija" hidden>${ui('telefon')}<span>Instaliraj aplikaciju</span></button></div>`;
  app.classList.add('na-pocetnoj');
  $('#aplikacija').onclick = aplikacija;
  osveziAplikaciju();
  const ime = $('#ime');
  meniPocetne(() => (ja.ime = ime.value.trim()));
  app.querySelectorAll('.avatari button').forEach((b) => (b.onclick = () => {
    ja.avatar = b.dataset.a;
    app.querySelectorAll('.avatari button').forEach((x) => x.classList.toggle('izabran', x === b));
    Zvuk.efekat('klik');
  }));
  const proveri = () => {
    Zvuk.otkljucaj();
    ja.ime = ime.value.trim();
    if (!ja.ime) { poruka('Upiši ime 🙂'); ime.focus(); return false; }
    sacuvajJa();
    return true;
  };
  $('#nova').onclick = async () => {
    if (!proveri()) return;
    const r = await akcija('nova-soba', { ime: ja.ime, avatar: ja.avatar, pismo: PISMO, gledam: ja.gledam === true });
    if (r.kod) povezi(r.kod);
  };
  $('#udji').onclick = async () => {
    if (!proveri()) return;
    const kod = kodSobe($('#kod').value);
    if (kod.length !== 4) return poruka('Kod ima 4 slova');
    const r = await akcija('udji', { soba: kod, ime: ja.ime, avatar: ja.avatar });
    if (r.kod) povezi(r.kod);
  };
}

// meni ☰ na početnoj: pismo, TV ekran, predlog pitanja, kontakt, politika privatnosti (i izbor servera u Android aplikaciji)
function meniPocetne(sacuvajIme) {
  $('.meni-dugme')?.remove();
  const b = document.createElement('button');
  b.className = 'meni-dugme pocetna-meni';
  b.setAttribute('aria-label', 'Meni');
  b.innerHTML = MENI_IKONA;
  document.body.appendChild(b);
  b.onclick = () => {
    if ($('.meni')) return $('.meni').remove();
    const m = document.createElement('div');
    m.className = 'meni';
    m.innerHTML = `<div class="izbor pismo-izbor">${['cirilica', 'latinica'].map((p) => `<button data-pismo="${p}" class="${PISMO === p ? 'izabran' : ''}" ${p === 'latinica' ? 'data-lat' : ''}>${p === 'cirilica' ? 'Ćirilica' : 'Latinica'}</button>`).join('')}</div>
      <a href="/ekran">TV / veliki ekran</a><a href="/urednik">Predloži pitanje</a><button id="m-kontakt">Kontakt</button><a href="/privacy">Politika privatnosti</a>${window.SkvizAndroid ? '<button id="m-server">Server</button>' : ''}`;
    document.body.appendChild(m);
    m.querySelectorAll('[data-pismo]').forEach((x) => (x.onclick = () => { sacuvajIme(); m.remove(); Zvuk.efekat('klik'); postaviPismo(x.dataset.pismo); }));
    $('#m-kontakt', m).onclick = () => { sacuvajIme(); m.remove(); kontakt(); };
    if ($('#m-server', m)) $('#m-server', m).onclick = () => { m.remove(); window.SkvizAndroid.postMessage('server'); };
  };
}

// ───────────────────────── „Aplikacija“: Skviz na početnom ekranu telefona ─────────────────────────
// Chrome/Edge/Samsung (Android i računar) daju sopstveni prozor za instalaciju (beforeinstallprompt) – tada je
// dovoljan jedan dodir. Inače (iOS Safari/Chrome, Android Firefox, in-app pregledači Instagrama, Facebook-a, X-a)
// korak po korak vodi biblioteka add-to-homescreen (public/a2hs/, učitava se tek na dugme), a za pregledače koje
// ona ne zna – naše kratko uputstvo.
let instalacija = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); instalacija = e; osveziAplikaciju(); });
window.addEventListener('appinstalled', () => { instalacija = null; osveziAplikaciju(); });
const jeInstalirana = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const UA = navigator.userAgent;
const naIOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
const naAndroidu = /Android/.test(UA);
function osveziAplikaciju() {
  const b = $('#aplikacija');
  // u Android/iOS aplikaciji i već dodatoj ikoni nema smisla; na računaru samo kad pregledač ume da instalira
  if (b) b.hidden = !!window.SkvizAndroid || !!window.SkvizIOS || jeInstalirana() || !(naIOS || naAndroidu || instalacija);
}
let a2hs = null;
function ucitajA2HS() {
  return (a2hs ||= Promise.all([['link', '/a2hs/add-to-homescreen.min.css'], ['script', '/a2hs/add-to-homescreen.min.js']].map(([tag, url]) =>
    new Promise((ok, ne) => {
      const el = document.createElement(tag);
      if (tag === 'link') { el.rel = 'stylesheet'; el.href = url; } else el.src = url;
      el.onload = ok;
      el.onerror = () => { el.remove(); ne(); };
      document.head.appendChild(el);
    }))).catch((e) => { a2hs = null; throw e; }));
}
async function aplikacija() {
  Zvuk.efekat('klik');
  if (instalacija) {
    const e = instalacija;
    instalacija = null; // isti događaj se ne može ponovo pokazati; pregledač pošalje novi kad bude spreman
    try {
      await e.prompt();
      if ((await e.userChoice).outcome === 'accepted') poruka('Skviz je dodat na početni ekran ✓');
      osveziAplikaciju();
      return;
    } catch {} // pregledač ipak nije pokazao prozor → uputstvo korak po korak
  }
  try { await ucitajA2HS(); } catch { return uputstvoAplikacije(); }
  if (!$('#aplikacija')) return; // u međuvremenu se otišlo sa početne
  const a = window.AddToHomeScreen({
    appName: 'Skviz', appIconUrl: '/ikona-180.png', assetUrl: '/a2hs/img/',
    maxModalDisplayCount: -1, displayOptions: { showMobile: true, showDesktop: false }, allowClose: true,
  });
  a.show('sr');
  if (!a.modalIsShowing()) uputstvoAplikacije();
}
// pregledači koje biblioteka ne vodi (Samsung Internet bez prozora za instalaciju, Firefox/Opera na iOS-u…)
function uputstvoAplikacije() {
  const koraci = naIOS
    ? [`Otvori <b data-lat>${esc(location.host)}</b> u <b>Safariju</b>.`, 'Dodirni <b>Podeli</b> (kvadrat sa strelicom nagore).', 'Izaberi <b>Dodaj na početni ekran</b>.']
    : ['Otvori meni pregledača (<b>⋮</b> ili <b>☰</b>).', 'Izaberi <b>Dodaj na početni ekran</b> ili <b>Instaliraj aplikaciju</b>.', 'Potvrdi sa <b>Dodaj</b>.'];
  const m = document.createElement('div');
  m.className = 'aplikacija-prozor';
  m.innerHTML = `<div class="kartica"><img class="aplikacija-ikona" src="/ikona-180.png" alt=""><h2>Skviz na početnom ekranu</h2>
    <ol>${koraci.map((k) => `<li>${k}</li>`).join('')}</ol>
    <p class="sitno">Ikona otvara Skviz preko celog ekrana, kao pravu aplikaciju.</p>
    <button class="dugme zuto siroko">U redu</button></div>`;
  m.onclick = (e) => { if (e.target === m || e.target.closest('button')) m.remove(); };
  document.body.appendChild(m);
}

// ───────────────────────── kontakt ─────────────────────────
function kontakt() {
  ocisti();
  window.scrollTo(0, 0);
  app.innerHTML = `
    <h1 class="naslov-igre mali"><img class="logo" src="/logo.svg" alt="Сквиз"></h1>
    <div class="kartica centar">
      <h2>Kontakt</h2>
      <p>Pitanja, predlozi i greške – javi nam se na Discord ili Telegram kanalu:</p>
      <a class="dugme zuto siroko" data-lat href="https://discord.gg/9sMYvbGZAr" target="_blank" rel="noopener">💬 Discord</a>
      <div class="sitno" style="margin-top:10px" data-lat>discord.gg/9sMYvbGZAr</div>
      <a class="dugme zuto siroko" style="margin-top:16px" data-lat href="https://t.me/skvizskviz" target="_blank" rel="noopener">✈️ Telegram</a>
      <div class="sitno" style="margin-top:10px" data-lat>t.me/skvizskviz</div>
    </div>
    <div class="centar"><button class="dugme" id="nazad">⬅ Nazad</button></div>`;
  $('#nazad').onclick = () => pocetna();
}

// ───────────────────────── meni ─────────────────────────
const prijavljena = new Set(); // pitanja koja je ovaj telefon već prijavio (u ovoj sesiji)
function meniDugme() {
  if ($('.meni-dugme:not(.pocetna-meni)')) return;
  $('.meni-dugme')?.remove();
  const b = document.createElement('button');
  b.className = 'meni-dugme';
  b.setAttribute('aria-label', 'Meni');
  b.innerHTML = MENI_IKONA;
  document.body.appendChild(b);
  b.onclick = () => {
    if ($('.meni')) return $('.meni').remove();
    const m = document.createElement('div');
    m.className = 'meni';
    const stavke = [[Zvuk.tiho ? 'zvuk' : 'tiho', Zvuk.tiho ? 'Uključi zvuk' : 'Isključi zvuk', () => (Zvuk.tiho = !Zvuk.tiho)]];
    if (jaDomacin() && V.faza !== 'lobi') stavke.push(['stop', 'Prekini igru (nazad u sobu)', () => akcija('lobi')]);
    if (jaDomacin() && V.faza === 'pitanje') stavke.push(['zavrsi', 'Završi pitanje sad', () => akcija('dalje', { faza: V.faza })]);
    // samo vlasnik sobe (ko ju je napravio): pitanje se preskače bez bodovanja, odmah sledeće
    if (!EKRAN && V.ja && V.vlasnik === V.ja && V.faza === 'pitanje' && V.pitanje) {
      const rb = V.pitanje.rb;
      stavke.push(['preskoci', 'Preskoči pitanje (bez poena)', () => akcija('preskoci', { rb })]);
    }
    // pitanje koje se upravo vidi: tiho se beleži za /admin, igra ide dalje
    if (!EKRAN && V?.pitanje && (V.faza === 'pitanje' || V.faza === 'otkrivanje')) {
      const P = V.pitanje, kljuc = `${V.kod}|${P.rb}|${P.tekst}`;
      if (prijavljena.has(kljuc)) stavke.push(['ok', 'Pitanje je prijavljeno', () => {}]);
      else stavke.push(['zastava', 'Prijavi pogrešno pitanje', () => {
        prijavljena.add(kljuc);
        poruka('Zabeleženo, hvala ✓');
        fetch('/api/akcija', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tip: 'prijavi', igrac: ja.id, soba: V.kod, rb: P.rb }) }).catch(() => {});
      }]);
    }
    if (!EKRAN) stavke.push(['izlaz', 'Izađi iz sobe', izadjiIzSobe]);
    stavke.forEach(([ikona, t, f]) => { const x = document.createElement('button'); x.innerHTML = `${ui(ikona)}<span>${esc(t)}</span>`; x.onclick = () => { m.remove(); f(); }; m.appendChild(x); });
    document.body.appendChild(m);
  };
}

// početna odmah, a server saznaje u pozadini (bez mreže se ponavlja do 6 s; posle toga sam primeti da igrača nema)
function izadjiIzSobe() {
  const soba = V.kod, kraj = Date.now() + 6000;
  prekiniVezu(); V = null; ls.set('soba', ''); pocetna();
  const javi = async () => {
    if (V?.kod === soba) return; // u međuvremenu se vratio u istu sobu
    try {
      const r = await fetchRok('/api/akcija', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tip: 'izadji', igrac: ja.id, soba }) });
      if (r.status < 502 || r.status > 504) return;
    } catch {}
    if (Date.now() < kraj) setTimeout(javi, 800);
  };
  javi();
}

// Sistemsko „Nazad“ u Android aplikaciji (MainActivity.kt): ekrani igre nisu u istoriji pregledača, pa o njima
// odlučuje stranica. Vraća 'obradjeno', 'izlaz' (početna – aplikacija se zatvara) ili null (obična istorija stranica).
let pitanjeZatvoreno = 0; // pritisak stariji od ovoga čekao je iza otvorenog pitanja – ne važi (ni kao novo pitanje, ni kao izlaz)
window.skvizNazad = (pritisnuto = Date.now()) => {
  if (pritisnuto <= pitanjeZatvoreno) return 'obradjeno';
  const prozor = $('.meni') || $('.aplikacija-prozor');
  if (prozor) { prozor.remove(); return 'obradjeno'; }
  if (EKRAN) return null;
  if (!V) {
    if (!$('#nazad')) return 'izlaz';
    $('#nazad').click(); // kontakt → početna
    return 'obradjeno';
  }
  const predmet = V.faza === 'lobi' && jaDomacin() && $('#promeni-predmet');
  if (predmet) { predmet.click(); return 'obradjeno'; }
  // potvrda ide posle povratka iz funkcije – confirm bi inače zadržao odgovor aplikaciji
  const kod = V.kod;
  setTimeout(() => {
    const da = confirm(tr('Izaći iz sobe?'));
    pitanjeZatvoreno = Date.now();
    if (da && V?.kod === kod) izadjiIzSobe();
  });
  return 'obradjeno';
};

function donjaTraka(html) {
  let d = $('.donja-traka');
  if (!html) { d?.remove(); return; }
  if (!d) { d = document.createElement('div'); d.className = 'donja-traka'; app.appendChild(d); }
  postaviHTML(d, html);
  return d;
}

function dugmeDalje(natpis = 'Dalje ➜') {
  if (!jaDomacin()) { donjaTraka(TV ? '' : '<div class="cekanje">Vođa igre nastavlja<span class="tackice"></span></div>'); return; }
  const d = donjaTraka(`<button class="dugme zuto" id="dalje">${natpis}</button>`);
  $('#dalje', d).onclick = () => { Zvuk.efekat('klik'); akcija('dalje', { faza: V.faza }); };
}

function avatarHTML(x, dodatak = '') {
  return `<div class="igrac ${x.povezan ? '' : 'odsutan'}" data-id="${esc(x.id)}">${x.id === V.domacin ? '<span class="kruna">👑</span>' : ''}
    <div class="av" style="border-color:${x.boja}">${av(x.avatar)}</div><div class="ime">${esc(x.ime)}</div>${dodatak}</div>`;
}

// ───── dva načina prikaza igrača: do 5 – avatari sa imenima; preko 5 – sažeto (brojač, mali avatari, skraćene liste) ─────
const MALO = 5;
const mnogo = () => V.igraci.length > MALO;

// ko je već odgovorio / predao (spisak id-jeva)
function koJeOdgovorio(spisak, rec = 'odgovorilo') {
  if (V.igraci.length <= 1 && !TV) return '';
  if (!mnogo()) return `<div class="igraci">${V.igraci.map((x) => avatarHTML(x, spisak.includes(x.id) ? '<span class="kvacica">✓</span>' : '')).join('')}</div>`;
  const n = V.igraci.filter((x) => spisak.includes(x.id)).length;
  const cekamo = V.igraci.filter((x) => !spisak.includes(x.id) && x.povezan);
  return `<div class="napredak"><div class="napredak-traka"><i style="width:${(100 * n) / V.igraci.length}%"></i></div><span><b>${n}</b> / ${V.igraci.length} ${rec}</span></div>
    <div class="mini-igraci">${V.igraci.map((x) => `<span class="mini ${spisak.includes(x.id) ? 'gotov' : ''} ${x.povezan ? '' : 'odsutan'} ${x.id === V.ja ? 'ja' : ''}" title="${esc(x.ime)}" style="border-color:${x.boja}">${av(x.avatar)}</span>`).join('')}</div>
    ${cekamo.length && cekamo.length <= 6 && n ? `<div class="sitno centar">Čekamo: ${cekamo.map((x) => esc(x.ime)).join(', ')}</div>` : ''}`;
}

// u sažetom prikazu: prvih `limit` redova + moj red (ako nisam među njima) + „i još N“
function skratiListu(lista, red, limit = TV ? 10 : 5) {
  if (!mnogo() || lista.length <= limit + 1) return lista.map(red).join('');
  const moj = lista.findIndex((x) => x.id === V.ja);
  let html = lista.slice(0, limit).map(red).join('');
  if (moj >= limit) html += '<div class="razmak">⋯</div>' + red(lista[moj], moj);
  const ostalo = lista.length - limit - (moj >= limit ? 1 : 0);
  if (ostalo > 0) html += `<div class="sitno centar">i još ${ostalo} ${ostalo % 10 === 1 && ostalo % 100 !== 11 ? 'igrač' : 'igrača'}</div>`;
  return html;
}
const mesto = (i) => (mnogo() ? `<b class="rb">${i + 1}.</b>` : '');

// ───────────────────────── lobi ─────────────────────────
async function ekranLobi(nov) {
  if (nov) {
    // spisak kvizova se osvežava pri svakom ulasku u lobi – pitanja objavljena bez restarta servera vidi svaka nova soba
    await osveziKvizove();
    // dok smo čekali server, igra je možda krenula ili smo izašli iz sobe
    if (!V || V.faza !== 'lobi' || kljucEkrana !== 'lobi') return;
    app.innerHTML = `
      <h1 class="naslov-igre mali"><img class="logo" src="/logo.svg" alt="Сквиз"></h1>
      <div class="kartica centar">
        <div class="sitno">Kod sobe</div><div class="kod-sobe">${V.kod}</div>
        <div class="igraci" id="igraci"></div><div class="sitno" id="broj-igraca"></div>
      </div>
      <div id="podesavanja"></div>`;
  }
  if (!$('#igraci')) return; // prvo crtanje još čeka /api/kvizovi – ono će prikazati i ovu izmenu
  $('#igraci').classList.toggle('gusto', mnogo());
  postaviHTML($('#igraci'), V.igraci.map((x) => avatarHTML(x)).join('') || '<div class="sitno">Još nema igrača</div>');
  $('#broj-igraca').textContent = V.igraci.length > 1 ? `${V.igraci.length} / 40 igrača` : '';
  if (jaDomacin()) {
    app.querySelectorAll('#igraci .igrac').forEach((el) => {
      if (el.dataset.id === V.ja) return;
      el.onclick = () => akcija('izbaci', { koga: el.dataset.id });
    });
  }
  podesavanja();
}

// ───── izbor kviza: 'opste' | 'oblast:biologija' | 'razred5-biologija' (cela godina) | 'razred5-biologija#3' (lekcija) ─────
const RAZREDI = [5, 6, 7, 8];
async function osveziKvizove() {
  try { const k = await (await fetch('/api/kvizovi')).json(); if (Array.isArray(k)) kvizovi = k; } catch {}
}
const kvizPo = (id) => kvizovi.find((x) => x.id === id);

// kategorija (kviz sa "kategorija": true, bez pitanja – npr. „Eksperimenti“) okuplja podkategorije iste oblasti (npr. TLA+)
function grupaOblasti(o) {
  const clanovi = kvizovi.filter((x) => x.oblast === o);
  const glavni = clanovi.find((x) => x.kategorija) || clanovi.find((x) => !x.razred) || clanovi[0] || {};
  const podkategorije = glavni.kategorija ? clanovi.filter((x) => x !== glavni && !x.razred) : [];
  return { oblast: o, glavni, clanovi, podkategorije, naziv: glavni.razred ? glavni.naziv.replace(/^\d+\. razred · /, '') : glavni.naziv, ikona: glavni.ikona, boja: glavni.boja, broj: clanovi.reduce((s, x) => s + x.broj, 0), zadaci: clanovi.every((x) => x.zadaci) };
}
const brojTema = (n) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'tema' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'teme' : 'tema'}`;
const brojLekcija = (n) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'lekcija' : n % 10 >= 2 && n % 10 <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 'lekcije' : 'lekcija'}`;
// natpis za ceo kviz sa lekcijama: „Cela godina“ (razredi) ili sopstveni ("celina": "Cela knjiga")
const celina = (k) => k.celina || 'Cela godina';

// rastavlja izbor na delove: { oblast, paket, lekcije (lista rednih brojeva) }
function rastaviIzbor(id) {
  id = String(id || 'opste');
  if (id.startsWith('oblast:')) return { oblast: id.slice(7), lekcije: [] };
  const [pid, lek] = id.split('#');
  const k = kvizPo(pid);
  const lekcije = lek ? lek.split(',').map((x) => +x).filter((n) => Number.isInteger(n) && n > 0) : [];
  return { oblast: k?.oblast || null, paket: k || null, lekcije };
}

function opisIzbora(id) {
  const r = rastaviIzbor(id);
  if (id === 'opste' || (!r.oblast && !r.paket)) return kvizPo('opste') || { naziv: 'Opšte znanje', ikona: '🌍' };
  if (!r.paket) { const g = grupaOblasti(r.oblast); return { naziv: g.naziv, podnaslov: g.podkategorije.length ? 'sve teme' : 'svi razredi', ikona: g.ikona, boja: g.boja }; }
  const k = r.paket;
  if (r.lekcije.length) {
    if (k.izborTeme) {
      // npr. „Opštinsko takmičenje 2024“ ili „Okružno takmičenje“ (sve godine)
      const tema = temaIzbora(k, r.lekcije);
      const naziv = r.lekcije.length === 1 ? `${tema || ''} ${k.lekcije[r.lekcije[0] - 1]?.naziv || ''}`.trim()
        : tema && r.lekcije.length === lekcijeTeme(k, tema).length ? tema : tema ? `${tema} (${r.lekcije.length} god.)` : brojLekcija(r.lekcije.length);
      return { naziv, podnaslov: k.naziv, ikona: k.ikona, boja: k.boja };
    }
    if (r.lekcije.length === 1) return { naziv: k.lekcije[r.lekcije[0] - 1]?.naziv || k.naziv, podnaslov: k.naziv, ikona: k.ikona, boja: k.boja, jezik: k.jezik };
    return { naziv: brojLekcija(r.lekcije.length), podnaslov: k.naziv, ikona: k.ikona, boja: k.boja, jezik: k.jezik };
  }
  return { naziv: k.naziv, podnaslov: k.razred || (k.celina && k.lekcije.length) ? celina(k).toLowerCase() : '', ikona: k.ikona, boja: k.boja };
}

// koliko najviše pitanja ima izabrani izvor (za opcije „Broj pitanja“)
function maksPitanja(P) {
  if (P.kviz === 'opste') return kvizPo('opste')?.broj || 25;
  const r = rastaviIzbor(P.kviz);
  if (r.lekcije.length) return r.lekcije.reduce((s, n) => s + (r.paket?.lekcije?.[n - 1]?.broj || 0), 0) || r.paket?.broj || 25;
  if (r.paket) return r.paket?.broj || 25;
  if (r.oblast) return grupaOblasti(r.oblast).broj || 25;
  return 25;
}
// opcije za „Broj pitanja“: standardni koraci do maksimuma; ako izvor ima manje od 25 pitanja, dodaj „N (sva)“
function brojPitanjaOpcije(maks) {
  if (!maks || maks >= 25) return { vrednosti: [5, 10, 15, 20, 25], natpisi: ['5', '10', '15', '20', '25'] };
  const std = [5, 10, 15, 20].filter((v) => v <= maks);
  if (std[std.length - 1] !== maks) std.push(maks);
  return { vrednosti: std, natpisi: std.map((v) => (v === maks ? `${v} (sva)` : String(v))) };
}
// promena kviza: „Broj pitanja“ van standardnih opcija (izbor „sva“ na malom izvoru) vraćamo na 15,
// da novi izvor uvek ima ispravno istaknutu opciju
const promeniKviz = (id) => {
  const p = { kviz: id };
  if (![5, 10, 15, 20, 25].includes(V.podesavanja.brojPitanja)) p.brojPitanja = 15;
  akcija('podesavanja', { podesavanja: p });
};

function karticaHTML(q) {
  return `<button class="kviz ${q.izabran ? 'izabran' : ''}" data-k="${q.id}"><div class="ik">${ik(q.ikona)}</div><div class="nz">${esc(q.naziv)}</div><div class="br">${q.broj} ${q.zadaci ? 'zadataka' : 'pitanja'}${q.razredi ? ' · po razredima' : ''}${q.teme ? ' · ' + brojTema(q.teme) : ''}</div></button>`;
}

function izborKvizaHTML(P) {
  const r = rastaviIzbor(P.kviz);
  // kartice: obični kvizovi + jedna kartica po oblasti (opšti kviz i razredi zajedno)
  const vidjene = new Set();
  const kartice = [];
  for (const q of kvizovi) {
    if (!q.oblast) { kartice.push({ id: q.id, naziv: q.naziv, ikona: q.ikona, broj: q.broj, izabran: q.id === P.kviz }); continue; }
    if (vidjene.has(q.oblast)) continue;
    vidjene.add(q.oblast);
    const g = grupaOblasti(q.oblast);
    kartice.push({ id: 'oblast:' + q.oblast, naziv: g.naziv, ikona: g.ikona, broj: g.broj, izabran: r.oblast === q.oblast, razredi: g.clanovi.some((x) => x.razred), teme: g.podkategorije.length, zadaci: g.zadaci });
  }
  const po = (id) => kartice.find((k) => k.id === id);
  const niz = (ids) => ids.map(po).filter(Boolean).map(karticaHTML).join('');
  const odeljak = (naziv) => `<div class="odeljak">${naziv}</div>`;
  // „Predmeti“: po redu po dve ili tri kartice; „Takmičenja“: zadaci sa takmičenja po predmetu; „Dodatno“: Eksperimenti
  // Parovi (matematika + zadaci, srpski + gramatika, fizika + zadaci) moraju da ostanu
  // jedan pored drugog i u dve kolone na telefonu – zato parovi idu prvo, pa samostalne oblasti.
  const predmeti = [
    ['oblast:matematika', 'oblast:matematika-zadaci'],
    ['srpski-jezik', 'oblast:srpski-gramatika'],
    ['oblast:fizika', 'oblast:fizika-zadaci'],
    ['oblast:hemija', 'oblast:hemija-laboratorija'],
    ['oblast:biologija', 'oblast:istorija', 'oblast:geografija'],
  ];
  // u odeljku „Takmičenja“ kartica nosi samo ime predmeta
  const takmicenja = [['oblast:matematika-takmicenja', 'Matematika']];
  const dodatno = ['oblast:eksperimenti'];
  const predmetiIds = [...predmeti.flat(), ...takmicenja.map(([id]) => id)];
  // „Kultura“: Opšte znanje + sve ostale oblasti (bilo koja nova oblast automatski završava ovde)
  const kultura = kartice.map((k) => k.id).filter((id) => !predmetiIds.includes(id) && !dodatno.includes(id));
  return `<div class="kartica">
    ${odeljak('Predmeti')}
    <div class="predmeti">${predmeti.map((ids) => `<div class="kvizovi">${niz(ids)}</div>`).join('')}</div>
    ${odeljak('Kultura')}
    <div class="kvizovi">${niz(kultura)}</div>
    ${odeljak('Takmičenja')}
    <div class="kvizovi">${takmicenja.map(([id, naziv]) => po(id) && karticaHTML({ ...po(id), naziv })).filter(Boolean).join('')}</div>
    ${odeljak('Dodatno')}
    <div class="kvizovi">${niz(dodatno)}</div>
  </div>`;
}

// lekcije jedne teme (redni brojevi od 1), npr. sve godine opštinskog takmičenja
const lekcijeTeme = (k, tema) => k.lekcije.map((l, i) => (l.tema === tema ? i + 1 : 0)).filter(Boolean);
// izabrana tema: sve izabrane lekcije pripadaju istoj temi
function temaIzbora(k, lekcije) {
  const teme = new Set(lekcije.map((n) => k.lekcije[n - 1]?.tema));
  return lekcije.length && teme.size === 1 ? [...teme][0] : null;
}
// izbor u dva koraka ("izborTeme": true, npr. takmičenja): tema (nivo), pa lekcije te teme (godine)
function temeHTML(k, lekcije) {
  const teme = [...new Set(k.lekcije.map((l) => l.tema).filter(Boolean))];
  const tema = temaIzbora(k, lekcije);
  let html = `<h3>${esc(k.naslovTeme || 'Tema')}</h3><div class="izbor razredi">
    <button data-k="${k.id}" class="${!lekcije.length ? 'izabran' : ''}">${esc(celina(k))}</button>
    ${teme.map((t) => `<button data-k="${k.id}#${lekcijeTeme(k, t).join(',')}" class="${t === tema ? 'izabran' : ''}">${esc(t)}</button>`).join('')}</div>`;
  if (!tema) return html;
  const sve = lekcijeTeme(k, tema);
  // cela tema izabrana → nijedna kućica nije štiklirana, istaknuto je „Sve“
  const izabrane = new Set(lekcije.length === sve.length ? [] : lekcije);
  html += `<h3>${esc(k.naslovLekcije || 'Lekcija')}</h3><div class="lekcije"><button class="lekcija ${izabrane.size ? '' : 'izabran'}" data-k="${k.id}#${sve.join(',')}" data-pid="${k.id}"><b>📚 Sve – ${esc(tema)}</b><span>${sve.reduce((s, n) => s + (k.lekcije[n - 1].broj || 0), 0)}</span></button>`;
  for (const n of sve) {
    const l = k.lekcije[n - 1];
    html += `<label class="lekcija ${izabrane.has(n) ? 'izabran' : ''}"><input type="checkbox" data-lekcija="${n}" ${izabrane.has(n) ? 'checked' : ''} ${l.broj ? '' : 'disabled'}> <span class="l-naziv">${esc(l.naziv)}</span><span>${l.broj}</span></label>`;
  }
  return html + '</div>';
}

// spisak lekcija izabranog kviza: „Cela godina“ (ili `celina`) + lekcije sa kućicama za više izbora
function lekcijeHTML(k, lekcije) {
  if (k.izborTeme) return temeHTML(k, lekcije);
  const izabrane = new Set(lekcije);
  let tema = null;
  let html = `<div class="lekcije"><button class="lekcija ${izabrane.size ? '' : 'izabran'}" data-k="${k.id}"><b>📚 ${esc(celina(k))}</b><span>${k.broj}</span></button>`;
  k.lekcije.forEach((l, i) => {
    if (l.tema && l.tema !== tema) { tema = l.tema; html += `<div class="tema">${strano(esc(tema), k.jezik)}</div>`; }
    const n = i + 1;
    html += `<label class="lekcija ${izabrane.has(n) ? 'izabran' : ''}"><input type="checkbox" data-lekcija="${n}" ${izabrane.has(n) ? 'checked' : ''} ${l.broj ? '' : 'disabled'}><span class="rb">${n}.</span> <span class="l-naziv">${strano(esc(l.naziv), k.jezik)}</span><span>${l.broj}</span></label>`;
  });
  return html + '</div>';
}

// drugi korak: izabrani predmet (sa „promeni“) + razred i lekcija, ako ih predmet ima
function izborRazredaHTML(P) {
  const r = rastaviIzbor(P.kviz);
  const opis = r.oblast ? grupaOblasti(r.oblast) : opisIzbora(P.kviz);
  let html = `<div class="kartica izabrani-predmet"><div class="ik">${ik(opis.ikona || '🌍')}</div><div class="nz">${esc(opis.naziv)}</div>
    <button id="promeni-predmet">← Promeni</button></div>`;
  if (!r.oblast) return html;
  const g = grupaOblasti(r.oblast);
  if (g.podkategorije.length) {
    // kategorija (npr. „Eksperimenti“): izbor teme, pa poglavlje/lekcija
    html += `<div class="kartica"><h3>Tema</h3><div class="izbor razredi">
      <button data-k="oblast:${g.oblast}" class="${!r.paket ? 'izabran' : ''}">Sve teme</button>
      ${g.podkategorije.map((k) => `<button data-k="${k.id}" class="${r.paket === k ? 'izabran' : ''}">${ik(k.ikona)} ${esc(k.naziv)}</button>`).join('')}</div>`;
    if (r.paket?.lekcije.length) html += lekcijeHTML(r.paket, r.lekcije);
    return html + '</div>';
  }
  if (!g.clanovi.some((x) => x.razred)) return html;
  const raz = r.paket?.razred || null;
  html += `<div class="kartica"><h3>Razred</h3><div class="izbor razredi">
    <button data-k="oblast:${g.oblast}" class="${!r.paket ? 'izabran' : ''}">Svi razredi</button>
    ${RAZREDI.map((n) => {
      const k = g.clanovi.find((x) => x.razred === n);
      return `<button ${k ? `data-k="${k.id}"` : 'disabled title="Još nema pitanja za ovaj razred"'} class="${raz === n ? 'izabran' : ''}">${n}.</button>`;
    }).join('')}</div>`;
  if (raz && r.paket.lekcije.length) html += lekcijeHTML(r.paket, r.lekcije);
  return html + '</div>';
}

// vođa bira u dva koraka: 1) predmet, 2) razred/lekcija + podešavanja + „Pokreni“
let korakLobija = 'predmet', korakSoba = null;
// dugmad sa vrednostima (krugovi, broj pitanja, pismo…) – zajedničko za prikaz podešavanja
const opcijaHTML = (P, ime, vrednosti, natpisi) => `<div class="izbor" data-p="${ime}">${vrednosti.map((v, i) =>
  `<button data-v="${v}" class="${String(P[ime]) === String(v) ? 'izabran' : ''}">${natpisi ? natpisi[i] : v}</button>`).join('')}</div>`;
// dugmad „Broj pitanja“ – zavisi od izabranih lekcija (koliko pitanja ima u izboru)
function brojPitanjaDugmad(P) {
  const maks = maksPitanja(P);
  const bpo = brojPitanjaOpcije(maks);
  const izabranoBr = Math.min(P.brojPitanja, maks);
  return bpo.vrednosti.map((v, i) => `<button data-v="${v}" class="${String(izabranoBr) === String(v) ? 'izabran' : ''}">${bpo.natpisi[i]}</button>`).join('');
}
// HTML koraka „podešavanja“ izdvojen zasebno da se izbor lekcija može ažurirati bez ponovnog iscrtavanja
function podesavanjaHTML(P) {
  const brojReciOpcije = P.krugovi === 'reci' ? [1, 2, 3, 5, 10, 15] : [0, 1, 2, 3, 5, 10, 15];
  return `
    ${izborRazredaHTML(P)}
    <div class="kartica"><h3>Podešavanja</h3>
      <div class="podesavanje"><span>Krugovi</span>${opcijaHTML(P, 'krugovi', ['oba', 'pitanja', 'reci'], ['Oba', V.zadaci ? 'Zadaci' : 'Pitanja', 'Bonus'])}</div>
      ${V.zadaci && P.krugovi !== 'reci' ? `<div class="podesavanje"><span>Broj zadataka</span>${opcijaHTML(P, 'brojZadataka', [1, 3, 5, 10])}</div>
      <div class="podesavanje"><span>Minuta po zadatku</span>${opcijaHTML(P, 'vremeZadatka', [120, 180, 300, 480, 600, 900], ['2', '3', '5', '8', '10', '15'])}</div>
      <div class="sitno">Zadaci se rešavaju na papiru; posle svakog sledi detaljno rešenje korak po korak.</div>` : ''}
      ${!V.zadaci && P.krugovi !== 'reci' ? `<div class="podesavanje"><span>Broj pitanja</span><div class="izbor" data-p="brojPitanja">${brojPitanjaDugmad(P)}</div></div>
      <div class="podesavanje"><span>Sekundi za pitanje</span>${opcijaHTML(P, 'vreme', [10, 15, 20, 30, 45])}</div>` : ''}
      ${P.krugovi !== 'pitanja' ? `<div class="sitno bonus-opis">${P.brojReci ? (IKONA_BONUSA[V.bonus] || '🎲') + ' ' : ''}${opisBonusa(V.bonus, P.brojReci, V.bonusi)}</div>
      <div class="podesavanje"><span>Bonus runde</span>${opcijaHTML(P, 'brojReci', brojReciOpcije)}</div>
      <div class="podesavanje"><span>Sekundi po rundi</span>${opcijaHTML(P, 'vremeReci', [45, 60, 75, 90, 120])}</div>
      ` : ''}
      <div class="podesavanje"><span>Pismo</span>${opcijaHTML(P, 'pismo', ['cirilica', 'latinica'], ['Ćirilica', '<span data-lat>Latinica</span>'])}</div>
      <label class="podesavanje ucestvujem"><span>Učestvujem u igri<small class="sitno">Isključi ako samo prikazuješ kviz (npr. nastavnik na velikom ekranu) – tada ne odgovaraš, a igru vodiš ti.</small></span>
        <input type="checkbox" id="igram" ${V.gledam ? '' : 'checked'}></label>
    </div>`;
}
// Ažurira oznake izabranih lekcija i dugmeta „Cela godina“ bez ponovnog iscrtavanja liste
function azurirajLekcije(k) {
  k.querySelectorAll('.lekcija:not([data-k])').forEach((lab) => {
    lab.classList.toggle('izabran', !!lab.querySelector('input[data-lekcija]')?.checked);
  });
  const cela = k.querySelector('.lekcija[data-k]');
  if (cela) cela.classList.toggle('izabran', !k.querySelector('input[data-lekcija]:checked'));
}
// Broj ponuđenih pitanja zavisi od izabranih lekcija – osveži samo tu opciju u mestu
function azurirajBrojPitanja(k, P) {
  const red = k.querySelector('.izbor[data-p="brojPitanja"]');
  if (!red) return;
  red.innerHTML = brojPitanjaDugmad(P);
  red.querySelectorAll('button').forEach((b) => (b.onclick = () => {
    Zvuk.efekat('klik');
    akcija('podesavanja', { podesavanja: { [b.parentNode.dataset.p]: b.dataset.v } });
  }));
}
function podesavanja() {
  const P = V.podesavanja;
  const k = $('#podesavanja');
  const izbor = opisIzbora(P.kviz);
  if (!jaDomacin()) {
    postaviHTML(k, `<div class="kartica centar"><div class="ik-veliko">${ik(izbor.ikona || '🌍')}</div><h2>${strano(esc(izbor.naziv), izbor.jezik)}</h2>
      ${izbor.podnaslov ? `<div class="sitno">${esc(izbor.podnaslov)}</div>` : ''}
      <div class="cekanje">Čeka se da vođa igre pokrene igru<span class="tackice"></span></div></div>`);
    donjaTraka('');
    return;
  }
  if (korakSoba !== V.kod) { korakSoba = V.kod; korakLobija = 'predmet'; }
  if (korakLobija === 'predmet') {
    const html = izborKvizaHTML(P);
    if (postaviHTML(k, html)) {
      k.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => {
        Zvuk.efekat('klik');
        const id = b.dataset.k;
        korakLobija = 'podesavanja';
        // isti predmet kao do sada – zadrži već izabran razred/lekciju
        const isti = id.startsWith('oblast:') && rastaviIzbor(P.kviz).oblast === id.slice(7);
        if (!isti && id !== P.kviz) promeniKviz(id);
        podesavanja();
        window.scrollTo({ top: $('#podesavanja').offsetTop - 10, behavior: 'smooth' });
      }));
    }
    donjaTraka('<div class="cekanje">Izaberi predmet ☝️</div>');
    return;
  }
  const html = podesavanjaHTML(P);
  if (postaviHTML(k, html)) {
    k.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => {
      Zvuk.efekat('klik');
      promeniKviz(b.dataset.k);
    }));
    k.querySelectorAll('input[data-lekcija]').forEach((cb) => (cb.onchange = () => {
      Zvuk.efekat('klik');
      // „Sve“ (cela godina ili cela tema – data-pid nosi id paketa) je izbor kad nijedna kućica nije štiklirana
      const sve = k.querySelector('.lekcija[data-k]');
      if (!sve) return;
      const pid = sve.dataset.pid || sve.dataset.k;
      let izabrane = [...k.querySelectorAll('input[data-lekcija]:checked')].map((x) => +x.dataset.lekcija).sort((a, b) => a - b);
      // izbor po temama: štiklirane sve lekcije teme = „Sve – tema“ (kućice se poništavaju, kao u prikazu)
      if (sve.dataset.pid && izabrane.length === k.querySelectorAll('input[data-lekcija]').length) {
        k.querySelectorAll('input[data-lekcija]').forEach((x) => (x.checked = false));
        izabrane = [];
      }
      const id = izabrane.length ? `${pid}#${izabrane.join(',')}` : sve.dataset.k;
      // Promena izbora lekcija ne sme da ponovo iscrta listu (to vraća skrol na vrh i treperi kao „refresh“):
      // samo se u mestu ažuriraju kućice, dugme „Cela godina“ i opcija „Broj pitanja“.
      azurirajLekcije(k);
      const novo = { kviz: id };
      if (![5, 10, 15, 20, 25].includes(P.brojPitanja)) novo.brojPitanja = 15;
      const noviP = { ...P, ...novo };
      azurirajBrojPitanja(k, noviP);
      // Odjek sa servera ne treba ponovo da iscrta istu listu – zapamti očekivani HTML.
      k.dataset.h = podesavanjaHTML(noviP);
      akcija('podesavanja', { podesavanja: novo });
    }));
    $('#promeni-predmet', k).onclick = () => { Zvuk.efekat('klik'); korakLobija = 'predmet'; podesavanja(); osveziKvizove().then(() => korakLobija === 'predmet' && V?.faza === 'lobi' && $('#podesavanja') && podesavanja()); };
    k.querySelectorAll('.izbor[data-p] button').forEach((b) => (b.onclick = () => {
      Zvuk.efekat('klik');
      akcija('podesavanja', { podesavanja: { [b.parentNode.dataset.p]: b.dataset.v } });
    }));
    // izbor se pamti na uređaju – nastavnik ga ne menja pri svakoj novoj sobi
    $('#igram', k).onchange = (e) => { Zvuk.efekat('klik'); ja.gledam = !e.target.checked; sacuvajJa(); akcija('gledam', { da: ja.gledam }); };
  }
  if (!V.igraci.length) { donjaTraka('<div class="cekanje">Čeka se da igrači uđu u sobu<span class="tackice"></span></div>'); return; }
  const d = donjaTraka(`<button class="dugme zeleno" id="start">▶ Pokreni igru${V.igraci.length === 1 && !V.gledam ? ' (sam)' : ''}</button>`);
  $('#start', d).onclick = () => { Zvuk.otkljucaj(); Zvuk.efekat('fanfare'); akcija('pokreni'); };
}

// opis bonus igara u lobiju; više rundi se deli na krugove različitih igara (Soba.planBonusa)
function opisBonusa(v, n, lista) {
  if (!n) return 'Bez bonus krugova';
  if (v === 'nasumicno') {
    const k = Math.min(n, 5);
    return k === 1 ? 'Bonus krug: <b>iznenađenje – najduža reč, Vremeplov, Otprilike, Poređaj!, Detalj, Spoj ulicu sa ličnošću ili igra „Na slovo…“</b>' : `Bonus: <b>iznenađenje – ${k} ${k < 5 ? 'različite igre' : 'različitih igara'}</b> (najduža reč, Vremeplov, Otprilike, Poređaj!, Detalj, Spoj ulicu sa ličnošću i igre „Na slovo…“)`;
  }
  if (v === 'sve') return n === 1 ? 'Bonus krug: <b>iznenađenje – bilo koja od bonus igara</b>' : 'Bonus: <b>iznenađenje – svaki krug druga igra</b> (sve bonus igre, nasumičnim redom)';
  // igre predmeta redom (Soba.planBonusa): koliko rundi, toliko različitih igara
  const igre = (lista?.length ? lista : [v, 'reci']).filter((x, i, a) => NAZIV_BONUSA[x] && a.indexOf(x) === i)
    // 'vremeplov|ulice', pa kasnije 'vremeplov' i 'ulice' → igra se samo još druga od te dve (Soba.planBonusa)
    // marker čije ostale igre ne dolaze kasnije ('trojka|xo', pa 'trojka') → kasnija igra se ne navodi posebno
    .map((x, i, a) => {
      const m = a.slice(0, i).find((y) => y.includes('|') && y.split('|').includes(x));
      if (!m) return x;
      return m.split('|').every((g) => g === x || a.slice(i + 1).includes(g)) ? 'druga' : null;
    })
    .filter((x, i, a) => x && (x !== 'druga' || a.indexOf('druga') === i))
    .slice(0, Math.max(1, n));
  if (!igre.length) return 'Bonus krug: <b>Najduža reč</b>';
  const imena = igre.map((x) => (x === 'druga' ? 'druga od te dve igre' : `<b>${esc(NAZIV_BONUSA[x])}</b>`));
  return imena.length === 1 ? `Bonus krug: ${imena[0]}` : `Bonus: ${imena.slice(0, -1).join(', ')} pa ${imena[imena.length - 1]}`;
}

// ───────────────────────── uvod kruga ─────────────────────────
function ekranUvod(nov) {
  if (!nov) return;
  const u = V.uvod;
  const pitanja = u.vrsta === 'pitanja';
  const kv = opisIzbora(V.podesavanja.kviz);
  if (u.vrsta === 'slovo' && u.bonus) return uvodSlova(u);
  if (u.vrsta === 'raptori') return uvodRaptora(u);
  if (u.vrsta === 'trojka') return uvodTrojke(u);
  if (u.vrsta === 'hemija') return uvodHemija(u);
  if (u.vrsta === 'karta') return uvodKarte(u);
  if (u.vrsta === 'xo') return uvodXO(u);
  if (u.vrsta === 'vremeplov') return uvodVremeplov(u);
  if (u.vrsta === 'telo') return uvodTela(u);
  if (u.vrsta === 'greske') return uvodGresaka(u);
  if (u.vrsta === 'otprilike') return uvodOtprilike(u);
  if (u.vrsta === 'poredaj') return uvodPoredaj(u);
  if (u.vrsta === 'detalj') return uvodDetalja(u);
  if (u.vrsta === 'ulice') return uvodUlica(u);
  app.innerHTML = `<div class="uvod">
    <div class="veliki">${pitanja ? ik(kv?.ikona || '❓') : '🔤'}</div>
    <div class="sitno">Krug ${u.broj}${pitanja && kv?.podnaslov ? ' · ' + esc(kv.podnaslov) : pitanja ? '' : ' · bonus'}</div>
    <h1>${pitanja ? esc(kv?.naziv || 'Pitanja') : 'Najduža reč'}</h1>
    <p>${pitanja && V.zadaci ? `${u.brojPitanja} ${u.brojPitanja === 1 ? 'zadatak' : u.brojPitanja < 5 ? 'zadatka' : 'zadataka'}, po ${Math.round(V.podesavanja.vremeZadatka / 60)} min. Pripremi papir i olovku! Tačan odgovor donosi poene (brže rešenje malo više), a posle svakog zadatka sledi detaljno rešenje korak po korak.`
      : pitanja ? `${u.brojPitanja} pitanja sa 4 ponuđena odgovora. Brži tačan odgovor donosi više poena, teška pitanja vrede ×1,5, a niz tačnih odgovora daje bonus!`
      : `${u.brojReci === 1 ? '12 slova' : `${u.brojReci}× po 12 slova`}. Složi što dužu reč u osnovnom obliku (imenica u jednini, glagol u infinitivu…) – važe i imena, npr. Venera ili Beograd. 100 poena po slovu, bonus za najdužu!${V.krugovi.includes('pitanja') && !V.zadaci ? ' U slovima se krije i jedan pojam iz prethodnih pitanja – ko ga pronađe, dobija +200.' : ''}`}</p>
  </div>`;
  Zvuk.efekat('bubanj');
  dugmeDalje('Kreni! ➜');
}

// uvod bonus kruga „Na slovo…“
function uvodSlova(u) {
  const B = u.bonus;
  const kat = B.kategorije.map((k) => `${k.ikona} ${esc(k.naziv)}`).join(' · ');
  const licnosti = B.kategorije.some((k) => k.licnosti);
  app.innerHTML = `<div class="uvod">
    <div class="veliki">${IKONA_BONUSA[B.vrsta] || '🔠'}</div>
    <div class="sitno">Krug ${u.broj} · bonus</div>
    <h1>${esc(B.naziv)}</h1>
    <div class="kategorije-slova uvod-kat">${kat}</div>
    <p>${u.brojReci === 1 ? 'Dobićete jedno slovo' : `${u.brojReci} runde, svaka sa novim slovom`} – napiši što više pojmova koji počinju tim slovom${B.kategorije.length > 1 ? ' (iz bilo koje kategorije)' : ''}.
      Važe latinica i ćirilica, a sitne slovne greške se praštaju.${licnosti ? ' Za ličnosti važi prezime ili ime po kome je poznata (Pupin, Pitagora) – možeš napisati i puno ime.' : ''}
      100 poena po pojmu, +50 za pojam koga se niko drugi nije setio, +300 za najviše pojmova!</p>
  </div>`;
  Zvuk.efekat('bubanj');
  dugmeDalje('Kreni! ➜');
}

// ───────────────────────── tajmer ─────────────────────────
function tajmer(pocetak, trajanje) {
  const traka = $('.tajmer i'), br = $('.sekunde');
  let posl = -1;
  const tik = () => {
    const ost = Math.max(0, pocetak + trajanje - sada());
    if (traka) traka.style.transform = `scaleX(${ost / trajanje})`;
    const s = Math.ceil(ost / 1000);
    if (br && s !== posl) {
      br.textContent = trajanje > 99000 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : s;
      br.classList.toggle('hitno', s <= 5);
      if (s <= 5 && s > 0 && posl !== -1) Zvuk.efekat('tik');
      posl = s;
    }
  };
  tik();
  clearInterval(tikTajmer);
  tikTajmer = setInterval(tik, 100);
}

// ───────────────────────── pitanje ─────────────────────────
// posebne vrste pitanja: natpis iznad pitanja
const VRSTE_PITANJA = { uljez: '🕵️ Izbaci uljeza', spoji: '🔗 Spoj pojmove', dokaz: '✍️ Dokaži' };

function zaglavljePitanja(P) {
  const zvezde = [1, 2, 3].map((i) => `<span style="opacity:${i <= P.tezina ? 1 : 0.25}">★</span>`).join('');
  return `
      <div class="traka"><span class="znacka">${P.rb}/${P.ukupno}</span>
        ${P.oblast ? `<span class="znacka" style="background:${P.oblast.boja}">${ik(P.oblast.ikona)} ${esc(P.oblast.naziv)}</span>` : ''}
        <span class="znacka tezina" title="težina">${zvezde}${P.tezina === 3 ? ' ×1,5' : ''}</span><span class="razmak"></span><span class="sekunde"></span></div>
      <div class="tajmer"><i></i></div>
      ${VRSTE_PITANJA[P.vrsta] ? `<div class="vrsta-pitanja">${VRSTE_PITANJA[P.vrsta]}</div>` : ''}
      ${P.izvor ? `<div class="izvor-zadatka">🏆 ${esc(P.izvor)}</div>` : ''}
      <div class="pitanje-tekst${P.zadatak ? ' zadatak' : ''}">${mat(P.tekst)}</div>`;
}

// rezultat igrača, „Da li si znao?“ i poeni svih igrača – zajedničko za sve vrste pitanja
function otkrivanjePitanja(P, naslov) {
  const moj = V.dobitak[V.ja];
  let rez = '';
  if (moj && !TV && moj.dokaz) {
    // dokaz se ne boduje – nema „Tačno/Netačno“
  } else if (moj && !TV) {
    if (moj.tacno) {
      rez = `<div class="rezultat dobro">${P.vrsta === 'spoji' ? 'Sve tačno!' : 'Tačno!'} +${moj.poeni}</div>${moj.bonus ? `<div class="bonus">${ui('plamen')} Niz od ${moj.niz} tačnih: +${moj.bonus}</div>` : ''}`;
      Zvuk.efekat('tacno');
      if (moj.niz >= 3) konfete(40);
    } else if (moj.pogodjeno) {
      rez = `<div class="rezultat delimicno">${moj.pogodjeno} od ${moj.od} tačno · +${moj.poeni}</div>`;
      Zvuk.efekat('tacno');
    } else {
      rez = `<div class="rezultat lose">${moj.bez ? 'Vreme je isteklo' : 'Netačno'}</div>`;
      Zvuk.efekat('netacno');
    }
  } else if (TV) Zvuk.efekat('tacno');
  const tacniLista = V.igraci.filter((x) => V.dobitak[x.id]?.tacno).sort((a, b) => V.dobitak[a.id].ms - V.dobitak[b.id].ms);
  const brzi = tacniLista[0];
  const poeni = V.igraci.length > 1 || TV ? `<div class="kartica"><div class="lista-poena">${skratiListu([...V.igraci].sort((a, b) => b.poeni - a.poeni), (x, i) => {
    const d = V.dobitak[x.id] || {};
    return `<div class="st ${x.id === V.ja ? 'ja' : ''}" style="animation-delay:${0.1 * Math.min(i, 8)}s">${mesto(i)}<span style="font-size:1.4em">${av(x.avatar)}</span><b>${esc(x.ime)}</b>
      ${d.poeni > 0 ? `<span class="plus">+${d.poeni + (d.bonus || 0)}</span>${d.od ? ` <span class="sitno">${d.pogodjeno}/${d.od}</span>` : ''}${x === brzi && tacniLista.length > 1 ? ' ⚡' : ''}` : '<span class="sitno">—</span>'}<span class="p">${x.poeni}</span></div>`;
  })}</div></div>` : '';
  return `${rez}
      <div class="kartica zanimljivost">${naslov}${P.objasnjenje ? `<p>${mat(P.objasnjenje)}</p>` : ''}
      ${P.zanimljivost ? `<h3 style="margin-top:12px">${ui('sijalica')} Da li si znao?</h3><div>${mat(P.zanimljivost)}</div>` : ''}
      ${P.medijiOdgovora ? '<div id="medij-odgovora"></div>' : ''}</div>
      ${P.resenje ? resenjeHTML(P) : ''}
      ${poeni}`;
}

// medij uz zanimljivost (npr. fotografija onoga što je bio tačan odgovor) – crta se tek pri otkrivanju
function prikaziMedijOdgovora(P) {
  const k = $('#medij-odgovora');
  if (k && P.medijiOdgovora) ciscenje.push(prikaziMedij(k, P.medijiOdgovora, { auto: true, paket: P.paket, kod: P.kod }));
}

// ───── rešenje zadatka korak po korak: crtež prati korak (novi elementi se pojavljuju, delovi se ističu) ─────
// Osnovni crtež rešenja je „resenjeCrtez“ (ili geo crtež iz pitanja) i gradi se korak po korak; korak može imati
// i svoj „crtez“: geo crtež ili bilo koji drugi medij (npr. animirana fizička scena).
const crtezResenja = (P) => P.resenjeCrtez || (P.mediji?.vrsta === 'geo' ? P.mediji : null);

function resenjeHTML(P) {
  const R = P.resenje;
  const crtez = crtezResenja(P) || R.some((k) => k.crtez);
  return `<div class="kartica resenje"><h3>${P.vrsta === 'dokaz' ? '✍️ Dokaz' : '📝 Rešenje'}</h3>
    ${crtez ? '<div class="medij medij-svg resenje-crtez" id="resenje-crtez"></div>' : ''}
    <ol class="koraci">${R.map((k, i) => `<li data-k="${i}">${mat(k.t)}</li>`).join('')}</ol>
    <div class="koraci-dugmad"><button class="dugme sivo" id="kr-pre">◀</button><span id="kr-br"></span>
      <button class="dugme zuto" id="kr-sled">Sledeći korak ▶</button><button class="dugme sivo" id="kr-sve">Sve</button></div>
  </div>`;
}

function pokreniResenje(P) {
  const R = P.resenje;
  let tek = 0, vidljivo = 0;
  const crtez = $('#resenje-crtez');
  const osnova = crtezResenja(P);
  // animirani medij koraka (npr. fizička scena) se ne pokreće iznova dok se korak ne promeni
  let tekuci = null, gasi = () => {};
  ciscenje.push(() => gasi());
  const prikazi = () => {
    app.querySelectorAll('.koraci li').forEach((li, i) => {
      li.classList.toggle('skriven', i > vidljivo);
      li.classList.toggle('aktivan', i === tek);
    });
    if (crtez) {
      const k = R[tek];
      const m = k.crtez || osnova;
      crtez.style.display = m ? '' : 'none';
      if (m && m.vrsta !== 'geo') {
        if (m !== tekuci) {
          gasi();
          crtez.innerHTML = '';
          const d = document.createElement('div');
          crtez.appendChild(d);
          gasi = prikaziMedij(d, m, { auto: true, paket: P.paket, kod: P.kod });
          tekuci = m;
        }
      } else {
        gasi(); gasi = () => {}; tekuci = null;
        if (m) crtez.innerHTML = window.Geo.crtajGeo(m, { korak: k.crtez ? 99 : tek + 1, istakni: k.i || [], prevod: tr });
      }
    }
    $('#kr-br').textContent = `${tek + 1} / ${R.length}`;
    $('#kr-pre').disabled = tek === 0;
    $('#kr-sled').disabled = tek === R.length - 1;
    $('#kr-sve').style.display = vidljivo === R.length - 1 ? 'none' : '';
  };
  const idi = (i) => { tek = Math.max(0, Math.min(R.length - 1, i)); vidljivo = Math.max(vidljivo, tek); prikazi(); };
  $('#kr-pre').onclick = () => { Zvuk.efekat('klik'); idi(tek - 1); };
  $('#kr-sled').onclick = () => { Zvuk.efekat('klik'); idi(tek + 1); $('.koraci li.aktivan')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); };
  $('#kr-sve').onclick = () => { vidljivo = R.length - 1; prikazi(); };
  app.querySelectorAll('.koraci li').forEach((li) => (li.onclick = () => { if (!li.classList.contains('skriven')) idi(+li.dataset.k); }));
  // veliki ekran sam prolazi kroz korake
  if (TV) {
    const t = setInterval(() => { if (tek < R.length - 1) idi(tek + 1); else clearInterval(t); }, 7000);
    ciscenje.push(() => clearInterval(t));
  }
  prikazi();
}

function ekranPitanje(nov, staro) {
  const P = V.pitanje;
  if (P.vrsta === 'spoji') return ekranSpoji(nov, staro);
  if (P.vrsta === 'dokaz') return ekranDokaz(nov, staro);
  const otkriveno = V.faza === 'otkrivanje';
  if (nov) {
    app.innerHTML = `${zaglavljePitanja(P)}
      <div id="medij"></div>
      <div class="odgovori" id="odgovori">${P.odgovori.map((o, i) => `<button class="odg" data-i="${i}" data-slovo="${slovaOdg()[i]}">${mat(o)}<span class="glasovi"></span><span class="procenat"></span></button>`).join('')}</div>
      <div id="ispod"></div>`;
    if (P.mediji) ciscenje.push(prikaziMedij($('#medij'), P.mediji, { auto: true, paket: P.paket, kod: P.kod }));
    else $('#medij').remove();
    if (P.odgovori.every((o) => o.length < 18) && !TV) $('#odgovori').classList.add('dvokolonski');
    app.querySelectorAll('.odg').forEach((b) => (b.onclick = () => {
      if (TV || V.faza !== 'pitanje' || V.mojOdgovor !== null) return;
      Zvuk.efekat('klik');
      posaljiOdgovor(+b.dataset.i);
      ekranPitanje(false);
    }));
    if (!otkriveno) tajmer(P.pocetak, P.trajanje);
  }
  const odg = $('#odgovori');
  app.querySelectorAll('.odg').forEach((b, i) => {
    b.classList.toggle('izabran', V.mojOdgovor === i);
    b.classList.toggle('tacan', otkriveno && P.tacan === i);
  });
  odg.classList.toggle('zakljucano', V.mojOdgovor !== null && !otkriveno);
  odg.classList.toggle('otkriveno', otkriveno);
  const ispod = $('#ispod');

  if (!otkriveno) {
    postaviHTML(ispod, `${V.mojOdgovor !== null ? '<div class="cekanje">Odgovor zaključan 🔒 čekamo ostale<span class="tackice"></span></div>'
      : P.zadatak && !TV ? '<div class="sitno centar">✏️ Reši zadatak na papiru, pa izaberi odgovor.</div>' : ''}
      ${koJeOdgovorio(V.odgovorili)}`);
    donjaTraka('');
    return;
  }

  // ── otkrivanje ──
  if (nov || staro?.faza !== 'otkrivanje') {
    clearInterval(tikTajmer);
    zaustaviTajmer();
    const ukupno = V.raspodela.reduce((a, b) => a + b, 0) || 1;
    app.querySelectorAll('.odg').forEach((b, i) => {
      $('.procenat', b).style.width = (100 * V.raspodela[i]) / ukupno + '%';
      const glasali = Object.entries(V.izbori).filter(([, iz]) => iz === i).map(([id]) => av(igrac(id)?.avatar));
      // u velikoj sobi samo broj glasova (avatari bi prekrili tekst odgovora)
      $('.glasovi', b).innerHTML = mnogo() ? (glasali.length ? `<b class="jos">${glasali.length}</b>` : '') : glasali.join('');
    });
    const naslov = P.vrsta === 'uljez' ? `<h3>🕵️ Uljez je: ${mat(P.odgovori[P.tacan])}</h3>` : `<h3>${ui('ok')} ${mat(P.odgovori[P.tacan])}</h3>`;
    ispod.innerHTML = otkrivanjePitanja(P, naslov);
    // mapa čiji su natpisi ili oznake bili skriveni (tačke sa "tajna", "skriveno") – sada se crta cela
    if (!nov && (P.mediji?.skriveno || P.mediji?.tacke?.some((t) => t.tajna)) && $('#medij')) {
      $('#medij').innerHTML = '';
      ciscenje.push(prikaziMedij($('#medij'), P.mediji, { auto: true, paket: P.paket, kod: P.kod }));
    }
    prikaziMedijOdgovora(P);
    if (P.resenje) pokreniResenje(P);
    if (!TV) setTimeout(() => $('.zanimljivost')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 900);
  }
  dugmeDalje(P.rb === P.ukupno ? 'Rang lista ➜' : 'Sledeće pitanje ➜');
}

// ───────────────────────── dokazni zadatak ─────────────────────────
// Nema ponuđenih odgovora: igrač dokazuje na papiru, pa pritisne „Pokaži dokaz“. Kad su svi spremni (ili istekne
// vreme), otkriva se dokaz korak po korak. Ne boduje se.
function ekranDokaz(nov, staro) {
  const P = V.pitanje;
  const otkriveno = V.faza === 'otkrivanje';
  if (nov) {
    app.innerHTML = `${zaglavljePitanja(P)}
      <div id="medij"></div>
      <div id="ispod"></div>`;
    if (P.mediji) ciscenje.push(prikaziMedij($('#medij'), P.mediji, { auto: true, paket: P.paket, kod: P.kod }));
    else $('#medij').remove();
    if (!otkriveno) tajmer(P.pocetak, P.trajanje);
  }
  const ispod = $('#ispod');
  if (!otkriveno) {
    const spreman = V.mojOdgovor !== null;
    postaviHTML(ispod, `${TV ? '' : spreman ? `<div class="cekanje">${V.igraci.length > 1 ? 'Čekamo ostale<span class="tackice"></span>' : 'Otvaram dokaz…'}</div>`
      : `<div class="sitno centar">✏️ Dokaži tvrđenje na papiru, pa pogledaj dokaz. Ovaj zadatak se ne boduje.</div>
        <button class="dugme zuto siroko" id="pokazi-dokaz" style="margin-top:14px">✍️ Pokaži dokaz</button>`}
      ${koJeOdgovorio(V.odgovorili, 'spremno')}`);
    const b = $('#pokazi-dokaz');
    if (b) b.onclick = () => {
      if (V.faza !== 'pitanje' || V.mojOdgovor !== null) return;
      Zvuk.efekat('klik');
      posaljiOdgovor(0);
      ekranDokaz(false);
    };
    donjaTraka('');
    return;
  }
  if (nov || staro?.faza !== 'otkrivanje') {
    clearInterval(tikTajmer);
    zaustaviTajmer();
    ispod.innerHTML = otkrivanjePitanja(P, '');
    // kartica „zanimljivost“ je prazna kad nema napomene – ne prikazuje se
    const z = $('.zanimljivost');
    if (z && !z.textContent.trim() && !z.querySelector('#medij-odgovora')) z.remove();
    prikaziMedijOdgovora(P);
    if (P.resenje) pokreniResenje(P);
    if (!TV) setTimeout(() => $('.resenje')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 600);
  }
  dugmeDalje(P.rb === P.ukupno ? 'Rang lista ➜' : 'Sledeći zadatak ➜');
}

// ───────────────────────── spoj pojmove ─────────────────────────
// Dodirni pojam levo, pa njegov par desno – spojeni parovi dobiju istu boju. Ponovni dodir raskida par.
const BOJE_PAROVA = ['#e17055', '#0984e3', '#00b894', '#e1a700', '#a29bfe'];
let spajanje = { levo: 0, parovi: [] }; // parovi[i] = indeks pojma desno spojenog sa i-tim levo (ili null)

function ekranSpoji(nov, staro) {
  const P = V.pitanje;
  const otkriveno = V.faza === 'otkrivanje';
  const n = P.levo.length;
  if (nov) {
    spajanje = { levo: 0, parovi: Array(n).fill(null) };
    app.innerHTML = `${zaglavljePitanja(P)}
      <div id="medij"></div>
      <div class="spoji" id="spoji">
        <div class="kolona">${P.levo.map((t, i) => `<button class="spoj levo" data-i="${i}" style="animation-delay:${0.05 * i}s">${mat(t)}</button>`).join('')}</div>
        <div class="kolona">${P.desno.map((t, j) => `<button class="spoj desno" data-j="${j}" style="animation-delay:${0.05 * j + 0.1}s">${mat(t)}</button>`).join('')}</div>
      </div>
      <div id="ispod"></div>`;
    if (P.mediji) ciscenje.push(prikaziMedij($('#medij'), P.mediji, { auto: true, paket: P.paket, kod: P.kod }));
    else $('#medij').remove();
    const moze = () => !TV && V.faza === 'pitanje' && V.mojOdgovor === null;
    app.querySelectorAll('.spoj.levo').forEach((b) => (b.onclick = () => {
      if (!moze()) return;
      const i = +b.dataset.i;
      spajanje.parovi[i] = null;
      spajanje.levo = i;
      Zvuk.efekat('klik');
      ekranSpoji(false);
    }));
    app.querySelectorAll('.spoj.desno').forEach((b) => (b.onclick = () => {
      if (!moze()) return;
      const j = +b.dataset.j;
      const vec = spajanje.parovi.indexOf(j);
      if (vec >= 0) spajanje.parovi[vec] = null;
      if (spajanje.levo === null || vec === spajanje.levo) { spajanje.levo = vec >= 0 ? vec : spajanje.parovi.indexOf(null); }
      else {
        spajanje.parovi[spajanje.levo] = j;
        const sledeci = spajanje.parovi.findIndex((x, k) => x === null && k > spajanje.levo);
        spajanje.levo = sledeci >= 0 ? sledeci : spajanje.parovi.indexOf(null);
      }
      if (spajanje.levo < 0) spajanje.levo = null;
      Zvuk.efekat('klik');
      ekranSpoji(false);
    }));
    if (!otkriveno) tajmer(P.pocetak, P.trajanje);
  }
  // boje parova: moji izbori (pre slanja – lokalni, posle – sa servera)
  const parovi = Array.isArray(V.mojOdgovor) ? V.mojOdgovor : spajanje.parovi;
  app.querySelectorAll('.spoj.levo').forEach((b, i) => {
    const boja = parovi[i] !== null && parovi[i] !== undefined ? BOJE_PAROVA[i] : '';
    b.style.background = boja;
    b.classList.toggle('spojen', !!boja);
    b.classList.toggle('aktivan', !otkriveno && V.mojOdgovor === null && spajanje.levo === i);
    b.classList.toggle('tacan', otkriveno && Array.isArray(V.mojOdgovor) && V.mojOdgovor[i] === P.tacan[i]);
    b.classList.toggle('pogresan', otkriveno && Array.isArray(V.mojOdgovor) && V.mojOdgovor[i] !== P.tacan[i]);
  });
  app.querySelectorAll('.spoj.desno').forEach((b, j) => {
    const i = parovi.indexOf(j);
    b.style.background = i >= 0 ? BOJE_PAROVA[i] : '';
    b.classList.toggle('spojen', i >= 0);
  });
  $('#spoji').classList.toggle('zakljucano', V.mojOdgovor !== null && !otkriveno);
  const ispod = $('#ispod');

  if (!otkriveno) {
    const spremno = spajanje.parovi.every((x) => x !== null);
    postaviHTML(ispod, `${V.mojOdgovor !== null ? '<div class="cekanje">Parovi poslati 🔒 čekamo ostale<span class="tackice"></span></div>'
      : TV ? '' : `<div class="sitno centar">${spremno ? 'Sve je spojeno – proveri pa pošalji.' : 'Dodirni pojam levo, pa njegov par desno.'}</div>`}
      ${koJeOdgovorio(V.odgovorili)}`);
    if (!TV && V.mojOdgovor === null && spremno) {
      const d = donjaTraka('<button class="dugme zeleno" id="posalji-parove">Pošalji parove ✓</button>');
      $('#posalji-parove', d).onclick = () => {
        if (V.mojOdgovor !== null) return;
        Zvuk.efekat('klik');
        posaljiOdgovor([...spajanje.parovi]);
        ekranSpoji(false);
      };
    } else donjaTraka('');
    return;
  }

  if (nov || staro?.faza !== 'otkrivanje') {
    clearInterval(tikTajmer);
    zaustaviTajmer();
    const odgovorilo = Object.keys(V.izbori).length || 1;
    const resenje = P.levo.map((l, i) => {
      const moj = Array.isArray(V.mojOdgovor) ? V.mojOdgovor[i] : null;
      const znak = moj === null || TV ? '' : moj === P.tacan[i] ? '✅' : '❌';
      return `<div class="par-resenje" style="animation-delay:${0.12 * i}s"><span class="boja" style="background:${BOJE_PAROVA[i]}"></span>
        <span class="tekst"><b>${mat(l)}</b> <span class="strelica">→</span> ${mat(P.desno[P.tacan[i]])}</span>
        <span class="sitno">${Math.round((100 * V.raspodela[i]) / odgovorilo)}%</span>${znak ? `<span>${znak}</span>` : ''}</div>`;
    }).join('');
    ispod.innerHTML = otkrivanjePitanja(P, `<h3>🔗 Tačni parovi</h3>${resenje}`);
    prikaziMedijOdgovora(P);
    if (!TV) setTimeout(() => $('.zanimljivost')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 900);
  }
  dugmeDalje(P.rb === P.ukupno ? 'Rang lista ➜' : 'Sledeće pitanje ➜');
}

// ───────────────────────── rang lista ─────────────────────────
function ekranTabela(nov) {
  if (!nov) return dugmeDalje(V.tabela.poslednja ? 'Proglašenje pobednika 🏆' : 'Sledeći krug ➜');
  const T = V.tabela;
  const gusto = T.sada.length > MALO;
  const visina = gusto ? 42 : 66;
  const max = Math.max(1, ...T.sada.map((x) => x.poeni));
  const prePoz = Object.fromEntries(T.pre.map((x, i) => [x.id, i]));
  const prePoeni = Object.fromEntries(T.pre.map((x) => [x.id, x.poeni]));
  app.innerHTML = `<h1 class="centar naslov-ranga" style="animation:uskok .6s">${ui('pehar')} Rang lista</h1><div class="sitno centar">posle ${V.krug + 1}. kruga</div>
    <div class="tabela ${gusto ? 'gusto' : ''}" style="height:${T.sada.length * visina}px">${T.sada.map((r) => {
      const x = igrac(r.id); if (!x) return '';
      const i0 = prePoz[r.id] ?? T.sada.length;
      return `<div class="red-t${r.id === V.ja ? ' ja' : ''}" data-id="${esc(r.id)}" style="top:${i0 * visina}px"><span class="traka-p" style="width:${(100 * (prePoeni[r.id] || 0)) / max}%;background:${x.boja}"></span>
        <span class="mesto">${i0 + 1}.</span><span class="av">${av(x.avatar)}</span><span class="nm">${esc(x.ime)}</span><span class="strelica"></span><span class="pp">${prePoeni[r.id] || 0}</span></div>`;
    }).join('')}</div>`;
  Zvuk.efekat('bubanj');
  setTimeout(() => {
    T.sada.forEach((r, i) => {
      const el = [...app.querySelectorAll('.red-t')].find((x) => x.dataset.id === r.id);
      if (!el) return;
      el.style.top = i * visina + 'px';
      $('.traka-p', el).style.width = (100 * r.poeni) / max + '%';
      $('.mesto', el).textContent = i + 1 + '.';
      const pre = prePoz[r.id];
      const s = $('.strelica', el);
      if (pre !== undefined && pre > i) { s.textContent = '▲' + (pre - i); s.style.color = '#55efc4'; }
      else if (pre !== undefined && pre < i) { s.textContent = '▼' + (i - pre); s.style.color = '#ff7675'; }
      if (i === 0) el.classList.add('prvi');
      brojanje($('.pp', el), prePoeni[r.id] || 0, r.poeni, 1600);
    });
    setTimeout(() => { Zvuk.efekat('fanfare'); konfete(70); }, 1300);
  }, 700);
  dugmeDalje(T.poslednja ? 'Proglašenje pobednika 🏆' : 'Sledeći krug ➜');
}

function brojanje(el, od, do_, ms) {
  const t0 = performance.now();
  const k = (t) => {
    const p = Math.min(1, (t - t0) / ms);
    el.textContent = Math.round(od + (do_ - od) * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(k);
  };
  requestAnimationFrame(k);
}

// ───────────────────────── najduža reč ─────────────────────────
let slozeno = [];
function ekranReci(nov, staro) {
  const R = V.reci;
  const otkriveno = V.faza === 'reci-otkrivanje';
  if (nov) {
    slozeno = [];
    app.innerHTML = `
      <div class="traka"><span class="znacka">🔤 Reč ${R.rb}/${R.ukupno}</span><span class="razmak"></span><span class="sekunde"></span></div>
      <div class="tajmer"><i></i></div>
      <div class="slova" id="slova">${R.slova.map((c, i) => `<button class="slovo" data-i="${i}" style="animation-delay:${i * 0.05}s">${slovo(c)}</button>`).join('')}</div>
      ${R.imaPojam && !otkriveno ? '<div class="pojam-savet">💡 U ovim slovima krije se jedan pojam iz kviza – pronađi ga za +200!</div>' : ''}
      <div id="sredina"></div>`;
    if (!otkriveno) tajmer(R.pocetak, R.trajanje);
    if (!TV && !otkriveno) {
      $('#sredina').innerHTML = `
        <div class="slaganje" id="slaganje"></div>
        <div class="red" style="margin-top:10px">
          <button class="dugme sivo" id="brisi" style="flex:1">⌫</button>
          <button class="dugme sivo" id="ponisti" style="flex:1">✕</button>
          <button class="dugme zeleno" id="posalji" style="flex:2">Proveri ✓</button></div>
        <div class="kartica" style="padding:10px 14px"><div class="red"><span class="sitno">Tvoja najbolja:</span><span class="najbolja-rec" id="najbolja"></span></div>
        <div class="pokusaji" id="pokusaji"></div></div>`;
      app.querySelectorAll('.slovo').forEach((b) => (b.onclick = () => {
        const i = +b.dataset.i;
        if (slozeno.includes(i)) slozeno = slozeno.filter((x) => x !== i);
        else slozeno.push(i);
        Zvuk.efekat('klik');
        osveziSlaganje();
      }));
      $('#brisi').onclick = () => { slozeno.pop(); osveziSlaganje(); };
      $('#ponisti').onclick = () => { slozeno = []; osveziSlaganje(); };
      $('#posalji').onclick = async () => {
        if (slozeno.length < 2) return poruka('Izaberi bar 2 slova');
        const r = await akcija('rec', { indeksi: slozeno });
        if (r.ok) { Zvuk.efekat('tacno'); slozeno = []; osveziSlaganje(); }
        else { Zvuk.efekat('netacno'); poruka(r.poruka === 'Nema u rečniku' ? 'Nema u rečniku – probaj osnovni oblik reči'
          : r.poruka?.startsWith('Oblik reči') ? r.poruka + ' – složi osnovni oblik' : r.poruka || 'Ne može'); }
      };
      osveziSlaganje();
    }
  }
  if (!otkriveno) {
    if (!TV) {
      $('#najbolja').textContent = R.mojaNajbolja ? `${rec(R.mojaNajbolja)} (${[...R.mojaNajbolja].length})` : '—';
      postaviHTML($('#pokusaji'), R.moji.map((p) => `<div class="pokusaj ${p.ok ? 'ok' : 'ne'}"><span>${esc(rec(p.rec))}</span><small>${esc(p.poruka)}</small></div>`).join(''));
      const gotov = R.gotovi.includes(V.ja);
      const d = donjaTraka(gotov ? '<div class="cekanje">Čekamo ostale<span class="tackice"></span></div>' : '<button class="dugme zuto" id="gotov">Gotov sam ✋</button>');
      if (!gotov) $('#gotov', d).onclick = () => { akcija('gotov'); };
    } else {
      postaviHTML($('#sredina'), `${koJeOdgovorio(R.predali, 'završilo')}
        <div class="cekanje">Slažemo reči<span class="tackice"></span></div>`);
    }
    return;
  }
  if (nov || staro?.faza !== 'reci-otkrivanje') {
    clearInterval(tikTajmer);
    zaustaviTajmer();
    app.querySelectorAll('.slovo').forEach((b) => (b.onclick = null));
    const N = R.najbolje;
    const redosled = [...V.igraci].sort((a, b) => [...(V.dobitak[b.id]?.rec || '')].length - [...(V.dobitak[a.id]?.rec || '')].length);
    const moj = V.dobitak[V.ja];
    if (moj && !TV) {
      if (moj.rec) Zvuk.efekat('tacno'); else Zvuk.efekat('netacno');
      if (moj.oznaka === 'Savršeno!') konfete(80);
    }
    $('#sredina').innerHTML = `
      ${moj && !TV ? `<div class="rezultat ${moj.rec ? 'dobro' : 'lose'}">${moj.rec ? `+${moj.poeni + moj.bonus}${moj.oznaka ? ' · ' + moj.oznaka : ''}` : 'Bez reči 😕'}</div>` : ''}
      <div class="kartica"><div class="lista-poena">${skratiListu(redosled, (x, i) => {
        const d = V.dobitak[x.id] || {};
        return `<div class="st ${x.id === V.ja ? 'ja' : ''}" style="animation-delay:${0.15 * Math.min(i, 8)}s">${mesto(i)}<span style="font-size:1.4em">${av(x.avatar)}</span><div><b>${esc(x.ime)}</b><div class="najbolja-rec" style="font-size:1.15em">${d.rec ? esc(rec(d.rec)) + ` <span class="sitno">(${[...d.rec].length})</span>` : '<span class="sitno">—</span>'}</div></div>
          <span class="p">${d.rec ? `<span class="plus">+${d.poeni + d.bonus}</span>` : ''}${d.oznaka ? `<div class="sitno">${d.oznaka}</div>` : ''}</span></div>`;
      })}</div></div>
      ${R.kljuc ? `<div class="kartica pojam"><h3>🔁 Pojam iz kviza: <span class="najbolja-rec">${esc(rec(R.kljuc.rec))}</span>${R.kljuc.oblici?.length ? ` <span class="sitno">(važi i ${R.kljuc.oblici.map((o) => esc(rec(o))).join(', ')})</span>` : ''}</h3>
        <div class="sitno">Iz pitanja: „${esc(R.kljuc.pitanje)}“ – tačan odgovor: <b>${esc(R.kljuc.odgovor)}</b></div>
        ${R.nasli.length ? `<div class="sitno" style="margin-top:6px">Pronašli: ${R.nasli.length > 8 ? R.nasli.length + ' igrača' : R.nasli.map((id) => esc(igrac(id)?.ime || '')).join(', ')} (+200)</div>` : ''}</div>` : ''}
      <div class="kartica zanimljivost"><h3>🤖 Najduže moguće (${N.duzina} slova)</h3>
        <div class="najbolja-rec">${N.reci.map((r) => esc(rec(r))).join(' · ') || '—'}</div>
        <div class="sitno" style="margin-top:8px">Reči proverava srpski rečnik sa oko 190.000 reči u osnovnom obliku (sa imenima i pojmovima iz kvizova).</div></div>`;
  }
  dugmeDalje(R.rb === R.ukupno ? 'Rang lista ➜' : 'Sledeća slova ➜');
}

function osveziSlaganje() {
  const el = $('#slaganje');
  if (!el) return;
  el.innerHTML = slozeno.length ? slozeno.map((i) => `<span>${slovo(V.reci.slova[i])}</span>`).join('') : '<span class="prazno">dodiruj slova da složiš reč</span>';
  app.querySelectorAll('.slovo').forEach((b) => b.classList.toggle('iskorisceno', slozeno.includes(+b.dataset.i)));
}

// ───────────────────────── bonus „Na slovo…“ ─────────────────────────
const IKONA_BONUSA = { reci: '🔤', geografija: '🌍', nauka: '🧑‍🔬', istorija: '👑', sport: '🏅', raptori: '🦖', trojka: '🏀', hemija: '⚗️', karta: '🗺️', xo: '#️⃣', vremeplov: '⏳', telo: '🫀', greske: '🔍', otprilike: '🎯', poredaj: '↕️', detalj: '🔎', ulice: '🪧', 'vremeplov|ulice': '🎲', 'raptori|trojka': '🎲', 'raptori|trojka|xo': '🎲', 'trojka|xo': '🎲' };
const NAZIV_BONUSA = { reci: 'Najduža reč', geografija: 'Zanimljiva geografija', nauka: 'Naučnici – matematičari i fizičari', istorija: 'Istorijske ličnosti', sport: 'Sportisti', raptori: 'Beži od raptora!', trojka: 'Trojka!', hemija: 'Elementi – cena i opasnost', karta: 'Pronađi grad na karti', xo: 'Napucani iks oks', vremeplov: 'Vremeplov', telo: 'Gde je u telu?', greske: 'Lovac na greške', otprilike: 'Otprilike', poredaj: 'Poređaj!', detalj: 'Detalj', ulice: 'Spoj ulicu sa ličnošću', 'vremeplov|ulice': 'Vremeplov ili Spoj ulicu sa ličnošću', 'raptori|trojka': 'Beži od raptora! ili Trojka!', 'raptori|trojka|xo': 'Beži od raptora!, Trojka! ili Napucani iks oks', 'trojka|xo': 'Trojka! ili Napucani iks oks' };
// nazivi iz Wikidate stižu ćirilicom; u latinici se preslovljavaju (i velika slova: Љубљана → Ljubljana)
const naziv = (t) => (PISMO === 'cirilica' ? String(t ?? '') : [...String(t ?? '')].map((c) => {
  const l = LAT[c.toLowerCase()];
  return l === undefined ? c : c === c.toLowerCase() ? l : l[0].toUpperCase() + l.slice(1);
}).join(''));
const velikoSlovo = (c) => naziv(c.toUpperCase());
const vikiLink = (clanak) => `https://sr.wikipedia.org/${PISMO === 'latinica' ? 'sr-el' : 'wiki'}/${encodeURIComponent(clanak)}`;

function ekranSlovo(nov, staro) {
  const S = V.slovo;
  const otkriveno = V.faza === 'slovo-otkrivanje';
  const kat = S.kategorije || [];
  if (nov) {
    app.innerHTML = `
      <div class="traka"><span class="znacka">${IKONA_BONUSA[S.vrsta] || '🔠'} ${esc(S.naziv)}${S.ukupno > 1 ? ` · ${S.rb}/${S.ukupno}` : ''}</span><span class="razmak"></span><span class="sekunde"></span></div>
      <div class="tajmer"><i></i></div>
      <div class="na-slovo"><div class="veliko-slovo">${esc(velikoSlovo(S.slovo))}</div>
        <div class="kategorije-slova">${kat.map((k) => `<span class="kat-slova" data-k="${k.id}">${k.ikona} ${esc(k.naziv)}<b></b></span>`).join('')}</div></div>
      <div id="sredina"></div>`;
    if (!otkriveno) tajmer(S.pocetak, S.trajanje);
    if (!TV && !otkriveno) {
      $('#sredina').innerHTML = `
        <form class="unos-pojma" id="unos-forma" autocomplete="off">
          <input id="unos" type="text" maxlength="60" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" enterkeyhint="send"
            placeholder="${esc(tr(`Pojam na slovo ${velikoSlovo(S.slovo)}…`))}">
          <button class="dugme zeleno" type="submit">✓</button></form>
        <div class="pokusaji" id="pokusaji"></div>
        <div class="kartica moji-pojmovi" id="moji"></div>`;
      const ulaz = $('#unos');
      $('#unos-forma').onsubmit = async (e) => {
        e.preventDefault();
        const t = ulaz.value.trim();
        if (!t) return;
        ulaz.value = '';
        ulaz.focus();
        const r = await akcija('pojam', { tekst: t });
        Zvuk.efekat(r.ok ? 'tacno' : 'netacno');
      };
      setTimeout(() => ulaz.focus(), 300);
    }
  }
  if (!otkriveno) {
    const moji = S.moji || [];
    app.querySelectorAll('.kat-slova').forEach((el) => {
      const n = TV ? 0 : moji.filter((m) => m.kat === el.dataset.k).length;
      $('b', el).textContent = n ? ' ' + n : '';
    });
    if (!TV) {
      postaviHTML($('#pokusaji'), (S.pokusaji || []).slice(0, 3).map((p) => `<div class="pokusaj ${p.ok ? 'ok' : 'ne'}"><span>${esc(p.unos)}</span><small>${esc(p.poruka)}</small></div>`).join(''));
      postaviHTML($('#moji'), moji.length
        ? `<div class="sitno">Tvoji pojmovi (${moji.length}):</div><div class="cipovi">${[...moji].reverse().map((m) => `<span class="cip">${kat.length > 1 ? (kat.find((k) => k.id === m.kat)?.ikona || '') + ' ' : ''}${esc(naziv(m.ime))}${m.kao ? ` <small>(${esc(naziv(m.kao))})</small>` : ''}</span>`).join('')}</div>`
        : '<div class="sitno centar">Još nemaš nijedan pojam – kucaj i pritisni ✓</div>');
      const gotov = S.gotovi.includes(V.ja);
      const d = donjaTraka(gotov ? '<div class="cekanje">Čekamo ostale<span class="tackice"></span></div>' : '<button class="dugme zuto" id="gotov">Gotov sam ✋</button>');
      if (!gotov) $('#gotov', d).onclick = () => { akcija('gotov'); };
    } else {
      const ukupno = Object.values(S.brojevi || {}).reduce((a, b) => a + b, 0);
      postaviHTML($('#sredina'), `${mnogo() ? koJeOdgovorio(S.gotovi, 'završilo')
        : `<div class="igraci">${V.igraci.map((x) => avatarHTML(x, `<span class="kvacica">${S.brojevi?.[x.id] || 0}</span>`)).join('')}</div>`}
        <div class="cekanje">${ukupno ? `Već ${ukupno} ${ukupno % 10 === 1 && ukupno % 100 !== 11 ? 'pojam' : 'pojmova'}` : 'Smišljamo pojmove'}<span class="tackice"></span></div>`);
    }
    return;
  }
  if (nov || staro?.faza !== 'slovo-otkrivanje') {
    clearInterval(tikTajmer);
    zaustaviTajmer();
    const R = S.rezultat || [];
    const moj = V.dobitak[V.ja];
    if (moj && !TV) {
      Zvuk.efekat(moj.broj ? 'tacno' : 'netacno');
      if (moj.oznaka?.startsWith('Najviše')) konfete(80);
    }
    // pojmovi svakog igrača (iz rezultata po kategorijama)
    const njegovi = (id) => R.flatMap((k) => k.navedeni.filter((n) => n.ko.includes(id)).map((n) => ({ ...n, jedini: n.ko.length === 1 && V.igraci.length > 1 })));
    const redosled = [...V.igraci].sort((a, b) => (V.dobitak[b.id]?.broj || 0) - (V.dobitak[a.id]?.broj || 0));
    const naSlovo = esc(velikoSlovo(S.slovo));
    $('#sredina').innerHTML = `
      ${moj && !TV ? `<div class="rezultat ${moj.broj ? 'dobro' : 'lose'}">${moj.broj ? `+${moj.poeni + moj.bonus}${moj.oznaka ? ' · ' + esc(moj.oznaka) : ''}` : 'Bez pojmova 😕'}</div>` : ''}
      <div class="kartica"><div class="lista-poena">${skratiListu(redosled, (x, i) => {
        const d = V.dobitak[x.id] || {};
        const l = njegovi(x.id);
        return `<div class="st ${x.id === V.ja ? 'ja' : ''}" style="animation-delay:${0.15 * Math.min(i, 8)}s">${mesto(i)}<span style="font-size:1.4em">${av(x.avatar)}</span><div style="min-width:0"><b>${esc(x.ime)}</b>
          <div class="cipovi mali">${l.map((n) => `<span class="cip ${n.jedini ? 'jedini' : ''}">${kat.length > 1 ? (kat.find((k) => k.id === n.kat)?.ikona || '') + ' ' : ''}${esc(naziv(n.ime))}</span>`).join('') || '<span class="sitno">—</span>'}</div></div>
          <span class="p">${d.broj ? `<span class="plus">+${d.poeni + d.bonus}</span>` : ''}${d.oznaka ? `<div class="sitno">${esc(d.oznaka)}</div>` : ''}</span></div>`;
      })}</div>${V.igraci.length > 1 ? '<div class="sitno" style="margin-top:6px"><span class="cip jedini">zlatno</span> = niko drugi se nije setio (+50)</div>' : ''}</div>
      ${R.map((r) => {
        const k = kat.find((x) => x.id === r.id) || {};
        const naslov = `<h3>${k.ikona || ''} ${esc(k.naziv || '')} na ${naSlovo}</h3>`;
        if (k.licnosti) {
          return `<div class="kartica">${naslov}
            ${r.navedeni.length ? `<div class="licnosti">${r.navedeni.map((p) => licnostHTML(p)).join('')}</div>` : '<div class="sitno">Niko nije naveo nijednu ličnost.</div>'}
            ${r.predlozi.length ? `<div class="sitno mogli">Mogli ste i:</div><div class="licnosti">${r.predlozi.map((p) => licnostHTML(p)).join('')}</div>` : ''}</div>`;
        }
        return `<div class="kartica">${naslov}
          ${r.navedeni.length ? `<div class="cipovi">${r.navedeni.map((p) => `<span class="cip ${p.ko.length === 1 && V.igraci.length > 1 ? 'jedini' : ''}" title="${esc(naziv([p.opis, ...p.info].filter(Boolean).join(' · ')))}">${esc(naziv(p.ime))}${p.ko.length > 1 ? ` <small>×${p.ko.length}</small>` : ''}</span>`).join('')}</div>` : '<div class="sitno">Niko se nije setio nijednog.</div>'}
          ${r.predlozi.length ? `<div class="sitno mogli">Mogli ste i:</div><div class="predlozi">${r.predlozi.map((p) => `<div><b>${esc(naziv(p.ime))}</b> <span class="sitno">${esc(naziv(p.info.join(' · ') || p.opis))}</span></div>`).join('')}</div>` : ''}</div>`;
      }).join('')}`;
  }
  dugmeDalje(S.rb === S.ukupno ? 'Rang lista ➜' : 'Sledeće slovo ➜');
}

// kartica ličnosti na kraju runde: slika, godine, opis, podaci i ko ju je naveo
function licnostHTML(p) {
  const ko = (p.ko || []).map((id) => igrac(id)).filter(Boolean);
  return `<div class="licnost">
    <div class="licnost-slika">${p.slika ? `<img src="${esc(p.slika)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</div>
    <div class="licnost-tekst"><b>${esc(naziv(p.ime))}</b>${p.godine ? ` <span class="sitno">(${esc(naziv(p.godine))})</span>` : ''}
      ${p.opis ? `<div class="opis">${esc(naziv(p.opis))}</div>` : ''}
      ${p.info?.length ? `<div class="sitno">${esc(naziv(p.info.join(' · ')))}</div>` : ''}
      <div class="licnost-dno">${ko.length ? `<span class="ko">${ko.slice(0, 8).map((x) => av(x.avatar)).join('')}${ko.length > 8 ? ` +${ko.length - 8}` : ''}</span>` : ''}
        ${p.clanak ? `<a href="${vikiLink(p.clanak)}" target="_blank" rel="noopener">Vikipedija ↗</a>` : ''}</div></div></div>`;
}

// ───────────────────────── bonus „Beži od raptora!“ (public/raptori.js) ─────────────────────────
function uvodRaptora(u) {
  app.innerHTML = `<div class="uvod">
    <div class="veliki">🦖</div>
    <div class="sitno">Krug ${u.broj} · bonus${u.brojReci > 1 ? ` · ${u.brojReci} runde` : ''}</div>
    <h1>Beži od raptora!</h1>
    <p>Stojiš u geometrijskom telu, a u temenima vrebaju raptori – brži od tebe (ti trčiš najviše ${Raptori.V_COVEKA_KMH} km/h).
      Raptori uvek jure <b>pravo ka tebi</b>. Povuci strelicu od sebe: <b>pravac</b> je smer bega, a <b>dužina</b> brzina.
      Pobeći se ne može – ali ko najduže izdrži, pobeđuje! 100 poena po sekundi, +300 za najduže, +200 za savršen beg.</p>
  </div>`;
  Zvuk.efekat('bubanj');
  dugmeDalje('Kreni! ➜');
}

let rapScena = null; // crtež tekuće runde (Raptori.scena)
let mojBeg = null;   // Promise moje animacije – otkrivanje čeka da se završi
let begRadi = false; // moja animacija je u toku
function ekranRaptori(nov, staro) {
  const X = V.raptori;
  const otkriveno = V.faza === 'raptori-otkrivanje';
  const ja_ = igrac(V.ja);
  const igram = !TV && !!ja_;
  if (nov) {
    const o = Raptori.opis(X.sc);
    app.innerHTML = `
      <div class="traka"><span class="znacka">🦖 Beži od raptora!${X.ukupno > 1 ? ` · ${X.rb}/${X.ukupno}` : ''}</span><span class="razmak"></span><span class="sekunde"></span></div>
      <div class="tajmer"><i></i></div>
      <div class="raptori-opis"><b>${esc(o.oblik)}</b><span>🦖 ${esc(o.raptori)}</span><span>🏃 ${esc(o.covek)}</span></div>
      <div class="raptori-polje" id="rap-polje"></div>
      <div id="rap-uputstvo"></div>
      <div id="sredina"></div>`;
    mojBeg = null; begRadi = false;
    rapScena = Raptori.scena($('#rap-polje'), X.sc, { boja: ja_?.boja || '#74b9ff', avatar: ja_?.avatar, premalo: () => poruka('Povuci strelicu dalje od čoveka ↗') });
    const sc = rapScena;
    ciscenje.push(() => { sc.unisti(); if (rapScena === sc) rapScena = null; });
    if (!otkriveno) tajmer(X.pocetak, X.trajanje);
    if (!otkriveno && igram) {
      const beg = (ugao, jacina, saljem) => {
        Zvuk.efekat('klik');
        $('#rap-uputstvo').innerHTML = '';
        if (saljem) akcija('beg', { ugao, jacina });
        const kljuc = kljucEkrana;
        begRadi = true;
        mojBeg = sc.pusti([{ ugao, jacina, boja: ja_.boja, avatar: ja_.avatar, glavna: true }]).then(() => {
          begRadi = false;
          if (kljuc === kljucEkrana && V.faza === 'raptori') ekranRaptori(false);
        });
        if (kljuc === kljucEkrana) ekranRaptori(false);
      };
      if (X.moj) beg(X.moj.ugao, X.moj.jacina, false); // ponovo otvoren telefon – pokaži moj beg još jednom
      else {
        $('#rap-uputstvo').innerHTML = '<div class="sitno centar rap-uputstvo">👆 Povuci od čoveka u pravcu bega – što duža strelica, to brže trčiš. Pusti i beži!</div>';
        sc.vuci((u, j) => beg(u, j, true));
      }
    }
    if (!otkriveno && !igram) $('#rap-uputstvo').innerHTML = '<div class="sitno centar rap-uputstvo">Svako na svom telefonu bira pravac i brzinu bega…</div>';
  }
  if (!otkriveno) {
    const moj = X.moj;
    const izabrao = igram && (moj || begRadi);
    const html = `${izabrao ? `<div class="rezultat ${begRadi ? '' : 'dobro'} raptori-rezultat">${begRadi || !moj ? '🏃 Bežiš…' : `🦖 Izdržao si ${Raptori.broj(moj.t)} s`}</div>` : ''}
      ${koJeOdgovorio(X.predali, 'pobeglo')}
      ${izabrao && !begRadi ? '<div class="cekanje">Čekamo ostale<span class="tackice"></span></div>' : ''}`;
    postaviHTML($('#sredina'), html);
    // vođa ne može da prekine rundu – traje dok svi ne predaju ili ne istekne vreme
    donjaTraka('');
    return;
  }
  if (nov || staro?.faza !== 'raptori-otkrivanje') otkrivanjeRaptora();
}

async function otkrivanjeRaptora() {
  const kljuc = kljucEkrana;
  clearInterval(tikTajmer);
  zaustaviTajmer();
  $('#rap-uputstvo').innerHTML = '';
  delete $('#sredina').dataset.h;
  donjaTraka('');
  if (begRadi) { $('#sredina').innerHTML = '<div class="cekanje">Svi su uhvaćeni… rezultati stižu<span class="tackice"></span></div>'; await mojBeg; }
  if (kljuc !== kljucEkrana || !rapScena) return;
  const X = V.raptori, nb = X.sc.najbolje;
  const igrali = V.igraci.filter((x) => X.izbori[x.id]).sort((a, b) => X.izbori[b.id].t - X.izbori[a.id].t);
  const moj = V.dobitak[V.ja];
  if (moj && !TV) {
    Zvuk.efekat(moj.t ? 'tacno' : 'netacno');
    if (moj.oznaka?.includes('Najduže') || moj.oznaka?.includes('Savršen')) konfete(80);
  }
  const zlatni = { ...nb, boja: '#ffd166', avatar: '⭐', glavna: true };
  const sviBegovi = () => igrali.map((x, i) => ({ ...X.izbori[x.id], boja: x.boja, avatar: x.avatar, glavna: i === 0 }));
  $('#sredina').innerHTML = `
    ${moj && !TV ? `<div class="rezultat ${moj.t ? 'dobro' : 'lose'}">${moj.t ? `🦖 ${Raptori.broj(moj.t)} s · +${moj.poeni + moj.bonus}${moj.oznaka ? ' · ' + esc(moj.oznaka) : ''}` : 'Nisi izabrao pravac 😕'}</div>` : ''}
    <div class="rap-dugmad">${igrali.length > 1 || (igrali.length && TV) ? '<button class="dugme" id="rap-svi">↻ Svi begovi</button>' : ''}<button class="dugme zuto" id="rap-naj">⭐ Najbolji beg</button></div>
    ${igrali.length ? `<div class="kartica"><div class="lista-poena">${skratiListu(igrali, (x, i) => {
      const d = V.dobitak[x.id] || {};
      return `<div class="st ${x.id === V.ja ? 'ja' : ''}" style="animation-delay:${0.15 * Math.min(i, 8)}s">${mesto(i)}<span style="font-size:1.4em">${av(x.avatar)}</span><div style="min-width:0"><b>${esc(x.ime)}</b>
        <div class="sitno">${Raptori.strelica(X.izbori[x.id].ugao)} ${Math.round(X.izbori[x.id].jacina * Raptori.V_COVEKA_KMH)} km/h · <b>${Raptori.broj(X.izbori[x.id].t)} s</b></div></div>
        <span class="p"><span class="plus">+${d.poeni + d.bonus}</span>${d.oznaka ? `<div class="sitno">${esc(d.oznaka)}</div>` : ''}</span></div>`;
    })}</div></div>` : ''}
    <div class="kartica raptori-objasnjenje"><h3>⭐ Najbolji beg: ${Raptori.strelica(nb.ugao)} ${Math.round(nb.jacina * Raptori.V_COVEKA_KMH)} km/h · ${Raptori.broj(nb.t)} s</h3>
      ${Raptori.objasni(X.sc).map((r) => `<p>${esc(r)}</p>`).join('')}</div>`;
  const sc = rapScena;
  const pusti = (lista) => { sc.najbolje(null); return sc.pusti(lista).then(() => { if (sc === rapScena) sc.najbolje(nb); }); };
  $('#rap-naj').onclick = () => { Zvuk.efekat('klik'); pusti([zlatni]); };
  if ($('#rap-svi')) $('#rap-svi').onclick = () => { Zvuk.efekat('klik'); pusti(sviBegovi()); };
  dugmeDalje(X.rb === X.ukupno ? 'Rang lista ➜' : 'Sledeći raptori ➜');
  // svi begovi zajedno (pobednik vodi raptore), pa zlatna putanja najboljeg; sam igrač je svoj beg već video
  const vecVideo = igrali.length === 1 && igrali[0].id === V.ja && !TV;
  if (igrali.length && !vecVideo) await pusti(sviBegovi());
  else if (!igrali.length) await pusti([zlatni]);
  else sc.najbolje(nb);
}

// ───────────────────────── bonus „Trojka!“ (public/trojka.js) ─────────────────────────
function uvodTrojke(u) {
  app.innerHTML = `<div class="uvod">
    <div class="veliki">🏀</div>
    <div class="sitno">Krug ${u.broj} · bonus${u.brojReci > 1 ? ` · ${u.brojReci} runde` : ''}</div>
    <h1>Trojka!</h1>
    <p>Šutiraš za tri poena – ponekad i na Mesecu ili Marsu! Povuci strelicu od lopte: <b>pravac</b> je ugao izbačaja, a <b>dužina</b> sila
      kojom ruke guraju loptu (u njutnima). Doteraj je dugmićima i šutni. Ko zna fiziku, može da izračuna tačan šut: ${matTekst('$F·Δt = m·v_{0}$')} i parabola.
      Koš 500 poena, čist koš +200, a promašaj blizu obruča donosi do 200.</p>
  </div>`;
  Zvuk.efekat('bubanj');
  dugmeDalje('Kreni! ➜');
}

// ───────────────────────── bonus „Elementi – cena i opasnost“ (public/hemija.js) ─────────────────────────
function uvodHemija(u) {
  app.innerHTML = `<div class="uvod">
    <div class="veliki">⚗️</div>
    <div class="sitno">Krug ${u.broj} · bonus${u.brojReci > 1 ? ` · ${u.brojReci} runde` : ''}</div>
    <h1>Elementi – cena i opasnost</h1>
    <p>Dva zadatka iz periodnog sistema. <b>1)</b> Među 10 elemenata izaberi <b>3 najskuplja po gramu</b> (cene su okvirne).
       <b>2)</b> Među 8 elemenata izaberi <b>3 najradioaktivnija</b> – radioaktivniji znači <b>kraće poluvreme raspada</b>.
       Svaki zadatak vredi do 500 poena, srazmerno tome koliko si blizu najboljem izboru.</p>
  </div>`;
  Zvuk.efekat('bubanj');
  dugmeDalje('Kreni! ➜');
}

function uvodKarte(u) {
  const regije = Object.keys(Karta.REGIONI).map((id) => Karta.REGIONI[id]);
  app.innerHTML = `<div class="uvod">
    <div class="veliki">🗺️</div>
    <div class="sitno">Krug ${u.broj} · bonus${u.brojReci > 1 ? ` · ${u.brojReci} runde` : ''}</div>
    <h1>Pronađi grad na karti</h1>
    <p>Otvoriće se karta – ${regije.map((r) => `${r.ikona} ${esc(r.naziv)}`).join(', ')} – a ti <b>dodirni mesto</b> gde misliš da je zadati grad.
      Što si bliže, to više poena (do 500), pogodak „u sam centar“ +200, a najbliži među igračima +300. Tačna lokacija se otkriva na kraju.</p>
  </div>`;
  Zvuk.efekat('bubanj');
  dugmeDalje('Kreni! ➜');
}

let trScena = null; // crtež tekuće runde (Trojka.scena)
let mojSut = null;  // Promise mog leta – otkrivanje čeka da se završi
let sutLeti = false;
function ekranTrojka(nov, staro) {
  const X = V.trojka;
  const otkriveno = V.faza === 'trojka-otkrivanje';
  const ja_ = igrac(V.ja);
  const igram = !TV && !!ja_;
  if (nov) {
    const o = Trojka.opis(X.sc);
    app.innerHTML = `
      <div class="traka"><span class="znacka">🏀 Trojka!${X.ukupno > 1 ? ` · ${X.rb}/${X.ukupno}` : ''}</span><span class="razmak"></span><span class="sekunde"></span></div>
      <div class="tajmer"><i></i></div>
      <div class="raptori-opis trojka-opis"><b>${esc(o.mesto)}</b><span>${esc(o.planeta)}</span><span>${esc(o.lopta)}</span><span>${esc(o.visina)}</span></div>
      <div class="raptori-polje trojka-polje" id="tr-polje"></div>
      <div id="tr-kontrole"></div>
      <div id="sredina"></div>`;
    mojSut = null; sutLeti = false;
    trScena = Trojka.scena($('#tr-polje'), X.sc, { boja: ja_?.boja || '#74b9ff', avatar: ja_?.avatar, tr,
      dodir: (v) => Zvuk.efekat('klik'), kos: () => { Zvuk.efekat('tacno'); }, promasaj: () => {} });
    const sc = trScena;
    ciscenje.push(() => { sc.unisti(); if (trScena === sc) trScena = null; });
    if (!otkriveno) tajmer(X.pocetak, X.trajanje);
    if (!otkriveno && igram) {
      const sutni = (sila, ugao, saljem) => {
        $('#tr-kontrole').innerHTML = '';
        if (saljem) akcija('sut', { sila, ugao });
        const kljuc = kljucEkrana;
        sutLeti = true;
        mojSut = sc.pusti([{ sila, ugao, boja: ja_.boja, avatar: ja_.avatar, glavna: true }]).then(() => {
          sutLeti = false;
          if (kljuc === kljucEkrana && V.faza === 'trojka') ekranTrojka(false);
        });
        if (kljuc === kljucEkrana) ekranTrojka(false);
      };
      if (X.moj) sutni(X.moj.sila, X.moj.ugao, false); // ponovo otvoren telefon – pokaži moj šut još jednom
      else kontroleTrojke(sc, sutni);
    }
    if (!otkriveno && !igram) $('#tr-kontrole').innerHTML = '<div class="sitno centar rap-uputstvo">Svako na svom telefonu nišani i šutira…</div>';
  }
  if (!otkriveno) {
    const moj = X.moj;
    const izabrao = igram && (moj || sutLeti);
    const html = `${izabrao ? `<div class="rezultat raptori-rezultat">${sutLeti || !moj ? '🏀 Lopta leti…' : '✅ Šutirao si!'}</div>` : ''}
      ${koJeOdgovorio(X.predali, 'šutiralo')}
      ${izabrao && !sutLeti ? '<div class="cekanje">Čekamo ostale<span class="tackice"></span></div>' : ''}`;
    postaviHTML($('#sredina'), html);
    donjaTraka('');
    return;
  }
  if (nov || staro?.faza !== 'trojka-otkrivanje') otkrivanjeTrojke();
}

// sila i ugao: povlačenje na platnu (grubo) + dugmići (fino), pa „Šutni!“
function kontroleTrojke(sc, sutni) {
  const k = $('#tr-kontrole');
  let izbor = null;
  const dugme = (vr, d, t) => `<button class="tr-korak" data-v="${vr}" data-d="${d}">${t}</button>`;
  k.innerHTML = `<div class="kartica trojka-kontrole">
      <div class="sitno centar rap-uputstvo">👆 Povuci od lopte: pravac = ugao, dužina = sila. Pa doteraj i šutni!</div>
      <div class="tr-red"><span class="tr-oznaka">Sila <i>F</i></span>${dugme('sila', -1, '−1')}${dugme('sila', -0.1, '−0,1')}<b id="tr-sila">—</b>${dugme('sila', 0.1, '+0,1')}${dugme('sila', 1, '+1')}</div>
      <div class="tr-red"><span class="tr-oznaka">Ugao <i>α</i></span>${dugme('ugao', -1, '−1°')}${dugme('ugao', -0.5, '−½°')}<b id="tr-ugao">—</b>${dugme('ugao', 0.5, '+½°')}${dugme('ugao', 1, '+1°')}</div>
      <button class="dugme zuto" id="tr-sut" disabled>🏀 Šutni!</button>
    </div>`;
  const osvezi = () => {
    $('#tr-sila').textContent = izbor ? `${Trojka.n1(izbor.sila)} N` : '—';
    $('#tr-ugao').textContent = izbor ? `${Trojka.n1(izbor.ugao)}°` : '—';
    $('#tr-sut').disabled = !izbor;
  };
  sc.nisani((sila, ugao) => { izbor = { sila, ugao }; osvezi(); });
  const korak = (b) => {
    izbor ||= { sila: 50, ugao: 50 };
    const [sila, ugao] = Trojka.sredi(izbor.sila + (b.dataset.v === 'sila' ? +b.dataset.d : 0), izbor.ugao + (b.dataset.v === 'ugao' ? +b.dataset.d : 0));
    izbor = { sila, ugao };
    sc.postavi(sila, ugao);
    osvezi();
  };
  k.querySelectorAll('.tr-korak').forEach((b) => {
    let t1, t2;
    const stani = () => { clearTimeout(t1); clearInterval(t2); };
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      korak(b);
      t1 = setTimeout(() => { t2 = setInterval(() => korak(b), 70); }, 400); // držanje = brzo menjanje
    });
    for (const d of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(d, stani);
    ciscenje.push(stani);
  });
  $('#tr-sut').onclick = () => {
    if (!izbor) return;
    Zvuk.efekat('klik');
    try { navigator.vibrate?.(30); } catch {}
    sutni(izbor.sila, izbor.ugao, true);
  };
}

async function otkrivanjeTrojke() {
  const kljuc = kljucEkrana;
  clearInterval(tikTajmer);
  zaustaviTajmer();
  $('#tr-kontrole').innerHTML = '';
  delete $('#sredina').dataset.h;
  donjaTraka('');
  if (sutLeti) { $('#sredina').innerHTML = '<div class="cekanje">Sve lopte su pale… rezultati stižu<span class="tackice"></span></div>'; await mojSut; }
  if (kljuc !== kljucEkrana || !trScena) return;
  const X = V.trojka, nb = X.sc.najbolje;
  const red = (x) => { const d = V.dobitak[x.id] || {}; return (d.kos ? 10 : 0) + (d.cisto ? 1 : 0) - (d.blizu ?? 99) / 100; };
  const igrali = V.igraci.filter((x) => X.sutevi[x.id]).sort((a, b) => red(b) - red(a));
  const moj = V.dobitak[V.ja];
  if (moj && !TV) {
    Zvuk.efekat(moj.kos ? 'tacno' : 'netacno');
    if (moj.kos) konfete(moj.cisto ? 120 : 70);
  }
  const ishod = (d) => d.bez ? 'Nije šutirao' : d.kos ? (d.cisto ? '🎯 Čist koš!' : '🏀 Koš!') : `Promašaj · ${Math.round(d.blizu * 100)} cm od obruča`;
  const zlatni = { sila: nb.sila, ugao: nb.ugao, boja: '#ffd166', avatar: '⭐', glavna: true };
  const sviSutevi = () => igrali.map((x, i) => ({ ...X.sutevi[x.id], boja: x.boja, avatar: x.avatar, glavna: i === 0 }));
  const mojSutPodaci = X.sutevi[V.ja];
  $('#sredina').innerHTML = `
    ${moj && !TV ? `<div class="rezultat ${moj.kos ? 'dobro' : 'lose'}">${moj.bez ? 'Nisi šutirao 😕' : `${ishod(moj)} · +${moj.poeni + moj.bonus}${moj.oznaka ? ' · ' + esc(moj.oznaka) : ''}`}</div>` : ''}
    <div class="rap-dugmad">${igrali.length > 1 || (igrali.length && TV) ? '<button class="dugme" id="tr-svi">↻ Svi šutevi</button>' : ''}<button class="dugme zuto" id="tr-naj">⭐ Idealan šut</button><button class="dugme" id="tr-sile">🧲 Sile</button></div>
    ${igrali.length ? `<div class="kartica"><div class="lista-poena">${skratiListu(igrali, (x, i) => {
      const d = V.dobitak[x.id] || {}, o = X.sutevi[x.id];
      return `<div class="st ${x.id === V.ja ? 'ja' : ''}" style="animation-delay:${0.15 * Math.min(i, 8)}s">${mesto(i)}<span style="font-size:1.4em">${av(x.avatar)}</span><div style="min-width:0"><b>${esc(x.ime)}</b>
        <div class="sitno">${Trojka.n1(o.sila)} N · ${Trojka.n1(o.ugao)}° · <b>${ishod(d)}</b></div></div>
        <span class="p"><span class="plus">+${d.poeni + d.bonus}</span>${d.oznaka ? `<div class="sitno">${esc(d.oznaka)}</div>` : ''}</span></div>`;
    })}</div></div>` : ''}
    <div class="kartica raptori-objasnjenje trojka-objasnjenje">
      ${Trojka.objasni(X.sc, TV ? null : mojSutPodaci).map((p) => `<h3>${esc(p.naslov)}</h3><p>${matTekst(p.tekst)}</p>`).join('')}</div>`;
  const sc = trScena;
  let sileUkljucene = false;
  const pusti = (lista) => { sc.najbolje(null); sc.sile(false); return sc.pusti(lista).then(() => { if (sc === trScena) { sc.najbolje(nb); sc.sile(sileUkljucene); } }); };
  $('#tr-naj').onclick = () => { Zvuk.efekat('klik'); pusti([zlatni]); };
  $('#tr-sile').onclick = () => { Zvuk.efekat('klik'); sileUkljucene = !sileUkljucene; sc.najbolje(nb); sc.sile(sileUkljucene); $('#tr-sile').classList.toggle('zuto', sileUkljucene); };
  if ($('#tr-svi')) $('#tr-svi').onclick = () => { Zvuk.efekat('klik'); pusti(sviSutevi()); };
  dugmeDalje(X.rb === X.ukupno ? 'Rang lista ➜' : 'Sledeći šut ➜');
  const vecVideo = igrali.length === 1 && igrali[0].id === V.ja && !TV;
  if (igrali.length && !vecVideo) await pusti(sviSutevi());
  else await pusti([zlatni]);
  if (kljuc === kljucEkrana && sc === trScena) { sileUkljucene = true; sc.sile(true); $('#tr-sile')?.classList.add('zuto'); }
}

let hemijaIzbor = { vrednost: [], radio: [] };
const NASLOV_HEMIJE = { vrednost: '💰 Najskuplji po gramu', radio: '☢️ Najradioaktivniji' };
const UPUTSTVO_HEMIJE = { vrednost: 'Izaberi 3 najskuplja elementa', radio: 'Izaberi 3 najradioaktivnija' };

function hemijaElementiHTML(zadatak, sc) {
  const izbor = hemijaIzbor[zadatak];
  return sc.elementi.map((e) => {
    const izabran = izbor.includes(e.simbol);
    return `<button class="elem ${izabran ? 'izabran' : ''}" data-z="${zadatak}" data-simbol="${esc(e.simbol)}" ${izabran ? 'aria-pressed="true"' : ''}>
      <b class="elem-simbol" data-lat>${esc(e.simbol)}</b>
      <span class="elem-ime">${esc(e.ime)}</span>
      <small class="elem-z">${e.z}</small>
    </button>`;
  }).join('');
}

function hemijaPanel(zadatak) {
  const sc = V.hemija[zadatak];
  return `<div class="hemija-zadatak">
    <h3>${NASLOV_HEMIJE[zadatak]}</h3>
    <div class="sitno centar">${UPUTSTVO_HEMIJE[zadatak]} (${hemijaIzbor[zadatak].length}/${sc.brojBira})</div>
    <div class="elementi">${hemijaElementiHTML(zadatak, sc)}</div>
  </div>`;
}

function veziHemiju() {
  if (TV || V.hemija.moj) return;
  app.querySelectorAll('.elem').forEach((b) => {
    b.onclick = () => {
      const z = b.dataset.z;
      const s = b.dataset.simbol;
      const i = hemijaIzbor[z].indexOf(s);
      if (i >= 0) hemijaIzbor[z].splice(i, 1);
      else if (hemijaIzbor[z].length < 3) hemijaIzbor[z].push(s);
      else { poruka('Najviše 3 elementa'); return; }
      Zvuk.efekat('klik');
      b.classList.toggle('izabran', i < 0);
      osveziHemija();
    };
  });
}

function osveziHemija() {
  if (!V || V.faza !== 'hemija') return;
  const X = V.hemija;
  const p = $('#hemija-polje');
  if (p) { postaviHTML(p, hemijaPanel('vrednost') + hemijaPanel('radio')); veziHemiju(); }
  const s = $('#sredina');
  if (!s) return;
  if (!TV && !X.moj) {
    const gotovo = hemijaIzbor.vrednost.length === 3 && hemijaIzbor.radio.length === 3;
    const h = gotovo
      ? '<button class="dugme zeleno siroko" id="hemija-potvrdi">Potvrdi izbor ✓</button>'
      : `<div class="sitno centar">Izaberi po 3 elementa u oba zadatka (${hemijaIzbor.vrednost.length}/3 i ${hemijaIzbor.radio.length}/3)</div>`;
    postaviHTML(s, h);
    if (gotovo) $('#hemija-potvrdi').onclick = () => { Zvuk.efekat('tacno'); akcija('hemija', { izbor: { vrednost: hemijaIzbor.vrednost, radio: hemijaIzbor.radio } }); };
  } else if (X.moj) {
    const h = '<div class="cekanje">Čekamo ostale<span class="tackice"></span></div>';
    postaviHTML(s, h);
  } else {
    const h = koJeOdgovorio(X.predali, 'izabralo');
    postaviHTML(s, h);
  }
}

function ekranHemija(nov, staro) {
  const X = V.hemija;
  const otkriveno = V.faza === 'hemija-otkrivanje';
  const igram = !TV && !!igrac(V.ja);
  if (nov) {
    hemijaIzbor = X.moj ? { vrednost: [...X.moj.vrednost], radio: [...X.moj.radio] } : { vrednost: [], radio: [] };
    app.innerHTML = `
      <div class="traka"><span class="znacka">⚗️ Elementi – cena i opasnost${X.ukupno > 1 ? ` · ${X.rb}/${X.ukupno}` : ''}</span><span class="razmak"></span><span class="sekunde"></span></div>
      <div class="tajmer"><i></i></div>
      <div id="hemija-polje"></div>
      <div id="sredina"></div>`;
    if (!otkriveno) tajmer(X.pocetak, X.trajanje);
    if (!otkriveno) osveziHemija();
  }
  if (!otkriveno) {
    if (!nov) osveziHemija();
    if (!igram && !TV) donjaTraka('');
    return;
  }
  if (nov || staro?.faza !== 'hemija-otkrivanje') otkrivanjeHemija();
}

async function otkrivanjeHemija() {
  clearInterval(tikTajmer);
  zaustaviTajmer();
  delete $('#sredina').dataset.h;
  const X = V.hemija;
  const po = (zadatak) => new Map(X[zadatak].elementi.map((e) => [e.simbol, e]));
  const poV = po('vrednost'), poR = po('radio');
  const moj = V.dobitak[V.ja];
  if (moj && !TV) {
    Zvuk.efekat(moj.bez ? 'netacno' : 'tacno');
    if (moj.oznaka?.includes('Savršeno') || moj.oznaka?.includes('Najbolje')) konfete(80);
  }
  const igrali = V.igraci.filter((x) => X.izbori[x.id]).sort((a, b) => ((V.dobitak[b.id]?.poeni || 0) + (V.dobitak[b.id]?.bonus || 0)) - ((V.dobitak[a.id]?.poeni || 0) + (V.dobitak[a.id]?.bonus || 0)));
  const chip = (lista, poMapa, ikona) => lista.length
    ? lista.map((s) => { const e = poMapa.get(s); return `<span class="cip">${ikona} ${esc(e?.ime || s)}${e?.cena != null ? ` <small>${Hemija.cena(e.cena)} €/g</small>` : ''}${e?.radio != null ? ` <small>${e.poluvreme}</small>` : ''}</span>`; }).join('')
    : '<span class="sitno">—</span>';
  const optimalni = (zadatak, sc) => {
    const mapa = po(zadatak);
    return sc.optimalno.map((s) => {
      const e = mapa.get(s);
      const v = zadatak === 'vrednost' ? `${Hemija.cena(e.cena)} €/g` : `${Hemija.opisAktivnosti(e)} · ${e.poluvreme}`;
      return `<div class="elem-opt"><b data-lat>${esc(e.simbol)}</b><span>${esc(e.ime)}</span><small>${esc(v)}</small></div>`;
    }).join('');
  };
  $('#sredina').innerHTML = `
    ${moj && !TV ? `<div class="rezultat ${moj.bez ? 'lose' : 'dobro'}">${moj.bez ? 'Nisi izabrao elemente 😕' : `+${moj.poeni + moj.bonus}${moj.oznaka ? ' · ' + esc(moj.oznaka) : ''}`}</div>` : ''}
    ${moj && !TV && !moj.bez ? `<div class="kartica hemija-moj">
      <div class="hemija-moj-red"><span>💰 Vrednost</span><b>+${moj.vrednost.poeni} / 500</b><span class="sitno">${Math.round(moj.vrednost.udeo * 100)}% najboljeg</span></div>
      <div class="hemija-moj-red"><span>☢️ Radioaktivnost</span><b>+${moj.radio.poeni} / 500</b><span class="sitno">${Math.round(moj.radio.udeo * 100)}% najboljeg</span></div>
    </div>` : ''}
    ${igrali.length ? `<div class="kartica"><div class="lista-poena">${skratiListu(igrali, (x, i) => {
      const d = V.dobitak[x.id] || {};
      const iz = X.izbori[x.id];
      return `<div class="st ${x.id === V.ja ? 'ja' : ''}" style="animation-delay:${0.15 * Math.min(i, 8)}s">${mesto(i)}<span style="font-size:1.4em">${av(x.avatar)}</span><div style="min-width:0"><b>${esc(x.ime)}</b>
        <div class="cipovi mali">${chip(iz?.vrednost || [], poV, '💰')}${chip(iz?.radio || [], poR, '☢️')}</div></div>
        <span class="p"><span class="plus">+${(d.poeni || 0) + (d.bonus || 0)}</span>${d.oznaka ? `<div class="sitno">${esc(d.oznaka)}</div>` : ''}</span></div>`;
    })}</div></div>` : '<div class="kartica sitno">Niko nije izabrao elemente.</div>'}
    <div class="kartica hemija-objasnjenje"><h3>💰 Najskuplji po gramu</h3>
      <div class="elementi elementi-opt">${optimalni('vrednost', X.vrednost)}</div>
      ${Hemija.objasniVrednost(X.vrednost).map((r) => `<p>${esc(r)}</p>`).join('')}</div>
    <div class="kartica hemija-objasnjenje"><h3>☢️ Najradioaktivniji</h3>
      <div class="elementi elementi-opt">${optimalni('radio', X.radio)}</div>
      ${Hemija.objasniRadio(X.radio).map((r) => `<p>${esc(r)}</p>`).join('')}</div>`;
  dugmeDalje(X.rb === X.ukupno ? 'Rang lista ➜' : 'Sledeća berza ➜');
}

// ───────────────────────── bonus „Pronađi grad na karti“ (public/karta.js) ─────────────────────────
let kartaScena = null; // crtež tekuće karte (Karta.scena)
let kartaScenaP = null; // Promise scene – izbor i otkrivanje dele isti crtež
function scenaKarte() {
  if (!kartaScenaP) {
    const kontejner = $('#karta-polje');
    if (!kontejner) return Promise.resolve(null);
    kartaScenaP = Karta.scena(kontejner, V.karta.oblast).then((sc) => {
      ciscenje.push(() => { sc.unisti(); if (kartaScena === sc) kartaScena = null; });
      kartaScena = sc;
      return sc;
    });
  }
  return kartaScenaP;
}
function ekranKarta(nov, staro) {
  const X = V.karta;
  const otkriveno = V.faza === 'karta-otkrivanje';
  const ja_ = igrac(V.ja);
  const igram = !TV && !!ja_;
  if (nov) {
    kartaScena = null;
    kartaScenaP = null;
    app.innerHTML = `
      <div class="traka"><span class="znacka">🗺️ Pronađi grad${X.ukupno > 1 ? ` · ${X.rb}/${X.ukupno}` : ''}</span><span class="razmak"></span><span class="sekunde"></span></div>
      <div class="tajmer"><i></i></div>
      ${otkriveno ? '' : `<div class="karta-pitanje">Pronađi: <b>${esc(X.grad)}</b></div>`}
      <div class="karta-polje" id="karta-polje"></div>
      <div id="karta-uputstvo"></div>
      <div id="sredina"></div>`;
    if (!otkriveno) tajmer(X.pocetak, X.trajanje);
  }
  if (!otkriveno) {
    if (nov) postaviKartu(igram);
    const moj = X.moj;
    const izabrao = igram && !!moj;
    if (!igram && nov) $('#karta-uputstvo').innerHTML = '<div class="sitno centar karta-uputstvo">Svako na svom telefonu traži grad…</div>';
    const html = `${izabrao ? '<div class="rezultat dobro karta-rezultat">📍 Izabrao si – čekamo ostale<span class="tackice"></span></div>' : ''}
      ${koJeOdgovorio(X.predali, 'pogodilo')}`;
    postaviHTML($('#sredina'), html);
    donjaTraka('');
    return;
  }
  if (nov || staro?.faza !== 'karta-otkrivanje') otkrivanjeKarte();
}

async function postaviKartu(igram) {
  const X = V.karta;
  const kljuc = kljucEkrana;
  const sc = await scenaKarte();
  if (!sc || kljucEkrana !== kljuc) { sc?.unisti?.(); return; }
  const ja_ = igrac(V.ja);
  if (igram && !X.moj) {
    $('#karta-uputstvo').innerHTML = '<div class="sitno centar karta-uputstvo">👆 Dodirni mesto na karti gde misliš da je grad</div>';
    let poslao = false;
    sc.klik((lon, lat) => {
      if (poslao || V.faza !== 'karta' || V.karta?.moj) return;
      poslao = true;
      Zvuk.efekat('klik');
      akcija('grad', { lon, lat });
      sc.pin(lon, lat, ja_.boja, esc(ja_.ime));
      $('#karta-uputstvo').innerHTML = '';
    });
  }
  if (X.moj) sc.pin(X.moj.lon, X.moj.lat, ja_?.boja, esc(ja_?.ime || ''));
}

async function otkrivanjeKarte() {
  const kljuc = kljucEkrana;
  clearInterval(tikTajmer);
  zaustaviTajmer();
  $('#karta-uputstvo').innerHTML = '';
  delete $('#sredina').dataset.h;
  donjaTraka('');
  const X = V.karta;
  const sc = await scenaKarte();
  if (!sc || kljucEkrana !== kljuc) { sc?.unisti?.(); return; }
  sc.ocistiP();
  sc.pin(X.grad.lon, X.grad.lat, '#ffd166', esc(X.grad.ime), true);
  const igrali = V.igraci.filter((x) => X.izbori[x.id]).sort((a, b) => (X.izbori[a.id].d || 0) - (X.izbori[b.id].d || 0));
  for (const x of igrali) sc.pin(X.izbori[x.id].lon, X.izbori[x.id].lat, x.boja, x.avatar);
  const moj = V.dobitak[V.ja];
  if (moj && !TV) {
    Zvuk.efekat(moj.bez || !moj.poeni ? 'netacno' : 'tacno');
    if (moj.oznaka?.includes('Najbliže') || moj.oznaka?.includes('centru')) konfete(80);
  }
  $('#sredina').innerHTML = `
    ${moj && !TV ? `<div class="rezultat ${moj.bez ? 'lose' : 'dobro'}">${moj.bez ? 'Nisi pogodio 😕' : `📍 ${Karta.km(moj.d)} od grada · +${moj.poeni + moj.bonus}${moj.oznaka ? ' · ' + esc(moj.oznaka) : ''}`}</div>` : ''}
    ${igrali.length ? `<div class="kartica"><div class="lista-poena">${skratiListu(igrali, (x, i) => {
      const d = V.dobitak[x.id] || {};
      return `<div class="st ${x.id === V.ja ? 'ja' : ''}" style="animation-delay:${0.15 * Math.min(i, 8)}s">${mesto(i)}<span style="font-size:1.4em">${av(x.avatar)}</span><div style="min-width:0"><b>${esc(x.ime)}</b>
        <div class="sitno">📍 ${Karta.km(X.izbori[x.id]?.d || 0)} od grada</div></div>
        <span class="p"><span class="plus">+${(d.poeni || 0) + (d.bonus || 0)}</span>${d.oznaka ? `<div class="sitno">${esc(d.oznaka)}</div>` : ''}</span></div>`;
    })}</div></div>` : '<div class="kartica sitno">Niko nije pogodio.</div>'}
    <div class="kartica karta-objasnjenje"><h3>📍 ${esc(X.grad.ime)}</h3>
      <p>Zlatna tačka je tačna lokacija. Tvoji i tuđi izbori su obojeni bojom igrača.</p></div>`;
  dugmeDalje(X.rb === X.ukupno ? 'Rang lista ➜' : 'Sledeći grad ➜');
}

// ───────────────────────── zajedničko za „Vremeplov“, „Gde je u telu?“ i „Lovac na greške“ ─────────────────────────
// lista igrača na otkrivanju, po osvojenim poenima; opis(x) = sitan red ispod imena
function listaDobitaka(opis) {
  const zbir = (x) => (V.dobitak[x.id]?.poeni || 0) + (V.dobitak[x.id]?.bonus || 0);
  const igrali = V.igraci.filter((x) => V.dobitak[x.id] && !V.dobitak[x.id].bez).sort((a, b) => zbir(b) - zbir(a));
  if (!igrali.length) return '<div class="kartica sitno">Niko nije odigrao ovu rundu.</div>';
  return `<div class="kartica"><div class="lista-poena">${skratiListu(igrali, (x, i) => {
    const d = V.dobitak[x.id] || {};
    return `<div class="st ${x.id === V.ja ? 'ja' : ''}" style="animation-delay:${0.15 * Math.min(i, 8)}s">${mesto(i)}<span style="font-size:1.4em">${av(x.avatar)}</span><div style="min-width:0"><b>${esc(x.ime)}</b>
      <div class="sitno">${opis(x, d)}</div></div>
      <span class="p"><span class="plus">+${zbir(x)}</span>${d.oznaka ? `<div class="sitno">${esc(d.oznaka)}</div>` : ''}</span></div>`;
  })}</div></div>`;
}
function mojDobitak(bez) {
  const moj = V.dobitak[V.ja];
  if (!moj || TV) return '';
  Zvuk.efekat(moj.bez || !(moj.poeni + moj.bonus) ? 'netacno' : 'tacno');
  if (moj.oznaka && /Savršeno|Sve pogođeno|Najbolj/.test(moj.oznaka)) konfete(80);
  return `<div class="rezultat ${moj.bez ? 'lose' : 'dobro'}">${moj.bez ? bez : `+${moj.poeni + moj.bonus}${moj.oznaka ? ' · ' + esc(moj.oznaka) : ''}`}</div>`;
}
function zaustaviTajmer() {
  clearInterval(tikTajmer);
  const t = $('.tajmer i');
  if (t) t.style.transform = 'scaleX(0)';
  if ($('.sekunde')) $('.sekunde').textContent = '';
}
function stanjePredaje(predali, predao, rec) {
  const s = $('#sredina');
  if (!s) return;
  const h = predao && !TV ? `<div class="cekanje">Čekamo ostale<span class="tackice"></span></div>${koJeOdgovorio(predali, rec)}` : koJeOdgovorio(predali, rec);
  postaviHTML(s, h);
}

// ───────────────────────── bonus „Vremeplov“ (public/vremeplov.js) ─────────────────────────
let vpGodine = [];
function uvodVremeplov(u) {
  app.innerHTML = `<div class="uvod">
    <div class="veliki">⏳</div>
    <div class="sitno">Krug ${u.broj} · bonus${u.brojReci > 1 ? ` · ${u.brojReci} runde` : ''}</div>
    <h1>Vremeplov</h1>
    <p>Stižu <b>tri događaja</b> iz različitih vremena. Za svaki klizačem izaberi <b>godinu</b> kada se desio (dugmići ±1, ±10, ±100 za fino podešavanje).
      Promašaj se meri prema tome koliko je događaj star: za stari vek je i 30 godina blizu, a za prošli vek već je mnogo.
      Do 300 poena po događaju, tačna godina +100, a najbolji putnik kroz vreme +300.</p>
  </div>`;
  Zvuk.efekat('bubanj');
  dugmeDalje('Kreni! ➜');
}
const vpGodinaHTML = (g) => `${esc(Vremeplov.godinaBroj(g))}<small>${g < 0 ? ' p. n. e.' : '.'}</small>`;
function ekranVremeplov(nov, staro) {
  const X = V.vremeplov;
  const otkriveno = V.faza === 'vremeplov-otkrivanje';
  const igram = !TV && !!igrac(V.ja);
  if (nov) {
    vpGodine = X.moj ? [...X.moj] : X.dogadjaji.map(() => Vremeplov.izKlizaca(500));
    app.innerHTML = `
      <div class="traka"><span class="znacka">⏳ Vremeplov${X.ukupno > 1 ? ` · ${X.rb}/${X.ukupno}` : ''}</span><span class="razmak"></span><span class="sekunde"></span></div>
      <div class="tajmer"><i></i></div>
      <div id="vp-polje"></div>
      <div id="sredina"></div>`;
    if (!otkriveno) { tajmer(X.pocetak, X.trajanje); vpPanel(igram); }
  }
  if (!otkriveno) {
    if (!nov && X.moj && !$('#vp-polje').dataset.predato) vpPanel(igram);
    stanjePredaje(X.predali, !!X.moj, 'poslalo');
    if (igram && !X.moj) {
      const d = donjaTraka('<button class="dugme zeleno" id="vp-posalji">Pošalji godine ✓</button>');
      $('#vp-posalji', d).onclick = () => { Zvuk.efekat('tacno'); akcija('godine', { godine: vpGodine }); donjaTraka(''); };
    } else donjaTraka('');
    return;
  }
  if (nov || staro?.faza !== 'vremeplov-otkrivanje') otkrivanjeVremeplova();
}
function vpPanel(igram) {
  const X = V.vremeplov;
  const p = $('#vp-polje');
  const zakljucano = !igram || !!X.moj;
  if (X.moj) p.dataset.predato = '1';
  p.innerHTML = X.dogadjaji.map((d, i) => `<div class="kartica vp-dog">
      <div class="vp-naslov"><span class="vp-broj">${i + 1}</span><span>${Vremeplov.OBLASTI[d.oblast] || ''} ${esc(d.t)}</span></div>
      ${TV ? '' : `<div class="vp-godina" id="vp-g${i}">${vpGodinaHTML(vpGodine[i])}</div>
      <input type="range" class="vp-klizac" min="0" max="1000" step="1" value="${Vremeplov.uKlizac(vpGodine[i])}" data-i="${i}" ${zakljucano ? 'disabled' : ''}>
      <div class="vp-skala">${Vremeplov.PODEOCI.filter((g) => g !== 1 && g !== 1900).map((g) => `<span style="left:${Vremeplov.procenat(g)}%">${g < 0 ? `${-g} p.n.e.` : g}</span>`).join('')}</div>
      ${zakljucano ? '' : `<div class="vp-dugmici">${[-100, -10, -1, 1, 10, 100].map((k) => `<button class="dugme" data-i="${i}" data-k="${k}">${k > 0 ? '+' : '−'}${Math.abs(k)}</button>`).join('')}</div>`}`}
    </div>`).join('');
  if (zakljucano) return;
  const postavi = (i, g, klizac = true) => {
    vpGodine[i] = g;
    $('#vp-g' + i).innerHTML = vpGodinaHTML(g);
    if (klizac) p.querySelector(`.vp-klizac[data-i="${i}"]`).value = Vremeplov.uKlizac(g);
  };
  p.querySelectorAll('.vp-klizac').forEach((k) => (k.oninput = () => postavi(+k.dataset.i, Vremeplov.izKlizaca(+k.value), false)));
  p.querySelectorAll('.vp-dugmici button').forEach((b) => (b.onclick = () => { Zvuk.efekat('klik'); postavi(+b.dataset.i, Vremeplov.pomeri(vpGodine[+b.dataset.i], +b.dataset.k)); }));
}
function otkrivanjeVremeplova() {
  zaustaviTajmer();
  donjaTraka('');
  const X = V.vremeplov;
  const ja_ = igrac(V.ja);
  const moje = X.izbori[V.ja];
  const moj = V.dobitak[V.ja];
  const rez = mojDobitak('Nisi poslao godine 😕');
  $('#vp-polje').innerHTML = `${rez}<div class="kartica vp-lenta-k">${Vremeplov.lenta(X.dogadjaji, moje && ja_ ? moje.map((g) => ({ g, boja: ja_.boja })) : [])}
      <div class="sitno centar">Zlatni brojevi su tačne godine${moje ? ', a tvoje tačke su u tvojoj boji' : ''}.</div></div>
    ${X.dogadjaji.map((d, i) => {
      // najbliži među igračima
      const naj = V.igraci.filter((x) => X.izbori[x.id]).sort((a, b) => Vremeplov.razlika(d.g, X.izbori[a.id][i]) - Vremeplov.razlika(d.g, X.izbori[b.id][i]))[0];
      const m = moj?.po?.[i];
      return `<div class="kartica vp-dog otkr" style="animation-delay:${0.2 + i * 0.3}s">
        <div class="vp-naslov"><span class="vp-broj">${i + 1}</span><span>${Vremeplov.OBLASTI[d.oblast] || ''} ${esc(d.t)}</span></div>
        <div class="vp-godina tacna">${vpGodinaHTML(d.g)}</div>
        ${moje && m ? `<div class="vp-moj">Ti: <b>${esc(Vremeplov.godina(moje[i]))}</b> · ${m.d ? `promašaj ${m.d} ${m.d % 10 === 1 && m.d % 100 !== 11 ? 'godina' : m.d % 10 >= 2 && m.d % 10 <= 4 && (m.d % 100 < 12 || m.d % 100 > 14) ? 'godine' : 'godina'}` : 'tačno!'} · <span class="plus">+${m.poeni}</span>${m.oznaka ? ` · ${esc(m.oznaka)}` : ''}</div>` : ''}
        ${naj && V.igraci.length > 1 ? `<div class="sitno">Najbliže: ${av(naj.avatar)} ${esc(naj.ime)} (${esc(Vremeplov.godina(X.izbori[naj.id][i]))})</div>` : ''}
        <p class="vp-opis">${esc(d.opis)}</p>
        ${d.slika ? `<img class="vp-slika" src="/api/slika-vremeplov?f=${encodeURIComponent(d.slika)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</div>`;
    }).join('')}`;
  $('#sredina').innerHTML = listaDobitaka((x) => X.izbori[x.id].map((g) => esc(Vremeplov.godina(g))).join(' · '));
  delete $('#sredina').dataset.h;
  dugmeDalje(X.rb === X.ukupno ? 'Rang lista ➜' : 'Sledeći događaji ➜');
}

// ───────────────────────── bonus „Otprilike“ (public/otprilike.js) ─────────────────────────
let otUnos = []; // upisani tekst po pitanju (dok se ne pošalje)
function uvodOtprilike(u) {
  app.innerHTML = `<div class="uvod">
    <div class="veliki">🎯</div>
    <div class="sitno">Krug ${u.broj} · bonus${u.brojReci > 1 ? ` · ${u.brojReci} runde` : ''}</div>
    <h1>Otprilike</h1>
    <p>Stižu <b>tri pitanja</b> na koja skoro niko ne zna tačan odgovor – ali svako može da <b>proceni</b>. Upiši broj!
      Važi koliko <b>puta</b> si promašio: dvostruko više ili upola manje je isti promašaj, bilo da je tačno 10 ili 10 miliona.
      Do 300 poena po pitanju (dvaput promašeno → 210, deset puta → 0), pogodak +100, a najbolja procena runde +300.</p>
  </div>`;
  Zvuk.efekat('bubanj');
  dugmeDalje('Kreni! ➜');
}
const otBroj = (x, jedinica) => `${esc(Otprilike.broj(x))}${jedinica ? ` <small>${esc(jedinica)}</small>` : ''}`;
function ekranOtprilike(nov, staro) {
  const X = V.otprilike;
  const otkriveno = V.faza === 'otprilike-otkrivanje';
  const igram = !TV && !!igrac(V.ja);
  if (nov) {
    otUnos = X.moj ? X.moj.map((x) => Otprilike.broj(x)) : X.pitanja.map(() => '');
    app.innerHTML = `
      <div class="traka"><span class="znacka">🎯 Otprilike${X.ukupno > 1 ? ` · ${X.rb}/${X.ukupno}` : ''}</span><span class="razmak"></span><span class="sekunde"></span></div>
      <div class="tajmer"><i></i></div>
      <div id="ot-polje"></div>
      <div id="sredina"></div>`;
    if (!otkriveno) { tajmer(X.pocetak, X.trajanje); otPanel(igram); }
  }
  if (!otkriveno) {
    if (!nov && X.moj && !$('#ot-polje').dataset.predato) otPanel(igram);
    stanjePredaje(X.predali, !!X.moj, 'poslalo');
    if (igram && !X.moj) {
      const d = donjaTraka('<button class="dugme zeleno" id="ot-posalji">Pošalji procene ✓</button>');
      $('#ot-posalji', d).onclick = () => {
        const procene = otUnos.map((t) => Otprilike.citaj(t));
        const prazno = procene.findIndex((x) => x === null);
        if (prazno >= 0) {
          Zvuk.efekat('netacno');
          poruka(otUnos[prazno].trim() ? `Broj u ${prazno + 1}. pitanju nije ispravan` : `Upiši procenu i za ${prazno + 1}. pitanje`);
          $(`.ot-unos[data-i="${prazno}"]`)?.focus();
          return;
        }
        Zvuk.efekat('tacno');
        akcija('procene', { procene });
        donjaTraka('');
      };
    } else donjaTraka('');
    return;
  }
  if (nov || staro?.faza !== 'otprilike-otkrivanje') otkrivanjeOtprilike();
}
function otPanel(igram) {
  const X = V.otprilike;
  const p = $('#ot-polje');
  const zakljucano = !igram || !!X.moj;
  if (X.moj) p.dataset.predato = '1';
  p.innerHTML = X.pitanja.map((q, i) => `<div class="kartica vp-dog ot-pit">
      <div class="vp-naslov"><span class="vp-broj">${i + 1}</span><span>${V.podesavanja.kviz === 'opste' && q.ikona ? esc(q.ikona) + ' ' : ''}${matTekst(q.pitanje)}</span></div>
      ${TV ? '' : zakljucano ? `<div class="vp-godina">${X.moj ? otBroj(X.moj[i], q.jedinica) : '–'}</div>`
      : `<label class="ot-red"><input class="ot-unos" data-i="${i}" type="text" inputmode="decimal" autocomplete="off" enterkeyhint="${i + 1 < X.pitanja.length ? 'next' : 'done'}" maxlength="90" placeholder="?" value="${esc(otUnos[i])}">${q.jedinica ? `<span class="ot-jed">${esc(q.jedinica)}</span>` : ''}</label>
        <div class="ot-citanje sitno" id="ot-c${i}"></div>`}
    </div>`).join('');
  if (zakljucano) return;
  const citanje = (i) => {
    const x = Otprilike.citaj(otUnos[i]);
    const t = otUnos[i].trim();
    // čitanje broja samo kad pomaže: razdvojene hiljade, „150 miliona“, 8·10⁶⁷
    const lepo = x === null ? '' : `${Otprilike.broj(x)}${Otprilike.recima(x) ? ` (${Otprilike.recima(x)})` : ''}`;
    $('#ot-c' + i).textContent = !t ? '' : x === null ? 'Upiši broj (npr. 250 ili 2,5)' : lepo.replace(/\s/g, '') === t.replace(/\s/g, '') ? '' : `= ${lepo}`;
  };
  p.querySelectorAll('.ot-unos').forEach((u) => {
    const i = +u.dataset.i;
    citanje(i);
    u.oninput = () => { otUnos[i] = u.value; citanje(i); };
    u.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); const sl = p.querySelector(`.ot-unos[data-i="${i + 1}"]`); if (sl) sl.focus(); else u.blur(); } };
  });
}
function otkrivanjeOtprilike() {
  zaustaviTajmer();
  donjaTraka('');
  const X = V.otprilike;
  const moje = X.izbori[V.ja];
  const moj = V.dobitak[V.ja];
  const rez = mojDobitak('Nisi poslao procene 😕');
  const igrali = V.igraci.filter((x) => X.izbori[x.id]);
  $('#ot-polje').innerHTML = `${rez}${X.pitanja.map((q, i) => {
    const naj = [...igrali].sort((a, b) => Otprilike.faktor(q.odgovor, X.izbori[a.id][i]) - Otprilike.faktor(q.odgovor, X.izbori[b.id][i]))[0];
    const m = moj?.po?.[i];
    const tacke = igrali.map((x) => ({ x: X.izbori[x.id][i], boja: x.boja, ja: x.id === V.ja }));
    return `<div class="kartica vp-dog otkr" style="animation-delay:${0.2 + i * 0.3}s">
      <div class="vp-naslov"><span class="vp-broj">${i + 1}</span><span>${V.podesavanja.kviz === 'opste' && q.ikona ? esc(q.ikona) + ' ' : ''}${matTekst(q.pitanje)}</span></div>
      <div class="vp-godina tacna">${otBroj(q.odgovor, q.jedinica)}</div>
      ${Otprilike.recima(q.odgovor) ? `<div class="sitno centar">${esc(Otprilike.recima(q.odgovor))}</div>` : ''}
      ${tacke.length ? Otprilike.skala(q.odgovor, tacke) : ''}
      ${moje && m ? `<div class="vp-moj">Ti: <b>${esc(Otprilike.broj(moje[i]))}</b> · ${esc(Otprilike.promasaj(q.odgovor, moje[i]))} · <span class="plus">+${m.poeni}</span>${m.oznaka ? ` · ${esc(m.oznaka)}` : ''}</div>` : ''}
      ${naj && V.igraci.length > 1 ? `<div class="sitno centar">Najbliže: ${av(naj.avatar)} ${esc(naj.ime)} (${esc(Otprilike.broj(X.izbori[naj.id][i]))})</div>` : ''}
      <p class="vp-opis">${matTekst(q.zanimljivost)}</p></div>`;
  }).join('')}
    <div class="sitno centar ot-legenda">Zlatna oznaka je tačan odgovor, a tačke su procene igrača; zeleno polje – najviše dvaput promašeno.</div>`;
  $('#sredina').innerHTML = listaDobitaka((x) => X.izbori[x.id].map((v) => esc(Otprilike.broj(v))).join(' · '));
  delete $('#sredina').dataset.h;
  dugmeDalje(X.rb === X.ukupno ? 'Rang lista ➜' : 'Sledeća pitanja ➜');
}

// ───────────────────────── bonus „Spoj ulicu sa ličnošću“ (public/ulice.js) ─────────────────────────
let ulIzbor = []; // izabran odgovor po ulici (dok se ne pošalje)
function uvodUlica(u) {
  app.innerHTML = `<div class="uvod">
    <div class="veliki">🪧</div>
    <div class="sitno">Krug ${u.broj} · bonus${u.brojReci > 1 ? ` · ${u.brojReci} runde` : ''}</div>
    <h1>Spoj ulicu sa ličnošću</h1>
    <p>Stižu <b>tri ulice</b> iz naših gradova – na mapi je ulica istaknuta crveno. Za svaku izaberi <b>po kome je dobila ime</b>.
      Pazi: ponuđene ličnosti nose isto ime ili titulu, pa „kralj Aleksandar“ nije uvek isti Aleksandar!
      ${Ulice.TACNO} poena za svaku tačnu ličnost, a za sve tri tačne još +${Ulice.SVE}.</p>
  </div>`;
  Zvuk.efekat('bubanj');
  dugmeDalje('Kreni! ➜');
}
const ulMapa = (u) => `<img class="ul-mapa" src="/api/mapa-ulice?id=${encodeURIComponent(u.id)}" alt="Mapa: ${esc(u.naziv)}" loading="eager">`;
const ulNaslov = (u, i) => `<div class="vp-naslov"><span class="vp-broj">${i + 1}</span><span>📍 ${esc(u.grad)}</span></div>`;
function ekranUlice(nov, staro) {
  const X = V.ulice;
  const otkriveno = V.faza === 'ulice-otkrivanje';
  const igram = !TV && !!igrac(V.ja);
  if (nov) {
    ulIzbor = X.moj ? [...X.moj] : X.ulice.map(() => null);
    app.innerHTML = `
      <div class="traka"><span class="znacka">🪧 Spoj ulicu sa ličnošću${X.ukupno > 1 ? ` · ${X.rb}/${X.ukupno}` : ''}</span><span class="razmak"></span><span class="sekunde"></span></div>
      <div class="tajmer"><i></i></div>
      <div id="ul-polje"></div>
      <div id="sredina"></div>`;
    if (!otkriveno) { tajmer(X.pocetak, X.trajanje); ulPanel(igram); }
  }
  if (!otkriveno) {
    if (!nov && X.moj && !$('#ul-polje').dataset.predato) ulPanel(igram);
    stanjePredaje(X.predali, !!X.moj, 'poslalo');
    if (igram && !X.moj) {
      const d = donjaTraka('<button class="dugme zeleno" id="ul-posalji">Pošalji odgovore ✓</button>');
      $('#ul-posalji', d).onclick = () => {
        const prazno = ulIzbor.findIndex((x) => x === null);
        if (prazno >= 0) {
          Zvuk.efekat('netacno');
          poruka(`Izaberi ličnost i za ${prazno + 1}. ulicu`);
          app.querySelectorAll('.ul-dog')[prazno]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          return;
        }
        Zvuk.efekat('tacno');
        akcija('ulice', { odgovori: ulIzbor });
        donjaTraka('');
      };
    } else donjaTraka('');
    return;
  }
  if (nov || staro?.faza !== 'ulice-otkrivanje') otkrivanjeUlica();
}
function ulPanel(igram) {
  const X = V.ulice;
  const p = $('#ul-polje');
  const zakljucano = !igram || !!X.moj;
  if (X.moj) p.dataset.predato = '1';
  p.innerHTML = X.ulice.map((u, i) => `<div class="kartica vp-dog ul-dog" style="animation-delay:${i * 0.15}s">
      ${ulNaslov(u, i)}${ulMapa(u)}
      <div class="ul-pitanje">${esc(u.pitanje)}</div>
      <div class="odgovori ul-odgovori ${zakljucano && !TV ? 'zakljucano' : ''}">${u.odgovori.map((o, j) => `<button class="odg ${ulIzbor[i] === j ? 'izabran' : ''}" data-i="${i}" data-j="${j}" data-slovo="${slovaOdg()[j]}" ${zakljucano ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
    </div>`).join('');
  if (zakljucano) return;
  p.querySelectorAll('.odg').forEach((b) => (b.onclick = () => {
    const i = +b.dataset.i, j = +b.dataset.j;
    Zvuk.efekat('klik');
    ulIzbor[i] = j;
    p.querySelectorAll(`.odg[data-i="${i}"]`).forEach((x) => x.classList.toggle('izabran', +x.dataset.j === j));
    // posle izbora – na sledeću neodgovorenu ulicu
    const sl = ulIzbor.findIndex((x) => x === null);
    if (sl > i) setTimeout(() => p.querySelectorAll('.ul-dog')[sl]?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250);
  }));
}
function otkrivanjeUlica() {
  zaustaviTajmer();
  donjaTraka('');
  const X = V.ulice;
  const moje = X.izbori[V.ja];
  const rez = mojDobitak('Nisi poslao odgovore 😕');
  const igrali = V.igraci.filter((x) => X.izbori[x.id]);
  $('#ul-polje').innerHTML = `${rez}${X.ulice.map((u, i) => {
    const pogodili = igrali.filter((x) => X.izbori[x.id][i] === u.tacan);
    return `<div class="kartica vp-dog ul-dog otkr" style="animation-delay:${0.2 + i * 0.3}s">
      ${ulNaslov(u, i)}${ulMapa(u)}
      <div class="ul-pitanje">${esc(u.pitanje)}</div>
      <div class="odgovori ul-odgovori otkriveno">${u.odgovori.map((o, j) => {
        const glasali = igrali.filter((x) => X.izbori[x.id][i] === j);
        return `<button class="odg ${j === u.tacan ? 'tacan' : ''} ${moje && moje[i] === j ? 'izabran' : ''}" data-slovo="${slovaOdg()[j]}" disabled>${esc(o)}<span class="glasovi">${mnogo() ? (glasali.length ? `<b class="jos">${glasali.length}</b>` : '') : glasali.map((x) => av(x.avatar)).join('')}</span></button>`;
      }).join('')}</div>
      ${igrali.length > 1 ? `<div class="sitno centar">Pogodilo: ${pogodili.length} / ${igrali.length}</div>` : ''}
      <div class="ul-licnost">${u.slika ? `<img class="ul-slika" src="/api/slika-ulice?f=${encodeURIComponent(u.slika)}" alt="" loading="lazy" onerror="this.remove()">` : ''}
        <div><b class="ul-ime">${esc(u.odgovori[u.tacan])}</b><p class="vp-opis">${esc(u.opis)}</p></div></div></div>`;
  }).join('')}`;
  $('#sredina').innerHTML = listaDobitaka((x) => X.ulice.map((u, i) => (X.izbori[x.id][i] === u.tacan ? '✅' : '❌')).join(' '));
  delete $('#sredina').dataset.h;
  dugmeDalje(X.rb === X.ukupno ? 'Rang lista ➜' : 'Sledeće ulice ➜');
}

// ───────────────────────── bonus „Gde je u telu?“ (public/anatomija.js) ─────────────────────────
let anPoslato = []; // moji dodiri (lokalno, pre potvrde servera)
function uvodTela(u) {
  app.innerHTML = `<div class="uvod">
    <div class="veliki">🫀</div>
    <div class="sitno">Krug ${u.broj} · bonus${u.brojReci > 1 ? ` · ${u.brojReci} runde` : ''}</div>
    <h1>Gde je u telu?</h1>
    <p>Pojaviće se crtež – <b>unutrašnji organi</b>, <b>kostur</b> ili <b>ćelija</b> – i tri zadata dela (organ, žlezda, kost ili organela).
      <b>Dodirni redom</b> mesto svakog od njih. Pogodak donosi 400 poena, a promašaj sve manje što je dalje.</p>
    <p class="sitno">Pazi: čovek na slici gleda u tebe, kao u ogledalu – njegova leva strana (srce, slezina) je na tvojoj desnoj.</p>
  </div>`;
  Zvuk.efekat('bubanj');
  dugmeDalje('Kreni! ➜');
}
function anTacka(svg, x, y, boja, oznaka, klasa = '') {
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('class', 'an-pin ' + klasa);
  g.innerHTML = `<circle cx="${x}" cy="${y}" r="${oznaka ? 6 : 3.5}" style="fill:${boja}"/>${oznaka ? `<text x="${x}" y="${y + 2.6}" text-anchor="middle">${esc(oznaka)}</text>` : ''}`;
  svg.appendChild(g);
}
function ekranTelo(nov, staro) {
  const X = V.telo;
  const otkriveno = V.faza === 'telo-otkrivanje';
  const igram = !TV && !!igrac(V.ja);
  const S = Anatomija.SCENE[X.scena];
  if (nov) {
    anPoslato = [...(X.moj || [])];
    app.innerHTML = `
      <div class="traka"><span class="znacka">${S.ikona} Gde je u telu?${X.ukupno > 1 ? ` · ${X.rb}/${X.ukupno}` : ''}</span><span class="razmak"></span><span class="sekunde"></span></div>
      <div class="tajmer"><i></i></div>
      <div class="an-zadatak" id="an-zadatak"></div>
      <div class="an-polje an-polje-${X.scena}" id="an-polje">${Anatomija.svg(X.scena)}</div>
      <div id="an-objasnjenje"></div>
      <div id="sredina"></div>`;
    if (!otkriveno) {
      tajmer(X.pocetak, X.trajanje);
      const svg = $('#an-polje svg');
      anPoslato.forEach(([x, y], i) => anTacka(svg, x, y, igrac(V.ja)?.boja || '#fff', String(i + 1)));
      if (igram) {
        const on = (e) => {
          e.preventDefault();
          if (V.faza !== 'telo' || anPoslato.length >= X.delovi.length) return;
          const pt = svg.createSVGPoint();
          pt.x = e.clientX; pt.y = e.clientY;
          const ctm = svg.getScreenCTM();
          if (!ctm) return;
          const q = pt.matrixTransform(ctm.inverse());
          const x = Math.round(Math.max(0, Math.min(S.w, q.x)) * 10) / 10, y = Math.round(Math.max(0, Math.min(S.h, q.y)) * 10) / 10;
          anPoslato.push([x, y]);
          Zvuk.efekat('klik');
          anTacka(svg, x, y, igrac(V.ja)?.boja || '#fff', String(anPoslato.length));
          akcija('dodir', { x, y });
          anZadatak();
        };
        svg.addEventListener('pointerdown', on);
        ciscenje.push(() => svg.removeEventListener('pointerdown', on));
      }
    }
  }
  if (!otkriveno) {
    anZadatak();
    stanjePredaje(X.predali, anPoslato.length >= X.delovi.length, 'pronašlo');
    donjaTraka('');
    return;
  }
  if (nov || staro?.faza !== 'telo-otkrivanje') otkrivanjeTela();
}
function anZadatak() {
  const X = V.telo;
  const z = $('#an-zadatak');
  if (!z) return;
  const igram = !TV && !!igrac(V.ja);
  const n = anPoslato.length;
  const ime = (id) => esc(Anatomija.deo(X.scena, id)?.ime || id);
  const h = !igram || n >= X.delovi.length
    ? `<div class="an-spisak">${X.delovi.map((id, i) => `<span class="cip">${i + 1}. ${ime(id)}</span>`).join('')}</div>`
    : `<div class="an-trazi">Dodirni: <b>${ime(X.delovi[n])}</b> <span class="sitno">(${n + 1}/${X.delovi.length})</span></div>
       <div class="an-spisak">${X.delovi.map((id, i) => `<span class="cip ${i < n ? 'gotov' : i === n ? 'sad' : ''}">${i + 1}. ${ime(id)}</span>`).join('')}</div>`;
  postaviHTML(z, h);
}
function otkrivanjeTela() {
  zaustaviTajmer();
  donjaTraka('');
  const X = V.telo;
  const svg = $('#an-polje svg');
  svg.querySelectorAll('.an-pin').forEach((x) => x.remove());
  // istaknuti delovi + broj
  X.delovi.forEach((id, i) => {
    svg.insertAdjacentHTML('beforeend', Anatomija.istakni(X.scena, id));
    const [x, y] = Anatomija.centar(Anatomija.deo(X.scena, id));
    anTacka(svg, x, y, '#ffc93c', String(i + 1), 'tacan');
  });
  // tuđi dodiri sitno, moji sa brojevima
  for (const x of V.igraci) if (x.id !== V.ja) for (const t of X.izbori[x.id] || []) anTacka(svg, t[0], t[1], x.boja, '', 'tudji');
  const ja_ = igrac(V.ja);
  (X.izbori[V.ja] || []).forEach((t, i) => anTacka(svg, t[0], t[1], ja_?.boja || '#fff', String(i + 1), 'moj'));
  const moj = V.dobitak[V.ja];
  const rez = mojDobitak('Nisi ništa dodirnuo 😕');
  $('#an-zadatak').innerHTML = rez;
  delete $('#an-zadatak').dataset.h;
  $('#an-objasnjenje').innerHTML = X.delovi.map((id, i) => {
    const D = Anatomija.deo(X.scena, id);
    const m = moj?.po?.[i];
    return `<div class="kartica an-deo-k" style="animation-delay:${0.2 + i * 0.3}s"><h3><span class="vp-broj">${i + 1}</span> ${esc(D.ime)}</h3>
      ${m && !TV ? `<div class="vp-moj">${m.d == null ? 'Nisi stigao' : m.d === 0 ? 'Pogodak!' : `promašaj ${Anatomija.procenat(X.scena, m.d) || '<1'}% crteža`} · <span class="plus">+${m.poeni}</span>${m.oznaka && m.d !== 0 ? ` · ${esc(m.oznaka)}` : ''}</div>` : ''}
      <p>${esc(D.opis)}</p></div>`;
  }).join('');
  $('#sredina').innerHTML = listaDobitaka((x, d) => (d.po || []).map((b, i) => `${i + 1}: ${b.d === 0 ? '🎯' : b.d == null ? '—' : '+' + b.poeni}`).join(' · '));
  delete $('#sredina').dataset.h;
  dugmeDalje(X.rb === X.ukupno ? 'Rang lista ➜' : 'Sledeći crtež ➜');
}

// ───────────────────────── bonus „Lovac na greške“ (public/greske.js) ─────────────────────────
let grOznake = [];
function uvodGresaka(u) {
  app.innerHTML = `<div class="uvod">
    <div class="veliki">🔍</div>
    <div class="sitno">Krug ${u.broj} · bonus${u.brojReci > 1 ? ` · ${u.brojReci} runde` : ''}</div>
    <h1>Lovac na greške</h1>
    <p>U svakoj od <b>tri rečenice</b> krije se jedna do tri <b>pravopisne greške</b> – „ne“ uz glagole, č i ć, velika slova, „li“, futur…
      Dodirni pogrešne reči (uz rečenicu piše koliko grešaka ima). Pronađena greška +100, dodirnuta tačna reč −50, sve bez greške +200.
      Na kraju sledi ispravka i pravilo iz Pravopisa.</p>
  </div>`;
  Zvuk.efekat('bubanj');
  dugmeDalje('Kreni! ➜');
}
// reči rečenice preslovljene odjednom (u ćirilici „U“ na početku rečenice nije oznaka) – zato data-lat na svakoj reči
const grReci = (reci) => (PISMO === 'cirilica' ? tr(reci.join(' ')).split(' ') : reci);
const grBrojGresaka = (n) => `${n} ${n === 1 ? 'greška' : 'greške'}`;
function ekranGreske(nov, staro) {
  const X = V.greske;
  const otkriveno = V.faza === 'greske-otkrivanje';
  const igram = !TV && !!igrac(V.ja);
  if (nov) {
    grOznake = X.moj ? X.moj.map((o) => [...o]) : X.recenice.map(() => []);
    app.innerHTML = `
      <div class="traka"><span class="znacka">🔍 Lovac na greške${X.ukupno > 1 ? ` · ${X.rb}/${X.ukupno}` : ''}</span><span class="razmak"></span><span class="sekunde"></span></div>
      <div class="tajmer"><i></i></div>
      <div id="gr-polje"></div>
      <div id="sredina"></div>`;
    if (!otkriveno) { tajmer(X.pocetak, X.trajanje); grPanel(igram); }
  }
  if (!otkriveno) {
    if (!nov && X.moj && !$('#gr-polje').dataset.predato) grPanel(igram);
    stanjePredaje(X.predali, !!X.moj, 'poslalo');
    if (igram && !X.moj) {
      const d = donjaTraka('<button class="dugme zeleno" id="gr-posalji">Pošalji ✓</button>');
      $('#gr-posalji', d).onclick = () => { Zvuk.efekat('tacno'); akcija('greske', { oznake: grOznake }); donjaTraka(''); };
    } else donjaTraka('');
    return;
  }
  if (nov || staro?.faza !== 'greske-otkrivanje') otkrivanjeGresaka();
}
function grPanel(igram) {
  const X = V.greske;
  const p = $('#gr-polje');
  const zakljucano = !igram || !!X.moj;
  if (X.moj) p.dataset.predato = '1';
  p.innerHTML = X.recenice.map((r, i) => `<div class="kartica gr-recenica">
      <div class="gr-zaglavlje"><span class="vp-broj">${i + 1}</span><span class="sitno">${grBrojGresaka(r.broj)}</span><span class="sitno gr-brojac" id="gr-n${i}"></span></div>
      <div class="gr-reci">${grReci(r.reci).map((w, j) => `<button class="gr-rec ${grOznake[i].includes(j) ? 'oznacena' : ''}" data-i="${i}" data-j="${j}" data-lat ${zakljucano ? 'disabled' : ''}>${esc(w)}</button>`).join('')}</div>
    </div>`).join('');
  const brojac = () => X.recenice.forEach((r, i) => { const el = $('#gr-n' + i); if (el && !zakljucano) el.textContent = `označeno ${grOznake[i].length}/${r.broj}`; });
  brojac();
  if (zakljucano) return;
  p.querySelectorAll('.gr-rec').forEach((b) => (b.onclick = () => {
    const i = +b.dataset.i, j = +b.dataset.j;
    const o = grOznake[i];
    if (o.includes(j)) o.splice(o.indexOf(j), 1);
    else {
      // najviše onoliko oznaka koliko ima grešaka – najstarija oznaka ustupa mesto novoj
      if (o.length >= X.recenice[i].broj) {
        const stara = o.shift();
        p.querySelector(`.gr-rec[data-i="${i}"][data-j="${stara}"]`)?.classList.remove('oznacena');
      }
      o.push(j);
    }
    b.classList.toggle('oznacena', o.includes(j));
    Zvuk.efekat('klik');
    brojac();
  }));
}
function otkrivanjeGresaka() {
  zaustaviTajmer();
  donjaTraka('');
  const X = V.greske;
  const moje = X.izbori[V.ja];
  const rez = mojDobitak('Nisi poslao odgovor 😕');
  const t = (w) => (PISMO === 'cirilica' ? tr(w) : w);
  $('#gr-polje').innerHTML = rez + X.recenice.map((r, i) => {
    const oznaceno = new Set(moje?.[i] || []);
    const prikaz = grReci(r.reci);
    const html = [];
    for (let j = 0; j < r.reci.length; j++) {
      const gi = r.greske.findIndex((x) => x.reci[0] === j);
      if (gi >= 0) {
        // cela greška (može biti više reči) kao jedan blok: precrtano pogrešno → tačno
        const x = r.greske[gi];
        const nadjena = x.reci.some((k) => oznaceno.has(k));
        const kraj = x.reci[x.reci.length - 1];
        html.push(`<span class="gr-ispravka ${moje ? (nadjena ? 'nadjena' : 'propustena') : ''}" data-lat><s>${esc(prikaz.slice(j, kraj + 1).join(' '))}</s> <b>${esc(t(x.tacno))}</b></span>`);
        j = kraj;
      } else html.push(`<span class="gr-obicna ${oznaceno.has(j) ? 'greskom' : ''}" data-lat>${esc(prikaz[j])}</span>`);
    }
    const b = moje ? Greske.bodovi(r, moje[i]) : null;
    return `<div class="kartica gr-recenica otkr" style="animation-delay:${0.2 + i * 0.3}s">
      <div class="gr-zaglavlje"><span class="vp-broj">${i + 1}</span>${b ? `<span class="sitno">pronađeno ${b.nadjeno}/${b.ukupno}${b.greskom.length ? ` · ${b.greskom.length} tačn${b.greskom.length === 1 ? 'a reč' : 'e reči'} označen${b.greskom.length === 1 ? 'a' : 'e'}` : ''}</span><span class="plus">+${b.poeni}</span>` : ''}</div>
      <div class="gr-reci">${html.join(' ')}</div>
      ${r.greske.map((x) => `<div class="gr-pravilo"><b data-lat>${esc(t(x.pogresno))} → ${esc(t(x.tacno))}</b> – ${esc(x.napomena || X.pravila[x.pravilo] || '')}</div>`).join('')}
    </div>`;
  }).join('');
  $('#sredina').innerHTML = listaDobitaka((x, d) => `pronašao ${d.nadjeno}/${d.ukupno}${d.promasaja ? ` · ${d.promasaja} pogrešno` : ''}`);
  delete $('#sredina').dataset.h;
  dugmeDalje(X.rb === X.ukupno ? 'Rang lista ➜' : 'Sledeće rečenice ➜');
}

// ───────────────────────── bonus „Poređaj!“ (public/poredaj.js) ─────────────────────────
let prRed = []; // moj raspored (indeksi stavki odozgo nadole)
let prNacrt = null; // tajmer slanja nacrta
function uvodPoredaj(u) {
  app.innerHTML = `<div class="uvod">
    <div class="veliki">↕️</div>
    <div class="sitno">Krug ${u.broj} · bonus${u.brojReci > 1 ? ` · ${u.brojReci} runde` : ''}</div>
    <h1>Poređaj!</h1>
    <p>Stiže <b>pet stavki</b> – države, planine, planete, životinje, stadioni… – i zadatak: poređaj ih po broju stanovnika, visini, prečniku, brzini.
      <b>Prevuci</b> stavke (ili koristi strelice ▲▼) u tačan redosled i pošalji.
      Boduje se svaki par u dobrom redosledu (50 poena po paru, ima ih 10), pa i delimično tačan redosled donosi poene. Ceo tačan +150!</p>
  </div>`;
  Zvuk.efekat('bubanj');
  dugmeDalje('Kreni! ➜');
}
const prSlika = (s) => (s.slika ? `<img src="${esc(s.slika)}" alt="" loading="lazy" onerror="this.remove()">` : '');
function ekranPoredaj(nov, staro) {
  const X = V.poredaj;
  const otkriveno = V.faza === 'poredaj-otkrivanje';
  const igram = !TV && !!igrac(V.ja);
  if (nov) {
    prRed = [...(X.moj || X.nacrt || X.stavke.map((_, i) => i))];
    app.innerHTML = `
      <div class="traka"><span class="znacka">↕️ Poređaj!${X.ukupno > 1 ? ` · ${X.rb}/${X.ukupno}` : ''}</span><span class="razmak"></span><span class="sekunde"></span></div>
      <div class="tajmer"><i></i></div>
      <div class="pr-tema"><span class="pr-ikona">${esc(X.tema.ikona)}</span><h2>${esc(X.tema.naziv)}</h2></div>
      <div id="pr-polje"></div>
      <div id="sredina"></div>`;
    if (!otkriveno) { tajmer(X.pocetak, X.trajanje); prPanel(igram); }
  }
  if (!otkriveno) {
    if (!nov && X.moj && !$('#pr-polje').dataset.predato) prPanel(igram);
    stanjePredaje(X.predali, !!X.moj, 'poslalo');
    if (igram && !X.moj) {
      const d = donjaTraka('<button class="dugme zeleno" id="pr-posalji">Pošalji redosled ✓</button>');
      $('#pr-posalji', d).onclick = () => { clearTimeout(prNacrt); Zvuk.efekat('tacno'); akcija('poredak', { red: prRed, konacno: true }); donjaTraka(''); };
    } else donjaTraka('');
    return;
  }
  if (nov || staro?.faza !== 'poredaj-otkrivanje') otkrivanjePoredaj();
}
function prPanel(igram) {
  const X = V.poredaj;
  const p = $('#pr-polje');
  const zakljucano = !igram || !!X.moj;
  if (X.moj) p.dataset.predato = '1';
  p.innerHTML = `<div class="pr-kraj">▲ ${esc(X.tema.gore)}</div>
    <div class="pr-lista ${zakljucano ? 'zakljucano' : ''}">${prRed.map((i) => {
      const s = X.stavke[i];
      return `<div class="pr-stavka" data-i="${i}"><span class="pr-mesto"></span><span class="pr-slika">${prSlika(s)}</span><b class="pr-ime">${esc(naziv(s.ime))}</b>
        ${zakljucano ? '' : '<span class="pr-strelice"><button class="dugme" data-k="-1" aria-label="gore">▲</button><button class="dugme" data-k="1" aria-label="dole">▼</button></span>'}</div>`;
    }).join('')}</div>
    <div class="pr-kraj">▼ ${esc(X.tema.dole)}</div>`;
  const lista = $('.pr-lista', p);
  const osvezi = () => {
    prRed = [...lista.children].map((c) => +c.dataset.i);
    [...lista.children].forEach((c, k) => ($('.pr-mesto', c).textContent = k + 1));
  };
  osvezi();
  if (zakljucano) return;
  // nacrt se šalje serveru (bez osvežavanja ostalih) – boduje se i ako igrač ne stigne da pritisne „Pošalji“
  const nacrt = () => { clearTimeout(prNacrt); prNacrt = setTimeout(() => { if (V?.faza === 'poredaj' && !V.poredaj.moj) akcija('poredak', { red: prRed }); }, 400); };
  const razmak = () => parseFloat(getComputedStyle(lista).rowGap) || 0;
  for (const el of lista.children) {
    el.querySelectorAll('.pr-strelice button').forEach((b) => (b.onclick = () => {
      const k = +b.dataset.k;
      const sused = k < 0 ? el.previousElementSibling : el.nextElementSibling;
      if (!sused) return;
      Zvuk.efekat('klik');
      if (k < 0) lista.insertBefore(el, sused); else lista.insertBefore(sused, el);
      el.classList.remove('pomeren'); void el.offsetWidth; el.classList.add('pomeren');
      osvezi(); nacrt();
    }));
    // prevlačenje: kad središte stavke pređe preko suseda, zamene mesta u DOM-u (pomak se koriguje za visinu suseda)
    let vuce = null;
    el.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      vuce = { y0: e.clientY };
      el.classList.add('vuce');
    });
    el.addEventListener('pointermove', (e) => {
      if (!vuce) return;
      let dy = e.clientY - vuce.y0;
      const pret = el.previousElementSibling, sled = el.nextElementSibling;
      if (sled && dy > (sled.offsetHeight + razmak()) / 2) { lista.insertBefore(sled, el); vuce.y0 += sled.offsetHeight + razmak(); Zvuk.efekat('klik'); osvezi(); }
      else if (pret && dy < -(pret.offsetHeight + razmak()) / 2) { lista.insertBefore(el, pret); vuce.y0 -= pret.offsetHeight + razmak(); Zvuk.efekat('klik'); osvezi(); }
      dy = e.clientY - vuce.y0;
      el.style.transform = `translateY(${dy}px)`;
    });
    const pusti = () => {
      if (!vuce) return;
      vuce = null;
      el.style.transform = '';
      el.classList.remove('vuce');
      osvezi(); nacrt();
    };
    el.addEventListener('pointerup', pusti);
    el.addEventListener('pointercancel', pusti);
  }
}
function otkrivanjePoredaj() {
  zaustaviTajmer();
  donjaTraka('');
  clearTimeout(prNacrt);
  const X = V.poredaj;
  const moj = X.izbori[V.ja];
  const d = V.dobitak[V.ja];
  const rez = mojDobitak('Nisi poređao stavke 😕');
  $('#pr-polje').innerHTML = `${rez}${moj && d && !d.bez ? `<div class="sitno centar pr-parovi">U dobrom redosledu: <b>${d.dobro} od ${d.ukupno}</b> parova</div>` : ''}
    <div class="pr-kraj">▲ ${esc(X.tema.gore)}</div>
    <div class="pr-lista otkr">${X.tacno.map((i, k) => {
      const s = X.stavke[i];
      const moje = moj ? moj.indexOf(i) : -1;
      const tudji = V.igraci.length > 1 ? V.igraci.filter((x) => X.izbori[x.id]?.indexOf(i) === k).length : 0;
      return `<div class="pr-stavka ${moje < 0 ? '' : moje === k ? 'pogodak' : 'promasaj'}" style="animation-delay:${0.15 + k * 0.25}s">
        <span class="pr-mesto">${k + 1}</span><span class="pr-slika">${prSlika(s)}</span>
        <div class="pr-tekst"><b class="pr-ime">${esc(naziv(s.ime))}</b>
          <div class="pr-vrednost">${esc(Poredaj.vrednost(s.v, X.tema.jed))}${s.kako ? ` <span class="sitno">(${esc(naziv(s.kako))})</span>` : ''}</div>
          ${s.opis ? `<div class="sitno">${esc(naziv(s.opis))}</div>` : ''}</div>
        <span class="pr-moje">${moje < 0 ? '' : moje === k ? '✓' : `ti: ${moje + 1}.`}${tudji ? `<small>${tudji}× na mestu</small>` : ''}</span></div>`;
    }).join('')}</div>
    <div class="pr-kraj">▼ ${esc(X.tema.dole)}</div>`;
  $('#sredina').innerHTML = listaDobitaka((x, dd) => `${dd.dobro}/${dd.ukupno} parova`);
  delete $('#sredina').dataset.h;
  dugmeDalje(X.rb === X.ukupno ? 'Rang lista ➜' : 'Sledeće ređanje ➜');
}

// ───────────────────────── bonus „Detalj“ (public/detalj.js) ─────────────────────────
let dtIzbor = null; // moj odgovor (lokalno, pre potvrde servera)
function uvodDetalja(u) {
  app.innerHTML = `<div class="uvod">
    <div class="veliki">🔎</div>
    <div class="sitno">Krug ${u.broj} · bonus${u.brojReci > 1 ? ` · ${u.brojReci} runde` : ''}</div>
    <h1>Detalj</h1>
    <p>Pojavljuje se <b>jako uvećan isečak</b> slike – umetničke slike, freske, građevine ili životinje – i polako se odzumira.
      Izaberi jedan od četiri odgovora <b>kad god hoćeš</b>: što ranije pogodiš, više poena (do ${Detalj.MAX}), a na celoj slici još ${Detalj.MIN}.
      Pazi – imaš samo jedan pokušaj: pogrešan odgovor te isključuje iz runde. Najbrži tačan +${Detalj.NAJBRZI}!</p>
  </div>`;
  Zvuk.efekat('bubanj');
  dugmeDalje('Kreni! ➜');
}
function ekranDetalj(nov, staro) {
  const X = V.detalj;
  const otkriveno = V.faza === 'detalj-otkrivanje';
  const igram = !TV && !!igrac(V.ja);
  if (nov) {
    dtIzbor = X.moj;
    app.innerHTML = `
      <div class="traka"><span class="znacka">${esc(X.kat.ikona)} Detalj${X.ukupno > 1 ? ` · ${X.rb}/${X.ukupno}` : ''}</span><span class="razmak"></span><span class="sekunde"></span></div>
      <div class="tajmer"><i></i></div>
      <h2 class="dt-pitanje" id="dt-pitanje"></h2>
      <div class="dt-okvir" id="dt-okvir"><div class="dt-scena"><img alt="" draggable="false"></div><div class="dt-poruka"></div><div class="dt-vrednost"></div></div>
      <div class="dt-zasluge" id="dt-zasluge"></div>
      <div class="odgovori" id="dt-odgovori"></div>
      <div id="dt-info"></div>
      <div id="sredina"></div>`;
  }
  dtSlika();
  $('#dt-pitanje').textContent = X.kat.pitanje;
  const odg = $('#dt-odgovori');
  const h = X.odgovori.map((o) => o).join('|') + (otkriveno ? '#' : '');
  if (odg.dataset.h !== h) {
    odg.dataset.h = h;
    odg.innerHTML = X.odgovori.map((o, i) => `<button class="odg" data-i="${i}" data-slovo="${slovaOdg()[i]}">${esc(naziv(o))}<span class="glasovi"></span></button>`).join('');
    odg.querySelectorAll('.odg').forEach((b) => (b.onclick = () => {
      const D = V.detalj;
      if (TV || !igram || V.faza !== 'detalj' || !D.spremno || dtIzbor != null || sada() < D.pocetak) return;
      dtIzbor = +b.dataset.i;
      Zvuk.efekat('klik');
      akcija('detalj', { izbor: dtIzbor });
      dtOdgovori();
    }));
  }
  dtOdgovori();
  if (!otkriveno) {
    if (X.spremno && !$('#dt-okvir').dataset.krenulo) { $('#dt-okvir').dataset.krenulo = '1'; tajmer(X.pocetak, X.trajanje); dtAnimacija(); }
    if (!X.spremno) postaviHTML($('.dt-poruka'), '<span>Učitavam sliku<span class="tackice"></span></span>');
    stanjePredaje(X.predali, dtIzbor != null, 'odgovorilo');
    donjaTraka('');
    return;
  }
  if (nov || staro?.faza !== 'detalj-otkrivanje') otkrivanjeDetalja();
}
// slika i okvir (ista slika se ne učitava ponovo; posle neuspelog preuzimanja server bira drugu)
function dtSlika() {
  const X = V.detalj;
  const img = $('#dt-okvir img');
  if (img.dataset.src === X.slika) return;
  img.dataset.src = X.slika;
  delete $('#dt-okvir').dataset.krenulo;
  const ok = Detalj.okvir(X.w, X.h);
  // okvir u odnosu slike, ne viši od pola ekrana (na TV-u ispod moraju stati i odgovori)
  $('#dt-okvir').style.aspectRatio = ok.odnos;
  $('#dt-okvir').style.width = `min(100%, calc(${TV ? 48 : 52}vh * ${ok.odnos.toFixed(3)}))`;
  Object.assign(img.style, { left: ok.slika.x * 100 + '%', top: ok.slika.y * 100 + '%', width: ok.slika.w * 100 + '%', height: ok.slika.h * 100 + '%' });
  img.style.opacity = 0;
  // slika se učitava čim je server ima (spremno) – do tada adresa ne postoji
  if (X.spremno || V.faza === 'detalj-otkrivanje') img.src = X.slika; else delete img.dataset.src;
}
function dtOdgovori() {
  const X = V.detalj;
  const odg = $('#dt-odgovori');
  const igram = !TV && !!igrac(V.ja);
  odg.classList.toggle('zakljucano', dtIzbor != null || !igram);
  odg.querySelectorAll('.odg').forEach((b, i) => b.classList.toggle('izabran', i === dtIzbor));
  if (V.faza === 'detalj' && dtIzbor != null && igram) postaviHTML($('.dt-vrednost'), '<span>Odgovor je zaključan 🔒</span>');
}
function dtAnimacija() {
  const scena = $('.dt-scena'), img = $('#dt-okvir img'), poruka = $('.dt-poruka'), vrednost = $('.dt-vrednost');
  let radi = true;
  ciscenje.push(() => (radi = false));
  const tik = () => {
    if (!radi || V?.faza !== 'detalj' || !$('#dt-okvir')?.contains(scena)) return;
    const X = V.detalj;
    const ok = Detalj.okvir(X.w, X.h);
    const t = sada() - X.pocetak;
    scena.style.transform = Detalj.pogled(Detalj.zum(t, X.zum), X.zum, X.tacka, ok);
    // do početka (dok telefoni učitavaju sliku) – odbrojavanje, slika je skrivena
    // okvir se piše samo kad se tekst promeni (60 puta u sekundi bi inače parsiralo HTML i okidalo preslovljavanje)
    if (t < 0) { img.style.opacity = 0; postaviHTML(poruka, `<span class="dt-broj">${Math.ceil(-t / 1000)}</span>`); }
    else {
      const ucitana = !!(img.complete && img.naturalWidth);
      if (ucitana && img.style.opacity !== '1') img.style.opacity = 1;
      postaviHTML(poruka, ucitana ? '' : '<span>Učitavam sliku<span class="tackice"></span></span>');
      if (dtIzbor == null && !TV && igrac(V.ja)) postaviHTML(vrednost, `<span>+${Detalj.bodovi(t)}</span>`);
      if (TV) postaviHTML(vrednost, `<span>${Math.max(0, Math.ceil((Detalj.ZUM - t) / 1000))} s</span>`);
    }
    requestAnimationFrame(tik);
  };
  requestAnimationFrame(tik);
}
function otkrivanjeDetalja() {
  zaustaviTajmer();
  donjaTraka('');
  const X = V.detalj;
  const img = $('#dt-okvir img');
  const scena = $('.dt-scena');
  postaviHTML($('.dt-poruka'), '');
  postaviHTML($('.dt-vrednost'), '');
  if (X.greska) {
    $('#dt-info').innerHTML = '<div class="kartica centar">Slika nije mogla da se preuzme (možda server nema internet). Idemo dalje!</div>';
    $('#dt-okvir').hidden = true;
    dugmeDalje(X.rb === X.ukupno ? 'Rang lista ➜' : 'Sledeći detalj ➜');
    return;
  }
  // cela slika (glatko odzumiranje do kraja)
  const ok = Detalj.okvir(X.w, X.h);
  scena.classList.add('kraj');
  scena.style.transform = Detalj.pogled(1, X.zum, X.tacka, ok);
  img.style.opacity = 1;
  const I = X.info;
  // ko je šta odgovorio (i za koliko sekundi)
  $('#dt-odgovori').classList.add('otkriveno');
  $('#dt-odgovori').querySelectorAll('.odg').forEach((b, i) => {
    b.classList.toggle('tacan', i === X.tacan);
    const ko = Object.entries(X.izbori).filter(([, o]) => o.izbor === i).map(([id]) => igrac(id)).filter(Boolean);
    $('.glasovi', b).innerHTML = mnogo() ? (ko.length ? `<b class="jos">${ko.length}</b>` : '') : ko.map((x) => av(x.avatar)).join('');
  });
  const moj = V.dobitak[V.ja];
  let rez = '';
  if (moj && !TV) {
    Zvuk.efekat(moj.bez || !moj.poeni ? 'netacno' : 'tacno');
    if (/Orlovsko/.test(moj.oznaka || '')) konfete(80);
    rez = `<div class="rezultat ${moj.bez || !moj.poeni ? 'lose' : 'dobro'}">${moj.bez ? 'Nisi odgovorio 😕' : !moj.poeni ? 'Pogrešno 😕' : `+${moj.poeni + moj.bonus} · za ${Poredaj.broj(moj.ms / 1000, 1)} s${moj.oznaka ? ' · ' + esc(moj.oznaka) : ''}`}</div>`;
  }
  const naslov = I.naslov ? `${esc(naziv(I.naslov))} <span class="sitno">– ${esc(naziv(I.ime))}</span>` : esc(naziv(I.ime));
  const commons = `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(I.commons.replace(/ /g, '_'))}`;
  $('#dt-zasluge').innerHTML = `<a href="${esc(commons)}" target="_blank" rel="noopener" data-lat>📷 ${esc(I.autorSlike || 'Wikimedia Commons')}${I.licenca ? ' · ' + esc(I.licenca) : ''}</a>`;
  $('#dt-info').innerHTML = `${rez}<div class="kartica dt-opis"><h3>✅ ${naslov}</h3>
      ${I.autor ? `<div><b>${esc(naziv(I.autor))}</b>${I.godina ? `, ${esc(I.godina < 0 ? -I.godina + '. p. n. e.' : I.godina + '.')}` : ''}</div>` : ''}
      ${I.opis ? `<p>${esc(naziv(I.opis))}</p>` : ''}
      ${I.clanak ? `<a href="${vikiLink(I.clanak)}" target="_blank" rel="noopener">Vikipedija ↗</a>` : ''}</div>`;
  $('#sredina').innerHTML = listaDobitaka((x, d) => (d.tacno ? `tačno za ${Poredaj.broj(d.ms / 1000, 1)} s` : 'pogrešno'));
  delete $('#sredina').dataset.h;
  dugmeDalje(X.rb === X.ukupno ? 'Rang lista ➜' : 'Sledeći detalj ➜');
}

// ───────────────────────── bonus „Napucani iks oks“ (public/xo.js) ─────────────────────────
const XO_BOJA = { X: '#ff6b81', O: '#5cc8ff' };
const xoZnak = (s) => (s === 'X' ? '✕' : s === 'O' ? '◯' : '');
const xoZnakHTML = (s) => `<b class="xo-z" style="color:${XO_BOJA[s]}">${xoZnak(s)}</b>`;
const xoOsoba = (id) => (id === 'ai' ? { id: 'ai', ime: 'Robot', avatar: '🤖', boja: '#b2bec3' } : igrac(id) || { id, ime: 'Igrač', avatar: '👤', boja: '#888' });
const xoMoja = () => (TV || !V?.xo ? null : V.xo.igre.find((g) => g.x === V.ja || g.o === V.ja) || null);

const XO_MESTA = ['gore levo', 'gore u sredini', 'gore desno', 'levo u sredini', 'u sredini', 'desno u sredini', 'dole levo', 'dole u sredini', 'dole desno'];
// tabla kao SVG: o = { biram (slobodna polja se dodiruju), cilj (tabla u kojoj se igra; null = bilo koja, undefined = ne prikazuje se),
// poslednje (indeks), linija (pobednička linija tabli), istakni: { i, s }, strelica: [polje, tabla], mini }
function xoSvg(polja, o = {}) {
  const t = XO.table(polja);
  const K = 10, T = 33; // ćelija 10, mala tabla 30 + razmak 3
  const poz = (i) => { const k = Math.floor(i / 9), c = i % 9; return [(k % 3) * T + (c % 3) * K, Math.floor(k / 3) * T + Math.floor(c / 3) * K]; };
  const znak = (s, x, y, v, kl = '') => (s === 'X'
    ? `<path class="${kl}" d="M${x + v * 0.27} ${y + v * 0.27}L${x + v * 0.73} ${y + v * 0.73}M${x + v * 0.73} ${y + v * 0.27}L${x + v * 0.27} ${y + v * 0.73}" stroke="${XO_BOJA.X}" stroke-width="${v * 0.14}" stroke-linecap="round" fill="none"/>`
    : `<circle class="${kl}" cx="${x + v / 2}" cy="${y + v / 2}" r="${v * 0.26}" stroke="${XO_BOJA.O}" stroke-width="${v * 0.13}" fill="none"/>`);
  let h = '';
  for (let k = 0; k < 9; k++) {
    const x = (k % 3) * T, y = Math.floor(k / 3) * T, w = t[k];
    h += `<rect x="${x}" y="${y}" width="30" height="30" rx="2" fill="${w === 'X' || w === 'O' ? XO_BOJA[w] + '24' : w === '=' ? '#ffffff05' : '#ffffff10'}"/>`;
    for (const j of [1, 2]) h += `<path d="M${x + j * K} ${y + 1.5}V${y + 28.5}M${x + 1.5} ${y + j * K}H${x + 28.5}" stroke="#ffffff38" stroke-width=".5"/>`;
  }
  for (let i = 0; i < 81; i++) {
    const [x, y] = poz(i), z = polja[i];
    if (z === 'X' || z === 'O') h += znak(z, x, y, K, i === o.poslednje ? 'xo-novo' : '');
    else if (o.biram && t[Math.floor(i / 9)] === '.' && (o.cilj == null || Math.floor(i / 9) === o.cilj)) h += `<rect class="xo-slobodno" data-i="${i}" x="${x + 0.7}" y="${y + 0.7}" width="8.6" height="8.6" rx="1.4"/>`;
    if (i === o.poslednje) h += `<rect x="${x + 0.5}" y="${y + 0.5}" width="9" height="9" rx="1.5" fill="none" stroke="#ffd166" stroke-width=".7"/>`;
  }
  if (o.istakni) {
    const [x, y] = poz(o.istakni.i);
    h += `<g class="xo-puls">${znak(o.istakni.s, x, y, K)}<rect x="${x + 0.5}" y="${y + 0.5}" width="9" height="9" rx="1.5" fill="none" stroke="#ffd166" stroke-width=".8"/></g>`;
  }
  for (let k = 0; k < 9; k++) if (t[k] === 'X' || t[k] === 'O') h += znak(t[k], (k % 3) * T, Math.floor(k / 3) * T, 30, 'xo-velik');
  // tabla u kojoj se igra sledeći potez (ili sve slobodne, kad je izbor slobodan)
  if (o.cilj !== undefined) {
    for (let k = 0; k < 9; k++) {
      if (o.cilj === null ? t[k] !== '.' : k !== o.cilj) continue;
      h += `<rect class="xo-cilj" x="${(k % 3) * T - 0.8}" y="${Math.floor(k / 3) * T - 0.8}" width="31.6" height="31.6" rx="2.5"/>`;
    }
  }
  if (o.strelica) {
    const [x1, y1] = poz(o.strelica[0]).map((v) => v + 5);
    const k = o.strelica[1], x2 = (k % 3) * T + 15, y2 = Math.floor(k / 3) * T + 15;
    const d = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / d, uy = (y2 - y1) / d;
    const kx = x2 - ux * 7, ky = y2 - uy * 7;
    h += `<path class="xo-strelica" d="M${x1 + ux * 4} ${y1 + uy * 4}L${kx} ${ky}M${kx - ux * 4 - uy * 3} ${ky - uy * 4 + ux * 3}L${kx} ${ky}L${kx - ux * 4 + uy * 3} ${ky - uy * 4 - ux * 3}"/>`;
  }
  if (o.linija) {
    const c = (k) => [(k % 3) * T + 15, Math.floor(k / 3) * T + 15];
    const [a, b] = [c(o.linija[0]), c(o.linija[2])];
    h += `<path class="xo-linija" d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="#ffd166" stroke-width="3" stroke-linecap="round"/>`;
  }
  return `<svg class="xo-tabla${o.mini ? ' xo-mala' : ''}${o.biram ? ' biram' : ''}" viewBox="-1.5 -1.5 98 98">${h}</svg>`;
}

// uvod: kratko uputstvo + slika (primer table pred pobedu)
function uvodXO(u) {
  // primer: ✕ je upravo odigrao gornje desno polje srednje table → ◯ mora da igra u gornjoj desnoj tabli
  const p = [...XO.PRAZNO];
  const stavi = (k, s, celije) => celije.forEach((c) => (p[k * 9 + c] = s));
  stavi(0, 'X', [0, 4, 8]); stavi(0, 'O', [1, 2]);
  stavi(4, 'X', [2, 6]); stavi(4, 'O', [4]);
  stavi(2, 'O', [4, 0]); stavi(2, 'X', [8]);
  stavi(8, 'X', [4]); stavi(8, 'O', [0]);
  stavi(6, 'O', [2]); stavi(1, 'X', [6]); stavi(3, 'O', [8]);
  const B = XO.BODOVI;
  app.innerHTML = `<div class="uvod xo-uvod">
    <div class="sitno">Krug ${u.broj} · bonus${u.brojReci > 1 ? ` · ${u.brojReci} partije` : ''}</div>
    <h1>Napucani iks oks</h1>
    <div class="xo-uvod-slika">${xoSvg(p.join(''), { poslednje: 38, cilj: 2, strelica: [38, 2] })}
      <div class="sitno">✕ je odigrao polje <b>gore desno</b> u srednjoj tabli → ◯ sada mora da igra u <b>gornjoj desnoj tabli</b>.</div></div>
    <ol class="xo-pravila">
      <li><span>👆</span><div>Igrate naizmenično. Prvi potez je bilo gde, a <b>polje na koje odigraš određuje tablu</b> u kojoj protivnik igra sledeći potez.</div></li>
      <li><span>🔓</span><div>Ako je ta tabla već osvojena ili puna, protivnik bira <b>bilo koju</b> slobodnu tablu.</div></li>
      <li><span class="xo-tri">✕✕✕</span><div>Tri u nizu na maloj tabli → ta <b>tabla je tvoja</b>.</div></li>
      <li><span>🏆</span><div>Tri osvojene table u nizu → <b>pobeda</b>! Ako vreme istekne, pobeđuje ko ima više tabli.</div></li>
      <li><span>👥</span><div>Parovi se prave sami, po rang listi; slabije rangirani igra prvi. Neparan igrač igra protiv 🤖.</div></li>
    </ol>
    <div class="sitno">${B.tabla} poena za svaku osvojenu tablu · ${B.pobeda} za pobedu · ${B.nereseno} za nerešeno · ${Math.round(XO.POTEZ / 1000)} s za potez</div>
  </div>`;
  Zvuk.efekat('bubanj');
  dugmeDalje('Kreni! ➜');
}

let xoVideo = null; // poslednji događaj moje partije koji je već odsviran
let xoPoslato = false; // odgovor/polje poslato – dugmad zaključana dok server ne odgovori
function ekranXO(nov, staro) {
  const X = V.xo;
  const otkriveno = V.faza === 'xo-otkrivanje';
  const moja = xoMoja();
  if (nov) {
    xoVideo = moja?.poslednji?.n ?? null;
    xoPoslato = false;
    app.innerHTML = `
      <div class="traka"><span class="znacka">#️⃣ Napucani iks oks${X.ukupno > 1 ? ` · ${X.rb}/${X.ukupno}` : ''}</span><span class="razmak"></span><span class="sekunde"></span></div>
      <div class="tajmer"><i></i></div>
      <div id="xo-moja"></div><div id="sredina"></div><div id="xo-ostale"></div>`;
    if (!otkriveno) {
      tajmer(X.pocetak, X.trajanje);
      const t = setInterval(xoRok, 200);
      ciscenje.push(() => clearInterval(t));
      $('#xo-moja').onclick = xoDodir;
    }
  }
  if (otkriveno) { if (nov || staro?.faza !== 'xo-otkrivanje') otkrivanjeXO(moja); return; }
  if (moja) xoCrtajMoju(moja);
  else if (nov && !TV) $('#xo-moja').innerHTML = '<div class="kartica sitno centar">Ušao si posle početka partije – gledaš kako igraju ostali.</div>';
  xoOstale(X.igre.filter((g) => g !== moja), !moja);
  donjaTraka('');
}

function xoCrtajMoju(g) {
  const s = g.x === V.ja ? 'X' : 'O', o = XO.drugi(s);
  const prot = xoOsoba(o === 'X' ? g.x : g.o);
  const st = XO.stanje(g.polja);
  const biram = g.na === s;
  const pos = g.poslednji;
  // zvuk samo za nov događaj
  if (pos && pos.n !== xoVideo) {
    xoVideo = pos.n;
    if (g.kraj) Zvuk.efekat(g.kraj.pobednik === s ? 'fanfare' : 'netacno');
    else if (pos.osvojena) Zvuk.efekat(pos.s === s ? 'fanfare' : 'netacno');
    else Zvuk.efekat('klik');
    if (g.kraj?.pobednik === s) konfete(150);
  }
  let status;
  if (g.kraj) status = g.kraj.pobednik === s ? '🏆 Pobeda! Čekamo ostale partije…' : g.kraj.pobednik === '=' ? '🤝 Nerešeno – čekamo ostale partije…' : `Pobeda: ${av(prot.avatar)} ${esc(prot.ime)} – čekamo ostale partije…`;
  else if (biram) status = g.cilj === null ? `👆 Tvoj potez ${xoZnakHTML(s)} – igraj u <b>bilo kojoj</b> slobodnoj tabli` : `👆 Tvoj potez ${xoZnakHTML(s)} – igraj u tabli <b>${XO_MESTA[g.cilj]}</b>`;
  else status = `${av(prot.avatar)} <b>${esc(prot.ime)}</b> je na potezu${g.cilj === null ? ' (bira bilo koju tablu)' : ` – tabla ${XO_MESTA[g.cilj]}`}…`;
  let vest = '';
  if (!g.kraj && pos?.osvojena) vest = pos.s === s ? '🎉 Tabla je tvoja!' : `Tablu osvaja ${esc(prot.ime)} ${xoZnakHTML(o)}`;
  else if (!g.kraj && pos?.isteklo) vest = pos.s === s ? '⌛ Isteklo vreme – polje je izabrano umesto tebe.' : `⌛ ${esc(prot.ime)}: isteklo vreme – polje je izabrano automatski.`;
  const html = `<div class="xo-glava">
      <span class="xo-strana ${g.na === s ? 'na-potezu' : ''}">${xoZnakHTML(s)} Ti</span>
      <span class="xo-rez" title="osvojene table">${st.broj[s]} : ${st.broj[o]}</span>
      <span class="xo-strana desno ${g.na === o ? 'na-potezu' : ''}">${av(prot.avatar)} ${esc(prot.ime)} ${xoZnakHTML(o)}</span></div>
    <div class="xo-status">${status}</div>
    ${vest ? `<div class="xo-vest ${pos?.isteklo && pos.s === s ? 'lose' : ''}">${vest}</div>` : ''}
    ${g.kraj ? '' : '<div class="xo-rok"><i></i></div>'}
    <div class="xo-polje">${xoSvg(g.polja, { biram, cilj: g.na ? g.cilj : undefined, poslednje: pos?.i ?? -1, linija: g.kraj?.linija })}</div>`;
  const el = $('#xo-moja');
  if (postaviHTML(el, html)) { xoPoslato = false; xoRok(); }
}

// dodir slobodnog polja u mojoj partiji
async function xoDodir(e) {
  if (V?.faza !== 'xo' || xoPoslato) return;
  const polje = e.target.closest('.xo-slobodno');
  if (!polje) return;
  xoPoslato = true;
  Zvuk.efekat('klik');
  polje.classList.add('izabrano');
  $('#xo-moja .xo-tabla')?.classList.remove('biram');
  const r = await akcija('xo', { polje: +polje.dataset.i });
  // nije prošlo (npr. vreme je baš isteklo) – ekran se crta iz novog stanja
  if (r.ok !== true) { xoPoslato = false; const el = $('#xo-moja'); if (el) delete el.dataset.h; if (V?.faza === 'xo') crtaj(); }
}

// traka vremena za potez u mojoj partiji
function xoRok() {
  const el = $('.xo-rok i');
  const g = xoMoja();
  if (!el || !g) return;
  const ost = g.na ? Math.max(0, g.rokPoteza - sada()) : 0;
  el.style.transform = `scaleX(${Math.min(1, ost / XO.POTEZ)})`;
  el.parentNode.classList.toggle('hitno', ost < 5000);
  el.parentNode.classList.toggle('tudji', g.na !== (g.x === V.ja ? 'X' : 'O'));
}

function xoKartica(g, otkriveno) {
  const st = XO.stanje(g.polja), a = xoOsoba(g.x), b = xoOsoba(g.o);
  const red = (x, s) => {
    const d = otkriveno && V.dobitak?.[x.id];
    return `<div class="xo-ig ${!g.kraj && g.na === s ? 'na-potezu' : ''} ${g.kraj?.pobednik === s ? 'pobednik' : ''}">${xoZnakHTML(s)}<span class="av">${av(x.avatar)}</span><span class="ime">${esc(x.ime)}</span>
      <b>${st.broj[s]}</b>${d ? `<span class="plus">+${d.poeni + d.bonus}</span>` : ''}</div>`;
  };
  const dno = g.kraj
    ? `<div class="sitno centar">${g.kraj.pobednik === '=' ? '🤝 Nerešeno' : `🏆 ${esc(xoOsoba(g.kraj.pobednik === 'X' ? g.x : g.o).ime)}${g.kraj.poBroju ? ' (više tabli)' : ''}`}</div>`
    : `<div class="sitno centar xo-mini-zad">na potezu: ${esc((g.na === 'X' ? a : b).ime)} ${xoZnakHTML(g.na)}</div>`;
  return `<div class="xo-kartica">${red(a, 'X')}${red(b, 'O')}${xoSvg(g.polja, { mini: true, cilj: g.na && g.cilj !== null ? g.cilj : undefined, linija: g.kraj?.linija, poslednje: g.poslednji?.i ?? -1 })}${dno}</div>`;
}

function xoOstale(lista, veliko, otkriveno) {
  const el = $('#xo-ostale');
  if (!el) return;
  const html = lista.length
    ? `${veliko ? '' : `<div class="sitno centar xo-naslov">${otkriveno ? 'Sve partije' : 'Ostale partije'}</div>`}<div class="xo-mreza ${veliko ? 'velika' : ''}">${lista.map((g) => xoKartica(g, otkriveno)).join('')}</div>`
    : '';
  postaviHTML(el, html);
}

function otkrivanjeXO(moja) {
  clearInterval(tikTajmer);
  zaustaviTajmer();
  const X = V.xo, B = XO.BODOVI;
  const d = V.dobitak?.[V.ja];
  let html = '';
  if (moja && d && !d.bez) {
    if (d.pobeda) { Zvuk.efekat('fanfare'); konfete(150); } else Zvuk.efekat(d.oznaka ? 'tacno' : 'netacno');
    html = `<div class="rezultat ${d.pobeda ? 'dobro' : d.oznaka ? 'delimicno' : 'lose'}">${d.pobeda ? '🏆 Pobeda' : d.oznaka ? '🤝 Nerešeno' : 'Ovog puta poraz'} · +${d.poeni + d.bonus}</div>
      <div class="sitno centar">${xoZnakHTML(d.s)} ${d.tabli} ${d.tabli === 1 ? 'tabla' : d.tabli >= 2 && d.tabli <= 4 ? 'table' : 'tabli'} (+${d.tabli * B.tabla})${d.bonus ? ` · ${esc(d.oznaka)} +${d.bonus}` : ''}</div>
      <div class="xo-polje">${xoSvg(moja.polja, { linija: moja.kraj?.linija })}</div>`;
  }
  const el = $('#xo-moja');
  el.innerHTML = html;
  el.onclick = null;
  delete el.dataset.h;
  const igrali = V.igraci.filter((x) => V.dobitak?.[x.id] && !V.dobitak[x.id].bez)
    .sort((a, b) => V.dobitak[b.id].poeni + V.dobitak[b.id].bonus - V.dobitak[a.id].poeni - V.dobitak[a.id].bonus);
  $('#sredina').innerHTML = igrali.length ? `<div class="kartica"><div class="lista-poena">${skratiListu(igrali, (x, i) => {
    const dd = V.dobitak[x.id];
    return `<div class="st ${x.id === V.ja ? 'ja' : ''}" style="animation-delay:${0.15 * Math.min(i, 8)}s">${mesto(i)}<span style="font-size:1.4em">${av(x.avatar)}</span><div style="min-width:0"><b>${esc(x.ime)}</b>
      <div class="sitno">${xoZnakHTML(dd.s)} ${dd.tabli} ${dd.tabli === 1 ? 'tabla' : dd.tabli >= 2 && dd.tabli <= 4 ? 'table' : 'tabli'}</div></div>
      <span class="p"><span class="plus">+${dd.poeni + dd.bonus}</span>${dd.oznaka ? `<div class="sitno">${esc(dd.oznaka)}</div>` : ''}</span></div>`;
  })}</div></div>` : '';
  xoOstale(X.igre.filter((g) => g !== moja), !moja, true);
  dugmeDalje(X.rb === X.ukupno ? 'Rang lista ➜' : 'Sledeća partija ➜');
}

// ───────────────────────── kraj ─────────────────────────
function ekranKraj(nov) {
  if (nov) {
    const R = V.konacno.map((r) => ({ ...igrac(r.id), poeni: r.poeni })).filter((x) => x.id);
    const [p1, p2, p3] = R;
    const stub = (x, m) => x ? `<div class="stub m${m}"><div class="lice">${av(x.avatar)}</div><div class="ime">${esc(x.ime)}</div><div class="poeni">${x.poeni}</div><div class="blok">${m}</div></div>` : '<div class="stub"></div>';
    app.innerHTML = `<h1 class="centar" style="animation:uskok .8s">${R.length > 1 ? '🎉 Pobednik!' : '🎉 Kraj igre!'}</h1>
      <div class="podijum">${stub(p2, 2)}${stub(p1, 1)}${stub(p3, 3)}</div>
      ${R.length > 3 ? `<div class="kartica"><div class="lista-poena">${skratiListu(R.slice(3), (x, i) => `<div class="st ${x.id === V.ja ? 'ja' : ''}"><b>${i + 4}.</b> ${av(x.avatar)} ${esc(x.ime)}<span class="p">${x.poeni}</span></div>`, TV ? 12 : 7)}</div></div>` : ''}`;
    Zvuk.efekat('bubanj');
    setTimeout(() => { Zvuk.efekat('fanfare'); konfete(200); }, 2000);
    setTimeout(() => konfete(120), 3500);
  }
  if (jaDomacin()) {
    const d = donjaTraka('<button class="dugme zuto" id="opet">🔁 Nova igra</button>');
    $('#opet', d).onclick = () => akcija('lobi');
  } else donjaTraka(TV ? '' : '<div class="cekanje">Vođa može da pokrene novu igru</div>');
}

// ───────────────────────── konfete ─────────────────────────
const konfete = (() => {
  const cv = $('#konfete');
  const g = cv.getContext('2d');
  let cestice = [], radi = false;
  const BOJE = ['#fdcb6e', '#ff7675', '#74b9ff', '#55efc4', '#a29bfe', '#fd79a8', '#ffffff'];
  function korak() {
    g.clearRect(0, 0, cv.width, cv.height);
    cestice = cestice.filter((c) => c.y < cv.height + 20);
    for (const c of cestice) {
      c.vy += 0.12; c.vx *= 0.99; c.x += c.vx; c.y += c.vy; c.r += c.vr;
      g.save(); g.translate(c.x, c.y); g.rotate(c.r); g.fillStyle = c.b; g.fillRect(-c.s / 2, -c.s / 4, c.s, c.s / 2); g.restore();
    }
    if (cestice.length) requestAnimationFrame(korak); else { radi = false; g.clearRect(0, 0, cv.width, cv.height); }
  }
  return (n = 100) => {
    cv.width = innerWidth; cv.height = innerHeight;
    for (let i = 0; i < n; i++) {
      const levo = i % 2;
      cestice.push({ x: levo ? 0 : cv.width, y: cv.height * 0.7, vx: (levo ? 1 : -1) * (3 + Math.random() * 7), vy: -8 - Math.random() * 9,
        r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, s: 7 + Math.random() * 8, b: BOJE[i % BOJE.length] });
    }
    if (!radi) { radi = true; requestAnimationFrame(korak); }
  };
})();

// ───────────────────────── start ─────────────────────────
document.addEventListener('pointerdown', () => Zvuk.otkljucaj(), { once: true });
// ekran se ne gasi dok je stranica vidljiva (Wake Lock; samo na https/localhost – na http://IP pregledač ga ne nudi).
// Pregledač sam pusti bravu kad se stranica sakrije, pa je tražimo ponovo pri povratku i na prvi dodir.
let brava = null;
async function drziEkran() {
  if (!('wakeLock' in navigator) || document.hidden || (brava && !brava.released)) return;
  try {
    brava = await navigator.wakeLock.request('screen');
  } catch { brava = null; } // npr. štednja baterije ili bez dodira korisnika – probamo opet kasnije
}
drziEkran();
document.addEventListener('pointerdown', drziEkran);
document.addEventListener('visibilitychange', drziEkran);
// telefon se probudio / vratio na mrežu / stranica vraćena iz keša pregledača – tok posle sna često samo izgleda živ,
// pa se povezujemo iznova (jeftino: server odmah pošalje celo stanje)
function probudi() {
  if (document.hidden || !V) return;
  ocekivanaVerzija = -1;
  if (nacin === 'sse') povezi(V.kod);
}
let sakriven = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { sakriven = Date.now(); return; }
  // kratko sklanjanje (obaveštenje, prebacivanje aplikacije na tren) ne traži novu vezu – to proverava puls
  if (Date.now() - sakriven > 5000) probudi(); else puls();
});
window.addEventListener('online', probudi);
window.addEventListener('pageshow', (e) => { if (e.persisted) probudi(); });
(async () => {
  postaviPismo(PISMO, false); // naslov kartice
  osveziKvizove();
  const qs = new URLSearchParams(location.search);
  const sacuvana = ls.get('soba', '');
  const kod = (qs.get('soba') || '').toUpperCase();
  if (!EKRAN && sacuvana && ja.ime && (!kod || kod === sacuvana)) {
    const r = await akcija('udji', { soba: sacuvana, ime: ja.ime, avatar: ja.avatar });
    if (r.kod) return povezi(r.kod);
    if (r.greska) ls.set('soba', '');
  }
  pocetna();
})();
