/* Toate cifrele și textele jocului: zone, îmbunătățiri, obiecte, lecția de început. Aici se schimbă echilibrul, nu în cod. */

/* O unitate din lume = 10 m pe ecran. Zonele sunt scrise pe o hartă mai mică, mărită de SCARA. */
export const SCARA = 1.6;
export const ZONE = [
  [0, 'NIBIRU', 'Festival City'],
  [50, 'Printre nori', 'Atenție la furtuni'],
  [190, 'Stratosfera', 'Aerul se subțiază'],
  [330, 'Orbita Pământului', 'Se vede România'],
  [520, 'Luna', 'Meteoriții cad mai des'],
  [720, 'Marte', 'Centura de asteroizi'],
  [930, 'Jupiter', 'Gravitația te trage'],
  [1150, 'Saturn', 'Puțini ajung aici'],
  [1430, 'Calea Lactee', 'Dincolo de planete'],
  [1720, 'Planeta NIBIRU', 'Ai ajuns acasă. Mai sus?'],
  [2300, 'Dincolo de NIBIRU', 'Nimeni nu știe ce urmează'],
].map(([de, nume, text]) => ({ de: de * SCARA, nume, text }));
export const ACASA = 9;
export const zonaLa = y => ZONE.findLastIndex(z => y >= z.de);

export const IMBUNATATIRI = [
  { id: 'lansare', nume: 'Lansare', text: 'Pleci mai sus de pe poartă', semn: '🚀' },
  { id: 'rezervor', nume: 'Rezervor', text: 'Mai multe boosturi la start', semn: '🔋' },
  { id: 'magnet', nume: 'Magnet', text: 'Tragi stelele și mingile spre tine', semn: '🧲' },
  { id: 'arcuri', nume: 'Arcuri', text: 'Sari mai sus din obiecte', semn: '👟' },
];
export const PRETURI = [60, 160, 380, 800, 1600];

/* Cât de mare e fiecare obiect (latura cea mai lungă) și ce plutește până la fiecare înălțime. */
export const OBIECTE = { duck: 1.55, buoy: 1.75, mega: 1.75, chair: 1.85, croissant: 1.8, cake: 1.75, uke: 2.1, tv: 1.5, gnome: 1.95, boombox: 1.95, hubble: 2.7, lunar: 2.1, gemini: 2, cassini: 2.6 };
export const ROCI = ['rock1', 'rock3', 'rock5'];
export const PLUTESC = [
  [60, ['duck', 'buoy', 'chair', 'boombox', 'mega', 'cake', 'uke']],
  [330, ['duck', 'chair', 'tv', 'gnome', 'croissant', 'boombox', 'buoy', 'mega', 'uke']],
  [720, ['hubble', 'gemini', 'lunar', 'duck', 'chair', 'tv', 'cassini']],
  [Infinity, ['hubble', 'cassini', 'lunar', 'gemini', 'chair', 'gnome', 'boombox', 'duck']],
];

/* Greutatea crește de la 0 spre 1 cu înălțimea. */
export const greutate = y => 1 - Math.exp(-Math.max(0, y / SCARA - 20) / 430);
export const RAND = { aproape: 2.3, departe: 5.3, lat: 1.2, inalt: 1.14 };

export const NUME_ETICHETE = { storm: 'NOR DE FURTUNĂ', hawk: 'DRONĂ', rock: 'METEORIT', jet: 'AVIONUL LUI SELLY' };
export const FINALURI = ['Ai căzut', 'Gravitația a câștigat', 'Mai încearcă'];
export const NOVA = { sarituri: 20, secunde: 3.4 };

export const INCURCA = [['h_storm', 'Nor de furtună', 'negru, cu fulger'], ['h_hawk', 'Dronă', 'zboară stânga–dreapta'], ['h_rock', 'Meteorit', 'cade de sus']];
export const AJUTA = [['h_obj', 'Obiecte', 'sari din ele'], ['h_ball', 'Minge roz', '+1 BOOST'], ['h_ring', 'Inel', 'te aruncă sus'], ['h_jet', 'Avionul lui Selly', '+25 ★']];

/* Pașii lecției. Pasul 'pericole' oprește jocul și arată cartonașul cu ce te încurcă și ce te ajută. */
export const PASI = telefon => [
  { id: 'misca', titlu: telefon ? 'Trage cu degetul' : 'Mișcă mouse-ul', text: 'Stânga și dreapta. Astronautul te urmează.' },
  { id: 'sari', titlu: 'Sari din obiecte', text: 'Atinge-le ca să sari și mai sus.' },
  { id: 'minge', titlu: 'Prinde mingea roz', text: 'Fiecare minge îți dă un BOOST.' },
  { id: 'boost', titlu: 'Apasă BOOST', text: telefon ? 'Pe butonul roz sau scurt pe ecran.' : 'Click sau tasta Space.', boost: 1 },
  { id: 'pericole' },
  { id: 'ocoleste', titlu: 'Ocolește cercurile roșii', text: 'Dacă le lovești, pierzi înălțime.' },
  { id: 'sparge', titlu: 'În BOOST spargi tot', text: 'Apasă BOOST și intră drept în ele.', boost: 2 },
];
