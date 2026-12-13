/* Construiește elemente fără innerHTML: textul rămâne mereu text, deci nu poate intra cod străin în pagină. */
const SVG = 'http://www.w3.org/2000/svg';

export function h(descriere, ...rest) {
  const [, eticheta = 'div'] = /^([a-z0-9]*)/i.exec(descriere);
  const el = document.createElement(eticheta || 'div');
  for (const [, semn, nume] of descriere.matchAll(/([.#])([\w-]+)/g)) semn === '.' ? el.classList.add(nume) : (el.id = nume);
  if (rest[0] && typeof rest[0] === 'object' && !Array.isArray(rest[0]) && !(rest[0] instanceof Node)) atribute(el, rest.shift());
  adauga(el, rest);
  return el;
}

function atribute(el, set) {
  for (const [cheie, val] of Object.entries(set)) {
    if (val == null || val === false) continue;
    if (cheie.startsWith('on') && typeof val === 'function') el.addEventListener(cheie.slice(2), val);
    else if (cheie === 'stil') for (const [p, v] of Object.entries(val)) el.style.setProperty(p, v);
    else if (cheie === 'href' && !/^(#|\/|https:\/\/)/.test(val)) continue;
    else el.setAttribute(cheie, val === true ? '' : val);
  }
}

function adauga(el, copii) {
  for (const c of copii.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
}

export function svg(eticheta, set = {}, ...copii) {
  const el = document.createElementNS(SVG, eticheta); for (const [k, v] of Object.entries(set)) if (k === 'stil') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x); else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v);
  el.append(...copii.flat()); return el;
}
export const icoana = nume => svg('svg', { class: 'ic', 'aria-hidden': 'true' }, svg('use', { href: '/nibiru/arcade/comun/icoane.svg#' + nume }));
/* Desen colorat din comun/simboluri.svg (încărcat în pagină la pornire, ca să meargă și gradientele lui). */
export const simbol = (id, rama = '0 0 100 100', clasa) => svg('svg', { viewBox: rama, 'aria-hidden': 'true', ...clasa && { class: clasa } }, svg('use', { href: '#' + id }));

export const pune = (el, ...copii) => { el.replaceChildren(); adauga(el, copii); return el; };
const FORMAT = new Intl.NumberFormat('ro-RO');
export const numar = n => FORMAT.format(Math.round(n));
export const limita = (x, a, b) => Math.min(b, Math.max(a, x));
export const alege = lista => lista[Math.floor(Math.random() * lista.length)];
export const intre = (a, b) => a + Math.random() * (b - a);
export const lerp = (a, b, t) => a + (b - a) * t;
export const curataNume = s => String(s ?? '').normalize('NFC').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 18);
