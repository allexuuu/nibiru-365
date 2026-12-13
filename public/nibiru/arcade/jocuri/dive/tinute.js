/* Ținutele: același corp, altă vopsea, plus ce poartă pe cap și pe umeri. */
import { dupa } from '../../nucleu/insertii.js';
import { centrat } from '../../nucleu/pete2d.js';
import { T, v3, culoare, desen, TUR } from './unelte.js';
import { lumineaza, STRAT } from './umbre.js';
import { ZGOMOT } from './zgomot.js';
import { CONTUR } from './casca.js';

const MIC = `${ZGOMOT}
float cusatura(float d, float gros) { float a = fwidth(d); return 1. - smoothstep(gros - a, gros + a, abs(d)); }
/* înclină fața după un relief calculat, fără textură */
vec3 cute(vec3 n, float h) { vec3 p = -vViewPosition, dx = dFdx(p), dy = dFdy(p), a = cross(dy, n), b = cross(n, dx); float det = dot(dx, a) * (gl_FrontFacing ? 1. : -1.); return normalize(abs(det) * n - sign(det) * (dFdx(h) * a + dFdy(h) * b)); }
float deAproape(vec3 p) { vec3 f = fwidth(p); return 1. - smoothstep(.0006, .003, f.x + f.y + f.z); }`;
const FELURI = {
  panza: { o: { color: '#fff', roughness: .62, sheen: .55, sheenRoughness: .45, sheenColor: '#e4ebff' }, scris: true, vopsea: `
      bool piept = p.z > 0. && p.y > 1.262 && p.y < 1.345; if (piept && abs(p.x) < .0775) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012), texture2D(scris, vec2(p.x / .155 + .5, (p.y - 1.276) / .05)).a * step(1.276, p.y) * step(p.y, 1.326));
      diffuseColor.rgb *= (1. - .07 * zgomot(17. * p) - .03 * zgomot(140. * p)) * (piept ? 1. : 1. - .55 * cusatura(p.x, .0011));`, relief: '.00143 * zgomot(22. * p) + .00026 * zgomot(95. * p) + deAproape(p) * .000286 * sin(1500. * (p.x + p.z)) * sin(1500. * p.y)' },
  negru: { o: { color: '#1b1c24', roughness: .5 }, relief: '.0004 * zgomot(120. * p) + deAproape(p) * .0002 * sin(1800. * (p.x + p.z)) * sin(1800. * p.y)' },
  roz: { o: { color: '#f00060', roughness: .34, clearcoat: .6, clearcoatRoughness: .15 } },
  alb: { o: { color: '#fff', roughness: .35, clearcoat: .35, clearcoatRoughness: .2 }, vopsea: 'if (p.z < -.1) diffuseColor.rgb *= 1. - .7 * (cusatura(p.y - 1.335, .0012) + cusatura(p.y - 1.235, .0012)); diffuseColor.rgb *= 1. - .1 * smoothstep(.45, .8, zgomot(26. * p));', relief: '.0003 * zgomot(90. * p)' },
  sticla: { o: { color: '#15124a', roughness: .12, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.5 } },
};
const pieptar = () => desen(1024, 256, (x, l, h) => { x.fillStyle = '#14151a'; centrat(x); x.font = '190px Anton, sans-serif'; x.translate(l / 2, 0); x.scale(Math.min(1, 960 / x.measureText('NIBIRU').width), 1); x.fillText('NIBIRU', 0, 140); }, false);

export function panze(K, ud) {
  const m = { lumina: new T.MeshBasicMaterial({ color: culoare('#f00060').multiplyScalar(3.2) }) };
  for (const [n, f] of Object.entries(FELURI)) m[n] = lumineaza(new T.MeshPhysicalMaterial({ vertexColors: true, metalness: 0, ...f.o }), K.umbre, { lupa: true, cheie: 'panza' + n, extra(s) {
    s.uniforms.ud = ud; if (f.scris) s.uniforms.scris = { value: K.tex.pieptar ??= pieptar() };
    s.vertexShader = dupa(s.vertexShader, { common: 'varying vec3 vTrup;', begin_vertex: 'vTrup = position;' });
    s.fragmentShader = dupa(s.fragmentShader, { common: `varying vec3 vTrup; uniform float ud; ${f.scris ? 'uniform sampler2D scris;' : ''}` }).replace('#include <clipping_planes_pars_fragment>', '#include <clipping_planes_pars_fragment>\n' + MIC)
      .replace('#include <color_fragment>', `{ vec3 p = vTrup; diffuseColor.rgb *= (1. - .25 * ud) * mix(.5, 1., vColor.r); ${f.vopsea || ''} }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * (1. - .55 * ud) * (.82 + .36 * zgomot(31. * vTrup));')
      .replace('#include <normal_fragment_maps>', f.relief ? `{ vec3 p = vTrup; normal = cute(normal, ${f.relief}); }` : '').replace('#include <opaque_fragment>', CONTUR('.22, .3, .42'));
  } });
  return m;
}
export const deInot = K => ({ piele: lumineaza(new T.MeshPhysicalMaterial({ vertexColors: true, color: '#f2ddd4', roughness: .55 }), K.umbre, { lupa: true, cheie: 'piele' }), slip: lumineaza(new T.MeshPhysicalMaterial({ color: '#f00060', roughness: .6, side: T.DoubleSide }), K.umbre, { lupa: true, cheie: 'slip' }) });

/* culori: pânza, negrul, rozul, plasticul alb, sticla, luminițele; apoi coaja, dunga și negrul căștii */
const VOPSEA = {
  nibiru: ['#ffffff', '#1b1c24', '#f00060', '#ffffff', '#15124a', '#f00060', '#d6dae3', '#f00060', '#15161b'], salvamar: ['#e3161e', '#15161b', '#ffd21f', '#ffd21f', '#7a0a10', '#ffd21f', '#ffffff', '#e3161e', '#15161b'], festival: ['#2a1466', '#0d0820', '#22e6ff', '#ff2f95', '#0d0820', '#22e6ff', '#4a1fa8', '#22e6ff', '#0d0820'],
  ceo: ['#171b2e', '#0a0b10', '#c9a24a', '#22263c', '#0a0b10', '#c9a24a', '#e9e9ee', '#c9a24a', '#0a0b10'], pirat: ['#6e1420', '#1a100c', '#d7a52a', '#2a1a14', '#1a100c', '#ffb21a', '#4a3226', '#d7a52a', '#15100c'], alien: ['#3fcf5f', '#0e2a1c', '#c6ff3a', '#2aa34a', '#0a1a12', '#c6ff3a', '#57e07a', '#c6ff3a', '#0e2a1c'], auriu: ['#ffd873', '#2a1c08', '#ffffff', '#ffe08a', '#2a1c08', '#fff1c0', '#ffdf88', '#fff3d0', '#2a1c08'],
};
export function vopseste(corp, id) {
  const [panza, negru, roz, alb, sticla, lumina, coaja, dunga, sub] = VOPSEA[id] || VOPSEA.nibiru, m = corp.panze, c = corp.casca.mat, aur = id === 'auriu', sidef = id === 'festival';
  Object.entries({ panza, negru, roz, alb, sticla }).forEach(([n, ton]) => { m[n].color.set(ton); const metal = aur && (n === 'panza' || n === 'alb'); m[n].metalness = metal ? .75 : 0; m[n].envMapIntensity = metal ? 1.6 : 1; }); m.lumina.color.set(lumina).multiplyScalar(3.2);
  m.panza.roughness = aur ? .3 : .55; m.panza.iridescence = c.alb.iridescence = sidef ? 1 : 0; m.panza.iridescenceIOR = 1.7; m.panza.clearcoat = sidef ? .6 : 0; m.alb.roughness = aur ? .22 : .35;
  c.alb.color.set(coaja); c.roz.color.set(dunga); c.negru.color.set(sub); c.lum.color.set(lumina).multiplyScalar(2.2); c.alb.envMapIntensity = aur ? 1.6 : 1; c.alb.metalness = aur ? .8 : .3; c.alb.roughness = aur ? .2 : .26;
  for (const x of [...Object.values(m), ...Object.values(c)]) x.needsUpdate = true;
}

/* --- ce poartă --- „cap” se prinde de cască, „bust” de piept sau de bazin */
const lac = (ton, o) => new T.MeshPhysicalMaterial({ color: ton, roughness: .5, ...o }), bec = (ton, k) => new T.MeshBasicMaterial({ color: culoare(ton).multiplyScalar(k) });
const bucata = (g, m, loc, intors) => { const x = new T.Mesh(g, m); x.layers.enable(STRAT.umbra); x.layers.enable(STRAT.selly); if (loc) x.position.set(...loc); if (intors) x.rotation.set(...intors); return x; };
const grup = (...b) => { const g = new T.Group(); g.add(...b); return g; };
const croiala = (puncte, gros, m, z) => { const s = new T.Shape(puncte.map(p => new T.Vector2(...p))); return bucata(new T.ExtrudeGeometry(s, { depth: gros, bevelSize: .004, bevelThickness: .004, bevelSegments: 1 }), m, [0, 0, z]); };
const PORT = {
  salvamar() {
    const felie = new T.TorusGeometry(.33, .085, 12, 10, TUR / 8), doua = ['#ff5a1f', '#ffffff'].map(c => lac(c, { roughness: .45 })), colac = grup(...Array.from({ length: 8 }, (_, i) => bucata(felie, doua[i % 2], null, [0, 0, i * TUR / 8]))); colac.rotation.x = Math.PI / 2 - .12; colac.position.set(0, .98, .01);
    const rosu = lac('#e3161e'), cruce = grup(bucata(new T.BoxGeometry(.034, .1, .012), rosu), bucata(new T.BoxGeometry(.1, .034, .012), rosu)); cruce.position.set(0, .222, .02); cruce.rotation.x = -1.25; return { bust: colac, os: 'Hips', cap: cruce };
  },
  festival() {
    const coronita = new T.Group(), petala = new T.SphereGeometry(.019, 8, 6), miez = new T.SphereGeometry(.013, 8, 6), tonuri = ['#ff2f95', '#22e6ff', '#ffe14d', '#b04cff'].map(c => bec(c, 1.15)), galben = bec('#fff6c0', 1.6);
    for (let i = 0; i < 15; i++) { const a = Math.PI / 2 - 2.1 + .3 * i, x = .2 * Math.cos(a), z = .2 * Math.sin(a) - .02, floare = grup(bucata(miez, galben, [0, 0, .012])); for (let k = 0; k < 5; k++) { const p = bucata(petala, tonuri[i % 4], [.021 * Math.cos(k * TUR / 5), .021 * Math.sin(k * TUR / 5), 0]); p.scale.z = .6; floare.add(p); } floare.position.set(x, .115 + .02 * Math.sin(2.1 * i), z); floare.lookAt(3 * x, .3, 3 * z); coronita.add(floare); }
    return { cap: coronita, bust: grup(...[[.15, 1.42, '#22e6ff'], [.17, 1.395, '#ff2f95']].map(([raza, y, c]) => bucata(new T.TorusGeometry(raza, .011, 8, 40), bec(c, 2.2), [0, y, .02], [Math.PI / 2 - .3, 0, 0]))) };
  },
  ceo() {
    const z = .165, roz = lac('#f00060', { roughness: .35, clearcoat: .5 }), negru = lac('#0c0d14', { roughness: .35 }), costum = grup(croiala([[-.062, 1.425], [.062, 1.425], [0, 1.17]], .004, lac('#f4f4f8', { roughness: .7 }), z + .004), croiala([[-.016, 1.405], [.016, 1.405], [.03, 1.215], [0, 1.18], [-.03, 1.215]], .01, roz, z + .012), bucata(new T.BoxGeometry(.046, .034, .03), roz, [0, 1.412, z + .022]), bucata(new T.BoxGeometry(.05, .022, .012), roz, [.115, 1.3, z + .004], [0, 0, .1]));
    for (const s of [-1, 1]) costum.add(croiala([[.06 * s, 1.44], [.125 * s, 1.39], [.11 * s, 1.33], [.004 * s, 1.16]], .008, lac('#0d1020', { roughness: .3 }), z + .008));
    const joben = grup(bucata(new T.CylinderGeometry(.128, .12, .2, 32), negru, [0, .29, 0]), bucata(new T.CylinderGeometry(.2, .2, .014, 40), negru, [0, .195, 0]), bucata(new T.CylinderGeometry(.1235, .1225, .04, 32), lac('#c9a24a', { metalness: 1, roughness: .25 }), [0, .222, 0])); joben.rotation.set(-.12, 0, .12); return { bust: costum, cap: joben };
  },
  pirat() {
    const negru = lac('#17110e', { roughness: .7, side: T.DoubleSide }), calota = bucata(new T.SphereGeometry(.175, 28, 14, 0, TUR, 0, 1.5), negru, [0, .1, 0]); calota.scale.y = .95; const n = 72, loc = [], ix = [], margine = [];   /* borul ridicat în trei colțuri */
    for (let i = 0; i <= n; i++) { const a = i / n * TUR, colt = Math.abs(Math.cos(1.5 * a - .785)), raza = (.27 + .07 * colt) * (.72 + .28 * colt), p = v3(raza * Math.cos(a), .295 - .14 * colt, raza * Math.sin(a)); loc.push(.165 * Math.cos(a), .165, .165 * Math.sin(a), p.x, p.y, p.z); if (i < n) { margine.push(p); const k = 2 * i; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const bor = new T.BufferGeometry(); bor.setAttribute('position', new T.Float32BufferAttribute(loc, 3)); bor.setIndex(ix); bor.computeVertexNormals();
    const craniu = desen(128, 128, x => { const cerc = (px, py, r) => { x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }; x.fillStyle = '#fff'; cerc(64, 50, 32); x.fillRect(46, 70, 36, 24); x.globalCompositeOperation = 'destination-out'; cerc(52, 50, 9); cerc(76, 50, 9); [55, 63, 71].forEach(q => x.fillRect(q, 80, 3, 14)); });
    const semn = new T.Mesh(new T.PlaneGeometry(.11, .11), new T.MeshBasicMaterial({ map: craniu, transparent: true, side: T.DoubleSide })); semn.position.set(0, .225, .222); semn.rotation.x = -.25;
    const palarie = grup(calota, bucata(bor, negru), bucata(new T.TubeGeometry(new T.CatmullRomCurve3(margine, true), 120, .009, 6, true), lac('#e0ac33', { metalness: 1, roughness: .3 })), semn); palarie.rotation.x = -.12; const curea = bucata(new T.TorusGeometry(.235, .02, 8, 36), lac('#1a100c'), [0, 1.18, 0], [1.57, .62, 0]); curea.scale.y = .72; return { cap: palarie, bust: grup(curea) };
  },
  alien() {
    const verde = lac('#2fb552', { roughness: .35, clearcoat: .6 }), c = new T.Group(), bila = bec('#c6ff3a', 1.7), neg = new T.SphereGeometry(.028, 12, 8);
    for (const s of [-1, 1]) c.add(bucata(new T.TubeGeometry(new T.QuadraticBezierCurve3(v3(.08 * s, .16, 0), v3(.1 * s, .32, .02), v3(.19 * s, .4, .03)), 16, .011, 8), verde), bucata(new T.SphereGeometry(.036, 16, 12), bila, [.195 * s, .41, .03]));
    for (const loc of [[.15, .12, -.06], [-.12, .13, -.1], [.02, .16, -.12], [-.16, .02, -.09]]) c.add(bucata(neg, verde, loc)); return { cap: c };
  },
};

export function imbraca(K, corp, id) {
  if (corp.port === id) return; for (const o of corp.purtate || []) { o.removeFromParent(); arunca(o); } corp.purtate = []; corp.port = id; const p = PORT[id]?.(); if (!p) return;
  for (const o of [p.cap, p.bust]) o?.traverse(m => { if (m.isMesh && m.material.isMeshPhysicalMaterial) lumineaza(m.material, K.umbre, { lupa: true, cheie: 'port' }); });
  if (p.cap) { corp.casca.el.add(p.cap); corp.purtate.push(p.cap); } if (p.bust) { corp.prinde(p.bust, p.os || 'Spine2'); corp.purtate.push(p.bust); }
}
/* Eliberează memoria plăcii video pentru tot ce e în grup. */
export function arunca(o) { o.traverse(m => { m.geometry?.dispose(); for (const x of [m.material].flat()) if (x) { for (const t of Object.values(x)) if (t?.isTexture) t.dispose(); x.dispose(); } m.dispose?.(); }); }
