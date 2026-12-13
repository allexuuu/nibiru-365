/* Fișierele modelelor: un .bin comprimat = lungimea antetului, antetul JSON, apoi numerele. Aici se desfac și devin forme three.js. */
import { cuprins } from '../../nucleu/aparat.js';
import { T } from './unelte.js';
const FELURI = { Float32: Float32Array, Int16: Int16Array, Uint16: Uint16Array, Uint32: Uint32Array, Int8: Int8Array, Uint8: Uint8Array };

export async function descarca(url, semnal) {
  const r = await fetch(url, { signal: semnal }); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
export async function pachet(url, semnal) {
  const b = await descarca(url, semnal), lung = new DataView(b).getUint32(0, true), baza = 4 + lung;
  return cuprins(b, lung, (_, x) => x && x.$ ? new FELURI[x.$](b, baza + x.o, x.n) : x);
}
/* O piesă din pachet → geometrie. */
export function forma(p) {
  const g = new T.BufferGeometry(), pune = (nume, date, k, unu) => date && g.setAttribute(nume, new T.BufferAttribute(date, k, unu));
  pune('position', p.poz, 3); pune('normal', p.nor, 4, true); pune('uv', p.uv, 2); pune('color', p.col, 4, true); pune('ao', p.ao, 1, true);
  if (p.os && !p.oase) { pune('skinIndex', p.os, 4); pune('skinWeight', p.gr, 4, true); }
  g.setIndex(new T.BufferAttribute(p.ix, 1)); g.computeBoundingSphere(); return g;
}
