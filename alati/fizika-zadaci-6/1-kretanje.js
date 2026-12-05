// Tema 1: Kretanje – brzina i jedinice, ravnomerno kretanje, relativnost, srednja brzina, grafici, susret i sustizanje
module.exports = ({ L, Z, K, G, S, proveri, b, r, F, telo, T, mera, grafik, stubovi }) => {
  // vektor brzine (strelica) za geo crteže
  const V = (x, y, d, o, boja, x2 = {}) => F(x, y, d, 0, { o, b: boja, ...x2 });

  // ════════════════ 1. Brzina i jedinice brzine ════════════════
  L('Brzina i jedinice brzine');
  proveri(72 / 3.6, 20);
  Z(1, 'Automobil se kreće brzinom $72 km/h$. Kolika je ta brzina izražena u metrima u sekundi?',
    ['$20 m/s$', '$72 m/s$', '$259,2 m/s$', '$7,2 m/s$'],
    [K('Jedan kilometar ima $1 000 m$, a jedan sat $3 600 s$: $1 km/h = {1 000 m|3 600 s} = {1|3,6} m/s$.'),
     K('Zato $km/h$ pretvaramo u $m/s$ deljenjem sa $3,6$: $72 km/h = {72|3,6} m/s = 20 m/s$.'),
     K('Provera: za jednu sekundu automobil pređe $20 m$ – na lenjiru se vidi da za svaku sekundu prođe po dva podeoka od $10 m$.', [],
       S('kretanje', { tela: [{ e: '🚗', v: 20 }], duzina: 100, podeok: 10, natpisi: 2, sat: true, trag: 1 }))],
    S('kretanje', { tela: [{ e: '🚗', v: 20, o: '72 km/h' }], duzina: 100, podeok: 10, natpisi: 99, sat: false }));

  proveri(300 / 300, 1);
  Z(1, 'Puž za $5 min$ pređe $30 cm$. Kolika je njegova brzina u milimetrima u sekundi?',
    ['$1 mm/s$', '$6 mm/s$', '$0,1 mm/s$', '$10 mm/s$'],
    [K('Pretvaramo u tražene jedinice: $s = 30 cm = 300 mm$, $t = 5 min = 5 · 60 s = 300 s$.'),
     K('Brzina je pređeni put podeljen vremenom: $v = {s|t} = {300 mm|300 s} = 1 mm/s$.'),
     K('Za jednu sekundu puž pređe samo jedan milimetar – debljinu kreditne kartice.')],
    S('kretanje', { tela: [{ e: '🐌', v: 6 }], duzina: 30, podeok: 5, natpisi: 1, jedinica: 'cm', jedVreme: 'min', tempo: 1, sat: true }));

  proveri(5 * 3.6, 18);
  Z(1, 'Biciklista vozi brzinom $5 m/s$, a skejter brzinom $20 km/h$. Ko je brži?',
    ['Skejter', 'Biciklista', 'Jednako su brzi', 'Ne može se uporediti jer su jedinice različite'],
    [K('Brzine poredimo tek kad su u istim jedinicama. Pretvorimo brzinu bicikliste u $km/h$ (množimo sa $3,6$): $5 m/s = 5 · 3,6 km/h = 18 km/h$.'),
     K('$20 km/h > 18 km/h$, pa je skejter brži – svakog sata pređe $2 km$ više.', [],
       S('kretanje', { tela: [{ e: '🚴', v: 5, o: '5 m/s' }, { e: '🛹', v: 20 / 3.6, o: '20 km/h' }], duzina: 100, podeok: 10, natpisi: 5, sat: true })),
     K('Zamka: „$5$“ je manji broj od „$20$“, ali to ništa ne znači dok jedinice nisu iste.')],
    null);

  proveri(30 * 3.6 - 100, 8);
  Z(2, 'Gepard trči brzinom $30 m/s$, a automobil vozi $100 km/h$. Ko je brži i za koliko kilometara na sat?',
    ['Gepard, za $8 km/h$', 'Automobil, za $70 km/h$', 'Automobil, za $8 km/h$', 'Gepard, za $70 km/h$'],
    [K('Brzinu geparda pretvaramo u $km/h$: $30 m/s = 30 · 3,6 km/h = 108 km/h$.'),
     K('Razlika: $108 km/h − 100 km/h = 8 km/h$ u korist geparda.'),
     K('Gepard ovu brzinu može da drži samo oko $20$ sekundi – posle se pregreje i mora da stane.')],
    S('kretanje', { tela: [{ e: '🐆', v: 30, o: '30 m/s' }, { e: '🚗', v: 100 / 3.6, o: '100 km/h' }], duzina: 150, podeok: 10, natpisi: 99, lenjir: false, sat: false }));

  proveri(340 * 6, 2040);
  Z(2, 'Posle munje grom se čuje tek posle $6 s$. Koliko je daleko udarila munja? (Brzina zvuka u vazduhu je $340 m/s$, a svetlost munje stiže skoro trenutno.)',
    ['Oko $2 km$', 'Oko $57 m$', 'Oko $340 m$', 'Oko $20 km$'],
    [K('Svetlost putuje oko $300 000 km/s$, pa munju vidimo praktično istog trenutka. Kašnjenje groma je vreme za koje zvuk pređe taj put.'),
     K('$s = v · t = 340 m/s · 6 s = 2 040 m ≈ 2 km$.', ['s']),
     K('Pravilo za pamćenje: broj sekundi podeljen sa $3$ daje približnu udaljenost u kilometrima.')],
    G([T('⛈️', 0.2, 2.2, { vel: 34 }), T('⚡', 0.4, 0.6, { vel: 30 }), T('🧍', 7.6, 0.6, { vel: 30 }), { lin: [[0.6, 0], [7.4, 0]], b: 4, debljina: 2 },
      { lin: [[1.2, 0.9], [7, 0.9]], str: 1, b: 3, debljina: 2, isp: 1, crtaj: 1, trajanje: 2.5 }, T('6 s', 4.1, 1.4, { b: 3 })], { velicina: 260 }),
    { crtez: G([T('⚡', 0.4, 0.6, { vel: 26 }), T('🧍', 7.6, 0.6, { vel: 26 }), mera(0.6, -0.5, 7.4, -0.5, '2 040 m', { k: 2, id: 's', b: 1 })], { velicina: 260 }) });

  proveri(150e6 / 3e5, 500);
  Z(2, 'Svetlost putuje brzinom $300 000 km/s$, a Sunce je od Zemlje udaljeno oko $150 000 000 km$. Za koliko vremena svetlost sa Sunca stigne do nas?',
    ['Oko $8 min$ i $20 s$', 'Oko $500 min$', 'Oko $50 s$', 'Oko $8 s$'],
    [K('Vreme: $t = {s|v} = {150 000 000 km|300 000 km/s} = 500 s$.'),
     K('$500 s = 8 · 60 s + 20 s = 8 min 20 s$.'),
     K('Kad pogledamo Sunce, vidimo ga onakvo kakvo je bilo pre oko osam minuta.')],
    G([T('☀️', 0, 0, { vel: 40 }), T('🌍', 8, 0, { vel: 26 }), { lin: [[0.8, 0], [7.4, 0]], str: 1, b: 3, debljina: 2.5, crtaj: 1, trajanje: 3, ponovi: 1 }, T('150 000 000 km', 4.1, 0.6, { b: 3, vel: 13 })], { velicina: 260 }));

  proveri(Math.round(100 / 9.58 * 3.6), 38);
  Z(2, 'Jusein Bolt je trku na $100 m$ istrčao za $9,58 s$. Kolika je bila njegova srednja brzina u $km/h$ (zaokruženo)?',
    ['Oko $38 km/h$', 'Oko $10 km/h$', 'Oko $28 km/h$', 'Oko $3 km/h$'],
    [K('Srednja brzina: $v = {100 m|9,58 s} ≈ 10,4 m/s$.'),
     K('U $km/h$: $10,4 m/s · 3,6 ≈ 37,6 km/h$, oko $38 km/h$.'),
     K('Pazi: „$10$“ je brzina u $m/s$, a ne u $km/h$. Na vrhuncu trke Bolt je trčao čak oko $44 km/h$.')],
    S('kretanje', { tela: [{ e: '🏃', v: 100 / 9.58 }], duzina: 100, podeok: 10, natpisi: 5, sat: true }));

  {
    proveri(15 * 3.6, 54); proveri(1000 / 60 * 3.6, 60);
    Z(3, 'Koja je od ovih brzina najveća: $15 m/s$, $50 km/h$ ili $1 000 m/min$?',
      ['$1 000 m/min$', '$15 m/s$', '$50 km/h$', 'Sve tri su jednake'],
      [K('Sve pretvaramo u $km/h$. $15 m/s = 15 · 3,6 km/h = 54 km/h$.', ['a']),
       K('$1 000 m/min = 1 km/min$, a sat ima $60 min$: $1 km/min = 60 km/h$.', ['c']),
       K('Poredak: $60 km/h > 54 km/h > 50 km/h$ – najveća je $1 000 m/min$.', ['b'])],
      null,
      { crtez: G(stubovi([['15 m/s', 54, 0], ['50 km/h', 50, 1], ['1 000 m/min', 60, 2]], { jedinica: 'km/h', vis: 3.5, sir: 1.8, razmak: 0.8, k: [1, 3, 2], id: ['a', 'b', 'c'] }), { velicina: 260 }) });
  }

  proveri(1.5 * 3.6, 5.4);
  Z(1, 'Pešak hoda brzinom $1,5 m/s$. Kolika je njegova brzina u $km/h$?',
    ['$5,4 km/h$', '$0,42 km/h$', '$1,5 km/h$', '$15 km/h$'],
    [K('Iz $m/s$ u $km/h$ množimo sa $3,6$: $1,5 · 3,6 = 5,4$.'),
     K('Pešak za sat vremena pređe oko $5,4 km$ – oko $7 000$ koraka.')],
    S('kretanje', { tela: [{ e: '🚶', v: 1.5 }], duzina: 15, podeok: 1, natpisi: 5, sat: true }));

  proveri(Math.round(0.5 / (0.001 * 3.6)), 139);
  Z(3, 'Kornjača se kreće brzinom $0,5 km/h$, a puž brzinom $1 mm/s$. Koliko je puta kornjača brža (zaokruženo)?',
    ['Oko $140$ puta', 'Oko $2$ puta', 'Oko $500$ puta', 'Puž je brži'],
    [K('Pretvorimo brzinu puža u $km/h$: $1 mm/s = 0,001 m/s$, a $0,001 m/s · 3,6 = 0,0036 km/h$.'),
     K('Odnos: $0,5 km/h : 0,0036 km/h ≈ 139$, oko $140$ puta.'),
     K('Bajka o kornjači i zecu je fer – ali u trci sa pužem kornjača bi bila „zec“.')],
    S('kretanje', { tela: [{ e: '🐢', v: 0.5 / 3.6 }, { e: '🐌', v: 0.001 }], duzina: 2, podeok: 0.5, natpisi: 2, sat: false, trajanje: 14, lenjir: false }));

  // ════════════════ 2. Ravnomerno pravolinijsko kretanje: put i vreme ════════════════
  L('Ravnomerno pravolinijsko kretanje: put i vreme');
  {
    proveri(90 * 2.5, 225);
    const g = grafik({ xmax: 3, ymax: 120, xk: 0.5, yk: 30, x: 't (h)', y: 'v (km/h)' });
    Z(1, 'Automobil se kreće stalnom brzinom $90 km/h$. Koliki put pređe za $2,5 h$?',
      ['$225 km$', '$36 km$', '$92,5 km$', '$180 km$'],
      [K('Kod ravnomernog kretanja put je proizvod brzine i vremena: $s = v · t$.'),
       K('$s = 90 km/h · 2,5 h = 225 km$.', ['s']),
       K('Na grafiku brzine pređeni put je površina pravougaonika ispod linije: $90 · 2,5 = 225$.', ['s'])],
      S('kretanje', { tela: [{ e: '🚗', v: 90 }], duzina: 250, podeok: 25, natpisi: 99, jedinica: 'km', jedVreme: 'h', tempo: 1, sat: true }),
      { crtez: G([g.e, g.povrs([[0, 90], [2.5, 90]], { k: 2, id: 's', b: 0 }), g.linija([[0, 90], [2.5, 90]]), g.tekst('225 km', 1.25, 45, { k: 2, id: 's' })], { velicina: 300 }) });
  }

  proveri(25 * 60, 1500);
  Z(1, 'Voz se kreće stalnom brzinom $25 m/s$. Koliki put pređe za $1 min$?',
    ['$1 500 m$', '$25 m$', '$250 m$', '$2,4 m$'],
    [K('Vreme u sekundama: $t = 1 min = 60 s$.'),
     K('$s = v · t = 25 m/s · 60 s = 1 500 m = 1,5 km$.'),
     K('Zamka: „$25 m$“ se dobije ako se zaboravi da minut ima $60 s$.')],
    S('kretanje', { tela: [{ e: '🚆', v: 25, duzinaTela: 150 }], duzina: 1500, podeok: 100, natpisi: 99, tempo: 10, sat: true }));

  proveri(3600 / 6, 600);
  Z(2, 'Biciklista vozi stalnom brzinom $6 m/s$. Za koliko minuta pređe put od $3,6 km$?',
    ['$10 min$', '$0,6 min$', '$600 min$', '$21,6 min$'],
    [K('Put u metrima: $s = 3,6 km = 3 600 m$.'),
     K('Vreme: $t = {s|v} = {3 600 m|6 m/s} = 600 s$.'),
     K('U minutima: $600 s : 60 = 10 min$.')],
    S('kretanje', { tela: [{ e: '🚴', v: 6 }], duzina: 3600, podeok: 400, natpisi: 3, tempo: 120, sat: false }));

  proveri(45 / 18, 2.5);
  Z(2, 'Brod plovi stalnom brzinom $18 km/h$. Koliko mu je vremena potrebno da pređe $45 km$?',
    ['$2 h 30 min$', '$2 h 50 min$', '$810 h$', '$0,4 h$'],
    [K('$t = {s|v} = {45 km|18 km/h} = 2,5 h$.'),
     K('$0,5 h$ je pola sata, tj. $30 min$, pa je $t = 2 h 30 min$.'),
     K('Zamka: $2,5 h$ nije „2 sata i 50 minuta“ – sat ima $60$, a ne $100$ minuta.')],
    S('kretanje', { tela: [{ e: '🚢', v: 18, podloga: 'voda' }], duzina: 45, podeok: 5, natpisi: 3, jedinica: 'km', jedVreme: 'h', tempo: 1, sat: false }));

  proveri(1350 / 900, 1.5);
  Z(2, 'Avion leti stalnom brzinom $900 km/h$. Koliko traje let od $1 350 km$?',
    ['$1 h 30 min$', '$1 h 35 min$', '$1 h 50 min$', '$2 h 15 min$'],
    [K('$t = {1 350 km|900 km/h} = 1,5 h$.'),
     K('$1,5 h = 1 h + 0,5 h = 1 h 30 min$.')],
    S('kretanje', { tela: [{ e: '✈️', v: 900 }], duzina: 1350, podeok: 150, natpisi: 3, jedinica: 'km', jedVreme: 'h', tempo: 0.5, sat: false }));

  proveri(384000 / 300000, 1.28);
  Z(3, 'Mesec je od Zemlje udaljen oko $384 000 km$. Za koliko vremena svetlost (brzina $300 000 km/s$) stigne od Meseca do Zemlje?',
    ['Oko $1,3 s$', 'Oko $13 s$', 'Oko $0,8 s$', 'Oko $1,3 min$'],
    [K('$t = {s|v} = {384 000 km|300 000 km/s} = 1,28 s ≈ 1,3 s$.'),
     K('Kada su astronauti na Mesecu razgovarali sa Zemljom, između pitanja i odgovora prošlo bi bar $2,5 s$ (signal ide tamo i nazad).')],
    G([T('🌍', 0, 0, { vel: 34 }), T('🌕', 8, 0, { vel: 22 }), { lin: [[0.8, 0], [7.5, 0]], str: 1, b: 3, debljina: 2.5, crtaj: 1, trajanje: 1.3, ponovi: 1 }, T('384 000 km', 4.1, 0.6, { b: 3, vel: 13 })], { velicina: 260 }));

  proveri(340 * 2 / 2, 340);
  Z(2, 'Planinar vikne prema steni i čuje odjek posle $2 s$. Koliko je udaljena stena? (Brzina zvuka je $340 m/s$.)',
    ['$340 m$', '$680 m$', '$170 m$', '$1 360 m$'],
    [K('Za $2 s$ zvuk pređe $s = 340 m/s · 2 s = 680 m$.'),
     K('Taj put zvuk prelazi **dva puta**: do stene i nazad. Zato je udaljenost stene pola od toga: $d = 680 m : 2 = 340 m$.'),
     K('Na istom principu rade ehosonde na brodovima i slepi miševi.')],
    S('talas', { tip: 'jeka', e: '🧗', d: 'd = ?', t: 2 }));

  proveri(1800 / 1.5 - 1800 / 5, 840);
  Z(3, 'Put od kuće do škole je dug $1,8 km$. Koliko minuta ranije Luka stigne ako vozi bicikl brzinom $5 m/s$, umesto da pešači brzinom $1,5 m/s$?',
    ['$14 min$', '$6 min$', '$20 min$', '$3,5 min$'],
    [K('Pešice: $t_{1} = {1 800 m|1,5 m/s} = 1 200 s = 20 min$.', ['t1']),
     K('Biciklom: $t_{2} = {1 800 m|5 m/s} = 360 s = 6 min$.', ['t2']),
     K('Razlika: $20 min − 6 min = 14 min$.', ['d'])],
    S('kretanje', { tela: [{ e: '🚶', v: 1.5 }, { e: '🚴', v: 5 }], duzina: 1800, podeok: 300, natpisi: 2, tempo: 120, sat: false }),
    { crtez: G([...stubovi([['~pešice', 20, 1], ['~biciklom', 6, 2]], { jedinica: 'min', vis: 3.5, sir: 2, razmak: 1, k: [1, 2], id: ['t1', 't2'] }), mera(4.3, 1.05, 4.3, 3.5, '14 min', { k: 3, id: 'd', b: 3, oAt: [5.4, 2.3] })], { velicina: 260 }) });

  proveri(1.4 * 7 * 60, 588);
  Z(1, 'Pešak hoda stalnom brzinom $1,4 m/s$. Koliki put pređe za $7 min$?',
    ['$588 m$', '$9,8 m$', '$300 m$', '$5,88 km$'],
    [K('$t = 7 min = 7 · 60 s = 420 s$.'),
     K('$s = v · t = 1,4 m/s · 420 s = 588 m$.')],
    S('kretanje', { tela: [{ e: '🚶', v: 1.4 }], duzina: 600, podeok: 50, natpisi: 99, tempo: 30, sat: true, jedVreme: 's' }));

  {
    proveri((450 + 150) / 20, 30);
    const tunel = [{ lin: [[2, -0.2], [6.5, -0.2], [6.5, 1.6], [2, 1.6]], zatv: 1, b: 4, gusto: 1 }, T('~tunel', 4.25, 2, { vel: 13 })];
    const voz = (x, k, id) => [{ lin: [[x, 0], [x + 1.5, 0], [x + 1.5, 1], [x, 1]], zatv: 1, b: 0, ...(k !== undefined ? { k, id } : {}) }];
    Z(3, 'Voz dužine $150 m$ kreće se stalnom brzinom $20 m/s$ kroz tunel dug $450 m$. Koliko traje prolazak voza kroz tunel – od ulaska lokomotive do izlaska poslednjeg vagona?',
      ['$30 s$', '$22,5 s$', '$15 s$', '$7,5 s$'],
      [K('Kada lokomotiva uđe u tunel, prednji kraj voza mora da pređe ceo tunel ($450 m$), pa još dužinu voza ($150 m$) da bi i poslednji vagon izašao.', ['pocetak', 'kraj']),
       K('Ukupan put: $s = 450 m + 150 m = 600 m$.', ['s']),
       K('$t = {600 m|20 m/s} = 30 s$. (Zamka: $22,5 s$ je samo vreme za dužinu tunela.)')],
      G([tunel, voz(0.5), mera(2, -0.8, 6.5, -0.8, '450 m', { b: 4 }), mera(0.5, 1.4, 2, 1.4, '150 m', { b: 0 }), F(1.25, 0.5, 0.8, 0, { o: '20 m/s', b: 1, deb: 2.5 })], { velicina: 280 }),
      { crtez: G([tunel, voz(0.5, 1, 'pocetak'), voz(6.5, 1, 'kraj'), mera(2, -0.8, 8, -0.8, 's = 450 m + 150 m = 600 m', { k: 2, id: 's', b: 3 })], { velicina: 280 }) });
  }

  // ════════════════ 3. Relativnost kretanja ════════════════
  L('Relativnost kretanja');
  {
    proveri(20 + 1.5, 21.5);
    const crt = (zbir) => G([
      { lin: [[0, 0], [8, 0], [8, 1.3], [0, 1.3]], zatv: 1, b: 4, gusto: 1 }, T('🧍', 3.3, 2, { vel: 24 }),
      V(0, -0.8, 6, '~voz 20 m/s', 0, { k: zbir ? 1 : undefined, id: 'voz' }), V(3.6, 2.6, 0.9, '1,5 m/s', 1, { k: zbir ? 1 : undefined, id: 'put' }),
      ...(zbir ? [V(0, -2, 6.9, '21,5 m/s', 2, { k: 2, id: 'zbir', crtaj: true }), T('~u odnosu na zemlju', 3.5, -2.6, { k: 2, id: 'zbir', vel: 12, b: 2 })] : []),
    ], { velicina: 280 });
    Z(1, 'Voz se kreće brzinom $20 m/s$ u odnosu na zemlju. Putnik hoda kroz vagon brzinom $1,5 m/s$ u smeru kretanja voza. Kolika je brzina putnika u odnosu na zemlju?',
      ['$21,5 m/s$', '$18,5 m/s$', '$1,5 m/s$', '$20 m/s$'],
      [K('Putnika „nosi“ voz ($20 m/s$), a on se još pomera napred u odnosu na voz ($1,5 m/s$).', ['voz', 'put']),
       K('Kada su brzine istog smera, sabiraju se: $v = 20 m/s + 1,5 m/s = 21,5 m/s$.', ['zbir'])],
      crt(false), { crtez: crt(true) });
  }

  proveri(20 - 1.5, 18.5);
  Z(1, 'Voz se kreće brzinom $20 m/s$. Putnik hoda kroz vagon brzinom $1,5 m/s$ prema kraju voza (suprotno od kretanja voza). Kolika je brzina putnika u odnosu na zemlju?',
    ['$18,5 m/s$ u smeru kretanja voza', '$21,5 m/s$ u smeru kretanja voza', '$1,5 m/s$ suprotno od voza', '$18,5 m/s$ suprotno od voza'],
    [K('Brzine su suprotnih smerova, pa se oduzimaju: $v = 20 m/s − 1,5 m/s = 18,5 m/s$.'),
     K('Smer je smer veće brzine – putnik se u odnosu na zemlju i dalje kreće napred, zajedno sa vozom.')],
    G([{ lin: [[0, 0], [8, 0], [8, 1.3], [0, 1.3]], zatv: 1, b: 4, gusto: 1 }, T('🚶', 5, 2, { vel: 24 }), V(0, -0.8, 6, '20 m/s', 0), F(5.3, 2.6, -0.9, 0, { o: '1,5 m/s', b: 1 })], { velicina: 280 }));

  proveri(100 - 80, 20);
  Z(2, 'Dva automobila voze autoputem u istom smeru: jedan brzinom $100 km/h$, a drugi $80 km/h$. Kolika je brzina bržeg automobila u odnosu na sporiji?',
    ['$20 km/h$', '$180 km/h$', '$90 km/h$', '$0 km/h$'],
    [K('Vozaču sporijeg automobila izgleda da ga brži automobil prestiže samo brzinom razlike.'),
     K('U istom smeru brzine se oduzimaju: $v = 100 km/h − 80 km/h = 20 km/h$.'),
     K('Zato pretjecanje na autoputu traje dugo – za $1 min$ brži automobil odmakne samo oko $333 m$.')],
    S('kretanje', { tela: [{ e: '🚙', v: 100 / 3.6, o: '100 km/h' }, { e: '🚗', v: 80 / 3.6, o: '80 km/h' }], duzina: 300, podeok: 50, natpisi: 99, lenjir: false, sat: false, trajanje: 10 }));

  proveri(100 + 80, 180);
  Z(2, 'Dva automobila voze jedan prema drugom: jedan brzinom $100 km/h$, a drugi $80 km/h$. Kolikom brzinom se približavaju, tj. kolika je brzina jednog u odnosu na drugi?',
    ['$180 km/h$', '$20 km/h$', '$90 km/h$', '$100 km/h$'],
    [K('Kada se tela kreću jedno prema drugom, brzine se sabiraju: $v = 100 km/h + 80 km/h = 180 km/h$.'),
     K('Zato su čeoni sudari tako opasni – udarac je kao da jedan automobil stoji, a drugi u njega udari brzinom $180 km/h$.')],
    S('kretanje', { tela: [{ e: '🚙', v: 100 / 3.6, o: '100 km/h' }, { e: '🚗', v: -80 / 3.6, x0: 300, o: '80 km/h' }], duzina: 300, podeok: 50, natpisi: 99, lenjir: false, sat: false, trajanje: 6 }));

  proveri(4 + 1, 5); proveri(4 - 1, 3);
  Z(2, 'Čamac plovi brzinom $4 m/s$ u odnosu na vodu, a reka teče brzinom $1 m/s$. Kolika je brzina čamca u odnosu na obalu kada plovi niz reku, a kolika kada plovi uz reku?',
    ['$5 m/s$ niz reku, $3 m/s$ uz reku', '$4 m/s$ u oba slučaja', '$3 m/s$ niz reku, $5 m/s$ uz reku', '$5 m/s$ u oba slučaja'],
    [K('Niz reku voda „gura“ čamac: brzine se sabiraju, $4 m/s + 1 m/s = 5 m/s$.'),
     K('Uz reku čamac plovi protiv toka: $4 m/s − 1 m/s = 3 m/s$.', [],
       S('kretanje', { tela: [{ e: '🚣', v: 5, o: '5 m/s', staza: '~niz reku →', podloga: 'voda' }, { e: '🚣', v: -3, x0: 60, o: '3 m/s', staza: '~uz reku ←', podloga: 'voda' }], duzina: 60, podeok: 10, natpisi: 2, sat: true, trajanje: 12 }))],
    G([{ lin: [[0, 0], [8, 0], [8, 2], [0, 2]], zatv: 1, b: 0, gusto: 1 }, T('~reka', 0.8, 1.6, { vel: 12 }), F(2.8, 0.5, 1.2, 0, { o: '1 m/s', b: 4, deb: 2 }), F(4.8, 0.5, 1.2, 0, { b: 4, deb: 2 }), T('🚣', 4, 1.3, { vel: 26 }), F(4.4, 2.6, 2.4, 0, { o: '4 m/s', b: 1 })], { velicina: 260 }));

  proveri(600 / 5 + 600 / 3, 320);
  Z(3, 'Čamac plovi brzinom $4 m/s$ u odnosu na vodu. Reka teče brzinom $1 m/s$. Koliko traje put od $600 m$ niz reku i nazad do polazišta?',
    ['$320 s$', '$300 s$', '$240 s$', '$400 s$'],
    [K('Niz reku: $v_{1} = 4 + 1 = 5 m/s$, pa je $t_{1} = {600 m|5 m/s} = 120 s$.'),
     K('Uz reku: $v_{2} = 4 − 1 = 3 m/s$, pa je $t_{2} = {600 m|3 m/s} = 200 s$.'),
     K('Ukupno: $t = 120 s + 200 s = 320 s$. Ne $300 s$ (kao bez toka) – reka uz vodu „uzme“ više vremena nego što niz vodu „pokloni“.')],
    S('kretanje', { tela: [{ e: '🚣', faze: [{ t: 120, v: 5, o: '~niz reku' }, { t: 200, v: -3, o: '~uz reku' }], podloga: 'voda' }], duzina: 600, podeok: 100, natpisi: 2, tempo: 40, sat: false }));

  proveri(15 / (0.5 + 1), 10);
  Z(2, 'Pokretne stepenice se kreću brzinom $0,5 m/s$ i duge su $15 m$. Za koliko vremena stigne gore čovek koji po njima hoda naviše brzinom $1 m/s$ u odnosu na stepenice?',
    ['$10 s$', '$30 s$', '$15 s$', '$20 s$'],
    [K('U odnosu na zgradu čovek se kreće brzinom $v = 1 m/s + 0,5 m/s = 1,5 m/s$.'),
     K('$t = {15 m|1,5 m/s} = 10 s$. (Da je samo stajao, trebalo bi mu $30 s$.)')],
    G([{ lin: [[0, 0], [7, 4]], b: 4, debljina: 4 }, T('🧍', 1.6, 1.6, { vel: 26 }), F(2.4, 0.6, 1.4, 0.8, { o: '0,5 m/s', b: 4, deb: 2 }), F(2.2, 2.3, 1.75, 1, { o: '1 m/s', b: 1 }), mera(0.3, -0.5, 7.3, 3.5, '15 m', { b: 3, oAt: [4.6, 1.3] })], { velicina: 260 }));

  proveri(15 / (2 - 0.5), 10);
  Z(3, 'Pokretne stepenice duge $15 m$ idu naniže brzinom $0,5 m/s$. Dete se penje uz njih trčeći brzinom $2 m/s$ u odnosu na stepenice. Za koliko vremena stigne gore?',
    ['$10 s$', '$6 s$', '$7,5 s$', '$30 s$'],
    [K('Stepenice dete vraćaju naniže, pa se brzine oduzimaju: $v = 2 m/s − 0,5 m/s = 1,5 m/s$ (naviše, u odnosu na zgradu).'),
     K('$t = {15 m|1,5 m/s} = 10 s$.'),
     K('Kad bi dete trčalo sporije od $0,5 m/s$, stepenice bi ga odnele dole iako „ide gore“.')],
    G([{ lin: [[0, 0], [7, 4]], b: 4, debljina: 4 }, T('🏃', 2.4, 2, { vel: 26 }), F(4, 1.6, -1.4, -0.8, { o: '0,5 m/s', b: 4, deb: 2 }), F(2.8, 2.7, 1.75, 1, { o: '2 m/s', b: 1 })], { velicina: 260 }));

  {
    proveri((60 + 45) / (72 / 3.6 + 54 / 3.6), 3);
    Z(3, 'Dva voza se mimoilaze na susednim prugama. Prvi je dug $60 m$ i vozi $72 km/h$, a drugi je dug $45 m$ i vozi $54 km/h$ u suprotnom smeru. Koliko dugo putnik na stanici gleda kako se vozovi mimoilaze – od susreta lokomotiva do razdvajanja poslednjih vagona?',
      ['$3 s$', '$21 s$', '$1,5 s$', '$5 s$'],
      [K('Brzine u $m/s$: $72 km/h = 20 m/s$, $54 km/h = 15 m/s$.'),
       K('U odnosu na prvi voz, drugi se kreće brzinom $20 m/s + 15 m/s = 35 m/s$ (suprotni smerovi – sabiranje).'),
       K('Da bi se razdvojili, drugi voz mora da „prođe“ dužinu oba voza: $60 m + 45 m = 105 m$.'),
       K('$t = {105 m|35 m/s} = 3 s$.')],
      S('kretanje', { tela: [{ e: '🚆', v: 20, x0: 30, duzinaTela: 60 }, { e: '🚆', v: -15, x0: 140, duzinaTela: 45 }], duzina: 160, podeok: 20, natpisi: 99, lenjir: false, sat: false, trajanje: 7 }));
  }

  proveri(1400 / (800 - 100), 2);
  Z(2, 'Avion leti brzinom $800 km/h$ u odnosu na vazduh, a duva mu u susret (čeono) vetar brzinom $100 km/h$. Koliko traje let od $1 400 km$?',
    ['$2 h$', '$1,75 h$', '$1,56 h$', '$14 h$'],
    [K('Vetar nosi vazduh, a sa njim i avion – unazad. U odnosu na tlo avion leti brzinom $800 − 100 = 700 km/h$.'),
     K('$t = {1 400 km|700 km/h} = 2 h$. Sa vetrom u leđa isti let bi trajao samo oko $1 h 33 min$ ($900 km/h$).')],
    G([T('✈️', 2, 0, { vel: 30 }), F(2.8, 0.9, 2.6, 0, { o: '800 km/h', b: 0 }), F(7.4, -0.8, -2, 0, { o: '~vetar 100 km/h', b: 4, deb: 2 }), F(6.4, -1.5, -2, 0, { b: 4, deb: 2 })], { velicina: 260 }));

  // ════════════════ 4. Promenljivo kretanje i srednja brzina ════════════════
  L('Promenljivo kretanje i srednja brzina');
  proveri(120 / 1.5, 80);
  Z(1, 'Automobil je put od $120 km$ prešao za $1,5 h$, pri čemu je nekad vozio brže, a nekad sporije. Kolika je njegova srednja brzina?',
    ['$80 km/h$', '$180 km/h$', '$60 km/h$', '$121,5 km/h$'],
    [K('Srednja brzina je ukupan pređeni put podeljen ukupnim vremenom: $v_{sr} = {s|t}$.'),
     K('$v_{sr} = {120 km|1,5 h} = 80 km/h$.'),
     K('Brzinomer je pri tome mogao da pokazuje i $50$ i $110 km/h$ – srednja brzina ne govori kako se vozilo kretalo u pojedinim trenucima.')],
    S('kretanje', { tela: [{ e: '🚗', faze: [{ t: 0.5, v: 60 }, { t: 0.5, v: 100 }, { t: 0.5, v: 80 }] }], duzina: 120, podeok: 20, natpisi: 3, jedinica: 'km', jedVreme: 'h', tempo: 0.5, sat: false }));

  {
    proveri((60 + 90) / 3, 50);
    const g = grafik({ xmax: 3.5, ymax: 70, xk: 0.5, yk: 10, x: 't (h)', y: 'v (km/h)' });
    Z(2, 'Biciklistička tura: prvi deo od $60 km$ prešli su za $1 h$, a drugi deo od $90 km$ za $2 h$. Kolika je srednja brzina na celoj turi?',
      ['$50 km/h$', '$52,5 km/h$', '$45 km/h$', '$75 km/h$'],
      [K('Brzine po delovima: $60 km/h$ u prvom i $90 km : 2 h = 45 km/h$ u drugom delu.', ['d1', 'd2']),
       K('Ukupno: $s = 60 km + 90 km = 150 km$, $t = 1 h + 2 h = 3 h$.'),
       K('$v_{sr} = {150 km|3 h} = 50 km/h$. Nije $52,5 km/h$ (sredina brzina $60$ i $45$) – sporije su vozili duže, pa srednja brzina „naginje“ ka $45$.', ['sr'])],
      S('kretanje', { tela: [{ e: '🚴', faze: [{ t: 1, v: 60, o: '60 km' }, { t: 2, v: 45, o: '90 km' }] }], duzina: 150, podeok: 25, natpisi: 2, jedinica: 'km', jedVreme: 'h', tempo: 1, sat: true, lenjir: false }),
      { crtez: G([g.e, g.povrs([[0, 60], [1, 60]], { k: 1, id: 'd1', b: 0 }), g.povrs([[1, 45], [3, 45]], { k: 1, id: 'd2', b: 1 }), g.linija([[0, 60], [1, 60], [1, 45], [3, 45]]),
        { lin: [g.P(0, 50), g.P(3, 50)], b: 3, debljina: 2.5, isp: 1, k: 3, id: 'sr' }, g.tekst('~srednja 50', 3.2, 55, { k: 3, id: 'sr', b: 3 })], { velicina: 300 }) });
  }

  proveri((6 * 600 + 0 + 3 * 300) / 1200, 3.75);
  Z(2, 'Biciklista je vozio $10 min$ brzinom $6 m/s$, zatim je $5 min$ stajao na semaforu i kod prodavnice, pa vozio još $5 min$ brzinom $3 m/s$. Kolika je njegova srednja brzina za tih $20 min$?',
    ['$3,75 m/s$', '$4,5 m/s$', '$3 m/s$', '$5 m/s$'],
    [K('Putevi: $s_{1} = 6 m/s · 600 s = 3 600 m$, za vreme stajanja $0 m$, $s_{2} = 3 m/s · 300 s = 900 m$.'),
     K('Ukupno: $s = 4 500 m$, $t = 20 min = 1 200 s$.'),
     K('$v_{sr} = {4 500 m|1 200 s} = 3,75 m/s$. I vreme stajanja se računa u ukupno vreme!')],
    S('kretanje', { tela: [{ e: '🚴', faze: [{ t: 600, v: 6 }, { t: 300, v: 0, o: '~stoji' }, { t: 300, v: 3 }] }], duzina: 4500, podeok: 500, natpisi: 2, tempo: 150, sat: false }));

  proveri(2 * 60 * 30 / (60 + 30), 40);
  Z(3, 'Automobil je prvu polovinu puta vozio brzinom $60 km/h$, a drugu polovinu brzinom $30 km/h$. Kolika je srednja brzina na celom putu?',
    ['$40 km/h$', '$45 km/h$', '$50 km/h$', '$35 km/h$'],
    [K('Uzmimo da je ceo put $120 km$ (bilo koja dužina daje isti rezultat). Polovine su po $60 km$.'),
     K('Vremena: $t_{1} = {60 km|60 km/h} = 1 h$, $t_{2} = {60 km|30 km/h} = 2 h$.'),
     K('$v_{sr} = {120 km|3 h} = 40 km/h$ – manje od $45 km/h$, jer sporijom brzinom vozi duže.')],
    S('kretanje', { tela: [{ e: '🚗', faze: [{ t: 1, v: 60, o: '60 km/h' }, { t: 2, v: 30, o: '30 km/h' }] }], duzina: 120, podeok: 20, natpisi: 3, jedinica: 'km', jedVreme: 'h', tempo: 1, lenjir: true, sat: false }));

  proveri(400 / 50, 8);
  Z(1, 'Atletičarka je jedan krug na stazi dugoj $400 m$ istrčala za $50 s$. Kolika je njena srednja brzina?',
    ['$8 m/s$', '$20 000 m/s$', '$0,125 m/s$', '$80 m/s$'],
    [K('$v_{sr} = {s|t} = {400 m|50 s} = 8 m/s$.'),
     K('Ovde se računa dužina puta ($400 m$), iako se trkačica na kraju vratila na start.')],
    G([{ kr: 'O', r: 2.4, b: 4 }, { kr: 'O', r: 1.6, b: 4 }, T('🏃', 0, -2.4, { vel: 22 }), { l: 'O', r: 2.4, od: -90, do: 260, str: 1, b: 1, debljina: 2.5, crtaj: 1, trajanje: 3, ponovi: 1 }, T('400 m', 0, 0.3, { b: 3 }), T('50 s', 0, -0.5, { b: 3 })], { velicina: 220 }));

  proveri(90 / 1.5, 60);
  Z(2, 'Autobus je krenuo iz Beograda u $9:00$ i stigao u Novi Sad, udaljen $90 km$, u $10:30$. Kolika je srednja brzina autobusa?',
    ['$60 km/h$', '$90 km/h$', '$85,7 km/h$', '$135 km/h$'],
    [K('Vreme putovanja: od $9:00$ do $10:30$ protekne $1 h 30 min = 1,5 h$.'),
     K('$v_{sr} = {90 km|1,5 h} = 60 km/h$.'),
     K('Zamka: $10,5 − 9 = 1,5$ važi samo zato što je $30 min$ pola sata; „$10:30$“ nije $10,3 h$.')],
    S('kretanje', { tela: [{ e: '🚌', faze: [{ t: 0.4, v: 40 }, { t: 0.8, v: 80 }, { t: 0.3, v: 33.3 }] }], duzina: 90, podeok: 15, natpisi: 2, jedinica: 'km', jedVreme: 'h', tempo: 0.6, sat: false }));

  proveri(1800 / (15 * 60), 2);
  Z(2, 'Marija krene od kuće u $7:40$ i stigne u školu u $7:55$. Ako je put do škole dug $1,8 km$, kolika je njena srednja brzina?',
    ['$2 m/s$', '$120 m/s$', '$0,12 m/s$', '$1,8 m/s$'],
    [K('Vreme: od $7:40$ do $7:55$ protekne $15 min = 900 s$.'),
     K('Put: $s = 1,8 km = 1 800 m$.'),
     K('$v_{sr} = {1 800 m|900 s} = 2 m/s$ – Marija je žurila (obično se hoda oko $1,4 m/s$).')],
    null);

  proveri((800 * 2 + 500 * 1) / 3, 700);
  Z(2, 'Avion je $2 h$ leteo brzinom $800 km/h$, a zatim, zbog jakog čeonog vetra, još $1 h$ brzinom $500 km/h$. Kolika je srednja brzina leta?',
    ['$700 km/h$', '$650 km/h$', '$750 km/h$', '$1 300 km/h$'],
    [K('Putevi: $s_{1} = 800 · 2 = 1 600 km$, $s_{2} = 500 · 1 = 500 km$, ukupno $2 100 km$.'),
     K('$v_{sr} = {2 100 km|3 h} = 700 km/h$.')],
    S('kretanje', { tela: [{ e: '✈️', faze: [{ t: 2, v: 800, o: '800 km/h' }, { t: 1, v: 500, o: '500 km/h' }] }], duzina: 2100, podeok: 300, natpisi: 2, jedinica: 'km', jedVreme: 'h', tempo: 1, sat: true, lenjir: false }));

  {
    proveri((90 * 3 - 80 * 2) / 1, 110);
    const g = grafik({ xmax: 3.5, ymax: 120, xk: 0.5, yk: 20, x: 't (h)', y: 'v (km/h)' });
    Z(3, 'Porodica je prva $2 h$ putovanja vozila brzinom $80 km/h$. Kolikom brzinom treba da vozi sledeći sat da bi srednja brzina za ta $3 h$ bila $90 km/h$?',
      ['$110 km/h$', '$100 km/h$', '$90 km/h$', '$95 km/h$'],
      [K('Za srednju brzinu $90 km/h$ za $3 h$ treba preći $s = 90 · 3 = 270 km$.', ['ukupno']),
       K('Za prva $2 h$ pređeno je $80 · 2 = 160 km$.', ['prvi']),
       K('Za poslednji sat ostaje $270 − 160 = 110 km$, pa brzina mora biti $110 km/h$.', ['drugi'])],
      null,
      { crtez: G([g.e, g.povrs([[0, 80], [2, 80]], { k: 2, id: 'prvi', b: 0 }), g.povrs([[2, 110], [3, 110]], { k: 3, id: 'drugi', b: 1 }), g.linija([[0, 80], [2, 80], [2, 110], [3, 110]], { k: 3, id: 'drugi' }),
        { lin: [g.P(0, 90), g.P(3, 90)], b: 3, debljina: 2.5, isp: 1, k: 1, id: 'ukupno' }, g.tekst('~srednja 90', 1.5, 98, { k: 1, id: 'ukupno', b: 3 }), g.tekst('160 km', 1, 40, { k: 2, id: 'prvi' }), g.tekst('110 km', 2.5, 55, { k: 3, id: 'drugi' })], { velicina: 300 }) });
  }

  proveri(3 / (40 / 60), 4.5);
  Z(1, 'Planinar je stazu dugu $3 km$ prešao za $40 min$. Kolika je njegova srednja brzina u $km/h$?',
    ['$4,5 km/h$', '$7,5 km/h$', '$120 km/h$', '$13,3 km/h$'],
    [K('Vreme u satima: $40 min = {40|60} h = {2|3} h$.'),
     K('$v_{sr} = 3 km : {2|3} h = 3 · {3|2} km/h = 4,5 km/h$.')],
    S('kretanje', { tela: [{ e: '🧗', faze: [{ t: 15, v: 0.06 }, { t: 15, v: 0.09 }, { t: 10, v: 0.075 }] }], duzina: 3, podeok: 0.5, natpisi: 2, jedinica: 'km', jedVreme: 'min', tempo: 10, sat: false }));

  // ════════════════ 5. Grafičko predstavljanje kretanja ════════════════
  L('Grafičko predstavljanje kretanja');
  {
    proveri(20 / 4, 5);
    const g = grafik({ xmax: 6, ymax: 30, yk: 5, y: 's (m)' });
    Z(1, 'Na grafiku je prikazana zavisnost pređenog puta od vremena za kolica koja se kreću ravnomerno. Kolika je brzina kolica?',
      ['$5 m/s$', '$20 m/s$', '$4 m/s$', '$0,2 m/s$'],
      [K('Sa grafika očitavamo jednu tačku: za $t = 4 s$ pređeni put je $s = 20 m$.', ['p']),
       K('$v = {s|t} = {20 m|4 s} = 5 m/s$.'),
       K('Provera: svake sekunde put poraste za $5 m$ – linija je prava, pa je brzina stalna.')],
      S('grafik', { x: 't (s)', y: 's (m)', xmax: 6, ymax: 30, xk: 1, yk: 5, linije: [{ t: [[0, 0], [6, 30]] }], projekcije: [[4, 20]], telo: '🛒' }),
      { crtez: G([g.e, g.linija([[0, 0], [6, 30]], { crtaj: false }), g.proj(4, 20, { k: 1, id: 'p' }), g.tacka(4, 20, { k: 1, id: 'p' })], { velicina: 300 }) });
  }

  {
    proveri(3 * 6, 18);
    const g = grafik({ xmax: 7, ymax: 5, y: 'v (m/s)' });
    Z(1, 'Na grafiku je prikazana brzina pešaka u zavisnosti od vremena. Koliki put pređe pešak za $6 s$?',
      ['$18 m$', '$3 m$', '$2 m$', '$9 m$'],
      [K('Pešak se kreće stalnom brzinom $v = 3 m/s$ (vodoravna linija).'),
       K('$s = v · t = 3 m/s · 6 s = 18 m$.'),
       K('Na grafiku brzine pređeni put je **površina** ispod linije: pravougaonik $3 × 6 = 18$.', ['s'])],
      S('grafik', { x: 't (s)', y: 'v (m/s)', xmax: 7, ymax: 5, xk: 1, yk: 1, linije: [{ t: [[0, 3], [6, 3]] }] }),
      { crtez: G([g.e, g.povrs([[0, 3], [6, 3]], { k: 3, id: 's' }), g.linija([[0, 3], [6, 3]], { crtaj: false }), g.tekst('s = 18 m', 3, 1.5, { k: 3, id: 's' })], { velicina: 300 }) });
  }

  {
    proveri(30 / 5 / (15 / 5), 2);
    Z(2, 'Grafik prikazuje kretanje dva biciklista, $A$ i $B$, koji kreću istovremeno sa istog mesta. Ko je brži i koliko puta?',
      ['$A$, dva puta', '$B$, dva puta', '$A$, tri puta', 'Jednako su brzi'],
      [K('Biciklista $A$: za $5 s$ pređe $30 m$, $v_{A} = 6 m/s$.'),
       K('Biciklista $B$: za $5 s$ pređe $15 m$, $v_{B} = 3 m/s$.'),
       K('$v_{A} : v_{B} = 6 : 3 = 2$. Na grafiku puta brže telo ima strmiju liniju.')],
      S('grafik', { x: 't (s)', y: 's (m)', xmax: 6, ymax: 36, xk: 1, yk: 6, linije: [{ t: [[0, 0], [5, 30]], o: 'A' }, { t: [[0, 0], [5, 15]], o: 'B' }], projekcije: [[5, 30], [5, 15]] }));
  }

  {
    proveri(Math.round(20 / 6 * 10), 33);
    const g = grafik({ xmax: 7, ymax: 25, yk: 5, y: 's (m)' });
    Z(2, 'Grafik prikazuje kretanje psa u parku. Kolika je njegova srednja brzina za prvih $6 s$?',
      ['Oko $3,3 m/s$', '$5 m/s$', '$2,5 m/s$', '$0 m/s$, jer je stajao'],
      [K('Od $2$. do $4$. sekunde linija je vodoravna – pas je stajao (put se nije menjao).', ['st']),
       K('Za $6 s$ ukupno je prešao $20 m$.', ['kraj']),
       K('$v_{sr} = {20 m|6 s} ≈ 3,3 m/s$ – i vreme stajanja ulazi u računicu.')],
      S('grafik', { x: 't (s)', y: 's (m)', xmax: 7, ymax: 25, xk: 1, yk: 5, linije: [{ t: [[0, 0], [2, 10], [4, 10], [6, 20]] }], telo: '🐕' }),
      { crtez: G([g.e, g.linija([[0, 0], [2, 10], [4, 10], [6, 20]], { crtaj: false }), { lin: [g.P(2, 10), g.P(4, 10)], b: 1, debljina: 6, k: 1, id: 'st' }, g.proj(6, 20, { k: 2, id: 'kraj' })], { velicina: 300 }) });
  }

  {
    proveri(2 * 3 + 4 * 2, 14);
    const g = grafik({ xmax: 6, ymax: 5, y: 'v (m/s)' });
    Z(3, 'Na grafiku je prikazana brzina koturaljkaša. Koliki je put prešao za prvih $5 s$?',
      ['$14 m$', '$6 m$', '$20 m$', '$10 m$'],
      [K('Prve $3 s$ brzina je $2 m/s$: $s_{1} = 2 · 3 = 6 m$.', ['s1']),
       K('Sledeće $2 s$ brzina je $4 m/s$: $s_{2} = 4 · 2 = 8 m$.', ['s2']),
       K('Ukupno $s = 6 m + 8 m = 14 m$ – zbir površina dva pravougaonika ispod grafika.')],
      S('grafik', { x: 't (s)', y: 'v (m/s)', xmax: 6, ymax: 5, xk: 1, yk: 1, linije: [{ t: [[0, 2], [3, 2], [3, 4], [5, 4]] }] }),
      { crtez: G([g.e, g.povrs([[0, 2], [3, 2]], { k: 1, id: 's1', b: 0 }), g.povrs([[3, 4], [5, 4]], { k: 2, id: 's2', b: 1 }), g.linija([[0, 2], [3, 2], [3, 4], [5, 4]], { crtaj: false }), g.tekst('6 m', 1.5, 1, { k: 1, id: 's1' }), g.tekst('8 m', 4, 2, { k: 2, id: 's2' })], { velicina: 300 }) });
  }

  proveri((35 - 10) / 5, 5);
  Z(2, 'Grafik prikazuje udaljenost automobila od semafora u zavisnosti od vremena. Kolika je brzina automobila?',
    ['$5 m/s$', '$7 m/s$', '$2 m/s$', '$35 m/s$'],
    [K('Na početku ($t = 0$) automobil je već $10 m$ od semafora, a posle $5 s$ je na $35 m$.'),
     K('Za $5 s$ prešao je $35 m − 10 m = 25 m$.'),
     K('$v = {25 m|5 s} = 5 m/s$. Zamka: $35 : 5 = 7$ ne uzima u obzir početnih $10 m$.')],
    S('grafik', { x: 't (s)', y: 's (m)', xmax: 6, ymax: 40, xk: 1, yk: 5, linije: [{ t: [[0, 10], [6, 40]] }], projekcije: [[5, 35]] }));

  {
    proveri(30 + 1 * 10, 4 * 10);
    const g = grafik({ xmax: 12, ymax: 50, xk: 2, yk: 10, y: 's (m)' });
    Z(3, 'Grafik prikazuje kretanje dva tela duž iste prave. Kada i na kojoj udaljenosti od početka se ona sretnu?',
      ['Posle $10 s$, na $40 m$', 'Posle $5 s$, na $20 m$', 'Posle $10 s$, na $30 m$', 'Nikada se ne sretnu'],
      [K('Telo $A$ kreće sa početka brzinom $40 m : 10 s = 4 m/s$; telo $B$ je na početku već na $30 m$ i ide brzinom $1 m/s$.'),
       K('Susret je u preseku linija: tada su oba tela na istom mestu u isto vreme.', ['p']),
       K('Provera: posle $10 s$ telo $A$ je na $4 · 10 = 40 m$, a $B$ na $30 + 1 · 10 = 40 m$.', ['p'])],
      S('grafik', { x: 't (s)', y: 's (m)', xmax: 12, ymax: 50, xk: 2, yk: 10, linije: [{ t: [[0, 0], [12, 48]], o: 'A' }, { t: [[0, 30], [12, 42]], o: 'B', oPomak: [0, 24] }] }),
      { crtez: G([g.e, g.linija([[0, 0], [12, 48]], { crtaj: false }), g.linija([[0, 30], [12, 42]], { b: 1, crtaj: false }), g.proj(10, 40, { k: 2, id: 'p' }), g.tacka(10, 40, { k: 2, id: 'p' })], { velicina: 300 }) });
  }

  {
    const mali = (dx, tacke, o, k) => [
      { lin: [[dx, 0], [dx + 3, 0]], str: 1, b: 5, debljina: 1.5 }, { lin: [[dx, 0], [dx, 2.6]], str: 1, b: 5, debljina: 1.5 },
      { lin: tacke.map(([x, y]) => [r(dx + x), y]), b: k ? 2 : 0, debljina: 3 }, T(o, dx + 1.5, -0.5, { vel: 14 }), T('s', dx - 0.3, 2.6, { vel: 11 }), T('t', dx + 3.1, -0.3, { vel: 11 }),
    ];
    Z(1, 'Koji od ova četiri grafika zavisnosti pređenog puta od vremena prikazuje telo koje miruje?',
      ['$C$', '$A$', '$B$', '$D$'],
      [K('Telo koje miruje ne menja položaj – njegov put je sve vreme isti.'),
       K('Zato je linija na grafiku puta **vodoravna** (grafik $C$).', ['c']),
       K('Ostali grafici prikazuju kretanje: $A$ i $B$ ravnomerno (prave linije, $A$ brže), $D$ kretanje koje se usporava.')],
      G([mali(0, [[0, 0], [2.6, 2.4]], 'A'), mali(4, [[0, 0], [2.8, 1]], 'B'), mali(8, [[0, 1.2], [2.8, 1.2]], 'C'), mali(12, [[0, 0], [0.7, 1.2], [1.4, 1.8], [2.1, 2.1], [2.8, 2.2]], 'D')], { velicina: 300 }),
      { crtez: G([mali(8, [[0, 1.2], [2.8, 1.2]], 'C', true), T('~miruje', 9.5, 2.3, { k: 2, id: 'c', b: 2 })], { velicina: 200 }) });
  }

  {
    proveri(15 * 60, 900);
    const g = grafik({ xmax: 70, ymax: 20, xk: 10, yk: 5, y: 'v (m/s)' });
    Z(2, 'Grafik prikazuje brzinu voza tokom jednog minuta. Koliki put je voz prešao za to vreme?',
      ['$900 m$', '$15 m$', '$75 m$', '$9 km$'],
      [K('Voz se kreće stalnom brzinom $15 m/s$ tokom $60 s$.'),
       K('$s = 15 m/s · 60 s = 900 m$ – površina pravougaonika ispod linije.', ['s'])],
      S('grafik', { x: 't (s)', y: 'v (m/s)', xmax: 70, ymax: 20, xk: 10, yk: 5, linije: [{ t: [[0, 15], [60, 15]] }] }),
      { crtez: G([g.e, g.povrs([[0, 15], [60, 15]], { k: 1, id: 's' }), g.linija([[0, 15], [60, 15]], { crtaj: false }), g.tekst('900 m', 30, 7.5, { k: 1, id: 's' })], { velicina: 300 }) });
  }

  {
    proveri(4 * 7, 28);
    const g = grafik({ xmax: 8, ymax: 32, yk: 4, y: 's (m)' });
    Z(2, 'Merenjem kretanja igračke dobijene su tačke na grafiku (put u zavisnosti od vremena). Ako se igračka i dalje kreće isto, koliki put pređe za $7 s$?',
      ['$28 m$', '$21 m$', '$12 m$', '$16 m$'],
      [K('Tačke leže na pravoj kroz početak: svake sekunde put poraste za $4 m$, pa je $v = 4 m/s$.'),
       K('Nastavljamo pravu (isprekidano): $s = 4 m/s · 7 s = 28 m$.', ['dalje'])],
      G([g.e, [1, 2, 3].map((t) => g.tacka(t, 4 * t))], { velicina: 300 }),
      { crtez: G([g.e, [1, 2, 3].map((t) => g.tacka(t, 4 * t)), { ...g.linija([[0, 0], [7, 28]], { k: 2, id: 'dalje', b: 1 }), isp: 1 }, g.proj(7, 28, { k: 2, id: 'dalje' })], { velicina: 300 }) });
  }

  // ════════════════ 6. Susret i sustizanje ════════════════
  L('Susret i sustizanje');
  {
    proveri(3600 / (4 + 5), 400);
    const g = grafik({ xmax: 500, ymax: 3600, xk: 100, yk: 600, y: 's (m)', x: 't (s)' });
    Z(2, 'Dva biciklista krenu istovremeno jedan prema drugom iz mesta udaljenih $3,6 km$. Prvi vozi brzinom $4 m/s$, a drugi $5 m/s$. Posle koliko vremena će se sresti?',
      ['$400 s$', '$900 s$', '$720 s$', '$3 600 s$'],
      [K('Svake sekunde razmak između njih se smanji za $4 m + 5 m = 9 m$ (brzina približavanja).'),
       K('Treba da „potroše“ ceo razmak od $3 600 m$: $t = {3 600 m|9 m/s} = 400 s$ (oko $6 min 40 s$).', ['p']),
       K('Na grafiku: susret je u preseku linija dva biciklista.', ['p'])],
      S('kretanje', { tela: [{ e: '🚴', v: 4 }, { e: '🚴', v: -5, x0: 3600 }], duzina: 3600, podeok: 600, natpisi: 2, tempo: 80, sat: false }),
      { crtez: G([g.e, g.linija([[0, 0], [450, 1800]]), g.linija([[0, 3600], [450, 1350]], { b: 1 }), g.proj(400, 1600, { k: 2, id: 'p' }), g.tacka(400, 1600, { k: 2, id: 'p' })], { velicina: 300 }) });
  }

  proveri(4 * 400, 1600);
  Z(2, 'Iz mesta $A$ i $B$, udaljenih $3,6 km$, krenu istovremeno jedan prema drugom dva biciklista – iz $A$ brzinom $4 m/s$, a iz $B$ brzinom $5 m/s$. Na kojoj udaljenosti od mesta $A$ će se sresti?',
    ['$1,6 km$', '$2 km$', '$1,8 km$', '$0,4 km$'],
    [K('Približavaju se brzinom $4 + 5 = 9 m/s$, pa se sretnu posle $t = 3 600 m : 9 m/s = 400 s$.'),
     K('Za to vreme prvi pređe $s_{A} = 4 m/s · 400 s = 1 600 m = 1,6 km$ (a drugi $2 km$).', [],
       S('kretanje', { tela: [{ e: '🚴', v: 4, o: '4 m/s' }, { e: '🚴', v: -5, x0: 3600, o: '5 m/s' }], duzina: 3600, podeok: 400, natpisi: 2, tempo: 80, sat: true, trajanje: 400 })),
     K('Brži biciklista pređe veći deo puta, a sporiji manji – zato susret nije na sredini.')],
    G([T('A', 0, -0.6), T('B', 8, -0.6), { lin: [[0, 0], [8, 0]], b: 4, debljina: 2 }, T('🚴', 0.4, 0.6, { vel: 24 }), T('🚴', 7.6, 0.6, { vel: 24 }), F(0.8, 1.4, 1.2, 0, { o: '4 m/s', b: 0 }), F(7.2, 1.4, -1.5, 0, { o: '5 m/s', b: 1 }), mera(0, -1.4, 8, -1.4, '3,6 km', { b: 4 })], { velicina: 260 }));

  proveri(20 / (8 - 6), 10);
  Z(2, 'Pas juri mačku koja je $20 m$ ispred njega. Pas trči brzinom $8 m/s$, a mačka beži brzinom $6 m/s$. Za koliko sekundi bi pas stigao mačku (da ona ne skoči na drvo)?',
    ['$10 s$', '$1,4 s$', '$2,5 s$', '$3,3 s$'],
    [K('Kad jure u istom smeru, razmak se smanjuje brzinom razlike: $8 m/s − 6 m/s = 2 m/s$.'),
     K('$t = {20 m|2 m/s} = 10 s$.')],
    S('kretanje', { tela: [{ e: '🐕', v: 8 }, { e: '🐈', v: 6, x0: 20 }], duzina: 100, podeok: 10, natpisi: 2, sat: false, trajanje: 10.5 }));

  proveri(1800 / (126 / 3.6 - 90 / 3.6), 180);
  Z(3, 'Policijski automobil (brzina $126 km/h$) juri automobil koji beži brzinom $90 km/h$ i udaljen je $1,8 km$. Za koliko minuta će ga stići?',
    ['$3 min$', '$0,8 min$', '$50 min$', '$1,2 min$'],
    [K('Razlika brzina: $126 km/h − 90 km/h = 36 km/h = 10 m/s$.'),
     K('$t = {1 800 m|10 m/s} = 180 s = 3 min$.'),
     K('Ili u $km$ i satima: $1,8 km : 36 km/h = 0,05 h = 3 min$.')],
    S('kretanje', { tela: [{ e: '🚓', v: 35 }, { e: '🚗', v: 25, x0: 1800 }], duzina: 6600, podeok: 600, natpisi: 99, lenjir: false, tempo: 30, sat: false, trajanje: 190 }));

  proveri(240 / (70 + 50), 2);
  Z(2, 'Iz dva grada udaljena $240 km$ istovremeno krenu jedan prema drugom dva voza, brzinama $70 km/h$ i $50 km/h$. Posle koliko sati će se mimoići?',
    ['$2 h$', '$12 h$', '$4,8 h$', '$3,4 h$'],
    [K('Približavaju se brzinom $70 + 50 = 120 km/h$.'),
     K('$t = {240 km|120 km/h} = 2 h$. Do tada prvi pređe $140 km$, a drugi $100 km$.')],
    S('kretanje', { tela: [{ e: '🚆', v: 70, duzinaTela: 8000 }, { e: '🚆', v: -50, x0: 240, duzinaTela: 8000 }], duzina: 240, podeok: 40, natpisi: 2, jedinica: 'km', jedVreme: 'h', tempo: 1, sat: false, trajanje: 2.6 }));

  {
    proveri(60 / (90 - 60), 2);
    const g = grafik({ xmax: 4, ymax: 300, xk: 1, yk: 60, x: 't (h)', y: 's (km)' });
    Z(3, 'Kamion krene iz grada u $8:00$ brzinom $60 km/h$. Istim putem, iz istog grada, u $9:00$ krene automobil brzinom $90 km/h$. U koliko sati će automobil stići kamion?',
      ['U $11:00$', 'U $10:00$', 'U $9:40$', 'U $12:00$'],
      [K('Do $9:00$ kamion odmakne $60 km$.', ['pred']),
       K('Automobil je brži za $30 km/h$, pa razmak od $60 km$ nadoknadi za $60 : 30 = 2 h$.'),
       K('Sustizanje je u $9:00 + 2 h = 11:00$, $180 km$ od grada (kamion: $60 · 3 = 180$, auto: $90 · 2 = 180$).', ['p'])],
      S('kretanje', { tela: [{ e: '🚚', v: 60 }, { e: '🚗', faze: [{ t: 1, v: 0 }, { t: 2.2, v: 90 }] }], duzina: 200, podeok: 20, natpisi: 99, jedinica: 'km', jedVreme: 'h', tempo: 1, sat: false, trajanje: 3.2 }),
      { crtez: G([g.e, g.linija([[0, 0], [4, 240]]), g.linija([[1, 0], [4, 270]], { b: 1 }), g.tekst('~kamion', 3.6, 200), g.tekst('~auto', 3.5, 285, { b: 1 }), g.proj(1, 60, { k: 1, id: 'pred' }), g.proj(3, 180, { k: 3, id: 'p' }), g.tacka(3, 180, { k: 3, id: 'p' }), g.tekst('8:00', 0, -40, { vel: 11 }), g.tekst('11:00', 3, -40, { vel: 11, k: 3, id: 'p' })], { velicina: 300 }) });
  }

  proveri(400 / (6 - 5), 400);
  Z(3, 'Dva trkača krenu istovremeno sa istog mesta na kružnoj stazi dugoj $400 m$, brzinama $5 m/s$ i $6 m/s$. Posle koliko vremena će brži trkač prvi put prestići sporijeg za ceo krug?',
    ['$400 s$', '$80 s$', '$36 s$', '$66,7 s$'],
    [K('Da bi ga „preklopio“, brži trkač mora da pretrči jedan krug ($400 m$) više od sporijeg.'),
     K('Svake sekunde brži odmakne $6 − 5 = 1 m$.'),
     K('$t = {400 m|1 m/s} = 400 s$ – za to vreme brži pretrči $2 400 m$ (6 krugova), a sporiji $2 000 m$ (5 krugova).')],
    G([{ kr: 'O', r: 2.4, b: 4 }, { kr: 'O', r: 1.6, b: 4 }, T('🏃', 1.2, -2.6, { vel: 20 }), T('🏃', -1.2, -2.6, { vel: 20 }),
      { l: 'O', r: 2.9, od: -90, do: 265, str: 1, b: 0, debljina: 2.5, crtaj: 1, trajanje: 2.5, ponovi: 1 }, T('6 m/s', 0, 3.4, { b: 0 }), T('5 m/s', 0, 0.3, { b: 1 }), T('400 m', 0, -0.4, { b: 3, vel: 12 })], { velicina: 220 }));

  proveri(300 / (50 + 70), 2.5);
  Z(2, 'Iz istog mesta istovremeno krenu dva automobila u suprotnim smerovima, brzinama $50 km/h$ i $70 km/h$. Posle koliko vremena će biti udaljeni $300 km$?',
    ['$2 h 30 min$', '$15 h$', '$2 h 50 min$', '$6 h$'],
    [K('Kada se udaljavaju u suprotnim smerovima, razmak raste brzinom $50 + 70 = 120 km/h$.'),
     K('$t = {300 km|120 km/h} = 2,5 h = 2 h 30 min$.')],
    S('kretanje', { tela: [{ e: '🚗', v: -50, x0: 150 }, { e: '🚙', v: 70, x0: 150 }], duzina: 330, podeok: 30, natpisi: 99, jedinica: 'km', jedVreme: 'h', tempo: 1, lenjir: false, sat: false, trajanje: 2.2 }));

  proveri(600 / (1.4 + 1.6), 200);
  Z(1, 'Ana i Marko krenu jedno prema drugom iz svojih kuća, udaljenih $600 m$. Ana hoda brzinom $1,4 m/s$, a Marko $1,6 m/s$. Posle koliko vremena će se sresti?',
    ['$200 s$', '$400 s$', '$375 s$', '$20 s$'],
    [K('Približavaju se brzinom $1,4 + 1,6 = 3 m/s$.'),
     K('$t = {600 m|3 m/s} = 200 s = 3 min 20 s$.')],
    S('kretanje', { tela: [{ e: '👧', v: 1.4 }, { e: '👦', v: -1.6, x0: 600 }], duzina: 600, podeok: 100, natpisi: 2, tempo: 40, sat: false }));

  {
    proveri(4 * 120 / (6 - 4), 240);
    const g = grafik({ xmax: 400, ymax: 1800, xk: 60, yk: 300, y: 's (m)' });
    Z(3, 'Biciklista krene iz parka brzinom $4 m/s$. Posle $2 min$ za njim krene drugi biciklista brzinom $6 m/s$. Koliko dugo vozi drugi biciklista dok ne stigne prvog?',
      ['$4 min$', '$2 min$', '$6 min$', '$1 min 20 s$'],
      [K('Za $2 min = 120 s$ prvi odmakne $4 m/s · 120 s = 480 m$.', ['pred']),
       K('Drugi je brži za $2 m/s$: $t = {480 m|2 m/s} = 240 s = 4 min$.'),
       K('Susret je $6 m/s · 240 s = 1 440 m$ od parka.', ['p'])],
      S('kretanje', { tela: [{ e: '🚴', v: 4 }, { e: '🚴', faze: [{ t: 120, v: 0 }, { t: 280, v: 6 }] }], duzina: 1800, podeok: 300, natpisi: 99, tempo: 50, sat: false, trajanje: 380 }),
      { crtez: G([g.e, g.linija([[0, 0], [400, 1600]]), g.linija([[120, 0], [400, 1680]], { b: 1 }), g.proj(120, 480, { k: 1, id: 'pred' }), g.proj(360, 1440, { k: 3, id: 'p' }), g.tacka(360, 1440, { k: 3, id: 'p' })], { velicina: 300 }) });
  }
};
