/* Luminile scenei și camera de studio din neoane, reflectată în vopseaua mașinii și în clopote. */
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';

export function facLumina(r, scena) {
  const soare = new T.DirectionalLight('#fff3e2', 1.7), contur = new T.DirectionalLight('#30ff88', .7); soare.position.set(6, 14, 16); contur.position.set(-4, 10, -20); scena.add(new T.HemisphereLight('#d8e8e0', '#06180f', .55), soare, contur);
  const studio = new T.Scene(), plan = new T.PlaneGeometry(1, 1), mat = []; studio.background = new T.Color('#010a05');
  const neon = (l, h, x, y, z, culoare, tare) => { const m = new T.MeshBasicMaterial({ color: new T.Color(culoare).multiplyScalar(tare), side: T.DoubleSide }), p = new T.Mesh(plan, m); p.scale.set(l, h, 1); p.position.set(x, y, z); p.lookAt(0, 0, 0); mat.push(m); studio.add(p); };
  neon(9, 2.2, 0, 12, 3, '#fff6ea', 4.5); neon(2, 14, 8, 11, -2, '#fff6ea', 2.2); neon(2, 14, -8, 11, -2, '#fff6ea', 1.6); neon(22, .7, 0, 5.5, 14, '#f2fff8', 2.6); neon(40, 5, 0, -1, -18, '#1aff77', .25); neon(16, 1.6, 0, 9, -14, '#fff6ea', 2.2);
  for (const p of [-1, 1]) neon(.8, 9, 13 * p, 4, 5, '#e9fff3', 3); for (let i = -4; i <= 4; i++) { neon(.35, 9, i * 3.1, 5, -14, '#2bff7d', 1.3); for (const p of [-1, 1]) neon(.16, 8, 14 * p, 5, i * 3, '#2bff7d', 2); }
  const g = new T.PMREMGenerator(r); scena.environment = g.fromScene(studio, .02).texture; scena.environmentIntensity = .95; g.dispose(); plan.dispose(); mat.forEach(m => m.dispose()); return { contur };
}
