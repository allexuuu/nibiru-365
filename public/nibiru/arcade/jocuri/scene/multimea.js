/* Publicul: 5 oameni în câte 2 poziții cu mâinile sus, „înghețați” o dată din animație, apoi desenați în sute de copii care sar pe ritm. */
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { clone } from '/nibiru/arcade/biblioteci/three/extra/SkeletonUtils.js';
import { lipite } from './decor.js';
const OAMENI = ['festivalier', 'festivaliera', 'public1', 'public2', 'public3'], CLIPE = [.15, .55], INALT = 1.75, BPM = 122;

/* Modelul cu schelet devine o formă simplă, cu hainele colorate altfel la fiecare. */
function ingheata(model, clipa, nuanta) {
  const om = clone(model.scene), mix = new T.AnimationMixer(om), val = model.animations.find(a => a.name === 'Wave'), v = new T.Vector3(), haina = new T.Color(), bucati = [];
  mix.clipAction(val).play(); mix.setTime(val.duration * clipa); om.updateMatrixWorld(true);
  om.traverse(m => {
    if (!m.isMesh) return; m.skeleton?.update(); const { position, } = m.geometry.attributes, n = position.count, loc = new Float32Array(n * 3), cul = new Float32Array(n * 3), c = m.material.color.clone();
    if (!/Skin|Hair|Eye|Brow/i.test(m.material.name)) c.lerp(haina.setHSL((nuanta + bucati.length * .17) % 1, .75, .55), .55);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(position, i); if (m.isSkinnedMesh) m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld).toArray(loc, i * 3); c.toArray(cul, i * 3); }
    const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(loc, 3)).setAttribute('color', new T.BufferAttribute(cul, 3)); g.setIndex(m.geometry.index ? Array.from(m.geometry.index.array) : Array.from({ length: n }, (_, i) => i)); bucati.push(g);
  });
  mix.stopAllAction(); const tot = lipite(bucati); tot.computeVertexNormals(); tot.computeBoundingBox(); const { min, max } = tot.boundingBox, k = INALT / (max.y - min.y); return tot.translate(0, -min.y, 0).scale(k, k, k);
}
/* Pentru hartă, unde un om are cât unghia: punctele apropiate se unesc, iar triunghiurile rămase fără suprafață dispar (de ~5 ori mai puține). */
function dedeparte(g, ochi = .045) {
  const { position: p, color: c } = g.attributes, nou = new Map(), loc = [], cul = [], fete = [], cod = i => { const k = [p.getX(i) / ochi, p.getY(i) / ochi, p.getZ(i) / ochi, c.getX(i) * 9, c.getY(i) * 9, c.getZ(i) * 9].map(Math.round).join(); let n = nou.get(k); if (n === undefined) { nou.set(k, n = nou.size); loc.push(p.getX(i), p.getY(i), p.getZ(i)); cul.push(c.getX(i), c.getY(i), c.getZ(i)); } return n; };
  for (let f = 0; f < g.index.count; f += 3) { const [a, b, d] = [0, 1, 2].map(k => cod(g.index.getX(f + k))); if (a !== b && b !== d && a !== d) fete.push(a, b, d); }
  const m = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(loc, 3)).setAttribute('color', new T.Float32BufferAttribute(cul, 3)); m.setIndex(fete); m.computeVertexNormals(); return m;
}
export function siluete(R) { let nuanta = .05; return R.siluete ??= OAMENI.flatMap(o => CLIPE.map(c => ingheata(R.modele[o], c, nuanta = (nuanta + .37) % 1))); }
const mici = R => R.mici ??= siluete(R).map(g => dedeparte(g));

/* oameni: [x, y, z, rotire]. În drumuri (larg = true) se desenează doar cei din fața camerei. */
export function multime(lume, oameni, { marime = 1, culoare = 0x9c86b8, larg = false } = {}) {
  const forme = larg ? siluete(lume.R) : mici(lume.R), mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, color: culoare }), o = new T.Object3D();
  const cete = forme.map((g, f) => { const ai = oameni.filter((_, i) => i % forme.length === f).map(loc => ({ loc, faza: Math.random() * 1.2, sare: .16 + Math.random() * .24, k: marime * (.9 + Math.random() * .2) })); if (!ai.length) return null; const m = new T.InstancedMesh(g, lume.tine(mat), ai.length); lume.tine(m); m.frustumCulled = false; lume.scena.add(m); return { m, ai }; }).filter(Boolean);
  const unu = (m, n, q, t, bat) => { const [x, y, z, ry] = q.loc; o.position.set(x, y + Math.abs(Math.sin(bat + q.faza)) * q.sare * q.k, z); o.rotation.set(0, ry + Math.sin(t * 1.4 + q.faza * 5) * .2, Math.sin(bat / 2 + q.faza) * .07); o.scale.setScalar(q.k); o.updateMatrix(); m.setMatrixAt(n, o.matrix); };
  lume.misca((t, dt, bataie, camera) => {
    const bat = t * BPM / 60 * Math.PI, jum = larg ? Math.tan(camera.fov * Math.PI / 360) * camera.aspect : 0;
    for (const { m, ai } of cete) { let n = 0; for (const q of ai) if (!larg || Math.abs(q.loc[0] - camera.position.x) < (camera.position.z - q.loc[2]) * jum + 1) unu(m, n++, q, t, bat); m.count = n; m.instanceMatrix.needsUpdate = true; }
  });
}
