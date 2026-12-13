/* Valorile comune ale tuturor materialelor (timp, drum, lumina cerului) și micile ajutoare de numere. */
import { panzaGoala } from '../../nucleu/pete2d.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';

export const TRUSA = /* glsl */`
uniform float uTimp,uPuls,uDrum;
uniform vec3 uLuminat,uUmbrit,uZareCul;
float zar(float n){return fract(sin(n*127.1)*43758.5453);}
float zar(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
/* Norul din poză, luminat ca cerul de acum; departe se topește în linia zării. */
vec3 norul(float lum,float dep){return mix(mix(uUmbrit,uLuminat,smoothstep(.18,.95,lum)),uZareCul,smoothstep(140.,430.,dep));}
`;
export function facNuante() {
  const val = v => ({ value: v }), U = {
    uTimp: val(0), uPuls: val(0), uDrum: val(0), uInfectie: val(0), uEnergie: val(0), uTare: val(0),
    uLuminat: val(new T.Color()), uUmbrit: val(new T.Color()), uZareCul: val(new T.Color()),
  };
  const nuanta = (varf, frag, { u = {}, ...optiuni } = {}) => new T.ShaderMaterial({ uniforms: { ...U, ...u }, vertexShader: 'uniform float uTimp,uDrum;\n' + varf, fragmentShader: TRUSA + frag, ...optiuni });
  return { U, nuanta };
}

export const TURA = Math.PI * 2;
export const tine = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const amesteca = (a, b, k) => a + (b - a) * k;
export const spre = (a, b, iute, dt) => a + (b - a) * (1 - Math.exp(-iute * dt));
export const lin = (a, b, x) => { const k = tine((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const sansa = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const unul = lista => lista[Math.random() * lista.length | 0];
export const telefon = matchMedia('(pointer:coarse)').matches;
export const linistit = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const panza = (l, i, desen) => { const c = panzaGoala(l, i); desen(c.getContext('2d'), l, i); return c; };
const M = new URL('./m/', import.meta.url).pathname;
/* Pozele jocului: cer, nori, bancnota. culoare: false = cifre, nu culoare. */
export async function poza(nume, { culoare = true, fin = telefon ? 4 : 12, repeta } = {}) {
  const t = await new T.TextureLoader().loadAsync(M + nume); if (culoare) t.colorSpace = T.SRGBColorSpace; if (repeta) t.wrapS = t.wrapT = repeta; t.anisotropy = fin; return t;
}
export const fisier = nume => M + nume;
