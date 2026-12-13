/* Încarcă pozele și modelele și le face „piese”: o formă și un material pentru fiecare bucată, gata de desenat în multe copii deodată. */
import { cuprins } from '../../nucleu/aparat.js';
import { T } from '../../nucleu/lume3d.js';
import { GLTFLoader } from '/nibiru/arcade/biblioteci/three/extra/GLTFLoader.js';
import { MeshoptDecoder } from '/nibiru/arcade/biblioteci/three/extra/meshopt_decoder.module.js';
import { mergeGeometries } from '/nibiru/arcade/biblioteci/three/extra/BufferGeometryUtils.js';
import { MASINI } from './date.js';
import { vopseaMasina, frunze } from './materiale.js';
import { monede } from './monede.js';
const POZE = 'vitrina covor balcon tapet usa scara mozaic cutii usabloc parchet_c parchet_n elemente zid inalta beton_c beton_n pamant_c pamant_n as2_d as2_n asm pav_d pav_n ier_d ver_d bA_a bA_n bB_a bB_n dec fir cer_zi cer_seara nib_pavaj_color nib_pavaj_normal nib_pavaj_arm nib_iarba_color nib_iarba_normal copaci tabla_n tabla_r lemn_c lemn_n'.split(' ');
const FARA_CULOARE = /(_n|_r|_arm|_normal|asm)$/, CURTE = 'bush bench hydrant utilbox trashbag cardboard tyre bike garage swing slide seesaw climber trashcan'.split(' '), STRADA = { tomberon: .74, container: 3.7, caine: .95, gunoi: 1.9, canapea: 2.05, tv: .8, masuta: .85 };
export const OAMENI = ['pete', 'josh', 'adam', 'suzie', 'megan', 'sophie', 'boss', 'lewis', 'louise', 'kate', 'martha', 'elizabeth'];

export async function resurse(baza, A, laPas, oprit) {
  const D = `${baza}m/${A.mic ? 'mic' : 'mare'}/`, glb = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), poze = new T.TextureLoader(), R = { poza: {}, om: {}, lib: {}, seara: [] }; let cerute = 0, sosite = 0; const toate = [];
  const cere = (p, pune) => { cerute++; toate.push(p.then(x => { if (oprit()) return; pune(x); laPas(++sosite / cerute); })); }, model = (n, pune) => cere(glb.loadAsync(D + n + '.glb'), g => pune(g.scene, g));
  for (const n of POZE) cere(poze.loadAsync(D + n + '.webp'), t => { t.colorSpace = FARA_CULOARE.test(n) ? T.NoColorSpace : T.SRGBColorSpace; t.anisotropy = A.d(8, 4); R.poza[n] = t; });
  cere(fetch(baza + 'm/clipuri.bin').then(r => { if (!r.ok) throw new Error('mișcările nu s-au încărcat'); return r.arrayBuffer(); }), b => { R.clipuri = miscari(b); }); cere(fetch(baza + 'm/lumina_zi.bin').then(r => r.arrayBuffer()), b => { R.luminaZi = b; });
  const L = R.lib;
  for (const n in STRADA) model(n, s => { L[n] = potrivit(s, STRADA[n]); });
  for (const n in MASINI) model('auto_' + n, s => { const m = marime(s); if (m.x > m.z * 1.15) s.rotation.y = Math.PI / 2; L['auto_' + n] = potrivit(s, MASINI[n]).map(p => ({ geo: p.geo, mat: vopseaMasina(p.mat) })); });
  for (const n of CURTE) model(n, s => { L['p_' + n] = piese(s); });
  for (const n of ['a', 'b', 'small']) for (const [f, l] of [['copac_', 'copac_'], ['copac_des_', 'des_']]) if (f === 'copac_' || !A.usor) model(f + n, s => { L[l + n] = piese(s).map(p => ({ geo: p.geo, mat: /leaf/i.test(p.mat.name) ? frunze(p.mat) : Object.assign(p.mat, { roughness: .9, envMapIntensity: .9 }) })); });
  for (const n of ['piata', 'standuri', 'recuzita', 'cos']) model(n, s => { for (const c of [...s.children]) L[c.name] = { brut: c, din: n }; });
  for (const n of ['arcada', 'balon', 'jardiniera']) model(n, s => { R[n] = s; });
  model('selly', (s, g) => { R.selly = g; }); model('jandarm', (s, g) => { R.jandarm = g; }); for (const n of OAMENI.slice(0, A.mic ? 6 : 12)) model('om_' + n, (s, g) => { R.om[n] = g; });
  await Promise.all(toate); if (oprit()) return R;
  festival(R); L.moneda_ro = monede.lei(); L.moneda_nb = monede.nibiru(A.d(32, 18)); compuse(L); return R;
}
const marime = o => new T.Box3().setFromObject(o).getSize(new T.Vector3());

/* Un model devine listă de piese, câte una pentru fiecare material, cu toate mutările deja făcute. „mut” = încă o mutare pe deasupra. */
export function piese(rad, mut) {
  rad.updateMatrixWorld(true); const grupe = new Map(), inapoi = rad.parent ? rad.parent.matrixWorld.clone().invert() : null;
  rad.traverse(o => { if (o.isMesh && o.material.visible) { const l = grupe.get(o.material) ?? []; l.push(o); grupe.set(o.material, l); } });
  return [...grupe].map(([mat, l]) => { const g = l.map(o => { const m = o.matrixWorld.clone(); if (inapoi) m.premultiply(inapoi); if (mut) m.premultiply(mut); return simple(o.geometry, m, mat); }); return { geo: g.length > 1 ? mergeGeometries(g) : g[0], mat }; });
}
/* Modelele vin strânse pe 8 sau 16 biți; aici coordonatele redevin numere obișnuite, ca să se poată muta și uni. */
function simple(g, m, mat) {
  const r = new T.BufferGeometry(), n = g.attributes.position.count, v = new T.Vector3(), N = new T.Matrix3().getNormalMatrix(m), loc = new Float32Array(n * 3), nor = new Int8Array(n * 4), p = g.attributes.position, q = g.attributes.normal, u = g.attributes.uv;
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(loc, i * 3); if (q) { v.fromBufferAttribute(q, i).applyMatrix3(N).normalize(); nor[i * 4] = v.x * 127; nor[i * 4 + 1] = v.y * 127; nor[i * 4 + 2] = v.z * 127; } }
  r.setAttribute('position', new T.BufferAttribute(loc, 3)); r.setAttribute('normal', new T.BufferAttribute(nor, 4, true)); const uv = new Float32Array(n * 2); if (u) for (let i = 0; i < n; i++) { uv[i * 2] = u.getX(i); uv[i * 2 + 1] = u.getY(i); } r.setAttribute('uv', new T.BufferAttribute(uv, 2));
  if (mat.vertexColors && g.attributes.color) { const c = g.attributes.color, k = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { k[i * 4] = c.getX(i) * 255; k[i * 4 + 1] = c.getY(i) * 255; k[i * 4 + 2] = c.getZ(i) * 255; k[i * 4 + 3] = 255; } r.setAttribute('color', new T.BufferAttribute(k, 4, true)); }
  r.setIndex(g.index ? Array.from(g.index.array) : Array.from({ length: n }, (_, i) => i)); if (m.determinant() < 0) { const a = r.index.array; for (let i = 0; i < a.length; i += 3) [a[i], a[i + 1]] = [a[i + 1], a[i]]; } return r;
}
/* Așază modelul cu baza pe zero și cu latura cea mai lungă (pe orizontală) cât se cere. */
export function potrivit(rad, latura, inainte) {
  rad.updateMatrixWorld(true); const c = new T.Box3().setFromObject(rad), m = c.getSize(new T.Vector3()), o = c.getCenter(new T.Vector3()), k = latura / Math.max(m.x, m.z), mut = new T.Matrix4().makeScale(k, k, k).multiply(new T.Matrix4().makeTranslation(-o.x, -c.min.y, -o.z)); if (inainte) mut.premultiply(inainte); return piese(rad, mut);
}
/* aceeași piesă, mutată: pentru obiecte făcute din mai multe bucăți */
const mutat = (l, x, y, z, rot = 0, k = 1) => { const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), rot), new T.Vector3(k, k, k)); return l.map(p => ({ geo: p.geo.clone().applyMatrix4(m), mat: p.mat })); };
function uneste(...liste) { const g = new Map(); for (const p of liste.flat()) (g.get(p.mat) ?? g.set(p.mat, []).get(p.mat)).push(p.geo); return [...g].map(([mat, l]) => ({ geo: l.length > 1 ? mergeGeometries(l) : l[0], mat })); }

/* Festivalul: luminile modelelor țin minte cât de tari devin noaptea. */
function festival(R) {
  const L = R.lib, vazute = new Set(), tn = R.poza.tabla_n, tr = R.poza.tabla_r; for (const t of [tn, tr]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(.4, .4); }
  for (const n in L) {
    if (!L[n].brut) continue; const { brut, din } = L[n];
    brut.traverse(o => { if (!o.isMesh || vazute.has(o.material)) return; const m = o.material; vazute.add(m); for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = 8;
      if (din === 'cos') { if (/^(mov|rozm|galben)$/.test(m.name)) Object.assign(m, { normalMap: tn, roughnessMap: tr, roughness: .8, metalness: .1 }); }
      if (m.emissiveIntensity > 1) m.emissiveIntensity = Math.min(m.emissiveIntensity, 2.4);
      if (din !== 'recuzita' && m.emissiveIntensity > 0 && (m.emissiveMap || m.emissive.r + m.emissive.g + m.emissive.b > 0)) R.seara.push({ m, zi: m.emissiveIntensity, plus: /^f_hotel/.test(m.name) ? 3 : /^pin_/.test(m.name) ? .5 : /^f_/.test(m.name) ? .25 : 1 }); });
    L[n] = piese(brut);
  }
  L.balon = potrivit(R.balon, 13); R.jardiniera.traverse(o => { if (o.isMesh) Object.assign(o.material, { metalnessMap: null, roughnessMap: null, metalness: 0, roughness: .85 }).color.set('#e6e9d6'); }); L.jardiniera = potrivit(R.jardiniera, 1.7);
  /* arcada de la intrare: poarta turtită, trei inele de neon și plăcuța NIBIRU deasupra */
  R.arcada.traverse(o => { if (o.isMesh) o.material.envMapIntensity = 1.6; }); const arc = potrivit(R.arcada, 16, new T.Matrix4().makeScale(1, 1, .45)), taie = Math.asin(-3.3 / 5.45), inel = [];
  for (const [z, c] of [[1.75, '#ff2f96'], [-1.75, '#ff2f96'], [0, '#8a4bff']]) { const g = new T.TorusGeometry(5.42, .07, 8, 64, Math.PI - 2 * taie).rotateZ(taie).translate(0, 3.37, z), mat = new T.MeshStandardMaterial({ color: 0, emissive: c, emissiveIntensity: 3 }); inel.push({ geo: g, mat }); }
  L.arcada = [...arc, ...inel, ...mutat(L.placa, 0, 10.25, 1.98, 0, .93)]; L.butoi3 = uneste(mutat(L.butoi, -.42, 0, .1), mutat(L.butoi, .42, 0, -.1), mutat(L.butoi, 0, 0, -.6), mutat(L.butoi, 0, .87, -.1));
}
function compuse(L) { L.tomberoane = uneste(mutat(L.tomberon, -.42, 0, 0, Math.PI - .1), mutat(L.tomberon, .42, 0, 0, Math.PI + .12)); }

/* Mișcările lui Selly și ale jandarmilor: rotiri pe 16 biți, câte una pentru fiecare os și cadru. */
function miscari(b) {
  const n = new DataView(b).getUint32(0, true), cap = cuprins(b, n), d = new Int16Array(b, 4 + n), r = {}; let o = 0;
  for (const [nume, durata, N, piste] of cap) { const timp = Float32Array.from({ length: N }, (_, i) => durata * i / (N - 1)), l = []; for (const [os, k, cate, sc] of piste) { const v = new Float32Array(cate * k); for (let i = 0; i < v.length; i++) v[i] = d[o++] / 32767 * sc; l.push(new (k === 3 ? T.VectorKeyframeTrack : T.QuaternionKeyframeTrack)(`${os}.${k === 3 ? 'position' : 'quaternion'}`, cate === 1 ? [0] : timp, v)); } r[nume] = new T.AnimationClip(nume, durata, l); }
  return r;
}
