/* Datele jocului: scenele festivalului și cele 5 drumuri dintre ele. Coordonatele sunt în pătrate de 1 × 1, cu zero jos în stânga.
   cine: 0 = astronautul (roz), 1 = festivalierul (turcoaz). Orice lucru cu „canal” e pornit de butoanele și manetele de pe același canal. */
export const ASTRO = 0, OM = 1;
export const SCENE = [
  { nume: 'Poarta', intreg: 'Poarta Festivalului', model: 'scena4' },
  { nume: 'Beach Stage', intreg: 'Beach Stage', model: 'scena1' },
  { nume: 'Berăria', intreg: 'Scena Berăria', model: 'scena4' },
  { nume: 'Arena', intreg: 'Arena Nibiru', model: 'scena3' },
  { nume: 'Roata', intreg: 'Scena de la Roată', model: 'scena1' },
  { nume: 'Main Stage', intreg: 'Main Stage', model: 'scena2' },
];

/* Cum se scriu pe scurt piesele mobile. */
const lift = (din, pana, set = {}) => ({ w: 3, h: .5, din, pana, viteza: 2.6, ...set });
const plimbaret = (din, pana, canal) => lift(din, pana, { canal, singur: true });
const poarta = (canal, x, y, h = 3) => ({ canal, w: .6, h, din: [x, y], pana: [x, y + h], viteza: 4, poarta: true });

/* ziduri: [x, y, lățime, înălțime = 1] · balti: [fel, x, y, lățime]; roz o trece doar astronautul, turcoaz doar festivalierul, noroi nimeni
   tinta: secundele sub care primești steaua de timp */
const DRUMURI = [
  {
    lat: 36, inalt: 18, tinta: 60, ton: 'apus', start: [[2, 1], [4, 1]], usi: [[31, 11], [33.5, 11]],
    sfaturi: ['Bazinul roz sau turcoaz îl trece doar cel cu aceeași culoare. Prin noroiul verde nu merge nimeni.', 'Unul ține butonul, celălalt urcă pe lift.'],
    ziduri: [[0, 0, 36], [25, 1, 11, 2], [33, 3, 3, 2], [12, 6, 19], [12, 10, 24]],
    balti: [['roz', 9, 0, 3], ['turcoaz', 15, 0, 3], ['noroi', 21, 0, 2], ['noroi', 25, 6, 2], ['roz', 18, 10, 2], ['turcoaz', 24, 10, 2]],
    lifturi: [lift([8.5, 6.5], [8.5, 10.5], { canal: 'a' })],
    butoane: [['a', 15, 7], ['a', 14.5, 11]],
    monede: [[ASTRO, 10.5, 2], [OM, 16.5, 2], [ASTRO, 28, 4], [OM, 30, 4], [ASTRO, 20, 8], [OM, 22, 8], [ASTRO, 19, 12.2], [OM, 25, 12.2]],
  },
  {
    lat: 38, inalt: 18, tinta: 80, ton: 'amurg', start: [[2, 1], [4, 1]], usi: [[5.5, 11], [8, 11]],
    sfaturi: ['Vă despărțiți: festivalierul urcă, astronautul rămâne jos.', 'Împingeți cutia la zid ca să urcați.'],
    ziduri: [[0, 0, 38], [6, 1, 2], [9, 3, 11], [33, 1, 5, 3], [25, 5, 6], [4, 10, 17]],
    balti: [['roz', 10, 0, 6], ['turcoaz', 11, 3, 5], ['noroi', 14, 10, 2], ['roz', 9, 10, 2]],
    lifturi: [poarta('a', 18.6, 4), poarta('b', 19.3, 1, 2), plimbaret([21.5, 5.5], [21.5, 10.5], 'c')],
    butoane: [['a', 17.8, 1]], manete: [['b', 23.5, 1], ['c', 28, 6]], cutii: [[28.5, 1]],
    monede: [[ASTRO, 13, 2], [OM, 13.5, 5.8], [ASTRO, 16.4, 2], [OM, 25, 2], [ASTRO, 36, 5], [OM, 35, 5], [OM, 17.5, 12], [ASTRO, 12, 12]],
  },
  {
    lat: 40, inalt: 18, tinta: 90, ton: 'noapte', start: [[2, 1], [3.6, 1]], usi: [[14, 9], [16.5, 9]],
    sfaturi: ['Vă deschideți porțile unul altuia, pe rând.'],
    ziduri: [[0, 0, 40], [5, 1, 2, 2], [8, 4, 24], [12, 8, 21]],
    balti: [['turcoaz', 10, 0, 5], ['roz', 15, 4, 6], ['noroi', 26, 8, 2], ['roz', 20, 8, 3]],
    lifturi: [poarta('b1', 17, 1), poarta('b2', 22.2, 5), poarta('b3', 24.4, 1), poarta('L', 30.6, 5), plimbaret([33.6, .6], [33.6, 8.5], 'd')],
    butoane: [['b1', 13, 5], ['b2', 20, 1], ['b3', 26, 5]], manete: [['L', 28.5, 1], ['d', 38, 1]],
    monede: [[OM, 12.5, 2.2], [ASTRO, 18, 6.2], [OM, 22, 2.2], [ASTRO, 28, 6.4], [OM, 31, 10.5], [ASTRO, 21.5, 10.5], [OM, 24.5, 10.5], [ASTRO, 38.5, 2.5]],
  },
  {
    lat: 40, inalt: 19, tinta: 100, ton: 'noapte2', start: [[2, 1], [4, 1]], usi: [[23, 13], [25.5, 13]],
    sfaturi: ['Platformele se mișcă singure. Sub ele e doar noroi.', 'Unul ține butonul cât trece celălalt.'],
    ziduri: [[0, 0, 40], [17, 1, 2, 2], [28, 1, 3, 3], [22, 8, 9], [6, 8, 9], [7, 12, 20]],
    balti: [['noroi', 8, 0, 22], ['roz', 27, 8, 2], ['turcoaz', 9, 8, 2], ['roz', 13, 12, 2], ['turcoaz', 18, 12, 2]],
    lifturi: [plimbaret([8.5, 1.5], [13.5, 1.5]), plimbaret([19.6, 3], [24.6, 3]), plimbaret([31.6, 3.5], [31.6, 8.5]), plimbaret([15.2, 8.5], [18.8, 8.5], 'e'), plimbaret([2.6, 8.5], [2.6, 12.5])],
    butoane: [['e', 24, 9], ['e', 13.3, 9]],
    monede: [[ASTRO, 12, 4], [OM, 18, 4.5], [ASTRO, 29.5, 5.5], [OM, 24, 6], [ASTRO, 28, 10.4], [OM, 10, 10.4], [ASTRO, 14, 14.4], [OM, 19, 14.4]],
  },
  {
    lat: 42, inalt: 18, tinta: 110, ton: 'finala', start: [[2, 1], [4, 1]], usi: [[37.5, 12], [40, 12]],
    sfaturi: ['De aici se vede Main Stage. Puneți cutia pe buton și plecați amândoi.'],
    ziduri: [[0, 0, 42], [20, 6, 17], [20, 11, 22]],
    balti: [['roz', 7, 0, 4], ['turcoaz', 13, 0, 4], ['roz', 30, 6, 4], ['turcoaz', 24, 6, 4], ['noroi', 25, 11, 2], ['roz', 29, 11, 2], ['turcoaz', 33, 11, 2]],
    lifturi: [poarta('f', 28, 1, 5), plimbaret([38, .6], [38, 6.5], 'h'), lift([16.4, 6.5], [16.4, 11.5], { canal: 'i' })],
    butoane: [['f', 24, 1], ['i', 22, 7], ['i', 22, 12]], manete: [['h', 34, 1]], cutii: [[20, 1]],
    monede: [[ASTRO, 9, 2.4], [OM, 15, 2.4], [ASTRO, 32, 8.4], [OM, 26, 8.4], [OM, 36, 2.4], [ASTRO, 31, 2.4], [ASTRO, 30, 13.4], [OM, 34, 13.4]],
  },
];

const punct = ([canal, x, y]) => ({ canal, x, y });
/* harta[rând][coloană]: '' gol, 'zid' sau felul bălții. */
export const NIVELURI = DRUMURI.map((d, i) => {
  const harta = Array.from({ length: d.inalt }, () => Array(d.lat).fill(''));
  for (const [x, y, w, inalt = 1] of d.ziduri) for (let r = y; r < y + inalt; r++) harta[r].fill('zid', x, x + w);
  for (const [fel, x, y, w] of d.balti) harta[y].fill(fel, x, x + w);
  return { ...d, nr: i + 1, de: i, la: i + 1, harta, butoane: d.butoane.map(punct), manete: (d.manete ?? []).map(punct), cutii: d.cutii ?? [], monede: d.monede.map(([cine, x, y]) => ({ cine, x, y })) };
});

/* Scorul unui drum: scena atinsă, monedele și fiecare secundă sub țintă. Stelele: ajuns, toate monedele, sub țintă. */
export const scorul = (nivel, monede, t) => 500 * nivel.nr + monede * 100 + Math.max(0, Math.round((nivel.tinta - t) * 10));
export const stelele = (nivel, monede, t) => 1 + (monede === nivel.monede.length) + (t <= nivel.tinta);
