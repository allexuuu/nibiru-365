/* Regulile păcănelelor NIBIRU Galaxy, fără desen, ca să poată fi verificate (teste/sanse.test.mjs rulează milioane de rotiri).
   5 role × 4 rânduri, 14 linii. Locul unei celule = rola * 4 + rândul. */
import { norocos } from '../racheta/sansa.js';
export const ROLE = 5, RANDURI = 4, WILD = 9, BONUS = 10, MAXIM = 5000;
/* plata = pentru 3, 4, 5 la rând, în pariuri pe linie (pariul / 14); cate = de câte ori apare pe fiecare rolă */
export const SIMBOLURI = [
  { cod: 'luna', nume: 'Luna', plata: [10, 27, 81], cate: 21 }, { cod: 'asteroid', nume: 'Asteroid', plata: [10, 27, 81], cate: 21 }, { cod: 'hubble', nume: 'Hubble', plata: [14, 36, 110], cate: 18 }, { cod: 'gemini', nume: 'Capsula', plata: [14, 44, 135], cate: 18 },
  { cod: 'modul', nume: 'Modulul lunar', plata: [16, 54, 178], cate: 15 }, { cod: 'marte', nume: 'Marte', plata: [27, 88, 270], cate: 12 }, { cod: 'jupiter', nume: 'Jupiter', plata: [36, 110, 401], cate: 12 }, { cod: 'pamant', nume: 'Pământ', plata: [44, 178, 675], cate: 9 }, { cod: 'saturn', nume: 'Saturn', plata: [68, 270, 1350], cate: 9 },
  { cod: 'wild', nume: 'Astronautul JOKER', plata: [110, 540, 2700], cate: [0, 1, 1, 1, 1] }, { cod: 'nibiru', nume: 'NIBIRU BONUS', cate: [3, 3, 3, 2, 2] },
];
export const LINII = ['11111', '22222', '00000', '33333', '01210', '32123', '12321', '21012', '00100', '33233', '10001', '23332', '11011', '22322'].map(l => [...l].map(Number));
export const IMPRASTIAT = { 3: { ori: 2, gratis: 8 }, 4: { ori: 10, gratis: 10 }, 5: { ori: 50, gratis: 12 } };
export const ROATA = [{ x: 2, p: 30 }, { x: 3, p: 24 }, { x: 2, plus: 3, p: 15 }, { x: 5, p: 12 }, { x: 3, plus: 3, p: 9 }, { x: 8, p: 5 }, { x: 2, plus: 5, p: 4 }, { x: 15, p: 1 }];
export const POTURI = [{ nume: 'MINI', ori: 20, p: 62 }, { nume: 'MIC', ori: 50, p: 28 }, { nume: 'MARE', ori: 200, p: 9 }, { nume: 'URIAȘ', ori: 2000, p: 1 }], SANSA_POT = 1 / 660;
const alege = (lista, z) => { let x = z() * 100; const i = lista.findIndex(o => (x -= o.p) < 0); return Math.max(0, i); };
export const trageRoata = (z = norocos) => alege(ROATA, z), tragePot = (z = norocos) => z() < SANSA_POT ? alege(POTURI, z) : -1;

/* Benzile rolelor sunt fixe: amestecate o dată dintr-o sămânță, deci același aparat la toată lumea. Două piese speciale nu stau lipite. */
const SAMANTA = 31;
export function banda(r, samanta = SAMANTA) {
  let s = samanta + r * 7919; const z = n => { s = Math.imul(s ^ s >>> 15, 2246822519) + 3266489917 >>> 0; return s % n; }, l = SIMBOLURI.flatMap((x, k) => Array(Array.isArray(x.cate) ? x.cate[r] : x.cate).fill(k));
  for (let i = l.length; i-- > 1;) { const j = z(i + 1); [l[i], l[j]] = [l[j], l[i]]; } const n = l.length;
  for (let t = 0; t < 3; t++) for (let i = 0; i < n; i++) if (l[i] >= WILD && l[(i + 1) % n] >= WILD) { const j = (i + 9 + z(40)) % n; if (l[j] < WILD) [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}
export const BENZI = Array.from({ length: ROLE }, (_, r) => banda(r));
export const oricare = (r, z = norocos) => BENZI[r][Math.floor(z() * BENZI[r].length)];
export const roteste = (z = norocos) => BENZI.map(b => { const o = Math.floor(z() * b.length); return Array.from({ length: RANDURI }, (_, k) => b[(o + k) % b.length]); });
/* Astronautul WILD umple toată rola; planeta BONUS rămâne pe loc, afară de rolele deja lipite în rotirile gratuite. */
export function intinde(grila, lipite = []) {
  const role = []; const g = grila.map((col, r) => { const veche = lipite.includes(r); if (!veche && !col.includes(WILD)) return col; role.push(r); return col.map(s => s === BONUS && !veche ? s : WILD); }); return { grila: g, role, noi: role.filter(r => !lipite.includes(r)) };
}
export function socoteste(g, pariu, ori = 1) {
  const castiguri = [], bonus = []; g.forEach((c, r) => c.forEach((s, k) => s === BONUS && bonus.push(r * RANDURI + k)));
  LINII.forEach((linie, nr) => {
    const s = linie.map((k, r) => g[r][k]); let w = 0; while (s[w] === WILD) w++; let bun = w >= 3 ? { s: WILD, n: w } : null; const prim = s[w];
    if (w < ROLE && prim !== BONUS) { let n = w; while (n < ROLE && (s[n] === prim || s[n] === WILD)) n++; if (n >= 3 && (!bun || SIMBOLURI[prim].plata[n - 3] > SIMBOLURI[WILD].plata[w - 3])) bun = { s: prim, n }; }
    if (bun) castiguri.push({ nr, ...bun, bani: SIMBOLURI[bun.s].plata[bun.n - 3] * pariu / LINII.length * ori, celule: linie.slice(0, bun.n).map((k, r) => r * RANDURI + k) });
  });
  const i = IMPRASTIAT[Math.min(5, bonus.length)], imprastiat = i ? { n: Math.min(5, bonus.length), bani: i.ori * pariu * ori, gratis: i.gratis, celule: bonus } : null;
  return { castiguri, imprastiat, total: castiguri.reduce((t, c) => t + c.bani, 0) + (imprastiat?.bani ?? 0) };
}
/* O rundă întreagă, fără desen: pentru verificarea șanselor. Întoarce câștigul în pariuri. */
export function runda(z = norocos) {
  const e = socoteste(intinde(roteste(z)).grila, 1); let t = e.total;
  if (e.imprastiat) { const w = ROATA[trageRoata(z)]; let n = e.imprastiat.gratis + (w.plus | 0), lipite = []; while (n-- > 0) { const x = intinde(roteste(z), lipite), q = socoteste(x.grila, 1, w.x); lipite = x.role; t += q.total; if (q.imprastiat) n += 5; } }
  const j = tragePot(z); if (j >= 0) t += POTURI[j].ori; return Math.min(MAXIM, t);
}
