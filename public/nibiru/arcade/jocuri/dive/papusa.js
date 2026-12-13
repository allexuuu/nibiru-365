/* Selly moale ca o păpușă: 15 puncte legate între ele, împinse de apă, de carenă și de mingile gonflabile; oasele se întorc după puncte. */
import { T, v3 } from './unelte.js';
import { valLa } from './marea.js';
const PAS = 1 / 120, GREU = 8.2, CRESTET = v3(0, .16, .02), cuat = () => new T.Quaternion();
const PUNCTE = ['Hips', 'Neck', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot'];
const BUST = [0, 1, 3, 6, 9, 12], LEGATURI = [[1, 2, 1], [2, 3, .4], [2, 6, .4], [3, 4, 1], [4, 5, 1], [6, 7, 1], [7, 8, 1], [9, 10, 1], [10, 11, 1], [12, 13, 1], [13, 14, 1]];
/* perechi care nu au voie să se apropie mai mult de atât */
const DEPARTE = [[3, 5, .3], [6, 8, .3], [9, 11, .38], [12, 14, .38], [10, 13, .12], [5, 0, .18], [8, 0, .18], [2, 10, .35], [2, 13, .35]];

export class Papusa {
  constructor(corp, iute, rotire, centru) {
    this.corp = corp; corp.afara.updateMatrixWorld(true); this.rep = PUNCTE.map(n => { const p = corp.repaus[corp.nr[n]].loc.clone(); return n === 'Head' ? p.add(CRESTET) : p; });
    this.p = PUNCTE.map(n => { const b = corp.os[n], p = v3().setFromMatrixPosition(b.matrixWorld); return n === 'Head' ? p.add(CRESTET.clone().applyQuaternion(b.getWorldQuaternion(cuat()).multiply(corp.repaus[corp.nr.Head].lume.clone().invert()))) : p; });
    this.v = this.p.map(p => v3().crossVectors(rotire, p.clone().sub(centru)).add(iute).multiplyScalar(PAS));   /* cât se mută într-un pas */
    this.bete = LEGATURI.map(([a, b, k]) => [a, b, this.#lung(a, b), k, false]); BUST.forEach((a, i) => BUST.slice(i + 1).forEach(b => this.bete.push([a, b, this.#lung(a, b), 1, false]))); for (const [a, b, l] of DEPARTE) this.bete.push([a, b, l, 1, true]);
    this.udat = this.p.map(() => false); this.mingi = []; this.rest = 0; this.t = 0; this.inainte = this.p.map(p => p.clone()); this.sprijin = this.#sprijin(this.rep).invert();
  }
  #lung(a, b) { return this.rep[a].distanceTo(this.rep[b]); }
  #sprijin(p) { const sus = v3().subVectors(p[1], p[0]).normalize(), lat = v3().subVectors(p[3], p[6]), fata = v3().crossVectors(lat, sus).normalize(); return cuat().setFromRotationMatrix(new T.Matrix4().makeBasis(lat.crossVectors(sus, fata), sus, fata)); }
  avant(v) { for (const x of this.v) x.addScaledVector(v, PAS); }
  centru(v = v3()) { return v.lerpVectors(this.p[0], this.p[1], .5); }
  get iuteala() { return this.v[0].length() / PAS; }
  #mica(t) {
    this.p.forEach((p, i) => {
      const v = this.v[i], apa = valLa(p.x, p.z, t), adanc = apa - p.y; let trage = -GREU, tine = .9995;
      if (adanc > 0) { if (!this.udat[i] && v.y / PAS < -4) { this.udat[i] = true; this.laApa?.(p, v.y / PAS); v.x *= .75; v.y *= -.32; v.z *= .9; p.add(v); return; } tine = .955; trage = Math.min(11, adanc * (i === 2 ? 46 : 30)) - 3.2; }
      v.multiplyScalar(tine); v.y += trage * PAS * PAS; p.add(v);
      if (p.z > 6 && p.z < 9.1 && p.y < 9 && p.y > -6 && Math.abs(p.x) < 60) { p.z = 9.1; v.z = Math.max(0, -.5 * v.z); }
      for (const m of this.mingi) { const d = v3().subVectors(p, m.loc), l = d.length(); if (l >= m.raza) continue; d.divideScalar(l); p.addScaledVector(d, m.raza - l); const spre = v.dot(d); if (spre < 0) { v.addScaledVector(d, -1.95 * spre); if (this.t > (m.liber || 0)) { m.liber = this.t + .35; this.laMinge?.(m); } } }
    });
    /* legăturile: de zece ori, câte puțin; viteza e ce a rămas după ele */
    const dinainte = this.inainte; this.p.forEach((p, i) => dinainte[i].subVectors(p, this.v[i]));
    for (let tura = 0; tura < 10; tura++) for (const [a, b, lung, tare, doarMinim] of this.bete) { const A = this.p[a], B = this.p[b], x = B.x - A.x, y = B.y - A.y, z = B.z - A.z, l = Math.sqrt(x * x + y * y + z * z) || 1e-4; if (doarMinim && l >= lung) continue; const k = .5 * tare * (l - lung) / l; A.x += x * k; A.y += y * k; A.z += z * k; B.x -= x * k; B.y -= y * k; B.z -= z * k; }
    this.p.forEach((p, i) => this.v[i].subVectors(p, dinainte[i]));
  }
  cadru(dt, t) { this.rest = Math.min(this.rest + dt, 12 * PAS); for (; this.rest >= PAS; this.rest -= PAS) { this.t += PAS; this.#mica(t); } this.#peOase(); }
  #peOase() {
    const D = {}, trup = this.#sprijin(this.p).multiply(this.sprijin), dupa = (a, b, baza) => { const era = v3().subVectors(this.rep[b], this.rep[a]).normalize().applyQuaternion(baza), este = v3().subVectors(this.p[b], this.p[a]).normalize(); return cuat().setFromUnitVectors(era, este).multiply(baza); };
    for (const n of ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'LeftShoulder', 'RightShoulder']) D[n] = trup; D.Head = trup.clone().slerp(dupa(1, 2, trup), .8);
    for (const [parte, brat, picior] of [['Left', 3, 9], ['Right', 6, 12]]) { const a = D[parte + 'Arm'] = dupa(brat, brat + 1, trup); D[parte + 'ForeArm'] = dupa(brat + 1, brat + 2, a); const c = D[parte + 'UpLeg'] = dupa(picior, picior + 1, trup); D[parte + 'Leg'] = dupa(picior + 1, picior + 2, c); }
    this.corp.urmeaza(D, this.p[0]);
  }
}
