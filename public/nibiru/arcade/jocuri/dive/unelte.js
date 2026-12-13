/* Mici ajutoare de calcul, folosite peste tot în joc. */
import { panzaGoala } from '../../nucleu/pete2d.js';
import { T } from '../../nucleu/lume3d.js';
export { T };
export const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), culoare = c => new T.Color(c);
export const strans = (x, jos = 0, sus = 1) => x < jos ? jos : x > sus ? sus : x;
export const neted = x => { x = strans(x); return x * x * (3 - 2 * x); };
/* Cât se apropie o valoare de țintă într-un timp dat; dă același rezultat la 30 și la 120 de cadre pe secundă. */
export const apropie = (dt, iute) => 1 - Math.exp(-dt * iute);
export const zar = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const unul = lista => lista[Math.random() * lista.length | 0];
export const TUR = Math.PI * 2, GRAD = Math.PI / 180;
export const X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1);
export const rot = (ax, grade) => new T.Quaternion().setFromAxisAngle(ax, grade * GRAD);
/* O pânză desenată devine textură. */
export function desen(l, h, fa, culori = true) {
  const c = panzaGoala(l, h); fa(c.getContext('2d'), l, h);
  const t = new T.CanvasTexture(c); if (culori) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
