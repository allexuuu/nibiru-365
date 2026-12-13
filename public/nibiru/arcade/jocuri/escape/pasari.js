/* Păsările care se rotesc deasupra cartierului. */
import { T } from '../../nucleu/lume3d.js';
import { intre, sansa, spre } from './date.js';
import { CEAS, modifica } from './materiale.js';
export function pasari(scena, A) {
  const n = A.d(26, 14), g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, -.32, 0, .03, .28, -.09, 0, .02, 0, 0, -.32, .09, 0, .02, 0, .03, .28, 0, 0, -.06, -1, 0, .1, 0, 0, .16, 0, 0, -.06, 0, 0, .16, 1, 0, .1], 3)); g.computeVertexNormals();
  const m = modifica(new T.MeshBasicMaterial({ color: '#2b2a2e', side: T.DoubleSide }), 'pasari', { ceas: CEAS }, { antet: 'uniform float ceas;', begin_vertex: '+{ float aripa = abs(position.x), bate = .8 * step(.2, aripa) * sin(9. * ceas + 1.7 * instanceMatrix[3].x + 3.1 * instanceMatrix[3].y); transformed.y += aripa * sin(bate); transformed.x *= .5 + .5 * cos(bate); }' }), o = new T.InstancedMesh(g, m, n); o.frustumCulled = false; scena.add(o);
  const stol = Array.from({ length: n }, () => ({ raza: intre(14, 34), u: intre(0, 6.28), w: intre(.22, .36) * (sansa(.5) ? 1 : -1), y: intre(16, 30), k: intre(.9, 1.4) })), centru = new T.Vector3(), v = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3(), M = new T.Matrix4();
  return { arata(da) { o.visible = da; centru.setScalar(0); }, pas(dt, P, inainte) { if (!o.visible) return; v.copy(P).addScaledVector(inainte, 70).setY(0); if (centru.lengthSq()) centru.lerp(v, spre(.25, dt)); else centru.copy(P); stol.forEach((p, i) => { p.u += p.w * dt; M.compose(v.set(centru.x + Math.cos(p.u) * p.raza, p.y + 2 * Math.sin(2 * p.u + i), centru.z + Math.sin(p.u) * p.raza * .7), q.setFromEuler(e.set(0, -p.u - (p.w > 0 ? 0 : Math.PI), .25 * Math.sin(3 * p.u))), s.setScalar(p.k)); o.setMatrixAt(i, M); }); o.instanceMatrix.needsUpdate = true; } };
}
