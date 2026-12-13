/* Umbrele și luminile de noapte, făcute de noi: o hartă mare pentru soare (desenată rar) și una mică, fină, numai în jurul lui Selly.
   Materialele three.js le primesc prin „lumineaza”. Placa video compară singură adâncimile, deci patru citiri ajung pentru o margine moale. */
import { dupa } from '../../nucleu/insertii.js';
import { T, v3 } from './unelte.js';
export const STRAT = { numaiAici: 1, umbra: 2, selly: 3 };   // 1 = nu se vede în oglinda mării, 2 = lasă umbră, 3 = corpul lui Selly

/* scoate din oglinda mării un lucru prea mic ca să se deosebească în apă */
export const fara = m => { m.layers.disable(0); m.layers.enable(STRAT.numaiAici); return m; };

class Harta {
  constructor(marime, jum, departe, inapoi) {
    const ad = new T.DepthTexture(marime, marime, T.UnsignedIntType); ad.compareFunction = T.LessEqualCompare; ad.minFilter = ad.magFilter = T.LinearFilter;
    this.tinta = new T.WebGLRenderTarget(marime, marime, { depthTexture: ad, format: T.RedFormat, generateMipmaps: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    this.cam = new T.OrthographicCamera(-jum, jum, jum, -jum, .5, departe); this.inapoi = inapoi; this.mat = new T.Matrix4(); this.texel = 2 * jum / marime; this.centru = v3(1e9, 0, 0); this.dir = v3();
  }
  /* Așază harta în jurul punctului, pe pași de un texel, ca marginile umbrelor să nu tremure. */
  aseaza(p, dir) {
    const c = this.cam, t = this.texel, e = c.matrixWorld.elements; c.position.copy(dir); c.lookAt(0, 0, 0); c.updateMatrixWorld();
    const peX = p.x * e[0] + p.y * e[1] + p.z * e[2], peY = p.x * e[4] + p.y * e[5] + p.z * e[6], dx = Math.round(peX / t) * t - peX, dy = Math.round(peY / t) * t - peY;
    c.position.set(p.x + e[0] * dx + e[4] * dy, p.y + e[1] * dx + e[5] * dy, p.z + e[2] * dx + e[6] * dy).addScaledVector(dir, this.inapoi); c.updateMatrixWorld();
    this.mat.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); this.centru.copy(p); this.dir.copy(dir);
  }
}

export class Umbre {
  constructor(A) {
    this.soare = new Harta(A.umbra, 38, 220, 110); this.lupa = new Harta(A.lupa, 1.35, 9, 4.5);
    this.soare.cam.layers.set(STRAT.umbra); this.lupa.cam.layers.set(STRAT.selly);
    this.mat = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false, fog: false }); this.n = 1e9;
    this.U = { hSoare: { value: this.soare.tinta.depthTexture }, hLupa: { value: this.lupa.tinta.depthTexture }, mSoare: { value: this.soare.mat }, mLupa: { value: this.lupa.mat }, pasSoare: { value: 1 / A.umbra }, pasLupa: { value: 1 / A.lupa },
      becLoc: { value: Array.from({ length: 4 }, () => new T.Vector4()) }, becTon: { value: Array.from({ length: 4 }, () => new T.Vector4(0, 0, 0, 1)) }, noapte: { value: 0 } };
  }
  /* „rar” = la câte cadre se reface harta mare. */
  cadru(r, scena, dir, loc, corp, rar, cuLupa) {
    const vechi = scena.overrideMaterial, vechiF = scena.background; scena.overrideMaterial = this.mat; scena.background = null;
    if (++this.n >= rar || this.soare.centru.distanceToSquared(loc) > 36 || !this.soare.dir.equals(dir)) { this.n = 0; this.soare.aseaza(loc, dir); r.setRenderTarget(this.soare.tinta); r.clear(); r.render(scena, this.soare.cam); }
    if (cuLupa) { this.lupa.aseaza(corp, dir); r.setRenderTarget(this.lupa.tinta); r.clear(); r.render(scena, this.lupa.cam); }
    scena.overrideMaterial = vechi; scena.background = vechiF; r.setRenderTarget(null);
  }
  opreste() { for (const h of [this.soare, this.lupa]) { h.tinta.depthTexture.dispose(); h.tinta.dispose(); } this.mat.dispose(); }
}

const CITIRE = `precision highp sampler2DShadow;
uniform sampler2DShadow hSoare, hLupa; uniform mat4 mSoare, mLupa; uniform float pasSoare, pasLupa, noapte; uniform vec4 becLoc[4], becTon[4]; varying vec3 vLoc; varying vec3 vLocN;
float patru(sampler2DShadow h, vec3 c, float p) { return .25 * (texture(h, c + vec3(-p, -p * .4, 0.)) + texture(h, c + vec3(p * .4, -p, 0.)) + texture(h, c + vec3(p, p * .4, 0.)) + texture(h, c + vec3(-p * .4, p, 0.))); }
bool inauntru(vec3 c) { return all(greaterThan(c.xy, vec2(.002))) && all(lessThan(c.xy, vec2(.998))) && c.z < 1.; }
float laSoare(bool cuLupa) {
  vec3 c = (mSoare * vec4(vLoc + vLocN * .05, 1.)).xyz; float s = inauntru(c) ? patru(hSoare, c - vec3(0., 0., cuLupa ? .0035 : .0004), pasSoare * .9) : 1.;
  if (cuLupa && s > 0.) { c = (mLupa * vec4(vLoc + vLocN * .004, 1.)).xyz; if (inauntru(c)) s *= patru(hLupa, c - vec3(0., 0., .0008), pasLupa * 1.1); }
  return s; }`;
const BECURI = `
if (noapte > 0.) for (int b = 0; b < 4; b++) {
  vec3 spre = becLoc[b].xyz - vLoc; float d = length(spre), taie = clamp(1. - pow(d / becLoc[b].w, 4.), 0., 1.); if (taie <= 0.) continue;
  IncidentLight bec; bec.visible = true; bec.direction = normalize((viewMatrix * vec4(spre, 0.)).xyz); bec.color = becTon[b].rgb * taie * taie / max(pow(d, 1.6), .01);
  RE_Direct(bec, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }
`;

/* Leagă un material de umbrele noastre. „extra” poate schimba și el codul de desen; „cheie” deosebește variantele între ele. */
export function lumineaza(mat, umbre, { lupa = false, extra, cheie = '' } = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, umbre.U);
    s.vertexShader = dupa(s.vertexShader, { common: 'varying vec3 vLoc, vLocN;', fog_vertex: `      { vec4 l = vec4(transformed, 1.); vec3 nn = objectNormal;
      #ifdef USE_INSTANCING
        l = instanceMatrix * l; nn = mat3(instanceMatrix) * nn;
      #endif
      vLoc = (modelMatrix * l).xyz; vLocN = normalize(mat3(modelMatrix) * nn); }` });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + CITIRE).replace('#include <lights_fragment_begin>',
      `float lumineSoare = laSoare(${lupa});\n` + T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= lumineSoare;') + BECURI);
    extra?.(s);
  };
  const k = `dive|${lupa}|${cheie}`; mat.customProgramCacheKey = () => k; return mat;
}
