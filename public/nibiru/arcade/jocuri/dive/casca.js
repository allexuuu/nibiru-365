/* Casca: coaja, căptușeala, vizorul de sticlă și, înăuntru, fața lui Selly: poza lui adevărată pusă pe un relief, cu ochi care clipesc și gură care se mișcă. */
import { varf } from '../../nucleu/gl.js';
import { dupa, inLoc } from '../../nucleu/insertii.js';
import { centrat } from '../../nucleu/pete2d.js';
import { T, v3, culoare, desen, strans, apropie, zar } from './unelte.js';
import { forma } from './pachet.js';
import { lumineaza, STRAT, fara } from './umbre.js';

/* Marginea vizorului, ca funcție: sub 1 = în deschizătură. */
const VIZOR = 'float vizor(vec3 p) { vec2 q = pow(abs(vec2(p.x, p.y - .004)) / .148, vec2(2.5)); return pow(q.x + q.y, .4); }';
export const CONTUR = tarie => `float muchie = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 3.); outgoingLight += vec3(${tarie}) * muchie * (.25 + .75 * saturate(.5 + .6 * normal.y));\n#include <opaque_fragment>`;

const scrisSpate = nume => desen(512, 160, (x, l, h) => { x.fillStyle = '#fff'; centrat(x); x.font = '130px Anton, sans-serif'; const k = Math.min(1, 480 / x.measureText(nume).width); x.translate(l / 2, .55 * h); x.scale(k, 1); x.fillText(nume, 0, 0); }, false);

function coaja(o, umbre, ud, scris) {
  return lumineaza(new T.MeshPhysicalMaterial(o), umbre, { lupa: true, cheie: 'casca' + !!scris, extra(s) {
    s.uniforms.ud = ud; if (scris) s.uniforms.scris = { value: scris };
    s.vertexShader = dupa(s.vertexShader, { common: 'attribute float ao; varying float vAo; varying vec3 vTrup;', begin_vertex: 'vAo = ao; vTrup = position;' });
    s.fragmentShader = inLoc(dupa(s.fragmentShader, { common: `uniform float ud; varying float vAo; varying vec3 vTrup; ${scris ? 'uniform sampler2D scris;' : ''}` }), { color_fragment: `${scris ? 'vec2 eticheta = vec2(.5 - vTrup.x / .15, (vTrup.y + .061) / .052); if (vTrup.z < -.12 && abs(eticheta.x - .5) < .5 && abs(vTrup.y + .035) < .028) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95), texture2D(scris, eticheta).a);' : ''} diffuseColor.rgb *= mix(.25, 1., vAo) * (1. - .15 * ud);`, roughnessmap_fragment: 'float roughnessFactor = roughness * (1. - .5 * ud);' }).replace('#include <opaque_fragment>', CONTUR('.05, .08, .14'));
  } });
}

/* O bucată de sferă tăiată pe conturul vizorului. */
function calota(raze, mat, taie, cod, uniforme = {}) {
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, uniforme); s.vertexShader = dupa(s.vertexShader, { common: 'varying vec3 vTrup;', begin_vertex: 'vTrup = position;' }); s.fragmentShader = inLoc(dupa(s.fragmentShader, { common: `uniform vec3 dunga; varying vec3 vTrup; ${VIZOR}` }), { clipping_planes_fragment: `if (${taie}) discard;` }).replace(...cod); };
  mat.customProgramCacheKey = () => 'dive|calota' + taie; const m = new T.Mesh(new T.SphereGeometry(1, 48, 36).scale(...raze).translate(0, 0, -.012), mat); m.frustumCulled = false; return m;
}

const FATA = `uniform sampler2D poza, pozaSerioasa; uniform vec4 ochi[2], buza; uniform vec2 sprancene[2], barbia; uniform float clipit, gura, ridicate, serios, umflat, putere, ceataCat; uniform vec3 soare, raza, ceata; varying vec2 u; varying vec3 vN, vLoc;
float clopot(vec2 q, float k) { return exp(-k * dot(q, q)); }
/* pleoapa coboară: pielea de deasupra ochiului se întinde peste el */
vec2 pleoapa(vec2 p, vec4 o) {
  vec2 q = (p - o.xy) / vec2(1.25 * o.z, o.z / barbia.y); if (dot(q, q) > 1.) return p; float x = (p.x - o.x) / o.z, arc = 1.25 * o.w * sqrt(max(0., 1. - .8 * x * x)), sus = o.y - arc, frunte = o.y - o.z / barbia.y, lasata = mix(sus, o.y + .9 * arc, clipit);
  if (p.y > frunte && p.y < lasata) p.y = mix(frunte, sus, (p.y - frunte) / max(1e-4, lasata - frunte)); return p; }
void main() {
  vec2 p = u; bool gol = false;
  for (int i = 0; i < 2; i++) p.y += .02 * ridicate * clopot((p - sprancene[i]) / vec2(.16, .085), 1.4);
  for (int i = 0; i < 2; i++) { vec2 obraz = vec2(buza.x + (i == 0 ? -1.35 : 1.35) * buza.z, buza.y - .01), d = p - obraz; p -= d * .22 * umflat * clopot(d / vec2(.15, .13), 1.6); }
  /* maxilarul coboară sub linia buzei; între ele rămâne gura deschisă */
  float dx = p.x - buza.x, x = dx / buza.z, linie = buza.y + buza.w * dx * dx - .004, jos = .055 * gura, larg = abs(x) < 1. ? jos * sqrt(1. - x * x) : 0., sub = p.y - linie;
  if (sub > 0.) { gol = sub < larg; float tras = jos * exp(-.35 * x * x) * (1. - smoothstep(barbia.x + .02, barbia.x + .1, p.y)), cat = max(tras * smoothstep(0., .1, sub), abs(x) <= 1. ? mix(tras * smoothstep(0., .07, sub), larg, exp(-18. * max(0., sub - larg))) : tras * smoothstep(0., .07, sub)); p.y = linie + max(0., sub - cat); }
  for (int i = 0; i < 2; i++) p = pleoapa(p, ochi[i]);
  vec4 c = texture2D(poza, p); if (serios > .003) c.rgb = mix(c.rgb, texture2D(pozaSerioasa, p).rgb, serios); if (gol) c.rgb = vec3(.035, .008, .008); if (c.a < .12) discard;
  float spre = dot(normalize(vN) * (gl_FrontFacing ? 1. : -1.), soare); c.rgb *= putere * mix(.8, 1.14, smoothstep(-.3, .9, spre)) * mix(vec3(1.), raza / max(.001, max(raza.r, max(raza.g, raza.b))), .45);
  float d = ceataCat * distance(cameraPosition, vLoc); gl_FragColor = vec4(mix(ceata, c.rgb, exp(-d * d)), c.a); }`;

function fata(K, U) {
  const j = K.R.fata, marime = .302 / j.inalt, loc = [], uv = [], ix = [], { nx, ny, w, h: inalt } = j;
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const u = x / (nx - 1), v = y / (ny - 1); loc.push((u * w - j.cx) * marime * 1.05, (j.cy - v * inalt) * marime, (j.z0 - j.z[y * nx + x] / 10) * marime * .8); uv.push(u, v); if (x + 1 < nx && y + 1 < ny) { const a = y * nx + x; ix.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(loc, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  /* punctele de pe poză, aduse între 0 și 1 */
  const pe = ([x, y]) => new T.Vector2(x / w, y / inalt), ochiul = ([a, b, sus, jos]) => { const p = pe(a), q = pe(b); return new T.Vector4((p.x + q.x) / 2, (p.y + q.y) / 2, Math.abs(p.x - q.x) / 2, (pe(jos).y - pe(sus).y) / 2); }, st = pe(j.gura[0]), dr = pe(j.gura[1]), jumG = Math.abs(dr.x - st.x) / 2, b = j.buza.map(pe);
  Object.assign(U, { poza: { value: K.tex.fata1 }, pozaSerioasa: { value: K.tex.fata2 }, ochi: { value: j.ochi.map(ochiul) }, sprancene: { value: j.spr.map(pe) }, barbia: { value: new T.Vector2(pe(j.barbie).y, inalt / w) }, buza: { value: new T.Vector4((st.x + dr.x) / 2, b[5].y, jumG, ((b[0].y + b[10].y) / 2 - b[5].y) / (.8 * jumG * jumG)) },
    clipit: { value: 0 }, gura: { value: 0 }, ridicate: { value: 0 }, serios: { value: 0 }, umflat: { value: 0 }, putere: { value: 1 }, soare: { value: K.cer.dir }, raza: { value: K.cer.soare.color }, ceata: { value: K.scena.fog.color }, ceataCat: { value: 0 } });
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, forceSinglePass: true, uniforms: U, fragmentShader: FATA, vertexShader: varf({ duce: { 'vec2 u': 'uv', 'vec3 vN': 'mat3(modelMatrix) * normal', 'vec3 vLoc': 'lume.xyz' } }) })); m.renderOrder = 3; m.frustumCulled = false; return m;
}

export class Casca {
  constructor(K, geo) {
    const { umbre } = K, g = this.el = new T.Group(), ud = this.ud = { value: 0 }; this.K = K; g.position.set(0, 1.654, .012);
    this.mat = { alb: coaja({ color: '#d6dae3', roughness: .26, metalness: .3, clearcoat: .5, clearcoatRoughness: .15 }, umbre, ud), negru: coaja({ color: '#15161b', roughness: .42 }, umbre, ud, K.tex.numeSelly ??= scrisSpate('SELLY')), roz: coaja({ color: '#f00060', roughness: .3, clearcoat: .7, clearcoatRoughness: .12 }, umbre, ud), lum: new T.MeshBasicMaterial({ color: culoare('#f00060').multiplyScalar(2.2) }), galben: new T.MeshBasicMaterial({ color: culoare('#ffb21a').multiplyScalar(1.7) }) };
    for (const n in geo) { const m = new T.Mesh(geo[n], this.mat[n]); m.frustumCulled = false; if (n !== 'lum' && n !== 'galben') { m.layers.enable(STRAT.umbra); m.layers.enable(STRAT.selly); } g.add(m); }
    const mic = K.A.mic, dunga = { dunga: { value: culoare('#f00060') } };
    g.add(calota([.178, .184, .186], new T.MeshBasicMaterial({ side: T.DoubleSide }), 'vTrup.z > .03 && vizor(vTrup) < .99', ['#include <color_fragment>', 'diffuseColor.rgb = mix(vec3(.045, .045, .06), vec3(.16, .165, .2), smoothstep(-.02, .2, vTrup.y)) * (1. - .3 * smoothstep(-.2, .12, vTrup.z)) + dunga * (.05 + .12 * smoothstep(.1, -.2, vTrup.y));'], dunga));
    const sticla = calota([.197, .203, .205], new T.MeshPhysicalMaterial({ color: '#000', transparent: true, blending: T.AdditiveBlending, depthWrite: false, roughness: .03, specularIntensity: .7, envMapIntensity: .32 }), 'vTrup.z < .03 || vizor(vTrup) > 1.07', ['#include <opaque_fragment>', `
      vec3 nv = normalize(vNormal), ov = normalize(vViewPosition), rasf = reflect(-ov, nv); float lat = pow(1. - abs(dot(nv, ov)), 2.5), fereastra = max(0., dot(rasf, normalize(vec3(-.62, .62, .48)))), becul = max(0., dot(rasf, normalize(vec3(.6, -.2, .75))));
      outgoingLight = outgoingLight * (.6 + 3.2 * lat) + vec3(.95, .97, 1.) * (.9 * pow(fereastra, 45.) + .05 * pow(fereastra, 8.) + .35 * pow(becul, 140.)) + vec3(.033, .045, .06) * lat;\n#include <opaque_fragment>`], dunga); sticla.renderOrder = 4; g.add(sticla); if (mic) for (const m of g.children) if (!m.layers.isEnabled(STRAT.umbra) && m !== sticla) fara(m);
    this.U = {}; this.cap = new T.Group(); this.cap.position.set(0, .017, .026); this.cap.add(fata(K, this.U)); g.add(this.cap);
    this.vreau = {}; this.acum = { ras: 0, uimit: 0, umflat: 0, sprancene: 0 }; this.clipire = 1.5; this.t = 0; this.ochi = { x: 0, y: 0, sx: 0, sy: 0 }; this.v = v3();
  }
  expresie(o) { this.vreau = o || {}; }
  privire(x, y) { this.ochi.x = x; this.ochi.y = y; }
  pas(dt, cam) {
    const a = this.acum, k = apropie(dt, 9), U = this.U, o = this.ochi; this.t += dt; for (const n in a) a[n] += ((this.vreau[n] || 0) - a[n]) * k;
    U.gura.value = Math.min(1, .35 * a.ras) + .6 * a.uimit; U.ridicate.value = .6 * a.sprancene + 1.2 * a.uimit + .2 * a.ras; U.serios.value = Math.min(1, a.umflat); U.umflat.value = a.umflat; U.putere.value = strans(.87 / this.K.expunere(), 1, 1.3); U.ceataCat.value = this.K.scena.fog.density;
    this.clipire -= dt; U.clipit.value = this.clipire < .16 ? Math.sin(Math.PI * (1 - Math.max(0, this.clipire) / .16)) : 0; if (this.clipire <= 0) this.clipire = zar(1.8, 5.2);
    o.sx += (o.x - o.sx) * k; o.sy += (o.y - o.sy) * k;
    /* în cască, fața se întoarce puțin spre cameră */
    this.el.updateWorldMatrix(true, false); const v = this.el.worldToLocal(this.v.copy(cam)).sub(this.cap.position), y = Math.atan2(v.x, v.z), p = Math.atan2(v.y, Math.hypot(v.x, v.z)), w = strans(2.2 - Math.abs(y));
    this.cap.rotation.set(.015 * Math.sin(1.3 * this.t) - .3 * o.sy - w * strans(.75 * p, -.4, .4), .03 * Math.sin(.8 * this.t) + .3 * o.sx + w * strans(.92 * y, -.75, .75), .02 * Math.sin(.6 * this.t)); this.cap.position.x = -.055 * w * Math.sin(strans(y, -1, 1)); 
  }
}
export const formeCasca = date => Object.fromEntries(date.m.map(p => [p.mat, forma(p)]));
