// Učitavanje kvizova iz foldera kvizovi/<id>/kviz.json
// Format je opisan u kvizovi/UPUTSTVO.md
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');

const KORENI = path.join(__dirname, '..', 'kvizovi');
const ISTORIJA = path.join(__dirname, '..', 'podaci', 'odigrana-pitanja.json');
const upisi = require('./upis');
const recnik = require('./recnik');
const Otprilike = require('../public/otprilike.js');

// rečnik bez prototipa: id kviza stiže i spolja (podešavanja sobe, urednik), pa „constructor“ ne sme da „postoji“
let paketi = Object.create(null); // id -> { id, naziv, opis, ikona, boja, oblast, razred, lekcije, pitanja: [...] }

// pitanje koje bi srušilo igru usred partije (nema teksta, odgovora ili parova) se preskače pri učitavanju
function mana(p) {
  if (!p || typeof p !== 'object' || typeof p.pitanje !== 'string' || !p.pitanje.trim()) return 'nema teksta pitanja';
  if (p.vrsta === 'spoji') {
    if (!Array.isArray(p.parovi) || p.parovi.length < 2 || p.parovi.some((x) => !Array.isArray(x) || x.length !== 2 || x.some((y) => typeof y !== 'string'))) return '„spoji“ nema ispravne parove';
  } else if (p.vrsta === 'dokaz') {
    if (!Array.isArray(p.resenje) || !p.resenje.length) return '„dokaz“ nema rešenje';
  } else if (!Array.isArray(p.odgovori) || p.odgovori.length < 2 || p.odgovori.length > 4 || p.odgovori.some((x) => typeof x !== 'string')) return 'odgovori nisu ispravni';
  for (const k of ['mediji', 'medijiOdgovora', 'resenjeCrtez'])
    if (p[k] !== undefined && p[k] !== null && (typeof p[k] !== 'object' || Array.isArray(p[k]))) return 'medij nije ispravan';
  return null;
}

// otisak foldera sa kvizovima (vreme izmene i veličina svakog kviz.json i foldera sa slikama) –
// kvizovi se ponovo čitaju samo kad se nešto zaista promenilo, a ne pri svakom zahtevu
// (null ako se folder trenutno ne može pročitati – tada ostaju već učitani kvizovi)
function otisakFoldera() {
  let o = '';
  let dirs;
  try { dirs = fs.readdirSync(KORENI); } catch { return null; }
  for (const dir of dirs) {
    for (const f of ['kviz.json', 'slike']) {
      try { const st = fs.statSync(path.join(KORENI, dir, f)); o += `${dir}/${f}:${st.mtimeMs}:${st.size};`; } catch {}
    }
  }
  return o;
}
let ucitano = { otisak: null, greske: [] };

function ucitajSve() {
  const otisak = otisakFoldera();
  if (otisak === null || otisak === ucitano.otisak) return ucitano.greske;
  const novi = Object.create(null);
  const greske = [];
  for (const dir of fs.readdirSync(KORENI)) {
    const f = path.join(KORENI, dir, 'kviz.json');
    if (!fs.existsSync(f)) continue;
    try {
      const k = JSON.parse(fs.readFileSync(f, 'utf8'));
      const id = dir;
      // ako slika ne postoji tačno pod tim imenom, probaj istu sa drugom ekstenzijom (.jpg/.png/...)
      const slike = fs.existsSync(path.join(KORENI, dir, 'slike')) ? fs.readdirSync(path.join(KORENI, dir, 'slike')) : [];
      if (!k || typeof k !== 'object' || (k.pitanja !== undefined && !Array.isArray(k.pitanja))) throw new Error('„pitanja“ mora biti lista');
      for (const m of (k.pitanja || []).flatMap((p) => (p ? [p.mediji, p.medijiOdgovora] : []))) {
        if (m && typeof m.src === 'string' && m.src && !/^(https?:|\/)/.test(m.src) && !fs.existsSync(path.join(KORENI, dir, m.src))) {
          const baza = path.basename(m.src).replace(/\.[^.]+$/, '');
          const nadjena = slike.find((f) => f.replace(/\.[^.]+$/, '') === baza);
          if (nadjena) m.src = 'slike/' + nadjena;
          else greske.push(`${dir}: nema slike ${m.src}`);
        }
      }
      // pitanja za procenu (bonus „Otprilike“ – public/otprilike.js)
      const procene = [];
      if (k.procene !== undefined && !Array.isArray(k.procene)) greske.push(`${dir}: „procene“ mora biti lista`);
      (Array.isArray(k.procene) ? k.procene : []).forEach((p, i) => {
        const m = Otprilike.mana(p);
        if (m) return greske.push(`${dir} procena #${i + 1}: ${m} – preskočena`);
        procene.push({ ...p, id: `${dir}:${p.pitanje.trim()}`, oblast: k.oblast || dir, ikona: k.ikona || '❓' });
      });
      const pitanja = [];
      (k.pitanja || []).forEach((p, i) => {
        const m = mana(p);
        if (m) return greske.push(`${dir} #${i + 1}: ${m} – pitanje je preskočeno`);
        pitanja.push({ ...p, id: p.id || `${id}-${i + 1}`, paket: id, tezina: [1, 2, 3].includes(p.tezina) ? p.tezina : 2 });
      });
      novi[id] = {
        id,
        naziv: k.naziv || id,
        opis: k.opis || '',
        ikona: k.ikona || '❓',
        boja: k.boja || '#6c5ce7',
        redosled: k.redosled ?? 50,
        // zadaci (matematički zadaci sa rešenjem) se nikad ne mešaju u opšte znanje
        zadaci: !!k.zadaci,
        uOpstem: k.uOpstem !== false && !k.zadaci,
        // oblast (npr. „biologija“) spaja opšti kviz i kvizove po razredima u jednu karticu u lobiju
        oblast: k.oblast || null,
        razred: k.razred || null,
        // kategorija: kviz bez pitanja koji samo imenuje oblast u lobiju (npr. „Eksperimenti“ 🚧);
        // ostali kvizovi iste oblasti (bez razreda) su njene podkategorije (npr. TLA+)
        kategorija: !!k.kategorija,
        // natpis za ceo kviz sa lekcijama (podrazumevano „Cela godina“), npr. „Cela knjiga“
        celina: typeof k.celina === 'string' ? k.celina : null,
        // jezik sadržaja kviza: "en" = pitanja na engleskom (npr. TLA+) – klijent ih nikad ne preslovljava u ćirilicu
        jezik: typeof k.jezik === 'string' ? k.jezik : null,
        // programski jezik kviza ("rust", "tla"): $…$ se prikazuje kao obojen kôd, a medij „kod“ kao Carbon prozor
        kod: typeof k.kod === 'string' ? k.kod : null,
        // lekcije: [{ naziv, tema, strana }] – pitanje pripada lekciji preko polja `lekcija` (redni broj od 1)
        // zadaci sa podrazumevanim vremenom po zadatku (s), npr. takmičenja – 600 (10 min)
        vremeZadatka: Number.isInteger(k.vremeZadatka) ? k.vremeZadatka : null,
        // lobi: lekcije se biraju u dva koraka – tema (npr. nivo takmičenja), pa lekcija (godina)
        izborTeme: !!k.izborTeme,
        naslovTeme: typeof k.naslovTeme === 'string' ? k.naslovTeme : null,
        naslovLekcije: typeof k.naslovLekcije === 'string' ? k.naslovLekcije : null,
        lekcije: (Array.isArray(k.lekcije) ? k.lekcije : []).map((l) => (typeof l === 'string' ? { naziv: l } : l)),
        pitanja,
        procene,
      };
    } catch (e) {
      greske.push(`${dir}: ${e.message}`);
    }
  }
  paketi = novi;
  ucitano = { otisak, greske };
  // pojmovi iz pitanja (аксолотл, пангеа…) važe kao reči u krugu „Najduža reč“
  recnik.postaviPojmove(Object.values(novi).flatMap((k) => k.pitanja.map((p) => p.rec)).filter(Boolean));
  return greske;
}

// spisak za lobi (/api/kvizovi – traži ga svaki telefon) i skup ključeva svih pitanja se računaju jednom po
// učitavanju kvizova (paketi se zamenjuju celi, pa je novi objekat = nov sadržaj)
const poPaketima = (f) => { let kes = null, za = null; return () => (za === paketi ? kes : ((za = paketi), (kes = f()))); };
const spisak = poPaketima(() => {
  const lista = Object.values(paketi)
    .sort((a, b) => a.redosled - b.redosled || a.naziv.localeCompare(b.naziv))
    .map(({ pitanja, lekcije, procene, ...m }) => ({
      ...m,
      broj: pitanja.length,
      lekcije: lekcije.map((l, i) => ({ ...l, broj: pitanja.filter((p) => p.lekcija === i + 1).length })),
    }));
  const ukupno = Object.values(paketi).filter((p) => p.uOpstem).reduce((s, p) => s + p.pitanja.length, 0);
  return [{ id: 'opste', naziv: 'Opšte znanje', opis: 'Mešavina pitanja iz svih oblasti', ikona: '🌍', boja: '#e17055', broj: ukupno }, ...lista];
});

// Istorija odigranih pitanja: ključ pitanja → kada je poslednji put igrano (ms), zajednička za sve sobe.
// Ključ se pravi od sadržaja (paket + pitanje + tačan odgovor/parovi), a ne od rednog broja u kviz.json –
// inače bi svako ubacivanje ili brisanje pitanja pomerilo istoriju na pogrešna pitanja.
const kljucevi = new WeakMap();
function kljuc(p) {
  let k = kljucevi.get(p);
  if (!k) {
    k = p.paket + ':' + crypto.createHash('sha1').update(JSON.stringify([p.pitanje, p.odgovori?.[0], p.parovi])).digest('base64url').slice(0, 12);
    kljucevi.set(p, k);
  }
  return k;
}
const svaPitanja = () => Object.values(paketi).flatMap((p) => p.pitanja);
// istorija se čita jednom i drži u memoriji; upis je odložen (više partija koje krenu zajedno = jedan upis), a pri
// gašenju servera ide odmah (sacuvajIstoriju iz server.js)
let istorija = null, upisIstorije = null;
function citajIstoriju() {
  if (istorija) return istorija;
  let o;
  try { o = JSON.parse(fs.readFileSync(ISTORIJA, 'utf8')); } catch { return (istorija = new Map()); }
  if (Array.isArray(o)) {
    // stari zapis: niz id-jeva („paket-redniBroj“) bez vremena → odigrano „davno“
    const poId = new Map(svaPitanja().map((p) => [p.id, p]));
    return (istorija = new Map(o.filter((id) => poId.has(id)).map((id) => [kljuc(poId.get(id)), 1])));
  }
  return (istorija = new Map(Object.entries(o?.pitanja || {})));
}
const kljuceviPitanja = poPaketima(() => new Set(svaPitanja().map(kljuc)));
function sacuvajIstoriju() {
  clearTimeout(upisIstorije);
  upisIstorije = null;
  if (!istorija) return;
  // čuvaju se samo pitanja koja još postoje (izmenjeno pitanje dobija novi ključ i ponovo je „sveže“)
  const postoje = kljuceviPitanja();
  for (const k of istorija.keys()) if (!postoje.has(k)) istorija.delete(k);
  try { upisi(ISTORIJA, JSON.stringify({ pitanja: Object.fromEntries(istorija) })); } catch {}
}
function zakaziUpisIstorije() {
  if (!upisIstorije) upisIstorije = setTimeout(sacuvajIstoriju, 5000);
  upisIstorije.unref?.();
}

const promesaj = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Izbor kviza u lobiju:
//   'opste'                 – sve oblasti (kvizovi sa uOpstem)
//   'oblast:biologija'      – svi razredi jedne oblasti (i opšti kviz te oblasti)
//   'razred5-biologija'         – ceo kviz (cela godina)
//   'razred5-biologija#3'       – samo 3. lekcija
//   'razred5-biologija#1,3,5'   – više izabranih lekcija
function izvor(id) {
  id = String(id || '');
  if (id === 'opste') return Object.values(paketi).filter((p) => p.uOpstem).flatMap((p) => p.pitanja);
  if (id.startsWith('oblast:')) {
    const o = id.slice(7);
    return Object.values(paketi).filter((p) => p.oblast === o).flatMap((p) => p.pitanja);
  }
  const [pid, lek] = id.split('#');
  const pk = paketi[pid];
  if (!pk) return [];
  if (!lek) return pk.pitanja;
  const brojevi = new Set(lek.split(',').map((x) => +x).filter((n) => Number.isInteger(n) && n > 0));
  return pk.pitanja.filter((p) => brojevi.has(p.lekcija));
}

const postoji = (id) => izvor(id).length > 0;

// da li izabrani izvor čine samo zadaci (duže vreme, rešenje umesto zanimljivosti, bez kruga reči)
const jeZadaci = (id) => {
  const izv = izvor(id);
  return izv.length > 0 && izv.every((p) => paketi[p.paket]?.zadaci);
};

// podrazumevano vreme po zadatku za izvor (s): 600 za takmičenja, inače 300
const vremeZadatka = (id) => {
  const izv = izvor(id);
  const v = new Set(izv.map((p) => paketi[p.paket]?.vremeZadatka || 300));
  return v.size === 1 ? [...v][0] : 300;
};

// Bira `broj` pitanja: mešavina težina (≈ 35% lako, 40% srednje, 25% teško), poređano od lakših ka težim.
// Što manje ponavljanja između partija – pitanja se uzimaju po „nivoima svežine“:
//   1. neigrana nigde (nasumično);
//   2. igrana u drugim sobama, od najdavnije igranih (bez obzira na to koliko davno – ne „resetuje“ se ceo izvor,
//      pa poslednja partija ne može odmah da se ponovi);
//   3. tek na kraju ona koja je ova soba već imala (`vidjena`: ključ → redni broj partije u sobi), od najstarijih.
// Uzastopne partije (nivoi 2 i 3) se spajaju dok nivo nema bar dvostruko više pitanja nego što treba, da se
// partije ne bi ponavljale u istim kompletima (30 pitanja po 10: četvrta partija ≠ prva).
// U nivou: prvo po kvoti težina, pa ostala; ravnomerno po grupama (oblasti u „opštem“, lekcije ili teme u jednom
// predmetu), a u grupi po podgrupama (paket i lekcija/tema – npr. anime u „Zabavi“). Ravnoteža ima prednost nad
// svežinom: grupa ne dobija više od svog dela partije (⌊broj/grupa⌋, bar 1) dok ima pitanja iz drugih grupa, pa grupa
// sa mnogo novih (neigranih) pitanja ne preplavi partiju; granica se diže tek kad drugih pitanja nema. Ona koja je
// ova soba već videla dolaze tek kad ni uz višu granicu nema drugih.
const manje = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i]; return false; };

function izaberi(paketId, broj, vidjena = new Map()) {
  broj = Math.max(0, +broj || 0);
  const izv = izvor(paketId);
  if (!izv.length) return [];
  const istorija = citajIstoriju();
  // u „opštem znanju“ ravnomerno po oblastima: podkategorije jedne oblasti (npr. četiri sportska kviza)
  // čine jednu grupu, da oblast sa više kvizova ne bi dobila više pitanja; u jednom predmetu (cela godina ili
  // više lekcija) ravnomerno po lekcijama, a u predmetu bez lekcija po temama pitanja (`tema`, npr. „Zabava“)
  const jedanPaket = !paketId.startsWith('oblast:') && paketId !== 'opste';
  const podgrupa = (p) => `${p.paket}#${p.lekcija || p.tema || ''}`;
  const grupa = (p) => (paketId === 'opste' && paketi[p.paket]?.oblast) || (jedanPaket ? podgrupa(p) : p.paket);
  // koliko je pitanja iz grupe/podgrupe već izabrano (u celoj partiji, preko svih težina i nivoa svežine)
  const uGrupi = new Map(), uPodgrupi = new Map();
  const uzmi = (p) => {
    uGrupi.set(grupa(p), (uGrupi.get(grupa(p)) || 0) + 1);
    uPodgrupi.set(podgrupa(p), (uPodgrupi.get(podgrupa(p)) || 0) + 1);
    return p;
  };
  // bira do n pitanja iz jedne liste: uvek iz najmanje zastupljene grupe (pa podgrupe u njoj), a grupa koja je
  // dostigla granicu se preskače; među jednako zastupljenima odlučuje žreb po grupi (pa podgrupi), a ne po
  // pitanju – inače bi grupa sa više pitanja češće pobeđivala
  const izListe = (lista, n, granica = Infinity) => {
    const ostala = promesaj([...lista]);
    const out = [];
    while (out.length < n) {
      let naj = -1, najK = null;
      const zreb = new Map();
      const izvuci = (x) => zreb.get(x) ?? zreb.set(x, Math.random()).get(x);
      for (let i = 0; i < ostala.length; i++) {
        const gr = grupa(ostala[i]), pg = podgrupa(ostala[i]);
        const g = uGrupi.get(gr) || 0;
        if (g >= granica) continue;
        // redom: zastupljenost grupe, žreb grupe, zastupljenost podgrupe, žreb podgrupe
        const k = [g, izvuci('g' + gr), uPodgrupi.get(pg) || 0, izvuci('p' + pg)];
        if (naj < 0 || manje(k, najK)) { naj = i; najK = k; }
      }
      if (naj < 0) break;
      out.push(uzmi(ostala.splice(naj, 1)[0]));
    }
    return out;
  };
  // nivoi svežine: [[pitanja…], …] od najsvežijeg
  const nivoi = (lista) => {
    const sveza = [], drugde = new Map(), ovde = new Map();
    for (const p of lista) {
      const k = kljuc(p);
      if (vidjena.has(k)) (ovde.get(vidjena.get(k)) || ovde.set(vidjena.get(k), []).get(vidjena.get(k))).push(p);
      else if (istorija.has(k)) (drugde.get(istorija.get(k)) || drugde.set(istorija.get(k), []).get(istorija.get(k))).push(p);
      else sveza.push(p);
    }
    const spoji = (m) => {
      const out = [];
      let tek = [];
      for (const [, l] of [...m].sort((a, b) => a[0] - b[0])) {
        tek.push(...l);
        if (tek.length >= 2 * broj) { out.push(tek); tek = []; }
      }
      if (tek.length) out.push(tek);
      return out;
    };
    const out = [sveza, ...spoji(drugde)].filter((n) => n.length);
    // nivoi iz ove sobe su obeleženi (`ovde`), da bi se posebna pitanja mogla preskočiti
    return [...out, ...spoji(ovde).map((n) => Object.assign(n, { ovde: true }))];
  };
  // posebne vrste pitanja („spoj pojmove“, „izbaci uljeza“) – oko 15% partije, naizmenično po vrsti
  const posebnaF = (p) => p.vrsta === 'spoji' || p.vrsta === 'uljez';
  const brojPosebnih = izv.some(posebnaF) && broj >= 5 ? Math.min(izv.filter(posebnaF).length, Math.max(1, Math.round(broj * 0.15))) : 0;
  const izabranaPosebna = [];
  // granica po grupi: ⌊partija / broj grupa⌋, pa svaka grupa prvo dobije jednak deo, a tek onda se deli ostatak (za obična pitanja se diže za 1 dok se partija ne popuni)
  const pocetna = Math.max(1, Math.floor(broj / new Set(izv.map(grupa)).size));
  // posebnih je malo (često 1–2 po lekciji), pa bi se ista ponavljala svake partije: ono što je soba već imala
  // ide ponovo tek kad ni običnih pitanja koja soba nije videla nema dovoljno
  const ponovoPosebna = izv.filter((p) => !posebnaF(p) && !vidjena.has(kljuc(p))).length < broj;
  if (brojPosebnih) {
    // u svakoj vrsti se oblasti smenjuju
    const redoviOd = (lista) => {
      const poVrsti = {};
      for (const p of lista) ((poVrsti[p.vrsta] ||= {})[grupa(p)] ||= []).push(p);
      return promesaj(Object.values(poVrsti).map((g) => {
        const grupe = promesaj(Object.values(g).map((l) => promesaj([...l])));
        const niz = [];
        while (grupe.some((l) => l.length)) for (const l of grupe) if (l.length) niz.push(l.pop());
        return niz.reverse(); // pop() uzima s kraja
      }));
    };
    for (const nivo of nivoi(izv.filter(posebnaF))) {
      if (nivo.ovde && !ponovoPosebna) break;
      const redovi = redoviOd(nivo);
      while (izabranaPosebna.length < brojPosebnih && redovi.some((r) => r.length)) for (const r of redovi) {
        if (!r.length || izabranaPosebna.length >= brojPosebnih) continue;
        // posebno pitanje iz grupe koja je već dostigla granicu se preskače (umesto njega dolazi obično)
        const p = r.pop();
        if ((uGrupi.get(grupa(p)) || 0) < pocetna) izabranaPosebna.push(uzmi(p));
      }
    }
    broj -= izabranaPosebna.length;
  }
  const kvota = { 1: Math.round(broj * 0.35), 3: Math.round(broj * 0.25) };
  kvota[2] = broj - kvota[1] - kvota[3];
  const izabrana = [];
  const obicna = izv.filter((p) => !posebnaF(p));
  const ukupno = broj + izabranaPosebna.length;
  const svi = nivoi(obicna);
  for (const deo of [svi.filter((n) => !n.ovde), svi.filter((n) => n.ovde)]) {
    for (let granica = pocetna; izabrana.length < broj && granica <= ukupno; granica++) {
      for (const nivo of deo) {
        if (izabrana.length >= broj) break;
        // 1) po kvoti (mešavina težina: lako → srednje → teško), koliko je od kvote još ostalo
        for (const t of [1, 2, 3]) {
          const ostalo = kvota[t] - izabrana.filter((p) => p.tezina === t).length;
          if (ostalo > 0) izabrana.push(...izListe(nivo.filter((p) => p.tezina === t && !izabrana.includes(p)), Math.min(ostalo, broj - izabrana.length), granica));
        }
        // 2) ostala iz istog nivoa (bez obzira na kvotu) – svežije pitanje je preče od tačne mešavine težina
        if (izabrana.length < broj) izabrana.push(...izListe(nivo.filter((p) => !izabrana.includes(p)), broj - izabrana.length, granica));
      }
    }
  }
  const sve = [...izabrana, ...izabranaPosebna];
  sve.sort((a, b) => a.tezina - b.tezina + (Math.random() - 0.5) * 0.9);
  const sad = Date.now();
  for (const p of sve) istorija.set(kljuc(p), sad);
  zakaziUpisIstorije();
  return sve;
}

const paket = (id) => paketi[String(id)];

// Bonus krug po predmetu: oblast (ili id kviza bez oblasti) → igra „Na slovo…“ (lib/bonus.js), ostalo → „Najduža reč“.
// „Opšte znanje“ dobija nasumičnu vrstu (Soba bira između reči i svih rečnika).
// bonus igre po oblasti, redom kojim se igraju (posle njih uvek „Najduža reč“); „Beži od raptora!“ samo uz matematiku i fiziku, „Trojka!“ uz fiziku, matematiku i sport, „Elementi – cena i opasnost“ uz hemiju, igra „Na slovo…“ (sportisti) uz sport (zabava ima sve igre), „Vremeplov“ uz istoriju (i u „Opštem znanju“), „Gde je u telu?“ uz biologiju, „Lovac na greške“ uz srpski jezik i gramatiku.
// Kod matematike se prva bonus igra bira nasumično između „Beži od raptora!“ (45%), „Trojka!“ (45%) i „Napucani iks oks“ (10%) – marker 'raptori|trojka|xo', težine u TEZINE_BONUSA.
// Kod fizike (i zadataka) prva igra je „Trojka!“ (90%) ili „Napucani iks oks“ (10%, marker 'trojka|xo'); posle iks-oksa ide i „Trojka!“.
// Uz istoriju (i srpsku istoriju) prva igra je nasumično „Vremeplov“ ili „Spoj ulicu sa ličnošću“ (marker 'vremeplov|ulice'),
// a druga od te dve dolazi posle „Otprilike“ (Soba.planBonusa izbacuje ponovljene igre).
// „Napucani iks oks“ ulazi u izbor samo kad igraju tačno 2 ili 4 takmičara (Soba.dozvoljenaIgra) – inače raptori/trojka 50/50 (u fizici trojka).
// „Poređaj!“ (lib/poredaj.js – teme po oblasti) uz geografiju (i planete uz fiziku), biologiju i sport; „Detalj“ (lib/detalj.js) uz umetnost,
// manastire, srpsku istoriju (freske i manastiri) i biologiju (životinje); obe su i u „Zabavi“ (sve igre) i „Opštem znanju“.
const BONUS = { geografija: ['karta', 'poredaj', 'geografija'], fizika: ['trojka|xo', 'trojka', 'raptori', 'nauka', 'poredaj'], matematika: ['raptori|trojka|xo', 'nauka'], 'fizika-zadaci': ['trojka|xo', 'trojka', 'raptori', 'nauka'], 'matematika-zadaci': ['raptori|trojka|xo', 'nauka'], 'matematika-takmicenja': ['raptori|trojka|xo', 'nauka'], hemija: ['hemija'], 'hemija-laboratorija': ['hemija'], istorija: ['vremeplov|ulice', 'vremeplov', 'ulice', 'istorija'], 'srpska-istorija': ['vremeplov|ulice', 'vremeplov', 'ulice', 'detalj', 'istorija'], 'svetska-istorija': ['vremeplov', 'istorija'], biologija: ['telo', 'detalj', 'poredaj'], 'srpski-gramatika': ['greske'], 'srpski-jezik': ['greske'], sport: ['sport', 'poredaj', 'trojka'], umetnost: ['detalj'], manastiri: ['detalj'] };
// „Zabava“ (filmovi, serije, igrice) – sve bonus igre, nasumičnim redom ('sve' → Soba.planBonusa)
const SVE_IGRE = ['zabava'];
// verovatnoće igara u markeru (bez unosa → sve jednako)
const TEZINE_BONUSA = { 'raptori|trojka|xo': { raptori: 45, trojka: 45, xo: 10 }, 'trojka|xo': { trojka: 90, xo: 10 } };
function oblastIzbora(id) {
  const pid = id.startsWith('oblast:') ? null : id.split('#')[0];
  return pid ? paketi[pid]?.oblast || pid : id.slice(7);
}
// marker 'a|b' (bonus igra koja se bira nasumično) → jedna od igara, inače isti string;
// dozvoljena(igra) → false izbacuje igru iz izbora (ostale zadržavaju svoje međusobne odnose verovatnoća)
function resiBonusIgru(x, dozvoljena = () => true) {
  if (typeof x === 'string' && x.includes('|')) {
    const izbor = x.split('|').filter(dozvoljena);
    if (!izbor.length) return x.split('|')[0];
    const t = TEZINE_BONUSA[x] || {};
    const tez = izbor.map((v) => t[v] ?? 1);
    let r = Math.random() * tez.reduce((a, b) => a + b, 0);
    for (let i = 0; i < izbor.length; i++) if ((r -= tez[i]) < 0) return izbor[i];
    return izbor[izbor.length - 1];
  }
  return x;
}
// 'nasumicno' („Opšte znanje“), 'sve' („Zabava“) ili prva bonus igra predmeta
function bonusVrsta(id) {
  id = String(id || '');
  if (id === 'opste') return 'nasumicno';
  if (SVE_IGRE.includes(oblastIzbora(id))) return 'sve';
  return bonusVrste(id)[0];
}
// oblast izbora za bonus igre koje biraju gradivo po oblasti („Poređaj!“, „Detalj“); „Opšte znanje“ → null (sve)
function oblastBonusa(id) {
  id = String(id || '');
  return id === 'opste' ? null : oblastIzbora(id);
}
// sve bonus igre predmeta redom: prva igra predmeta, pa „Otprilike“ (kad predmet ima pitanja za procenu), pa ostale igre
// predmeta, na kraju „Najduža reč“ (predmet bez svojih igara: „Otprilike“, pa najduža reč)
function bonusVrste(id) {
  id = String(id || '');
  if (id === 'opste') return ['nasumicno'];
  if (SVE_IGRE.includes(oblastIzbora(id))) return ['sve'];
  const [prva, ...ostale] = BONUS[oblastIzbora(id)] || [];
  return [...(prva ? [prva] : []), ...(imaProcena(id) ? ['otprilike'] : []), ...ostale, 'reci'];
}

// ───────── „Otprilike“ (procene) ─────────
// Svaki predmet ima svoja pitanja (polje "procene" u kviz.json bilo kog paketa te oblasti, npr. kvizovi/biologija);
// predmet bez sopstvenih uzima i od srodnih (SRODNE_PROCENE), a „Opšte znanje“ meša sve (osim eksperimenata).
const SRODNE_PROCENE = {
  istorija: ['srpska-istorija', 'svetska-istorija'],
  'srpska-istorija': ['istorija'],
  'svetska-istorija': ['istorija'],
  'matematika-zadaci': ['matematika'],
  'matematika-takmicenja': ['matematika'],
  'fizika-zadaci': ['fizika'],
  'hemija-laboratorija': ['hemija'],
  'srpski-gramatika': ['srpski-jezik'],
  'srpski-jezik': ['srpski-gramatika'],
};
const MIN_PROCENA = 2 * Otprilike.PO_RUNDI; // manje od ovoga – predmet nema igru „Otprilike“
function procene(id) {
  id = String(id || '');
  const sve = Object.values(paketi);
  if (id === 'opste') return sve.filter((k) => k.uOpstem || k.razred || k.zadaci).flatMap((k) => k.procene);
  const o = oblastIzbora(id);
  const svoje = sve.filter((k) => (k.oblast || k.id) === o).flatMap((k) => k.procene);
  if (svoje.length >= MIN_PROCENA) return svoje;
  const srodne = SRODNE_PROCENE[o] || [];
  return [...svoje, ...sve.filter((k) => srodne.includes(k.oblast || k.id)).flatMap((k) => k.procene)];
}
const imaProcena = (id) => procene(id).length >= MIN_PROCENA;

module.exports = { ucitajSve, spisak, izaberi, sacuvajIstoriju, kljuc, paket, postoji, jeZadaci, vremeZadatka, bonusVrsta, bonusVrste, oblastBonusa, resiBonusIgru, procene, imaProcena, promesaj, svi: () => paketi };
