/* Aduce modelele, texturile și cerurile. Calculatorul le ia pe cele mari, telefonul pe cele mici. */
import { panzaGoala } from '../../nucleu/pete2d.js';
import { T } from '../../nucleu/lume3d.js';
import { GLTFLoader } from '/nibiru/arcade/biblioteci/three/extra/GLTFLoader.js';
import { HDRLoader } from '/nibiru/arcade/biblioteci/three/extra/HDRLoader.js';
import { MeshoptDecoder } from '/nibiru/arcade/biblioteci/three/extra/meshopt_decoder.module.js';
import { mergeGeometries } from '/nibiru/arcade/biblioteci/three/extra/BufferGeometryUtils.js';
const MODELE = ['shoe', 'glasses', 'candle', 'toycar', 'car', 'gamepad', 'ball', 'ovalball', 'boombox', 'cassette', 'buns', 'emu', 'rider', 'rock1', 'rock3', 'rock5', 'rock7', 'cliff1', 'cliff2', 'boulder', 'tree1', 'tree2'];
const SUPRAFETE = ['red_sand', 'moon_02', 'metal_plate_02', 'blue_metal_plate', 'rusty_metal_02', 'concrete_panels'], PLANETE = ['saturn', 'jupiter', 'mars', 'venus'], LUMI = ['orbita', 'desert', 'luna', 'apus', 'tunel'], PANTOFI = ['mocha', 'olive', 'phantom', 'pink'], CERURI = ['space', 'moon', 'desert', 'sunset'];

export async function resurse(baza, A, randor, laPas) {
  const M = baza + 'm/', mare = M + A.dosar, glb = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), poze = new T.TextureLoader(), R = { model: {}, plan: {}, planeta: {}, fereastra: {}, pantof: {}, cer: {}, lumina: {} };
  let cerute = 0, sosite = 0; const toate = [], cere = (p, pune) => { cerute++; toate.push(p.then(x => { pune(x); laPas(++sosite / cerute); })); };
  const poza = (url, { culoare = true, repeta } = {}) => poze.loadAsync(url).then(t => { t.colorSpace = culoare ? T.SRGBColorSpace : T.NoColorSpace; if (repeta) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = A.d(8, 2); return t; });
  for (const n of MODELE) cere(glb.loadAsync(`${mare}${n}.glb`), g => { R.model[n] = g.scene; });
  for (const n of SUPRAFETE) { R.plan[n] = {}; for (const f of 'dnr') cere(poza(`${mare}t_${n}_${f}.webp`, { culoare: f === 'd', repeta: true }), t => { R.plan[n][f] = t; }); }
  for (const n of PLANETE) cere(poza(`${mare}p_${n}.webp`), t => { R.planeta[n] = t; });
  for (const n of LUMI) cere(poza(`${mare}w_${n}.webp`), t => { R.fereastra[n] = t; });
  for (const n of PANTOFI) cere(poza(`${mare}shoe_${n}.webp`, { repeta: true }), t => { t.flipY = false; R.pantof[n] = t; });
  for (const n of CERURI) cere(poza(`${mare}sky_${n}.jpg`), t => { t.wrapS = T.RepeatWrapping; R.cer[n] = t; });
  cere(poza(M + 'inel.png'), t => { R.inel = t; });
  let neon; cere(new HDRLoader().loadAsync(M + 'neon.bin'), t => { t.mapping = T.EquirectangularReflectionMapping; neon = t; });
  await Promise.all(toate);
  /* Lumina și reflexiile fiecărei lumi vin din cerul ei; spațiul și tunelul folosesc un studio cu neoane. */
  const fabrica = new T.PMREMGenerator(randor);
  R.tinte = []; const lumineaza = t => { const r = fabrica.fromEquirectangular(t); R.tinte.push(r); return r.texture; };
  for (const n of ['moon', 'desert', 'sunset']) { const sursa = A.mic ? micsorat(R.cer[n]) : R.cer[n]; R.lumina[n] = lumineaza(sursa); if (A.mic) sursa.dispose(); }
  R.lumina.neon = R.lumina.space = lumineaza(neon); neon.dispose(); fabrica.dispose();
  return R;
}
function micsorat(t) { const c = panzaGoala(1024, 512); c.getContext('2d').drawImage(t.image, 0, 0, 1024, 512); const m = new T.CanvasTexture(c); m.colorSpace = t.colorSpace; return m; }

/* Un model devine listă de piese { geo, mat }: câte una pentru fiecare material. „mare” = latura cea mai lungă, „jos” = stă cu baza pe zero. */
export function piese(radacina, { mare, jos } = {}) {
  radacina.updateMatrixWorld(true); const grupe = new Map();
  radacina.traverse(o => { if (o.isMesh) (grupe.get(o.material) ?? grupe.set(o.material, []).get(o.material)).push(o); });
  const lista = [...grupe].map(([mat, obiecte]) => {
    const cuUv = obiecte.every(o => o.geometry.attributes.uv), g = obiecte.map(o => desfacut(o.geometry, cuUv).applyMatrix4(o.matrixWorld)), geo = g.length > 1 ? mergeGeometries(g) : g[0];
    if (!geo.attributes.normal) geo.computeVertexNormals(); return { geo, mat };
  });
  if (mare || jos) {
    const cutie = new T.Box3(); for (const { geo } of lista) { geo.computeBoundingBox(); cutie.union(geo.boundingBox); }
    const c = cutie.getCenter(new T.Vector3()), m = cutie.getSize(new T.Vector3()), k = mare ? mare / Math.max(m.x, m.y, m.z) : 1, mut = new T.Matrix4().makeScale(k, k, k).multiply(new T.Matrix4().makeTranslation(-c.x, jos ? -cutie.min.y : -c.y, -c.z));
    for (const { geo } of lista) geo.applyMatrix4(mut);
  }
  for (const { geo } of lista) { geo.computeBoundingBox(); geo.computeBoundingSphere(); }
  return lista;
}
/* Modelele vin comprimate pe 8 sau 16 biți; aici coordonatele devin numere obișnuite, ca să se poată uni și muta. */
function desfacut(g, cuUv) {
  const r = new T.BufferGeometry();
  for (const nume of cuUv ? ['position', 'normal', 'uv'] : ['position', 'normal']) { const a = g.attributes[nume]; if (!a) continue; const s = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) s[i * a.itemSize + k] = a.getComponent(i, k); r.setAttribute(nume, new T.BufferAttribute(s, a.itemSize)); }
  r.setIndex(g.index ? Array.from(g.index.array) : Array.from({ length: g.attributes.position.count }, (_, i) => i)); return r;
}
export function grupeaza(lista, umbra = false) { const g = new T.Group(); for (const { geo, mat } of lista) { const m = new T.Mesh(geo, mat); m.castShadow = umbra; g.add(m); } return g; }
/* Pe telefon materialele scumpe (lac, sticlă) devin materiale obișnuite. */
export const ieftin = (A, m) => A.mic && m.isMeshPhysicalMaterial ? T.MeshStandardMaterial.prototype.copy.call(new T.MeshStandardMaterial(), m) : m;
