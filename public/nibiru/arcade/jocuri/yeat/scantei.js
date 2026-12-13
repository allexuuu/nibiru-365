/* Scânteile din litere (strâns, spart, lovit) și bancnotele care zboară din portbagaj. Ambele sunt liste fixe, refolosite. */
import { LUMINA } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { sansa, telefon, TURA } from './nuante.js';
import { SOL } from './randare.js';

export function facScantei(nuanta, oglinda, U) {
  const N = telefon ? 700 : 1400, geo = new T.BufferGeometry(), at = (nume, n) => { const a = new T.BufferAttribute(new Float32Array(N * n), n).setUsage(T.DynamicDrawUsage); geo.setAttribute(nume, a); return a; };
  const loc = at('position', 3), fuga = at('aFuga', 3), cul = at('aCul', 3), date = at('aDate', 4), marime = { value: 800 }, c = new T.Color(); let urm = 0;
  const p = new T.Points(geo, nuanta(/* glsl */`
attribute vec3 aFuga,aCul;attribute vec4 aDate;uniform float uMarime;varying vec3 vCul;varying float vNr;
void main(){float t=uTimp-aDate.x,k=t/aDate.y;
  if(aDate.y<=0.||k<0.||k>1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
  vec4 v=viewMatrix*vec4(position+aFuga*(1.-exp(-t*1.6))/1.6-vec3(0.,1.5*t*t,0.),1.);gl_Position=projectionMatrix*v;
  gl_PointSize=min(90.,aDate.z*uMarime*(1.-k*.4)/max(.5,-v.z));vCul=aCul*(1.-k*k);vNr=mod(floor(aDate.w+floor(t*9.)*7.),256.);}`, /* glsl */`
varying vec3 vCul;varying float vNr;
void main(){vec2 q=vec2(gl_PointCoord.x,1.-gl_PointCoord.y);float a=texture2D(uLitere,(vec2(mod(vNr,16.),15.-floor(vNr/16.))+q*.86+.07)/16.).r;if(a<.05)discard;gl_FragColor=vec4(vCul*a,1.);}`, { ...LUMINA, u: { uMarime: marime } }));
  p.frustumCulled = false; p.renderOrder = 8; oglinda.ascunse.push(p);
  return {
    p, marime,
    arunca(x, y, z, n, culoare, { iute = 8, mare = .5, tine: viata = .9, spate = 0 } = {}) {
      c.set(culoare);
      while (n-- > 0) { const i = urm = (urm + 1) % N, a = sansa(TURA), b = Math.acos(sansa(-1, 1)), v = iute * sansa(.3, 1), s = Math.sin(b) * v; loc.setXYZ(i, x + sansa(-.3, .3), y + sansa(-.3, .3), z + sansa(-.3, .3)); fuga.setXYZ(i, s * Math.cos(a), Math.cos(b) * v, s * Math.sin(a) + spate); cul.setXYZ(i, c.r * 1.6, c.g * 1.6, c.b * 1.6); date.setXYZW(i, U.uTimp.value, viata * sansa(.6, 1.2), mare * sansa(.6, 1.3), sansa(256) | 0); }
      loc.needsUpdate = fuga.needsUpdate = cul.needsUpdate = date.needsUpdate = true;
    },
  };
}

export function facBancnote(material) {
  const N = telefon ? 70 : 120, geo = new T.PlaneGeometry(.46, .2, 4, 1), poz = geo.attributes.position; for (let i = 0; i < poz.count; i++) poz.setZ(i, Math.sin(poz.getX(i) * 9) * .03);
  const im = new T.InstancedMesh(geo, material, N), L = Array.from({ length: N }, () => ({ t: 99, r: [0, 0, 0], w: [0, 0, 0] })), m = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion(), p = new T.Vector3(), unu = new T.Vector3(1, 1, 1); im.frustumCulled = false; im.count = 0; let urm = 0;
  return {
    im, maxim: N, goleste() { for (const b of L) b.t = 99; im.count = 0; },
    arunca(dinPortbagaj, viteza, n = 1, tare = 1) {
      while (n-- > 0) { const b = L[urm = (urm + 1) % N]; p.set(sansa(-.7, .7), sansa(.85, 1.15), 2.7); dinPortbagaj(p); b.x = p.x; b.y = p.y; b.z = p.z; b.vx = sansa(-2, 2) * tare; b.vy = sansa(-.2, 2.2) * tare; b.vz = sansa(4, 11) + viteza * .03; b.t = 0; for (let k = 0; k < 3; k++) { b.r[k] = sansa(TURA); b.w[k] = k < 2 ? sansa(-9, 9) : sansa(-5, 5); } }
    },
    pas(dt, camZ) {
      let n = 0;
      for (const b of L) {
        if (b.t > 4) continue; b.t += dt; b.vy = (b.vy - 3.4 * dt) * (1 - .6 * dt); b.x += (b.vx + Math.sin(b.t * 5 + b.r[0]) * 1.4) * dt; b.y += b.vy * dt; b.z += b.vz * dt; for (let k = 0; k < 3; k++) b.r[k] += b.w[k] * dt;
        if (b.z > camZ + 1 || b.y < SOL + .1) { b.t = 99; continue; } im.setMatrixAt(n++, m.compose(p.set(b.x, b.y, b.z), q.setFromEuler(e.set(b.r[0], b.r[1], b.r[2])), unu));
      }
      im.count = n; im.instanceMatrix.needsUpdate = true;
    },
  };
}
