/* Numerele și listele jocului: măsurile străzii, regulile alergării, culorile, numele străzilor. */
export const JUM = 3.6, PIESA = 12, BENZI = [-2.2, 0, 2.2], BLOC_Z = 16, ETAJ = 2.75, SOCLU = .5;
export const REGULI = { vStart: 11, vMax: 24, accel: .13, gravitatie: 24, saritura: 8.6, sarituraCos: 7.6, alunecare: .78, caderea: -13, iertare: 5, moneda: 10, portalDupa: 430, vant: 1.2, viraj: 12 };
export const STRAZI = ['Str. Zăbrăuți', 'Aleea Livezilor', 'Str. Toporași', 'Str. Iacob Andrei', 'Calea Rahovei', 'Șos. Alexandriei', 'Str. Vadu Moldovei', 'Str. Amurgului', 'Prel. Ferentari', 'Str. Humulești'];
export const MASINI = { logan: 4.29, duster: 4.34, dacia1310: 4.4, golf: 4.25, e36: 4.43, ducato: 5.4 };
export const VOPSELE = ['#b9babb', '#b0b3b7', '#3b3e43', '#17181b', '#1d2f55', '#2b4f8c', '#5c1018', '#8e1d1d', '#6d7a86', '#2f4a3a', '#1f4d36', '#a8762e', '#c08a3e', '#7c1a1a', '#c8c2b4', '#e9e9e6', '#4a6b86'];
export const LUMINI = {
  cartier: { mediu: 1.95, rotit: 3.378, soare: '#fff0da', tarie: 6.6, cer: .35, ceata: '#a7bcd4', deasa: 9e-4, dir: [20.88, 24.52, 23.72], stralucire: .14, prag: .9, umbra: [-34, 34, 70, -28, 170] },
  nibiru: { mediu: .5, fundal: .42, rotit: 2.599, soare: '#ffa07c', luna: '#8196ff', tarie: 3, cer: 1, ceata: '#c99aa0', noapteCeata: '#17132b', deasa: .0017, dir: [-13.43, 6.37, -37.13], expunere: .86, umbra: [-22, 22, 34, -22, 120] },
};
/* Picioarele lui Selly cât stă în cărucior (altfel ies prin el). */
export const IN_COS = { thigh_l: [.44786, .14545, -.01793, .88201], thigh_r: [.45662, -.06443, .00794, .88729], calf_l: [.49038, -.05015, .0457, .86886], calf_r: [.48531, -.02698, .02403, .87359] };
export const intre = (a, b) => a + Math.random() * (b - a), unul = l => l[Math.floor(Math.random() * l.length)], sansa = p => Math.random() < p;
export const strange = (x, a, b) => x < a ? a : x > b ? b : x, lin = (a, b, k) => a + (b - a) * k, neted = (x, a, b) => { const t = strange((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/* Cât din drum se face într-un pas de timp, la fel la orice număr de cadre. */
export const spre = (iute, dt) => 1 - Math.exp(-iute * dt);
