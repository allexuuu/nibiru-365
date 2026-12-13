/* Listele jocului (ținute, efecte, provocări, moduri) și progresul salvat al jucătorului. */
import { LOCURI } from './epava.js';
export const RARITATI = { comun: ['Comun', '#cfd6e6'], rar: ['Rar', '#4db8ff'], epic: ['Epic', '#b46bff'], legendar: ['Legendar', '#ffc53d'], mitic: ['Mitic', '#ff4fa3'] };
/* id, nume, raritate, preț, cele două culori din buton, nivelul de la care se poate lua */
export const TINUTE = [['nibiru', 'Astronaut NIBIRU', 'comun', 0, '#fff', '#f00060'], ['salvamar', 'Salvamar', 'comun', 400, '#e3161e', '#ffd21f'], ['baie', 'Costum de baie', 'rar', 900, '#e8b49a', '#f00060'], ['festival', 'Festival', 'rar', 1200, '#2a1466', '#22e6ff'], ['ceo', 'CEO', 'epic', 2500, '#171b2e', '#c9a24a', 4], ['pirat', 'Pirat', 'epic', 3000, '#6e1420', '#d7a52a', 5], ['alien', 'Extraterestru', 'legendar', 5000, '#3fcf5f', '#c6ff3a', 7], ['auriu', 'Astronaut auriu', 'legendar', 8000, '#ffbf3f', '#fff3d0', 9]].map(([id, nume, rar, pret, a, b, nivel = 1]) => ({ id, nume, rar, pret, a, b, nivel }));
export const EFECTE = [
  { id: 'alb', nume: 'Stropi de mare', rar: 'comun', pret: 0, ton: '#ffffff' }, { id: 'roz', nume: 'Stropi roz', rar: 'comun', pret: 300, ton: '#ff4fa3' },
  { id: 'neon', nume: 'Urmă neon', rar: 'rar', pret: 800, ton: '#35d6ff', urma: ['#35d6ff', '#ff2f95'] }, { id: 'foc', nume: 'Urmă de foc', rar: 'epic', pret: 1800, ton: '#ffb21a', urma: ['#ff7a1a', '#ffd23a'] },
  { id: 'art', nume: 'Artificii la CA SELLY', rar: 'legendar', pret: 4000, ton: '#ffd0ec', urma: ['#ffffff', '#ff7ac0'], artificii: true }, { id: 'planeta', nume: 'Praf de planetă', rar: 'mitic', pret: 9000, ton: '#ff2f95', urma: ['#ff2f95', '#b04cff', '#ffffff'], artificii: true, nivel: 8 }];
export const CERE = ['zi', 'apus', 'noapte'];
/* s = săritura: selly cât a semănat cu el (0–100), ver 0–3 intrarea, figuri pozițiile arătate, sal salturi, sur șuruburi */
const figuri = s => new Set(s.figuri).size;
export const PROVOCARI = [[5, 80, 'Cazi pe burtă, 60% ca Selly', s => s.selly >= 60], [5, 120, 'Două figuri, apoi pe burtă', s => figuri(s) >= 3 && s.ver >= 2], [5, 100, 'Bombă de pe ruptură', s => s.bomba], [5, 140, 'Fii 85% Selly', s => s.ver === 3],
  [5, 160, 'Strânge 4 monede dintr-o săritură', s => s.monede >= 4], [5, 180, 'Un salt, apoi pe burtă', s => s.sal >= 1 && s.ver >= 2], [7, 200, 'Un șurub întreg, apoi pe burtă', s => s.sur >= 1 && s.ver >= 2], [7, 220, 'Salt înapoi, apoi pe burtă', s => s.inapoi && s.sal >= 1 && s.ver >= 2],
  [7, 300, 'Patru figuri într-o săritură', s => figuri(s) >= 4 && s.ver >= 1], [10, 350, 'Două salturi și CA SELLY', s => s.sal >= 2 && s.ver === 3], [10, 500, 'Cinci figuri și CA SELLY', s => figuri(s) >= 5 && s.ver === 3], [10, 800, 'Scor de 6.000 dintr-o săritură', s => s.puncte >= 6000]].map(([h, premiu, text, reusit]) => ({ h, premiu, text, reusit }));
const ALE_ZILEI = [[5, 'Trei figuri și CA SELLY', s => figuri(s) >= 3 && s.ver === 3], [7, 'Echer și șurub, apoi pe burtă', s => s.figuri.includes('echer') && s.figuri.includes('surub') && s.ver >= 2], [10, 'Două salturi, apoi pe burtă', s => s.sal >= 2 && s.ver >= 2], [5, 'CA SELLY, cu 5 monede', s => s.ver === 3 && s.monede >= 5], [7, 'Bombă după un salt', s => s.bomba && s.sal >= 1], [10, 'Scor de 3.500 dintr-o săritură', s => s.puncte >= 3500]];
export const azi = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); };
export function aZilei(P) { const zi = azi(), n = [...zi].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7), [h, text, reusit] = ALE_ZILEI[n % ALE_ZILEI.length]; return { h, text, reusit, premiu: 400, cer: CERE[(n >>> 4) % 3], gata: P.zilnic === zi }; }

/* --- punctaj --- cu cât e mai aproape de Selly, cu atât se înmulțește mai mult tot ce a făcut în aer */
const GREUTATE = { 5: 1, 7: 1.1, 10: 1.2 }, ro = x => x.toLocaleString('ro');
export function puncteaza(s, h, combo) {
  const diferite = figuri(s), figura = s.figuri.reduce((t, f, i) => t + (s.figuri.indexOf(f) === i ? 90 + 45 * new Set(s.figuri.slice(0, i)).size : 40), 0), rotiri = Math.round(110 * s.sal + 40 * s.sal * Math.max(0, s.sal - 1) + 130 * s.sur), stil = Math.round((figura + rotiri) * ((s.inapoi && .2) + (s.putere > .72 && .1))) + 20 * s.monede;
  const k = s.ver === 0 ? .3 : s.bomba ? s.fig === 'bomba' ? 1.2 : .8 : s.olimpic ? .6 : Math.round(10 * (.6 + 3.4 * (s.selly / 100) ** 2)) / 10; s.puncte = Math.round((100 + figura + rotiri + stil) * k * GREUTATE[h] * combo);
  s.linii = [figura && [diferite > 1 ? `${diferite} figuri` : 'O figură', figura], rotiri && ['Salturi și șuruburi', rotiri], stil && ['Stil și monede', stil], ['Ca Selly: ' + s.selly + '%', 'x' + ro(k)], h > 5 && ['Înălțime', 'x' + ro(GREUTATE[h])], combo > 1 && ['Serie', 'x' + ro(combo)]].filter(Boolean); return s;
}
/* Ce i-a lipsit, pe scurt. */
export function sfat(s) {
  if (s.aruncat) return ''; if (s.olimpic) return 'Ai intrat drept, ca la olimpiadă. Selly cade pe burtă: lasă butonul mai devreme.'; if (s.bomba) return 'Scorul mare vine când cade pe burtă.'; const { parti: p } = s;
  if (!s.burta || !p.intrare || p.unghi < 34 || p.zbor < 25) return 'Ridică degetul mai devreme, ca să apuce să se întindă.'; if (p.ghemuit < 20) return 'Ridică degetul când bara e în verde.'; return figuri(s) < 3 ? 'Exact ca Selly! Acum adaugă figuri înainte.' : 'Exact ca Selly!';
}
export const comboNou = (c, s) => s.ver >= 2 ? Math.min(2, c + .25) : s.ver ? c : 1;
export const strigaSalt = n => ['SALT!', 'DUBLU SALT!', 'TRIPLU SALT!', 'CVADRUPLU!', 'MEGA SALT!'][Math.min(5, n) - 1];
export function numeFigura(s) {
  if (s.aruncat) return 'Păpușa Selly'; if (!s.ver) return 'Pe spate'; if (s.bomba) return 'Bombă' + (s.sal >= 1 ? ' cu salt' : ''); if (s.ver >= 2 && s.sal < 1 && !s.sur) return s.ver === 3 ? 'Burta lui Selly' : 'Pe burtă'; const n = Math.floor(s.sal), baza = n ? (['Salt', 'Dublu salt', 'Triplu salt'][n - 1] ?? `${n} salturi`) + (s.sal % 1 ? ' și jumătate' : '') : s.cap ? 'Sărit în cap' : s.burta ? 'Pe burtă' : 'Săritură dreaptă';
  return baza + (s.inapoi ? ' înapoi' : '') + (s.sur ? ' cu ' + (s.sur === .5 ? 'jumătate de șurub' : s.sur === 1 ? 'șurub' : ro(s.sur) + ' șuruburi') : '');
}

/* --- progresul --- ține totul în gazda.salvat; ce nu arată bine se înlocuiește cu valoarea de început */
const intreg = (x, d = 0) => Number.isFinite(x) && x >= 0 ? Math.round(x) : d, prag = n => 220 * (n - 1) + 90 * (n - 1) ** 2;
export class Progres {
  constructor(gazda) {
    this.gazda = gazda; const p = this.p = gazda.salvat, lista = (x, din, prima) => [...new Set([prima, ...Array.isArray(x) ? x.filter(i => din.some(d => d.id === i)) : []])], ob = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
    for (const k of ['monede', 'xp', 'record', 'recordSaritura', 'recordPapusa']) p[k] = intreg(p[k]); p.tinute = lista(p.tinute, TINUTE, 'nibiru'); p.efecte = lista(p.efecte, EFECTE, 'alb'); if (!p.tinute.includes(p.tinuta)) p.tinuta = 'nibiru'; if (!p.efecte.includes(p.efect)) p.efect = 'alb'; if (!LOCURI.some(l => l.h === p.loc)) p.loc = 5;
    p.top = (Array.isArray(p.top) ? p.top : []).filter(x => x && Number.isFinite(x.p) && typeof x.mod === 'string' && typeof x.zi === 'string').slice(0, 10); if (p.reguli !== 2) { p.reguli = 2; p.facute = {}; p.loc = 5; } p.facute = ob(p.facute); p.zilnic = typeof p.zilnic === 'string' ? p.zilnic : ''; const c = ob(p.cifre); p.cifre = Object.fromEntries(['sarituri', 'perfecte', 'salturi', 'ratate'].map(k => [k, intreg(c[k] * 2) / 2 || 0]));
    const r = ob(p.reglaje); p.reglaje = { cer: [...CERE, 'auto'].includes(r.cer) ? r.cer : 'auto', muzica: r.muzica !== false, sunet: r.sunet !== false, vibratii: r.vibratii !== false };
  }
  tine() { this.gazda.tine(); }
  get nivel() { let n = 1; while (this.p.xp >= prag(n + 1)) n++; return { n, plin: (this.p.xp - prag(n)) / (prag(n + 1) - prag(n)) }; }
  sterge() { const { reglaje } = this.p; for (const k of Object.keys(this.p)) if (k !== 'usor') delete this.p[k]; this.p.reglaje = reglaje; Object.assign(this, new Progres(this.gazda)); this.tine(); }
  inTop(puncte, mod) { const { p } = this, rec = puncte > p.record; p.top.push({ p: puncte, mod, zi: azi() }); p.top.sort((a, b) => b.p - a.p); p.top.length = Math.min(10, p.top.length); if (rec) p.record = puncte; this.tine(); return rec; }
}

/* Oamenii de pe mal și din bărci: numerele modelelor, pe fel. */
export const LUMEA = Object.entries({ Male: ['01', '09', '16'], Female: ['03', '08', '12'] }).flatMap(([fel, numere]) => numere.map(n => `${fel}_Adult_${n}`));
