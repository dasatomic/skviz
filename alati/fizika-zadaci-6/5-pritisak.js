// Tema 5: Pritisak – čvrsta tela, hidrostatički i atmosferski pritisak, Paskalov zakon i hidraulična presa (g = 10 N/kg)
module.exports = ({ L, Z, K, G, S, proveri, b, r, F, T, mera, stubovi, kutija }) => {
  const P = (tip, x = {}) => S('pritisak', { tip, ...x });

  // ════════════════ 19. Pritisak čvrstih tela ════════════════
  L('Pritisak čvrstih tela');
  proveri(60 / 0.2, 300);
  Z(1, 'Sanduk težine $60 N$ leži na podu, a površina dodira sa podom je $0,2 m^{2}$. Koliki pritisak sanduk vrši na pod?',
    ['$300 Pa$', '$12 Pa$', '$60 Pa$', '$3 000 Pa$'],
    [K('Pritisak je sila koja deluje normalno na jedinicu površine: $p = {F|S}$.'),
     K('$p = {60 N|0,2 m^{2}} = 300 Pa$. ($1 Pa = 1 N/m^{2}$.)')],
    P('podloga', { tela: [{ w: 110, h: 50, e: '📦', o: '60 N' }], podloga: '~pod' }));

  proveri(600 / 0.02, 30000);
  Z(2, 'Dečak težine $600 N$ stoji na jednoj nozi. Površina njegovog đona je $200 cm^{2}$. Koliki pritisak vrši na pod?',
    ['$30 000 Pa$', '$15 000 Pa$', '$3 Pa$', '$120 000 Pa$'],
    [K('Površinu pretvaramo u kvadratne metre: $200 cm^{2} = 0,02 m^{2}$ (jer je $1 m^{2} = 10 000 cm^{2}$).'),
     K('$p = {600 N|0,02 m^{2}} = 30 000 Pa = 30 kPa$. Na obe noge pritisak bi bio dvaput manji.')],
    P('podloga', { tela: [{ w: 30, h: 70, e: '🧍', o: '~jedna noga', p: 2 }, { w: 60, h: 70, e: '🧍', o: '~dve noge', p: 1 }], podloga: '~pod' }));

  proveri(700 / (2 * 1.75 * 0.1), 2000);
  Z(2, 'Skijaš težine $700 N$ stoji na dve skije. Svaka je duga $1,75 m$ i široka $10 cm$. Koliki pritisak vrši na sneg?',
    ['$2 000 Pa$', '$4 000 Pa$', '$200 Pa$', '$40 Pa$'],
    [K('Površina jedne skije: $1,75 m · 0,1 m = 0,175 m^{2}$; dve skije: $S = 0,35 m^{2}$.'),
     K('$p = {700 N|0,35 m^{2}} = 2 000 Pa$. U čizmama bi pritisak bio oko $20$ puta veći, pa bi skijaš propadao u sneg.')],
    P('podloga', { tela: [{ w: 120, h: 50, e: '⛷️', o: '~skije', b: 0 }, { w: 30, h: 50, e: '🥾', o: '~čizme', b: 4 }], podloga: '~sneg' }));

  proveri(2.5 * 1000, 2500);
  Z(1, 'Koliko paskala ima $2,5 kPa$?',
    ['$2 500 Pa$', '$250 Pa$', '$25 Pa$', '$0,0025 Pa$'],
    [K('„Kilo“ znači hiljadu: $1 kPa = 1 000 Pa$.'),
     K('$2,5 kPa = 2 500 Pa$. Za velike pritiske koristi se i megapaskal: $1 MPa = 1 000 000 Pa$.')],
    G([T('kPa', 0, 0, { vel: 24, b: 4 }), { lin: [[1, 0], [3, 0]], str: 1, b: 1, debljina: 3 }, T('×1 000', 2, 0.5, { b: 1, vel: 13 }), T('Pa', 4, 0, { vel: 24, b: 4 })], { velicina: 200 }));

  proveri(20 / 0.000001, 20000000);
  Z(3, 'Čekićem se na ekser deluje silom $20 N$. Vrh eksera ima površinu $1 mm^{2}$. Koliki pritisak vrh eksera vrši na drvo?',
    ['$20 000 000 Pa$', '$20 Pa$', '$20 000 Pa$', '$2 000 Pa$'],
    [K('$1 mm^{2} = 0,000 001 m^{2}$ (kvadrat stranice $0,001 m$).'),
     K('$p = {20 N|0,000 001 m^{2}} = 20 000 000 Pa = 20 MPa$.'),
     K('Zato je vrh eksera oštar: mala sila na maloj površini daje ogroman pritisak, pa ekser lako ulazi u drvo.')],
    P('podloga', { tela: [{ w: 8, h: 40, o: '~oštrica' }, { w: 60, h: 40, o: '~ravna' }], podloga: '~drvo', boja: '#c8a273' }));

  proveri(200 / (4 * 0.0025), 20000);
  Z(2, 'Sto težine $200 N$ stoji na četiri noge. Svaka noga dodiruje pod površinom $25 cm^{2}$. Koliki je pritisak stola na pod?',
    ['$20 000 Pa$', '$80 000 Pa$', '$8 Pa$', '$2 000 Pa$'],
    [K('Ukupna površina dodira: $4 · 25 cm^{2} = 100 cm^{2} = 0,01 m^{2}$.'),
     K('$p = {200 N|0,01 m^{2}} = 20 000 Pa$.')],
    G([{ lin: [[0, 3], [6, 3], [6, 3.4], [0, 3.4]], zatv: 1, b: 3, gusto: 1 }, ...[0.3, 1.3, 4.3, 5.3].map((x) => ({ lin: [[x, 0], [x + 0.4, 0], [x + 0.4, 3], [x, 3]], zatv: 1, b: 3, gusto: 1 })),
      { lin: [[-0.8, 0], [6.8, 0]], b: 5, debljina: 2 }, F(3, 5.4, 0, -1.8, { o: 'G = 200 N', b: 1, oAt: [4.6, 4.5] }), T('4 × 25 cm²', 3, -0.6, { vel: 12, b: 4 })], { velicina: 220 }));

  proveri(5000 * 0.4, 2000);
  Z(2, 'Telo vrši pritisak $5 000 Pa$ na površinu $0,4 m^{2}$. Kolika je sila pritiska (težina tela)?',
    ['$2 000 N$', '$12 500 N$', '$5 000 N$', '$200 N$'],
    [K('Iz $p = {F|S}$ sledi $F = p · S$.'),
     K('$F = 5 000 Pa · 0,4 m^{2} = 2 000 N$.')],
    P('podloga', { tela: [{ w: 110, h: 60, e: '🪨', o: '? N' }], podloga: '~tlo' }));

  proveri(400000 / 50000, 8);
  Z(3, 'Tenk težine $400 000 N$ vrši na tlo pritisak od $50 000 Pa$. Kolika je ukupna površina njegovih gusenica?',
    ['$8 m^{2}$', '$0,125 m^{2}$', '$80 m^{2}$', '$20 m^{2}$'],
    [K('Iz $p = {F|S}$: $S = {F|p}$.'),
     K('$S = {400 000 N|50 000 Pa} = 8 m^{2}$. Široke gusenice smanjuju pritisak, pa tenk ne propada u blato.')],
    P('podloga', { tela: [{ w: 120, h: 40, o: '~gusenica' }, { w: 24, h: 40, o: '~točak' }], podloga: '~blato', boja: '#8d6e4f' }));

  proveri(2 * 20 / 0.01, 4000);
  Z(2, 'Kocka ivice $10 cm$ ima težinu $20 N$. Na nju se postavi još jedna ista takva kocka. Koliki pritisak donja kocka vrši na sto?',
    ['$4 000 Pa$', '$2 000 Pa$', '$40 Pa$', '$400 Pa$'],
    [K('Površina dodira je strana kocke: $0,1 m · 0,1 m = 0,01 m^{2}$ – ne menja se dodavanjem gornje kocke.'),
     K('Sila je težina obe kocke: $40 N$; $p = {40 N|0,01 m^{2}} = 4 000 Pa$ – dvostruko veći nego za jednu kocku.')],
    G([{ lin: [[0, 0], [2, 0], [2, 2], [0, 2]], zatv: 1, b: 4, gusto: 1 }, { lin: [[0, 2], [2, 2], [2, 4], [0, 4]], zatv: 1, b: 4, gusto: 1 }, { lin: [[-2, 0], [4, 0]], b: 5, debljina: 2 }, mera(2.5, 0, 2.5, 2, '10 cm', { b: 3, oAt: [3.5, 1] }), T('20 N', 1, 1, { vel: 13 }), T('20 N', 1, 3, { vel: 13 })], { velicina: 180 }));

  proveri(Math.round(35 / (0.12 * 0.065)), 4487); proveri(Math.round(35 / (0.25 * 0.12)), 1167);
  Z(3, 'Cigla dimenzija $25 cm × 12 cm × 6,5 cm$ ima težinu $35 N$. Koliki je najveći pritisak koji može da vrši na podlogu (zavisno od toga na koju stranu je postavljena)?',
    ['Oko $4 500 Pa$', 'Oko $1 200 Pa$', 'Oko $2 200 Pa$', 'Oko $35 Pa$'],
    [K('Pritisak je najveći kada je površina dodira najmanja – kada cigla stoji „uspravno“ na strani $12 cm × 6,5 cm$.'),
     K('$S = 0,12 m · 0,065 m = 0,0078 m^{2}$; $p = {35 N|0,0078 m^{2}} ≈ 4 500 Pa$.'),
     K('Kada leži na najvećoj strani ($25 × 12 cm$): $p ≈ 1 200 Pa$ – skoro četiri puta manje.')],
    kutija(5, 2.4, 1.3, ['25 cm', '12 cm', '6,5 cm'], { velicina: 220 }));

  // ════════════════ 20. Hidrostatički pritisak i spojeni sudovi ════════════════
  L('Hidrostatički pritisak i spojeni sudovi');
  proveri(1000 * 10 * 2, 20000);
  Z(1, 'Koliki je hidrostatički pritisak vode na dnu bazena dubokog $2 m$? (Gustina vode je $1 000 kg/m^{3}$.)',
    ['$20 000 Pa$', '$2 000 Pa$', '$200 Pa$', '$5 000 Pa$'],
    [K('Hidrostatički pritisak: $p = ρ · g · h$.'),
     K('$p = 1 000 kg/m^{3} · 10 N/kg · 2 m = 20 000 Pa = 20 kPa$.')],
    P('stub', { posude: [{ h: 2, o: '~voda', tacke: [{ d: 2, o: '~dno' }] }], jed: 'm', strelice: false }));

  proveri(1000 * 10 * 10, 100000);
  Z(1, 'Ronilac je zaronio na dubinu $10 m$. Koliki hidrostatički pritisak vode deluje na njega?',
    ['$100 000 Pa$', '$10 000 Pa$', '$1 000 Pa$', '$1 000 000 Pa$'],
    [K('$p = ρ g h = 1 000 · 10 · 10 Pa = 100 000 Pa$.'),
     K('To je otprilike koliko i atmosferski pritisak – na $10 m$ dubine na ronioca deluje ukupno dvostruki atmosferski pritisak.')],
    P('dubina', { e: '🤿' }));

  proveri(1000 * 10 * (0.3 - 0.1), 2000);
  Z(2, 'U posudi sa vodom tačka A je na dubini $10 cm$, a tačka B na dubini $30 cm$. Za koliko je pritisak u tački B veći nego u tački A?',
    ['$2 000 Pa$', '$3 000 Pa$', '$1 000 Pa$', '$200 Pa$'],
    [K('Razlika dubina: $30 cm − 10 cm = 20 cm = 0,2 m$.'),
     K('$Δp = ρ g Δh = 1 000 · 10 · 0,2 Pa = 2 000 Pa$.')],
    P('stub', { posude: [{ h: 40, o: '~voda', tacke: [{ d: 10, o: 'A' }, { d: 30, o: 'B' }] }], jed: 'cm' }));

  proveri(1000 * 10 * 0.5, 5000); proveri(800 * 10 * 0.5, 4000);
  Z(2, 'Dve iste posude napunjene su do visine $50 cm$ – jedna vodom ($1 000 kg/m^{3}$), druga uljem ($800 kg/m^{3}$). Koliki je pritisak na dno posude sa uljem?',
    ['$4 000 Pa$', '$5 000 Pa$', '$400 Pa$', '$40 000 Pa$'],
    [K('Na dnu sa vodom: $p = 1 000 · 10 · 0,5 = 5 000 Pa$.'),
     K('Na dnu sa uljem: $p = 800 · 10 · 0,5 = 4 000 Pa$ – manji, jer je ulje ređe.')],
    P('stub', { posude: [{ h: 50, o: '~voda' }, { h: 50, o: '~ulje', b: '#f6c445' }], jed: 'cm', strelice: false }));

  proveri(30000 / (1000 * 10), 3);
  Z(2, 'Manometar na dnu rezervoara sa vodom pokazuje hidrostatički pritisak $30 000 Pa$. Kolika je visina vode u rezervoaru?',
    ['$3 m$', '$30 m$', '$0,3 m$', '$300 m$'],
    [K('Iz $p = ρ g h$: $h = {p|ρ g}$.'),
     K('$h = {30 000 Pa|1 000 kg/m^{3} · 10 N/kg} = 3 m$.')],
    P('stub', { posude: [{ h: 3, o: '~voda', tacke: [{ d: 3, o: '30 kPa' }] }], jed: 'm', mere: false, dno: '?' }));

  Z(1, 'U jedan krak spojenih sudova sipana je voda. Kada se voda umiri, kakvi su nivoi vode u kracima različitih oblika?',
    ['Isti u svim kracima', 'Najviši u najužem kraku', 'Najviši u najširem kraku', 'Najviši u kraku u koji je sipana voda'],
    [K('U spojenim sudovima tečnost miruje kada su pritisci na istoj dubini jednaki.'),
     K('To je moguće samo ako su slobodne površine na istoj visini – bez obzira na oblik i širinu krakova. Tako rade čajnik, kanta za zalivanje i vodovod.')],
    P('spojeni'));

  proveri(Math.round(800 * 0.2 / 1000 * 100), 16);
  Z(3, 'U U-cev je sipana voda, a zatim u levi krak ulje ($800 kg/m^{3}$) do visine $20 cm$ iznad dodira sa vodom. Koliko je visok stub vode u desnom kraku iznad nivoa dodira?',
    ['$16 cm$', '$20 cm$', '$25 cm$', '$4 cm$'],
    [K('Na nivou dodira pritisci u oba kraka su jednaki: $ρ_{u} g h_{u} = ρ_{v} g h_{v}$.'),
     K('$h_{v} = {ρ_{u} · h_{u}|ρ_{v}} = {800 · 20 cm|1 000} = 16 cm$.'),
     K('Ulje stoji više jer je ređe – potreban je viši stub da napravi isti pritisak.')],
    P('ucev', { ro1: 800, ro2: 1000, o1: '~ulje', o2: '~voda', m1: '20 cm', m2: '?' }));

  proveri(1030 * 10 * 100, 1030000);
  Z(2, 'Koliki je hidrostatički pritisak morske vode ($1 030 kg/m^{3}$) na dubini $100 m$?',
    ['$1 030 000 Pa$', '$103 000 Pa$', '$10 300 Pa$', '$1 000 000 Pa$'],
    [K('$p = ρ g h = 1 030 · 10 · 100 Pa$.'),
     K('$p = 1 030 000 Pa ≈ 1 MPa$ – oko deset puta veći od atmosferskog. Zato podmornice imaju debele zidove.')],
    P('dubina', { e: '🛥️' }));

  proveri(1000 * 10 * 0.4, 4000); proveri(4000 * 0.6 * 0.3, 720);
  Z(3, 'Akvarijum dna $60 cm × 30 cm$ napunjen je vodom do visine $40 cm$. Kolikom silom voda pritiska dno?',
    ['$720 N$', '$4 000 N$', '$72 N$', '$7 200 N$'],
    [K('Pritisak na dno: $p = ρ g h = 1 000 · 10 · 0,4 = 4 000 Pa$.'),
     K('Površina dna: $S = 0,6 m · 0,3 m = 0,18 m^{2}$.'),
     K('Sila: $F = p · S = 4 000 Pa · 0,18 m^{2} = 720 N$ – tačno koliko je težina vode ($72 kg$) u akvarijumu pravih zidova.')],
    kutija(6, 3, 4, ['60 cm', '30 cm', '40 cm'], { velicina: 220 }));

  Z(1, 'Na boci sa vodom probušene su tri rupice na različitim visinama. Iz koje rupice voda ističe najjačim mlazom?',
    ['Iz najniže', 'Iz najviše', 'Iz srednje', 'Iz svih jednako'],
    [K('Hidrostatički pritisak raste sa dubinom: $p = ρ g h$.'),
     K('Najniža rupica je najdublje ispod površine vode, pa je tamo pritisak najveći i mlaz najjači. Zato su brane pri dnu najdeblje.')],
    P('rupice'));

  // ════════════════ 21. Atmosferski pritisak ════════════════
  L('Atmosferski pritisak');
  proveri(Math.round(13600 * 9.81 * 0.76), 101396);
  Z(2, 'U Toričelijevom ogledu živa ($13 600 kg/m^{3}$) u cevi stoji na visini $76 cm$. Koliki je atmosferski pritisak? (Uzmi $g = 9,81 N/kg$.)',
    ['Oko $101 400 Pa$', 'Oko $10 300 Pa$', 'Oko $1 014 Pa$', 'Oko $760 Pa$'],
    [K('Stub žive pravi isti pritisak kao atmosfera: $p = ρ g h$.'),
     K('$p = 13 600 · 9,81 · 0,76 Pa ≈ 101 400 Pa$ – to je normalni atmosferski pritisak ($760 mm$ žive).')],
    P('toriceli', { visina: '76 cm' }));

  proveri(1013 * 100, 101300);
  Z(1, 'Barometar pokazuje $1 013 mbar$ (milibara). Koliko je to paskala? ($1 mbar = 100 Pa$)',
    ['$101 300 Pa$', '$10 130 Pa$', '$1 013 Pa$', '$1 013 000 Pa$'],
    [K('$1 mbar = 100 Pa = 1 hPa$ (hektopaskal) – zato meteorolozi govore „$1 013$ hektopaskala“.'),
     K('$1 013 mbar = 1 013 · 100 Pa = 101 300 Pa$.')],
    P('barometar', { od: 950, do: 1050, p: 1013, jedinica: 'mbar' }));

  proveri(100000 * 0.01, 1000);
  Z(2, 'Kolikom silom vazduh pritiska dlan površine $100 cm^{2}$, ako je atmosferski pritisak $100 000 Pa$?',
    ['$1 000 N$', '$100 N$', '$10 N$', '$10 000 N$'],
    [K('$S = 100 cm^{2} = 0,01 m^{2}$; $F = p · S = 100 000 Pa · 0,01 m^{2} = 1 000 N$.'),
     K('To je kao težina tela mase $100 kg$! Ne osećamo je jer vazduh pritiska dlan podjednako sa svih strana, a i pritisak u našem telu je isti.')],
    G([T('🖐️', 0, 0, { vel: 46 }), ...[-1, 0, 1].map((x) => F(x * 0.9, 2.6, 0, -1.2, { b: 0 })), ...[-1, 0, 1].map((x) => F(x * 0.9, -2.6, 0, 1.2, { b: 0 })), T('100 cm²', 2.4, 0, { vel: 13, b: 3 })], { velicina: 180 }));

  Z(1, 'Barometar pokazuje da atmosferski pritisak u toku dana opada. Kakvo se vreme najčešće može očekivati?',
    ['Oblačno, kišovito vreme', 'Sunčano i vedro', 'Mraz i vedro nebo', 'Pritisak ne utiče na vreme'],
    [K('Opadanje pritiska znači da nailazi oblast niskog pritiska (ciklon) – vazduh se diže, hladi i stvaraju se oblaci.'),
     K('Zato pad pritiska najavljuje oblačno vreme i padavine, a rast pritiska – vedrije vreme.')],
    P('barometar', { od: 950, do: 1050, p: 985, skrij: true, jedinica: 'mbar' }));

  proveri(Math.round(120 / 12), 10);
  Z(2, 'Pri dnu atmosfere pritisak opada približno za $1 mm$ žive na svakih $12 m$ visine. Za koliko je manji pritisak na vrhu zgrade visoke $120 m$ nego pri dnu?',
    ['Za oko $10 mm$ žive', 'Za oko $120 mm$ žive', 'Za oko $1 mm$ žive', 'Nije manji'],
    [K('$120 m : 12 m = 10$.'),
     K('Pritisak je manji za oko $10 mm$ žive, tj. oko $1 330 Pa$. Merenjem pritiska može da se odredi nadmorska visina (visinomer u avionu).')],
    P('visina'));

  proveri(100000 / (1000 * 10), 10);
  Z(3, 'Kada bi se Toričelijev ogled izveo sa vodom umesto sa živom, koliko bi bio visok stub vode? (Atmosferski pritisak je oko $100 000 Pa$.)',
    ['Oko $10 m$', 'Oko $76 cm$', 'Oko $1 m$', 'Oko $100 m$'],
    [K('Stub vode treba da napravi isti pritisak kao atmosfera: $ρ g h = p$.'),
     K('$h = {p|ρ g} = {100 000|1 000 · 10} m = 10 m$. Zato je Toričeli koristio živu, koja je $13,6$ puta gušća od vode.')],
    P('toriceli', { visina: '? m' }));

  proveri(1000 * 10 * 0.1, 1000);
  Z(2, 'Otvoreni manometar sa vodom spojen je sa balonom. Nivo vode u kraku prema vazduhu je za $10 cm$ viši nego u kraku prema balonu. Za koliko je pritisak u balonu veći od atmosferskog?',
    ['$1 000 Pa$', '$100 Pa$', '$10 000 Pa$', '$10 Pa$'],
    [K('Razlika nivoa pokazuje razliku pritisaka: $Δp = ρ g Δh$.'),
     K('$Δp = 1 000 · 10 · 0,1 Pa = 1 000 Pa$.')],
    P('manometar', { dh: 10, o: '10 cm' }));

  proveri(90000 * 0.1, 9000);
  Z(3, 'Iz šuplje lopte sastavljene od dve polulopte („Magdeburške polulopte“) izvučen je deo vazduha, tako da je pritisak spolja za $90 000 Pa$ veći nego unutra. Kolikom silom treba vući polulopte da se razdvoje, ako je površina preseka lopte $0,1 m^{2}$?',
    ['$9 000 N$', '$900 N$', '$90 000 N$', '$900 000 N$'],
    [K('Polulopte spaja razlika pritisaka spolja i iznutra, koja deluje na površinu preseka.'),
     K('$F = Δp · S = 90 000 Pa · 0,1 m^{2} = 9 000 N$ – kao težina tela mase $900 kg$. Fon Gerike ih je 1654. razdvajao zapregama konja.')],
    G([{ l: 'A', r: 2, od: 90, do: 270, b: 4, debljina: 3 }, { l: 'B', r: 2, od: -90, do: 90, b: 4, debljina: 3 }, { lin: [[-0.1, -2], [-0.1, 2]], b: 4, debljina: 3 }, { lin: [[0.3, -2], [0.3, 2]], b: 4, debljina: 3 },
      F(-2.2, 0, -2, 0, { o: 'F', b: 1 }), F(2.6, 0, 2, 0, { o: 'F', b: 1 }), T('~vakuum', 0.1, 0, { vel: 11 })], { t: { O: [0, 0], A: [-0.1, 0], B: [0.3, 0] }, bezImena: ['O', 'A', 'B'], velicina: 220 }));

  proveri(950 * 100, 95000);
  Z(1, 'Na planini barometar pokazuje $950 mbar$. Koliko je to kilopaskala?',
    ['$95 kPa$', '$9,5 kPa$', '$950 kPa$', '$0,95 kPa$'],
    [K('$950 mbar = 950 · 100 Pa = 95 000 Pa$.'),
     K('$95 000 Pa = 95 kPa$ – manje od oko $101 kPa$ na nivou mora, jer iznad planine ima manje vazduha.')],
    P('barometar', { od: 900, do: 1050, p: 950, jedinica: 'mbar' }));

  Z(2, 'Kako sok ulazi u slamčicu kada pijemo?',
    ['Atmosferski pritisak ga gura, jer smo u slamčici smanjili pritisak', 'Usta ga privlače kao magnet', 'Sok se sam penje jer je lakši od vazduha', 'Gravitacija ga podiže'],
    [K('Kada usisamo vazduh iz slamčice, pritisak u njoj postaje manji od atmosferskog.'),
     K('Atmosferski pritisak koji deluje na površinu soka u čaši potiskuje sok kroz slamčicu naviše. Na Mesecu, bez atmosfere, ne bismo mogli tako da pijemo!')],
    G([T('🥤', 0, 0, { vel: 52 }), F(-1.3, 1.6, 0, -1.2, { o: 'p₀', b: 1 }), F(1.3, 1.6, 0, -1.2, { o: 'p₀', b: 1 })], { velicina: 160 }));

  // ════════════════ 22. Paskalov zakon i hidraulična presa ════════════════
  L('Paskalov zakon i hidraulična presa');
  proveri(100 * 500 / 10, 5000);
  Z(1, 'Mali klip hidraulične prese ima površinu $10 cm^{2}$, a veliki $500 cm^{2}$. Na mali klip deluje sila $100 N$. Kolika sila deluje na veliki klip?',
    ['$5 000 N$', '$100 N$', '$2 N$', '$50 000 N$'],
    [K('Pritisak se kroz tečnost prenosi nepromenjen (Paskalov zakon): ${F_{1}|S_{1}} = {F_{2}|S_{2}}$.'),
     K('$F_{2} = F_{1} · {S_{2}|S_{1}} = 100 N · 50 = 5 000 N$.')],
    P('presa', { odnos: 5, o1: '100 N', o2: '?', s1: '10 cm²', s2: '500 cm²' }));

  proveri(12000 / 60, 200);
  Z(2, 'Hidraulična dizalica treba da podigne automobil težine $12 000 N$. Površina velikog klipa je $60$ puta veća od površine malog. Kolikom silom treba delovati na mali klip?',
    ['$200 N$', '$720 000 N$', '$12 000 N$', '$2 000 N$'],
    [K('Sile se odnose kao površine klipova: ${F_{2}|F_{1}} = {S_{2}|S_{1}} = 60$.'),
     K('$F_{1} = {12 000 N|60} = 200 N$ – kao da dižemo teret od $20 kg$.')],
    P('presa', { e: '🚗', odnos: 5, o1: '?', o2: '12 000 N', s1: 'S', s2: '60 S' }));

  proveri(40 / 0.002, 20000);
  Z(2, 'Na klip površine $20 cm^{2}$ zatvorenog suda sa vodom deluje sila $40 N$. Koliki dodatni pritisak nastaje u vodi i gde?',
    ['$20 000 Pa$, svuda u vodi jednako', '$20 000 Pa$, samo ispod klipa', '$2 Pa$, svuda u vodi', '$800 Pa$, samo na dnu'],
    [K('$p = {F|S} = {40 N|0,002 m^{2}} = 20 000 Pa$.'),
     K('Po Paskalovom zakonu taj pritisak se prenosi podjednako u svim pravcima, na svaku tačku tečnosti i zidova suda.')],
    P('paskal'));

  proveri(30 / 50, 0.6);
  Z(3, 'Mali klip prese spusti se za $30 cm$. Površina velikog klipa je $50$ puta veća. Za koliko se podigne veliki klip?',
    ['$0,6 cm$', '$30 cm$', '$1 500 cm$', '$6 cm$'],
    [K('Tečnost koju potisne mali klip prelazi pod veliki: zapremine su jednake, $S_{1} h_{1} = S_{2} h_{2}$.'),
     K('$h_{2} = {h_{1}|50} = {30 cm|50} = 0,6 cm$.'),
     K('Presa „dobija“ na sili ($50$ puta), ali „gubi“ na putu ($50$ puta kraći put) – zato dizalicu pumpamo mnogo puta.')],
    P('presa', { odnos: 5, o1: '↓ 30 cm', o2: '↑ ?', s1: 'S', s2: '50 S' }));

  proveri(2000 / 50, 40);
  Z(2, 'Na mali klip prese deluje sila $50 N$, a veliki klip podiže teret silom $2 000 N$. Koliko puta je površina velikog klipa veća od površine malog?',
    ['$40$ puta', '$100 000$ puta', '$1 950$ puta', '$4$ puta'],
    [K('${S_{2}|S_{1}} = {F_{2}|F_{1}}$.'),
     K('${2 000 N|50 N} = 40$ – veliki klip ima $40$ puta veću površinu.')],
    P('presa', { odnos: 4.5, o1: '50 N', o2: '2 000 N', s1: 'S₁', s2: 'S₂ = ?' }));

  proveri((10 / 2) ** 2 * 80, 2000);
  Z(3, 'Klipovi prese su krugovi prečnika $2 cm$ i $10 cm$. Na mali klip deluje sila $80 N$. Kolika sila deluje na veliki klip?',
    ['$2 000 N$', '$400 N$', '$16 N$', '$800 N$'],
    [K('Prečnik je $5$ puta veći – ali površina kruga zavisi od kvadrata prečnika, pa je $5 · 5 = 25$ puta veća.', ['kr']),
     K('$F_{2} = 25 · 80 N = 2 000 N$. (Česta greška: pomnožiti samo sa $5$.)')],
    G([{ kr: 'A', r: 0.5, b: 1, pun: 1 }, { kr: 'B', r: 2.5, b: 4 }, mera(-3.5, -0.9, -2.5, -0.9, '2 cm', { b: 3, oAt: [-3, -1.5] }), mera(0.5, -3, 5.5, -3, '10 cm', { b: 3, oAt: [3, -3.6] }), T('80 N', -3, 0.9, { vel: 13, b: 1 }), T('?', 3, 0, { vel: 22, b: 1 })], { t: { O: [0, 0], A: [-3, 0], B: [3, 0] }, bezImena: ['O', 'A', 'B'], velicina: 240 }),
    { crtez: G([{ kr: 'A', r: 0.5, b: 1, pun: 1 }, { kr: 'B', r: 2.5, b: 4, pun: 1, k: 1, id: 'kr' }, T('d × 5', 0, 1.2, { vel: 14, b: 3 }), T('S × 25', 3, 0, { vel: 18, b: 1, k: 1, id: 'kr' })], { t: { O: [0, 0], A: [-3, 0], B: [3, 0] }, bezImena: ['O', 'A', 'B'], velicina: 220 }) });

  proveri(200000 * 0.001, 200);
  Z(2, 'Kočiona tečnost u automobilu prenosi pritisak $200 kPa$ do klipa kočnice površine $10 cm^{2}$. Kolikom silom klip pritiska disk točka?',
    ['$200 N$', '$20 N$', '$2 000 N$', '$20 000 N$'],
    [K('$p = 200 kPa = 200 000 Pa$, $S = 10 cm^{2} = 0,001 m^{2}$.'),
     K('$F = p · S = 200 000 · 0,001 N = 200 N$. Isti pritisak stiže do sva četiri točka – zato kočnice rade ravnomerno.')],
    G([T('🚗', 0, 0, { vel: 48 }), T('200 kPa', 0, -1.6, { vel: 13, b: 1 })], { velicina: 160 }));

  Z(1, 'U plastičnoj kesi punoj vode probušeno je više rupica na raznim stranama. Kada se kesa stisne, kako ističe voda?',
    ['Iz svih rupica, na sve strane', 'Samo iz rupica na dnu', 'Samo iz rupica naspram mesta gde stiskamo', 'Samo iz najviše rupice'],
    [K('Pritisak koji napravimo stiskanjem tečnost prenosi podjednako u svim pravcima (Paskalov zakon).'),
     K('Zato voda šiklja iz svih rupica, bez obzira na to sa koje strane stiskamo.')],
    P('paskal'));

  proveri(10000 / 0.05, 200000);
  Z(2, 'Veliki klip dizalice površine $0,05 m^{2}$ podiže teret težine $10 000 N$. Koliki je pritisak ulja u dizalici?',
    ['$200 000 Pa$', '$500 Pa$', '$50 000 Pa$', '$2 000 Pa$'],
    [K('$p = {F|S} = {10 000 N|0,05 m^{2}}$.'),
     K('$p = 200 000 Pa = 200 kPa$ – isti pritisak je i ispod malog klipa.')],
    P('presa', { odnos: 5, o1: '', o2: '10 000 N', s1: '', s2: '0,05 m²' }));

  proveri(150000 * 0.0002, 30);
  Z(2, 'Vazduh u gumi bicikla ima pritisak za $150 kPa$ veći od atmosferskog. Kolikom silom vazduh iznutra gura zakrpu površine $2 cm^{2}$ (višak pritiska)?',
    ['$30 N$', '$300 N$', '$75 N$', '$3 N$'],
    [K('Paskalov zakon važi i za gasove: pritisak u gumi je isti na svakom mestu, pa i na zakrpi.'),
     K('$F = p · S = 150 000 Pa · 0,0002 m^{2} = 30 N$ – kao težina tela mase $3 kg$ na površini manjoj od nokta.')],
    G([{ kr: 'O', r: 2.4, b: 5, debljina: 10 }, { kr: 'O', r: 1.9, b: 5, debljina: 1.5 }, { lin: [[-0.25, 2.15], [0.25, 2.15]], b: 1, debljina: 12 }, F(0, 1.1, 0, 0.9, { b: 1 }), F(-1.2, -0.6, -0.6, -0.3, { b: 0 }), F(1.2, -0.6, 0.6, -0.3, { b: 0 }), T('~zakrpa 2 cm²', 0, 3.3, { vel: 12, b: 1 }), T('150 kPa', 0, 0, { vel: 14, b: 3 })], { velicina: 200 }));
};
