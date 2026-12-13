/* Epava Evangelia cum e azi: ruptă în două, ruginită, cu literele șterse pe carenă. Tot aici: salupa de pe care sare Selly și lucrurile lăsate pe punte. */
import { dupa, inLoc } from '../../nucleu/insertii.js';
import { T, v3 } from './unelte.js';
import { forma } from './pachet.js';
import { lumineaza, STRAT, fara } from './umbre.js';
import { valLa } from './marea.js';

/* Locurile de unde se sare, toate de pe epavă: marginea scândurii (x, y, z); spre larg înseamnă z crescător. */
export const LOCURI = [{ h: 5, nume: 'Ruptura', niv: 1, loc: v3(-11, 5, 10) }, { h: 7, nume: 'Puntea', niv: 2, loc: v3(-33.5, 7.5, 11) }, { h: 10, nume: 'Coșul', niv: 4, loc: v3(9, 9.75, 9.6) }];
export const locul = h => LOCURI.find(l => l.h === h).loc;

/* Rugina: culoarea vine din vopseaua carenei sau din vârfuri (rădăcină pătrată, ca umbrele să nu facă trepte), firul din fotografia tablei, citită o singură dată, pe fața spre care e întoarsă placa. */
const rugina = (K, map) => lumineaza(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, color: '#bfaea4', roughness: .88, metalness: 0, map }), K.umbre, { cheie: 'rugina' + !!map, extra(s) {
  s.uniforms.tabla = { value: K.tex.rusty_metal_04_diff }; s.uniforms.adancul = { value: K.adanc };
  s.fragmentShader = inLoc(dupa(s.fragmentShader, { common: 'uniform sampler2D tabla; uniform vec3 adancul;' }), { color_fragment: `{
    vec3 f = abs(vLocN); vec2 q = f.y > .7 ? vLoc.xz : f.x > f.z ? vLoc.zy : vLoc.xy; float fir = dot(texture2D(tabla, .37 * q).rgb, vec3(.5, .4, .1)); ${map ? 'fir = mix(fir, dot(texture2D(tabla, .11 * q + .4).rgb, vec3(.5, .4, .1)), .4);' : ''}
    diffuseColor.rgb *= vColor.rgb * vColor.rgb * mix(1.02, 1.62, smoothstep(.02, .46, fir)); ${map ? 'float gri = dot(diffuseColor.rgb, vec3(.3, .6, .1)); diffuseColor.rgb = mix(vec3(gri), diffuseColor.rgb, .8) * vec3(1.1, 1.12, 1.2);' : ''} if (!gl_FrontFacing) diffuseColor.rgb *= vec3(1.05, .62, .42); }`, opaque_fragment: 'if (vLoc.y < 0.) outgoingLight = mix(.45 * adancul, outgoingLight * vec3(.35, .75, .7), exp(.75 * vLoc.y));\n#include <opaque_fragment>' });
} });
/* Ce stă pe punți: loc și întoarcere. La locurile de sus se adaugă câte un set. */
const PE_PUNTE = { barrel_03: [[-37.6, 7.3, 4.6, 0], [-38.4, 7.3, 5.4, 3.4], [21.5, 7.3, 4.8, 1.6]], old_tyre: [[-28.5, 7.28, 6.3, 6.8], [23, 7.3, 6, 1]], wooden_crate_01: [[-36.7, 7.3, 6, 8.5], [3.2, 9.4, 5.4, 2.1]] };
const LA_LOC = { plastic_crate_01: [.95, .02, -3.9, 1.2], lifebuoy: [-1.5, .28, -3.6, Math.PI / 2, .892] };

export function epava(K) {
  const { scena, tex, umbre, R } = K, pune = m => { m.layers.enable(STRAT.umbra); m.matrixAutoUpdate = false; m.updateMatrix(); scena.add(m); return m; };
  for (const p of R.epava.m) pune(new T.Mesh(forma(p), rugina(K, p.mat === 'carena' ? tex.carena : null)));
  /* salupa albă din filmare, legănată de valuri în fața epavei */
  const lac = lumineaza(new T.MeshPhysicalMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .3, clearcoat: .7, clearcoatRoughness: .12 }), umbre, { cheie: 'salupa', extra(s) { s.fragmentShader = inLoc(s.fragmentShader, { color_fragment: 'diffuseColor.rgb *= vColor.rgb * vColor.rgb;' }); } });
  const b = K.salupa = new T.Mesh(forma(R.salupa.m[0]), lac); b.layers.enable(STRAT.umbra); b.rotation.order = 'YXZ'; scena.add(b);
}
export function leagana(b, t) { b.position.set(-27, .1 + .35 * valLa(-27, 24, t), 24); b.rotation.set(.012 * Math.sin(.8 * t), 2.3, .022 * Math.sin(.63 * t + 1)); }

/* Butoaie, cauciucuri, lăzi și colaci: un singur material, câte o plasă repetată de fiecare fel. */
export function lucruri(K) {
  const { scena, umbre, R } = K, mat = K.matLucruri = lumineaza(new T.MeshStandardMaterial({ side: T.DoubleSide, map: K.tex.lucruri_d, normalMap: K.tex.lucruri_n, roughnessMap: K.tex.lucruri_a, metalnessMap: K.tex.lucruri_a, metalness: 1 }), umbre), o = new T.Object3D();
  const unde = { ...PE_PUNTE }; for (const [n, [x, y, z, ry, k]] of Object.entries(LA_LOC)) unde[n] = LOCURI.slice(1).map(({ loc: l }) => [l.x + x, l.y + y, l.z + z, ry, k]);
  K.formeLucruri = {}; for (const p of R.obiecte.m) { const g = K.formeLucruri[p.n] = forma(p); if (!/buoy/.test(p.n)) { g.computeBoundingBox(); const { min, max } = g.boundingBox; g.translate(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2); }
    if (!unde[p.n]) continue; const m = new T.InstancedMesh(g, mat, unde[p.n].length); unde[p.n].forEach(([x, y, z, ry, k = 1], i) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.layers.enable(STRAT.umbra); m.computeBoundingSphere(); if (K.A.mic) fara(m); scena.add(m); }
}
