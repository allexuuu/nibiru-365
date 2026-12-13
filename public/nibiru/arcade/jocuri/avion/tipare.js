/* Formațiile care apar pe drum. Fiecare primește pune(fel, unde, x, y, altele), distanța la care începe și greutatea (0…1), și întoarce cât drum ocupă. */
import { sansa, tine, TURA } from './nuante.js';

export const LAT = 8.4, JOS = .25, SUS = 8.2;
const { sin, cos, abs, floor, random, PI } = Math;

/* n bancnote pe o linie; x și y sunt funcții de numărul bancnotei. */
const sir = (pune, de, n, x, y, pas = 3.2) => { for (let i = 0; i < n; i++) pune('ban', de + i * pas, x(i), tine(y(i) + 1.1, JOS + 1, SUS + 1)); };

const FORMATII = {
  singur(pune, d, g) {
    const x = sansa(-5, 5), p = x > 0 ? -1 : 1; pune('piedica', d, x, sansa(3, 6), { r: sansa(1.5, 2), rosu: random() < .4, leagan: sansa(1, 2 + g * 3), iute: sansa(1.2, 2) });
    if (random() < .6) pune('piedica', d + 18, -x, sansa(2, 7), { r: 1.5, leagan: 1.5, iute: 1.6 }); sir(pune, d - 18, 9, i => p * (2 + sin(i * .5) * 3), i => 2.5 + sin(i * .4) * 2); pune('doza', d + 14, p * sansa(3, 6), sansa(2, 6)); return 34;
  },
  slalom(pune, d, g) {
    const n = 4 + floor(g * 3); for (let i = 0; i < n; i++) { const p = i % 2 ? 1 : -1, z = d + i * 24; pune('piedica', z, p * 3.6, 3.6, { r: 2, rosu: i % 3 === 2, leagan: .8, iute: 1.5 }); pune('piedica', z, p * 7.2, 5.6, { r: 1.6 }); pune('doza', z, -p * 4.6, 3.6); }
    sir(pune, d, n * 5 - 4, i => cos(i / 5 * PI) * 4.4, () => 2.5, 4.8); return n * 24;
  },
  zid(pune, d, g) {
    const cs = floor(random() * 5) - 2, rs = floor(random() * 3), langa = cs > 0 ? cs - 1 : cs + 1, liber = (c, r) => (c === cs || c === langa) && (r === rs || g < .6 && abs(r - rs) === 1);
    for (let c = -2; c <= 2; c++) for (let r = 0; r < 3; r++) if (!liber(c, r)) pune('piedica', d, c * 3.9, 1.7 + r * 3.4, { r: 1.35, ce: 'retro', fix: true }); pune('doza', d, (cs + langa) * 1.95, 1.7 + rs * 3.4); sir(pune, d - 22, 7, () => (cs + langa) * 1.95, () => .6 + rs * 3.4, 3); return 30;
  },
  inel(pune, d, g) { const n = 6 + floor(g * 2), iute = (random() < .5 ? 1 : -1) * (.8 + g); for (let i = 0; i < n; i++) pune('piedica', d, 0, 4.8, { r: 1.25, ce: 'retro', orbita: i / n * TURA, iute }); for (const z of [-6, 0, 6]) pune('doza', d + z, 0, 4.8); return 26; },
  cade(pune, d, g, jx) { const n = 3 + floor(g * 3); for (let i = 0; i < n; i++) pune('piedica', d + i * 14, tine(i ? sansa(-7, 7) : jx, -7, 7), 30, { r: sansa(1.6, 2.2), cade: sansa(1.2, 3), rosu: true }); sir(pune, d, 8, i => sin(i) * 6, () => 5.5, 5); pune('doza', d + n * 7, sansa(-6, 6), 6.5); return n * 14 + 10; },
  pendul(pune, d, g) { for (let i = 0; i < 3; i++) pune('piedica', d + i * 22, 0, 3 + i, { r: 2, leagan: 6.5, iute: 1.6 + g * .8, faza: i * 1.6, rosu: i === 1 }); sir(pune, d - 10, 10, i => i % 2 ? 3 : -3, () => 3, 6); pune('doza', d + 11, sansa(-5, 5), 6.5); pune('doza', d + 33, sansa(-5, 5), 2); return 66; },
  spirala(pune, d) { for (let i = 0; i < 14; i++) pune('piedica', d + i * 6, cos(i * .62) * 5.6, 4.8 + sin(i * .62) * 3.8, { r: 1.05, rosu: i % 4 === 0 }); sir(pune, d - 4, 18, i => cos(i * .52 + PI) * 2.6, i => 3.6 + sin(i * .52 + PI) * 1.8, 5); pune('doza', d + 84, 0, 4.8); return 92; },
  urias(pune, d, g) { pune('piedica', d, 0, 6.5, { r: 4.4, leagan: 4.2, iute: .9 + g * .4, rosu: true, mare: true, fix: true }); for (const p of [-1, 1]) { sir(pune, d - 14, 5, () => p * 7, () => 1.2); pune('doza', d + 3, p * 7.4, 2); } return 42; },
  ploaieDeBani(pune, d) { for (let k = 0; k < 4; k++) { sir(pune, d, 14, i => sin(i * .35 + k * 1.6) * 7, i => 3.6 + cos(i * .3 + k * 1.6) * 3, 4); pune('doza', d + k * 14, sansa(-6, 6), sansa(2, 7)); } return 64; },
  pastile(pune, d) { pune('red', d, -4.2, 3.4); pune('blue', d, 4.2, 3.4); return 30; },
};
/* De la ce distanță intră fiecare formație în joc. */
const DE_LA = [[0, ['singur', 'singur']], [320, ['slalom', 'inel']], [500, ['pendul', 'cade']], [900, ['zid', 'spirala']], [1500, ['urias', 'zid']], [3000, ['zid', 'cade', 'pendul']]];

/* cadru.kx strânge drumul pe ecranele înguste, cadru.kr mărește piedicile, ca pe telefon să umple ecranul. */
export function facDrum(puneIn, cadru) {
  const pune = (fel, unde, x, y, o) => puneIn(fel, unde, x * cadru.kx, y, o && { ...o, r: o.r * (o.fix ? 1 : cadru.kr), leagan: o.leagan && o.leagan * cadru.kx });
  let urm = 120, faraPastile = 3, faraPloaie = 0, ultima = '';
  function alege() {
    if (++faraPastile > 9 && random() < .35) { faraPastile = 0; faraPloaie++; return 'pastile'; } if (++faraPloaie > 11 && random() < .4) { faraPloaie = 0; return 'ploaieDeBani'; }
    let n = 0; for (const [d, l] of DE_LA) if (urm > d) n += l.length; for (;;) { let k = floor(random() * n), f; for (const [, l] of DE_LA) { if (k < l.length) { f = l[k]; break; } k -= l.length; } if (f !== ultima || random() < .2) return f; }
  }
  return {
    dinNou() { urm = 120; faraPastile = 3; faraPloaie = 0; ultima = ''; }, vineploaia() { faraPloaie = 20; },
    umple(drum, viteza, x) { const g = tine(drum / 6500); while (urm < drum + 300) { ultima = alege(); urm += FORMATII[ultima](pune, urm, g, x / cadru.kx) + Math.max(26, viteza * (.95 - .4 * g)); } }, FORMATII,
  };
}
