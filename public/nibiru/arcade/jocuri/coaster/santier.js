/* Ajutoarele cu care se decorează o lume: caută locuri libere lângă pistă, pune copii, statui, arcuri cu becuri, planete și roți. */
import { T } from '../../nucleu/lume3d.js';
import { mergeGeometries } from '/nibiru/arcade/biblioteci/three/extra/BufferGeometryUtils.js';
import { TUR, amesteca, zaruri } from './unelte.js';
import { multime, norBecuri, BECURI } from './materiale.js';
const v1 = new T.Vector3(), q1 = new T.Quaternion(), s1 = new T.Vector3(), e1 = new T.Euler();

export class Santier {
  constructor(A, R, M, tr, samanta) {
    Object.assign(this, { A, R, M, tr, zar: zaruri(samanta * 31 + 7), grup: new T.Group(), departe: new T.Group(), misca: [], p: new T.Vector3() });
  }
  parte() { return this.zar() < .5 ? -1 : 1; }
  unghi() { return this.zar() * 6.3; }
  pePista() { return this.zar() * this.tr.lung; }
  /* Pune this.p la „lat” metri de pistă, pe orizontală. Adevărat doar dacă un obiect cu raza dată nu atinge șina. */
  loc(s, lat, sus, raza) {
    const { p, tr } = this; tr.lateral(s, v1); const l = Math.hypot(v1.x, v1.z) || 1, x = v1.x / l * lat, z = v1.z / l * lat; tr.loc(s, p); p.set(p.x + x, p.y + sus, p.z + z);
    return this.liber(raza + 11, 6);
  }
  liber(raza, pas) { return this.tr.departe2(this.p.x, this.p.y, this.p.z, pas) > raza * raza; }
  matrice(marime, rx = this.unghi(), ry = this.unghi(), rz = this.unghi()) { return new T.Matrix4().compose(this.p, q1.setFromEuler(e1.set(rx, ry, rz)), s1.setScalar(marime)); }
  /* Încearcă de „cate” ori; „unde” întoarce o matrice sau nimic. */
  imprastie(piesa, cate, unde, umbra, culori) {
    const l = []; for (let i = 0; i < cate; i++) { const m = unde(i); if (m) l.push(m); }
    this.grup.add(multime(this.A, piesa, l, umbra, culori && l.map((_, i) => culori(i))));
  }
  statuie(s, lat, sus, marime, mat, aplecat = .2) {
    if (!this.loc(s, lat, sus, marime * .5)) return null;
    const m = new T.Mesh(this.M.statuie, mat), f = this.tr.inainte(s, v1); m.position.copy(this.p); m.scale.setScalar(marime); m.userData.mare = true;
    const rx = aplecat * (this.zar() - .5); m.rotation.set(rx, Math.atan2(f.x, f.z) + (lat > 0 ? .5 : -.5), aplecat * (this.zar() - .5)); m.castShadow = true; this.grup.add(m); return m;
  }
  /* Arcuri cu becuri peste pistă, din „rar” în „rar” metri. */
  arcuri(rar, culori, raza = 8.6) {
    const becuri = [], locuri = [], { A, M, tr } = this;
    for (let s = 150; s < tr.lung - 220; s += rar) {
      for (let i = 0; i < 46; i++) { const u = amesteca(-.35, Math.PI + .35, i / 45); tr.punct(s, Math.cos(u) * raza, Math.sin(u) * raza - .5, v1); becuri.push({ p: v1.toArray(), c: culori[(i >> 2) % culori.length], f: Math.abs(i - 23) * .4 + s }); }
      locuri.push(new T.Matrix4().compose(tr.punct(s, 0, -.5, v1), tr.intoarcere(s, q1), s1.setScalar(1)));
    }
    const geo = new T.TorusGeometry(raza + .25, .2, A.d(8, 5), A.d(48, 28), Math.PI + .7).rotateZ(-.35), mat = M.odata('arc', () => new T.MeshStandardMaterial({ color: 0x2b2028, metalness: .9, roughness: .3 }));
    this.grup.add(multime(A, { geo, mat }, locuri), norBecuri(M, becuri));
  }
  planeta(nume, raza, loc, soare, { rotita, inel } = {}) {
    const g = new T.Group(); g.add(new T.Mesh(new T.SphereGeometry(raza, this.A.d(96, 48), this.A.d(64, 32)), this.M.planeta(this.R.planeta[nume], soare)));
    if (inel) {
      const r = new T.RingGeometry(raza * 1.25, raza * 2.2, 180, 1), p = r.attributes.position, uv = r.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) / raza - 1.25) / .95, .5);
      const m = new T.Mesh(r, this.M.odata('inel', () => new T.MeshBasicMaterial({ map: this.R.inel, transparent: true, side: T.DoubleSide, depthWrite: false, color: 0xd8c3a0, fog: false }))); m.rotation.x = Math.PI / 2; g.add(m);
    }
    g.position.set(...loc); if (rotita) g.rotation.set(...rotita); this.departe.add(g);
  }
  /* Roata mare de parc, cu cabine colorate și spițe pline de becuri. */
  roata(raza) {
    const { A, M } = this, SPITE = 20, metal = M.odata('roata', () => new T.MeshStandardMaterial({ color: 0xf2ead8, metalness: .6, roughness: .35 })), cadru = [], becuri = [], r = new T.Group(), tot = new T.Group();
    for (const z of [-raza * .07, raza * .07]) {
      for (const k of [raza, raza * .62]) cadru.push(new T.TorusGeometry(k, raza * .011, A.d(6, 4), A.d(90, 56)).translate(0, 0, z));
      for (let i = 0; i < SPITE; i++) { const u = i / SPITE * TUR; cadru.push(new T.CylinderGeometry(raza * .006, raza * .006, raza, 5).translate(0, raza / 2, 0).rotateZ(-u).translate(0, 0, z)); for (let k = 2; k < 22; k++) becuri.push({ p: [Math.sin(u) * raza * k / 22, Math.cos(u) * raza * k / 22, z * 1.2], c: BECURI[i % 3], f: k * .5 + i * .6 }); }
      for (let i = 0; i < 160; i++) { const u = i / 160 * TUR; becuri.push({ p: [Math.sin(u) * raza, Math.cos(u) * raza, z * 1.3], c: BECURI[2], f: i * .25 }); }
    }
    const cabine = new T.InstancedMesh(new T.SphereGeometry(raza * .055, A.d(16, 8), A.d(12, 6)), M.odata('cabina', () => new T.MeshStandardMaterial({ color: 0xffffff, metalness: .7, roughness: .2 })), SPITE), m = new T.Matrix4();
    for (let i = 0; i < SPITE; i++) { const u = i / SPITE * TUR; cabine.setMatrixAt(i, m.makeTranslation(Math.sin(u) * raza, Math.cos(u) * raza, 0)); cabine.setColorAt(i, new T.Color(...BECURI[i % 5])); } cabine.computeBoundingSphere();
    r.add(new T.Mesh(mergeGeometries(cadru.map(g => g.toNonIndexed())), metal), norBecuri(M, becuri), cabine);
    const picioare = []; for (const z of [-1, 1]) for (const x of [-1, 1]) picioare.push(new T.CylinderGeometry(raza * .02, raza * .03, raza * 1.3, 8).translate(0, -raza * .65, 0).rotateZ(x * .38).translate(0, 0, z * raza * .14));
    tot.add(r, new T.Mesh(mergeGeometries(picioare), metal)); tot.userData.mare = true; this.misca.push(({ dt }) => { r.rotation.z += dt * .16; }); this.grup.add(tot); return tot;
  }
}
