/* Tot ce e scris peste joc: bara de sus, sfaturile, etichetele hărții, butoanele de telefon, alegerea festivalierului și ecranul de încărcare. */
import { h, pune, svg } from '../../nucleu/dom.js';
import { SCENE } from './niveluri.js';
const DESENE = {
  harta: ['M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z', 'M9 4v14M15 6v14'], reia: ['M4 12a8 8 0 1 0 2.5-5.8', 'M4 4v4.5h4.5'], sunet: ['M4 9v6h4l5 4V5L8 9H4z', 'M17 8.5a5 5 0 0 1 0 7'], mut: ['M4 9v6h4l5 4V5L8 9H4z', 'M17 9.5l4 5M21 9.5l-4 5'], mare: ['M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'], iesi: ['M6 6l12 12M18 6 6 18'],
  stanga: ['M15 5l-7 7 7 7'], dreapta: ['M9 5l7 7-7 7'], sus: ['M5 15l7-7 7 7'], schimba: ['M7 4 3 8l4 4', 'M3 8h14', 'M17 20l4-4-4-4', 'M21 16H7'], lacat: ['M7 11h10a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2z', 'M8 11V8a4 4 0 0 1 8 0v3'],
};
const semn = n => svg('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, DESENE[n].map(d => svg('path', { d })));
const stea = da => svg('svg', { viewBox: '0 0 24 24', class: 'sc-stea' + (da ? ' da' : ''), 'aria-hidden': 'true' }, svg('path', { d: 'M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z' }));
export const ceas = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');

export function interfata(baza, { apasa, alegeGen }) {
  const buton = (n, nume, f) => h('button', { 'aria-label': nume, 'data-a': n, onclick: e => { e.currentTarget.blur(); f(); } }, semn(n));
  const panza = h('canvas'), etichete = h('div.sc-etichete'), drum = h('div.sc-drum'), roz = h('b', '0/0'), turcoaz = h('b', '0/0'), timp = h('span.sc-timp', '0:00'), sfat = h('div.sc-sfat', { role: 'status' }), peste = h('div.sc-peste'), bara = h('i'), textIncarca = h('b', 'Se pregătește festivalul'), incarca = h('div.sc-incarca', h('img', { src: baza + 'm/mascota.webp', alt: '' }), textIncarca, h('span', bara));
  const sunet = buton('sunet', 'Sunet', () => apasa('sunet')), mare = buton('mare', 'Ecran mare', () => apasa('mare')), taste = { stanga: h('button', { 'aria-label': 'Stânga' }, semn('stanga')), dreapta: h('button', { 'aria-label': 'Dreapta' }, semn('dreapta')), sus: h('button', { 'aria-label': 'Sari' }, semn('sus')) }, nume = h('b'), schimba = h('button.sc-schimba', { 'aria-label': 'Schimbă eroul' }, semn('schimba'), nume);
  const rad = h('div.sc', { tabindex: 0 }, panza, etichete, h('div.sc-sus', drum, h('div.sc-cifre', h('span.sc-roz', h('i'), roz), h('span.sc-turcoaz', h('i'), turcoaz), timp), h('div.sc-butoane', buton('harta', 'Harta festivalului', () => apasa('harta')), buton('reia', 'Ia nivelul de la capăt', () => apasa('reia')), sunet, mare)), sfat, h('div.sc-taste', h('div', taste.stanga, taste.dreapta), schimba, h('div', taste.sus)), peste, incarca);
  const scrie = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  let locuri = [];
  const ui = {
    rad, panza, taste, schimba,
    mod(m) { rad.dataset.mod = m; peste.classList.remove('da'); },
    telefon(da, iesire) { rad.classList.toggle('sc-telefon', da); pune(mare, semn(iesire ? 'iesi' : 'mare')); mare.setAttribute('aria-label', iesire ? 'Înapoi la jocuri' : 'Ecran mare'); },
    sunet(da) { pune(sunet, semn(da ? 'sunet' : 'mut')); sunet.setAttribute('aria-pressed', String(!!da)); },
    cine(i) { rad.dataset.cine = i; scrie(nume, i ? 'Festivalier' : 'Astronaut'); },
    drum(n) { pune(drum, h('small', SCENE[n.de].nume), h('b', SCENE[n.la].nume)); },
    cifre(p) { const tot = i => p.nivel.monede.filter(m => m.cine === i).length; scrie(roz, `${p.adunate[0]}/${tot(0)}`); scrie(turcoaz, `${p.adunate[1]}/${tot(1)}`); ui.timp(p.t); },
    timp(t) { scrie(timp, ceas(t)); },
    sfat(t) { if (t) scrie(sfat, t); sfat.classList.toggle('da', !!t); },
    /* Etichetele scenelor, titlul și alegerea festivalierului. */
    harta({ deschise, stele }, gen, porneste) {
      locuri = SCENE.map((s, i) => {
        if (!i) return h('div.sc-eticheta.sc-poarta', h('b', s.nume)); const n = i - 1, da = n < deschise;
        return h('button.sc-eticheta' + (da ? '' : '.inchis') + (n === deschise - 1 && !stele[n] ? '.acum' : ''), { disabled: !da, onclick: () => porneste(n) }, h('small', i), h('b', s.nume), da ? h('span', [1, 2, 3].map(k => stea(k <= (stele[n] ?? 0)))) : semn('lacat'));
      });
      const ales = (g, t) => h('button' + (g === gen ? '.da' : ''), { onclick: () => alegeGen(g) }, t);
      pune(etichete, locuri, h('div.sc-titlu', h('h3', 'Din Scenă în Scenă'), h('p', 'Duceți-i pe amândoi până la Main Stage.')), h('div.sc-gen', h('span', 'Joci cu astronautul și'), h('div', ales('fata', 'festivaliera'), ales('baiat', 'festivalierul'))));
    },
    etichete(p) { const { clientWidth: L, clientHeight: I } = rad; locuri.forEach((e, i) => { e.style.transform = `translate(-50%,0) translate(${p[i][0] * L}px,${p[i][1] * I}px)`; }); },
    intreabaGen() {
      const b = (g, t) => h('button.sc-da', { onclick: () => { peste.classList.remove('da'); alegeGen(g); } }, t);
      pune(peste, h('div.sc-carton', h('h3', 'Cu cine mergi la festival?'), h('p', 'Astronautul e mereu cu tine. Alege cine îl însoțește; se ține minte în profil și te poți răzgândi.'), h('div.sc-rand', b('fata', 'Fată'), b('baiat', 'Băiat')))); peste.classList.add('da');
    },
    incarcat(k) { bara.style.width = Math.round(k * 100) + '%'; }, gata() { incarca.classList.add('gata'); },
    eroare(e) { pune(textIncarca, 'Jocul nu a putut porni pe acest telefon sau browser.', h('small', 'Trimite o poză cu acest text: ' + String(e?.message ?? e).slice(0, 160) + ' · ' + navigator.userAgent.slice(0, 120))); if (!incarca.querySelector('button')) incarca.append(h('button.sc-da', { onclick: () => apasa('iesi') }, 'Înapoi la jocuri')); },
  };
  return ui;
}
