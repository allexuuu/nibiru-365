/* Toate suprafețele jocului: asfalt, trotuar, tencuială, fațade din poze, vopsea de mașină, frunze, sticlă. Detaliile se adaugă peste materialele obișnuite three.js. */
import { centrat, panzaGoala } from '../../nucleu/pete2d.js';
import { AER, lipit, zar } from '../../nucleu/gl.js';
import { T } from '../../nucleu/lume3d.js';
import { JUM, STRAZI, intre } from './date.js';
import { vopsea } from './zidar.js';
export const CEAS = { value: 0 }, GROPI = { value: Array.from({ length: 6 }, () => new T.Vector4(0, 0, -1, -1)) };

/* Schimbă bucăți din programul video al unui material. v și f: { antet, „nume de bucată”: text }; textul care începe cu „+” se pune după bucata veche. */
export function modifica(mat, cheie, U, v = {}, f = {}) {
  const pune = (sursa, lista) => { for (const [k, text] of Object.entries(lista)) { const loc = `#include <${k === 'antet' ? 'common' : k}>`; sursa = sursa.replace(loc, () => text[0] === '+' || k === 'antet' ? `${loc}\n${text.replace(/^\+/, '')}` : text); } return sursa; };
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = pune(s.vertexShader, v); s.fragmentShader = pune(s.fragmentShader, f); }; mat.customProgramCacheKey = () => 'escape-' + cheie; return mat;
}
const LOC_V = { antet: 'varying vec3 inLume, inStrada;', begin_vertex: '+inStrada = transformed; inLume = (modelMatrix * vec4(transformed, 1.)).xyz;' }, LOC_F = 'varying vec3 inLume, inStrada;';
/* Trei pete largi, citite din aceeași poză la mărimi diferite, ca suprafețele să nu pară repetate. */
const PETE = 'float larg = texture2D(urme, g * .041).r, rar = texture2D(urme, vec2(g.y, -g.x) * .0137 + .37).r, bob = texture2D(urme, g * .21).g;';
export const ZGOMOT = '' + zar('sar', 127.1, 311.7, 43758.5) + ' float val(vec2 p){ vec2 c = floor(p), r = p - c; r *= r * (3. - 2. * r); float jos = mix(sar(c), sar(c + vec2(1., 0.)), r.x), sus = mix(sar(c + vec2(0., 1.)), sar(c + 1.), r.x); return mix(jos, sus, r.y); }';
const IN_SUS = 'normal = normalize((viewMatrix * vec4(panta.x, 1., -panta.y, 0.)).xyz);';
export const repeta = t => { if (t) t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
const canvas = (w, h, fa) => { const c = panzaGoala(w, h); fa(c.getContext('2d'), w, h); return c; };
export const dinCanvas = (w, h, fa, an = 4) => { const t = new T.CanvasTexture(canvas(w, h, fa)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = an; return t; };

export function materiale(R, A) {
  const P = R.poza, S = o => new T.MeshStandardMaterial({ roughness: 1, metalness: 0, ...o }), M = {}, colorat = m => { m.vertexColors = true; m.color.multiplyScalar(65535 / 32767); return m; };
  for (const n of ['as2_d', 'as2_n', 'asm', 'pav_d', 'pav_n', 'ier_d', 'ver_d', 'beton_c', 'beton_n', 'pamant_c', 'pamant_n', 'tapet', 'scara', 'mozaic', 'parchet_c', 'parchet_n']) repeta(P[n]);
  const urme = { value: P.asm };

  /* vopsele simple, toate într-un singur material: aspru și metalic vin din coordonatele de textură */
  const plat = (cheie, side) => modifica(colorat(S({ side })), cheie, {}, { antet: 'varying vec2 fel;', begin_vertex: '+fel = uv;' }, { antet: 'varying vec2 fel;', roughnessmap_fragment: 'float roughnessFactor = fel.x;', metalnessmap_fragment: 'float metalnessFactor = fel.y;' });
  M.plat = plat('plat', T.FrontSide); M.platDublu = plat('plat', T.DoubleSide); const v = (c, a, m) => vopsea(M.plat, c, a, m);
  Object.assign(M, { acoperis: v('#55534f'), fier: v('#3d4a3c', .7, .3), garduri: [v('#2f5a3a', .75, .3), v('#5b5f63', .7, .4), v('#6b3a24', .8, .3)], cablu: v('#1c1c1c', .6), lampa: v('#cfd2d4', .4, .5), tabla: v('#9aa0a3', .6, .5), burlan: v('#6b5747', .6, .35), rosu: v('#c8322a', 1), tavan: v('#e6e2d8', 1), lemnCasa: v('#5a3820', .6), balustrada: v('#2d2f2c', .5, .5), mana: v('#6b4a2e', .5), antena: vopsea(M.platDublu, '#d9d9d6', .5, .2), carlig: v('#3a2a1c', .9) });
  M.rufa = (c, k = 1) => { const x = vopsea(M.platDublu, c, .95); x.c = x.c.map(q => q * k); return x; };

  M.asfalt = modifica(S({ color: '#fff' }), 'asfalt', { pietris: { value: P.as2_d }, relief: { value: P.as2_n }, urme }, LOC_V, {
    antet: `${LOC_F} uniform sampler2D pietris, relief, urme; vec4 adanc;`,
    map_fragment: `vec2 g = inLume.xz; float peLat = abs(inStrada.x); ${PETE} const vec3 TREIME = vec3(.3333);
      vec3 q = texture2D(pietris, g * .25).rgb; float fin = dot(texture2D(pietris, g.yx * .83).rgb, TREIME) * 4.1667; q = mix(vec3(dot(q, TREIME)), q, .5) * (.5 + .5 * fin) * vec3(.99, 1., 1.005);
      q *= (.66 + .66 * larg) * (.8 + .38 * rar); q *= 1. - .702 * (1. - texture2D(urme, g * .31).b) * smoothstep(.42, .56, rar + .25 * bob - .125);
      float roata = smoothstep(.42, .1, abs(abs(peLat - 1.8) - .78)); q *= 1. - roata * (.132 + .088 * bob);
      q = mix(q, q * vec3(1.16, 1.08, .95) + vec3(.014, .012, .008), smoothstep(${(JUM - 1.1).toFixed(2)}, ${(JUM - .05).toFixed(2)}, peLat) * (.35 + .65 * bob)); diffuseColor.rgb *= q * .6;
      adanc = texture2D(relief, g * .25); adanc.xy += .6 * (texture2D(relief, g.yx * .83).yx - .5);`,
    roughnessmap_fragment: 'float roughnessFactor = .66 + .3 * adanc.b;', normal_fragment_maps: `vec2 panta = (adanc.xy - .5) * 2.2; ${IN_SUS}` });
  const pavele = t => { t = t.clone(); t.repeat.set(1.65, 1.65); return t; };
  M.trotuar = modifica(S({ map: pavele(P.pav_d), normalMap: pavele(P.pav_n), color: '#cfcbc4' }), 'trotuar', { urme }, LOC_V, { antet: `${LOC_F} uniform sampler2D urme;`, map_fragment: `+vec2 g = inLume.xz; ${PETE} diffuseColor.rgb *= (.74 + .48 * larg) * (.86 + .26 * rar) * mix(vec3(1.), vec3(.86, .83, .76), .6 * smoothstep(.55, .35, bob));` });
  M.bordura = modifica(S({ color: '#9a978f', roughness: .9 }), 'bordura', { piatra: { value: P.pav_d } }, LOC_V, { antet: `${LOC_F} uniform sampler2D piatra;`, map_fragment: 'vec3 p1 = texture2D(piatra, (inLume.xz + inLume.y * 1.58) * .19).rgb; float p2 = texture2D(piatra, inLume.zx * .061 + .3).g; diffuseColor.rgb *= (p1 * .75 + .62) * (.84 + .24 * smoothstep(.15, .5, p2)) * (.55 + .45 * smoothstep(0., .12, inLume.y));' });
  M.beton = colorat(S({ map: P.beton_c, normalMap: P.beton_n, color: '#bdbab2' })); M.stalp = S({ map: P.beton_c, color: '#a8a59c' }); M.pamant = S({ map: P.pamant_c, normalMap: P.pamant_n, color: '#8a7a66' });
  M.groapa = S({ map: P.pamant_c, color: '#9c8468', emissive: '#2a2018' }); M.fund = S({ map: P.pamant_c, color: '#6e5c48', emissive: '#1c150f' });
  const asmTeava = P.asm.clone(); asmTeava.repeat.set(70, 3); M.teava = S({ color: '#8f9294', roughness: .72, metalness: .6, bumpMap: asmTeava, bumpScale: 4, roughnessMap: asmTeava, envMapIntensity: .7 });

  /* blocurile */
  P.zid.wrapS = P.zid.wrapT = T.MirroredRepeatWrapping; P.zid.repeat.set(1 / 7, 1 / 7.5); const aspru = P.beton_n.clone(); aspru.repeat.set(.5, .5);
  M.zid = modifica(colorat(S({ map: P.zid, normalMap: aspru, normalScale: new T.Vector2(.6, .6), roughness: .95 })), 'zid', { urme }, LOC_V, { antet: `${LOC_F} uniform sampler2D urme;`, map_fragment: `+float lung = inLume.x + inLume.z, inalt = inLume.y; vec4 u1 = texture2D(urme, vec2(lung, inalt) * .06), u2 = texture2D(urme, vec2(lung * .021 + .3, inalt * .03)); float siroi = texture2D(urme, vec2(lung * .7 + .13, inalt * .035)).g, grunji = texture2D(urme, vec2(lung, inalt) * .4).g;
      diffuseColor.rgb *= (.8 + .3 * u1.r) * (.9 + .16 * u2.r) * (.94 + .1 * grunji) * (1. - .22 * smoothstep(.55, .85, siroi) * smoothstep(5.5, 1.2, inalt)) * mix(vec3(.6, .56, .5), vec3(1.), smoothstep(0., 1.1, inalt));` });
  M.ferestre = colorat(S({ map: P.elemente, roughness: .55 })); M.inalt = S({ map: repeta(P.inalta), color: '#d9d4cc', roughness: .95 });
  /* fațadele din poze: în poza a doua, roșu și verde sunt relieful, albastrul arată unde e geam */
  M.fatada = Object.fromEntries(['bA', 'bB'].map(n => [n, modifica(colorat(S({ map: P[n + '_a'], normalMap: P[n + '_n'], roughness: .92, envMapIntensity: 1.15 })), 'fatada', {}, {}, {
    antet: 'float geam;', map_fragment: '+diffuseColor.rgb *= 1. - .3 * smoothstep(.3, .85, (diffuseColor.r + diffuseColor.g + diffuseColor.b) / 3.); geam = texture2D(normalMap, vNormalMapUv).b; { float gri = diffuseColor.r * .3 + diffuseColor.g * .5 + diffuseColor.b * .2; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9, .97, 1.05) * gri, .6 * geam); }',
    roughnessmap_fragment: 'float roughnessFactor = mix(roughness, .1, .75 * geam);', normal_fragment_maps: 'vec2 inclin = (texture2D(normalMap, vNormalMapUv).xy - .5) * 2.; normal = normalize(tbn * vec3(inclin * normalScale, sqrt(max(0., 1. - dot(inclin, inclin)))));' })]));

  /* apartamentul */
  M.casa = { tapet: S({ map: P.tapet }), parchet: S({ map: P.parchet_c, normalMap: P.parchet_n, color: '#d9c3a6', roughness: .7 }), scara: S({ map: P.scara }), mozaic: S({ map: P.mozaic, color: '#e8e8e8', roughness: .6 }), covor: S({ map: P.covor }), vitrina: S({ map: P.vitrina, roughness: .45 }), balcon: S({ map: P.balcon, side: T.DoubleSide }), usa: S({ map: P.usa, roughness: .6 }), cutii: S({ map: P.cutii, roughness: .5, metalness: .3 }), usabloc: S({ map: P.usabloc, roughness: .55 }) };

  /* tăblițele cu numele străzilor, toate într-o singură poză */
  M.placute = S({ map: dinCanvas(512, 128 * STRAZI.length, c => { centrat(c); STRAZI.forEach((s, i) => {
    const y = i * 128; c.fillStyle = '#1b2a6b'; c.fillRect(0, y, 512, 128); c.strokeStyle = '#e8ecf4'; c.lineWidth = 6; c.strokeRect(10, y + 10, 492, 108); c.fillStyle = '#f2f4f8'; c.font = 'bold 58px Arial'; c.fillText(s.toLocaleUpperCase('ro'), 256, y + 68, 470);
    for (let k = 0; k < 6; k++) { c.fillStyle = `rgba(60,40,20,${intre(.15, .4)})`; c.beginPath(); c.arc(intre(0, 512), y + intre(12, 116), intre(3, 12), 0, 7); c.fill(); } }); }), roughness: .35, metalness: .1 });

  /* pământul cu iarbă de sub cartier; unde e o groapă în stradă, nu se desenează */
  M.camp = modifica(S({ color: '#c4c6ae', map: P.ier_d }), 'camp', { uscat: { value: P.ver_d }, gropi: GROPI }, LOC_V, { antet: `${LOC_F} uniform vec4 gropi[6]; uniform sampler2D uscat; ${ZGOMOT}`, map_fragment: 'for (int i = 0; i < 6; i++) if (all(greaterThan(inLume.xz, gropi[i].xy)) && all(lessThan(inLume.xz, gropi[i].zw))) discard; vec2 t = inLume.xz * .3125; float verde = smoothstep(.2, .48, val(inLume.xz * .06) * .65 + val(inLume.xz * .23) * .35); diffuseColor.rgb *= mix(texture2D(uscat, t * .6 + .37).rgb * vec3(1.05, .95, .85), texture2D(map, t).rgb * vec3(.9, 1., .8), verde);' });

  /* iarba de pe margine: smocuri din poză și fire uscate desenate */
  const LEGANAT = 'instanceMatrix[3].x * 1.3 + instanceMatrix[3].z';
  P.fir.flipY = false; P.fir.needsUpdate = true; M.iarba = modifica(S({ map: P.fir, roughness: .95, alphaTest: .32, side: T.DoubleSide, color: new T.Color(.66, .72, .5) }), 'iarba', { ceas: CEAS }, { antet: 'uniform float ceas;', beginnormal_vertex: 'vec3 objectNormal = vec3(0., 1., 0.);', begin_vertex: `+transformed.x += position.y * .06 * sin(ceas * 1.7 + ${LEGANAT});` }, { normal_fragment_begin: 'float faceDirection = 1.; vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;' });
  M.uscata = S({ alphaTest: .45, side: T.DoubleSide, map: dinCanvas(256, 128, c => { for (let i = 0; i < 70; i++) { const x = intre(8, 248), inalt = intre(40, 124), cade = intre(-23, 23), k = intre(60, 120); c.strokeStyle = Math.random() < .55 ? `rgb(${k + 75},${k + 58},${k - 5})` : `rgb(${k + 5},${k + 22},${k - 28})`; c.lineWidth = intre(2, 5); c.beginPath(); c.moveTo(x, 128); c.quadraticCurveTo(x + cade * .3, 128 - inalt * .6, x + cade, 128 - inalt); c.stroke(); } }) });
  P.dec.flipY = false; P.dec.needsUpdate = true; M.pete = Object.assign(colorat(S({ map: P.dec, roughness: .92, ...AER, ...lipit(3) })), { faraUmbra: true });
  M.umbraMasina = new T.MeshBasicMaterial({ color: 0, ...AER, ...lipit(4), map: dinCanvas(64, 128, c => { const d = c.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const dx = Math.max(0, Math.abs(x - 31.5) / 25.6 - .72), dy = Math.max(0, Math.abs(y - 63.5) / 25.1 - 1.98), k = Math.max(0, 1 - 2 * Math.hypot(dx, dy)); d.data[(y * 64 + x) * 4 + 3] = 204 * k * k * (3 - 2 * k); } c.putImageData(d, 0, 0); }) });
  return M;
}

/* Mașinile: caroseria ia culoarea fiecărei copii, restul rămâne cum e. */
const LUCIU = '+material.specularColor = max(material.specularColor, vec3(.075));';
export function vopseaMasina(m) {
  const n = m.clone(); n.envMapIntensity = 1.2; n.userData.faraVopsea = !/auto|paint/.test(m.name);
  if (m.name === 'auto') { n.roughness = n.metalness = 1; n.vertexColors = true; return modifica(n, 'auto', {}, { antet: 'varying vec2 fel;', color_vertex: 'vColor = vec4(color.rgb, 1.); fel = vec2(fract(min(uv.x, .9999) * 2.), uv.y);\n#ifdef USE_INSTANCING_COLOR\n if (uv.x >= .5) vColor.rgb *= instanceColor;\n#endif' }, { antet: 'varying vec2 fel;', roughnessmap_fragment: 'float roughnessFactor = fel.x;', metalnessmap_fragment: 'float metalnessFactor = fel.y;', lights_physical_fragment: LUCIU }); }
  if (/paint/.test(m.name)) { n.roughness = .17; n.metalness = 0; n.roughnessMap = n.metalnessMap = null; return modifica(n, 'lac', {}, { antet: 'varying vec3 lac;', color_vertex: 'vColor = vec4(color.rgb, 1.); lac = vec3(1.);\n#ifdef USE_INSTANCING_COLOR\n lac = instanceColor;\n#endif' }, { antet: 'varying vec3 lac;', color_fragment: '+vec3 tabla = diffuseColor.rgb; float tare = max(max(tabla.r, tabla.g), tabla.b) - min(min(tabla.r, tabla.g), tabla.b); diffuseColor.rgb = tabla * mix(lac, vec3(1.), smoothstep(.1, .22, tare));', lights_physical_fragment: LUCIU }); }
  if (/glass/.test(m.name)) { n.transparent = false; n.opacity = 1; n.color.setRGB(.1, .11, .115); n.roughness = .035; n.metalness = .75; n.envMapIntensity = 1.3; }
  return n;
}
/* Frunzele: se leagănă în vânt, lasă lumina să treacă și dispar când sunt privite din muchie. */
export function frunze(m) {
  const n = m.clone(); Object.assign(n, { side: T.DoubleSide, alphaTest: .34, transparent: false, roughness: .8, envMapIntensity: 1.1 });
  return modifica(n, 'frunze', { ceas: CEAS }, { antet: 'uniform float ceas;', beginnormal_vertex: '+objectNormal = normalize(mix(objectNormal, normalize(position * vec3(1., .7, 1.) - vec3(0., 2.24, 0.)), .3));', begin_vertex: '+\n#ifdef USE_INSTANCING\n { float faza = instanceMatrix[3].x + instanceMatrix[3].z, cat = position.y * .25; transformed.xz += cat * vec2(.03 * sin(ceas * 1.1 + faza + .6 * position.y), .02 * cos(ceas * .9 + faza + position.x)); }\n#endif' }, {
    map_fragment: '+float gri = dot(diffuseColor.rgb, vec3(.35, .5, .15)); diffuseColor.rgb = vec3(.62, .66, .6) * mix(vec3(gri), diffuseColor.rgb, .72); { vec3 fata = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); diffuseColor.a *= smoothstep(.02, .22, abs(dot(fata, normalize(vViewPosition)))); }',
    normal_fragment_begin: '+normal = normalize(vNormal);', lights_fragment_end: '+\n#if NUM_DIR_LIGHTS > 0\n { float prin = max(0., -dot(geometryViewDir, directionalLights[0].direction)); reflectedLight.directDiffuse += .16 * prin * prin * prin * directionalLights[0].color * diffuseColor.rgb; }\n#endif' });
}
