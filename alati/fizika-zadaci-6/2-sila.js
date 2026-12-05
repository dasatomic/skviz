// Tema 2: Sila – slaganje sila istog pravca, sila elastičnosti i dinamometar, težina, trenje i otpor sredine
module.exports = ({ L, Z, K, G, S, proveri, b, r, F, telo, tlo, T, mera, grafik }) => {
  // dinamometar (geo): n podeoka, kazaljka na podeoku p; natpisi – brojevi uz svaki „svaki“-ti podeok (vrednost = indeks · korak)
  const dinamometar = (n, p, { korak = 1, svaki = 2, brojevi = true, teg = '', k, id, jed = 'N', kazaljka = true } = {}) => {
    const d = 0.5, y0 = 5.5, e = [
      { lin: [[-0.7, 6.3], [0.7, 6.3], [0.7, y0 - n * d - 0.4], [-0.7, y0 - n * d - 0.4]], zatv: 1, b: 4, gusto: 1 },
      { lin: [[0, 6.3], [0, 6.9]], b: 4, debljina: 2 }, T('◡', 0, 7.05, { vel: 14 }),
    ];
    for (let i = 0; i <= n; i++) {
      const y = r(y0 - i * d);
      e.push({ lin: [[0.15, y], [0.7, y]], b: 5, debljina: i % svaki ? 1 : 2 });
      if (brojevi && i % svaki === 0) e.push(T(b(i * korak), 1.25, y, { vel: 11 }));
    }
    if (brojevi) e.push(T(jed, 1.25, r(y0 + 0.45), { vel: 10 }));
    const yp = r(y0 - p * d);
    if (kazaljka) e.push({ lin: [[-0.55, yp], [0.7, yp]], b: 1, debljina: 3.5, ...(k !== undefined ? { k } : {}), ...(id ? { id } : {}) });
    e.push({ lin: [[0, yp], [0, r(y0 - n * d - 0.9)]], b: 4, debljina: 2 });
    const yt = r(y0 - n * d - 1.6);
    e.push({ lin: [[-0.6, yt + 0.6], [0.6, yt + 0.6], [0.6, yt - 0.6], [-0.6, yt - 0.6]], zatv: 1, b: 3, gusto: 1 });
    if (teg) e.push(T(teg, 0, yt, { vel: 12 }));
    return e;
  };

  // ════════════════ 7. Slaganje sila istog pravca ════════════════
  L('Slaganje sila istog pravca');
  proveri(30 + 20, 50);
  Z(1, 'Dva druga guraju kolica u istom smeru: jedan silom $30 N$, a drugi silom $20 N$. Kolika je rezultanta ovih sila?',
    ['$50 N$ u smeru guranja', '$10 N$ u smeru guranja', '$25 N$ u smeru guranja', '$600 N$ u smeru guranja'],
    [K('Sile istog pravca i istog smera se **sabiraju**: $R = F_{1} + F_{2}$.'),
     K('$R = 30 N + 20 N = 50 N$, u istom smeru kao i obe sile.', [],
       S('sile', { sile: [{ F: 30, ugao: 0, o: '30 N' }, { F: 20, ugao: 0, o: '20 N' }], e: '🛒', rezultanta: 'R = 50 N', kretanje: true }))],
    S('sile', { sile: [{ F: 30, ugao: 0, o: '30 N' }, { F: 20, ugao: 0, o: '20 N' }], e: '🛒' }));

  proveri(30 - 20, 10);
  Z(1, 'Na kutiju deluju dve sile istog pravca: $30 N$ udesno i $20 N$ ulevo. Kolika je rezultanta i kakav joj je smer?',
    ['$10 N$ udesno', '$50 N$ udesno', '$10 N$ ulevo', '$0 N$'],
    [K('Sile suprotnog smera se **oduzimaju** (od veće manja): $R = 30 N − 20 N = 10 N$.'),
     K('Rezultanta ima smer veće sile – udesno.', [],
       S('sile', { sile: [{ F: 30, ugao: 0, o: '30 N' }, { F: 20, ugao: 180, o: '20 N' }], telo: '📦', rezultanta: 'R = 10 N', kretanje: true }))],
    S('sile', { sile: [{ F: 30, ugao: 0, o: '30 N' }, { F: 20, ugao: 180, o: '20 N' }], telo: '' }));

  proveri((150 + 120 + 130) - (180 + 200), 20);
  Z(2, 'U nadvlačenju konopca levu ekipu čine troje dece koja vuku silama $150 N$, $120 N$ i $130 N$, a desnu dvoje sa silama $180 N$ i $200 N$. Kolika je rezultanta i koja ekipa pobeđuje?',
    ['$20 N$, pobeđuje leva ekipa', '$20 N$, pobeđuje desna ekipa', '$780 N$, pobeđuje leva ekipa', '$0 N$, nerešeno'],
    [K('Leva ekipa: $150 + 120 + 130 = 400 N$ (sve sile ulevo se sabiraju).'),
     K('Desna ekipa: $180 + 200 = 380 N$.'),
     K('Ekipe vuku u suprotnim smerovima: $R = 400 N − 380 N = 20 N$, ulevo – pobeđuje leva ekipa, iako ima manje „najjačih“ pojedinaca.', [],
       S('sile', { sile: [{ F: 400, ugao: 180, o: '400 N' }, { F: 380, ugao: 0, o: '380 N' }], e: '🪢', rezultanta: 'R = 20 N', kretanje: true }))],
    G([{ lin: [[0, 0], [12, 0]], b: 3, debljina: 3 }, ...[[0.5, '150 N'], [2, '120 N'], [3.5, '130 N'], [8.5, '180 N'], [10.5, '200 N']].flatMap(([x, o]) => [T('🧒', x, 0.7, { vel: 24 }), T(o, x, -0.6, { vel: 12 })]),
      { lin: [[6, -1], [6, 1.2]], b: 1, debljina: 2, isp: 1 }, F(4.6, 1.8, -2.5, 0, { b: 0, deb: 2 }), F(7.4, 1.8, 2.5, 0, { b: 1, deb: 2 })], { velicina: 300 }));

  proveri(40 - 25, 15);
  Z(2, 'Na telo deluju dve sile duž istog pravca: $40 N$ ulevo i $25 N$ udesno. Kolika treća sila, duž istog pravca, treba da deluje da bi telo bilo u ravnoteži?',
    ['$15 N$ udesno', '$15 N$ ulevo', '$65 N$ udesno', '$65 N$ ulevo'],
    [K('Rezultanta prve dve sile: $40 N − 25 N = 15 N$ ulevo.'),
     K('Telo je u ravnoteži kad je ukupna rezultanta $0$. Zato treća sila mora poništiti ovih $15 N$: iste veličine, suprotnog smera – $15 N$ udesno.', [],
       S('sile', { sile: [{ F: 40, ugao: 180, o: '40 N' }, { F: 25, ugao: 0, o: '25 N' }, { F: 15, ugao: 0, o: '15 N', b: 2 }], telo: '', rezultanta: 'R = 0' }))],
    S('sile', { sile: [{ F: 40, ugao: 180, o: '40 N' }, { F: 25, ugao: 0, o: '25 N' }], telo: '?' }));

  proveri(200 / 2, 100);
  Z(1, 'Saksija težine $200 N$ visi na dva jednaka uspravna užeta. Kojom silom zateže svako uže, ako dele teret podjednako?',
    ['$100 N$', '$200 N$', '$400 N$', '$50 N$'],
    [K('Saksija miruje, pa je rezultanta sila $0$: zbir sila užadi (nagore) jednak je težini (nadole).'),
     K('$F_{1} + F_{2} = 200 N$, a sile su jednake: $F = 200 N : 2 = 100 N$.')],
    G([{ lin: [[-2.5, 4.5], [2.5, 4.5]], b: 4, debljina: 4 }, { lin: [[-0.7, 4.5], [-0.7, 1.6]], b: 3, debljina: 1.5 }, { lin: [[0.7, 4.5], [0.7, 1.6]], b: 3, debljina: 1.5 }, T('🪴', 0, 1, { vel: 34 }),
      F(-1.4, 1.8, 0, 1.8, { o: 'F₁ = ?', b: 0 }), F(1.4, 1.8, 0, 1.8, { o: 'F₂ = ?', b: 0 }), F(0, 0.2, 0, -2.4, { o: '200 N', b: 1 })], { velicina: 220 }));

  proveri(600 + 150 - 750, 0);
  Z(2, 'Konj vuče zaprežna kola silom $600 N$, a čovek ih gura u istom smeru silom $150 N$. Ukupna sila otpora (trenja) je $750 N$. Kakvo je kretanje kola ako su već u pokretu?',
    ['Kreću se stalnom brzinom', 'Ubrzavaju', 'Usporavaju', 'Kreću se unazad'],
    [K('Sile u smeru kretanja: $600 N + 150 N = 750 N$.'),
     K('Otpor ($750 N$) deluje suprotno: $R = 750 N − 750 N = 0$.'),
     K('Kada je rezultanta nula, telo zadržava brzinu – kola se kreću ravnomerno (stalnom brzinom). To je zakon inercije!')],
    S('sile', { sile: [{ F: 600, ugao: 0, o: '600 N' }, { F: 150, ugao: 0, o: '150 N' }, { F: 750, ugao: 180, o: '750 N', b: 1 }], e: '🐎' }));

  proveri((70 + 10) / 2, 40); proveri((70 - 10) / 2, 30);
  Z(3, 'Kada dve sile deluju u istom smeru, njihova rezultanta je $70 N$, a kada deluju u suprotnim smerovima, rezultanta je $10 N$. Kolike su te sile?',
    ['$40 N$ i $30 N$', '$35 N$ i $35 N$', '$60 N$ i $10 N$', '$50 N$ i $20 N$'],
    [K('Istog smera: $F_{1} + F_{2} = 70 N$. Suprotnog smera: $F_{1} − F_{2} = 10 N$.'),
     K('Kad saberemo te dve jednakosti: $2F_{1} = 80 N$, pa je $F_{1} = 40 N$.'),
     K('Tada je $F_{2} = 70 N − 40 N = 30 N$. Provera: $40 − 30 = 10$ ✓.', [],
       S('sile', { sile: [{ F: 40, ugao: 0, o: '40 N' }, { F: 30, ugao: 180, o: '30 N' }], telo: '', rezultanta: '10 N' }))],
    G([F(0, 1.5, 4, 0, { o: 'F₁', b: 0 }), F(4, 1.5, 3, 0, { o: 'F₂', b: 1 }), T('= 70 N', 8.5, 1.5, { b: 2 }), F(0, -0.5, 4, 0, { o: 'F₁', b: 0 }), F(4, -1, -3, 0, { o: 'F₂', b: 1 }), T('= 10 N', 8.5, -0.8, { b: 2 })], { velicina: 280 }));

  proveri(5000 - 5000, 0);
  Z(1, 'Lift mase oko $500 kg$ ima težinu $5 000 N$ i miruje na spratu. Kolikom silom ga drži uže i kolika je rezultanta?',
    ['$5 000 N$ nagore, rezultanta $0$', '$10 000 N$, rezultanta $5 000 N$', '$0 N$, rezultanta $5 000 N$', '$5 000 N$ nadole, rezultanta $10 000 N$'],
    [K('Lift miruje, pa je u ravnoteži – rezultanta svih sila je nula.'),
     K('Na lift deluju težina ($5 000 N$, nadole) i sila užeta (nagore). Da bi se poništile, sila užeta mora biti $5 000 N$ nagore.')],
    S('sile', { sile: [{ F: 5000, ugao: 90, o: 'F = ?' }, { F: 5000, ugao: 270, o: '5 000 N', b: 1 }], e: '🛗' }));

  proveri(60 + 40 - 30, 70);
  Z(2, 'Ana vuče sanke silom $60 N$, a Marko ih gura u istom smeru silom $40 N$. Sila trenja je $30 N$. Kolika je rezultanta sila na sanke?',
    ['$70 N$ u smeru kretanja', '$130 N$ u smeru kretanja', '$50 N$ u smeru kretanja', '$30 N$ suprotno kretanju'],
    [K('Sile u smeru kretanja se sabiraju: $60 N + 40 N = 100 N$.'),
     K('Trenje deluje suprotno: $R = 100 N − 30 N = 70 N$, u smeru kretanja – sanke ubrzavaju.', [],
       S('sile', { sile: [{ F: 60, ugao: 0, o: '60 N' }, { F: 40, ugao: 0, o: '40 N' }, { F: 30, ugao: 180, o: '30 N', b: 1 }], e: '🛷', rezultanta: 'R = 70 N', kretanje: true }))],
    S('sile', { sile: [{ F: 60, ugao: 0, o: '60 N' }, { F: 40, ugao: 0, o: '40 N' }, { F: 30, ugao: 180, o: '30 N', b: 1 }], e: '🛷' }));

  proveri(5 - 3, 2);
  Z(3, 'Na balon napunjen helijumom deluje sila potiska vazduha $5 N$ nagore i težina $3 N$ nadole. Kolikom silom i u kom smeru dete mora da drži konac da balon miruje?',
    ['$2 N$, konac vuče balon nadole', '$8 N$, konac vuče balon nadole', '$2 N$, konac vuče balon nagore', '$5 N$, konac vuče balon nadole'],
    [K('Bez konca rezultanta bi bila $5 N − 3 N = 2 N$ nagore – balon bi odleteo.'),
     K('Da bi balon mirovao, konac mora da ga vuče nadole silom $2 N$: $3 N + 2 N = 5 N$ nadole, koliko i potisak nagore.', [],
       S('sile', { sile: [{ F: 5, ugao: 90, o: '5 N', b: 2 }, { F: 3, ugao: 270, o: '3 N', b: 1 }, { F: 2, ugao: 270, o: '2 N', b: 3 }], e: '🎈', rezultanta: 'R = 0' }))],
    S('sile', { sile: [{ F: 5, ugao: 90, o: '5 N', b: 2 }, { F: 3, ugao: 270, o: '3 N', b: 1 }], e: '🎈' }));

  // ════════════════ 8. Sila elastičnosti i dinamometar ════════════════
  L('Sila elastičnosti i dinamometar');
  proveri(10 * 2 / 4, 5);
  Z(1, 'Opruga se pod dejstvom sile $4 N$ izduži za $2 cm$. Za koliko će se izdužiti pod dejstvom sile $10 N$? (Opruga ostaje elastična.)',
    ['$5 cm$', '$8 cm$', '$20 cm$', '$2,5 cm$'],
    [K('Izduženje elastične opruge srazmerno je sili: koliko puta veća sila, toliko puta veće izduženje.'),
     K('$4 N → 2 cm$, pa je $1 N → 0,5 cm$.'),
     K('$10 N → 10 · 0,5 cm = 5 cm$.', [], S('opruga', { tip: 'istezanje', koraci: [{ F: '4 N', dl: 2, o: '2 cm' }, { F: '10 N', dl: 5, o: '5 cm' }] }))],
    S('opruga', { tip: 'istezanje', koraci: [{ F: '4 N', dl: 2, o: '2 cm' }, { F: '10 N', dl: 5, o: '?' }] }));

  proveri(15 + 10 * (3 / 6), 20);
  Z(2, 'Neistegnuta opruga je duga $15 cm$. Kada se na nju okači teg težine $6 N$, dugačka je $18 cm$. Kolika će biti njena dužina sa tegom težine $10 N$?',
    ['$20 cm$', '$25 cm$', '$30 cm$', '$23 cm$'],
    [K('Izduženje za $6 N$: $Δl = 18 cm − 15 cm = 3 cm$, tj. $0,5 cm$ po njutnu.'),
     K('Za $10 N$: $Δl = 10 · 0,5 cm = 5 cm$.'),
     K('Dužina opruge: $l = 15 cm + 5 cm = 20 cm$. (Zamka: $25 cm$ se dobije ako se i početna dužina „srazmerno“ uveća.)')],
    S('opruga', { tip: 'istezanje', koraci: [{ F: '6 N', dl: 3, o: 'l = 18 cm' }, { F: '10 N', dl: 5, o: 'l = ?' }] }));

  proveri(7 * 0.5, 3.5);
  Z(2, 'Na skali dinamometra između $0$ i $1 N$ nalaze se dva podeoka (crtice su na svakih $0,5 N$). Kazaljka se zaustavila na sedmoj crtici ispod nule. Kolika je težina tega?',
    ['$3,5 N$', '$7 N$', '$14 N$', '$0,7 N$'],
    [K('Vrednost jednog podeoka: $1 N : 2 = 0,5 N$.'),
     K('Sedma crtica: $7 · 0,5 N = 3,5 N$.', ['kaz'])],
    G([dinamometar(10, 7, { korak: 0.5, brojevi: false, teg: '?', k: 0, id: 'kaz' }), T('~1 podeok = 0,5 N', 4.2, 5, { vel: 12, b: 3 })], { velicina: 200 }),
    { crtez: G([dinamometar(10, 7, { korak: 0.5, svaki: 2, teg: '3,5 N', k: 0, id: 'kaz' })], { velicina: 200 }) });

  proveri(6 / 3, 2);
  Z(1, 'Opruga se izduži za $3 cm$ kada na nju deluje sila $6 N$. Kolika sila je izduži za $1 cm$?',
    ['$2 N$', '$18 N$', '$0,5 N$', '$3 N$'],
    [K('Sila i izduženje su srazmerni: $6 N : 3 cm = 2 N$ za svaki centimetar.'),
     K('Za izduženje od $1 cm$ potrebna je sila $2 N$.')],
    S('opruga', { tip: 'istezanje', koraci: [{ F: '6 N', dl: 3, o: '3 cm' }, { F: '?', dl: 1, o: '1 cm' }] }));

  {
    proveri(10 * 2 / 4, 5);
    const g = grafik({ xmax: 12, ymax: 6, xk: 2, yk: 1, x: 'Δl (cm)', y: 'F (N)' });
    Z(2, 'Na grafiku je prikazana zavisnost sile elastičnosti opruge od izduženja. Kolikom silom treba istegnuti oprugu da bi se izdužila za $10 cm$?',
      ['$5 N$', '$20 N$', '$2 N$', '$10 N$'],
      [K('Sa grafika: za izduženje $4 cm$ sila je $2 N$.', ['p1']),
       K('Grafik je prava kroz početak – sila je srazmerna izduženju: $0,5 N$ po centimetru.'),
       K('Za $10 cm$: $F = 10 · 0,5 N = 5 N$.', ['p2'])],
      G([g.e, g.linija([[0, 0], [8, 4]], { crtaj: false }), g.tacka(4, 2), g.proj(4, 2)], { velicina: 300 }),
      { crtez: G([g.e, g.linija([[0, 0], [8, 4]], { crtaj: false }), g.proj(4, 2, { k: 1, id: 'p1' }), { ...g.linija([[8, 4], [11, 5.5]], { b: 1, k: 3, id: 'p2' }), isp: 1 }, g.proj(10, 5, { k: 3, id: 'p2' }), g.tacka(10, 5, { k: 3, id: 'p2', b: 1 })], { velicina: 300 }) });
  }

  proveri(3.5 * 5 / 10, 1.75);
  Z(3, 'Dinamometar ima opseg $10 N$, a skala mu je duga $5 cm$ (od $0$ do $10 N$). Na kojoj udaljenosti od nule se nalazi oznaka $3,5 N$?',
    ['$1,75 cm$', '$3,5 cm$', '$7 cm$', '$0,35 cm$'],
    [K('Opruga dinamometra je elastična, pa je skala ravnomerna: $5 cm$ za $10 N$, tj. $0,5 cm$ po njutnu.'),
     K('$3,5 N → 3,5 · 0,5 cm = 1,75 cm$ od nule.')],
    G([dinamometar(10, 3.5, { korak: 1, svaki: 2, teg: '3,5 N' }), mera(-1.3, 5.5, -1.3, 0.5, '5 cm', { b: 3, oAt: [-2.3, 3] })], { velicina: 200 }));

  proveri(2 * 2, 4); proveri(1.5 * 2, 3);
  Z(2, 'Kada se o dinamometar okači jedan teg, kazaljka pokaže $2 N$, a opruga se izduži za $1,5 cm$. Šta pokazuje dinamometar i koliko je izduženje kada se okače dva takva tega?',
    ['$4 N$ i $3 cm$', '$4 N$ i $1,5 cm$', '$2 N$ i $3 cm$', '$4 N$ i $6 cm$'],
    [K('Dva ista tega imaju dvostruko veću težinu: $2 · 2 N = 4 N$.'),
     K('Dvostruka sila daje dvostruko izduženje: $2 · 1,5 cm = 3 cm$.')],
    S('opruga', { tip: 'istezanje', koraci: [{ F: '2 N', dl: 1.5, o: '1,5 cm' }, { F: '2 · 2 N', dl: 3, o: '?' }] }));

  proveri((17 - 12) / ((14 - 12) / 2), 5);
  Z(3, 'Opruga je bez tereta duga $12 cm$. Sa tegom težine $2 N$ dugačka je $14 cm$. Koliki teg treba okačiti da bi bila duga $17 cm$?',
    ['$5 N$', '$8,5 N$', '$3 N$', '$7 N$'],
    [K('Izduženje sa $2 N$: $14 − 12 = 2 cm$, tj. $1 cm$ po njutnu.'),
     K('Traženo izduženje: $17 cm − 12 cm = 5 cm$.'),
     K('Potrebna sila: $5 cm · 1 N/cm = 5 N$. (Zamka: $17 : 2 = 8,5$ zanemaruje početnu dužinu.)')],
    S('opruga', { tip: 'istezanje', koraci: [{ F: '2 N', dl: 2, o: 'l = 14 cm' }, { F: '?', dl: 5, o: 'l = 17 cm' }] }));

  proveri(1.5 * 2 / 0.5, 6);
  Z(1, 'Gumica se pod silom $0,5 N$ izduži za $2 cm$. Za koliko će se izdužiti pod silom $1,5 N$ (ako i dalje ostaje elastična)?',
    ['$6 cm$', '$3 cm$', '$4 cm$', '$1,5 cm$'],
    [K('$1,5 N$ je tri puta veća sila od $0,5 N$.'),
     K('Izduženje je takođe tri puta veće: $3 · 2 cm = 6 cm$.'),
     K('Previše istegnuta gumica se ne vrati u prvobitni oblik – tada je prešla granicu elastičnosti.')],
    S('opruga', { tip: 'istezanje', koraci: [{ F: '0,5 N', dl: 2, o: '2 cm' }, { F: '1,5 N', dl: 6, o: '?' }] }));

  proveri(4 * 2 / 2, 4);
  Z(2, 'Dinamometar pokazuje $2 N$ kada je opruga istegnuta $2 cm$. Do koje vrednosti je istegnuta opruga ako dinamometar pokazuje $4 N$, a kolika je tada sila elastičnosti opruge?',
    ['$4 cm$; sila elastičnosti je $4 N$, naviše', '$4 cm$; sila elastičnosti je $0 N$', '$8 cm$; sila elastičnosti je $4 N$, naniže', '$2 cm$; sila elastičnosti je $2 N$, naviše'],
    [K('Dvostruko veća sila – dvostruko veće izduženje: $4 cm$.'),
     K('Opruga se „bori“ da se vrati u prvobitni oblik: njena sila elastičnosti jednaka je težini tega ($4 N$), a deluje suprotno – naviše.')],
    G([dinamometar(8, 4, { korak: 1, svaki: 2, teg: '4 N' }), F(-1.1, -0.4, 0, 1.6, { o: 'Fₑₗ', b: 2 }), F(0, -0.8, 0, -1.6, { o: 'Q', b: 1 })], { velicina: 200 }));

  // ════════════════ 9. Gravitaciona sila i težina tela ════════════════
  L('Gravitaciona sila i težina tela');
  proveri(5 * 10, 50);
  Z(1, 'Kolika je težina tela mase $5 kg$ na Zemlji? (Uzmi $g = 10 N/kg$.)',
    ['$50 N$', '$5 N$', '$0,5 N$', '$15 N$'],
    [K('Težina je proizvod mase i ubrzanja Zemljine teže: $Q = m · g$.'),
     K('$Q = 5 kg · 10 N/kg = 50 N$.')],
    S('sile', { sile: [{ F: 50, ugao: 270, o: 'Q = ?', b: 1 }], e: '🎒' }));

  proveri(600 / 10, 60);
  Z(1, 'Vaga u kupatilu „misli“ da meri težinu: čovek pritiska podlogu silom $600 N$. Kolika je njegova masa? ($g = 10 N/kg$)',
    ['$60 kg$', '$6 000 kg$', '$600 kg$', '$6 kg$'],
    [K('Iz $Q = m · g$ sledi $m = {Q|g}$.'),
     K('$m = {600 N|10 N/kg} = 60 kg$.')],
    S('sile', { sile: [{ F: 600, ugao: 270, o: '600 N', b: 1 }], e: '🧍' }));

  proveri(90 * 1.6, 144);
  Z(2, 'Astronaut sa skafanderom ima masu $90 kg$. Kolika je njegova težina na Mesecu, gde je $g = 1,6 N/kg$?',
    ['$144 N$', '$900 N$', '$56,25 N$', '$90 N$'],
    [K('Masa je ista i na Mesecu: $90 kg$.'),
     K('$Q = m · g_{M} = 90 kg · 1,6 N/kg = 144 N$ – oko šest puta manje nego na Zemlji ($900 N$). Zato astronauti na Mesecu skakuću.')],
    S('sile', { sile: [{ F: 144, ugao: 270, o: 'Q = ?', b: 1 }], e: '🧑‍🚀' }));

  proveri(2 * 1.6, 3.2);
  Z(2, 'Teg mase $2 kg$ okačen o dinamometar na Zemlji pokazuje $20 N$. Šta bi isti dinamometar pokazao na Mesecu ($g = 1,6 N/kg$) i kolika bi bila masa tega?',
    ['$3,2 N$; masa $2 kg$', '$20 N$; masa $2 kg$', '$3,2 N$; masa $0,32 kg$', '$12,5 N$; masa $2 kg$'],
    [K('Masa je svojstvo tela i ne zavisi od mesta: i na Mesecu je $2 kg$.'),
     K('Dinamometar meri težinu: $Q = 2 kg · 1,6 N/kg = 3,2 N$.')],
    G([dinamometar(10, 10, { korak: 2, svaki: 1, teg: '2 kg' }), T('🌍', 0, 8, { vel: 22 }), dinamometar(10, 1.6, { korak: 2, svaki: 1, teg: '2 kg', kazaljka: false }).map((e) => JSON.parse(JSON.stringify(e).replace(/\[(-?[\d.]+),/g, (m0, x) => `[${r(+x + 4.5)},`))), T('🌕', 4.5, 8, { vel: 22 }), T('?', 6.3, 4.4, { b: 1, vel: 18 })], { velicina: 260 }));

  proveri(0.2 * 10, 2);
  Z(1, 'Jabuka ima masu $200 g$. Kolika je njena težina? ($g = 10 N/kg$)',
    ['$2 N$', '$2 000 N$', '$20 N$', '$0,2 N$'],
    [K('Masu pretvaramo u kilograme: $200 g = 0,2 kg$.'),
     K('$Q = 0,2 kg · 10 N/kg = 2 N$. Zamka: $2 000 N$ se dobije ako se zaboravi pretvaranje grama.'),
     K('Zanimljivo: jedan njutn je otprilike težina male jabuke od $100 g$.')],
    S('sile', { sile: [{ F: 2, ugao: 270, o: 'Q = ?', b: 1 }], e: '🍎' }));

  proveri(40 * 10 - 40 * 3.7, 252);
  Z(3, 'Dete mase $40 kg$ otputovalo bi na Mars, gde je $g = 3,7 N/kg$. Za koliko bi njegova težina bila manja nego na Zemlji ($g = 10 N/kg$)?',
    ['Za $252 N$', 'Za $148 N$', 'Za $6,3 N$', 'Ne bi se promenila'],
    [K('Na Zemlji: $Q_{Z} = 40 · 10 = 400 N$.'),
     K('Na Marsu: $Q_{M} = 40 · 3,7 = 148 N$.'),
     K('Razlika: $400 N − 148 N = 252 N$. Masa bi ostala $40 kg$.')],
    G([T('🌍', 0, 3, { vel: 30 }), T('🔴', 5, 3, { vel: 26 }), F(0, 1.8, 0, -3, { o: '400 N', b: 1 }), F(5, 1.8, 0, -1.11, { o: '?', b: 1 }), T('🧒', 0, 2.1, { vel: 18 }), T('🧒', 5, 2.1, { vel: 18 })], { velicina: 220 }));

  proveri((3 + 0.5) * 10, 35);
  Z(2, 'U kesi su $3 kg$ krompira i hleb od $500 g$. Kolikom silom kesa vuče ruku nadole (zanemari masu kese)? ($g = 10 N/kg$)',
    ['$35 N$', '$530 N$', '$3,5 N$', '$80 N$'],
    [K('Ukupna masa: $3 kg + 0,5 kg = 3,5 kg$.'),
     K('$Q = 3,5 kg · 10 N/kg = 35 N$.')],
    S('sile', { sile: [{ F: 35, ugao: 270, o: 'Q = ?', b: 1 }, { F: 35, ugao: 90, o: '~ruka', b: 2 }], e: '🛍️' }));

  proveri(Math.floor(25 / (0.2 * 10)), 12);
  Z(3, 'Konac može da izdrži silu od najviše $25 N$. Koliko najviše tegova od po $200 g$ može da se okači o njega, a da ne pukne? ($g = 10 N/kg$)',
    ['$12$', '$125$', '$13$', '$5$'],
    [K('Težina jednog tega: $0,2 kg · 10 N/kg = 2 N$.'),
     K('$25 N : 2 N = 12,5$ – ali tegova mora biti ceo broj.'),
     K('$12$ tegova ima težinu $24 N$ (izdrži), a $13$ tegova $26 N$ – konac bi pukao.')],
    G([{ lin: [[-1, 6], [1, 6]], b: 4, debljina: 4 }, { lin: [[0, 6], [0, 4]], b: 3, debljina: 1.5 }, ...[0, 1, 2, 3].map((i) => ({ lin: [[-0.5, 4 - i * 0.7], [0.5, 4 - i * 0.7], [0.5, 3.45 - i * 0.7], [-0.5, 3.45 - i * 0.7]], zatv: 1, b: 4, gusto: 1 })), T('⋮', 0, 0.8, { vel: 22 }), T('200 g', 1.5, 3.7, { vel: 12 }), T('~najviše 25 N', 2.4, 5.4, { vel: 12, b: 1 })], { velicina: 200 }));

  proveri(1 * 10, 10);
  Z(1, 'Flaša sadrži $1 l$ vode, čija je masa $1 kg$. Kolika je težina te vode? ($g = 10 N/kg$)',
    ['$10 N$', '$1 N$', '$100 N$', '$0,1 N$'],
    [K('$Q = m · g = 1 kg · 10 N/kg = 10 N$.'),
     K('Kad nosimo flašu od litre, ruka drži silu od oko $10 N$.')],
    S('sile', { sile: [{ F: 10, ugao: 270, o: 'Q = ?', b: 1 }], e: '🫙' }));

  proveri(100 / 4, 25);
  Z(2, 'Na nepoznatoj planeti teg mase $4 kg$ ima težinu $100 N$. Kolika je vrednost $g$ na toj planeti?',
    ['$25 N/kg$', '$400 N/kg$', '$10 N/kg$', '$0,04 N/kg$'],
    [K('Iz $Q = m · g$ sledi $g = {Q|m}$.'),
     K('$g = {100 N|4 kg} = 25 N/kg$ – skoro kao na Jupiteru ($≈ 25 N/kg$), najvećoj planeti Sunčevog sistema.')],
    G([dinamometar(10, 10, { korak: 10, svaki: 2, teg: '4 kg' }), T('🪐', 3, 6, { vel: 30 })], { velicina: 200 }));

  // ════════════════ 10. Sila trenja i sila otpora sredine ════════════════
  L('Sila trenja i sila otpora sredine');
  proveri(80, 80);
  Z(1, 'Sanduk vučemo po podu stalnom brzinom, pri čemu dinamometar pokazuje $80 N$. Kolika je sila trenja?',
    ['$80 N$', '$0 N$', '$160 N$', '$40 N$'],
    [K('Kretanje stalnom brzinom znači da je rezultanta sila jednaka nuli.'),
     K('Zato je sila trenja jednaka vučnoj sili, a suprotnog smera: $F_{tr} = 80 N$.', [],
       S('sile', { sile: [{ F: 80, ugao: 0, o: '80 N' }, { F: 80, ugao: 180, o: 'Fₜᵣ = 80 N', b: 1 }], telo: '📦' }))],
    S('kretanje', { tela: [{ e: '📦', v: 1, o: '~stalna brzina' }], duzina: 8, podeok: 1, natpisi: 99, sat: false, trajanje: 7 }));

  proveri(120 - 80, 40);
  Z(2, 'Sanduk vučemo silom $120 N$, a sila trenja je $80 N$. Kolika je rezultanta i šta se dešava sa brzinom sanduka?',
    ['$40 N$ u smeru vučenja – brzina raste', '$200 N$ – brzina raste', '$40 N$ – brzina je stalna', '$0 N$ – sanduk miruje'],
    [K('$R = 120 N − 80 N = 40 N$, u smeru vučenja.'),
     K('Rezultanta različita od nule menja brzinu – sanduk ubrzava (kreće se sve brže).', [],
       S('sile', { sile: [{ F: 120, ugao: 0, o: '120 N' }, { F: 80, ugao: 180, o: '80 N', b: 1 }], telo: '📦', rezultanta: 'R = 40 N', kretanje: true }))],
    S('sile', { sile: [{ F: 120, ugao: 0, o: '120 N' }, { F: 80, ugao: 180, o: 'Fₜᵣ = 80 N', b: 1 }], telo: '📦' }));

  proveri(150, 150);
  Z(2, 'Dečak gura ormar silom $150 N$, ali ormar se ne pomera. Kolika je sila trenja koja deluje na ormar?',
    ['$150 N$', '$0 N$', 'Veća od $150 N$', 'Ne može se znati'],
    [K('Ormar miruje, pa je rezultanta nula.'),
     K('Trenje mirovanja „uzvraća“ tačno onoliko koliko guramo: $F_{tr} = 150 N$ (dok ne pređemo njegovu najveću vrednost – tada ormar krene).')],
    S('sile', { sile: [{ F: 150, ugao: 0, o: '150 N' }, { F: 150, ugao: 180, o: 'Fₜᵣ = ?', b: 1 }], e: '🗄️' }));

  proveri(900, 900);
  Z(2, 'Padobranac sa padobranom ima težinu $900 N$. Posle otvaranja padobrana spušta se stalnom brzinom. Kolika je sila otpora vazduha?',
    ['$900 N$', '$0 N$', '$1 800 N$', 'Manja od $900 N$'],
    [K('Stalna brzina – rezultanta je nula.'),
     K('Otpor vazduha (nagore) jednak je težini (nadole): $F_{o} = 900 N$. Na početku je otpor bio manji, ali raste sa brzinom dok ne izjednači težinu.')],
    S('pad', { tip: 'padobran', visina: 60, natpisi: false }));

  proveri(300 / 4, 75);
  Z(3, 'Sanduk mase $30 kg$ vučemo stalnom brzinom po podu. Sila trenja je četiri puta manja od težine sanduka. Kolikom silom vučemo sanduk? ($g = 10 N/kg$)',
    ['$75 N$', '$300 N$', '$7,5 N$', '$120 N$'],
    [K('Težina: $Q = 30 kg · 10 N/kg = 300 N$.'),
     K('Trenje: $F_{tr} = 300 N : 4 = 75 N$.'),
     K('Kretanje je ravnomerno, pa je vučna sila jednaka trenju: $F = 75 N$.')],
    S('sile', { sile: [{ F: 75, ugao: 0, o: 'F = ?' }, { F: 75, ugao: 180, o: 'Fₜᵣ', b: 1 }], telo: '30 kg' }));

  proveri(20 + 5, 25);
  Z(2, 'Biciklista vozi stalnom brzinom. Sila otpora vazduha je $20 N$, a sila trenja (kotrljanja točkova) $5 N$. Kolikom silom pedale guraju bicikl napred?',
    ['$25 N$', '$15 N$', '$20 N$', '$0 N$'],
    [K('Otpor i trenje deluju unazad: $20 N + 5 N = 25 N$.'),
     K('Stalna brzina – sila napred mora biti jednaka: $25 N$.'),
     K('Na većoj brzini otpor vazduha brzo raste – zato biciklisti u trci voze u koloni, jedan iza drugog.')],
    S('sile', { sile: [{ F: 25, ugao: 0, o: 'F = ?' }, { F: 20, ugao: 180, o: '20 N', b: 1 }, { F: 5, ugao: 180, o: '5 N', b: 4 }], e: '🚴' }));

  proveri(60 + 50, 110);
  Z(3, 'Dve osobe guraju ormar u istom smeru silama $60 N$ i $50 N$ i on se kreće stalnom brzinom. Šta će se desiti kad druga osoba prestane da gura?',
    ['Ormar će usporiti i stati jer je trenje $110 N$, a sila samo $60 N$', 'Ormar će se kretati istom brzinom', 'Ormar će ubrzati', 'Ormar će krenuti unazad'],
    [K('Stalna brzina: trenje je jednako zbiru sila, $F_{tr} = 60 N + 50 N = 110 N$.'),
     K('Bez druge osobe: $R = 110 N − 60 N = 50 N$, suprotno kretanju – ormar usporava i staje. Trenje ne može da ga pokrene unazad, samo ga zaustavlja.')],
    S('sile', { sile: [{ F: 60, ugao: 0, o: '60 N' }, { F: 50, ugao: 0, o: '50 N' }, { F: 110, ugao: 180, o: 'Fₜᵣ', b: 1 }], e: '🗄️' }));

  proveri(5 - 1.5, 3.5);
  Z(2, 'Drveni kvadar vučemo dinamometrom stalnom brzinom po tri podloge: po staklu dinamometar pokazuje $1,5 N$, po drvetu $3 N$, a po šmirgl-papiru $5 N$. Za koliko je trenje po šmirgl-papiru veće nego po staklu?',
    ['Za $3,5 N$', 'Za $6,5 N$', 'Za $2 N$', 'Nije veće'],
    [K('Pri ravnomernom vučenju dinamometar pokazuje upravo silu trenja.'),
     K('Razlika: $5 N − 1,5 N = 3,5 N$ – hrapavija podloga daje veće trenje.')],
    S('kretanje', { tela: [{ e: '🧱', v: 0.5, staza: '~staklo', podloga: 'led' }, { e: '🧱', v: 0.5, staza: '~drvo', podloga: 'drvo' }, { e: '🧱', v: 0.5, staza: '~šmirgla', podloga: 'pesak' }], duzina: 4, podeok: 1, natpisi: 99, lenjir: false, sat: false, trajanje: 7 }));

  proveri(2000 - 1500, 500);
  Z(3, 'Automobil vozi autoputem stalnom brzinom. Vučna sila motora je $2 000 N$, a sila otpora vazduha $1 500 N$. Kolika je sila trenja (kotrljanja) na točkovima?',
    ['$500 N$', '$3 500 N$', '$2 000 N$', '$1 500 N$'],
    [K('Stalna brzina: sile unazad (otpor + trenje) jednake su vučnoj sili.'),
     K('$1 500 N + F_{tr} = 2 000 N$, pa je $F_{tr} = 500 N$.'),
     K('Na autoputu najveći deo goriva „troši“ otpor vazduha – zato su automobili aerodinamičnog oblika.')],
    S('sile', { sile: [{ F: 2000, ugao: 0, o: '2 000 N' }, { F: 1500, ugao: 180, o: '1 500 N', b: 4 }, { F: 500, ugao: 180, o: '?', b: 1 }], e: '🚗' }));

  proveri(20 - 20, 0);
  Z(1, 'Kamion vozi stalnom brzinom po ravnom putu. Kolika je rezultanta svih sila koje deluju na njega?',
    ['$0 N$', 'Jednaka vučnoj sili motora', 'Jednaka težini kamiona', 'Jednaka sili trenja'],
    [K('Prema zakonu inercije, telo zadržava brzinu (stalna brzina, pravo) samo ako je rezultanta sila nula.'),
     K('Vučna sila poništava trenje i otpor vazduha, a sila podloge poništava težinu.')],
    S('kretanje', { tela: [{ e: '🚚', v: 20, o: 'v = const' }], duzina: 200, podeok: 20, natpisi: 99, sat: false, vektor: true }));
};
