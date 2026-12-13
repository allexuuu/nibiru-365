/* Oamenii cu oase: Selly, jandarmii, mascații din introducere și publicul. */
import { T, cloneaza } from '../../nucleu/lume3d.js';
import { IN_COS } from './date.js';
import { doarVazut } from './copii.js';
export class Om {
  /* „miscari”: lista de mișcări după nume; toate modelele privesc spre -Z */
  constructor(model, inaltime, miscari, umbra = true) {
    this.g = doarVazut(new T.Group()); const c = this.corp = cloneaza(model.scene); c.updateMatrixWorld(true); const cutie = new T.Box3().setFromObject(c); c.scale.setScalar(inaltime / (cutie.max.y - cutie.min.y)); c.rotation.y = Math.PI; this.g.add(c);
    c.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = umbra; o.receiveShadow = o.material.name !== 'cap_nou'; } }); this.miscari = miscari; this.amestec = new T.AnimationMixer(c); this.acum = ''; this.fapta = null;
  }
  face(nume, trecere = .14, { iute = 1, odata = false } = {}) {
    const clip = this.miscari[nume]; if (!clip || this.acum === nume) return; this.acum = nume; const noua = this.amestec.clipAction(clip), veche = this.fapta; noua.reset().stopFading(); noua.timeScale = iute; if (odata) { noua.setLoop(T.LoopOnce); noua.clampWhenFinished = true; }
    noua.setEffectiveWeight(1); if (veche && veche !== noua) { if (trecere) { noua.fadeIn(trecere); veche.fadeOut(trecere); } else veche.stop(); } noua.play(); this.fapta = noua;
  }
  set iuteala(v) { if (this.fapta) this.fapta.timeScale = v; }
  pas(dt) { this.amestec.update(dt); }
  opreste() { this.amestec.stopAllAction(); this.amestec.uncacheRoot(this.corp); this.corp.traverse(o => o.skeleton?.dispose()); }
}
const mut = (o, fa) => o.scene.traverse(x => { if (x.isMesh) fa(x.material); });
export function personaje(R, scena) {
  const mersul = Object.fromEntries([...R.selly.animations, ...R.jandarm.animations].map(a => [a.name, a])), M = { ...mersul, ...R.clipuri };
  mut(R.selly, m => { const k = { corp_A: .84, cap_nou: .7 }[m.name]; if (k) m.color.setScalar(k); else m.color.setRGB(.78, .8, .82); Object.assign(m, { roughnessMap: null, metalnessMap: null, roughness: .8, metalness: 0, envMapIntensity: .75 }); if (m.map) m.map.anisotropy = 8; });
  const selly = new Om(R.selly, 1.78, M), jandarmi = [0, 1, 2].map(() => new Om(R.jandarm, 1.84, M)), mascati = [0, 1, 2].map(i => { const o = new Om(R.jandarm, 1.85 + i * .02, M); o.corp.traverse(x => { if (x.isMesh) { x.material = x.material.clone(); x.material.color.set('#1a1b1f'); x.material.roughness = .75; x.material.metalness = 0; } }); return o; });
  for (const o of [selly, ...jandarmi, ...mascati]) { scena.add(o.g); o.g.visible = false; }
  const picioare = Object.entries(IN_COS).map(([n, q]) => [selly.corp.getObjectByName(n), new T.Quaternion(...q)]).filter(x => x[0]);
  return { selly, jandarmi, mascati, inCos() { for (const [os, q] of picioare) os.quaternion.copy(q); }, opreste() { for (const o of [selly, ...jandarmi, ...mascati]) o.opreste(); } };
}
