/* Pregătirea unei lumi înainte să se vadă. Întâi i se cer programele video, pe care placa le face în paralel, fără să oprească jocul;
   apoi piesele ei trec pe rând printr-un desen de 4 × 4 pixeli, ca și formele să ajungă pe placă din timp. Așa ieșirea din tunel nu sacadează. */
import { T } from '../../nucleu/lume3d.js';
const ASCUNS = 2, PROBA = 1;

export class Incalzire {
  constructor(r, scena, soare) { Object.assign(this, { r, scena, soare }); this.tinta = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType }); this.cam = new T.PerspectiveCamera(70, 1, .1, 9000); this.cam.layers.set(PROBA); soare.layers.enable(PROBA); }
  /* Pune lumea în scenă fără să se vadă și face lista pieselor diferite. */
  incepe(w, lumina) {
    this.w = w; this.lumina = lumina; this.lista = []; this.stinse = []; this.cerute = new Set(); const vazute = new Set();
    for (const g of [w.grup, w.departe]) { g.traverse(o => { if (!o.visible) this.stinse.push(o); if (!o.geometry) return; const k = o.geometry.id + '|' + o.material.id + (o.isInstancedMesh ? o.id : ''); if (!vazute.has(k)) { vazute.add(k); this.lista.push(o); } o.layers.set(ASCUNS); }); this.scena.add(g); }
    this.decerut = [...this.lista];
  }
  /* Programele depind de locul în care se desenează și de lumină, deci se cer și se desenează în aceleași condiții ca în joc. */
  #inJoc(fa) {
    const { r, scena } = this, mediu = scena.environment, umbre = r.shadowMap.autoUpdate; scena.environment = this.lumina; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.tinta);
    try { fa(); } finally { r.setRenderTarget(null); scena.environment = mediu; r.shadowMap.autoUpdate = umbre; }
  }
  /* Un cadru de pregătire, cel mult „ms” milisecunde; adevărat când totul e gata. */
  pas(ms) {
    const { r, scena } = this, capat = performance.now() + ms, e = m => r.properties.get(m).currentProgram?.isReady() ?? true;
    if (this.decerut.length) { this.#inJoc(() => { while (this.decerut.length && performance.now() < capat) { const o = this.decerut.pop(), copii = o.children; o.children = []; for (const m of r.compile(o, this.cam, scena)) this.cerute.add(m); o.children = copii; } }); return false; }
    for (const m of this.cerute) if (e(m)) this.cerute.delete(m); if (this.cerute.size) return false;
    /* obstacolele stau stinse până te apropii de ele: aici se aprind doar cât ține desenul ascuns */
    for (const o of this.stinse) o.visible = true;
    this.#inJoc(() => { while (this.lista.length && performance.now() < capat) { const felie = this.lista.splice(0, 4), taiate = felie.map(o => o.frustumCulled); for (const o of felie) { o.layers.enable(PROBA); o.frustumCulled = false; } r.render(scena, this.cam); felie.forEach((o, i) => { o.layers.disable(PROBA); o.frustumCulled = taiate[i]; }); } });
    for (const o of this.stinse) o.visible = false; return !this.lista.length;
  }
  /* Scoate lumea ascunsă din scenă și o face iar vizibilă pentru camera adevărată. */
  gata() { const { w } = this; if (!w) return; this.w = null; for (const g of [w.grup, w.departe]) { this.scena.remove(g); g.traverse(o => o.layers.set(0)); } }
  opreste() { this.tinta.dispose(); }
}
