/* Cele 14 obiecte de colecție: date, raritate și modele (adidașii sunt același model cu altă textură, burgerul e construit aici). */
import { T } from '../../nucleu/lume3d.js';
import { piese, grupeaza, ieftin } from './resurse.js';
export const RARITATI = { 1: { nume: 'Comun', culoare: 0x5fd0ff, hex: '#5fd0ff', puncte: 250 }, 2: { nume: 'Rar', culoare: 0xc07bff, hex: '#c07bff', puncte: 500 }, 3: { nume: 'Legendar', culoare: 0xffb531, hex: '#ffb531', puncte: 1000 } };
export const OBIECTE = [
  ['mocha', 'Adidași Mocha', 'Air Jordan 1 × Cactus Jack', 2019, 3], ['pink', 'Adidași Pink Pack', 'Air Jordan 1 Low × Cactus Jack', 2026, 3], ['olive', 'Adidași Olive', 'Air Jordan 1 Low × Cactus Jack', 2023, 2], ['phantom', 'Adidași Phantom', 'Air Jordan 1 Low × Cactus Jack', 2022, 2],
  ['emu', 'Astronautul', 'Concertul Astronomical din Fortnite', 2020, 3], ['glasses', 'Ochelari', 'Oakley × Cactus Jack', 2026, 2], ['gamepad', 'Controller', 'PlayStation × Cactus Jack', 2020, 2], ['burger', 'Burger', 'McDonald’s × Cactus Jack', 2020, 1], ['candle', 'Lumânare', 'Byredo × Cactus Jack', 2020, 1],
  ['ball', 'Minge de fotbal', 'FC Barcelona × Cactus Jack', 2025, 1], ['ovalball', 'Minge ovală', 'Mitchell & Ness × Cactus Jack', 2024, 1], ['toycar', 'Slab de Houston', 'Mașinile din orașul lui', 0, 2], ['boombox', 'Boombox', 'Muzica din Houston', 0, 1], ['cassette', 'Casetofon', 'Mixtape-urile de început', 2013, 1],
].map(([id, nume, fel, an, raritate]) => ({ id, nume, fel, an, raritate, ...(({ hex, puncte }) => ({ hex, puncte }))(RARITATI[raritate]) }));
const MARIME = { emu: 2.5, candle: 2, ball: 1.35, glasses: 2.1 };

/* Întoarce { id: model centrat }, gata de copiat pe pistă. */
export function modele(A, R) {
  const gata = {}, pantof = piese(R.model.shoe, { mare: 2 });
  for (const n of ['mocha', 'olive', 'phantom', 'pink']) gata[n] = grupeaza(pantof.map(({ geo, mat }) => { const m = mat.clone(), vechi = mat.map; m.map = R.pantof[n]; m.map.channel = vechi.channel; m.map.offset.copy(vechi.offset); m.map.repeat.copy(vechi.repeat); m.envMapIntensity = 1.2; return { geo, mat: ieftin(A, m) }; }));
  for (const n of ['glasses', 'candle', 'toycar', 'gamepad', 'ball', 'ovalball', 'cassette', 'boombox', 'emu']) {
    const l = piese(R.model[n], { mare: MARIME[n] ?? 1.9 });
    for (const p of l) { const m = p.mat.clone(); m.envMapIntensity = 1.25; if (m.transmission > 0) geam(m, n === 'glasses'); if (n === 'ball') m.color.set(0xfff0da); p.mat = ieftin(A, m); }
    gata[n] = grupeaza(l);
  }
  const flacara = new T.Mesh(new T.SphereGeometry(.07, 12, 12).scale(1, 2.1, 1), new T.MeshBasicMaterial({ color: new T.Color(5, 2.2, .5) })); flacara.position.y = .72; gata.candle.add(flacara);
  gata.burger = burger(R); gata.burger.scale.setScalar(1.5);
  for (const n in gata) { const g = gata[n], c = new T.Box3().setFromObject(g).getCenter(new T.Vector3()); g.position.sub(c); const rama = new T.Group(); rama.add(g); gata[n] = rama; g.traverse(o => { if (o.geometry) o.geometry.userData.comun = true; }); }
  return gata;
}
/* Sticla adevărată ar cere încă un desen al întregii scene; lentila devine metal lucios, paharul doar transparent. */
function geam(m, lentila) {
  m.transmission = 0; m.thickness = 0; m.transmissionMap = null;
  if (lentila) { m.color.set(0x3a1450); m.metalness = .9; m.roughness = .06; m.iridescence = 1; return; }
  Object.assign(m, { transparent: true, opacity: .28, roughness: .05, metalness: 0, depthWrite: false, map: null, metalnessMap: null, roughnessMap: null, side: T.DoubleSide }); m.color.set(0xffc9b0);
}
/* Burgerul: chifla scanată, tăiată în două, cu carne, brânză, salată și susan între ele. */
function burger(R) {
  const [chifla] = piese(R.model.buns), p = chifla.geo.attributes.position, g = new T.Group(), pune = (geo, mat, y = 0) => { const m = new T.Mesh(geo, mat); m.position.y = y; g.add(m); return m; }, std = o => new T.MeshStandardMaterial(o);
  const sir = chifla.geo.index.array, ales = []; for (let i = 0; i < sir.length; i += 3) if (Math.abs(p.getX(sir[i])) < .062) ales.push(sir[i], sir[i + 1], sir[i + 2]);
  const una = chifla.geo.clone(); una.setIndex(ales); const intreaga = una.toNonIndexed().center(); intreaga.computeBoundingBox(); const m = intreaga.boundingBox.getSize(new T.Vector3()); intreaga.scale(1.1 / m.x, .66 / m.y, 1.1 / m.z);
  const indoaie = (geo, cum) => { const q = geo.attributes.position; for (let i = 0; i < q.count; i++) cum(q, i, q.getX(i), q.getY(i), q.getZ(i)); geo.computeVertexNormals(); return geo; };
  const jumatate = f => { const c = intreaga.clone(), q = c.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, f(q.getY(i))); return c; };
  const paine = chifla.mat.clone(); paine.color.set(0xe0a060); const sus = jumatate(y => Math.max(y, -.03)), jos = jumatate(y => Math.min(y, -.05) * .8); pune(sus, paine, .15); pune(jos, paine, -.15);
  const carne = indoaie(new T.CylinderGeometry(.54, .54, .13, 60, 3), (q, i, x, y, z) => { const u = Math.atan2(z, x), k = 1 + .025 * Math.sin(u * 9 + y * 40) + .02 * Math.sin(u * 23); q.setX(i, x * k); q.setZ(i, z * k); }), prajita = std({ map: R.plan.rusty_metal_02.d, normalMap: R.plan.moon_02.n, color: 0x9a5a38, roughness: .55 }); pune(carne, prajita, -.14); pune(carne, prajita, .02);
  const branza = indoaie(new T.BoxGeometry(.98, .03, .98, 14, 1, 14), (q, i, x, y, z) => { const r = Math.hypot(x, z); if (r > .5) q.setY(i, y - (r - .5) * .8); }), galben = std({ color: 0xffa915, roughness: .35 }); pune(branza, galben, -.06); pune(branza, galben, .1).rotation.y = .7;
  const salata = indoaie(new T.RingGeometry(.3, .64, 110, 5), (q, i, x, y) => { const r = Math.hypot(x, y), u = Math.atan2(y, x), k = (r - .3) / .34; q.setXYZ(i, x * (1 + .05 * Math.sin(u * 5) * k), .07 * k * Math.sin(u * 17 + 2 * Math.sin(u * 3)) - .03 * k, y * (1 + .05 * Math.cos(u * 7) * k)); }); pune(salata, std({ color: 0x4f9a24, roughness: .5, side: T.DoubleSide }), .14);
  const q = sus.attributes.position, varf = []; for (let i = 0; i < q.count; i += 3) if (q.getY(i) > .17) varf.push(i);
  const susan = new T.InstancedMesh(new T.SphereGeometry(.02, 8, 6), std({ color: 0xf6e3b4, roughness: .5 }), 70), loc = new T.Object3D(); loc.scale.set(1.5, .6, .9);
  for (let i = 0; i < 70; i++) { const k = varf[i * 197 % varf.length]; loc.position.set(q.getX(k), q.getY(k) + .15, q.getZ(k)); loc.rotation.y = i * 2.4; loc.updateMatrix(); susan.setMatrixAt(i, loc.matrix); } g.add(susan);
  return g;
}
