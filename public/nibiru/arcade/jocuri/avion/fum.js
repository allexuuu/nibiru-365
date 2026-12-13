/* Aburul: dâra motoarelor, fumul când avionul e lovit și pufurile de la ciocniri. Același nor din poză, mic și colorat. */
import { AER } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { lin, sansa, telefon, TURA } from './nuante.js';

export function facFum(nuanta, atlas) {
  const N = telefon ? 90 : 170, plan = new T.PlaneGeometry(1, 1), aCul = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(T.DynamicDrawUsage), aFel = new T.InstancedBufferAttribute(new Float32Array(N), 1).setUsage(T.DynamicDrawUsage); plan.setAttribute('aCul', aCul); plan.setAttribute('aFel', aFel);
  const im = new T.InstancedMesh(plan, nuanta('attribute vec4 aCul;attribute float aFel;varying vec4 vCul;varying vec2 vUv;void main(){vUv=vec2((uv.x+mod(aFel,2.))*.5,(uv.y+floor(aFel*.5))*.5);vCul=aCul;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', 'varying vec4 vCul;varying vec2 vUv;uniform sampler2D uNori;void main(){vec4 n=texture2D(uNori,vUv);vec2 p=fract(vUv*2.)-.5;float a=(.35+.65*n.a)*vCul.a*smoothstep(.5,.08,length(p));if(a<.004)discard;gl_FragColor=vec4(vCul.rgb*(.72+.34*n.r),a);}', { ...AER, u: { uNori: { value: atlas } } }), N);
  im.frustumCulled = false; im.renderOrder = 6; im.count = 0;
  const L = Array.from({ length: N }, () => ({ t: 1, viata: 0 })), m = new T.Matrix4(), q = new T.Quaternion(), ax = new T.Vector3(0, 0, 1), p = new T.Vector3(), s = new T.Vector3(), c = new T.Color(); let urm = 0;
  return {
    im, goleste() { for (const x of L) x.viata = 0; im.count = 0; },
    sufla(x, y, z, culoare, { mare = .6, creste = 1.5, viata = .8, a = .5, vx = 0, vy = 0, vz = 20 } = {}) { c.set(culoare); Object.assign(L[urm = (urm + 1) % N], { x, y, z, r: c.r, g: c.g, b: c.b, s: mare, creste, viata, a, vx, vy, vz, t: 0, rot: sansa(TURA), vr: sansa(-1, 1), fel: urm % 4 }); },
    puf(x, y, z, culoare, n = 8, mare = 1.4) { for (let i = 0; i < n; i++) this.sufla(x + sansa(-.6, .6), y + sansa(-.6, .6), z + sansa(-.5, .5), culoare, { mare: mare * sansa(.6, 1.2), creste: 3, viata: sansa(.5, 1), a: .7, vx: sansa(-7, 7), vy: sansa(-6, 6), vz: sansa(2, 12) }); },
    pas(dt) {
      let n = 0; for (const x of L) { if (x.t >= x.viata) continue; x.t += dt; const k = x.t / x.viata; if (k >= 1 || x.z > 9) { x.t = x.viata; continue; } x.x += x.vx * dt; x.y += x.vy * dt; x.z += x.vz * dt; x.s += x.creste * dt; x.rot += x.vr * dt; im.setMatrixAt(n, m.compose(p.set(x.x, x.y, x.z), q.setFromAxisAngle(ax, x.rot), s.set(x.s * 1.4, x.s, 1))); aCul.setXYZW(n, x.r, x.g, x.b, x.a * lin(0, .08, k) * lin(1, .2, k)); aFel.setX(n, x.fel); n++; }
      im.count = n; im.instanceMatrix.needsUpdate = aCul.needsUpdate = aFel.needsUpdate = true;
    },
  };
}
