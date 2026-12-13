/* Fumul suflat de față: pernuțe rotunde, desenate de la cea mai îndepărtată la cea mai apropiată. */
import { AER_DUBLU } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { amesteca, lin, tine, sansa, panza, telefon, TURA } from './nuante.js';

const N = telefon ? 90 : 150;
function pernuta() {
  const n = 64, v = Float32Array.from({ length: n * n }, Math.random), la = (x, y) => v[(y % n + n) % n * n + (x % n + n) % n];
  const neted = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let p = x - i, q = y - j; p *= p * (3 - 2 * p); q *= q * (3 - 2 * q); return amesteca(amesteca(la(i, j), la(i + 1, j), p), amesteca(la(i, j + 1), la(i + 1, j + 1), p), q); };
  return panza(256, 256, g => {
    const d = g.createImageData(256, 256);
    for (let y = 0, k = 0; y < 256; y++) for (let x = 0; x < 256; x++, k += 4) { const r = Math.hypot(x - 128, y - 128) / 128; let s = 0; for (let o = 0, tare = .5, pas = 1 / 34; o < 5; o++, tare /= 2, pas *= 2) s += tare * neted(x * pas + o * 7, y * pas + o * 13); const a = tine((1 - r * 1.02) * 1.35 + (s - .5) * 1.5); d.data[k] = 255 * s; d.data[k + 3] = 255 * tine(a * a * (3 - 2 * a) * lin(1, .8, r)); }
    g.putImageData(d, 0, 0);
  });
}
export function facFum(nuanta, oglinda) {
  const tex = new T.CanvasTexture(pernuta()), plan = new T.PlaneGeometry(1, 1), tarie = new T.InstancedBufferAttribute(new Float32Array(N), 1).setUsage(T.DynamicDrawUsage); tex.premultiplyAlpha = false; plan.setAttribute('aTarie', tarie);
  const im = new T.InstancedMesh(plan, nuanta('attribute float aTarie;varying vec2 vUv,vLoc;varying float vTarie;void main(){vUv=uv;vTarie=aTarie;vec4 w=instanceMatrix*vec4(position,1.);vLoc=w.xy;gl_Position=projectionMatrix*viewMatrix*w;}', /* glsl */`
uniform sampler2D uNor;varying vec2 vUv,vLoc;varying float vTarie;
void main(){vec4 n=texture2D(uNor,vUv);float a=n.a*vTarie;if(a<.004)discard;
  vec2 cod=ploaie(vLoc/.62,5.,uTimp);vec3 c=mix(vec3(.015,.05,.03),vec3(.26,.40,.32),smoothstep(.2,.75,n.r+(vUv.y-.5)*.5));
  gl_FragColor=vec4(c+uCul*cod.x*1.1*smoothstep(.1,.6,n.a)+vec3(.8)*cod.y*.4,a*.72);}`, { ...AER_DUBLU, u: { uNor: { value: tex } } }), N);
  im.frustumCulled = false; im.renderOrder = 6; im.count = 0; oglinda.ascunse.push(im);
  const vii = [], liberi = Array.from({ length: N }, () => ({})), m = new T.Matrix4(), q = new T.Quaternion(), ax = new T.Vector3(0, 0, 1), p = new T.Vector3(), s = new T.Vector3();
  /* Când nu mai e loc, dispare un norișor de decor; jetul nu se taie niciodată. */
  function ia() { let x = liberi.pop(); if (!x) { const i = vii.findIndex(v => !v.jet); if (i < 0) return null; x = vii.splice(i, 1)[0]; } x.t = 0; x.rot = sansa(TURA); x.vr = sansa(-.5, .5); vii.push(x); return x; }
  return {
    im, vii, goleste() { liberi.push(...vii); vii.length = 0; im.count = 0; },
    jet(g, tx, ty) { const x = ia(); if (x) Object.assign(x, { jet: true, x0: g.x, y0: g.y, z0: g.z, x: g.x, y: g.y, z: g.z, tx, ty, drum: 1.75, apoi: sansa(11, 16), vx: sansa(-1, 1), vy: sansa(-.4, .8), s: 9, s1: sansa(4, 6), viata: 3.2, a: .62 }); },
    norisor(g) { const x = ia(); if (x) Object.assign(x, { jet: false, x: g.x, y: g.y, z: g.z, vx: sansa(-3, 3), vy: sansa(1, 4), vz: sansa(8, 16), creste: 7, s: 4, viata: 3.4, a: .22 }); },
    pas(dt) {
      for (let i = vii.length; i--;) {
        const x = vii[i]; x.t += dt; if (x.t > x.viata || x.z > 14) { liberi.push(x); vii.splice(i, 1); continue; } x.rot += x.vr * dt;
        if (!x.jet) { x.x += x.vx * dt; x.y += x.vy * dt; x.z += x.vz * dt; x.s += x.creste * dt; continue; }
        const k = tine(x.t / x.drum), e = k * k * (1.6 - .6 * k), dupa = Math.max(0, x.t - x.drum);
        x.x = amesteca(x.x0, x.tx, e) + Math.sin(x.t * 2 + x.rot) * .8 * k + x.vx * dupa; x.y = amesteca(x.y0, x.ty, lin(0, 1, k)) + Math.cos(x.t * 1.7 + x.rot) * .6 * k + x.vy * dupa; x.z = dupa ? -3 + dupa * x.apoi : amesteca(x.z0, -3, k); x.s = amesteca(9, x.s1, e);
      }
      vii.sort((a, b) => a.z - b.z);
      for (let i = 0; i < vii.length; i++) { const x = vii[i], k = x.t / x.viata; im.setMatrixAt(i, m.compose(p.set(x.x, x.y, x.z), q.setFromAxisAngle(ax, x.rot), s.set(x.s, x.s, 1))); tarie.setX(i, x.a * lin(0, .12, k) * lin(1, .75, k) * (x.jet ? lin(6.5, -1, x.z) : 1)); }
      im.count = vii.length; im.instanceMatrix.needsUpdate = tarie.needsUpdate = true;
    },
  };
}
