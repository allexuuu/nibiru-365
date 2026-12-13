/* Astronautul: modelul primește aici un schelet cu 9 oase (n-are unul al lui), apoi se mișcă din formule, după cum urcă, cade, sare sau zboară în BOOST. */
import { LUMINA, zar, varf } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { lerp, limita } from '../../nucleu/dom.js';
import { cuContur } from './resurse.js';

const { smoothstep } = T.MathUtils;
export const INALTIME = 2.8;
/* os: [de cine ține, x, y, z] în spațiul modelului (înalt de 1, cu zero la mijloc) */
const OASE = {
  bazin: [null, 0, -.06, -.04], trunchi: ['bazin', 0, 0, -.04], cap: ['trunchi', 0, .25, -.03],
  coapsaS: ['bazin', .095, -.06, -.04], gambaS: ['coapsaS', .105, -.27, -.04], talpaS: ['gambaS', .115, -.42, -.07],
  coapsaD: ['bazin', -.095, -.06, -.04], gambaD: ['coapsaD', -.105, -.27, -.04], talpaD: ['gambaD', -.115, -.42, -.07],
};
const NUME = Object.keys(OASE);

/* Cât trage fiecare os de un punct al corpului. Trecerile sunt line, ca pielea să nu se rupă la genunchi și la gât. */
function greutati(x, y) {
  const picioare = 1 - smoothstep(y, -.125, -.045), sus = smoothstep(y, -.045, .03), cap = Math.abs(x) < .165 || y > .33 ? smoothstep(y, .25, .295) : 0;
  const gamba = 1 - smoothstep(y, -.31, -.23), talpa = 1 - smoothstep(y, -.44, -.395), stang = smoothstep(x, -.014, .014);
  const picior = k => [k * (1 - gamba), k * gamba * (1 - talpa), k * gamba * talpa];
  return [Math.max(0, 1 - sus - picioare), sus * (1 - cap), sus * cap, ...picior(picioare * stang), ...picior(picioare * (1 - stang))];
}

function corp(model) {
  let m; model.updateMatrixWorld(true); model.traverse(o => { if (o.isMesh) m = o; });
  const sursa = m.geometry, n = sursa.attributes.position.count, loc = new Float32Array(n * 3), uv = new Float32Array(n * 2), os = new Uint16Array(n * 4), trage = new Float32Array(n * 4), p = new T.Vector3(), grup = new Uint32Array(n), dupa = new Map();
  for (let i = 0; i < n; i++) {
    p.fromBufferAttribute(sursa.attributes.position, i).applyMatrix4(m.matrixWorld).toArray(loc, i * 3); uv[i * 2] = sursa.attributes.uv.getX(i); uv[i * 2 + 1] = sursa.attributes.uv.getY(i);
    const tari = greutati(p.x, p.y).map((g, k) => [g, k]).sort((a, b) => b[0] - a[0]).slice(0, 4), suma = tari.reduce((s, q) => s + q[0], 0) || 1;
    tari.forEach(([g, k], j) => { os[i * 4 + j] = k; trage[i * 4 + j] = g / suma; });
    const cheie = [p.x, p.y, p.z].map(v => Math.round(v * 4000)).join(); if (!dupa.has(cheie)) dupa.set(cheie, dupa.size); grup[i] = dupa.get(cheie);
  }
  /* Normalele se adună pe puncte suprapuse: modelul e tăiat la cusăturile pozei și altfel s-ar vedea muchii. */
  const suma = Array.from({ length: dupa.size }, () => new T.Vector3()), ix = sursa.index, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < ix.count; i += 3) { const [q, r, s] = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; a.fromArray(loc, q * 3); b.fromArray(loc, r * 3).sub(a); c.fromArray(loc, s * 3).sub(a); b.cross(c); for (const v of [q, r, s]) suma[grup[v]].add(b); }
  suma.forEach(v => v.lengthSq() ? v.normalize() : v.set(0, 0, 1)); const normale = new Float32Array(n * 3); for (let i = 0; i < n; i++) suma[grup[i]].toArray(normale, i * 3);
  const g = new T.BufferGeometry(); for (const [nume, v, k] of [['position', loc, 3], ['normal', normale, 3], ['uv', uv, 2], ['skinIndex', os, 4], ['skinWeight', trage, 4]]) g.setAttribute(nume, new T.BufferAttribute(v, k));
  return g.setIndex(ix);
}

const FLACARA = `varying vec2 q; varying vec3 n, v; uniform float ceas, tarie; uniform vec3 culoare;
${zar('zar', 127.1, 311.7, 43758.5)}
float val(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(zar(i), zar(i + vec2(1, 0)), f.x), mix(zar(i + vec2(0, 1)), zar(i + 1.), f.x), f.y); }
void main(){ float y = 1. - q.y, joc = val(vec2(q.x * 9., y * 4. - ceas * 9.)) * .6 + val(vec2(q.x * 18., y * 9. - ceas * 17.)) * .4; float a = smoothstep(1., 0., y + joc * .4) * pow(abs(dot(normalize(n), normalize(v))), 1.6) * tarie; gl_FragColor = vec4(mix(culoare, vec3(1., .95, .9), smoothstep(.45, 0., y)) * a * 2.6, 1.); }`;

export function faAstronaut(res) {
  const { tex } = res, contur = new T.Color(.12, .16, .24);
  const mat = cuContur(new T.MeshStandardMaterial({ map: tex.astro_d, roughnessMap: tex.astro_r, metalnessMap: tex.astro_r, roughness: 1, metalness: 1, normalMap: tex.astro_n, normalScale: new T.Vector2(.55, .55), envMapIntensity: 1.15 }), contur, 2.4);
  const piele = new T.SkinnedMesh(corp(res.modele.astro), mat), os = {}; piele.frustumCulled = false;
  for (const [n, [tata, x, y, z]] of Object.entries(OASE)) { const b = new T.Bone(), [, tx, ty, tz] = OASE[tata] ?? [0, 0, 0, 0]; b.position.set(x - tx, y - ty, z - tz); (tata ? os[tata] : piele).add(b); os[n] = b; }
  piele.updateMatrixWorld(true); piele.bind(new T.Skeleton(NUME.map(n => os[n])));

  /* Abțibildul de pe mingea din piept: un petic rotund, îndoit după minge. */
  const R = .1035, petic = new T.RingGeometry(1e-4, 1, 40, 10), p = petic.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) * R * .72, y = p.getY(i) * R * .72; p.setXYZ(i, x, y, Math.sqrt(R * R - x * x - y * y)); } petic.computeVertexNormals();
  const semn = new T.Mesh(petic, new T.MeshStandardMaterial({ map: tex.sticker, roughness: .22 })); semn.position.set(-.0046, .1404, .1795); os.trunchi.add(semn);

  const u = { ceas: { value: 0 }, tarie: { value: 0 }, culoare: { value: new T.Color(1, .25, .6) } };
  const focMat = new T.ShaderMaterial({ ...LUMINA, side: T.DoubleSide, uniforms: u, vertexShader: varf({ duce: { 'vec2 q': 'uv', 'vec3 n': 'normalMatrix * normal', 'vec3 v': 'ochi.xyz' } }), fragmentShader: FLACARA }), focGeo = new T.CylinderGeometry(.035, .012, .55, 20, 10, true);
  const flacari = [os.talpaS, os.talpaD].map(t => { const f = new T.Mesh(focGeo, focMat); f.position.y = -.34; t.add(f); return f; });

  const om = new T.Group(), radacina = new T.Group(); piele.scale.setScalar(INALTIME); om.add(piele); radacina.add(om);
  const s = { ghemuit: 0, tumba: 0, aplecat: 0, urca: 0, foc: 0 }, roteste = (n, x, y = 0, z = 0) => os[n].rotation.set(x, y, z), apropie = (k, spre, viteza, dt) => { s[k] = lerp(s[k], spre, 1 - Math.exp(-dt * viteza)); };
  return {
    o: radacina, contur, s,
    sari(tumba) { s.ghemuit = 1; if (tumba && !s.tumba) s.tumba = 1e-4; },
    /* poza: zboara, vx, vy, priveste (cât ridică ochii), rotire, rostogol, foc */
    pas(dt, ceas, poza) {
      const z = poza.zboara ? 1 : 0; s.ghemuit *= Math.exp(-dt * 6.5);
      apropie('urca', limita(poza.vy / 14, -1, 1), 8, dt); apropie('aplecat', limita(poza.vx / 10, -1, 1), 9, dt); apropie('foc', poza.foc, 10, dt);
      if (s.tumba && (s.tumba += dt / .62) >= 1) s.tumba = 0;
      const sus = z * Math.max(0, s.urca), jos = z * Math.max(0, -s.urca), g = s.ghemuit, f = s.foc, da = Math.sin(ceas * 9) * (.12 + jos * .4) * (1 - f) * z, respira = Math.sin(ceas * 2.2);
      roteste('coapsaS', -.18 * sus - .75 * jos - 1.15 * g + da, 0, .06 + .22 * jos); roteste('coapsaD', .12 * sus - .45 * jos - g - da, 0, -.06 - .22 * jos);
      roteste('gambaS', .25 * sus + .95 * jos + 1.5 * g); roteste('gambaD', .4 * sus + .75 * jos + 1.4 * g); roteste('talpaS', .5 * sus + .2 * jos); roteste('talpaD', .5 * sus + .2 * jos);
      roteste('trunchi', .018 * respira - .16 * sus + .2 * jos + .25 * g, s.aplecat * .15, -s.aplecat * .06);
      roteste('cap', -.22 * sus + .28 * jos - poza.priveste, s.aplecat * .35 + (z ? 0 : Math.sin(ceas * .7) * .25));
      os.bazin.position.y = z ? -.06 : -.06 + respira * .003 - g * .12;
      om.rotation.set((z ? -.12 + .22 * sus - .25 * jos : 0) - smoothstep(s.tumba, 0, 1) * 6.283, s.aplecat * .75 + (z ? Math.sin(ceas * .9) * .12 : 0) + poza.rotire, -s.aplecat * .5 + poza.rostogol);
      u.ceas.value = ceas; u.tarie.value = f * (.85 + .15 * Math.sin(ceas * 60));
      for (const x of flacari) { x.visible = f > .02; x.scale.set(1 + f * .8, .4 + f * 1.1, 1 + f * .8); x.position.y = -.07 - .275 * x.scale.y; }
    },
  };
}
