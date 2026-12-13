/* Țărmul: plaja și dealul, hotelurile, umbrelele, pădurea, fundul mării și poarta festivalului. */
import { dupa, inLoc } from '../../nucleu/insertii.js';
import { T, v3, culoare, desen } from './unelte.js';
import { forma } from './pachet.js';
import { lumineaza, fara } from './umbre.js';

export const POARTA = v3(-165, 15.74, -236);
const teren = tex => { const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, map: tex.coast_sand_01_diff }); m.onBeforeCompile = s => {
  s.uniforms.iarba = { value: tex.aerial_grass_rock_diff }; s.uniforms.stanca = { value: tex.rock_face_03_diff };   /* culoarea vârfului: r = stâncă, g = iarbă, b = lumină */
  s.fragmentShader = inLoc(dupa(s.fragmentShader, { common: 'uniform sampler2D iarba, stanca;' }), { color_fragment: '', map_fragment: `
    vec3 uscat = mix(texture2D(map, vMapUv).rgb * vec3(1.5, 1.41, 1.23), 1.2 * texture2D(stanca, .6 * vMapUv).rgb, vColor.r * (1. - vColor.g)), verde = texture2D(iarba, .5 * vMapUv).rgb * texture2D(iarba, .07 * vMapUv).rgb * vec3(2.4, 2.72, 2.24);
    diffuseColor.rgb *= 1.15 * vColor.b * mix(uscat, verde, vColor.g);` }); }; m.customProgramCacheKey = () => 'dive|teren'; return m; };
const hotel = tex => { const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, color: '#a89d8c', map: tex.rock_face_03_diff }); m.onBeforeCompile = s => { s.fragmentShader = inLoc(s.fragmentShader, { map_fragment: 'diffuseColor.rgb *= mix(.72, 1.12, smoothstep(.15, .6, dot(texture2D(map, .35 * vMapUv).rgb, vec3(.33))));' }); }; m.customProgramCacheKey = () => 'dive|hotel'; return m; };

export function tarm(K) {
  const { scena, tex, R, umbre } = K, pune = m => { m.matrixAutoUpdate = false; m.updateMatrix(); scena.add(m); return m; };
  const mat = { teren: teren(tex), hotel: hotel(tex), geam: new T.MeshStandardMaterial({ color: '#1b2a33', roughness: .12, metalness: .3 }), umbrele: new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: T.DoubleSide }) };
  for (const p of R.tarm.m) { const m = pune(new T.Mesh(forma(p), mat[p.mat])); if (K.A.mic && (p.mat === 'geam' || p.mat === 'umbrele')) fara(m); }
  const fund = new T.Mesh(new T.PlaneGeometry(400, 260).rotateX(-Math.PI / 2), lumineaza(new T.MeshStandardMaterial({ map: tex.nisip, color: '#8fa08c', roughness: 1 }), umbre)); fund.position.y = -8.6; pune(fara(fund)); fund.renderOrder = 2; K.fund = fund;
  padure(K, pune); poarta(pune);
}

/* Peste zece mii de copaci și tufe fotografiate, fiecare un plan; locul, mărimea și culoarea vin din copaci.bin, câte 16 octeți de copac. */
function padure(K, pune) {
  const d = new DataView(K.R.copaci), n = K.R.copaci.byteLength / 16, g = new T.InstancedBufferGeometry(), p = new T.PlaneGeometry(1, 1).translate(0, .48, 0); g.setIndex(p.index); g.setAttribute('position', p.attributes.position); g.setAttribute('uv', p.attributes.uv); g.setAttribute('normal', new T.Float32BufferAttribute([0, .75, .66, 0, .75, .66, 0, .75, .66, 0, .75, .66], 3));
  const loc = new Float32Array(n * 4), fel = new Float32Array(n * 3), ton = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const o = i * 16, i16 = k => d.getInt16(o + k, true); loc.set([i16(0) / 20, i16(2) / 100, i16(4) / 20, i16(10) / 1e4], i * 4); fel.set([i16(6) / 1e3, i16(8) / 1e3, d.getUint8(o + 15)], i * 3); for (let c = 0; c < 3; c++) ton[i * 4 + c] = d.getUint8(o + 12 + c); }
  g.setAttribute('locul', new T.InstancedBufferAttribute(loc, 4)); g.setAttribute('felul', new T.InstancedBufferAttribute(fel, 3)); g.setAttribute('tonul', new T.InstancedBufferAttribute(ton, 4, true)); g.instanceCount = n;
  const m = new T.MeshLambertMaterial({ map: K.tex.copaci, alphaTest: .35, side: T.DoubleSide, color: culoare().setScalar(1.15) }); m.alphaToCoverage = K.A.probe > 0;
  m.onBeforeCompile = s => {
    s.vertexShader = inLoc(dupa(s.vertexShader, { common: 'attribute vec4 locul, tonul; attribute vec3 felul; varying vec3 vTon;', uv_vertex: 'vTon = tonul.rgb * 1.7; vMapUv = (vec2(mod(felul.z, 4.), 1. - floor(felul.z * .25)) + uv * .99 + .005) / vec2(4., 2.);' }), { beginnormal_vertex: 'float cr = cos(locul.w), sr = sin(locul.w); vec3 objectNormal = normalize(vec3(normal.z * sr, normal.y, normal.z * cr));', begin_vertex: 'vec3 transformed = vec3(position.x * felul.x * cr, position.y * felul.y, -position.x * felul.x * sr) + locul.xyz;' });
    s.fragmentShader = inLoc(dupa(s.fragmentShader, { common: 'varying vec3 vTon;' }), { color_fragment: 'diffuseColor.rgb *= vTon;' });
  };
  m.customProgramCacheKey = () => 'dive|copaci'; const o = new T.Mesh(g, m); o.frustumCulled = false; pune(o); o.renderOrder = 1; if (K.A.mic) fara(o);
}

/* Poarta de pe plajă: un arc cu neon și panoul FESTIVAL CITY. */
function poarta(pune) {
  const g = new T.Group(), std = o => new T.MeshStandardMaterial(o), mov = std({ color: '#2a1640', roughness: .45, metalness: .35 }), gri = std({ color: '#8f93a6', roughness: .35, metalness: .7 }), neon = (c, k) => new T.MeshBasicMaterial({ color: culoare(c).multiplyScalar(k) }), roz = neon('#ff2f95', 2.4), stins = neon('#3b2358', 1);
  for (const [raza, lat, gros, m, z] of [[15, 7, 5, mov, 0], [14.3, .9, 5.6, gri, -.3], [21.9, 1, 5.6, gri, -.3]]) { const s = new T.Shape(); s.absarc(0, 0, raza + lat, 0, Math.PI, false); s.absarc(0, 0, raza, Math.PI, 0, true); const o = new T.Mesh(new T.ExtrudeGeometry(s, { depth: gros, bevelSize: .25, bevelThickness: .25, bevelSegments: 1, curveSegments: 32 }), m); o.position.z = z; g.add(o); }
  for (const [raza, gros, m] of [[16.2, .28, roz], [20.9, .22, neon('#35d6ff', 1.8)]]) { const o = new T.Mesh(new T.TorusGeometry(raza, gros, 6, 48, Math.PI), m); o.position.z = 5.5; g.add(o); }
  const beculete = [[], []], o = new T.Object3D(); for (let i = 0; i < 22; i++) { const a = Math.PI * (i + .5) / 22; if (Math.abs(a - Math.PI / 2) < .5) continue; o.position.set(18.5 * Math.cos(a), 18.5 * Math.sin(a), 5.4); o.rotation.z = a; o.updateMatrix(); beculete[i % 3 ? 1 : 0].push(o.matrix.clone()); }
  beculete.forEach((l, i) => { const m = new T.InstancedMesh(new T.BoxGeometry(2.6, .5, .3), i ? stins : roz, l.length); l.forEach((x, k) => m.setMatrixAt(k, x)); g.add(m); });
  const afis = desen(512, 256, (x, l, h) => { x.fillStyle = '#24123a'; x.fillRect(0, 0, l, h); x.strokeStyle = '#ff3fa4'; x.lineWidth = 7; x.strokeRect(3.5, 3.5, l - 7, h - 7); x.fillStyle = '#fff'; x.textAlign = 'center'; for (const [t, s, y] of [['NIBIRU', 115, 135], ['FESTIVAL CITY', 60, 215]]) { x.font = `${s}px Anton`; x.fillText(t, l / 2, y); } });
  const panou = new T.Mesh(new T.BoxGeometry(18, 9, 1.4), [mov, mov, mov, mov, std({ map: afis, emissiveMap: afis, emissive: '#fff', emissiveIntensity: .25, roughness: .5 }), mov]); panou.position.set(0, 19, 6); g.add(panou);
  g.position.copy(POARTA); g.rotation.y = .62; g.scale.setScalar(1.15); pune(g);
}
