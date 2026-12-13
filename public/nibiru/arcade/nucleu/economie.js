/* Stardust: puncte virtuale. Nu se cumpără și nu se schimbă în bani. */
import { limita } from './dom.js';
import { stare, salveaza, azi } from './stare.js';
import { asculta, anunta } from './evenimente.js';
import { RANGURI, ZILNICE } from './date-economie.js';
import { CAMPANII } from './date-campanii.js';
import { joc, rasplata, steleLa } from '../jocuri/catalog.js';

export function adauga(n) { n = Math.floor(n); if (!(n > 0)) return 0; stare.stardust += n; stare.castigat += n; salveaza(); return n; }
export function ia(n) { n = Math.floor(n); if (!(n > 0) || n > stare.stardust) return false; stare.stardust -= n; salveaza(); return true; }
/* Banii întorși dintr-un joc de noroc intră în sold, dar nu cresc rangul: rangul vine din joc, nu din noroc. */
export function intoarce(n) { n = Math.floor(n); if (n > 0) { stare.stardust += n; salveaza(); } }

export function rang(total = stare.castigat) {
  const i = RANGURI.findLastIndex(r => total >= r.de), urm = RANGURI[i + 1];
  return { nr: i + 1, nume: RANGURI[i].nume, culoare: RANGURI[i].culoare, urmator: urm, progres: urm ? (total - RANGURI[i].de) / (urm.de - RANGURI[i].de) : 1 };
}
/* Nivelul din antet: crește cu rădăcina Stardust-ului câștigat. */
export function nivel(xp = stare.castigat) { const nr = 1 + Math.floor(Math.sqrt(xp / 150)), de = 150 * (nr - 1) ** 2, pana = 150 * nr ** 2; return { nr, xp, pana, progres: (xp - de) / (pana - de) }; }
export function ziua() { if (stare.zi.data !== azi()) stare.zi = { data: azi(), progres: {}, luate: {}, roata: 0 }; return stare.zi; }

function inainteaza(m, date, acum) {
  if (m.mod === 'max') return Math.max(acum, date[m.camp] | 0);
  if (m.min != null) return acum + ((date[m.camp] | 0) >= m.min ? 1 : 0);
  return acum + (m.camp ? date[m.camp] | 0 : 1);
}
asculta('*', (date, nume) => {
  const [tip, id] = nume.split(':'), potrivit = m => (tip === 'joc' ? m.joc === '*' || m.joc === id : m.joc === tip) && (!m.piata || m.piata.some(p => String(date.piata).startsWith(p)));
  const zi = ziua();
  for (const m of ZILNICE) if (potrivit(m)) zi.progres[m.id] = Math.min(m.tinta, inainteaza(m, date, zi.progres[m.id] | 0));
  for (const c of CAMPANII) for (const m of c.misiuni) if (potrivit(m) && (m.joc !== 'loc' || m.punct === id)) { const k = c.id + ':' + m.id; stare.misiuni[k] = Math.min(m.tinta, inainteaza(m, date, stare.misiuni[k] | 0)); }
  salveaza();
});
export const progres = (c, m) => stare.misiuni[c.id + ':' + m.id] | 0;
export const gataM = c => c.misiuni.filter(m => progres(c, m) >= m.tinta).length;
export const luataM = (c, m) => !!stare.luate[c.id + ':' + m.id];
export const deRevendicat = () => CAMPANII.reduce((n, c) => n + c.misiuni.filter(m => progres(c, m) >= m.tinta && !luataM(c, m)).length + (terminata(c) && !stare.luate[c.id] ? 1 : 0), 0);
export const terminata = c => c.misiuni.every(m => progres(c, m) >= m.tinta);
export function iaMisiune(c, m) { const k = c.id + ':' + m.id; if (stare.luate[k] || progres(c, m) < m.tinta) return 0; stare.luate[k] = true; return adauga(m.premiu); }
export function iaZilnica(m) { const zi = ziua(); if (zi.luate[m.id] || (zi.progres[m.id] | 0) < m.tinta) return 0; zi.luate[m.id] = true; const n = adauga(m.premiu); anunta('zilnica'); return n; }

export function insigna(nume) { if (stare.insigne.includes(nume)) return; stare.insigne.push(nume); salveaza(); anunta('insigna', { nume }); }

/* Închide o rundă: record, stele, Stardust, misiuni. Jocurile cu nivele își dau singure stelele și premiul (în limita din catalog). */
export function incheieRunda(id, scor, date = {}, regula = {}) {
  const j = joc(id); scor = Math.max(0, Math.floor(scor) || 0);
  const vechi = stare.recorduri[id] | 0, stele = regula.stele === undefined ? steleLa(j, scor) : limita(regula.stele | 0, 0, 3), premiu = adauga(regula.premiu === undefined ? rasplata(j, scor) : limita(Math.round(regula.premiu) || 0, 0, j.max));
  stare.recorduri[id] = Math.max(vechi, scor); stare.runde++; if (stare.runde === 1) insigna('Primul joc'); salveaza();
  anunta('joc:' + id, { ...date, scor, stele });
  return { scor, stele, premiu, record: scor > vechi, vechi };
}
/* Jocurile cu regulile lor de plată (nivele, păcănele, rachetă) își dau singure Stardust-ul; aici doar recordul, misiunile și insigna. */
export function incheieNivel(id, record, date = {}) { stare.recorduri[id] = Math.max(stare.recorduri[id] | 0, Math.floor(record) || 0); stare.runde++; if (stare.runde === 1) insigna('Primul joc'); salveaza(); anunta('joc:' + id, date); }
/* Alege dintr-o listă cu greutăți, cu numere aleatoare sigure. */
export function trage(lista) {
  const tot = lista.reduce((s, x) => s + x.sansa, 0); let r = crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32 * tot;
  return Math.max(0, lista.findIndex(x => (r -= x.sansa) < 0));
}
