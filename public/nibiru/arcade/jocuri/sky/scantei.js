/* Particulele: foc (puncte care luminează) și fum (pufuri de nor). Fiecare efect e o rețetă cu nume; câte sunt se spune la chemare. */
import { AER } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { intre } from '../../nucleu/dom.js';

/* c = culoarea · iute = viteza împrăștierii · mare = mărimea · viata = secunde · g = cât cade · creste = fum care se umflă și se oprește în aer · vy = împins pe verticală */
const FOC = {
  pornire: { c: [3, .8, 1.6], iute: 7, mare: .14, viata: .5, g: 14 },
  jet: { c: [.8, .24, .34], iute: 1.1, mare: .62, viata: .34, vy: -5 },
  jetNova: { c: [.85, .12, .5], iute: 1.1, mare: .62, viata: .34, vy: -5 },
  scantei: { c: [2.6, .9, 1.4], iute: 3, mare: .1, viata: .7, vy: -4, g: 3 },
  sarit: { c: [1.6, 1.1, 1.4], iute: 5, mare: .16, viata: .5, g: 6 },
  stea: { c: [2, 1.4, .4], iute: 3, mare: .12, viata: .4 },
  minge: { c: [2.4, .4, 1.2], iute: 6, mare: .18, viata: .7, g: 2 },
  inel: { c: [2.6, .5, 1.6], iute: 8, mare: .2, viata: .9, g: 6 },
  spart: { c: [2.4, .7, .3], iute: 9, mare: .25, viata: .9, g: 6 },
  norSpart: { c: [1.2, 1.5, 3], iute: 8, mare: .2, viata: .6, g: 6 },
  trasnit: { c: [1.2, 1.5, 3], iute: 8, mare: .2, viata: .8, g: 6 },
  lovit: { c: [3, .9, .3], iute: 8, mare: .2, viata: .8, g: 6 },
  avion: { c: [1.6, 1.05, .25], iute: .8, mare: .3, viata: .6 },
  avionPrins: { c: [2.6, 1.8, .4], iute: 9, mare: .22, viata: 1, g: 6 },
  record: { c: [2.6, 1.8, .4], iute: 10, mare: .2, viata: 1.2, g: 6 },
  meteorit: { c: [2.2, .7, .18], iute: 1.2, mare: .34, viata: .5, g: -2 },
};
const FUM = {
  pornire: { c: [.92, .88, .91], iute: 6, mare: 1.2, viata: 1.5, g: -.4, creste: 2.2 },
  desprins: { c: [.95, .9, .93], iute: 9, mare: 1.8, viata: 1.8, g: -.3, creste: 2.4 },
  sarit: { c: [1, 1, 1], iute: 2, mare: .5, viata: .7, creste: 1.6 },
  jet: { c: [1, .95, .97], iute: .8, mare: .75, viata: 1.3, vy: -2, creste: 2 },
};

/* Un număr pe secundă devine un număr întreg pe cadru, corect în medie oricât de scurt ar fi cadrul. */
export const peCadru = (peSecunda, dt) => { const n = peSecunda * dt; return Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); };

const VARF = 'attribute vec4 ton; attribute float mare; varying vec4 t; varying float rasucit; uniform float inalt; void main(){ t = ton; rasucit = position.x * 3.; vec4 q = modelViewMatrix * vec4(position, 1.); gl_PointSize = min(inalt * .16, mare * inalt * 1.45 / max(.5, -q.z)); gl_Position = projectionMatrix * q; }';
const PUNCT = 'varying vec4 t; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(t.rgb * pow(max(0., 1. - d), 2.2) * t.a, 1.); }';
const PUF = `varying vec4 t; varying float rasucit; uniform sampler2D puf; void main(){ float s = sin(rasucit), c = cos(rasucit); vec4 p = texture2D(puf, mat2(c, -s, s, c) * (gl_PointCoord - .5) + .5); gl_FragColor = vec4(p.rgb * t.rgb, p.a * t.a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

function norDePuncte(scena, cate, retete, puf) {
  const loc = new Float32Array(cate * 3).fill(1e6), ton = new Float32Array(cate * 4), mare = new Float32Array(cate), vit = new Float32Array(cate * 3), ramas = new Float32Array(cate), viata = new Float32Array(cate), baza = new Float32Array(cate), g = new Float32Array(cate), creste = new Float32Array(cate);
  const geo = new T.BufferGeometry(), atr = { position: [loc, 3], ton: [ton, 4], mare: [mare, 1] }; for (const n in atr) geo.setAttribute(n, new T.BufferAttribute(...atr[n]).setUsage(T.DynamicDrawUsage));
  const u = { inalt: { value: 900 }, puf: { value: puf ?? null } }, o = new T.Points(geo, new T.ShaderMaterial({ ...AER, blending: puf ? T.NormalBlending : T.AdditiveBlending, uniforms: u, vertexShader: VARF, fragmentShader: puf ? PUF : PUNCT }));
  o.frustumCulled = false; scena.add(o); let urm = 0;
  return {
    u, o,
    arunca(nume, x, y, z, n) {
      const r = retete[nume];
      for (; n > 0; n--) {
        const i = urm, k = i * 3, a = Math.random() * 6.283, b = Math.random() * 2 - 1, lat = Math.sqrt(1 - b * b), v = r.iute * intre(.25, 1); urm = (urm + 1) % cate;
        loc[k] = x + intre(-.1, .1); loc[k + 1] = y + intre(-.1, .1); loc[k + 2] = z;
        vit[k] = Math.cos(a) * lat * v; vit[k + 1] = b * v + (r.vy ?? 0); vit[k + 2] = Math.sin(a) * lat * v * .5;
        ton[i * 4] = r.c[0]; ton[i * 4 + 1] = r.c[1]; ton[i * 4 + 2] = r.c[2]; ton[i * 4 + 3] = 1;
        ramas[i] = viata[i] = r.viata * intre(.5, 1.2); baza[i] = r.mare * intre(.5, 1.2); g[i] = r.g ?? 0; creste[i] = r.creste ?? 0;
      }
    },
    pas(dt, tarie) {
      const frana = Math.exp(-dt * 2.2);
      for (let i = 0; i < cate; i++) {
        if (ramas[i] <= 0) continue; const k = i * 3; ramas[i] -= dt; if (ramas[i] <= 0) { loc[k + 1] = 1e6; continue; }
        loc[k] += vit[k] * dt; loc[k + 1] += vit[k + 1] * dt; loc[k + 2] += vit[k + 2] * dt; vit[k + 1] -= g[i] * dt;
        const r = ramas[i] / viata[i], c = creste[i]; if (c) { vit[k] *= frana; vit[k + 1] *= frana; }
        mare[i] = baza[i] * (1 + c * (1 - r)); ton[i * 4 + 3] = tarie * (c ? Math.min(1, r * 1.4) * Math.min(1, (1 - r) * 12) : Math.min(1, r * 2));
      }
      for (const n in atr) geo.attributes[n].needsUpdate = true;
    },
  };
}

export function faScantei(scena, puf, telefon) {
  const foc = norDePuncte(scena, telefon ? 420 : 700, FOC), fum = norDePuncte(scena, telefon ? 120 : 220, FUM, puf);
  return { foc, fum, marime(pixeli) { foc.u.inalt.value = fum.u.inalt.value = pixeli; } };
}
