/* Camera: rotire lentă în meniu, din spatele vagonului sau din ochii astronautului în cursă, privire după tren la cădere. */
import { T } from '../../nucleu/lume3d.js';
import { amesteca } from './unelte.js';
import { iute } from './cursa.js';
const p = new T.Vector3(), t = new T.Vector3(), f = new T.Vector3(), sus = new T.Vector3(), q = new T.Quaternion(), tinta = new T.Quaternion(), m = new T.Matrix4(), ZERO = new T.Vector3(0, 0, 1), o = { x: 0, y: 0 };

export class Camera {
  constructor() { this.cam = new T.PerspectiveCamera(70, 1, .15, 9000); this.camp = 70; this.dinOchi = 1; this.rot = new T.Quaternion(); this.meniu = 0; this.l = 1; this.h = 1; }
  masoara(l, h) { this.l = l; this.h = h; this.cam.aspect = l / h; }
  /* La intrarea într-o lume nouă camera pornește direct pe direcția pistei. */
  potriveste(tr, s) { tr.intoarcere(s, this.rot); }
  cadru(dt, c, V, ochi) {
    const { cam } = this, tr = c.lume.tr, lat = cam.aspect > 1.1, iuteala = iute(c.viteza); let camp = null;
    if (c.stare === 'meniu') {
      this.meniu += dt; const u = -.62 + Math.sin(this.meniu * .16) * .5, r = lat ? 7.6 : 11; tr.intoarcere(c.s, this.rot);
      cam.position.set(Math.sin(u) * r, lat ? 2 : 2.8, -Math.cos(u) * r).applyQuaternion(V.el.quaternion).add(V.el.position); sus.set(0, 1, 0).applyQuaternion(V.el.quaternion);
      cam.up.copy(sus); cam.lookAt(t.copy(V.el.position).add(sus)); this.rot.copy(cam.quaternion); V.calaret.visible = V.bara.visible = true; this.camp += (46 - this.camp) * Math.min(1, dt * 3);
    } else if (c.stare === 'cadere' || c.stare === 'final') {
      if (c.stare === 'cadere') cam.position.addScaledVector(tr.inainte(c.s, f), dt * 4);
      t.setFromMatrixPosition(V.corp.matrixWorld); cam.quaternion.slerp(q.setFromRotationMatrix(m.lookAt(cam.position, t, tr.insus(c.s, sus))), Math.min(1, dt * 2)); V.calaret.visible = V.bara.visible = true;
    } else {
      this.dinOchi += ((ochi ? 1 : 0) - this.dinOchi) * Math.min(1, dt * 5); const k = this.dinOchi; V.calaret.visible = V.bara.visible = k < .6;
      tr.intoarcere(c.s + amesteca(9, 4, k), tinta); this.rot.slerp(tinta, 1 - Math.exp(-dt * amesteca(9, 14, k)));
      tr.punct(c.s - amesteca(7.6, -.75, k), c.x * amesteca(.86, 1, k), amesteca(4.1, 2.02, k) + c.y * amesteca(.55, .92, k), p); tr.punct(c.s + amesteca(15, 26, k), c.x * .75, amesteca(.6, 1.1, k), t);
      q.setFromRotationMatrix(m.lookAt(p, t, sus.set(0, 1, 0).applyQuaternion(this.rot))); cam.quaternion.copy(this.rot).slerp(q, .72).multiply(tinta.setFromAxisAngle(ZERO, -c.vx * .011));
      const tremur = iuteala * .022 + c.zguduit * .22 + (c.turbo > 0 ? .02 : 0), z = () => (Math.random() - .5) * tremur; cam.position.set(p.x + z(), p.y + z(), p.z + z());
      camp = (cam.aspect < 1 ? 88 : 72) + iuteala * 16 + (c.turbo > 0 ? 9 : 0) + (c.stare === 'salt' ? 10 : 0); this.camp += (camp - this.camp) * Math.min(1, dt * 4);
    }
    /* În meniu trenul stă în dreapta (sau mai sus, pe telefon), ca titlul să aibă loc. */
    if (c.stare === 'meniu') { o.x = lat ? -this.l * .22 : 0; o.y = lat ? -this.h * .02 : this.h * .2; cam.setViewOffset(this.l, this.h, o.x, o.y, this.l, this.h); } else if (cam.view?.enabled) cam.clearViewOffset();
    cam.fov = this.camp; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
}
