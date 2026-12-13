/* O lume întreagă: pista, ce e pe ea, decorul și portalurile de la capăt. Se construiește pe bucăți și se eliberează când pleci din ea. */
import { T } from '../../nucleu/lume3d.js';
import { LUMI, IDURI, SALT } from './lumi.js';
import { Traseu } from './traseu.js';
import { construiesteSine } from './sine.js';
import { Santier } from './santier.js';
import { DECOR } from './decor.js';
import { asezare } from './asezare.js';
import { Obstacole } from './obstacole.js';
import { portal, tunelSalt } from './portal.js';

export function* faLumea(K, id, nivel, dinainte, samanta) {
  const { A, R, M } = K, date = LUMI[id], tr = new Traseu(date.pista, samanta), S = new Santier(A, R, M, tr, samanta), plan = asezare(tr.lung, nivel, K.obiecte); yield;
  S.spate = M.spate(date.spate); const sine = new T.Group(); sine.userData.impartit = true; yield* construiesteSine(A, tr, plan.goluri, { ...M, spate: S.spate }, K.pieseSine, sine); S.grup.add(sine);
  yield* DECOR[id](S, samanta); yield;
  const w = new Lume(K, id, date, S, plan); yield; w.puneObstacole(K, plan, dinainte); return w;
}
export function lumeaSaltului(K) {
  const tr = new Traseu(SALT.pista, 1), S = new Santier(K.A, K.R, K.M, tr, 1), sine = new T.Group();
  for (const _ of construiesteSine(K.A, tr, [], { ...K.M, spate: K.M.spate(SALT.spate) }, K.pieseSine, sine)); S.grup.add(sine);
  const w = new Lume(K, 'salt', SALT, S, null); w.salt = true; w.capat = Infinity; w.porti = []; w.tunel = tunelSalt(); w.grup.add(w.tunel.el); return w;
}

class Lume {
  constructor(K, id, date, S, plan) {
    Object.assign(this, { K, id, date, plan, tr: S.tr, grup: S.grup, departe: S.departe, misca: S.misca, pas: 0, ascunse: [] });
    /* Pe telefon decorul de departe nu se mai desenează. */
    if (K.A.mic) {
      this.grup.updateMatrixWorld(true); const cutie = new T.Box3(), b = new T.Sphere();
      const pune = (o, raza) => { if (o.userData.impartit) return o.children.forEach(c => pune(c, raza)); cutie.setFromObject(o).getBoundingSphere(b); if (b.radius > 0 && b.radius < 300) this.ascunse.push({ o, c: b.center.clone(), d: (raza + b.radius) ** 2 }); };
      for (const o of this.grup.children) pune(o, o.userData.mare ? K.A.vedere * 1.5 : K.A.vedere);
    }
  }
  puneObstacole(K, plan, dinainte) {
    const { tr } = this; this.obstacole = new Obstacole(K, tr, plan); this.grup.add(this.obstacole.grup); this.capat = tr.lung - 62;
    const alese = IDURI.filter(i => i !== this.id && i !== dinainte).map(i => [Math.random(), i]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]);
    this.porti = [-1, 0, 1].map((linie, i) => { const p = portal(LUMI[alese[i]], K.R.fereastra[alese[i]], 4.5, K.M.ceas); tr.intoarcere(this.capat, p.quaternion); tr.punct(this.capat, linie * tr.latime(this.capat), 2.2, p.position); this.grup.add(p); return { linie, id: alese[i], el: p }; });
  }
  /* c = { dt, t, cam, bataie } */
  cadru(c) {
    this.departe.position.copy(c.cam);
    if (this.pas++ % 8 === 0) for (const { o, c: centru, d } of this.ascunse) o.visible = centru.distanceToSquared(c.cam) < d;
    for (const f of this.misca) f(c);
  }
  /* Piesele folosite și de alte lumi (userData.comun) rămân. */
  elibereaza() { for (const g of [this.grup, this.departe]) g.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.isSprite && !o.geometry.userData.comun) o.geometry.dispose(); o.userData.sters?.(); }); }
}
