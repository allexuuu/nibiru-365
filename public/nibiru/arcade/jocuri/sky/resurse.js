/* Încarcă modelele și imaginile și le pregătește: un model devine câteva piese gata de desenat, centrate și aduse la mărimea cerută. */
import { panzaGoala } from '../../nucleu/pete2d.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { GLTFLoader } from '/nibiru/arcade/biblioteci/three/extra/GLTFLoader.js';
import { MeshoptDecoder } from '/nibiru/arcade/biblioteci/three/extra/meshopt_decoder.module.js';
import { mergeGeometries } from '/nibiru/arcade/biblioteci/three/extra/BufferGeometryUtils.js';
import { dupa } from '../../nucleu/insertii.js';
import { OBIECTE, ROCI } from './date.js';

const MODELE = ['astro', 'hawk', 'jet', ...ROCI, ...Object.keys(OBIECTE)];
/* Au două variante: cea mare pentru calculator și cea cu „m_” în față pentru telefon. */
const DUBLE = { astro_d: 1, astro_r: 0, astro_n: 0, gate: 1, sky_day: 1, sky_space: 1, europa: 1, earth: 1, eclouds: 0, moon: 1, mars: 1, jupiter: 1, saturn: 1 };
const SIMPLE = { 'c0.webp': 1, 'c1.webp': 1, 'c2.webp': 1, 'c3.webp': 1, 'c4.webp': 1, 'puff.webp': 1, 'pink.webp': 1, 'ring.png': 1, 'sticker.jpg': 1, 'jet.webp': 1 };
const SE_ROTESC = ['sky_space', 'earth', 'eclouds', 'moon', 'mars', 'jupiter', 'saturn', 'pink'];

export async function incarca(baza, telefon, laProgres) {
  const poze = [...Object.entries(DUBLE).map(([n, color]) => [n, (telefon ? 'm_' : '') + n + '.webp', color]), ...Object.entries(SIMPLE).map(([f, color]) => [f.split('.')[0], f, color])];
  const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), imagini = new T.TextureLoader(), total = poze.length + MODELE.length;
  const r = { modele: {}, tex: {} }; let gata = 0; const pas = () => laProgres(++gata / total);
  await Promise.all([
    ...MODELE.map(async n => { r.modele[n] = (await gltf.loadAsync(`${baza}m/${n}.glb`)).scene; pas(); }),
    ...poze.map(async ([n, fisier, color]) => { const t = await imagini.loadAsync(`${baza}m/${fisier}`); if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = n === 'gate' || n === 'jet' ? 8 : 4; r.tex[n] = t; pas(); }),
  ]);
  for (const n of SE_ROTESC) r.tex[n].wrapS = T.RepeatWrapping;
  r.tex.jupiter.wrapT = T.RepeatWrapping;
  for (const n of ['astro_d', 'astro_n', 'astro_r']) r.tex[n].flipY = false;
  return r;
}

/* Lumină pe margini: conturul se aprinde când suprafața fuge de privire. „culoare” e un Color ținut de cine cheamă și se poate schimba oricând. */
export function cuContur(material, culoare, putere = 2.6) {
  material.onBeforeCompile = s => {
    s.uniforms.contur = { value: culoare };
    s.fragmentShader = dupa(s.fragmentShader, {
      common: 'uniform vec3 contur;',
      emissivemap_fragment: `float fuga = saturate(abs(dot(normal, normalize(vViewPosition)))); totalEmissiveRadiance += pow(1. - fuga, ${putere.toFixed(2)}) * contur;`,
    });
  };
  material.customProgramCacheKey = () => 'sky-contur' + putere;
  return material;
}

/* Atributele comprimate (întregi, amestecate) devin numere obișnuite, ca să poată fi unite și scalate. */
function simplu(atribut) {
  const { count, itemSize } = atribut, f = new Float32Array(count * itemSize);
  for (let i = 0; i < count; i++) for (let k = 0; k < itemSize; k++) f[i * itemSize + k] = atribut.getComponent(i, k);
  return new T.BufferAttribute(f, itemSize);
}

/* Întoarce [{ geo, mat }]. Bucățile cu poză își păstrează materialul; cele doar colorate se unesc într-una singură, cu culoarea pe vârfuri. */
export function piese(model, marime) {
  const grupe = new Map(), colorat = new T.MeshStandardMaterial({ vertexColors: true }), fara = new Set(), cutie = new T.Box3();
  model.updateMatrixWorld(true);
  model.traverse(o => {
    if (!o.isMesh) return;
    const sursa = o.material, geo = new T.BufferGeometry();
    for (const n of ['position', 'normal', 'uv']) if (o.geometry.attributes[n]) geo.setAttribute(n, simplu(o.geometry.attributes[n]));
    const n = geo.attributes.position.count;
    geo.setIndex(o.geometry.index ? Array.from(o.geometry.index.array) : Array.from({ length: n }, (_, i) => i));
    geo.applyMatrix4(o.matrixWorld);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    if (sursa.map) { if (!geo.attributes.uv) geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2)); }
    else { fara.add(sursa); geo.deleteAttribute('uv'); const c = new Float32Array(n * 3); for (let i = 0; i < n; i++) sursa.color.toArray(c, i * 3); geo.setAttribute('color', new T.BufferAttribute(c, 3)); }
    const cheie = sursa.map ? sursa : colorat; grupe.has(cheie) ? grupe.get(cheie).push(geo) : grupe.set(cheie, [geo]);
  });
  if (fara.size) { const medie = k => [...fara].reduce((s, m) => s + m[k], 0) / fara.size; colorat.roughness = medie('roughness'); colorat.metalness = Math.min(.6, medie('metalness')); }
  const gata = [...grupe].map(([m, g]) => {
    const geo = g.length > 1 ? mergeGeometries(g) : g[0]; geo.computeBoundingBox(); cutie.union(geo.boundingBox);
    const mat = m === colorat ? colorat : new T.MeshStandardMaterial({ map: m.map, normalMap: m.normalMap, normalScale: m.normalScale, roughnessMap: m.roughnessMap, metalnessMap: m.metalnessMap, color: m.color, roughness: m.roughness, metalness: m.metalness, alphaTest: m.alphaTest });
    return { geo, mat };
  });
  const c = cutie.getCenter(new T.Vector3()), d = cutie.getSize(new T.Vector3()), k = marime / Math.max(d.x, d.y, d.z);
  for (const { geo } of gata) { geo.translate(-c.x, -c.y, -c.z).scale(k, k, k); geo.computeBoundingSphere(); }
  return gata;
}

export function panza(l, i, desen, culoare = true) {
  const c = panzaGoala(l, i); desen(c.getContext('2d'));
  const t = new T.CanvasTexture(c); if (culoare) t.colorSpace = T.SRGBColorSpace; return t;
}
