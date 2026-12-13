/* Începutul: Selly în apartament, descinderea mascaților și fuga pe scări până în stradă. Tot aici e și cadrul din meniu. */
import { T } from '../../nucleu/lume3d.js';
import { BLOC_Z, spre, neted } from './date.js';
const la = (x, y, z) => new T.Vector3(x, y, BLOC_Z + z), FUGA = [[-6.4, 3.3, 7.7], [-6.2, 3.3, 5.6], [-6.05, 3.3, 4], [-5.6, 3.3, 3.15], [-3.6, 3.3, 3.05], [-1.9, 3.3, 3.1], [-.95, 3.3, 3.25], [-.72, 3.3, 3.85], [-.72, 1.95, 6.2], [-.55, 1.95, 6.9], [.55, 1.95, 6.9], [.72, 1.95, 6.2], [.72, .6, 3.8], [.35, .6, 2.85], [0, .6, 2.42], [0, 0, 1.6], [0, 0, .2], [0, 0, -2.5], [0, 0, -6]], DUPA = [[-6.1, 3.3, 11.5], [-6.15, 3.3, 10.1], [-6.3, 3.3, 8.6], ...FUGA.slice(1, 17)];
const drum = l => { const c = new T.CatmullRomCurve3(l.map(p => la(...p)), false, 'centripetal', .5); c.arcLengthDivisions = 400; return c; };
/* la câți metri de la începutul drumului e cel mai aproape un punct dat */
const metri = (c, p) => { const t = la(...p), L = c.getLength(); let bun = 0, min = Infinity; for (let i = 0; i <= 400; i++) { const d = c.getPointAt(i / 400).distanceToSquared(t); if (d < min) { min = d; bun = i / 400 * L; } } return bun; };
export class Intro {
  constructor(P, camera, lumina, ev) { Object.assign(this, { P, camera, lumina, ev }); this.A = drum(FUGA); this.B = drum(DUPA); this.LA = this.A.getLength(); this.LB = this.B.getLength(); [this.hol, this.palier, this.scara, this.parter, this.usa, this.afara] = [3, 6, 7, 12, 16, 17].map(i => metri(this.A, FUGA[i])); this.p = new T.Vector3(); this.t3 = new T.Vector3(); this.tinta = new T.Vector3(); this.yaw = 0; this.veche = [lumina.color.clone(), lumina.distance]; }
  #bec(p) { const l = this.lumina; l.color.set('#ffd7a6'); l.intensity = 34; l.distance = 11; l.position.set(p.x, p.y + 2.3, p.z); }
  stingeBec() { const l = this.lumina; l.color.copy(this.veche[0]); l.distance = this.veche[1]; l.intensity = 0; l.position.y = -500; }
  #usi(b, dt) { const u = b?.usi; if (!u) return; for (const [g, cat, da] of [[u.balcon[0], -1.9, true], [u.balcon[1], 1.9, true], [u.apartament, -1.75, this.u > this.hol + 1.2], [u.bloc, 1.55, this.u > this.parter + 1.6]]) { if (dt === null) g.rotation.y = 0; else if (da) g.rotation.y += (cat - g.rotation.y) * spre(9, dt); } }
  meniu(b, t) { const { selly } = this.P, c = this.camera.cam, inalt = c.aspect < 1; this.A.getPointAt(0, this.p); this.yaw = Math.atan2(-2.45, 3.35) * .8; selly.g.position.copy(this.p); selly.g.rotation.set(0, this.yaw, 0); this.ascunde(); this.#usi(b, null); this.#bec(this.p); c.position.copy(la(-3.95, 4.75 + Math.sin(t * .3) * .03, 4.35)); c.lookAt(la(-6.55, inalt ? 3.95 : 4.3, 8.3)); this.camera.unghi(inalt ? 72 : 58); }
  porneste(b) { this.t = this.u = 0; this.tipat = false; this.cadru = -1; this.urma = this.P.mascati.map(() => 0); this.#usi(b, null); this.ascunde(); for (const m of this.P.mascati) m.acum = ''; }
  sari() { if (this.t <= .3) return; this.u = Math.max(this.u, this.afara - .5); this.t = Math.max(this.t, 3); this.urma = this.urma.map((_, i) => this.LB - i * .9 - .01); }
  /* Adevărat când Selly a ajuns în stradă. */
  pas(b, dt) {
    const { A, B, p, t3, tinta } = this, { selly, mascati } = this.P, c = this.camera.cam, inalt = c.aspect < 1, t = this.t += dt, pornit = t > .5; if (t > .05 && !this.tipat) { this.tipat = true; this.ev.descindere(); } this.#usi(b, dt);
    if (pornit) { const pe = this.u > this.scara - .3 && this.u < this.parter + .4; this.u = Math.min(this.LA, this.u + dt * (this.u > this.usa ? 7 + (this.u - this.usa) * .9 : pe ? 4.1 : 5.6)); } A.getPointAt(this.u / this.LA, p); selly.g.position.copy(p);
    if (pornit) { A.getTangentAt(Math.min(.999, this.u / this.LA + .002), t3); const d = Math.atan2(-t3.x, -t3.z) - this.yaw; this.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * spre(14, dt); selly.face('A_Fuga', .12); selly.iuteala = 1.15; } else selly.face('A_Stat', .1); selly.g.rotation.set(0, this.yaw, 0); this.#bec(p);
    mascati.forEach((m, i) => { m.g.visible = t >= .3 + i * .32; if (!m.g.visible) return; const L = this.LB - i * .9 - .01, fuge = this.urma[i] < L; if (fuge) this.urma[i] = Math.min(L, this.urma[i] + 5.3 * dt); const k = this.urma[i] / this.LB; B.getPointAt(k, m.g.position); B.getTangentAt(Math.min(.999, k + .002), t3); m.g.rotation.set(0, fuge ? Math.atan2(-t3.x, -t3.z) : 0, 0); if (!fuge) m.g.position.x += (i - 1) * .55; m.face(fuge ? 'J_Fuga' : 'J_Stat', .2); if (fuge) m.iuteala = 1.1; m.pas(dt); });
    /* patru cadre: sufrageria, holul, scara de jos și ieșirea din bloc */
    const u = this.u, n = u < this.hol ? 0 : u < this.scara + .6 ? 1 : u < this.parter + .9 ? 2 : 3, spreEl = t3.copy(p).setY(p.y + 1.25); if (n !== this.cadru) { this.cadru = n; tinta.copy(spreEl); }
    const loc = [[-3.95, 4.75, 4.35], [1.05, 5.05, 1.2], [0, 5.55, 7.15], [2.3, 1.55, -7.8]][n]; c.position.copy(la(...loc)); if (n === 3) c.position.lerp(la(1.2, 2.2, -10.5), neted(u, this.afara, this.LA)); tinta.lerp(spreEl, spre(!n && !pornit ? 2 : 9, dt)); if (!n && t < .6) tinta.lerp(la(-6.55, inalt ? 3.95 : 4.3, 8.3), 1 - neted(t, 0, .6)); c.lookAt(tinta); this.camera.unghi(inalt ? n === 2 ? 80 : 74 : n === 2 ? 66 : 60);
    if (u < this.LA - .01) return false; this.stingeBec(); return true;
  }
  /* mascații rămân în ușa blocului până nu se mai văd */
  dupa(dt, P) { for (const m of this.P.mascati) if (m.g.visible) { if (m.g.position.distanceTo(P) > 70) m.g.visible = false; else { m.face('J_Stat', .3); m.pas(dt); } } }
  ascunde() { for (const m of this.P.mascati) m.g.visible = false; }
}
