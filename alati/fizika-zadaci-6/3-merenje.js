// Tema 3: Merenje – jedinice i pretvaranje, dužina i površina, zapremina, vreme, greške merenja
module.exports = ({ L, Z, K, G, S, proveri, b, r, F, T, mera, stubovi, kutija, kocka, A5 }) => {
  // lanac jedinica: [['km', '×1 000'], ['m', '×100'], ['cm', '×10'], ['mm']] – kutije sa strelicama (ko = istaknuta strelica)
  const lanac = (j, { ist = [], k, id } = {}) => j.flatMap(([u, f], i) => {
    const x = i * 3.6;
    return [
      { lin: [[x, 0], [x + 1.6, 0], [x + 1.6, 1.2], [x, 1.2]], zatv: 1, b: 4, gusto: 1 }, T(u, x + 0.8, 0.6, { vel: 15 }),
      ...(f ? [{ lin: [[x + 1.75, 0.6], [x + 3.45, 0.6]], str: 1, b: ist.includes(i) ? 1 : 3, debljina: ist.includes(i) ? 3 : 2, ...(ist.includes(i) && id ? { id } : {}) },
        T(f, x + 2.6, 1.15, { vel: 12, b: ist.includes(i) ? 1 : 3, ...(ist.includes(i) && id ? { id } : {}) })] : []),
    ];
  });
  // mreža kvadratića (1 cm²): w × h, lik = niz tačaka (popunjen), za brojanje površine
  const mrezica = (w, h, lik, x = {}) => [
    { mreza: [0, w, 0, h], podela: [1, 1], brojevi: 0 },
    ...(lik ? [{ lin: lik, zatv: 1, b: x.b ?? 2, gusto: 1, ...(x.k !== undefined ? { k: x.k, id: x.id } : {}) }] : []),
  ];
  // brojevna prava sa rezultatima merenja (tačke), srednjom vrednošću i intervalom ±Δ
  // korak = razmak crtica, svaki = svaka koja crtica ima broj; k = korak rešenja (0 = sve vidljivo odmah)
  const merenja = (vr, { od, do: doo, sr, d, jed = '', k = 1, korak, svaki = 1 } = {}) => {
    const W = 9, px = (v) => r(((v - od) / (doo - od)) * W);
    const e = [{ lin: [[-0.3, 0], [W + 0.4, 0]], str: 1, b: 5, debljina: 2 }];
    const kk = (n) => (k ? { k: k + n } : {});
    const n = Math.round((doo - od) / korak);
    for (let i = 0; i <= n; i++) {
      const v = od + i * korak;
      e.push({ lin: [[px(v), -0.15], [px(v), 0.15]], b: 5, debljina: i % svaki ? 1 : 1.5 });
      if (i % svaki === 0) e.push(T(b(+v.toFixed(3)), px(v), -0.55, { vel: 11 }));
    }
    vr.forEach((v, i) => e.push(T('●', px(v), 0.45 + 0.35 * vr.slice(0, i).filter((w) => Math.abs(w - v) < 1e-9).length, { b: 0, vel: 13 })));
    if (sr !== undefined) e.push({ lin: [[px(sr), -0.3], [px(sr), 2]], b: 1, debljina: 2.5, ...kk(0), id: 'sr' }, T(`x̄ = ${b(sr)}${jed}`, px(sr), 2.35, { b: 1, vel: 12, ...kk(0), id: 'sr' }));
    if (d !== undefined) e.push({ lin: [[px(sr - d), 1.4], [px(sr + d), 1.4], [px(sr + d), 0.95], [px(sr - d), 0.95]], zatv: 1, b: 2, ...kk(1), id: 'd' }, T(`± ${b(d)}${jed}`, px(sr + d) + 0.9, 1.2, { b: 2, vel: 12, ...kk(1), id: 'd' }));
    return e;
  };

  // ════════════════ 11. Merne jedinice i pretvaranje ════════════════
  L('Merne jedinice i pretvaranje');
  const duz = [['km', '×1 000'], ['m', '×100'], ['cm', '×10'], ['mm']];
  proveri(2.5 * 1000, 2500);
  Z(1, 'Staza za kros duga je $2,5 km$. Koliko je to metara?',
    ['$2 500 m$', '$250 m$', '$25 000 m$', '$0,0025 m$'],
    [K('Prefiks „kilo“ znači hiljadu: $1 km = 1 000 m$.', ['x']),
     K('$2,5 km = 2,5 · 1 000 m = 2 500 m$.')],
    G(lanac(duz, { ist: [0], k: 1, id: 'x' }), { velicina: 300 }));

  proveri(350 / 1000, 0.35);
  Z(1, 'Na pakovanju testenine piše $350 g$. Kolika je to masa u kilogramima?',
    ['$0,35 kg$', '$3,5 kg$', '$35 kg$', '$0,035 kg$'],
    [K('$1 kg = 1 000 g$, pa grame u kilograme pretvaramo deljenjem sa $1 000$.'),
     K('$350 g = 350 : 1 000 kg = 0,35 kg$.')],
    G(lanac([['t', '×1 000'], ['kg', '×1 000'], ['g', '×1 000'], ['mg']], { ist: [1] }), { velicina: 300 }));

  proveri(2 * 60 + 15, 135);
  Z(1, 'Utakmica sa produžecima trajala je $2 h 15 min$. Koliko je to minuta?',
    ['$135 min$', '$215 min$', '$125 min$', '$2,15 min$'],
    [K('Jedan sat ima $60 min$: $2 h = 120 min$.'),
     K('$120 min + 15 min = 135 min$. Kod vremena se ne pretvara „po deset“ kao kod metara!')],
    G(lanac([['h', '×60'], ['min', '×60'], ['s']], { ist: [0] }), { velicina: 260 }));

  proveri(100 * 100, 10000);
  Z(2, 'Koliko kvadratnih centimetara ima jedan kvadratni metar?',
    ['$10 000 cm^{2}$', '$100 cm^{2}$', '$1 000 cm^{2}$', '$1 000 000 cm^{2}$'],
    [K('Kvadrat stranice $1 m$ ima stranicu $100 cm$.'),
     K('Njegova površina je $100 cm · 100 cm = 10 000 cm^{2}$ – kod površine se faktor $100$ množi dva puta.', ['kv'])],
    G([{ mreza: [0, 5, 0, 5], podela: [0.5, 0.5], brojevi: 0 }, { lin: [[0, 0], [5, 0], [5, 5], [0, 5]], zatv: 1, b: 0, debljina: 3 }, mera(0, -0.6, 5, -0.6, '1 m = 100 cm', { b: 3 }), mera(5.6, 0, 5.6, 5, '100 cm', { b: 3, oAt: [6.9, 2.5] }),
      { lin: [[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]], zatv: 1, b: 1, gusto: 1 }, T('~10 × 10 kvadrata… ', 2.5, 5.6, { vel: 11 })], { velicina: 260 }),
    { crtez: G([{ mreza: [0, 5, 0, 5], podela: [0.5, 0.5], brojevi: 0 }, { lin: [[0, 0], [5, 0], [5, 5], [0, 5]], zatv: 1, b: 0, gusto: 1, k: 2, id: 'kv' }, T('100 · 100 = 10 000', 2.5, 2.5, { vel: 15, k: 2, id: 'kv' })], { velicina: 220 }) });

  proveri(3 * 1000, 3000);
  Z(2, 'Flaša ima zapreminu $3 dm^{3}$. Koliko je to litara i koliko kubnih centimetara?',
    ['$3 l$ i $3 000 cm^{3}$', '$30 l$ i $300 cm^{3}$', '$0,3 l$ i $3 000 cm^{3}$', '$3 l$ i $300 cm^{3}$'],
    [K('Litar je isto što i kubni decimetar: $1 l = 1 dm^{3}$, pa je $3 dm^{3} = 3 l$.'),
     K('Kocka ivice $1 dm = 10 cm$ ima zapreminu $10 · 10 · 10 = 1 000 cm^{3}$.'),
     K('$3 dm^{3} = 3 · 1 000 cm^{3} = 3 000 cm^{3}$.')],
    kocka(3, [{ tx: '1 dm = 10 cm', at3: [1.5, -0.6, 0], b: 3 }], { imena: false, velicina: 180 }));

  proveri(0.5 * 1000, 500);
  Z(1, 'Kamion je natovaren sa $0,5 t$ peska. Koliko je to kilograma?',
    ['$500 kg$', '$50 kg$', '$5 000 kg$', '$0,5 kg$'],
    [K('Tona ima hiljadu kilograma: $1 t = 1 000 kg$.'),
     K('$0,5 t = 0,5 · 1 000 kg = 500 kg$.')],
    G(lanac([['t', '×1 000'], ['kg', '×1 000'], ['g']], { ist: [0] }), { velicina: 260 }));

  proveri(0.1 * 1000, 100);
  Z(3, 'List papira je debeo $0,1 mm$. Kolika je ta debljina u mikrometrima ($µm$)?',
    ['$100 µm$', '$10 µm$', '$1 µm$', '$1 000 µm$'],
    [K('Prefiks „mikro“ znači milioniti deo: $1 µm = 0,000 001 m$, a $1 mm = 1 000 µm$.'),
     K('$0,1 mm = 0,1 · 1 000 µm = 100 µm$.'),
     K('Ljudska vlas je debela oko $70 µm$ – nešto tanja od lista papira.')],
    G(lanac([['m', '×1 000'], ['mm', '×1 000'], ['µm']], { ist: [1] }), { velicina: 260 }));

  proveri(24 * 60 * 60, 86400);
  Z(2, 'Koliko sekundi ima jedan dan?',
    ['$86 400 s$', '$1 440 s$', '$8 640 s$', '$3 600 s$'],
    [K('Dan ima $24 h$, sat $60 min$, a minut $60 s$.'),
     K('$24 · 60 = 1 440 min$, a $1 440 · 60 = 86 400 s$.')],
    G(lanac([['~dan', '×24'], ['h', '×60'], ['min', '×60'], ['s']], { ist: [0, 1, 2] }), { velicina: 300 }));

  proveri(250 / 1000, 0.25);
  Z(2, 'Čaša ima $250 ml$ soka. Koliko je to litara?',
    ['$0,25 l$', '$2,5 l$', '$25 l$', '$0,025 l$'],
    [K('„Mili“ znači hiljaditi deo: $1 ml = 0,001 l$, tj. $1 l = 1 000 ml$.'),
     K('$250 ml = 250 : 1 000 l = 0,25 l$ – četvrtina litra. (Mililitar je isto što i kubni centimetar.)')],
    S('merenje', { tip: 'menzura', max: 500, podeok: 25, natpisi: 4, V1: 250, oznake: false, jed: 'ml' }));

  proveri(Math.max(1200, 1250, 125, 1150), 1250);
  Z(3, 'Koja je od ovih dužina najveća: $1,2 km$, $1 250 m$, $125 000 mm$ ili $11 500 dm$?',
    ['$1 250 m$', '$1,2 km$', '$125 000 mm$', '$11 500 dm$'],
    [K('Sve pretvaramo u metre: $1,2 km = 1 200 m$.', ['a']),
     K('$125 000 mm = 125 m$ (deli se sa $1 000$), $11 500 dm = 1 150 m$ (deli se sa $10$).', ['c', 'd']),
     K('Najveća je $1 250 m$.', ['b'])],
    null,
    { crtez: G(stubovi([['1,2 km', 1200, 0], ['1 250 m', 1250, 2], ['125 000 mm', 125, 1], ['11 500 dm', 1150, 4]], { jedinica: 'm', vis: 3.5, sir: 1.6, razmak: 0.7, k: [1, 3, 2, 2], id: ['a', 'b', 'c', 'd'] }), { velicina: 300 }) });

  // ════════════════ 12. Merenje dužine i površine ════════════════
  L('Merenje dužine i površine');
  proveri(7.4 - 1, 6.4);
  Z(1, 'Olovka je postavljena uz lenjir kao na slici. Kolika je njena dužina?',
    ['$6,4 cm$', '$7,4 cm$', '$6,6 cm$', '$5,4 cm$'],
    [K('Olovka ne počinje od nule! Početak je na $1,0 cm$, a kraj na $7,4 cm$.'),
     K('Dužina je razlika: $7,4 cm − 1,0 cm = 6,4 cm$.', [], S('merenje', { tip: 'lenjir', do: 10, od: 1, duz: 6.4, e: '✏️' }))],
    S('merenje', { tip: 'lenjir', do: 10, od: 1, duz: 6.4, e: '✏️', skrij: true }));

  proveri(9.7 - 2, 7.7);
  Z(1, 'Kolika je dužina gumice na slici?',
    ['$7,7 cm$', '$9,7 cm$', '$7,3 cm$', '$8,7 cm$'],
    [K('Početak gumice je na oznaci $2 cm$, a kraj na $9,7 cm$ (sedam milimetara posle $9$).'),
     K('$l = 9,7 cm − 2 cm = 7,7 cm$.', [], S('merenje', { tip: 'lenjir', do: 12, od: 2, duz: 7.7, b: 4 }))],
    S('merenje', { tip: 'lenjir', do: 12, od: 2, duz: 7.7, b: 4, skrij: true }));

  proveri(20 / 200 * 10, 1);
  Z(2, 'Paket od $200$ listova papira debeo je $2 cm$. Kolika je debljina jednog lista u milimetrima?',
    ['$0,1 mm$', '$1 mm$', '$0,01 mm$', '$10 mm$'],
    [K('Jedan list je pretanak za merenje lenjirom, zato merimo mnogo listova zajedno – greška se „podeli“ na sve listove.'),
     K('$2 cm = 20 mm$, a $20 mm : 200 = 0,1 mm$.')],
    G([...[0, 1, 2, 3, 4, 5, 6].map((i) => ({ lin: [[0, i * 0.3], [5, i * 0.3 + 0.1]], b: 4, debljina: 2 })), mera(5.6, 0, 5.6, 1.9, '2 cm', { b: 3, oAt: [6.5, 1] }), T('~200 listova', 2.5, 2.6, { vel: 13 })], { velicina: 240 }));

  proveri(8 * 5, 40);
  Z(1, 'Pravougaonik na kariranom papiru (kvadratići su $1 cm × 1 cm$) ima stranice $8 cm$ i $5 cm$. Kolika mu je površina?',
    ['$40 cm^{2}$', '$26 cm^{2}$', '$13 cm^{2}$', '$40 cm$'],
    [K('Površina pravougaonika: $P = a · b$.'),
     K('$P = 8 cm · 5 cm = 40 cm^{2}$ – tačno $40$ kvadratića. Jedinica je kvadratni centimetar, ne centimetar!')],
    G([mrezica(10, 7, [[1, 1], [9, 1], [9, 6], [1, 6]]), mera(1, 0.5, 9, 0.5, '8 cm', { b: 3 }), mera(9.5, 1, 9.5, 6, '5 cm', { b: 3, oAt: [10.4, 3.5] })], { velicina: 280 }));

  proveri(4 * 3.5 / (0.5 * 0.5), 56);
  Z(2, 'Pod sobe je pravougaonik $4 m × 3,5 m$. Koliko je potrebno kvadratnih pločica stranice $50 cm$ da se pokrije ceo pod?',
    ['$56$', '$14$', '$28$', '$7$'],
    [K('Površina poda: $P = 4 m · 3,5 m = 14 m^{2}$.'),
     K('Površina pločice: $0,5 m · 0,5 m = 0,25 m^{2}$.'),
     K('Broj pločica: $14 : 0,25 = 56$ (ili: $8$ pločica duž $4 m$ i $7$ duž $3,5 m$, $8 · 7 = 56$).', ['plocice'])],
    G([{ lin: [[0, 0], [8, 0], [8, 7], [0, 7]], zatv: 1, b: 4, gusto: 1 }, { lin: [[0, 0], [1, 0], [1, 1], [0, 1]], zatv: 1, b: 1, gusto: 1 }, T('50 cm', 0.5, -0.4, { vel: 11, b: 1 }), mera(0, -1, 8, -1, '4 m', { b: 3 }), mera(8.6, 0, 8.6, 7, '3,5 m', { b: 3, oAt: [9.6, 3.5] })], { velicina: 260 }),
    { crtez: G([{ mreza: [0, 8, 0, 7], podela: [1, 1], brojevi: 0, k: 3, id: 'plocice' }, { lin: [[0, 0], [8, 0], [8, 7], [0, 7]], zatv: 1, b: 0, debljina: 3 }, T('8 · 7 = 56', 4, 3.5, { vel: 16, b: 3, k: 3, id: 'plocice' })], { velicina: 240 }) });

  proveri(6 * 4 - 3 * 2, 18);
  Z(2, 'Lik na kariranom papiru oblika slova „L“ nacrtan je kao na slici (kvadratići su $1 cm^{2}$). Kolika mu je površina?',
    ['$18 cm^{2}$', '$24 cm^{2}$', '$20 cm^{2}$', '$16 cm^{2}$'],
    [K('Možemo da prebrojimo kvadratiće ili da računamo: ceo pravougaonik $6 × 4 = 24 cm^{2}$.', ['ceo']),
     K('Iseckani deo (gore desno) je $3 × 2 = 6 cm^{2}$.', ['rupa']),
     K('$P = 24 cm^{2} − 6 cm^{2} = 18 cm^{2}$.')],
    G(mrezica(8, 6, [[1, 1], [7, 1], [7, 3], [4, 3], [4, 5], [1, 5]]), { velicina: 260 }),
    { crtez: G([mrezica(8, 6, [[1, 1], [7, 1], [7, 3], [4, 3], [4, 5], [1, 5]]), { lin: [[1, 1], [7, 1], [7, 5], [1, 5]], zatv: 1, b: 3, debljina: 2.5, isp: 1, k: 1, id: 'ceo' }, { lin: [[4, 3], [7, 3], [7, 5], [4, 5]], zatv: 1, b: 1, gusto: 1, k: 2, id: 'rupa' }], { velicina: 260 }) });

  proveri(2 * 150, 300);
  Z(3, 'Merni točak (kojim se meri dužina puta) ima obim $2 m$. Koliku dužinu je izmerio ako se točak okrenuo $150$ puta?',
    ['$300 m$', '$75 m$', '$152 m$', '$3 km$'],
    [K('Pri jednom obrtaju točak pređe put jednak svom obimu: $2 m$.'),
     K('Za $150$ obrtaja: $s = 150 · 2 m = 300 m$. Na istom principu brojač u automobilu meri pređene kilometre.')],
    G([{ kr: 'O', r: 1.5, b: 4 }, { lin: [[0, 0], [0, 1.5]], b: 1, debljina: 3, okreni: -360, oko: 'O', trajanje: 2, ponovi: 1 }, { lin: [[0, 0], [2.5, 3.5]], b: 4, debljina: 3 }, { lin: [[-3, -1.5], [6, -1.5]], b: 5, debljina: 2 }, T('~obim 2 m', 0, -2.1, { vel: 12, b: 3 })], { velicina: 220 }));

  proveri(30 / 20, 1.5);
  Z(2, 'Žica je namotana na olovku u $20$ gusto priljubljenih navojaka. Navoji zauzimaju dužinu $3 cm$. Koliki je prečnik žice?',
    ['$1,5 mm$', '$0,15 mm$', '$6 mm$', '$15 mm$'],
    [K('Navojci se dodiruju, pa je dužina namotaja jednaka zbiru $20$ prečnika žice.'),
     K('$3 cm = 30 mm$, a $30 mm : 20 = 1,5 mm$.')],
    G([{ lin: [[-0.5, 0.6], [7, 0.6], [7, -0.6], [-0.5, -0.6]], zatv: 1, b: 3, gusto: 1 }, ...Array.from({ length: 20 }, (_, i) => ({ lin: [[1 + i * 0.25, 0.8], [1.1 + i * 0.25, -0.8]], b: 1, debljina: 2.5 })), mera(1, -1.4, 6.1, -1.4, '3 cm', { b: 4 }), T('~20 navojaka', 3.5, 1.5, { vel: 12 })], { velicina: 260 }));

  proveri(200 * 150 / 10000, 3);
  Z(2, 'Njiva je pravougaonik dužine $200 m$ i širine $150 m$. Kolika je njena površina u hektarima ($1 ha = 10 000 m^{2}$)?',
    ['$3 ha$', '$30 ha$', '$0,3 ha$', '$300 ha$'],
    [K('$P = 200 m · 150 m = 30 000 m^{2}$.'),
     K('$30 000 m^{2} : 10 000 = 3 ha$. Hektar je kvadrat stranice $100 m$ – otprilike kao jedan i po fudbalski teren.')],
    G([{ lin: [[0, 0], [8, 0], [8, 6], [0, 6]], zatv: 1, b: 2, gusto: 1 }, T('🌾', 4, 3, { vel: 30 }), mera(0, -0.6, 8, -0.6, '200 m', { b: 3 }), mera(8.6, 0, 8.6, 6, '150 m', { b: 3, oAt: [9.7, 3] })], { velicina: 240 }));

  proveri(6 * 50000 / 100000, 3);
  Z(2, 'Na planinarskoj karti razmere $1 : 50 000$ staza je duga $6 cm$. Kolika je njena stvarna dužina?',
    ['$3 km$', '$300 m$', '$30 km$', '$6 km$'],
    [K('Razmera $1 : 50 000$ znači da je $1 cm$ na karti $50 000 cm$ u prirodi, tj. $500 m$.'),
     K('$6 cm$ na karti: $6 · 500 m = 3 000 m = 3 km$.')],
    G([{ lin: [[0, 0], [1.5, 1.2], [3, 0.8], [4.5, 2], [6, 1.6]], b: 1, debljina: 3, crtaj: 1 }, T('🏠', 0, -0.5, { vel: 20 }), T('⛺', 6, 2.3, { vel: 20 }), mera(0, -1.4, 6, -1.4, '6 cm', { b: 3 }), T('1 : 50 000', 5, -2.3, { vel: 13 })], { velicina: 240 }));

  // ════════════════ 13. Merenje zapremine ════════════════
  L('Merenje zapremine');
  proveri(65 - 40, 25);
  Z(1, 'U menzuru sa vodom spušten je kamenčić (slika). Kolika je zapremina kamenčića?',
    ['$25 cm^{3}$', '$65 cm^{3}$', '$40 cm^{3}$', '$105 cm^{3}$'],
    [K('Pre spuštanja kamena voda je bila na $V_{1} = 40 ml$, a posle na $V_{2} = 65 ml$.'),
     K('Kamen je istisnuo onoliko vode kolika je njegova zapremina: $V = 65 ml − 40 ml = 25 ml = 25 cm^{3}$.')],
    S('merenje', { tip: 'menzura', max: 100, podeok: 5, natpisi: 4, V1: 40, V2: 65, e: '🪨', jed: 'ml' }));

  proveri(3 ** 3, 27);
  Z(1, 'Kocka ima ivicu $3 cm$. Kolika je njena zapremina?',
    ['$27 cm^{3}$', '$9 cm^{3}$', '$18 cm^{3}$', '$54 cm^{3}$'],
    [K('Zapremina kocke: $V = a · a · a$.'),
     K('$V = 3 cm · 3 cm · 3 cm = 27 cm^{3}$ – u kocku stane $27$ kockica od $1 cm^{3}$.')],
    kocka(3, [{ tx: '3 cm', at3: [1.5, -0.6, 0], b: 3 }], { imena: false, velicina: 180 }));

  proveri(60 * 30 * 40 / 1000, 72);
  Z(2, 'Akvarijum ima oblik kvadra dimenzija $60 cm$, $30 cm$ i $40 cm$. Koliko litara vode stane u njega?',
    ['$72 l$', '$720 l$', '$7,2 l$', '$130 l$'],
    [K('$V = 60 cm · 30 cm · 40 cm = 72 000 cm^{3}$.'),
     K('$1 l = 1 000 cm^{3}$, pa je $V = 72 000 : 1 000 = 72 l$.')],
    kutija(6, 3, 4, ['60 cm', '30 cm', '40 cm'], { velicina: 220 }));

  proveri(1500 / 250, 6);
  Z(2, 'Koliko čaša od $250 ml$ može da se napuni iz flaše od $1,5 l$?',
    ['$6$', '$60$', '$4$', '$0,6$'],
    [K('$1,5 l = 1 500 ml$.'),
     K('$1 500 ml : 250 ml = 6$ čaša.')],
    S('merenje', { tip: 'menzura', max: 1500, podeok: 250, natpisi: 2, V1: 1500, oznake: false, jed: 'ml' }));

  proveri(18, 18);
  Z(2, 'Kamen je spušten u prelivnu posudu punu vode, a voda koja se prelila skupljena je u menzuru (slika). Kolika je zapremina kamena?',
    ['$18 cm^{3}$', '$30 cm^{3}$', '$9 cm^{3}$', '$36 cm^{3}$'],
    [K('Prelivna posuda je bila puna do izliva, pa se prelilo tačno onoliko vode koliko je kamen zauzeo mesta.'),
     K('Menzura pokazuje $18 ml$, pa je $V = 18 cm^{3}$. Ovako se meri zapremina tela koje ne stane u menzuru.')],
    S('merenje', { tip: 'prelivanje', V: 18, max: 30, podeok: 2, natpisi: 3, e: '🪨', skrij: true }));

  proveri((62 - 50) / 10, 1.2);
  Z(3, 'U menzuri je bilo $50 ml$ vode. Kada je spušteno $10$ jednakih klikera, nivo se podigao na $62 ml$. Kolika je zapremina jednog klikera?',
    ['$1,2 cm^{3}$', '$12 cm^{3}$', '$6,2 cm^{3}$', '$0,12 cm^{3}$'],
    [K('Svih $10$ klikera zajedno: $V = 62 ml − 50 ml = 12 cm^{3}$.'),
     K('Jedan kliker: $12 cm^{3} : 10 = 1,2 cm^{3}$. Mala tela merimo u većem broju – tako je merenje tačnije.')],
    S('merenje', { tip: 'menzura', max: 80, podeok: 2, natpisi: 5, V1: 50, V2: 62, e: '🔵', jed: 'ml' }));

  proveri(20 / 4, 5);
  Z(2, 'Na menzuri su brojevima obeležene vrednosti $20$, $40$, $60$… ml, a između dve susedne obeležene crte nalaze se još tri crtice. Kolika je vrednost najmanjeg podeoka?',
    ['$5 ml$', '$20 ml$', '$6,7 ml$', '$4 ml$'],
    [K('Tri crtice između dve obeležene dele razmak od $20 ml$ na **četiri** jednaka dela.'),
     K('Vrednost podeoka: $20 ml : 4 = 5 ml$. (Česta greška: deliti sa $3$, brojem crtica.)')],
    S('merenje', { tip: 'menzura', max: 100, podeok: 5, natpisi: 4, V1: 35, oznake: false, jed: 'ml' }));

  proveri(25 * 10 * 2, 500);
  Z(2, 'Bazen dug $25 m$, širok $10 m$ i dubok $2 m$ potpuno je napunjen vodom. Koliko je to litara?',
    ['$500 000 l$', '$500 l$', '$5 000 l$', '$37 l$'],
    [K('$V = 25 m · 10 m · 2 m = 500 m^{3}$.'),
     K('$1 m^{3} = 1 000 l$, pa je $V = 500 000 l$ – pola miliona litara.')],
    kutija(5, 2, 1, ['25 m', '10 m', '2 m'], { velicina: 240 }));

  proveri(900 / (30 * 15), 2);
  Z(3, 'U bazenu dužine $30 m$ i širine $15 m$ nalazi se $900 m^{3}$ vode. Kolika je dubina vode?',
    ['$2 m$', '$20 m$', '$3 m$', '$0,5 m$'],
    [K('$V = a · b · c$, pa je dubina $c = {V|a · b}$.'),
     K('Površina dna: $30 m · 15 m = 450 m^{2}$; $c = 900 m^{3} : 450 m^{2} = 2 m$.')],
    kutija(6, 3, 1.2, ['30 m', '15 m', '?'], { velicina: 240 }));

  proveri(1000, 1000);
  Z(1, 'Koliko litara vode stane u posudu zapremine $1 m^{3}$?',
    ['$1 000 l$', '$100 l$', '$10 l$', '$1 000 000 l$'],
    [K('$1 m = 10 dm$, pa je $1 m^{3} = 10 · 10 · 10 dm^{3} = 1 000 dm^{3}$.'),
     K('$1 dm^{3} = 1 l$, pa je $1 m^{3} = 1 000 l$. Kubni metar vode ima masu jedne tone!')],
    kocka(3, [{ tx: '1 m', at3: [1.5, -0.6, 0], b: 3 }], { imena: false, velicina: 180 }));

  // ════════════════ 14. Merenje vremena ════════════════
  L('Merenje vremena');
  proveri(15 / 10, 1.5);
  Z(1, 'Klatno napravi $10$ punih oscilacija za $15 s$. Koliki je period klatna (vreme jedne oscilacije)?',
    ['$1,5 s$', '$150 s$', '$0,67 s$', '$25 s$'],
    [K('Merimo vreme više oscilacija, jer je jedna prekratka za tačno merenje štopericom.'),
     K('$T = 15 s : 10 = 1,5 s$.')],
    S('klatno', { ugao: 20, klatna: [{ l: 0.56 }] }));

  proveri(2 * 30, 60);
  Z(2, 'Zidni sat kasni $2 min$ dnevno. Koliko će kasniti posle $30$ dana?',
    ['$1 h$', '$32 min$', '$15 min$', '$2 h$'],
    [K('$30 · 2 min = 60 min$.'),
     K('$60 min = 1 h$.')],
    A5.sat(10, 10, { okreniMin: -360, ponovi: 1 }));

  proveri((21 * 60 + 20) - (19 * 60 + 45), 95);
  Z(1, 'Film počinje u $19:45$, a završava se u $21:20$. Koliko traje film?',
    ['$1 h 35 min$', '$1 h 75 min$', '$2 h 25 min$', '$1 h 25 min$'],
    [K('Od $19:45$ do $20:00$ je $15 min$, a od $20:00$ do $21:20$ je $1 h 20 min$.'),
     K('Ukupno: $15 min + 1 h 20 min = 1 h 35 min$.', [], A5.sat(21, 20))],
    A5.sat(19, 45));

  proveri(72 * 60, 4320);
  Z(2, 'Srce odraslog čoveka u mirovanju kuca oko $72$ puta u minuti. Koliko puta otkuca za jedan sat?',
    ['$4 320$', '$1 200$', '$432$', '$7 200$'],
    [K('Sat ima $60 min$: $72 · 60 = 4 320$ otkucaja.'),
     K('Za jedan dan to je preko $100 000$ otkucaja!')],
    G([T('❤️', 0, 0, { vel: 40 }), T('72 / min', 0, -1.3, { vel: 14, b: 1 })], { velicina: 140 }));

  proveri(24, 24);
  Z(1, 'Koliko puta se minutna kazaljka okrene za ceo krug tokom jednog dana?',
    ['$24$ puta', '$12$ puta', '$2$ puta', '$1 440$ puta'],
    [K('Minutna kazaljka obiđe krug za $1 h$.'),
     K('Dan ima $24 h$, pa se okrene $24$ puta. (Sat-kazaljka samo $2$ puta, a sekundna $1 440$ puta.)')],
    A5.sat(12, 0, { okreniMin: -360, ponovi: 1 }));

  proveri(24 * 60, 1440);
  Z(3, 'Koliko puta se sekundna kazaljka okrene za ceo krug tokom jednog dana?',
    ['$1 440$ puta', '$86 400$ puta', '$24$ puta', '$3 600$ puta'],
    [K('Sekundna kazaljka obiđe krug za $1 min$.'),
     K('Dan ima $24 · 60 = 1 440 min$, pa se okrene $1 440$ puta. (Zamka: $86 400$ je broj sekundi u danu.)')],
    A5.sat(3, 0, { okreniMin: -360, ponovi: 1 }));

  proveri(365 * 24, 8760);
  Z(2, 'Koliko sati ima obična godina od $365$ dana?',
    ['$8 760 h$', '$3 650 h$', '$525 600 h$', '$876 h$'],
    [K('$365 · 24 h = 8 760 h$.'),
     K('Prestupna godina (366 dana) ima $24 h$ više: $8 784 h$.')],
    G([T('📅', 0, 0, { vel: 40 }), T('365 · 24', 0, -1.3, { vel: 14 })], { velicina: 140 }));

  proveri(60 / 2, 30);
  Z(2, 'Klatno dugačko oko $1 m$ ima period oko $2 s$. Koliko punih oscilacija napravi za jedan minut?',
    ['$30$', '$120$', '$60$', '$2$'],
    [K('Jedna oscilacija traje $2 s$, a minut ima $60 s$.'),
     K('$60 s : 2 s = 30$ oscilacija. Ovakvo „sekundno klatno“ koristili su stari zidni satovi.')],
    S('klatno', { ugao: 15, klatna: [{ l: 1, o: '1 m' }] }));

  proveri(Math.round(300000 * 365 * 24 * 3600 / 1e9), 9461);
  Z(3, 'Svetlosna godina je put koji svetlost pređe za godinu dana. Koliko je to približno, ako svetlost pređe $300 000 km$ u sekundi, a godina ima oko $31 500 000 s$?',
    ['Oko $9 500$ milijardi $km$', 'Oko $9 500$ miliona $km$', 'Oko $300 000$ $km$', 'Oko $95$ milijardi $km$'],
    [K('$s = v · t = 300 000 km/s · 31 500 000 s$.'),
     K('$300 000 · 31 500 000 = 9 450 000 000 000 km$ – oko $9 500$ milijardi kilometara.'),
     K('Iako ima reč „godina“, svetlosna godina je jedinica za **dužinu**, ne za vreme. Najbliža zvezda je udaljena oko $4,2$ svetlosne godine.')],
    G([T('☀️', 0, 0, { vel: 30 }), T('⭐', 8, 0, { vel: 22 }), { lin: [[0.8, 0], [7.4, 0]], str: 1, b: 3, debljina: 2.5, crtaj: 1, trajanje: 3, ponovi: 1 }, T('~1 godina', 4.1, 0.6, { b: 3, vel: 13 })], { velicina: 260 }));

  proveri(5 * 45 + 4 * 5, 245);
  Z(2, 'U školi je $5$ časova po $45 min$, a između njih $4$ odmora po $5 min$. Koliko traje nastava od početka prvog do kraja petog časa?',
    ['$4 h 5 min$', '$3 h 45 min$', '$4 h 45 min$', '$2 h 45 min$'],
    [K('Časovi: $5 · 45 min = 225 min$. Odmori: $4 · 5 min = 20 min$.'),
     K('Ukupno $245 min = 4 · 60 min + 5 min = 4 h 5 min$.')],
    G(stubovi([['~čas', 45, 0], ['~odmor', 5, 2], ['~čas', 45, 0], ['~odmor', 5, 2], ['~čas', 45, 0]], { jedinica: 'min', vis: 3, sir: 1.2, razmak: 0.4 }), { velicina: 280 }));

  // ════════════════ 15. Greške merenja i srednja vrednost ════════════════
  L('Greške merenja i srednja vrednost');
  proveri((17.2 + 17.4 + 17.3) / 3, 17.3);
  Z(1, 'Jovan je tri puta izmerio dužinu olovke i dobio $17,2 cm$, $17,4 cm$ i $17,3 cm$. Kolika je srednja vrednost merenja?',
    ['$17,3 cm$', '$17,4 cm$', '$51,9 cm$', '$17,2 cm$'],
    [K('Srednja vrednost je zbir rezultata podeljen brojem merenja: $x̄ = {17,2 + 17,4 + 17,3|3} cm$.'),
     K('$x̄ = 51,9 cm : 3 = 17,3 cm$.', ['sr'])],
    G(merenja([17.2, 17.4, 17.3], { od: 17, do: 17.6, korak: 0.1, jed: ' cm' }), { velicina: 280 }),
    { crtez: G(merenja([17.2, 17.4, 17.3], { od: 17, do: 17.6, korak: 0.1, sr: 17.3, jed: ' cm', k: 2 }), { velicina: 280 }) });

  proveri((12.4 + 12.7 + 12.5 + 12.6) / 4, 12.55);
  Z(2, 'Dužina sveske izmerena je četiri puta: $12,4 cm$, $12,7 cm$, $12,5 cm$ i $12,6 cm$. Kolika je apsolutna greška merenja (najveće odstupanje od srednje vrednosti, zaokruženo naviše na jednu cifru različitu od nule)?',
    ['$0,2 cm$', '$0,15 cm$', '$0,1 cm$', '$0,3 cm$'],
    [K('Srednja vrednost: $x̄ = 50,2 cm : 4 = 12,55 cm$.', ['sr']),
     K('Odstupanja: $0,15$; $0,15$; $0,05$; $0,05 cm$. Najveće je $0,15 cm$.'),
     K('Apsolutnu grešku zaokružujemo **naviše**, na jednu cifru različitu od nule: $Δx = 0,2 cm$.', ['d']),
     K('Rezultat: $x = (12,6 ± 0,2) cm$ – srednju vrednost zaokružujemo na isti broj decimala kao grešku.')],
    G(merenja([12.4, 12.7, 12.5, 12.6], { od: 12.2, do: 12.9, korak: 0.1, jed: ' cm' }), { velicina: 280 }),
    { crtez: G(merenja([12.4, 12.7, 12.5, 12.6], { od: 12.2, do: 12.9, korak: 0.1, sr: 12.55, d: 0.2, jed: ' cm', k: 1 }), { velicina: 280 }) });

  proveri(2 / 50 * 100, 4);
  Z(2, 'Rezultat merenja je $x = (50 ± 2) cm$. Kolika je relativna greška u procentima?',
    ['$4 %$', '$2 %$', '$25 %$', '$0,04 %$'],
    [K('Relativna greška je količnik apsolutne greške i srednje vrednosti: $δx = {Δx|x̄}$.'),
     K('$δx = {2 cm|50 cm} = 0,04 = 4 %$.')],
    G(merenja([], { od: 46, do: 54, korak: 1, svaki: 2, sr: 50, d: 2, jed: ' cm', k: 0 }), { velicina: 280 }));

  proveri(0.1 / 2 * 100, 5); proveri(1 / 100 * 100, 1);
  Z(3, 'Prvi učenik je izmerio visinu ormara $(2,0 ± 0,1) m$, a drugi dužinu hodnika $(100 ± 1) m$. Čije je merenje tačnije?',
    ['Drugog – relativna greška mu je $1 %$, a prvom $5 %$', 'Prvog – apsolutna greška mu je manja', 'Jednako su tačna', 'Ne može se uporediti jer su dužine različite'],
    [K('Tačnost poredimo relativnom greškom: prvi $0,1 : 2,0 = 0,05 = 5 %$.'),
     K('Drugi: $1 : 100 = 0,01 = 1 %$.'),
     K('Iako drugi greši za ceo metar, u odnosu na $100 m$ to je mnogo manje nego $10 cm$ na $2 m$ – drugo merenje je tačnije.')],
    G(stubovi([['~ormar', 5, 1], ['~hodnik', 1, 2]], { jedinica: '%', vis: 3, sir: 2, razmak: 1.2 }), { velicina: 220 }));

  proveri((4.2 + 4.5 + 4.3 + 4.4 + 4.1) / 5, 4.3);
  Z(2, 'Vreme pada lopte izmereno je štopericom pet puta: $4,2 s$, $4,5 s$, $4,3 s$, $4,4 s$ i $4,1 s$. Kako se zapisuje rezultat merenja?',
    ['$t = (4,3 ± 0,2) s$', '$t = (4,3 ± 0,4) s$', '$t = (4,5 ± 0,1) s$', '$t = (21,5 ± 0,2) s$'],
    [K('Srednja vrednost: $t̄ = 21,5 s : 5 = 4,3 s$.', ['sr']),
     K('Odstupanja: $0,1$; $0,2$; $0$; $0,1$; $0,2 s$ – najveće je $0,2 s$.', ['d']),
     K('Rezultat: $t = (4,3 ± 0,2) s$, tj. stvarno vreme je između $4,1 s$ i $4,5 s$.')],
    G(merenja([4.2, 4.5, 4.3, 4.4, 4.1], { od: 4, do: 4.6, korak: 0.1, jed: ' s' }), { velicina: 280 }),
    { crtez: G(merenja([4.2, 4.5, 4.3, 4.4, 4.1], { od: 4, do: 4.6, korak: 0.1, sr: 4.3, d: 0.2, jed: ' s', k: 1 }), { velicina: 280 }) });

  proveri(14.4 - 0.4, 14); proveri(14.4 + 0.4, 14.8);
  Z(1, 'Rezultat merenja je $x = (14,4 ± 0,4) cm$. U kojim granicama se nalazi prava vrednost dužine?',
    ['Od $14,0 cm$ do $14,8 cm$', 'Od $14,4 cm$ do $14,8 cm$', 'Od $14,0 cm$ do $14,4 cm$', 'Tačno $14,4 cm$'],
    [K('Znak „±“ znači da je prava vrednost negde između $x̄ − Δx$ i $x̄ + Δx$.'),
     K('$14,4 − 0,4 = 14,0 cm$ i $14,4 + 0,4 = 14,8 cm$.', ['d'])],
    G(merenja([], { od: 13.8, do: 15, korak: 0.1, svaki: 2, sr: 14.4, jed: ' cm', k: 0 }), { velicina: 280 }),
    { crtez: G(merenja([], { od: 13.8, do: 15, korak: 0.1, svaki: 2, sr: 14.4, d: 0.4, jed: ' cm', k: 1 }), { velicina: 280 }) });

  proveri((52 + 50 + 51 + 53 + 49) / 5, 51); proveri(Math.round(2 / 51 * 100), 4);
  Z(3, 'Masa kamenčića izmerena je pet puta: $52 g$, $50 g$, $51 g$, $53 g$ i $49 g$. Kolika je relativna greška merenja (zaokruženo na ceo procenat)?',
    ['Oko $4 %$', 'Oko $2 %$', 'Oko $8 %$', 'Oko $51 %$'],
    [K('Srednja vrednost: $m̄ = 255 g : 5 = 51 g$.', ['sr']),
     K('Najveće odstupanje: $|53 − 51| = |49 − 51| = 2 g$, pa je $Δm = 2 g$.', ['d']),
     K('$δm = {2 g|51 g} ≈ 0,039 ≈ 4 %$.')],
    G(merenja([52, 50, 51, 53, 49], { od: 48, do: 54, korak: 1, jed: ' g' }), { velicina: 280 }),
    { crtez: G(merenja([52, 50, 51, 53, 49], { od: 48, do: 54, korak: 1, sr: 51, d: 2, jed: ' g', k: 1 }), { velicina: 280 }) });

  proveri(4 * 25 - (24.8 + 25.1 + 25.3), 24.8);
  Z(2, 'Srednja vrednost četiri merenja dužine je $25,0 cm$. Prva tri merenja su $24,8 cm$, $25,1 cm$ i $25,3 cm$. Koliko je iznosilo četvrto merenje?',
    ['$24,8 cm$', '$25,0 cm$', '$24,9 cm$', '$25,2 cm$'],
    [K('Zbir sva četiri merenja je $4 · 25,0 cm = 100,0 cm$.'),
     K('Zbir prva tri: $24,8 + 25,1 + 25,3 = 75,2 cm$.'),
     K('Četvrto: $100,0 cm − 75,2 cm = 24,8 cm$.')],
    G(merenja([24.8, 25.1, 25.3], { od: 24.5, do: 25.5, korak: 0.1, svaki: 5, sr: 25, jed: ' cm', k: 0 }), { velicina: 280 }));

  proveri(4 / 80 * 100, 5);
  Z(2, 'Vreme trčanja izmereno je kao $t = (80 ± 4) s$. Kolika je relativna greška?',
    ['$5 %$', '$4 %$', '$20 %$', '$0,05 %$'],
    [K('$δt = {Δt|t̄} = {4 s|80 s} = 0,05$.'),
     K('U procentima: $0,05 · 100 % = 5 %$.')],
    G(merenja([], { od: 74, do: 86, korak: 1, svaki: 2, sr: 80, d: 4, jed: ' s', k: 0 }), { velicina: 280 }));

  Z(1, 'Najveće odstupanje rezultata od srednje vrednosti iznosi $0,23 cm$. Kolika je apsolutna greška posle zaokruživanja po pravilu (naviše, jedna cifra različita od nule)?',
    ['$0,3 cm$', '$0,2 cm$', '$0,23 cm$', '$0,25 cm$'],
    [K('Apsolutna greška se ne zaokružuje „po matematici“, nego uvek **naviše**, tako da ostane samo jedna cifra različita od nule.'),
     K('$0,23 → 0,3 cm$. Tako sigurno nismo „smanjili“ grešku i prava vrednost ostaje u intervalu.')],
    G(merenja([0.23], { od: 0, do: 0.5, korak: 0.05, svaki: 2, jed: ' cm' }).concat([T('0,23 → ?', 4.14, 1.4, { b: 1, vel: 14 })]), { velicina: 280 }));
};
