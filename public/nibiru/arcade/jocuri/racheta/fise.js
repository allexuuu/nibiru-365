/* Fisele de joacă, moneda din Galaxy și Racheta. Nu au valoare: nu se cumpără, nu se schimbă și nu devin puncte Nibiru. Punga lor o ține gazda.js, separat de XP. */
import { numar, svg } from '../../nucleu/dom.js';
export const NOTA = 'Fise de joacă. Nu se cumpără, nu se schimbă, nu devin puncte Nibiru.';
export const fise = n => `${numar(n)} ${n === 1 ? 'fisă' : n && (n % 100 < 1 || n % 100 > 19) ? 'de fise' : 'fise'}`;
/* semnul fisei: un jeton cu o planetă, ca să nu semene cu stelele din Arena */
export const fisa = () => svg('svg', { viewBox: '0 0 24 24', class: 'fisa', 'aria-hidden': 'true' }, svg('circle', { cx: 12, cy: 12, r: 11, fill: '#ffc62e' }), svg('circle', { cx: 12, cy: 12, r: 8.8, fill: 'none', stroke: '#a86400', 'stroke-width': 1.2 }), svg('circle', { cx: 12, cy: 12, r: 3.6, fill: '#7a3e00' }), svg('ellipse', { cx: 12, cy: 12, rx: 6.6, ry: 2, fill: 'none', stroke: '#7a3e00', 'stroke-width': 1.5, transform: 'rotate(-22 12 12)' }));
