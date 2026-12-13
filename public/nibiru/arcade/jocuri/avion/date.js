/* Textele și cifrele jocului: ceruri, strigăte de combo, hangar, culorile avionului, misiuni. */
const ro = new Intl.NumberFormat('ro-RO');
export const cifra = n => ro.format(Math.round(n));
export const lei = n => cifra(n) + ' lei';

export const NUME = 'MOD AVION', SCARA = 1, BANCNOTA = 100;
export const VERS = 'Zbori deasupra norilor și ocolești telefoanele uriașe din care ies bancnote de 100 de lei.';

/* Fiecare etapă are alt cer. cer = poza din m/, restul = culorile norilor și ale luminii, luate din poză. */
export const PAS_SECTOR = 1400;
export const SECTOARE = [
  { nume: 'Deasupra norilor', text: 'Cer senin, vânt din spate.', cer: 0, luminat: '#fff8ee', umbrit: '#8fb0cc', zare: '#dcebf2', soare: '#fff1dc', tarie: 2.5, mediu: 1, nivel: 1 },
  { nume: 'Ora de aur', text: 'Telefoanele cad din cer mai des.', cer: 1, luminat: '#ffdca6', umbrit: '#a8809a', zare: '#ffcf9a', soare: '#ffbd73', tarie: 2.7, mediu: .95, nivel: 1 },
  { nume: 'Apus roz', text: 'Se strică vremea.', cer: 2, luminat: '#ffc3da', umbrit: '#6f5c9e', zare: '#f3a3c4', soare: '#ff9cc0', tarie: 2, mediu: .95, nivel: 1 },
  { nume: 'Zbor de noapte', text: 'Ai grijă la furtuni.', cer: 3, luminat: '#a9c6e6', umbrit: '#1c3157', zare: '#4a7593', soare: '#c5dcff', tarie: 1.5, mediu: 1.15, nivel: 1 },
  { nume: 'Clasa întâi', text: 'Aici fiecare bancnotă valorează dublu.', cer: 1, luminat: '#ffe6bd', umbrit: '#b58a93', zare: '#ffd9a8', soare: '#ffcb85', tarie: 2.8, mediu: 1, nivel: 1 },
];
export const STRIGATE = [[5, 'Decolare'], [10, 'Altitudine'], [16, 'Fără semnal'], [24, 'Clasa întâi'], [34, 'Plouă cu lei'], [48, 'Pilot automat'], [65, 'Mod avion']];

export const GARAJ = [
  { id: 'blindaj', nume: 'Fuselaj întărit', text: 'O lovitură strică mai puțin avionul.', pret: [6000, 16000, 36000, 80000, 180000] }, { id: 'energie', nume: 'Baterie mare', text: 'Modul avion ține mai mult.', pret: [5000, 14000, 32000, 70000, 160000] },
  { id: 'magnet', nume: 'Aspirator', text: 'Tragi bancnotele și butoanele de mai departe.', pret: [4000, 12000, 28000, 64000, 150000] }, { id: 'portbagaj', nume: 'Cală mare', text: 'Fiecare bancnotă valorează mai mult.', pret: [8000, 20000, 44000, 100000, 220000] },
];
/* corp = vopseaua, dunga = ce era turcoaz pe avion */
export const VOPSELE = [
  { nume: 'Alb și turcoaz', corp: '#ffffff', dunga: null, coada: '#0a8f87', pret: 0 }, { nume: 'Alb și roșu', corp: '#ffffff', dunga: '#c8102e', coada: '#c8102e', pret: 30000 }, { nume: 'Bleumarin', corp: '#1d3a6b', dunga: '#f2b134', coada: '#f2b134', pret: 60000 },
  { nume: 'Roz', corp: '#ff9fc4', dunga: '#ffffff', coada: '#e0357d', pret: 100000 }, { nume: 'Negru mat', corp: '#24272c', dunga: '#e8e8e8', coada: '#ff9a2e', pret: 160000 }, { nume: 'Auriu', corp: '#e0a83c', dunga: '#4a2a08', coada: '#4a2a08', pret: 400000 },
];
/* Misiunile: tinta(n) crește cu nivelul; tura = se numără doar în aceeași tură. */
export const MISIUNI = {
  doze: { tinta: n => 6 + n * 6, text: x => `Adună ${x} butoane portocalii` }, drum: { tinta: n => 800 + n * 700, text: x => `Zboară ${cifra(x)} m într-o tură`, tura: true }, razant: { tinta: n => 3 + n * 3, text: x => `Treci razant pe lângă ${x} telefoane` }, bani: { tinta: n => 6000 + n * 10000, text: x => `Strânge ${lei(x)}` },
  energie: { tinta: n => 1 + n, text: x => x > 1 ? `Pornește modul avion de ${x} ori` : 'Pornește o dată modul avion' }, fum: { tinta: n => 2 + n * 2, text: x => `Ocolește ${x} furtuni` }, spart: { tinta: n => 2 + n * 3, text: x => `Dă la o parte ${x} telefoane cu căștile aurii` }, combo: { tinta: n => 8 + n * 5, text: x => `Fă un combo de ${x}`, tura: true },
};
