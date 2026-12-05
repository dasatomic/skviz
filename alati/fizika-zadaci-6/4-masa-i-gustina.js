// Tema 4: Masa i gustina – merenje mase vagom, gustina, masa i zapremina pomoću gustine
module.exports = ({ L, Z, K, G, S, proveri, b, r, F, T, mera, stubovi, kutija, kocka }) => {
  const teg = (m) => ({ m, o: m >= 1000 ? `${b(m / 1000)} kg` : `${m} g` });

  // ════════════════ 16. Masa i merenje mase ════════════════
  L('Masa i merenje mase');
  proveri(100 + 50 + 20, 170);
  Z(1, 'Jabuka na terazijama je u ravnoteži sa tegovima od $100 g$, $50 g$ i $20 g$. Kolika je masa jabuke?',
    ['$170 g$', '$100 g$', '$1 700 g$', '$150 g$'],
    [K('Terazije su u ravnoteži kada su mase na oba tasa jednake.'),
     K('Masa jabuke je zbir masa tegova: $100 g + 50 g + 20 g = 170 g$.')],
    S('merenje', { tip: 'vaga', ravnoteza: true, levo: [{ e: '🍎', m: 170, o: '?' }], desno: [teg(100), teg(50), teg(20)] }));

  proveri(400 / 2, 200);
  Z(2, 'Na levom tasu terazija su dve jabuke i jedna kruška, a na desnom ista takva kruška i tegovi ukupne mase $400 g$. Terazije su u ravnoteži. Kolika je masa jedne jabuke?',
    ['$200 g$', '$400 g$', '$133 g$', '$100 g$'],
    [K('Ako sa oba tasa skinemo po jednu krušku, ravnoteža ostaje (skinuli smo jednake mase).'),
     K('Ostaje: dve jabuke = $400 g$, pa je jedna jabuka $400 g : 2 = 200 g$.', [],
       S('merenje', { tip: 'vaga', ravnoteza: true, levo: [{ e: '🍎', m: 200 }, { e: '🍎', m: 200 }], desno: [teg(200), teg(200)] }))],
    S('merenje', { tip: 'vaga', ravnoteza: true, levo: [{ e: '🍎', m: 200 }, { e: '🍎', m: 200 }, { e: '🍐', m: 150 }], desno: [{ e: '🍐', m: 150 }, teg(200), teg(200)] }));

  Z(1, 'Kocka leda mase $2 kg$ se potpuno istopila. Kolika je masa dobijene vode?',
    ['$2 kg$', 'Manja od $2 kg$', 'Veća od $2 kg$', 'Zavisi od temperature vode'],
    [K('Pri topljenju se menjaju oblik, zapremina i gustina, ali se količina supstance ne menja.'),
     K('Masa ostaje ista: $2 kg$. (Led ima veću zapreminu od vode iste mase – zato pliva.)')],
    S('merenje', { tip: 'vaga', ravnoteza: true, levo: [{ e: '🧊', m: 2000, o: '2 kg' }], desno: [{ e: '💧', m: 2000, o: '?' }] }));

  proveri(1000 + 5 * 200, 2000);
  Z(2, 'Na vagu su stavljeni kesa brašna od $1 kg$ i $5$ kesica šećera od po $200 g$. Šta pokazuje vaga?',
    ['$2 kg$', '$1 005 g$', '$1,2 kg$', '$6 kg$'],
    [K('Šećer: $5 · 200 g = 1 000 g = 1 kg$.'),
     K('Ukupno: $1 kg + 1 kg = 2 kg$.')],
    S('merenje', { tip: 'vaga', levo: [{ e: '🛍️', m: 1000, o: '1 kg' }, { e: '🍬', m: 1000, o: '5 · 200 g' }], desno: [], ravnoteza: false }));

  proveri(10000 / 2, 5000);
  Z(2, 'Novčić ima masu $2 g$. Koliko novčića ima u kesi sa $10 kg$ novčića?',
    ['$5 000$', '$500$', '$20$', '$50 000$'],
    [K('$10 kg = 10 000 g$.'),
     K('Broj novčića: $10 000 g : 2 g = 5 000$. Brojanje vaganjem koriste i banke.')],
    S('merenje', { tip: 'vaga', ravnoteza: true, levo: [{ e: '🪙', m: 10000, o: '?' }], desno: [teg(10000)] }));

  Z(3, 'Od $9$ klikera istog izgleda jedan je malo teži od ostalih. Koliko je najmanje merenja na terazijama (bez tegova) potrebno da se on sigurno pronađe?',
    ['$2$', '$1$', '$3$', '$8$'],
    [K('Podelimo klikere u tri grupe po tri. Na tasove stavimo dve grupe: ako su u ravnoteži, teži je u trećoj grupi, a ako nisu – na tasu koji je pretegao.'),
     K('Sada od te tri stavimo po jedan na svaki tas: teži tas ga pokazuje, a ako je ravnoteža – to je treći kliker. Dovoljna su $2$ merenja.', [],
       S('merenje', { tip: 'vaga', levo: [{ e: '🔵', m: 11 }], desno: [{ e: '🔵', m: 10 }] }))],
    S('merenje', { tip: 'vaga', levo: [{ e: '🔵', m: 10 }, { e: '🔵', m: 10 }, { e: '🔵', m: 11 }], desno: [{ e: '🔵', m: 10 }, { e: '🔵', m: 10 }, { e: '🔵', m: 10 }] }));

  proveri(1800 - 300, 1500);
  Z(1, 'Prazna kutija ima masu $300 g$, a kutija puna keksa $1,8 kg$. Kolika je masa keksa?',
    ['$1,5 kg$', '$2,1 kg$', '$1,77 kg$', '$1,5 g$'],
    [K('Pretvaramo u iste jedinice: $1,8 kg = 1 800 g$.'),
     K('$1 800 g − 300 g = 1 500 g = 1,5 kg$. Masu kutije zovemo „tara“, a masu sadržaja „neto“.')],
    S('merenje', { tip: 'vaga', ravnoteza: true, levo: [{ e: '📦', m: 1800, o: '1,8 kg' }], desno: [teg(1000), teg(500), teg(200), teg(100)] }));

  proveri(630 - 8 * 75, 30);
  Z(2, 'U liftu piše: „najviše $630 kg$ ili $8$ osoba“. Ako uđe $8$ osoba prosečne mase $75 kg$, koliko još tereta (najviše) sme da se unese?',
    ['$30 kg$', '$0 kg$', '$75 kg$', '$555 kg$'],
    [K('Masa osoba: $8 · 75 kg = 600 kg$.'),
     K('Do dozvoljenih $630 kg$ ostaje $30 kg$.')],
    G([{ lin: [[0, 0], [4, 0], [4, 5], [0, 5]], zatv: 1, b: 4, gusto: 1 }, ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => T('🧍', 0.6 + (i % 4) * 0.95, i < 4 ? 1 : 2.8, { vel: 22 })), T('~maks. 630 kg', 2, 4.4, { vel: 12, b: 1 })], { velicina: 200 }));

  proveri((1.2 - 0.8) / 8, 0.05); proveri(1.2 - 20 * 0.05, 0.2);
  Z(3, 'Kutija sa $20$ jednakih kocki ima masu $1,2 kg$, a ista kutija sa $12$ takvih kocki $0,8 kg$. Kolika je masa prazne kutije?',
    ['$200 g$', '$400 g$', '$50 g$', '$0 g$'],
    [K('Razlika je $8$ kocki: $1,2 kg − 0,8 kg = 0,4 kg$, pa je jedna kocka $400 g : 8 = 50 g$.'),
     K('$20$ kocki ima masu $20 · 50 g = 1 000 g$.'),
     K('Kutija: $1 200 g − 1 000 g = 200 g$.')],
    S('merenje', { tip: 'vaga', ravnoteza: true, levo: [{ e: '📦', m: 1200, o: '20 kocki' }], desno: [teg(1000), teg(200)] }));

  proveri(500 + 200 + 50 + 20 + 5, 775);
  Z(1, 'Na tasu vage su tegovi od $500 g$, $200 g$, $50 g$, $20 g$ i $5 g$, i vaga je u ravnoteži sa paketom. Kolika je masa paketa?',
    ['$775 g$', '$577 g$', '$725 g$', '$7,75 g$'],
    [K('Saberemo sve tegove: $500 + 200 + 50 + 20 + 5 = 775 g$.')],
    S('merenje', { tip: 'vaga', ravnoteza: true, levo: [{ e: '📦', m: 775, o: '?' }], desno: [teg(500), teg(200), teg(50), teg(20), teg(5)] }));

  // ════════════════ 17. Gustina ════════════════
  L('Gustina');
  proveri(270 / 100, 2.7);
  Z(1, 'Telo mase $270 g$ ima zapreminu $100 cm^{3}$. Kolika je gustina supstance od koje je napravljeno?',
    ['$2,7 g/cm^{3}$', '$27 000 g/cm^{3}$', '$0,37 g/cm^{3}$', '$370 g/cm^{3}$'],
    [K('Gustina je masa jedinice zapremine: $ρ = {m|V}$.'),
     K('$ρ = {270 g|100 cm^{3}} = 2,7 g/cm^{3}$ – to je gustina aluminijuma.')],
    S('merenje', { tip: 'vaga', ravnoteza: true, levo: [{ e: '🧱', m: 270, o: 'V = 100 cm³' }], desno: [teg(200), teg(50), teg(20)] }));

  proveri(237 / (2 * 3 * 5), 7.9);
  Z(2, 'Metalni kvadar ima ivice $2 cm$, $3 cm$ i $5 cm$, a masu $237 g$. Kolika je njegova gustina?',
    ['$7,9 g/cm^{3}$', '$23,7 g/cm^{3}$', '$79 g/cm^{3}$', '$0,13 g/cm^{3}$'],
    [K('Zapremina: $V = 2 cm · 3 cm · 5 cm = 30 cm^{3}$.'),
     K('$ρ = {237 g|30 cm^{3}} = 7,9 g/cm^{3}$ – kvadar je od gvožđa (čelika).')],
    kutija(5, 2, 3, ['5 cm', '2 cm', '3 cm'], { velicina: 200 }));

  proveri(2.7 * 1000, 2700);
  Z(2, 'Gustina aluminijuma je $2,7 g/cm^{3}$. Kolika je ta gustina u $kg/m^{3}$?',
    ['$2 700 kg/m^{3}$', '$2,7 kg/m^{3}$', '$270 kg/m^{3}$', '$27 000 kg/m^{3}$'],
    [K('$1 g/cm^{3} = {0,001 kg|0,000 001 m^{3}} = 1 000 kg/m^{3}$.'),
     K('$2,7 g/cm^{3} = 2,7 · 1 000 kg/m^{3} = 2 700 kg/m^{3}$. Isto pravilo važi za vodu: $1 g/cm^{3} = 1 000 kg/m^{3}$.')],
    kocka(3, [{ tx: '1 cm³ → 2,7 g', at3: [1.5, -0.8, 0], b: 3 }], { imena: false, velicina: 180 }));

  proveri(71000 / 100, 710);
  Z(2, 'U rezervoaru benzinske pumpe nalazi se $71 000 kg$ benzina, a zapremina rezervoara je $100 000 l$. Kolika je gustina benzina?',
    ['$710 kg/m^{3}$', '$0,71 kg/m^{3}$', '$7 100 kg/m^{3}$', '$71 kg/m^{3}$'],
    [K('$100 000 l = 100 m^{3}$ (jer je $1 m^{3} = 1 000 l$).'),
     K('$ρ = {71 000 kg|100 m^{3}} = 710 kg/m^{3}$ – benzin je ređi od vode, pa pliva po njoj.')],
    G([{ lin: [[0, 0], [7, 0], [7, 3], [0, 3]], zatv: 1, b: 3, gusto: 1 }, T('⛽', 8, 1.5, { vel: 30 }), T('71 000 kg', 3.5, 2, { vel: 14 }), T('100 000 l', 3.5, 1, { vel: 14 })], { velicina: 240 }));

  proveri(104 / 40, 2.6);
  Z(2, 'Masa kamena izmerena na vagi je $104 g$, a zapremina je određena menzurom (slika). Kolika je gustina kamena?',
    ['$2,6 g/cm^{3}$', '$1,04 g/cm^{3}$', '$4 160 g/cm^{3}$', '$1,3 g/cm^{3}$'],
    [K('Iz menzure: $V = 90 ml − 50 ml = 40 cm^{3}$.'),
     K('$ρ = {104 g|40 cm^{3}} = 2,6 g/cm^{3}$ – tipična gustina stene (npr. granita).')],
    S('merenje', { tip: 'menzura', max: 100, podeok: 5, natpisi: 2, V1: 50, V2: 90, e: '🪨', jed: 'ml' }));

  proveri(60 / 80, 0.75);
  Z(2, 'Kocka mase $60 g$ ima zapreminu $80 cm^{3}$. Da li će plutati na vodi ($1 g/cm^{3}$)?',
    ['Da, jer joj je gustina $0,75 g/cm^{3}$, manja od gustine vode', 'Ne, jer joj je gustina $1,33 g/cm^{3}$', 'Ne, jer je masa veća od $50 g$', 'Da, jer joj je gustina $75 g/cm^{3}$'],
    [K('$ρ = {60 g|80 cm^{3}} = 0,75 g/cm^{3}$.'),
     K('Telo manje gustine od tečnosti pluta na njoj. Kocka će plivati, a pod vodom će biti $75 \\%$ njene zapremine.', [],
       S('tecnost', { tip: 'plivanje', tela: [{ ro: 750, o: '0,75 g/cm³' }] }))],
    kocka(3, [{ tx: '60 g, 80 cm³', at3: [1.5, -0.8, 0], b: 3 }], { imena: false, velicina: 180 }));

  proveri((166 - 120) / 50, 0.92);
  Z(2, 'Prazna menzura ima masu $120 g$. Kada se u nju sipa $50 ml$ ulja, masa je $166 g$. Kolika je gustina ulja?',
    ['$0,92 g/cm^{3}$', '$3,32 g/cm^{3}$', '$2,4 g/cm^{3}$', '$1,08 g/cm^{3}$'],
    [K('Masa ulja: $166 g − 120 g = 46 g$.'),
     K('$ρ = {46 g|50 cm^{3}} = 0,92 g/cm^{3}$. Zato ulje u supi pliva po vrhu.')],
    S('merenje', { tip: 'menzura', max: 100, podeok: 5, natpisi: 2, V1: 50, oznake: false, jed: 'ml', tecnost: '~ulje' }));

  Z(1, 'Šta ima veću gustinu: kilogram gvožđa ili kilogram perja?',
    ['Gvožđe', 'Perje', 'Imaju istu gustinu jer imaju istu masu', 'Ne može se odrediti'],
    [K('Mase su iste, ali kilogram perja zauzima ogromnu zapreminu, a kilogram gvožđa malu kocku stranice oko $5 cm$.'),
     K('Gustina je masa podeljena zapreminom – manja zapremina pri istoj masi znači veću gustinu: gvožđe ($7 900 kg/m^{3}$).')],
    S('merenje', { tip: 'vaga', ravnoteza: true, levo: [{ e: '🔩', m: 1000, o: '1 kg' }], desno: [{ e: '🪶', m: 1000, o: '1 kg' }] }));

  proveri(900 / 0.9, 1000);
  Z(3, 'Gustina vode je $1 g/cm^{3}$, a leda $0,9 g/cm^{3}$. Kolika je zapremina leda koji nastane kada se zaledi $900 g$ vode?',
    ['$1 000 cm^{3}$', '$900 cm^{3}$', '$810 cm^{3}$', '$990 cm^{3}$'],
    [K('Pri zaleđivanju masa ostaje ista: $900 g$.'),
     K('$V = {m|ρ} = {900 g|0,9 g/cm^{3}} = 1 000 cm^{3}$.'),
     K('Voda se pri zaleđivanju širi za oko $11 \\%$ – zato puca flaša puna vode zaboravljena u zamrzivaču.')],
    S('merenje', { tip: 'menzura', max: 1200, podeok: 50, natpisi: 4, V1: 900, oznake: false, jed: 'ml' }));

  proveri(8.9 / 0.001, 8900);
  Z(2, 'Kocka ivice $10 cm$ ima masu $8,9 kg$. Kolika je gustina materijala u $kg/m^{3}$?',
    ['$8 900 kg/m^{3}$', '$8,9 kg/m^{3}$', '$890 kg/m^{3}$', '$89 kg/m^{3}$'],
    [K('$V = 0,1 m · 0,1 m · 0,1 m = 0,001 m^{3}$.'),
     K('$ρ = {8,9 kg|0,001 m^{3}} = 8 900 kg/m^{3}$ – to je bakar.')],
    kocka(3, [{ tx: '10 cm', at3: [1.5, -0.6, 0], b: 3 }, { tx: '8,9 kg', at3: [1.5, 1.5, 3.6], b: 1 }], { imena: false, velicina: 180 }));

  // ════════════════ 18. Masa i zapremina pomoću gustine ════════════════
  L('Masa i zapremina pomoću gustine');
  proveri(5 * 4 * 3 * 1.3, 78);
  Z(1, 'Soba je duga $5 m$, široka $4 m$ i visoka $3 m$. Kolika je masa vazduha u njoj? (Gustina vazduha je $1,3 kg/m^{3}$.)',
    ['$78 kg$', '$60 kg$', '$46 kg$', '$0,078 kg$'],
    [K('$V = 5 m · 4 m · 3 m = 60 m^{3}$.'),
     K('$m = ρ · V = 1,3 kg/m^{3} · 60 m^{3} = 78 kg$ – vazduh u sobi „teži“ koliko jedan odrastao čovek!')],
    kutija(5, 4, 3, ['5 m', '4 m', '3 m'], { velicina: 220 }));

  proveri(920 * 0.002, 1.84);
  Z(1, 'Kolika je masa $2 l$ ulja gustine $920 kg/m^{3}$?',
    ['$1,84 kg$', '$1 840 kg$', '$460 kg$', '$2 kg$'],
    [K('$2 l = 2 dm^{3} = 0,002 m^{3}$.'),
     K('$m = ρ · V = 920 kg/m^{3} · 0,002 m^{3} = 1,84 kg$ – manje od $2 kg$, koliko bi imala voda.')],
    S('merenje', { tip: 'menzura', max: 2500, podeok: 100, natpisi: 5, V1: 2000, oznake: false, jed: 'ml', tecnost: '~ulje' }));

  proveri(Math.round(1000 / 19.3 * 10) / 10, 51.8);
  Z(2, 'Zlatna poluga ima masu $1 kg$. Kolika je njena zapremina? (Gustina zlata je $19,3 g/cm^{3}$.)',
    ['Oko $52 cm^{3}$', 'Oko $19 300 cm^{3}$', 'Oko $5,2 cm^{3}$', 'Oko $520 cm^{3}$'],
    [K('$V = {m|ρ} = {1 000 g|19,3 g/cm^{3}} ≈ 51,8 cm^{3}$.'),
     K('To je otprilike kao kutija šibica – zlato je jedan od najgušćih metala.')],
    kutija(4, 2, 1, ['?', '', ''], { velicina: 180 }));

  proveri(60 * 30 * 40 / 1000, 72);
  Z(2, 'Akvarijum dimenzija $60 cm × 30 cm × 40 cm$ napunjen je vodom do vrha. Kolika je masa vode?',
    ['$72 kg$', '$720 kg$', '$7,2 kg$', '$72 000 kg$'],
    [K('$V = 60 · 30 · 40 cm^{3} = 72 000 cm^{3}$.'),
     K('Gustina vode je $1 g/cm^{3}$: $m = 72 000 g = 72 kg$. Zato se akvarijum puni tek kad stoji na mestu!')],
    kutija(6, 3, 4, ['60 cm', '30 cm', '40 cm'], { velicina: 220 }));

  proveri(35.5 / 710 * 1000, 50);
  Z(2, 'Koliko litara benzina gustine $710 kg/m^{3}$ ima masu $35,5 kg$?',
    ['$50 l$', '$25 l$', '$5 l$', '$500 l$'],
    [K('$V = {m|ρ} = {35,5 kg|710 kg/m^{3}} = 0,05 m^{3}$.'),
     K('$0,05 m^{3} = 50 l$ – to je otprilike pun rezervoar automobila.')],
    S('merenje', { tip: 'vaga', ravnoteza: true, levo: [{ e: '⛽', m: 35500, o: '35,5 kg' }], desno: [teg(20000), teg(10000), teg(5000), teg(500)] }));

  proveri(100 - 553 / 7.9, 30);
  Z(3, 'Gvozdena kugla ima zapreminu $100 cm^{3}$ i masu $553 g$. Da li je šuplja, i ako jeste, kolika je zapremina šupljine? (Gustina gvožđa je $7,9 g/cm^{3}$.)',
    ['Šuplja je, šupljina je $30 cm^{3}$', 'Puna je', 'Šuplja je, šupljina je $70 cm^{3}$', 'Šuplja je, šupljina je $5,53 cm^{3}$'],
    [K('Puna kugla od $100 cm^{3}$ imala bi masu $7,9 · 100 = 790 g$ – više od $553 g$, pa je kugla šuplja.'),
     K('Zapremina gvožđa: $V_{Fe} = {553 g|7,9 g/cm^{3}} = 70 cm^{3}$.', ['fe']),
     K('Šupljina: $100 cm^{3} − 70 cm^{3} = 30 cm^{3}$.', ['sup'])],
    S('merenje', { tip: 'vaga', ravnoteza: true, levo: [{ e: '⚫', m: 553, o: 'V = 100 cm³' }], desno: [teg(500), teg(50), { m: 3, o: '3 g' }] }),
    { crtez: G([{ kr: 'O', r: 3, pun: 1, b: 4, k: 2, id: 'fe' }, { kr: 'O', r: 1.85, pun: 1, b: 0, k: 3, id: 'sup' }, T('70 cm³', 0, 2.4, { k: 2, id: 'fe' }), T('30 cm³', 0, 0, { k: 3, id: 'sup' })], { velicina: 180 }) });

  proveri(Math.round((890 + 146) / (890 / 8.9 + 146 / 7.3) * 100) / 100, 8.63);
  Z(3, 'Bronza je napravljena od $890 g$ bakra (gustina $8,9 g/cm^{3}$) i $146 g$ kalaja (gustina $7,3 g/cm^{3}$). Kolika je gustina bronze (zapremine se pri topljenju sabiraju)?',
    ['Oko $8,6 g/cm^{3}$', '$8,1 g/cm^{3}$', '$16,2 g/cm^{3}$', 'Oko $8,9 g/cm^{3}$'],
    [K('Zapremina bakra: $890 : 8,9 = 100 cm^{3}$; kalaja: $146 : 7,3 = 20 cm^{3}$.'),
     K('Ukupno: $m = 1 036 g$, $V = 120 cm^{3}$.'),
     K('$ρ = {1 036 g|120 cm^{3}} ≈ 8,6 g/cm^{3}$. Nije $8,1$ (obična sredina) – bakra ima mnogo više, pa je gustina bliža gustini bakra.')],
    G(stubovi([['Cu', 100, 1], ['Sn', 20, 4]], { jedinica: 'cm³', vis: 3, sir: 2, razmak: 1 }), { velicina: 200 }));

  proveri(4800 / 1600, 3);
  Z(2, 'Kamion može da preveze najviše $4,8 t$. Koliko kubnih metara suvog peska (gustina $1 600 kg/m^{3}$) najviše sme da se natovari?',
    ['$3 m^{3}$', '$0,33 m^{3}$', '$7 680 m^{3}$', '$30 m^{3}$'],
    [K('$4,8 t = 4 800 kg$.'),
     K('$V = {m|ρ} = {4 800 kg|1 600 kg/m^{3}} = 3 m^{3}$.')],
    G([T('🚚', 0, 0, { vel: 50 }), T('~najviše 4,8 t', 0, -1.6, { vel: 13, b: 1 })], { velicina: 160 }));

  proveri(25 * 12 * 6.5 * 1.8 / 1000, 3.51);
  Z(2, 'Cigla ima dimenzije $25 cm × 12 cm × 6,5 cm$ i gustinu $1,8 g/cm^{3}$. Kolika je njena masa?',
    ['$3,51 kg$', '$1,95 kg$', '$35,1 kg$', '$351 g$'],
    [K('$V = 25 · 12 · 6,5 = 1 950 cm^{3}$.'),
     K('$m = ρ · V = 1,8 g/cm^{3} · 1 950 cm^{3} = 3 510 g = 3,51 kg$.')],
    kutija(5, 2.4, 1.3, ['25 cm', '12 cm', '6,5 cm'], { velicina: 220 }));

  proveri(240 * 0.001, 0.24);
  Z(1, 'Kocka od plute ima ivicu $10 cm$. Kolika je njena masa? (Gustina plute je $240 kg/m^{3}$.)',
    ['$240 g$', '$2,4 kg$', '$24 g$', '$24 kg$'],
    [K('$V = 10 cm · 10 cm · 10 cm = 1 000 cm^{3} = 0,001 m^{3}$.'),
     K('$m = 240 kg/m^{3} · 0,001 m^{3} = 0,24 kg = 240 g$ – lakša od kocke vode iste veličine ($1 kg$).')],
    kocka(3, [{ tx: '10 cm', at3: [1.5, -0.6, 0], b: 3 }], { imena: false, velicina: 180 }));
};
