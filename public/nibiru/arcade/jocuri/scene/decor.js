/* Piesele decorului, folosite și pe hartă și în drumuri: cerul cu planeta, marea, nisipul, scenele cu ecran, roata mare și mascotele. */
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { mergeGeometries } from '/nibiru/arcade/biblioteci/three/extra/BufferGeometryUtils.js';
import { aprins, cerul, marea } from './materiale.js';
import { TURCOAZ } from './lume.js';
import { ecran } from './ecrane3d.js';

export function cer(lume, x, { z = -120, lat = 360, y = 4, planeta = 74, dx = 10 } = {}) {
  const { poze } = lume.R, inalt = lat * 489 / 2048 * 1.25;
  lume.corp(new T.PlaneGeometry(lat, inalt), cerul(poze.cer, lume.ton), { ordine: -10, la: [x, y + inalt / 2, z] });
  lume.corp(new T.PlaneGeometry(planeta, planeta * 423 / 1124), new T.MeshBasicMaterial({ map: poze.planeta, transparent: true, fog: false, depthWrite: false, color: 0xd9a0c4 }), { ordine: -9, la: [x + dx, y + planeta * .188 - .4, z + 4] });
}
/* aproape/departe = marginile pe adâncime */
export function mare(lume, x, aproape, departe, y) { lume.corp(new T.PlaneGeometry(420, aproape - departe), marea(lume.ton, x + 10), { la: [x, y, (aproape + departe) / 2] }).rotation.x = -Math.PI / 2; }
export function nisip(lume, x, aproape, departe, y, lat = 260, culoare = 0xc79ab8) {
  const t = ['nisip', 'nisipRelief'].map(n => { const p = lume.tine(lume.R.poze[n].clone()); p.repeat.set(lat / 5, (aproape - departe) / 5); return p; });
  lume.corp(new T.PlaneGeometry(lat, aproape - departe), new T.MeshStandardMaterial({ map: t[0], normalMap: t[1], color: culoare, roughness: 1 }), { primeste: true, la: [x, y, (aproape + departe) / 2] }).rotation.x = -Math.PI / 2;
}

const FIER = { BlackStruss: { culoare: 0x4a4460, metal: .5, aspru: .45 }, MetalStruss: { culoare: 0xb9b4cc, metal: .6, aspru: .35 }, Black: { culoare: 0x2b2438, aspru: .6 }, Metal: { culoare: 0x8b86a0 }, 'Material.013': { culoare: 0x2b2438 } };
/* O scenă de festival: structura, ecranul cu numele ei, boxele, reflectoarele și, la cele mari, câte o mascotă în fiecare parte. */
export function scena(lume, date, lat, x, y, z, { a, b, raze = 6, mascota: inalta = 0 }) {
  const { marime: m } = lume.model(date.model, lat, x, y, z, { axa: 'x', culori: { Glow: { glow: a, k: 1.6 }, ...FIER } }).userData, e = lat * .52;
  const ec = lume.corp(new T.PlaneGeometry(e, e / 2), new T.MeshBasicMaterial({ map: ecran(lume, date.nume, a, b), fog: false }), { la: [x, y + Math.max(e / 4 + m.y * .2, m.y * .55), z - m.z * .25] }); ec.userData.viu = true;
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) lume.model(i ? 'boxa1' : 'boxa2', lat * .085, x + s * lat * .56, y + i * lat * .086, z + m.z * .05);
  for (let i = 0; i < raze; i++) { const k = i / (raze - 1) - .5, rx = x + k * lat * .95; lume.model('reflector', lat * .05, rx, y + m.y * .98, z - m.z * .1); lume.fascicul(rx, y + m.y, z - m.z * .12, i % 2 ? a : b, { lung: lat * 1.5, raza: lat * .075, aplecat: -k * 1.1, putere: .55 }); }
  if (inalta) for (const s of [-1, 1]) mascota(lume, x + s * lat * .74, y, z + m.z * .1, inalta);
}
function mascota(lume, x, y, z, inalt) {
  const m = lume.corp(new T.PlaneGeometry(inalt * .509, inalt), new T.MeshBasicMaterial({ map: lume.R.poze.mascota, transparent: true, alphaTest: .4, color: 0xe6dcea, fog: false }), { la: [x, y + inalt / 2, z] }); m.userData.viu = true;
  lume.misca(t => { m.position.y = y + inalt / 2 + Math.sin(t * 1.3 + x) * inalt * .018; m.rotation.z = Math.sin(t * .9 + x) * .03; });
}
export function roata(lume, x, y, z, inalt) {
  const N = 56, raza = inalt * .41, g = new T.Group(), m = lume.copii(new T.SphereGeometry(inalt * .011, 8, 6), aprins(0xffffff, 1), N), c = new T.Color(), mm = new T.Matrix4(); lume.model('roata', inalt, x, y, z);
  for (let i = 0; i < N; i++) { const u = i * 2 / N * Math.PI, r = i % 2 ? raza : raza * .72; m.setMatrixAt(i, mm.makeTranslation(Math.cos(u) * r, Math.sin(u) * r, 0)); m.setColorAt(i, c.set(i % 4 < 2 ? lume.ton.a : TURCOAZ).multiplyScalar(2.2)); }
  g.position.set(x, y + inalt * .555, z + inalt * .06); g.userData.viu = true; g.add(m); lume.scena.add(g); lume.misca((t, dt) => { g.rotation.z -= .21 * dt; });
}
export function palmier(lume, x, y, z, inalt, inchis) { lume.model(Math.random() < .5 ? 'palmier1' : 'palmier2', inalt, x, y, z, { ry: Math.random() * 6, culori: inchis ? { '*': { intuneca: .5 } } : undefined }); }
/* Mai multe cutii unite într-o singură geometrie. */
export const lipite = g => { const u = mergeGeometries(g); g.forEach(x => x.dispose()); return u; };
