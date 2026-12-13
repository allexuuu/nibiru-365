/* Scântei: artificii la final, praf la aterizare, sclipiri la monede. Un singur sistem, cu locuri refolosite. */
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { scantei } from './materiale.js';
const MAX = 600, c = new T.Color(), rnd = Math.random;
export class Scantei {
  #vii = Array.from({ length: MAX }, () => ({ viata: 0, trece: 1, trage: 0, marime: 0, vx: 0, vy: 0, vz: 0 })); #loc = new Float32Array(MAX * 3); #culoare = new Float32Array(MAX * 3); #marime = new Float32Array(MAX); #geo = new T.BufferGeometry(); #urm = 0; #cate = 0;
  constructor(lume) {
    this.#geo.setAttribute('position', new T.BufferAttribute(this.#loc, 3)).setAttribute('culoare', new T.BufferAttribute(this.#culoare, 3)).setAttribute('marime', new T.BufferAttribute(this.#marime, 1));
    this.nor = new T.Points(lume.tine(this.#geo), lume.tine(scantei())); this.nor.frustumCulled = false; this.nor.renderOrder = 8; this.nor.visible = false; lume.scena.add(this.nor);
  }
  arunca(x, y, z, culori, cate, iute, { sus = 0, trece = 1.2, trage = 9, marime = .22 } = {}) {
    for (let i = 0; i < cate; i++) {
      const k = this.#urm = (this.#urm + 1) % MAX, q = this.#vii[k]; if (q.viata > 0) continue; const unghi = rnd() * Math.PI * 2, v = iute * (.3 + rnd() * .7); this.#cate++;
      q.viata = 1; q.trece = trece * (.7 + rnd() * .6); q.trage = trage; q.marime = marime * (.5 + rnd()); q.vx = Math.cos(unghi) * v; q.vy = Math.sin(unghi) * v + sus; q.vz = (rnd() - .5) * v;
      this.#loc[k * 3] = x; this.#loc[k * 3 + 1] = y; this.#loc[k * 3 + 2] = z; c.set(culori[i % culori.length]).toArray(this.#culoare, k * 3);
    }
  }
  pas(dt) {
    this.nor.visible = this.#cate > 0; if (!this.#cate) return; const p = this.#loc;
    this.#vii.forEach((q, k) => {
      if (q.viata <= 0) return; q.viata -= q.trece * dt; if (q.viata <= 0) { this.#marime[k] = 0; this.#cate--; return; }
      q.vy -= q.trage * dt; p[k * 3] += q.vx * dt; p[k * 3 + 1] += q.vy * dt; p[k * 3 + 2] += q.vz * dt; this.#marime[k] = q.marime * Math.min(1, q.viata * 2);
    });
    for (const n in this.#geo.attributes) this.#geo.attributes[n].needsUpdate = true;
  }
}
