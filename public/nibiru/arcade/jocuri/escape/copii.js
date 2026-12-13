/* Depozitul de copii: fiecare fel de obiect (mașină, felinar, monedă, copac) se desenează o singură dată pentru toate locurile lui. La câțiva pași de mers se aleg doar copiile care se văd. */
import { T } from '../../nucleu/lume3d.js';
const VEDERE = new T.Matrix4(), CADRU = new T.Frustum(), BILA = new T.Sphere(), P = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(), SUS = new T.Vector3(0, 1, 0);
export const loc = (x, y, z, rot = 0, k = 1, kx = k) => new T.Matrix4().compose(P.set(x, y, z), Q.setFromAxisAngle(SUS, rot), S.set(kx, k, k));

/* Un grup ascuns nu-și mai recalculează oasele și piesele la fiecare cadru. */
export const doarVazut = g => { g.updateMatrixWorld = function (silit) { if (this.visible) T.Object3D.prototype.updateMatrixWorld.call(this, silit); }; return g; };

export class Copii {
  constructor(scena, A) { this.scena = scena; this.A = A; this.feluri = new Map(); this.murdar = true; this.unde = new T.Vector3(1e9, 0, 0); this.spre = new T.Quaternion(); }
  /* aproape: altă variantă, mai bogată, folosită sub distanța „pana” */
  fel(nume, piese, { umbra = true, departe = 400, aproape, pana = 42, primeste = true } = {}) {
    const bila = new T.Sphere(); for (const p of piese) { p.geo.computeBoundingSphere(); bila.radius ? bila.union(p.geo.boundingSphere) : bila.copy(p.geo.boundingSphere); }
    const f = { nume, copii: [], bila, departe, pana, fete: [this.#fata(piese, umbra, primeste)] }; if (aproape) f.fete.push(this.#fata(aproape, umbra, primeste)); this.feluri.set(nume, f); return f;
  }
  #fata(piese, umbra, primeste) { return { piese, umbra, primeste, loc: 0, plase: [], n: 0 }; }
  #mareste(fata, cate) {
    for (const m of fata.plase) { this.scena.remove(m); m.dispose(); } fata.loc = Math.ceil(cate / 16) * 16 + 16; const mat = new T.InstancedBufferAttribute(new Float32Array(fata.loc * 16), 16), cul = new T.InstancedBufferAttribute(new Float32Array(fata.loc * 3).fill(1), 3); for (const a of [mat, cul]) a.setUsage(T.DynamicDrawUsage); fata.mat = mat; fata.cul = cul;
    fata.plase = fata.piese.map(p => { const m = new T.InstancedMesh(p.geo, p.mat, 1); m.instanceMatrix = mat; if (fata.colorat && !p.mat.userData.faraVopsea) m.instanceColor = cul; m.castShadow = fata.umbra && !p.mat.transparent; m.receiveShadow = fata.primeste; m.frustumCulled = false; m.matrixAutoUpdate = false; if (m.castShadow) { /* umbră fac doar copiile din apropiere, așezate primele în listă */ m.onBeforeShadow = () => { m.count = fata.cuUmbra; }; m.onAfterShadow = () => { m.count = fata.n; }; } this.scena.add(m); return m; });
  }
  /* „unde”: matricea în lume. Întoarce copia, ca să poată fi scoasă sau ascunsă. */
  pune(nume, unde, culoare) { const f = this.feluri.get(nume); if (!f) throw new Error('lipsește obiectul ' + nume); const c = { f, m: unde, c: culoare, x: 0, y: 0, z: 0, r: 0, vazut: true }; BILA.copy(f.bila).applyMatrix4(unde); c.x = BILA.center.x; c.y = BILA.center.y; c.z = BILA.center.z; c.r = BILA.radius; if (culoare) for (const g of f.fete) g.colorat = true; f.copii.push(c); this.murdar = true; return c; }
  scoate(lista) { const s = new Set(lista), f = new Set(lista.map(c => c.f)); for (const x of f) x.copii = x.copii.filter(c => !s.has(c)); this.murdar = true; }
  ascunde() { for (const f of this.feluri.values()) for (const g of f.fete) { g.n = 0; for (const m of g.plase) { m.count = 0; m.visible = false; } } }
  goleste() { for (const f of this.feluri.values()) f.copii = []; this.murdar = true; }
  alege(cam) {
    if (!this.murdar && this.unde.distanceToSquared(cam.position) < 2.2 && Math.abs(this.spre.dot(cam.quaternion)) > .99985) return; this.murdar = false; this.unde.copy(cam.position); this.spre.copy(cam.quaternion); cam.updateMatrixWorld();
    CADRU.setFromProjectionMatrix(VEDERE.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const { x, z } = cam.position, raza = this.A.d(34, 22), umbra = this.A.d(95, 48);
    for (const f of this.feluri.values()) {
      const liste = f.fete.map(() => []), departe = f.fete.map(() => []);
      for (const c of f.copii) { if (!c.vazut) continue; const d = Math.hypot(c.x - x, c.z - z) - c.r; if (d > f.departe) continue; if (d > raza) { BILA.center.set(c.x, c.y, c.z); BILA.radius = c.r + 2.5; if (!CADRU.intersectsSphere(BILA)) continue; } const i = f.fete.length > 1 && d < f.pana ? 1 : 0; (d < umbra ? liste : departe)[i].push(c); }
      f.fete.forEach((g, i) => {
        const l = liste[i].concat(departe[i]), n = l.length; g.cuUmbra = liste[i].length; if (!n && !g.n) return; if (n > g.loc || g.colorat && !g.plase.some(m => m.instanceColor)) this.#mareste(g, n); g.n = n;
        for (let k = 0; k < n; k++) { l[k].m.toArray(g.mat.array, k * 16); if (g.colorat) (l[k].c ?? UNU).toArray(g.cul.array, k * 3); }
        g.mat.clearUpdateRanges(); g.mat.addUpdateRange(0, n * 16); g.mat.needsUpdate = true; if (g.colorat) { g.cul.clearUpdateRanges(); g.cul.addUpdateRange(0, n * 3); g.cul.needsUpdate = true; } for (const m of g.plase) { m.count = n; m.visible = n > 0; }
      });
    }
  }
  /* la încărcare: câte o copie din fiecare, ca să se pregătească programele video */
  pregateste() { for (const f of this.feluri.values()) for (const g of f.fete) if (!g.plase.length) { if (/^auto_/.test(f.nume)) g.colorat = true; this.#mareste(g, 1); } this.murdar = true; }
  opreste() { for (const f of this.feluri.values()) for (const g of f.fete) { for (const m of g.plase) { this.scena.remove(m); m.dispose(); } for (const p of g.piese) p.geo.dispose(); } }
}
const UNU = new T.Color(1, 1, 1);
