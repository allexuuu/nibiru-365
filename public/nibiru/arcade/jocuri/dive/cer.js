/* Cerul și lumina: ziua, apusul și noaptea, planeta NIBIRU cu inelul ei, stațiunea luminată de pe mal. */
import { LUMINA, AER_DUBLU, pePanza, peObiect } from '../../nucleu/gl.js';
import { T, v3, culoare, desen, zar, TUR } from './unelte.js';
import { descarca } from './pachet.js';
import { ZGOMOT } from './zgomot.js';

export const CERURI = {
  zi: { foto: true, rotit: -1.697, soare: [-.4482, .7399, .5016], lumina: 3.4, raza: '#fff1d6', mediu: .75, adanc: '#045a66', clar: '#1fb3a4', ceata: '#a9d6ee', sus: '#0b4fb0', jos: '#8fd0f5', poza: .12, planeta: .9, bolta: ['#bfe0ff', '#8a6a4a', .35], pasari: .55, ritm: .4 },
  apus: { foto: true, rotit: -.4926, soare: [.4301, .1593, .8886], lumina: 4.4, raza: '#ffab6e', mediu: .95, adanc: '#0f4a62', clar: '#3f9c98', ceata: '#f0a483', sus: '#3a3f9c', jos: '#ff9a66', poza: .4, planeta: .95, bolta: ['#9fb0dd', '#7a4a3c', .75], pasari: .55, ritm: .6 },
  noapte: { rotit: 0, soare: [.7142, .4794, .5099], lumina: 1.5, raza: '#ff9fd0', mediu: .55, adanc: '#04122e', clar: '#143a66', ceata: '#8a2f86', planeta: 1, bolta: ['#6a6cff', '#3a1238', .55], pasari: .05, ritm: .9 },
};
const RAZA = 430, SPRE = v3(.27, 0, -.963).normalize(), CEATA = .0011;
/* Farurile de noapte de pe epavă: loc, cât de departe bat, culoare, putere. Primul merge după Selly. */
const FARURI = [[0, 0, 0, 16, '#ffd9ee', 26], [-9, 13, 13, 36, '#ff3f9f', 260], [-38, 10, 15, 32, '#ff3f9f', 220], [18, 12, 14, 34, '#ffb45e', 200]];
const CERUL = 'varying vec3 spre; void main() { spre = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p; }';

export class Cer {
  constructor(A, r, scena, baza, umbre, poarta) {
    Object.assign(this, { A, r, scena, baza, umbre }); this.medii = {}; this.tinte = []; this.texturi = {}; this.U = { ceas: { value: 0 } }; this.numaiNoaptea = [];
    this.soare = new T.DirectionalLight('#fff', 3); this.soare.target.position.set(0, 0, 0); this.bolta = new T.HemisphereLight(); this.dir = v3(0, 1, 0); scena.add(this.soare, this.soare.target, this.bolta); scena.fog = new T.FogExp2('#fff', CEATA);
    this.#zi(); this.#planeta(); this.#noapte(poarta);
  }
  #adauga(o, ordine, unde = this.scena) { o.frustumCulled = false; o.renderOrder = ordine; unde.add(o); return o; }
  #zi() {
    const u = this.uZi = { poza: { value: null }, rotit: { value: 0 }, amestec: { value: 0 }, sus: { value: culoare() }, jos: { value: culoare() }, raza: { value: culoare() }, soare: { value: this.dir } };
    this.domZi = this.#adauga(new T.Mesh(new T.SphereGeometry(3000, 32, 20), new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthWrite: false, uniforms: u, vertexShader: CERUL, fragmentShader: `
      varying vec3 spre; uniform sampler2D poza; uniform float rotit, amestec; uniform vec3 sus, jos, raza, soare;
      void main() {
        vec3 d = normalize(spre); float inalt = max(d.y, .004);
        vec2 loc = vec2(fract((atan(d.z, d.x) + rotit) / ${TUR.toFixed(7)} + .5), (asin(inalt) / 3.14159265 + .0078125) / .5078125);
        /* poza e alb-negru, în două etaje: sus cât e de luminos, jos cât e de cenușiu (roșu împărțit la albastru); așa norii rămân netezi */
        loc.y = clamp(loc.y, .002, .998); float lum = 4. * pow(textureLod(poza, vec2(loc.x, .5 + .5 * loc.y), 0.).g, 2.2), rad = 2. * textureLod(poza, vec2(loc.x, .5 * loc.y), 0.).g, gri = rad * rad;
        vec3 f = vec3(gri, rad, 1.) * lum / (.3 * gri + .5 * rad + .2);
        float nor = .95 * smoothstep(.6, .92, gri), alb = smoothstep(.25, 1.1, lum);
        vec3 c = mix(mix(jos, sus, sqrt(min(inalt, 1.))), mix(vec3(.5, .62, .8), vec3(1.12, 1.1, 1.06), alb), nor);
        c = mix(c, .8 * f, amestec); c = mix(c, 1.02 * jos, .7 * (1. - amestec) * exp(-26. * inalt));
        float spreSoare = max(0., dot(d, soare)); gl_FragColor = vec4(c + raza * (8. * pow(spreSoare, 900.) + .16 * pow(spreSoare, 24.)), 1.); }` })), -100);
  }
  /* Desenează o dată, într-o textură, ce ar fi scump de socotit la fiecare cadru. */
  #coace(l, h, cod) {
    const t = new T.WebGLRenderTarget(l, h, { wrapS: T.RepeatWrapping, depthBuffer: false, type: T.HalfFloatType }), s = new T.Scene(), m = new T.ShaderMaterial({ depthTest: false, vertexShader: pePanza('u'), fragmentShader: ZGOMOT + `varying vec2 u; void main() { float a = (u.x - .5) * ${TUR.toFixed(7)}, b = (u.y - .5) * 3.14159265; vec3 d = vec3(cos(b) * cos(a), sin(b), cos(b) * sin(a)); ${cod} }` }), f = new T.Mesh(new T.PlaneGeometry(2, 2), m);
    f.frustumCulled = false; s.add(f); this.r.setRenderTarget(t); this.r.render(s, new T.Camera()); this.r.setRenderTarget(null); f.geometry.dispose(); m.dispose(); this.tinte.push(t); return t.texture;
  }
  #planeta() {
    const { A } = this, pe = `varying vec3 spre, loc, fata; void main() { spre = position; fata = mat3(modelMatrix) * normal; vec4 p = modelMatrix * vec4(position, 1.); loc = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;
    const scoarta = this.#coace(A.d(2048, 1024), A.d(1024, 512), `float rasucit = .5 * nori(3. * d), benzi = nori(vec3(1.4 * d.x, 7. * d.y + 3. * rasucit, 1.4 * d.z)), pete = nori(7. * d + rasucit);
      vec3 c = mix(vec3(.62, .05, .34), vec3(1., .36, .66), smoothstep(.25, .62, benzi)); c = mix(c, vec3(1., .72, .86), .65 * smoothstep(.55, .8, pete)); gl_FragColor = vec4(mix(c, vec3(.36, .06, .42), .6 * smoothstep(.45, .25, pete)), 1.);`);
    const u = this.uPlaneta = { scoarta: { value: scoarta }, tarie: { value: 1 }, noapte: { value: 0 }, ceas: this.U.ceas, ceata: { value: culoare() }, lampa: { value: v3(-.75, .42, .15).normalize() } }, g = this.planeta = new T.Group(); g.position.copy(SPRE).multiplyScalar(2300).setY(RAZA * .52); this.scena.add(g);
    const mat = new T.ShaderMaterial({ transparent: true, uniforms: u, vertexShader: pe, fragmentShader: `
      varying vec3 spre, loc, fata; uniform sampler2D scoarta; uniform float tarie, noapte, ceas; uniform vec3 ceata, lampa;
      void main() {
        vec3 d = normalize(spre), n = normalize(fata); vec3 c = textureLod(scoarta, vec2((atan(d.z, d.x) + ceas * .004) / ${TUR.toFixed(7)} + .5, asin(d.y) / 3.14159265 + .5), 0.).rgb;
        float zi = smoothstep(-.25, .75, dot(n, lampa)), margine = 1. - max(0., dot(n, normalize(cameraPosition - loc)));
        c = c * mix(.1, 1.25, zi) + vec3(1., .45, .75) * pow(margine, 2.6) * (.25 + .9 * zi);
        c = mix(c, ceata, .22 * (1. - noapte) + mix(.75, .45, noapte) * exp(-max(0., loc.y) / 150.));
        gl_FragColor = vec4(c, tarie * mix(1., mix(.12, 1., zi), 1. - noapte) * smoothstep(0., .06, 1.02 - margine)); }` });
    this.#adauga(new T.Mesh(new T.SphereGeometry(RAZA, 64, 44), mat), -50, g); const mica = this.#adauga(new T.Mesh(new T.SphereGeometry(58, 32, 22), mat), -52, g); mica.position.set(-420, 560, 470);
    const halou = new T.ShaderMaterial({ ...LUMINA, uniforms: { tarie: u.tarie }, vertexShader: 'varying vec2 u; void main() { u = position.xy; vec4 m = modelViewMatrix[3]; m.xy += u; gl_Position = projectionMatrix * m; }',
      fragmentShader: `varying vec2 u; uniform float tarie; void main() { float d = length(u) / ${RAZA}.; gl_FragColor = vec4(vec3(1., .28, .62) * .34 * tarie * exp(-4.2 * max(0., d - .97)) * smoothstep(2.1, 1.2, d), 1.); }` });
    this.#adauga(new T.Mesh(new T.PlaneGeometry(RAZA * 4.4, RAZA * 4.4), halou), -51, g);
    const dungi = this.#coace(512, 1, 'float q = u.x * 2.2; gl_FragColor = vec4(.35 + .65 * zgomot(vec3(26. * q, 1., 2.)) * smoothstep(.1, .6, .2 + zgomot(vec3(9. * q, 7., 3.))));');
    this.uInel = { tarie: { value: 1 }, dungi: { value: dungi } }; const inel = new T.Mesh(new T.RingGeometry(RAZA * 1.3, RAZA * 2.02, 96, 1), new T.ShaderMaterial({ ...AER_DUBLU, uniforms: this.uInel, vertexShader: pe,
      fragmentShader: `varying vec3 spre, loc, fata; uniform sampler2D dungi; uniform float tarie; void main() { float d = length(spre.xy) / ${RAZA}., b = texture2D(dungi, vec2(d / 2.2, .5)).r; gl_FragColor = vec4(.95 * mix(vec3(1., .55, .8), vec3(1., .88, .95), b), .62 * b * tarie * smoothstep(1.32, 1.42, d) * smoothstep(2., 1.85, d) * smoothstep(0., 110., loc.y)); }` }));
    inel.rotation.x = 1.32; const tine = new T.Group(); tine.rotation.set(0, -.3, .42); g.add(tine); this.#adauga(inel, -49, tine);
  }
  #noapte(poarta) {
    const pune = (o, ordine) => { this.numaiNoaptea.push(this.#adauga(o, ordine)); return o; }, nebuloasa = this.#coace(512, 256, 'gl_FragColor = vec4(nori(3.2 * d + vec3(4., 1., 2.)));');
    pune(new T.Mesh(new T.SphereGeometry(3000, 32, 20), new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthWrite: false, uniforms: { spreP: { value: SPRE }, nebuloasa: { value: nebuloasa } }, vertexShader: CERUL, fragmentShader: ZGOMOT + `
      varying vec3 spre; uniform vec3 spreP; uniform sampler2D nebuloasa;
      void main() {
        vec3 d = normalize(spre); float y = max(d.y, 0.), roz = pow(max(0., dot(normalize(vec3(d.x, 0., d.z)), spreP)), 3.);
        vec3 c = mix(vec3(.16, .06, .2), vec3(.018, .02, .09), smoothstep(0., .45, y)) + roz * exp(-4.5 * y) * vec3(.42, .07, .24) + .6 * exp(-16. * y) * vec3(.3, .1, .22);
        float n = textureLod(nebuloasa, vec2(atan(d.z, d.x) / ${TUR.toFixed(7)} + .5, asin(d.y) / 3.14159265 + .5), 0.).r, fasie = 3. * dot(d, normalize(vec3(.35, .5, -.75)));
        c += 1.6 * exp(-fasie * fasie) * smoothstep(.35, .75, n) * vec3(.1, .05, .2);
        vec3 celula = floor(190. * d), in_ = 190. * d - celula - .5; if (samanta(celula) >= .9945) c += smoothstep(.5, .05, length(in_)) * smoothstep(.03, .25, d.y) * (.5 + 2. * samanta(celula + 3.)) * mix(vec3(1., .8, .95), vec3(.75, .85, 1.), samanta(celula + 9.));
        gl_FragColor = vec4(c, 1.); }` })), -100);
    /* luminile stațiunii */
    const n = 420, loc = new Float32Array(n * 3), ton = new Float32Array(n * 3), tonuri = ['#ffd9a0', '#ffb35e', '#ff4fa8', '#8fe3ff', '#fff3df'].map(culoare), g = new T.BufferGeometry();
    for (let i = 0; i < n; i++) { loc.set([zar(-750, 750), zar(8, 46), -zar(235, 425)], i * 3); tonuri[zar() < .65 ? i % 2 : i % 5].toArray(ton, i * 3); }
    g.setAttribute('position', new T.BufferAttribute(loc, 3)); g.setAttribute('color', new T.BufferAttribute(ton, 3));
    this.pata = desen(64, 64, x => { const p = x.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, 1], [.2, .7], [1, 0]].forEach(([k, a]) => p.addColorStop(k, `rgba(255,255,255,${a})`)); x.fillStyle = p; x.fillRect(0, 0, 64, 64); }, false);
    pune(new T.Points(g, new T.PointsMaterial({ size: 7, map: this.pata, vertexColors: true, ...LUMINA })), 0);
    /* razele de la poarta festivalului */
    this.raze = ['#ff2f95', '#b04cff', '#35d6ff', '#ff2f95', '#ffffff', '#b04cff'].map((c, i) => {
      const f = new T.PlaneGeometry(22, 260).translate(0, 130, 0), p = f.attributes.position; p.setX(2, p.getX(2) * .06); p.setX(3, p.getX(3) * .06);
      const m = pune(new T.Mesh(f, new T.ShaderMaterial({ ...LUMINA, side: AER_DUBLU.side, uniforms: { ton: { value: culoare(c) } }, vertexShader: peObiect('u'), fragmentShader: 'varying vec2 u; uniform vec3 ton; void main() { float sus = 1. - u.y, lat = smoothstep(0., .5, min(u.x, 1. - u.x)); gl_FragColor = vec4(ton * .5 * sus * sus * lat, 1.); }' })), 0);
      m.position.set(poarta.x + (i - 2.5) * 13, poarta.y + 2, poarta.z + 6); return m;
    });
    for (const o of this.numaiNoaptea) o.visible = false;
    FARURI.forEach(([x, y, z, d, c, p], i) => { this.umbre.U.becLoc.value[i].set(x, y, z, d); const q = culoare(c).multiplyScalar(p); this.umbre.U.becTon.value[i].set(q.r, q.g, q.b, 1); });
  }
  /* Aduce ce îi trebuie unui cer, înainte să se vadă. */
  pregateste(nume) {
    const c = CERURI[nume]; return this.medii[nume] ??= c.foto ? Promise.all([new T.TextureLoader().loadAsync(`${this.baza}cer-${nume}.webp`), descarca(`${this.baza}lumina-${nume}.bin`)]).then(([poza, b]) => { poza.generateMipmaps = false; poza.minFilter = T.LinearFilter; if (this.oprit) return poza.dispose(); this.r.initTexture(poza); this.texturi[nume] = poza; return this.#mediu(dinFoto(b)); }) : Promise.resolve(this.#mediu(panzaNoptii()));
  }
  #mediu(t) { t.mapping = T.EquirectangularReflectionMapping; const f = new T.PMREMGenerator(this.r), rt = f.fromEquirectangular(t); f.dispose(); t.dispose(); this.tinte.push(rt); return rt.texture; }
  async pune(nume) {
    const mediu = await this.pregateste(nume); if (this.oprit || this.nume === nume) return; const c = this.c = CERURI[nume], s = this.scena, n = nume === 'noapte'; this.nume = nume;
    s.environment = mediu; s.environmentRotation.set(0, c.rotit, 0); s.environmentIntensity = c.mediu; this.dir.set(...c.soare).normalize(); this.soare.position.copy(this.dir).multiplyScalar(100); this.soare.color.set(c.raza); this.soare.intensity = c.lumina;
    this.bolta.color.set(c.bolta[0]); this.bolta.groundColor.set(c.bolta[1]); this.bolta.intensity = c.bolta[2]; this.ceata = culoare(c.ceata); this.adancul = culoare(c.adanc).lerp(culoare(c.clar), .75).multiplyScalar(.85); this.umbre.U.noapte.value = n ? 1 : 0;
    if (c.foto) { const u = this.uZi; u.poza.value = this.texturi[nume]; u.rotit.value = c.rotit; u.amestec.value = c.poza; u.sus.value.set(c.sus); u.jos.value.set(c.jos); u.raza.value.set(c.raza); }
    const p = this.uPlaneta; p.tarie.value = c.planeta; p.ceata.value.copy(this.ceata); p.noapte.value = n ? 1 : 0; this.uInel.tarie.value = c.planeta * (n ? 1 : .8); for (const o of this.numaiNoaptea) o.visible = n; this.sub = undefined;
  }
  /* „sub” = camera e sub apă: cerul dispare, totul se pierde în verde. */
  cadru(t, cam, sub, corp) {
    this.U.ceas.value = t; const n = this.nume === 'noapte';
    if (sub !== this.sub) { this.sub = sub; const s = this.scena; s.fog.color.copy(sub ? this.adancul : this.ceata); s.fog.density = sub ? .07 : CEATA; s.background = sub ? s.fog.color : null; s.environmentIntensity = sub ? .8 : this.c.mediu; this.planeta.visible = !sub; this.domZi.visible = !sub && !n; this.numaiNoaptea[0].visible = n && !sub; }
    if (!n) return; this.umbre.U.becLoc.value[0].set(corp.x - 2, corp.y + 2, corp.z + 2.5, 16);
    this.raze.forEach((m, i) => m.rotation.set(0, Math.atan2(cam.x - m.position.x, cam.z - m.position.z), .6 * Math.sin(.5 * t + 1.1 * i)));
  }
  opreste() { this.oprit = true; for (const t of this.tinte) t.dispose(); for (const t of Object.values(this.texturi)) t.dispose(); this.pata.dispose(); }
}
/* Fotografia cerului, 512 × 256, ținută pe canale cu exponent comun. Rândul de sus al pozei ajunge ultimul, cum îl vrea placa video. */
function dinFoto(b) {
  const l = 512, h = 256, n = l * h, s = new Uint8Array(b), d = new Uint16Array(n * 4), spre = T.DataUtils.toHalfFloat;
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) { const i = y * l + x, o = ((h - 1 - y) * l + x) * 4, k = 2 ** (s[n * 3 + i] - 136); for (let c = 0; c < 3; c++) d[o + c] = spre(Math.min(65000, s[n * c + i] * k)); d[o + 3] = 15360; }
  const t = new T.DataTexture(d, l, h, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
const PETE = [[.45, 112, 60, '#ff8fd0'], [.45, 112, 22, '#ffffff'], [-1.8, 124, 70, '#ff4fa8'], [-2.4, 124, 40, '#5fd8ff'], [2.2, 60, 50, '#4a55d8']];
const panzaNoptii = () => desen(512, 256, (x, l, h) => {
  const umple = f => { x.fillStyle = f; x.fillRect(0, 0, l, h); }, fund = x.createLinearGradient(0, 0, 0, h); for (const [k, c] of [[0, '#0a0c2c'], [.38, '#23185a'], [.5, '#6b2a78'], [.52, '#0b1a3c'], [1, '#040a1c']]) fund.addColorStop(k, c); umple(fund);
  for (const [a, y, raza, c] of PETE) { const px = (a / TUR + .5) * l, p = x.createRadialGradient(px, y, 0, px, y, raza); p.addColorStop(0, c); p.addColorStop(1, 'transparent'); umple(p); }
});
