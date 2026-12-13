/* Tot ce prinzi sau ocolești pe pistă, văzut de jucător: monede învârtite, obiecte sub raze de lumină, stânci, lasere și trenuri. */
import { LUMINA, AER_DUBLU, varf } from '../../nucleu/gl.js';
import { T } from '../../nucleu/lume3d.js';
import { mergeGeometries } from '/nibiru/arcade/biblioteci/three/extra/BufferGeometryUtils.js';
import { TUR } from './unelte.js';
import { RARITATI } from './obiecte.js';
import { trenDinFata } from './tren.js';
const VEDE = 330, sus = new T.Vector3(0, 1, 0), p = new T.Vector3(), q = new T.Quaternion(), r = new T.Quaternion(), unu = new T.Vector3(1, 1, 1), m = new T.Matrix4();

/* Formele comune, făcute o dată. */
export function pieseObstacole(A) {
  const profil = [[0, .035], [.2, .035], [.27, .03], [.285, .06], [.35, .06], [.38, .035]], tot = [...profil, ...profil.map(([x, y]) => [x, -y]).reverse()], contur = (A.mic ? [0, 4, 5, 6, 7, 11].map(i => tot[i]) : tot).map(([x, y]) => new T.Vector2(x, y));
  const stea = new T.Shape(); for (let i = 0; i < 10; i++) { const u = i / 10 * TUR + Math.PI / 2, k = i % 2 ? .1 : .23; stea[i ? 'lineTo' : 'moveTo'](Math.cos(u) * k, Math.sin(u) * k); }
  const disc = new T.LatheGeometry(contur, A.d(40, 16)).rotateX(Math.PI / 2).toNonIndexed(), relief = new T.ExtrudeGeometry(stea, { depth: .1, bevelSize: .015, bevelThickness: .015, bevelSegments: 2, bevelEnabled: !A.mic }).translate(0, 0, -.05);
  const P = { moneda: mergeGeometries([disc, relief]), aur: new T.MeshStandardMaterial({ color: 0xffb02e, metalness: 1, roughness: .2, emissive: 0xff6a00, emissiveIntensity: .08, envMapIntensity: 1.1 }), inel: new T.RingGeometry(.85, 1.05, 48).rotateX(-Math.PI / 2), raza: new T.CylinderGeometry(.7, .95, 11, 24, 1, true).translate(0, 5.5, 0), stalp: new T.CylinderGeometry(.13, .17, 1.5, 14), fir: new T.CylinderGeometry(.055, .055, 2.7, 10).rotateZ(Math.PI / 2), culori: {} };
  for (const k of ['moneda', 'inel', 'raza', 'stalp', 'fir']) P[k].userData.comun = true;
  for (const k in RARITATI) {
    const c = RARITATI[k].culoare;
    P.culori[k] = { inel: new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(2.4), transparent: true, opacity: .9 }), raza: new T.ShaderMaterial({ ...LUMINA, side: AER_DUBLU.side, uniforms: { c: { value: new T.Color(c) } },
      vertexShader: varf({ duce: { 'vec3 d': 'vec3(uv.y, -ochi.z, abs(normalize(normalMatrix * normal).z))' } }), fragmentShader: 'varying vec3 d; uniform vec3 c; void main(){ gl_FragColor = vec4(c * pow(1. - d.x, 2.2) * .6 * smoothstep(8., 30., d.y) * d.z, 1.); }' }) };
  }
  return P;
}

export class Obstacole {
  constructor(K, tr, plan) {
    this.tr = tr; this.lista = plan.lucruri; this.goluri = plan.goluri; this.prima = 0; this.grup = new T.Group();
    const P = K.pieseObstacole; this.monede = new T.InstancedMesh(P.moneda, P.aur, Math.max(1, this.lista.filter(l => l.fel === 'moneda').length)); this.monede.count = 0; this.monede.frustumCulled = false; this.grup.add(this.monede);
    const mesh = (g, geo, mat, x = 0, y = 0, k = 1) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, 0); o.scale.setScalar(k); g.add(o); return o; };
    for (const l of this.lista) {
      if (l.fel === 'moneda') continue; const g = l.el = new T.Group(); g.visible = false; tr.intoarcere(l.s, g.quaternion); tr.punct(l.s, l.linie * tr.latime(l.s), 0, g.position);
      if (l.fel === 'obiect') { const c = P.culori[l.obiect.raritate]; l.model = K.modele[l.obiect.id].clone(); l.model.position.y = l.y; g.add(l.model); mesh(g, P.raza, c.raza); mesh(g, P.inel, c.inel, 0, l.y > 2 ? l.y - 1.3 : .12); }
      if (l.fel === 'stanca') { const s = K.M.stanci[Math.floor(l.s) % 4]; l.model = mesh(g, s.geo, s.mat, 0, 1.1, 2.9); l.model.castShadow = true; mesh(g, P.inel, K.M.rosu, 0, .15, 1.35); }
      if (l.fel === 'laser') { for (const x of [-1.35, 1.35]) mesh(g, P.stalp, K.M.traversa, x, .45); for (const y of [.55, 1]) mesh(g, P.fir, K.M.rosu, 0, y); }
      if (l.fel === 'tren') { l.model = trenDinFata(K.vagon, K.halou); g.add(l.model); }
      this.grup.add(g);
    }
  }
  /* Animă ce se vede: de la jucător până la 330 m în față. */
  cadru(s, t) {
    const { tr, lista } = this; let n = 0;
    for (let i = this.prima; i < lista.length; i++) {
      const l = lista[i]; if (l.s > s + VEDE + 130) break; const departe = l.s > s + VEDE;
      if (l.fel === 'moneda') { if (departe || l.gata || l.s <= s - 6) continue; tr.intoarcere(l.s, q).multiply(r.setFromAxisAngle(sus, t * 3.4 + l.s * .2)); this.monede.setMatrixAt(n++, m.compose(tr.punct(l.s, l.linie * tr.latime(l.s), l.y, p), q, unu)); continue; }
      l.el.visible = !departe && !l.gata; if (!l.el.visible) continue;
      if (l.fel === 'obiect') { l.model.rotation.y = t * 1.7 + l.s; l.model.position.y = l.y + Math.sin(t * 2.6 + l.s) * .1; }
      else if (l.fel === 'stanca') l.model.rotation.set(t * .7 + l.s, t * .5, 0);
      else if (l.fel === 'tren') { const la = l.acum ?? l.s + 190; tr.intoarcere(la, l.el.quaternion); tr.punct(la, l.linie * tr.latime(la), .46, l.el.position); }
    }
    this.monede.count = n; if (n) this.monede.instanceMatrix.needsUpdate = true;
  }
}
