/* Camera: stă în spatele lui Selly, se lasă sub țevi, se înclină la viraje și se deschide la viteză. */
import { T } from '../../nucleu/lume3d.js';
import { BENZI, strange, lin, neted, spre } from './date.js';
export class Camera {
  constructor() { this.cam = new T.PerspectiveCamera(60, 1, .25, 1600); this.fata = new T.Vector3(); this.loc = new T.Vector3(); this.tel = new T.Vector3(); this.spre = new T.Vector3(); this.priveste = new T.Vector3(); this.deodata(); }
  /* după o tăietură camera sare direct la locul ei */
  deodata() { this.proaspat = true; this.lat = this.rot = this.plus = 0; }
  masoara(w, h) { this.cam.aspect = w / h; }
  unghi(g) { if (this.cam.fov !== g) { this.cam.fov = g; } this.cam.updateProjectionMatrix(); }
  pas(dt, c, P, yaw, t) {
    const b = c.b, { cam, fata, loc, tel, spre: sp, priveste } = this; if (this.proaspat) { this.yaw = yaw; this.y = c.y; } this.yaw += (yaw - this.yaw) * spre(6.5, dt); this.y += (c.y - this.y) * spre(7, dt); this.lat += (BENZI[c.banda] - c.x - this.lat) * spre(10, dt); fata.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const mort = c.st === 'mort', fuga = c.st === 'fuga', iute = strange((c.v - 11) / 13, 0, 1), inapoi = 4.5 + iute * .7 - (mort ? .9 : 0); let tavan = 9; if (fuga) for (const o of b.obstacole) if (o.jos) { const d = o.s - c.s + inapoi; if (d > -1.6 && d < 7) tavan = Math.min(tavan, lin(o.jos - .45, 2.75, neted(Math.abs(d - .3), 1.9, 6.5))); }
    const h = Math.min(Math.max(-3, this.y * .45) + 2.75, tavan); tel.copy(fata).multiplyScalar(-inapoi).addScaledVector(b.lat, -c.x * .42); sp.copy(fata).multiplyScalar(6.5).addScaledVector(b.lat, -c.x * .28);
    if (this.proaspat) { loc.copy(tel); priveste.copy(sp); this.h = h; this.proaspat = false; } loc.lerp(tel, spre(mort ? 3 : 7.5, dt)); priveste.lerp(sp, spre(10, dt)); this.h += (h - this.h) * spre(h < this.h ? 22 : 6, dt);
    cam.position.copy(P).add(loc).setY(this.h); if (fuga && !c.inCos && c.y < .05 && !c.jos) cam.position.y += Math.sin(c.pasi / .29 * Math.PI) * .028 * (.6 + iute); if (c.zguduit > 0) { cam.position.x += Math.sin(t * 70) * c.zguduit * .2; cam.position.y += Math.cos(t * 83) * c.zguduit * .2; }
    cam.lookAt(tel.copy(P).add(priveste).setY(1.05 + .4 * Math.max(-3, this.y))); this.rot += (this.lat * .02 + (this.yaw - yaw) * .09 - this.rot) * spre(8, dt); cam.rotateZ(-this.rot); this.plus += ((fuga ? iute * 7 + (c.inCos ? 2 : 0) : 0) - this.plus) * spre(2, dt); this.unghi((cam.aspect < 1 ? 74 : 60) + this.plus);
    return fuga ? Math.max(0, iute - .55) * 1.6 + (c.inCos ? .25 : 0) : 0;
  }
}
