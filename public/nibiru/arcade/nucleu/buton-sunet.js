/* Difuzorul din antetul jocurilor care au ecranul lor. */
import { h, pune, svg } from './dom.js';
import { stare, salveaza } from './stare.js';
import { audio } from './sunet.js';
const VALURI = 'M15 9c1.6 1.6 1.6 4.4 0 6M17.6 6.6c3 3 3 7.8 0 10.8', TAIAT = 'M15.5 9.5l5 5m0-5l-5 5';
export function butonSunet(clasa, laSchimbare = () => {}) {
  const b = h('button.' + clasa, { 'aria-label': 'Sunet', onclick: () => { stare.setari.sunet = !stare.setari.sunet; salveaza(); if (stare.setari.sunet) audio(); semn(); laSchimbare(stare.setari.sunet); } });
  const semn = () => pune(b, svg('svg', { viewBox: '0 0 24 24', class: 'ic' }, svg('path', { d: 'M4 9.5v5h3.5L12 19V5L7.5 9.5z', fill: 'currentColor', stroke: 'none' }), svg('path', { d: stare.setari.sunet ? VALURI : TAIAT, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round' })));
  semn(); return b;
}
