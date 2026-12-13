/* O lume = scena 3D a hărții sau a unui drum: lumina, ceața și lucrurile care se mișcă în fundal (fascicule, mascote, roată, public, ecrane).
   Ce e creat pentru ea se eliberează odată cu ea; modelele rămân. */
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { aprins, fasciculul } from './materiale.js';
import { Scantei } from './scantei.js';
export const ROZ = 0xff2f92, TURCOAZ = 0x1fe6d8, AUR = 0xffc861;
export const TONURI = {
  apus: { inchis: '#3a1552', mijloc: '#e0447f', fierbinte: '#ffd9a0', ceata: 0x6b2a66, soare: 0xffc6a0, cat: 2.6, ambient: 0xff8fc0, catA: .85, a: ROZ, b: 0xff8a3c },
  amurg: { inchis: '#1c1147', mijloc: '#a32f8f', fierbinte: '#ffb48f', ceata: 0x43205f, soare: 0xffa7c8, cat: 2.2, ambient: 0xa77bff, catA: .9, a: 0xff5fae, b: 0x8a6bff },
  noapte: { inchis: '#0b0a2c', mijloc: '#4d2394', fierbinte: '#ff7cc8', ceata: 0x251250, soare: 0xd9b8ff, cat: 1.9, ambient: 0x7c7bff, catA: .95, a: 0x9a5cff, b: ROZ },
  noapte2: { inchis: '#06132f', mijloc: '#1f4a9a', fierbinte: '#9fe8ff', ceata: 0x12285a, soare: 0xbfe0ff, cat: 2, ambient: 0x6fa8ff, catA: .95, a: TURCOAZ, b: 0x7a5cff },
  finala: { inchis: '#16062e', mijloc: '#b01e78', fierbinte: '#ffd27a', ceata: 0x42104f, soare: 0xffd0e6, cat: 2.3, ambient: 0xff7bd0, catA: .9, a: ROZ, b: AUR },
};
const aux = new T.Object3D();

export class Lume {
  #ale = new Set(); #miscari = []; #fascicule = []; #becuri = [];
  constructor(R, ton, { lumina, umbra }) {
    this.R = R; this.ton = TONURI[ton]; const t = this.ton, s = this.scena = new T.Scene();
    s.fog = new T.Fog(t.ceata, 60, 150); s.background = new T.Color(t.inchis); s.environment = lumina; s.environmentIntensity = .45;
    const l = this.soare = new T.DirectionalLight(t.soare, t.cat); l.castShadow = true; l.shadow.mapSize.setScalar(umbra); l.shadow.bias = -6e-4; l.shadow.normalBias = .03;
    s.add(new T.HemisphereLight(t.ambient, 0x402038, t.catA), l, l.target); this.scantei = new Scantei(this);
  }
  tine(...x) { x.forEach(q => this.#ale.add(q)); return x[0]; }
  corp(geo, mat, { umbra = false, primeste = false, ordine = 0, la } = {}) { const m = new T.Mesh(this.tine(geo), this.tine(mat)); m.castShadow = umbra; m.receiveShadow = primeste; m.renderOrder = ordine; if (la) m.position.set(...la); this.scena.add(m); return m; }
  model(nume, marime, x, y, z, { ry = 0, rx = 0, ...set } = {}) { const g = this.R.asaza(nume, marime, set); g.position.set(x, y, z); g.rotation.set(rx, ry, 0); this.scena.add(g); return g; }
  /* f(timp, dt, bătaie) la fiecare cadru */
  misca(f) { this.#miscari.push(f); }
  lumineaza(x, y, lat, inalt, departe) { const c = this.soare.shadow.camera; Object.assign(c, { left: -lat, right: lat, top: inalt, bottom: -inalt, near: 1, far: departe }); c.updateProjectionMatrix(); this.soare.position.set(x - 10, y + 26, 26); this.soare.target.position.set(x, y, 0); }
  fascicul(x, y, z, culoare, { lung = 26, raza = 1.5, aplecat = 0, putere = .5, sta = false } = {}) { this.#fascicule.push({ x, y, z, lung, raza, aplecat, sta, culoare: new T.Color(culoare).multiplyScalar(putere), iute: .5 + Math.random() * .7, faza: Math.random() * 6 }); }
  /* Ghirlandă de becuri între două puncte, lăsată la mijloc. */
  ghirlanda(x0, x1, y, z, lasa) {
    const n = Math.max(6, Math.round(Math.abs(x1 - x0) / .9)), p = Array.from({ length: n + 1 }, (_, i) => { const k = i / n; return new T.Vector3(x0 + (x1 - x0) * k, y - lasa * 4 * k * (1 - k), z); });
    this.#fir ??= this.tine(new T.MeshBasicMaterial({ color: 0x1a0f26 })); this.corp(new T.TubeGeometry(new T.CatmullRomCurve3(p), n * 2, .02, 4), this.#fir);
    const c = [0xffd98a, 0xffd98a, this.ton.a, 0xffd98a, this.ton.b]; for (let i = 1; i < n; i++) this.#becuri.push([p[i].x, p[i].y - .12, p[i].z, c[i % c.length]]);
  }
  #fir;

  /* Gata de construit: tot ce se repetă devine câte o singură comandă de desenare. */
  inchide() {
    uneste(this.scena, this);
    if (this.#becuri.length) { const m = this.copii(new T.SphereGeometry(.1, 8, 6), aprins(0xffffff, 1), this.#becuri.length), c = new T.Color(); this.#becuri.forEach(([x, y, z, cul], i) => { m.setMatrixAt(i, aux.matrix.makeTranslation(x, y, z)); m.setColorAt(i, c.set(cul).multiplyScalar(2)); }); }
    const F = this.#fascicule; if (!F.length) return this;
    const con = new T.ConeGeometry(1, 1, 20, 1, true).translate(0, -.5, 0), m = this.copii(con, fasciculul(), F.length); m.renderOrder = 5; m.frustumCulled = false; F.forEach((f, i) => m.setColorAt(i, f.culoare));
    const aseaza = t => { F.forEach((f, i) => { if (f.sta && f.pus) return; f.pus = true; aux.position.set(f.x, f.y, f.z); aux.scale.set(f.raza, f.lung, f.raza); f.sta ? aux.rotation.set(0, 0, 0) : aux.rotation.set(Math.sin(t * f.iute * .7 + f.faza) * .2, 0, Math.PI + f.aplecat + Math.sin(t * f.iute + f.faza) * .42); aux.updateMatrix(); m.setMatrixAt(i, aux.matrix); }); m.instanceMatrix.needsUpdate = true; };
    aseaza(0); this.misca(aseaza); return this;
  }
  copii(geo, mat, n) { const m = new T.InstancedMesh(this.tine(geo), this.tine(mat), n); this.tine(m); this.scena.add(m); return m; }
  pas(t, dt, bataie, camera) { for (const f of this.#miscari) f(t, dt, bataie, camera); this.scantei.pas(dt); }
  opreste() { this.#ale.forEach(x => x.dispose()); this.#ale.clear(); this.soare.shadow.map?.dispose(); this.soare.dispose(); this.scena.clear(); }
}

/* Găsește piesele care folosesc aceeași geometrie și același material și le face copii ale uneia singure. Ce se mișcă se marchează cu userData.viu. */
function uneste(scena, lume) {
  scena.updateMatrixWorld(true); const grupe = new Map();
  const cauta = o => { if (o.userData.viu) return; if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material)) { const k = [o.geometry.id, o.material.id, o.castShadow, o.receiveShadow, o.renderOrder].join(); (grupe.get(k) ?? grupe.set(k, []).get(k)).push(o); } o.children.forEach(cauta); };
  cauta(scena);
  for (const g of grupe.values()) {
    const [p] = g; if (g.length < 2) { if (!p.children.length) p.matrixWorldAutoUpdate = false; continue; }
    const m = new T.InstancedMesh(p.geometry, p.material, g.length); lume.tine(m); m.castShadow = p.castShadow; m.receiveShadow = p.receiveShadow; m.renderOrder = p.renderOrder; g.forEach((o, i) => { m.setMatrixAt(i, o.matrixWorld); o.removeFromParent(); }); scena.add(m);
  }
  /* Grupurile rămase goale nu mai sunt parcurse la fiecare cadru. */
  const gol = o => { [...o.children].forEach(c => gol(c) && c.removeFromParent()); return o.type === 'Group' && !o.userData.viu && !o.children.length; }; gol(scena);
}
