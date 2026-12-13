/* Ce întâlnești în zbor: clopote (argintii și roșii), doze de energizant, pastile și teancuri de bani. Fiecare fel are o rezervă din care se iau copiile. */
import { centrat } from '../../nucleu/pete2d.js';
import { LUMINA } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { mergeGeometries } from '/nibiru/arcade/biblioteci/three/extra/BufferGeometryUtils.js';
import { inainte } from '../../nucleu/insertii.js';
import { sansa, unul, panza, textura, telefon, TURA } from './nuante.js';

const PROFIL = [[0, 1.02], [.16, 1.02], [.34, .98], [.46, .9], [.52, .78], [.55, .62], [.575, .45], [.6, .28], [.63, .1], [.68, -.1], [.75, -.32], [.84, -.52], [.95, -.68], [1.04, -.78], [1.08, -.84], [1.08, -.9], [1.03, -.94], [.97, -.92], [.86, -.72], [.72, -.35], [.6, .1], [.52, .6], [.4, .85], [0, .9]];
const CULORI = { red: '#ff1a2a', blue: '#1a66ff' };

/* Metalul clopotelor: pete, brâuri adâncite și un șir de semne în relief. */
function metal(rosu) {
  const nivel = x => 512 * (1 - x * .62);
  const culoare = panza(1024, 512, g => { g.fillStyle = rosu ? '#26322d' : '#9ea4ab'; g.fillRect(0, 0, 1024, 512); for (let i = rosu ? 1800 : 700; i--;) { g.fillStyle = rosu ? unul(['#22302a44', '#51665a33', '#0f161244']) : '#aeb4bb33'; g.beginPath(); g.arc(sansa(1024), sansa(512), sansa(1, rosu ? 14 : 5), 0, TURA); g.fill(); } });
  const relief = panza(1024, 512, g => {
    const cerc = (x, y, r, plin, la = TURA) => { g.beginPath(); g.arc(x, y, r, 0, la); plin ? g.fill() : g.stroke(); }; g.fillStyle = '#808080'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#000'; for (const y of [.22, .245, .4, .425, .72, .745, .77, .9]) g.fillRect(0, nivel(y), 1024, 6);
    g.strokeStyle = '#e8e8e8'; g.fillStyle = '#dcdcdc'; g.lineWidth = 4; const y = nivel(.335);
    for (let i = 0; i < 32; i++) { const x = (i + .5) * 32; cerc(x - 8, y, 9); cerc(x + 8, y, 9); g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x + 6, y + 16); g.lineTo(x - 6, y + 16); g.fill(); cerc(x, y + 24, 8, false, Math.PI); }
    if (!rosu) for (let i = 0; i < 4; i++) { const x = (i + .5) * 256, v = nivel(.56); for (let k = 0; k < 14; k++) { g.save(); g.translate(x, v); g.rotate(k * TURA / 14); g.beginPath(); g.ellipse(0, -22, 5, 15, 0, 0, TURA); g.fill(); g.restore(); } cerc(x, v, 14, true); }
  });
  const m = new T.MeshStandardMaterial({ map: textura(culoare), bumpMap: textura(relief, { culoare: false }), bumpScale: 6, metalness: .95, roughness: rosu ? .42 : .2, envMapIntensity: rosu ? 1.1 : .75, side: T.DoubleSide, emissive: rosu ? '#120300' : '#080b0a' }), [ton, cat] = rosu ? ['vec3(1.,.25,.06)', '.7'] : ['vec3(.75,.95,1.)', '.28'];
  m.onBeforeCompile = s => { s.fragmentShader = inainte(s.fragmentShader, { opaque_fragment: `outgoingLight+=${ton}*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.4)*${cat};` }); }; m.customProgramCacheKey = () => 'sy-clopot' + rosu; return m;
}

export function facObiecte(scena, teanc) {
  const lipeste = l => mergeGeometries(l.map(g => g.index ? g.toNonIndexed() : g));
  const toarta = [new T.CylinderGeometry(.1, .14, .28, 10).translate(0, 1.15, 0), ...[0, 1, 2].map(i => new T.TorusGeometry(.17, .055, 8, 18).rotateY(i * Math.PI / 3).translate(0, 1.2, 0)), new T.CylinderGeometry(.05, .07, .9, 8).translate(0, -.5, 0), new T.SphereGeometry(.2, 14, 10).translate(0, -.98, 0)];
  const corp = lipeste([new T.LatheGeometry(new T.SplineCurve(PROFIL.map(p => new T.Vector2(...p))).getPoints(telefon ? 46 : 80), telefon ? 36 : 64), ...toarta]), metale = [metal(false), metal(true)], lant = new T.CylinderGeometry(.04, .04, 60, 6), matLant = new T.MeshBasicMaterial({ color: '#0c3b20' });
  /* Semnul de pe clopotele roșii: triunghi cu ochi. */
  const semn = new T.Mesh(new T.CylinderGeometry(.585, .7, .72, 20, 1, true, -.5, 1), new T.MeshBasicMaterial({ color: new T.Color(4.5, 1.1, .3), ...LUMINA, map: textura(panza(256, 256, g => {
    const linie = (gros, f) => { g.lineWidth = gros; g.beginPath(); f(); g.stroke(); }; g.strokeStyle = g.fillStyle = '#fff'; g.lineJoin = 'round'; linie(18, () => { g.moveTo(128, 30); g.lineTo(222, 196); g.lineTo(34, 196); g.closePath(); }); linie(10, () => { g.moveTo(70, 142); g.quadraticCurveTo(128, 88, 186, 142); g.quadraticCurveTo(128, 192, 70, 142); });
    g.beginPath(); g.arc(128, 141, 20, 0, TURA); g.fill(); for (const a of [-2.2, -.95, 1.57]) linie(8, () => g.arc(128, 136, 118, a - .45, a + .45));
  })) })); semn.position.y = .14; semn.scale.setScalar(1.03);
  const halo = textura(panza(128, 128, g => { const d = g.createRadialGradient(64, 64, 0, 64, 64, 64); d.addColorStop(0, '#fff'); d.addColorStop(.25, '#ffffff88'); d.addColorStop(1, '#ffffff00'); g.fillStyle = d; g.fillRect(0, 0, 128, 128); }));
  const lumina = (c, s) => { const l = new T.Sprite(new T.SpriteMaterial({ map: halo, color: c, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .5 })); l.scale.setScalar(s); return l; };
  /* Doza de energizant: cutie subțire de aluminiu cu fulger. Marca „VOLT” e inventată. */
  const eticheta = textura(panza(1024, 512, g => {
    const fond = g.createLinearGradient(0, 0, 0, 512); fond.addColorStop(0, '#0a1c3d'); fond.addColorStop(.5, '#0b6fd6'); fond.addColorStop(1, '#19d3ff'); g.fillStyle = fond; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#dfe9f2'; g.fillRect(0, 0, 1024, 26); g.fillRect(0, 486, 1024, 26);
    for (const x of [0, 512]) {
      g.fillStyle = '#ffffff22'; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(x + i * 80, 486); g.lineTo(x + i * 80 + 130, 26); g.lineTo(x + i * 80 + 146, 26); g.lineTo(x + i * 80 + 16, 486); g.fill(); }
      g.fillStyle = '#ffe23d'; g.beginPath(); for (const [a, b] of [[290, 44], [176, 268], [246, 268], [206, 470], [346, 214], [270, 214], [330, 44]]) g.lineTo(x + a, b); g.fill();
      g.save(); g.translate(x + 258, 262); g.rotate(-.12); centrat(g); g.font = 'italic 900 150px "Arial Black",Impact,sans-serif'; g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = '#061330'; g.strokeText('VOLT', 0, 0, 430); g.fillStyle = '#fff'; g.fillText('VOLT', 0, 0, 430); g.restore();
    }
  }));
  const aluminiu = new T.MeshStandardMaterial({ color: '#dbe4ea', metalness: .9, roughness: .24, emissive: '#5b7f92', emissiveIntensity: .35 }), strung = (...p) => new T.LatheGeometry(p.map(v => new T.Vector2(...v)), 28);
  const doza = [[new T.CylinderGeometry(.3, .3, 1.06, 28, 1, true), new T.MeshStandardMaterial({ map: eticheta, emissiveMap: eticheta, emissive: '#fff', emissiveIntensity: .75, metalness: .35, roughness: .25 })],
    [lipeste([strung([0, -.6], [.2, -.63], [.25, -.6], [.3, -.53]), strung([.3, .53], [.25, .62], [.265, .64], [.265, .67], [.235, .67], [.225, .63], [0, .63]), new T.TorusGeometry(.07, .02, 6, 14).rotateX(Math.PI / 2).translate(0, .655, .07), new T.CylinderGeometry(.03, .03, .03, 8).translate(0, .65, -.02)]), aluminiu]];
  const capsula = new T.CapsuleGeometry(.36, .75, 10, 24), matPastila = Object.fromEntries(Object.entries(CULORI).map(([k, c]) => [k, new T.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 1.2, roughness: .1, clearcoat: 1 })]));

  const fa = {
    clopot(fel) { const g = new T.Group(), miez = new T.Group(), l = new T.Mesh(lant, matLant); miez.add(new T.Mesh(corp, metale[fel])); if (fel) miez.add(semn.clone()); g.add(miez, l); return { g, miez, lant: l }; },
    doza() { const g = new T.Group(), s = new T.Group(); for (const [a, b] of doza) s.add(new T.Mesh(a, b)); s.scale.setScalar(1.25); s.rotation.z = .25; g.add(s, lumina('#35c8ff', 3.4)); return { g }; },
    pastila(c) { const g = new T.Group(), s = new T.Mesh(capsula, matPastila[c]); s.rotation.z = .7; g.add(s, lumina(CULORI[c], 4.5)); return { g }; },
  };
  const FACE = { argint: () => fa.clopot(0), foc: () => fa.clopot(1), doza: fa.doza, red: () => fa.pastila('red'), blue: () => fa.pastila('blue') }, rezerva = Object.fromEntries(Object.keys(FACE).map(k => [k, []]));
  const nou = cheie => { const o = FACE[cheie](); o.cheie = cheie; scena.add(o.g); return o; };

  const N = 90, bani = new T.InstancedMesh(new T.BoxGeometry(.78, .26, .36), teanc, N), m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), unu = new T.Vector3(1, 1, 1); bani.frustumCulled = false; bani.count = 0; scena.add(bani); let n = 0;
  /* Câteva copii din fiecare fel se fac de la început, ca zborul să nu se oprească pentru ele. */
  for (const [k, cate] of [['argint', telefon ? 10 : 16], ['foc', telefon ? 8 : 12], ['doza', 5], ['red', 1], ['blue', 1]]) for (let i = 0; i < cate; i++) rezerva[k].push(nou(k));
  return {
    ia(cheie) { const o = rezerva[cheie].pop() ?? nou(cheie); o.g.visible = true; o.g.rotation.set(0, 0, 0); return o; },
    da(o) { o.g.visible = false; rezerva[o.cheie].push(o); },
    ascunde() { for (const l of Object.values(rezerva)) for (const o of l) o.g.visible = false; },
    incepeBani() { n = 0; }, ban(x, y, z, rot) { if (n < N) bani.setMatrixAt(n++, m.compose(p.set(x, y, z), q.setFromEuler(e.set(.25, rot, 0)), unu)); }, gataBani() { bani.count = n; bani.instanceMatrix.needsUpdate = true; },
  };
}
