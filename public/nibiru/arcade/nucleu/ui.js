import { h, icoana, simbol, pune, numar } from './dom.js';
import { stare, laSchimbare } from './stare.js';
import { nivel, deRevendicat } from './economie.js';
import { pozaLa } from './poze.js';
import { lume } from './lumi.js';
const $ = id => document.getElementById(id);

export function mesaj(text) { const p = h('p', text); $('mesaje').append(p); setTimeout(() => p.remove(), 2800); while ($('mesaje').children.length > 3) $('mesaje').firstChild.remove(); }

/* O foaie care urcă de jos. Întoarce { inchide, el, continut(nou) }. */
export function foaie(titlu, continut, { laInchidere, fix, sus } = {}) {
  const d = h('dialog', { 'aria-label': titlu }), inchide = () => d.close(), cuprins = h('div.cuprins');
  const umple = (t, c) => pune(cuprins, sus && h('small', sus), t && h('h3', t), c);
  umple(titlu, typeof continut === 'function' ? continut(inchide) : continut);
  d.append(...[!fix && h('button.inchide', { 'aria-label': 'Închide', onclick: inchide }, '×'), cuprins].filter(Boolean));
  d.addEventListener('close', () => { d.remove(); laInchidere?.(); });
  d.addEventListener('click', e => e.target === d && !fix && inchide());
  if (fix) d.addEventListener('cancel', e => e.preventDefault());
  $('foi').append(d); d.showModal();
  return { inchide, el: d, umple };
}

/* Capul rotund: poza ta, astronautul sau o piesă a lumii. */
export function cap(id = stare.profil.cap) {
  if (id === 'poza' && stare.profil.poza) return h('span.cap', h('img', { src: stare.profil.poza, alt: '' }));
  if (id.startsWith('pc-')) return h('span.cap', simbol(id));
  return h('span.cap.astro', h('img', { src: pozaLa('astro'), alt: '' }));
}
export const capete = () => [...stare.profil.poza ? ['poza'] : [], 'astro', ...[0, 1, 2, 3, 4].map(i => lume().piese + i), 'pc-nova'];

const FILE = [['acasa', 'Acasă'], ['jocuri', 'Jocuri'], ['pariuri', 'Pariuri'], ['setari', 'Setări']];
let vechi = null;
export function desenSus() {
  const n = nivel(), p = h('div#portofel', { title: 'XP: crește doar nivelul, nu are valoare' }, simbol('gem'), h('span', h('b.auriu', numar(stare.stardust)), h('small', 'XP')));
  if (vechi != null && stare.stardust > vechi) p.classList.add('creste');
  vechi = stare.stardust; const d = stare.setari.alerte ? deRevendicat() : 0;
  pune($('sus'), h('a.eu', { href: '#/profil', 'aria-label': 'Profilul meu' }, cap(), h('span', h('b', stare.profil.nume), h('small', 'Nivel ' + n.nr, h('i', { stil: { '--p': n.progres } })))), p,
    h('a.clopot', { href: '#/campanii', 'aria-label': d ? `${d} premii de revendicat` : 'Campanii' }, icoana('clopot'), d > 0 && h('i', d)));
}
export function desenJos(ecran) {
  const i = FILE.findIndex(f => f[0] === ecran), el = $('jos'), semn = el.querySelector('i') ?? h('i');
  semn.style.setProperty('--i', Math.max(0, i)); pune(el, semn, FILE.map(([r, t]) => h('a', { href: '#/' + r, 'aria-current': r === ecran && 'page' }, icoana(r), h('span', t))));
}
laSchimbare(desenSus);
