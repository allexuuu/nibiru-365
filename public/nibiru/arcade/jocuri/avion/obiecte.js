/* Ce întâlnești în zbor: telefoane uriașe care sună și din care țâșnesc bancnote, butoane „mod avion”, căști aurii, veste de salvare. Totul e model 3D sau poză. */
import { LUMINA } from '../../nucleu/gl.js';
import { inainte } from '../../nucleu/insertii.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { sansa, tine, lin, panza, telefon, poza, TURA } from './nuante.js';
import { ia3D } from './avion.js';

/* Mărimi pentru raza 1: lung = latura cea mai lungă, cutie = jumătățile cutiei de ciocnire, sus = de unde ies banii, rot = cât e întors spre tine. */
export const PIEDICI = {
  smart: { model: 'telefon', lung: 2.9, axa: 'y', cutie: [.68, 1.3, .3], sus: 1.35, rot: [-.35, .35], joc: .22, aspru: .25, metal: 0 },
  retro: { model: 'retro', lung: 2.3, axa: 'x', cutie: [.92, .82, .6], sus: .8, rot: [-.45, .45], joc: .35, aspru: .22, metal: 0 },
  clapa: { model: 'clapa', lung: 3, axa: 'y', cutie: [.6, 1.3, .35], sus: 1.2, rot: [-.4, .4], joc: .3, aspru: .3, metal: 0 },
};
const FELURI = Object.keys(PIEDICI);
const DINTR_UNA = 11;

/* Bancnota: o foaie puțin ondulată, cu aceeași poză pe ambele fețe. */
function foaie(l, h) { const g = new T.PlaneGeometry(l, h, 8, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / l * 5.2) * l * .07); g.computeVertexNormals(); return g; }

export async function facObiecte(scena, U) {
  const [bancnota, ecran, buton, pozaVesta, ...modele] = await Promise.all([poza('lei100.webp'), poza('apel.webp'), poza('buton.webp'), poza('vesta.webp'), ...FELURI.map(n => ia3D(PIEDICI[n].model + '.glb', PIEDICI[n])), ia3D('casti.glb', { lung: 1.9, axa: 'y' })]);
  /* O margine subțire de lumină, ca obiectele să se desprindă de cer. */
  const pregateste = (m, aspru, contur) => { m.roughness = aspru; m.metalness = Math.min(m.metalness, .0); m.roughnessMap = m.metalnessMap = null; m.side = T.DoubleSide; if (m.map) m.map.anisotropy = 4; m.onBeforeCompile = s => { s.uniforms.uLuminat = U.uLuminat; s.fragmentShader = inainte('uniform vec3 uLuminat;\n' + s.fragmentShader, { opaque_fragment: `outgoingLight+=uLuminat*pow(1.-abs(dot(normalize(vViewPosition),normal)),3.)*${contur};` }); }; m.customProgramCacheKey = () => 'av-' + contur; return m; };
  FELURI.forEach((n, i) => { pregateste(modele[i].mat, PIEDICI[n].aspru, '.22').metalness = PIEDICI[n].metal; }); const tel = modele[0], casti = modele[3]; for (const m of [modele[1].mat, modele[2].mat]) { m.emissive = new T.Color('#fff'); m.emissiveMap = m.map; m.emissiveIntensity = m === modele[2].mat ? .06 : .4; } pregateste(casti.mat, .22, '.3'); casti.mat.metalness = .6; casti.mat.emissive = new T.Color('#fff'); casti.mat.emissiveMap = casti.mat.map; casti.mat.emissiveIntensity = .35;
  /* Vesta: poza decupată, umflată ca o pernă, cu față și spate. */
  const geoVesta = new T.PlaneGeometry(1.5, 1.5 * pozaVesta.image.height / pozaVesta.image.width, 14, 14), pv = geoVesta.attributes.position; for (let i = 0; i < pv.count; i++) { const a = pv.getX(i) / .75, b = pv.getY(i) / 1.05; pv.setZ(i, .34 * Math.sqrt(Math.max(0, 1 - a * a)) * (1 - .35 * b * b)); } geoVesta.computeVertexNormals();
  const matVesta = new T.MeshStandardMaterial({ map: pozaVesta, alphaTest: .5, side: T.DoubleSide, roughness: .5, emissive: '#fff', emissiveMap: pozaVesta, emissiveIntensity: .25 }), vesta = () => { const g = new T.Group(), spate = new T.Mesh(geoVesta, matVesta); spate.rotation.y = Math.PI; g.add(lumina('#ffe96b', 4.2), new T.Mesh(geoVesta, matVesta), spate); return { g }; };
  const halo = new T.CanvasTexture(panza(128, 128, g => { const d = g.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, '#fff'); d.addColorStop(.3, '#ffffff66'); d.addColorStop(1, '#ffffff00'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); }));
  const lumina = (c, s) => { const l = new T.Sprite(new T.SpriteMaterial({ map: halo, color: c, ...LUMINA, opacity: .5 })); l.scale.setScalar(s); return l; };
  const simplu = (m, c, s) => () => { const g = new T.Group(); g.add(lumina(c, s), new T.Mesh(m.geo, m.mat)); return { g }; };
  /* Ecranul aprins al telefonului: poza se așază pe fața modelului, după înclinarea ei. */
  const geoEcran = (() => { const P = tel.geo.attributes.position, N = tel.geo.attributes.normal; let x0 = 9, x1 = -9, n = 0, sy = 0, sz = 0, syy = 0, syz = 0; for (let i = 0; i < P.count; i++) { x0 = Math.min(x0, P.getX(i)); x1 = Math.max(x1, P.getX(i)); if (N.getZ(i) > .96 && Math.abs(P.getY(i)) < 1.1) { const y = P.getY(i), z = P.getZ(i); n++; sy += y; sz += z; syy += y * y; syz += y * z; } } const b = (n * syz - sy * sz) / (n * syy - sy * sy || 1), mij = (sz - b * sy) / (n || 1); let a = mij; for (let i = 0; i < P.count; i++) if (N.getZ(i) > .9 && Math.abs(P.getX(i)) < x1 * .8) a = Math.max(a, P.getZ(i) - b * P.getY(i)); const g = new T.PlaneGeometry((x1 - x0) * .9, 2.72, 1, 1), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, a + b * q.getY(i) + .012); return g; })(), matEcran = new T.MeshBasicMaterial({ map: ecran, transparent: true });
  /* Ce aduni: butonul „mod avion”, o rondelă groasă cu poza pe ambele fețe. */
  const geoMuchie = new T.CylinderGeometry(.92, .92, .22, 40, 1, true).rotateX(Math.PI / 2), matMuchie = new T.MeshStandardMaterial({ color: '#ff8a12', roughness: .3, metalness: .3 }), geoFata = new T.CircleGeometry(.93, 40), matFata = new T.MeshBasicMaterial({ map: buton });
  const butonul = () => { const g = new T.Group(), f = new T.Mesh(geoFata, matFata), s = new T.Mesh(geoFata, matFata); f.position.z = .11; s.position.z = -.11; s.rotation.y = Math.PI; g.add(lumina('#ff9a2e', 3.2), new T.Mesh(geoMuchie, matMuchie), f, s); return { g }; };
  const FACE = { ...Object.fromEntries(FELURI.map((n, i) => [n, () => { const g = new T.Group(), miez = new T.Group(); miez.add(new T.Mesh(modele[i].geo, modele[i].mat)); if (n === 'smart') miez.add(new T.Mesh(geoEcran, matEcran)); g.add(miez); return { g, miez }; }])), doza: butonul, red: simplu(casti, '#ffc44d', 4.4), blue: vesta };
  const rezerva = Object.fromEntries(Object.keys(FACE).map(k => [k, []])), nou = cheie => { const o = FACE[cheie](); o.cheie = cheie; scena.add(o.g); return o; };

  const matBan = new T.MeshStandardMaterial({ map: bancnota, side: T.DoubleSide, roughness: .75, envMapIntensity: .75 }), N = telefon ? 260 : 420;
  /* Pe spate poza se întoarce, ca cifra 100 să se citească din ambele părți. */
  matBan.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor*=texture2D(map,gl_FrontFacing?vMapUv:vec2(1.-vMapUv.x,vMapUv.y));'); };
  const bani = new T.InstancedMesh(foaie(1.7, .82), matBan, N), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3(); bani.frustumCulled = false; bani.count = 0; scena.add(bani); let n = 0;
  const pune = (x, y, z, rx, ry, rz, k) => { if (n < N) bani.setMatrixAt(n++, m.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.setScalar(k))); };
  for (const [k, cate] of [...FELURI.map(x => [x, telefon ? 7 : 11]), ['doza', 5], ['red', 1], ['blue', 1]]) for (let i = 0; i < cate; i++) rezerva[k].push(nou(k));
  return {
    matBan,
    ia(cheie) { const o = rezerva[cheie].pop() ?? nou(cheie); o.g.visible = true; o.g.rotation.set(0, 0, 0); return o; }, da(o) { o.g.visible = false; rezerva[o.cheie].push(o); }, ascunde() { for (const l of Object.values(rezerva)) for (const o of l) o.g.visible = false; },
    incepeBani() { n = 0; }, ban(x, y, z, rot) { pune(x, y, z, .12, rot, .14, 1); },
    /* Bancnotele care țâșnesc de sus și cad pe lângă piedică, socotite din timp, fără să fie ținute minte. */
    tasneste(x, y, z, r, sus, inclina, t, nr) {
      if (z < -190) return; const aproape = lin(5, -9, z); if (aproape <= 0) return; const cate = z < -110 ? 5 : DINTR_UNA, bx = x - Math.sin(inclina) * sus, by = y + Math.cos(inclina) * sus;
      for (let i = 0; i < cate; i++) { const f = i * 2.399 + nr, k = (t * .62 + i / cate) % 1, v = k * 1.9, dx = Math.cos(f) * (.5 + .9 * Math.abs(Math.sin(f * 3.1))), dz = Math.sin(f) * .9; pune(bx + dx * v * r * .95, by + (2.7 * v - 1.65 * v * v) * r * .72, z + dz * v * r * .6, t * 3.1 + f, f * 2 + t * 1.7, Math.sin(t * 2.3 + f) * .9, r * .64 * aproape * lin(0, .1, k) * lin(1, .86, k)); }
    },
    gataBani() { bani.count = n; bani.instanceMatrix.needsUpdate = true; },
  };
}
