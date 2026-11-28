#!/usr/bin/env node
// Gradi podatke za bonus igru „Detalj“ (podaci/detalj.json): slike koje kreću od jako uvećanog isečka i polako se
// odzumiraju – umetničke slike, poznate građevine, manastiri, freske i životinje. Nazivi, opisi i slike iz Wikidate
// (CC0), datoteke sa Wikimedia Commons-a. Licenca i autor svake slike proveravaju se preko Commons-a
// (alati/licence-slika.js) – ostaju samo slobodne (javno vlasništvo, CC0, CC BY, CC BY-SA); autor i licenca se
// prikazuju igračima na otkrivanju. Umetnička dela: samo autori umrli pre 1956. (javno vlasništvo, život + 70 godina).
// Same slike se ne čuvaju u git-u – server ih preuzima pri igri (lib/slike-bonus.js → podaci/detalj-slike/).
//
// Upotreba: node alati/gradi-detalj.js            (sve kategorije)
//           node alati/gradi-detalj.js freska manastir
//           node alati/gradi-detalj.js --wdqs     (zvanični query.wikidata.org umesto QLever kopije)
const fs = require('fs');
const path = require('path');
const { upit, uCirilicu, qid, godina, datoteka, poClanku } = require('./wikidata');
const { licence } = require('./licence-slika');
const ZIVOTINJE = require('./zivotinje');

const IZLAZ = path.join(__dirname, '..', 'podaci', 'detalj.json');
const MIN_STRANA = 450; // slika mora biti dovoljno velika za uvećanje (manja se manje i uvećava – public/detalj.js)
const ocisti = (ime) => ime.replace(/\s*\(.*\)\s*$/, '').trim();

// gradiva po oblasti kviza (lib/detalj.js bira kategorije po oblasti, „Opšte znanje“ – sve)
const KATEGORIJE = [
  {
    id: 'slika', naziv: 'Umetničke slike', ikona: '🖼️', pitanje: 'Koja je ovo slika?', oblasti: ['umetnost', 'zabava'],
    // poznate slike čiji je autor umro pre 1956 (javno vlasništvo) + ručni dodaci (en. Vikipedija)
    upit: `?x wdt:P31 wd:Q3305213 ; wikibase:sitelinks ?sl ; wdt:P170 ?a . ?a wdt:P570 ?u . FILTER(YEAR(?u) < 1956) FILTER(?sl >= 34)`,
    dodatno: ['The Scream', 'The Great Wave off Kanagawa', 'The Creation of Adam', 'The School of Athens', 'Kosovo Maiden',
      'Sunflowers (Van Gogh series)', 'Bal du moulin de la Galette', 'The Gleaners', 'Water Lilies (Monet series)', 'The Hay Wain',
      'The Fighting Temeraire', 'Bedroom in Arles', 'Café Terrace at Night', 'The Son of Man', 'Las Meninas'],
    autor: true,
    // Wikidata: „Kosovka devojka“ je zapis o junakinji pesme (bez autora slike), „Sahrana u Ornanu“ ima pogrešnu godinu;
    // „Ivan Grozni i njegov sin“ je previše krvav za decu
    popravke: {
      'Косовка девојка': { autor: 'Урош Предић', godina: 1919, opis: 'слика Уроша Предића по јунакињи косовског циклуса народних песама, која после боја негује рањене јунаке' },
      'Сахрана у Орнану': null, 'Иван Грозни и његов син Иван': null,
    },
  },
  {
    id: 'gradjevina', naziv: 'Poznate građevine', ikona: '🏛️', pitanje: 'Koja je ovo građevina?', oblasti: ['umetnost', 'zabava'],
    dodatno: ['Eiffel Tower', 'Colosseum', 'Taj Mahal', 'Great Wall of China', 'Leaning Tower of Pisa', 'Big Ben', 'Statue of Liberty',
      'Sydney Opera House', 'Sagrada Família', 'Notre-Dame de Paris', 'Parthenon', 'Great Pyramid of Giza', 'Machu Picchu', 'Petra',
      'Christ the Redeemer (statue)', "Saint Basil's Cathedral", 'Hagia Sophia', 'Burj Khalifa', 'Golden Gate Bridge', 'Tower Bridge',
      'Brandenburg Gate', 'Neuschwanstein Castle', 'Arc de Triomphe', 'Stonehenge', 'Angkor Wat', 'Forbidden City', 'Mont-Saint-Michel',
      'Belgrade Fortress', 'Church of Saint Sava', 'Stari Most', 'Petrovaradin Fortress', 'Golubac Fortress', "St. Peter's Basilica",
      'Alhambra', 'Chichen Itza', 'Great Sphinx of Giza', 'Empire State Building', 'Atomium', 'Kremlin', 'Trevi Fountain',
      'Cologne Cathedral', 'Milan Cathedral', 'Florence Cathedral', 'Westminster Abbey', 'Tower of London', 'Buckingham Palace',
      'Palace of Versailles', 'Charles Bridge', 'Hungarian Parliament Building', 'Pantheon, Rome', 'Avala Tower', 'Sydney Harbour Bridge',
      'Petronas Towers', 'CN Tower', 'Kinkaku-ji', 'Potala Palace', 'Louvre Pyramid', 'Hallgrímskirkja',
      'Temple of Heaven', 'Moai', 'Sigiriya', 'Brooklyn Bridge', 'Space Needle'],
  },
  {
    id: 'manastir', naziv: 'Manastiri', ikona: '⛪', pitanje: 'Koji je ovo manastir?', oblasti: ['manastiri', 'srpska-istorija'],
    dodatno: ['Studenica Monastery', 'Žiča', 'Mileševa Monastery', 'Sopoćani', 'Gračanica Monastery', 'Visoki Dečani',
      'Patriarchate of Peć (monastery)', 'Manasija', 'Ravanica', 'Hilandar', 'Ostrog Monastery', 'Krušedol Monastery', 'Kalenić Monastery',
      'Ljubostinja', 'Đurđevi stupovi', 'Morača (monastery)', 'Tronoša Monastery', 'Prohor Pčinjski Monastery', 'Rača Monastery',
      'Gornjak', 'Vraćevšnica monastery', 'Savina Monastery', 'Cetinje Monastery', 'Tvrdoš Monastery', 'Žitomislić Monastery',
      'Novo Hopovo Monastery', 'Bođani Monastery', 'Kovilj Monastery', 'Lepavina Monastery', 'Krka monastery', 'Pokajnica Monastery',
      'Tuman Monastery', 'Banja Monastery', 'Piva Monastery', 'Dobrun Monastery'],
    skrati: /^(Манастир|Српски манастир)\s+/,
  },
  {
    // freske sa Commons-a (Wikidata ih skoro nema): odgovor je manastir, naziv freske ide u opis
    id: 'freska', naziv: 'Freske', ikona: '🎨', pitanje: 'Iz kog manastira je ova freska?', oblasti: ['manastiri', 'umetnost', 'srpska-istorija'],
    odgovoriIz: 'manastir',
    freske: [
      ['The White Angel, Mileseva 25.jpg', 'Mileševa', 'Beli anđeo', 'Anđeo na Hristovom grobu, oko 1235. Snimak ove freske poslat je 1962. u svemir kao poruka vanzemaljcima, a satelitom je preneta i prva TV veza Evropa–Amerika.'],
      ['Saint Sava, fresco from Mileševa.jpg', 'Mileševa', 'Sveti Sava', 'Smatra se najvernijim portretom Svetog Save – naslikan je oko 1230, dok je Sava još bio živ.'],
      ['Fresco of Stefan Vladislav, Mileševa.jpg', 'Mileševa', 'Kralj Vladislav', 'Ktitorski portret kralja Vladislava, koji je podigao Mileševu, sa modelom crkve u ruci.'],
      ['Uspenje presvete Bogorodice - Sopocani.jpg', 'Sopoćani', 'Uspenje Bogorodice', 'Jedna od najvećih i najlepših freski srpskog srednjeg veka (oko 1265) – zbog nje se Sopoćani porede sa italijanskom renesansom, koja je došla vek kasnije.'],
      ['Stefan Uroš I, Sopoćani.jpg', 'Sopoćani', 'Kralj Stefan Uroš I', 'Kralj Uroš I je podigao Sopoćane kao svoju zadužbinu i grobnu crkvu.'],
      ['Kraljica Simonida, freska iz Gračanice.jpg', 'Gračanica', 'Kraljica Simonida', 'Vizantijska princeza, udata za kralja Milutina sa pet godina. Narod je pričao da su joj Turci iskopali oči na freski – o tome je Milan Rakić napisao pesmu „Simonida“.'],
      ['Kralj Milutin, freska iz Gračanice.jpg', 'Gračanica', 'Kralj Milutin', 'Kralj Milutin je podigao mnogo crkava – narod kaže koliko je godina vladao, toliko je zadužbina podigao.'],
      ['Studenica raspece.jpg', 'Studenica', 'Raspeće Hristovo', 'Freska iz 1209. na plavoj pozadini od skupog lapis lazulija – jedno od remek-dela vizantijskog slikarstva.'],
      ["Fresco of Stefan Nemanja in King's church Studenica.jpg", 'Studenica', 'Stefan Nemanja', 'Studenica je zadužbina Stefana Nemanje, rodonačelnika dinastije Nemanjića.'],
      ['Stefan Decanski ktitor.jpg', 'Visoki Dečani', 'Stefan Dečanski', 'Dečani imaju preko 1.000 prizora na freskama – najveću sačuvanu galeriju srednjovekovnog slikarstva na Balkanu.'],
      ['Saints Aretas, Nestor and Nicetas, Holy Trinity Church, Resava Monastery.png', 'Manasija', 'Sveti ratnici', 'Manasiju (Resavu) je podigao despot Stefan Lazarević; oko nje su debeli zidovi sa 11 kula, kao oko tvrđave.'],
      ['Pecka patrijarsija priprata Sveti Sava.jpg', 'Pećka patrijaršija', 'Sveti Sava', 'Pećka patrijaršija je vekovima bila sedište srpskih arhiepiskopa i patrijaraha.'],
    ],
  },
  {
    id: 'zivotinja', naziv: 'Životinje', ikona: '🐾', pitanje: 'Koja je ovo životinja?', oblasti: ['biologija', 'zabava'],
    zivotinje: true,
  },
];

// stavke kategorije: { q, ime, sl, slika, opis, … }
async function stavkeKategorije(K) {
  const po = new Map();
  const dodaj = (q, o) => { if (!po.has(q)) po.set(q, { q, ...o }); };
  if (K.upit) {
    const red = await upit(`SELECT ?x (MAX(?sl) AS ?n) WHERE { ${K.upit} } GROUP BY ?x`);
    for (const b of red) dodaj(qid(b.x), {});
  }
  if (K.dodatno) {
    const q = await poClanku(K.dodatno);
    const nema = K.dodatno.filter((n) => !q[n]);
    if (nema.length) console.log(`  ⚠ ${K.id}: nema članka na en. Vikipediji: ${nema.join(', ')}`);
    for (const n of K.dodatno) if (q[n]) dodaj(q[n], { rucno: true });
  }
  if (K.zivotinje) {
    const q = await poClanku(ZIVOTINJE.map((z) => z.en));
    for (const z of ZIVOTINJE) if (q[z.en]) dodaj(q[z.en], { ime: uCirilicu(z.ime), grupa: z.klasa });
  }
  const ids = [...po.keys()];
  for (let i = 0; i < ids.length; i += 300) {
    const deo = ids.slice(i, i + 300);
    const red = await upit(`SELECT ?x (SAMPLE(?ime0) AS ?ime) (SAMPLE(?s) AS ?slika) (SAMPLE(?o) AS ?opis) (MAX(?sl0) AS ?sl) (SAMPLE(?al) AS ?autor) (MIN(?d) AS ?nastalo) (SAMPLE(?c) AS ?clanak) WHERE {
      VALUES ?x { ${deo.map((q) => 'wd:' + q).join(' ')} }
      ?x wikibase:sitelinks ?sl0 ; wdt:P18 ?s .
      OPTIONAL { ?x rdfs:label ?ime0 . FILTER(LANG(?ime0) = "sr") }
      OPTIONAL { ?x schema:description ?o . FILTER(LANG(?o) = "sr") }
      OPTIONAL { ?x wdt:P170 ?a . ?a rdfs:label ?al . FILTER(LANG(?al) = "sr") }
      OPTIONAL { ?x wdt:P571 ?d }
      OPTIONAL { ?c schema:about ?x ; schema:isPartOf <https://sr.wikipedia.org/> }
    } GROUP BY ?x`);
    for (const b of red) {
      const s = po.get(qid(b.x));
      if (!s.ime) {
        const ime = b.ime && uCirilicu(ocisti(b.ime).replace(K.skrati || /^$/, ''));
        if (ime) s.ime = ime;
      }
      s.slika = datoteka(b.slika);
      s.sl = +b.sl;
      if (b.opis && /[а-я]/i.test(b.opis)) s.opis = b.opis.replace(/\bманстир/g, 'манастир');
      if (K.autor && b.autor) s.autor = uCirilicu(b.autor) || b.autor;
      const g = godina(b.nastalo);
      if (K.autor && g) s.godina = g;
      if (b.clanak) s.clanak = decodeURIComponent(b.clanak.replace('https://sr.wikipedia.org/wiki/', ''));
    }
  }
  const out = [];
  for (const s of po.values()) {
    if (!s.ime || !s.slika) continue;
    s.ime = s.ime.replace(/\. \d+\. .*$/, ''); // „Ivan Grozni i njegov sin Ivan. 16. novembar 1581“
    const p = K.popravke?.[s.ime];
    if (p === null) continue;
    out.push(Object.assign(s, p));
  }
  return out;
}

// freske: datoteke sa Commons-a, odgovor = manastir
function freske(K) {
  return K.freske.map(([slika, manastir, naslov, opis], i) => ({ q: 'F' + (i + 1), ime: uCirilicu(manastir), naslov: uCirilicu(naslov), slika, opis: uCirilicu(opis), sl: 100 - i }));
}

(async () => {
  const trazene = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const staro = fs.existsSync(IZLAZ) ? JSON.parse(fs.readFileSync(IZLAZ, 'utf8')) : { kategorije: [] };
  const kategorije = [];
  for (const K of KATEGORIJE) {
    if (trazene.length && !trazene.includes(K.id)) { const s = staro.kategorije.find((x) => x.id === K.id); if (s) kategorije.push(s); continue; }
    const t0 = Date.now();
    let stavke = K.freske ? freske(K) : await stavkeKategorije(K);
    // licenca, autor i veličina slike (Commons)
    const info = await licence(stavke.map((s) => s.slika), true);
    const odbijeno = [];
    stavke = stavke.filter((s) => {
      const m = info[s.slika];
      if (!m) { odbijeno.push(`${s.ime}: nema na Commons-u (${s.slika})`); return false; }
      if (!m.slobodna) { odbijeno.push(`${s.ime}: licenca „${m.licenca}“`); return false; }
      if (Math.min(m.sirina, m.visina) < MIN_STRANA) { odbijeno.push(`${s.ime}: mala slika ${m.sirina}×${m.visina}`); return false; }
      const odnos = m.sirina / m.visina;
      if (odnos > 2.6 || odnos < 0.3) { odbijeno.push(`${s.ime}: preuzak format ${m.sirina}×${m.visina}`); return false; }
      Object.assign(s, { w: m.sirina, h: m.visina, licenca: m.licenca, autorSlike: m.autor.slice(0, 120) });
      return true;
    });
    // isti naziv dvaput (dve slike „Uspenje“) – zadržava se poznatija; freske mogu imati isti manastir
    if (!K.freske) { const v = new Set(); stavke = stavke.sort((a, b) => (b.rucno ? 1e4 : 0) + b.sl - (a.rucno ? 1e4 : 0) - a.sl).filter((s) => !v.has(s.ime) && v.add(s.ime)); }
    stavke = stavke.map(({ rucno, ...s }) => s);
    const { upit: _, dodatno, freske: __, zivotinje, skrati, autor, popravke, ...opis } = K;
    kategorije.push({ ...opis, stavke });
    console.log(`${K.id}: ${stavke.length} slika (${((Date.now() - t0) / 1000).toFixed(1)} s) – npr. ${stavke.slice(0, 8).map((s) => s.ime).join(', ')}`);
    for (const o of odbijeno) console.log('   – ' + o);
  }
  const out = { izvor: 'Wikidata (CC0) i Wikimedia Commons (licence uz svaku sliku), ' + new Date().toISOString().slice(0, 10), kategorije };
  fs.writeFileSync(IZLAZ, JSON.stringify(out));
  console.log(`→ ${path.relative(process.cwd(), IZLAZ)} (${(fs.statSync(IZLAZ).size / 1e3).toFixed(0)} kB)`);
})().catch((e) => { console.error(e.stack); process.exit(1); });
