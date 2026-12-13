/* Cei doi eroi: astronautul și festivaliera/festivalierul, cu inelul de sub picioare, săgeata de deasupra și animațiile lor. */
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { clone } from '/nibiru/arcade/biblioteci/three/extra/SkeletonUtils.js';
import { astronaut } from './astronaut.js';
import { aprins } from './materiale.js';
import { ROZ, TURCOAZ } from './lume.js';
const HAINE = {
  festivaliera: { Pink: { culoare: 0x14e0d0, aspru: .5, emite: 0x0a8f88, cat: .5 }, Black: { culoare: 0x2c2140 }, Grey: { culoare: 0x7ff5ea }, Hair_Brown: { culoare: 0x6b3a2a } },
  festivalier: { Red: { culoare: 0x14e0d0, emite: 0x0a8f88, cat: .5 }, Red_Dark: { culoare: 0x0fb5b0 }, LightBlue: { culoare: 0x2d6fb0 }, Black: { culoare: 0x0d8f92 }, White: { culoare: 0xf4fffd } },
};
const limita = (v, a, b) => Math.max(a, Math.min(b, v)), lin = (a, b, iute, dt) => a + (b - a) * (1 - Math.exp(-dt * iute));

export class Erou {
  #acum = null; #aer = 0; #intors = .9;
  constructor(R, cine, fel) {
    const { obiect, miscari } = cine ? { obiect: R.vopseste(clone(R.modele[fel].scene), HAINE[fel]), miscari: R.modele[fel].animations } : astronaut(R);
    this.cine = cine; this.fel = fel; this.corp = obiect; this.loc = new T.Group(); this.mix = new T.AnimationMixer(obiect); this.miscari = Object.fromEntries(miscari.map(c => [c.name, this.mix.clipAction(c)]));
    obiect.updateMatrixWorld(true); const b = new T.Box3().setFromObject(obiect, true), k = (cine ? 2.35 : 2.25) / (b.max.y - b.min.y); obiect.scale.multiplyScalar(k); obiect.position.y = -b.min.y * k; obiect.traverse(m => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } });
    const c = cine ? TURCOAZ : ROZ; this.inel = new T.Mesh(new T.RingGeometry(.5, .62, 32), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .85, depthWrite: false, side: T.DoubleSide })); this.inel.rotation.x = -Math.PI / 2; this.inel.position.y = .04;
    this.semn = new T.Mesh(new T.ConeGeometry(.17, .3, 4), aprins(c, 1.5)); this.semn.rotation.x = Math.PI; this.semn.position.y = 2.75; this.loc.userData.viu = true; this.loc.add(obiect, this.inel, this.semn);
  }
  joaca(nume, iute = 1, trece = .14) { const a = this.miscari[nume] ?? this.miscari.Idle; a.timeScale = iute; if (a === this.#acum) return; a.reset().setEffectiveWeight(1).fadeIn(trece).play(); this.#acum?.fadeOut(trece); this.#acum = a; }
  /* Intră într-o lume nouă, în picioare. */
  incepe(scena) { this.loc.visible = true; this.loc.scale.setScalar(1); this.loc.rotation.set(0, 0, 0); this.corp.rotation.set(0, 0, 0); this.semn.visible = this.inel.visible = true; this.semn.position.y = 2.75; this.inel.material.opacity = .85; this.reia(); this.joaca('Idle'); if (scena) scena.add(this.loc); }
  reia() { this.loc.visible = true; this.#aer = 0; this.#intors = .9; }
  /* e = corpul din reguli; bucuros = a ajuns la scenă */
  pas(e, dt, t, bucuros, ales) {
    const iute = Math.abs(e.vx), alearga = iute > .6; this.#aer = e.jos ? 0 : this.#aer + dt; const zboara = this.#aer > .07;
    if (bucuros) { this.joaca('Wave', 1.2); this.#intors = lin(this.#intors, 0, 7.67, dt); }
    else {
      if (zboara) this.miscari.Air ? this.joaca('Air', 1, .1) : this.joaca('Run', .25, .1); else if (e.impinge && iute > .2) this.joaca('Run', .6); else if (alearga) this.joaca('Run', iute / 4.2); else this.joaca('Idle');
      this.#intors = lin(this.#intors, e.fata * 1.25 * (iute > .4 || zboara ? 1 : .55), 14, dt);
    }
    const intins = e.jos ? 0 : limita(e.vy * .012, -.1, .14); this.loc.position.set(e.x + e.w / 2, e.y, 0); this.loc.scale.set(1 - intins * .5, 1 + intins, 1 - intins * .5); this.corp.rotation.y = this.#intors;
    this.inel.visible = e.jos; this.inel.material.opacity = ales ? 1 : .6; this.semn.visible = !bucuros; this.semn.position.y = 2.75 + Math.sin(t * 4) * .07; this.semn.rotation.y = t * 2; this.mix.update(dt);
  }
  opreste() { this.mix.stopAllAction(); this.loc.removeFromParent(); this.loc.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); m.skeleton?.dispose(); } }); }
}
