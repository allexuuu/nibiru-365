/* Tot ce se vede peste joc: încărcarea, meniul, foile, cifrele din timpul săriturii, strigătele, rezultatul. Fiecare ecran cu butoane întoarce o promisiune cu butonul ales. */
import { VERDE } from './saritura.js';
import { GATA_ATINGEREA } from '../../nucleu/aparat.js';
import { h, svg, pune, numar } from '../../nucleu/dom.js';
import { Intrerupt } from './scenariu.js';
import { strans } from './unelte.js';

/* --- desenele mici --- */
const cerc = (cx, cy, r, plin) => ['circle', { cx, cy, r, ...plin && { fill: 'currentColor' } }], linie = (d, plin) => ['path', { d, ...plin && { fill: 'currentColor' } }], cutie = (x, y, width, height, rx = 2) => ['rect', { x, y, width, height, rx }];
const DESENE = {
  joaca: [linie('M7 4.5 19 12 7 19.500z', 1)], haina: [linie('M8 3.5c.5 1.800 2 3 4 3s3.500-1.200 4-3l5 3-2 4-2-1V20H7V9.500l-2 1-2-4z')], strop: [linie('M12 3.500c4 4.800 6 7.700 6 10.500a6 6 0 0 1-12 0c0-2.800 2-5.700 6-10.500zM9.500 14.500a2.500 2.500 0 0 0 2.500 2.500')], podium: [linie('M3 20h18M4 20v-9h5v9M9.500 20V5h5v15M15 20v-6h5v6')], tinta: [cerc(12, 12, 9), cerc(12, 12, 5), cerc(12, 12, 1, 1)], reglaje: [linie('M4 7h10M18 7h2M4 17h2M10 17h10'), cerc(16, 7, 2), cerc(8, 17, 2)],
  pauza: [linie('M8 5v14M16 5v14')], inapoi: [linie('m15 5-7 7 7 7')], iar: [linie('M4 4v4h4M6.500 5.800A8 8 0 1 1 4 12')], film: [cutie(3, 6, 12, 12), linie('m15 10 6-3v10l-6-3')], bifa: [linie('m5 12.500 4.500 4.500L19 7')], lacat: [cutie(5, 11, 14, 9), linie('M8 11V8a4 4 0 0 1 8 0v3')],
};
export const ic = nume => svg('svg', { viewBox: '0 0 24 24', class: 'dv-ic', 'aria-hidden': 'true' }, ...DESENE[nume].map(([t, a]) => svg(t, a)));
export const moneda = () => svg('svg', { viewBox: '0 0 24 24', class: 'dv-banut', 'aria-hidden': 'true' }, svg('circle', { cx: 12, cy: 12, r: 10, fill: '#ff2f95', stroke: '#ffd0ea', 'stroke-width': 2 }), svg('path', { d: 'm12 6.200 1.800 3.700 4 .6-2.900 2.800.7 4-3.600-1.900-3.600 1.900.7-4-2.900-2.800 4-.6z', fill: '#fff' }));
const arc = (a, b, r = 46) => { const p = g => [Math.sin(g * Math.PI / 180) * r, -Math.cos(g * Math.PI / 180) * r].map(x => x.toFixed(2)).join(' '); return `M${p(a)}A${r} ${r} 0 0 1 ${p(b)}`; };

/* siluetele de pe butoane: cercul e capul */
const OAMENI = { ghem: [[17, 13], 'M22 18c7 1 8 10 1 13l-8-6h14l-7 8'], echer: [[14, 9], 'M18 13l8 12 16-9M20 16l14-2'], stea: [[24, 7], 'M24 12v12M24 15 9 8M24 15l15-7M24 24 12 36M24 24l12 12'], surub: [[24, 6], 'M24 11v24M24 16l-7 5 14 4M33 12c7 3 7 8-2 10M15 27c-8 3-6 8 2 9'], selly: [[30, 24], 'M27 20 13 11M27 20l10 12M13 11l-3-8M13 11 4 14M5 37q8-4 16 0t16 0 8-1'], bomba: [[24, 10], 'M24 15c-9 1-10 12-2 14h10l-7-9-8 5'] };
/* --- cărămizile foilor --- */
export const buton = (v, text, { mare, icoana, stins, nume, stil } = {}) => h('button.dv-b' + (mare ? '.mare' : ''), { 'data-v': v, disabled: stins, 'aria-label': nume, stil }, icoana, text);
export const rand = ({ v, semn, fond, titlu, sub, ton, pret, gata, ales, inchis, fix }) => h((fix ? 'div' : 'button') + '.dv-rand' + (ales ? '.ales' : '') + (inchis ? '.inchis' : ''), { 'data-v': v, 'aria-disabled': inchis && 'true' }, h('i.dv-semn', { stil: fond && { background: fond } }, semn), h('span.dv-txt', h('b', titlu), h('small', { stil: ton && { color: ton } }, sub)), pret && h('em' + (gata ? '.gata' : ''), pret));
export const cipuri = lista => h('div.dv-cipuri', lista.map(([v, text, ales, stins, sub]) => h('button' + (ales ? '.ales' : ''), { 'data-v': v, disabled: stins }, text, sub && [h('br'), sub])));
export const nota = t => h('p.dv-nota', t);
export const eticheta = t => h('h3.dv-et', t);
export const tabel = randuri => h('table.dv-tabel', randuri.map(r => h('tr', r.map(c => h('td', c)))));
export const comutator = (v, text, da) => h('div.dv-comutator', h('span', text), h('button', { role: 'switch', 'aria-checked': da ? 'true' : 'false', 'aria-label': text, 'data-v': v }));

export class Ecrane {
  constructor(gazda, laApasare) {
    this.panza = h('canvas.dv-panza', { tabindex: '-1' }); this.strat = h('div.dv-strat'); this.linia = h('i'); this.incarca = h('div.dv-incarca', h('h1.dv-titlu', 'Selly', h('em', 'Nibiru Dive')), h('div.dv-linie', this.linia), h('p', 'Se încarcă epava'), h('a.dv-b', { href: '#/jocuri' }, 'Înapoi la jocuri')); this.rad = h('div.dv', this.panza, this.strat, this.incarca); this.deschise = new Set(); this.figura = ''; this.vechi = {};
    this.rad.addEventListener('click', e => { if (e.target.closest('button,a')) laApasare(); });
  }
  incarcat(k) { this.linia.style.transform = `scaleX(${k})`; if (k >= 1) { this.incarca.classList.add('gata'); setTimeout(() => this.incarca.remove(), 600); } }
  #pune(el) { this.strat.append(el); return el; }
  scoate(...clase) { for (const c of clase) { this.strat.querySelectorAll('.' + c).forEach(e => e.remove()); } }
  goleste() { this.butoane(null); pune(this.strat); this.h = this.b = this.c = this.i = null; }
  /* Arată un ecran și așteaptă un buton cu data-v. */
  asteapta(el, tine = false) {
    this.#pune(el); return new Promise((gata, stop) => { const o = { stop, el }; this.deschise.add(o); const termina = v => { this.deschise.delete(o); if (!tine) el.remove(); gata(v); }; o.termina = termina; el.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b && !b.disabled && !b.classList.contains('inchis')) termina(b.dataset.v); }); });
  }
  intrerupe() { for (const o of this.deschise) { o.el.remove(); o.stop(new Intrerupt()); } this.deschise.clear(); }
  /* tasta Esc într-o foaie = săgeata înapoi */
  inapoi() { const s = [...this.deschise].at(-1)?.el.querySelector('[data-v=""]'); s?.click(); return !!s; }
  foaie(titlu, copii, { inapoi = true, monede } = {}) { const corp = h('div.dv-corp', copii); const f = this.asteapta(h('div.dv-foaie', h('section.dv-sticla', { role: 'dialog', 'aria-label': titlu }, h('header', inapoi && h('button.dv-rotund', { 'data-v': '', 'aria-label': 'Înapoi' }, ic('inapoi')), h('h2', titlu), monede != null && h('div.dv-bani', moneda(), numar(monede))), corp))); if (this.derulat?.titlu === titlu) corp.scrollTop = this.derulat.y; corp.addEventListener('scroll', () => { this.derulat = { titlu, y: corp.scrollTop }; }, { passive: true }); return f; }
  meniu({ nivel, monede, deFacut }) {
    const mic = (v, semn, text, punct) => h('button.dv-b.mic', { 'data-v': v }, ic(semn), text, punct && h('i.dv-punct'));
    return this.asteapta(h('div.dv-meniu', h('div.dv-sus', h('a.dv-rotund', { href: '#/jocuri', 'aria-label': 'Înapoi la Nibiru' }, ic('inapoi')), h('div.dv-nivel.dv-sticla', h('b', nivel.n), h('span', h('small', 'Nivel ' + nivel.n), h('i', { stil: { '--k': nivel.plin } }))), h('div.dv-bani.dv-sticla', moneda(), numar(monede))), h('h1.dv-titlu', 'Selly', h('em', 'Nibiru Dive')),
      h('nav', buton('joaca', 'Joacă', { mare: true, icoana: ic('joaca') }), mic('tinute', 'haina', 'Ținute'), mic('magazin', 'strop', 'Efecte'), mic('clasament', 'podium', 'Scoruri'), mic('provocari', 'tinta', 'Provocări', deFacut), mic('reglaje', 'reglaje', 'Setări'), h('small.dv-fan', 'Joc de fan, neoficial. Locul e inventat: nu sări de pe epava adevărată.'))));
  }
  /* --- în timpul săriturii --- */
  hud(o) {
    if (!this.h) { const e = { scor: h('b', '0'), sub: h('span'), bani: h('b', '0'), combo: h('div.dv-combo') }; e.el = this.#pune(h('div.dv-hud', h('button.dv-rotund.dv-pauza', { 'aria-label': 'Pauză', onclick: () => this.laPauza?.() }, ic('pauza')), h('div.dv-scor', e.scor, e.sub), h('div.dv-dreapta', h('div.dv-bani', moneda(), e.bani), e.combo))); this.h = e; }
    const e = this.h, scrie = (el, t) => { if (el.textContent !== t) el.textContent = t; }; if (o.scor != null) scrie(e.scor, numar(o.scor)); if (o.sub != null) scrie(e.sub, o.sub); if (o.monede != null) scrie(e.bani, numar(o.monede)); if (o.combo != null) { scrie(e.combo, o.combo > 1 ? 'x' + o.combo.toLocaleString('ro') : ''); e.combo.classList.toggle('da', o.combo > 1); }
  }
  ascundeHud(da) { if (this.h) this.h.el.hidden = da; }
  striga(text, fel = '') { this.scoate('dv-striga'); const e = this.#pune(h('div.dv-striga', { 'aria-live': 'polite' }, h('span', text))); if (fel) e.classList.add(...fel.split(' ')); setTimeout(() => e.remove(), fel.includes('mare') ? 1900 : 1100); }
  indemn(text, sub = '') { const t = text + '|' + sub; if (!text) { this.i?.el.remove(); this.i = null; return; } if (this.i?.t === t) return; this.i ??= { el: this.#pune(h('div.dv-indemn')) }; this.i.t = t; pune(this.i.el, h('b', text), h('span', sub)); }
  bara(p, sens) {
    if (p == null) { this.b?.el.remove(); this.b = null; return; } if (!this.b) { const plin = h('i'), sub = h('span'); this.b = { plin, sub, el: this.#pune(h('div.dv-bara', { role: 'img', 'aria-label': 'Puterea săriturii' }, h('div', h('em'), plin), sub)) }; }
    this.b.plin.style.transform = `scaleX(${p.toFixed(3)})`; this.b.el.classList.toggle('bun', p > VERDE); this.b.el.classList.toggle('invers', sens < 0); const t = sens < 0 ? 'Salt înapoi' : 'Elan'; if (this.b.sub.textContent !== t) this.b.sub.textContent = t;
  }
  /* Butoanele de poziții: se țin apăsate; degetul poate aluneca de pe unul pe altul fără să se ridice. */
  butoane(figuri) {
    if (!figuri) { this.f?.el.remove(); this.f = null; this.figura = ''; return; } if (this.f) return; const nume = Object.keys(figuri), b = {}, jos = new Map(), el = h('div.dv-figuri', nume.map((n, i) => b[n] = h('button.dv-fig' + (n === 'selly' ? '.selly' : ''), { 'data-f': n, 'aria-label': figuri[n][0] }, svg('svg', { viewBox: '0 0 48 40', 'aria-hidden': 'true' }, ...OAMENI[n].map(d => Array.isArray(d) ? svg('circle', { cx: d[0], cy: d[1], r: 4.6 }) : svg('path', { d }))), h('span', figuri[n][0]), h('kbd', i + 1))));
    const f = this.f = { el, b, jos, nume, arata: () => { const v = [...jos.values()].filter(Boolean).at(-1) || ''; if (v === this.figura) return; this.figura = v; for (const n of nume) b[n].classList.toggle('tinut', n === v); } }; let locuri = [];
    const sub = e => locuri.find(([, r]) => e.clientX >= r.left - 4 && e.clientX <= r.right + 4 && e.clientY >= r.top - 4 && e.clientY <= r.bottom + 4)?.[0] || '';
    el.addEventListener('pointerdown', e => { e.preventDefault(); locuri = nume.map(n => [n, b[n].getBoundingClientRect()]); try { el.setPointerCapture(e.pointerId); } catch { /* degetul s-a ridicat deja */ } jos.delete(e.pointerId); jos.set(e.pointerId, sub(e)); f.arata(); });
    el.addEventListener('pointermove', e => { if (jos.has(e.pointerId)) { const n = sub(e); if (n) jos.set(e.pointerId, n); f.arata(); } }); for (const ev of GATA_ATINGEREA) el.addEventListener(ev, e => { jos.delete(e.pointerId); f.arata(); }); this.#pune(el);
  }
  tasta(cod, da) { const { f } = this; if (!f) return; const n = f.nume[{ Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4 }[cod]]; if (!n) return; if (da) f.jos.has(cod) || f.jos.set(cod, n); else f.jos.delete(cod); f.arata(); }
  lasa() { if (this.f) { this.f.jos.clear(); this.f.arata(); } }
  lant(nume) { this.scoate('dv-lant'); if (nume?.length) this.#pune(h('div.dv-lant', nume.slice(-5).map(n => h('span', n)), nume.length > 1 && h('b', 'x' + nume.length))); }
  /* cadranul cu silueta care se învârte; verdele arată unghiul lui Selly */
  cadran(unghi, abatere) {
    if (unghi == null) { this.c?.el.remove(); this.c = null; return; }
    if (!this.c) { const om = svg('g', { class: 'om' }, svg('circle', { cy: -25, r: 8 }), svg('path', { d: 'M0-16V8l-6 22M0 8l6 22M-9 4 0-10 9 4' }), svg('path', { class: 'varf', d: 'M-7-47 0-58l7 11z' })); this.c = { om, el: this.#pune(h('div.dv-cadran', svg('svg', { viewBox: '-60 -60 120 120' }, svg('circle', { r: 46, class: 'fund' }), ...[[48, 132]].map(a => svg('path', { class: 'merge', d: arc(...a) })), ...[[76, 104]].map(a => svg('path', { class: 'drept', d: arc(...a) })), om))) }; }
    this.c.om.setAttribute('transform', `rotate(${(unghi * 180 / Math.PI).toFixed(1)})`); this.c.el.classList.toggle('bun', Math.abs(abatere) < 14);
  }
  rezultat({ titlu, sub, puncte, linii, monede, nivel, plinInainte, gata }) {
    const bara = h('i', { stil: { transform: `scaleX(${strans(plinInainte)})` } }); setTimeout(() => { bara.style.transform = `scaleX(${strans(nivel.plin)})`; }, 60);
    return this.asteapta(h('section.dv-rezultat.dv-sticla', { role: 'dialog', 'aria-label': 'Rezultatul săriturii' }, h('div.dv-cap', h('div', h('h2', titlu), sub && h('small', sub)), h('b', numar(puncte))), h('ul', linii.map(([n, x]) => h('li', h('span', n), h('span', typeof x === 'number' ? numar(x) : x)))), h('div.dv-castig', h('span', moneda(), '+' + numar(monede)), h('span', 'Nivel ' + nivel.n), h('div.dv-xp', bara)), h('div.dv-butoane', buton('iesi', null, { icoana: ic('inapoi'), nume: 'Meniu', stil: { flex: '0 0 56px' } }), buton('film', 'Reluare', { icoana: ic('iar') }), buton('gata', gata, { mare: true }))));
  }
  reluare() { return this.asteapta(h('div.dv-reluare', h('div.dv-sticla', 'Reluare'), h('div.dv-butoane', buton('gata', 'Înapoi'), buton('clip', 'Salvează clipul', { mare: true, icoana: ic('film') })))); }
  seFilmeaza(da) { this.rad.classList.toggle('filmeaza', da); this.scoate('dv-rec'); if (da) this.#pune(h('div.dv-rec.dv-sticla', 'Se face clipul')); }
  clipire() { const e = this.#pune(h('div.dv-taietura')); setTimeout(() => e.remove(), 260); }
}
