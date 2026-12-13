/* Textele și cifrele jocului: sectoare, cuvinte de combo, garaj, vopsele, misiuni, mașina. */
const ro = new Intl.NumberFormat('ro-RO');
export const cifra = n => ro.format(Math.round(n));

export const NUME = 'YËAT 2093', VERDE = '#18ff6a';
export const MASINA = { nume: 'MAYBACH GLS 600', numar: NUME, scara: 1.22, maiMare: 1.15 };
export const VERS = 'Trezește-te, twizzy. Orașul e făcut din cod, iar el se uită la tine.';
export const SEMNE = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789ËŸÆ$:.=*+-<>|2093';
export const RECLAME = ['2093', 'YËAT', 'TWIZZY', 'LYFË', 'Ÿ', 'LUH GËËKY', 'TONKA', 'UP 2 MË'];

export const PAS_SECTOR = 1400;
export const SECTOARE = [
  { nume: '2093', text: 'Sectorul 1. Intri în oraș.', culoare: VERDE }, { nume: 'UP 2 MË', text: 'Clopotele cad mai des.', culoare: '#9dff1f' }, { nume: 'AFTËRLYFE', text: 'Fumul e mai gros.', culoare: '#ff2f2a' },
  { nume: '2 ALIVË', text: 'Orașul îngheață.', culoare: '#2fd8ff' }, { nume: 'LYFESTYLË', text: 'Aici banii valorează dublu.', culoare: '#ffc23a' },
];
export const STRIGATE = [[5, 'Twizzy'], [10, 'Luh gëëky'], [16, 'Gët busy'], [24, 'Tonka'], [34, 'Monëy so big'], [48, 'Turban'], [65, '2093']];

export const GARAJ = [
  { id: 'blindaj', nume: 'Blindaj anti-cod', text: 'Mașina se infectează mai greu.', pret: [300, 800, 1800, 4000, 9000] }, { id: 'energie', nume: 'Doză dublă', text: 'Energizantul ține mai mult.', pret: [250, 700, 1600, 3500, 8000] },
  { id: 'magnet', nume: 'Magnet', text: 'Atragi banii și dozele de mai departe.', pret: [200, 600, 1400, 3200, 7500] }, { id: 'portbagaj', nume: 'Portbagaj mare', text: 'Fiecare teanc valorează mai mult.', pret: [400, 1000, 2200, 5000, 11000] },
];
export const VOPSELE = [
  { nume: 'Șampanie / negru', sus: '#c9a877', jos: '#050507', pret: 0 }, { nume: 'Obsidian', sus: '#0a0b0d', jos: '#030304', pret: 1500 }, { nume: 'Argint / alb', sus: '#e9edf0', jos: '#59616a', pret: 3000 },
  { nume: 'Violet', sus: '#6d1fd0', jos: '#12041f', pret: 5000 }, { nume: 'Roșu / negru', sus: '#a3070f', jos: '#060304', pret: 8000 }, { nume: 'Aur', sus: '#ffb52e', jos: '#3a2000', pret: 20000 },
];
/* Misiunile: tinta(n) crește cu nivelul; tura = se numără doar în aceeași tură. */
export const MISIUNI = {
  doze: { tinta: n => 6 + n * 6, text: x => `Adună ${x} doze de energizant` }, drum: { tinta: n => 800 + n * 700, text: x => `Zboară ${cifra(x)} m într-o tură`, tura: true }, razant: { tinta: n => 3 + n * 3, text: x => `Treci razant pe lângă ${x} clopote` }, bani: { tinta: n => 300 + n * 500, text: x => `Strânge $${cifra(x)}` },
  energie: { tinta: n => 1 + n, text: x => x > 1 ? `Bea energizantul de ${x} ori` : 'Bea o dată energizantul' }, fum: { tinta: n => 2 + n * 2, text: x => `Scapă de fum de ${x} ori` }, spart: { tinta: n => 2 + n * 3, text: x => `Sparge ${x} clopote cu pastila roșie` }, combo: { tinta: n => 8 + n * 5, text: x => `Fă un combo de ${x}`, tura: true },
};
