/* Marea: cinci valuri adunate, oglinda în care se vede epava, spuma de la carenă și cercurile de la impact. */
import { T, culoare } from './unelte.js';
/* direcție (x, z), lungime în metri, înălțime în metri */
const VALURI = [[.92, .39, 23, .15], [.55, .83, 14, .085], [-.3, .95, 8.5, .05], [.99, -.1, 5.2, .03], [.2, -.98, 3.4, .016]].map(([x, z, lung, inalt]) => { const k = 2 * Math.PI / lung; return { x: x * k, z: z * k, iute: Math.sqrt(9.81 * k), inalt }; });
export const valLa = (x, z, t) => VALURI.reduce((s, v) => s + v.inalt * Math.sin(v.x * x + v.z * z - v.iute * t), 0);
const IMPACTURI = 4, nr = x => x.toFixed(5);

const VARF = `uniform mat4 spreOglinda; uniform float ceas; varying vec4 vOgl; varying vec3 vLoc; varying vec2 vPanta; varying float vVal;
void main() {
  vec4 loc = modelMatrix * vec4(position, 1.); vOgl = spreOglinda * loc; float plat = 1. - smoothstep(120., 700., distance(loc.xz, cameraPosition.xz)); vVal = 0.; vPanta = vec2(0.);
  ${VALURI.map(v => `{ vec2 k = vec2(${nr(v.x)}, ${nr(v.z)}); float faza = dot(k, loc.xz) - ${nr(v.iute)} * ceas, a = ${nr(v.inalt)} * plat; vVal += a * sin(faza); vPanta += a * cos(faza) * k; }`).join('\n  ')}
  loc.y += vVal; vLoc = loc.xyz; gl_Position = projectionMatrix * viewMatrix * loc; }`;

/* apa.webp: r, g = panta valurelelor, b = plasa de lumină și spuma. Trei citiri la mărimi diferite ajung pentru tot. */
const CULOARE = simplu => `uniform sampler2D oglinda, unde; uniform float ceas, dedesubt; uniform vec3 soare, raza, adanc, clar, ceata, fund; uniform vec4 cazut[${IMPACTURI}];
varying vec4 vOgl; varying vec3 vLoc; varying vec2 vPanta; varying float vVal;
/* jumătatea lățimii epavei la linia apei; prova e la x negativ, iar jumătatea din față e puțin întoarsă */
float carenaLa(vec2 p) {
  float x = -p.x, u = (x + 59.5) / 121.5, prova = max(0., 1. - pow(max(u - .64, 0.) / .36, 1.7)), pupa = pow(max(0., 1. - pow(max(.26 - u, 0.) / .26, 2.2)), .75), mijloc = x > 4. ? .5 + .0384 * (x - 4.) : 0.;
  float d = abs(p.y - mijloc) - 8.5 * prova * pupa; if (x > 62.2 || x < -59.5) d = max(d, length(vec2(x - (x > 0. ? 62.2 : -59.5), p.y - mijloc))); return max(d, min(x + 1.8, (p.y > 0. ? 7. : 16.5) - x)); }
void main() {
  vec3 ochi = cameraPosition - vLoc; float departe = length(ochi); ochi /= departe; vec2 p = vLoc.xz;
  float aproape = 1. / (1. + .012 * departe), larg = smoothstep(25., 160., departe), spuma = 0., lapte = 0.;
  const mat2 R = mat2(.8, .6, -.6, .8); vec3 a = texture2D(unde, .031 * p + vec2(.011, .007) * ceas).rgb, b = texture2D(unde, .117 * (R * p) + vec2(-.026, .017) * ceas).rgb, f = texture2D(unde, .43 * p + vec2(.05, -.06) * ceas).rgb;
  vec2 mic = (a.rg - .5) * .62 + (b.rg - .5) * R * .58 * (.35 + .65 * aproape) + (f.rg - .5) * .42 * aproape; vec2 panta = vPanta + mic;
  for (int i = 0; i < ${IMPACTURI}; i++) {
    float varsta = ceas - cazut[i].z, forta = cazut[i].w; if (varsta <= 0. || varsta >= 14.) continue;
    vec2 d = p - cazut[i].xy; float r = length(d) + 1e-4; if (r > 26.) continue; float val = (r - .864 - 1.728 * varsta) / (1. + .7 * varsta);
    panta += .55 * d / r * sin(3.4 * r - 8. * varsta) * exp(-val * val - .32 * varsta) * forta;
    /* două plase răsucite una față de alta se rup între ele: rămân petice și dâre, nu ochiuri de plasă */
    vec2 ras = R * p + .35 * (a.rg - .5) * (2. + varsta); float petic = texture2D(unde, .061 * ras + .02 * varsta).b, fir = texture2D(unde, .37 * (R * ras) - .03 * varsta).b, bob = texture2D(unde, 1.7 * p + .05 * varsta).b;
    float rupt = .62 * petic + .34 * fir * (.5 + b.b) + .3 * bob + .06, intindere = .22 + 1.3 * forta * smoothstep(.05, .9, varsta) + .3 * varsta;
    float pata = smoothstep(0., .55, 1. - r / intindere + (rupt - .55) * mix(1.5, 4., smoothstep(.2, 1.5, varsta))) * exp(-.45 * varsta) * smoothstep(0., .12, varsta), q = (r - .7 - 1.5 * varsta) / (.35 + .14 * varsta);
    spuma += (.45 + .55 * forta) * (1.15 * pata + .5 * forta * exp(-q * q - .7 * varsta)) * smoothstep(.38, .74, rupt + .34 * exp(-1.2 * varsta)); lapte += forta * smoothstep(1.25, .1, r / intindere) * exp(-.3 * varsta) * smoothstep(0., .25, varsta);
  }
  if (dedesubt > .5) {  /* de sub apă se vede cerul doar printr-un cerc, restul întoarce verdele fundului */
    vec3 n = normalize(vec3(-panta.x, 1., -panta.y)), v = -ochi; vec3 c = mix(.75 * fund, vec3(.6325, 1.0925, 1.058) * raza, smoothstep(.62, .74, abs(dot(v, n)))) + .35 * fund * (mic.x + mic.y);
    c += 2.5 * raza * pow(max(0., dot(normalize(v + .5 * vec3(panta.x, 0., panta.y)), soare)), 60.); gl_FragColor = vec4(mix(fund, c, exp(-.09 * departe)), 1.); return; }
  vec3 n = normalize(vec3(-panta.x, 1., -panta.y)); float drept = max(0., dot(n, ochi)), luciu = min(.72, .02 + .98 * pow(1. - drept, 5.)) * (1. - .25 * larg), cald = max(0., dot(n, soare));
  vec2 u = clamp(vOgl.xy / vOgl.w + n.xz * vec2(.09, .17), .002, .998); ${simplu ? 'vec3 vazut = texture2D(oglinda, u).rgb;' : 'vec2 pas = vec2(.003, .012); vec3 vazut = (texture2D(oglinda, u).rgb + texture2D(oglinda, min(u + pas, .998)).rgb + texture2D(oglinda, max(u - pas, .002)).rgb) / 3.;'}
  float carena = carenaLa(p);
  /* fundul: nisip deschis și pâlcuri de alge; se ghicește doar când te uiți în jos */
  float alge = smoothstep(.40, .62, texture2D(unde, .0071 * p + .12 * mic).b + .25 * a.b), jos = drept * drept;
  float limpede = .42 + .36 * jos * (1. - .8 * alge) - .16 * alge * (1. - .5 * larg) + .30 * smoothstep(60., -170., vLoc.z) + .8 * vVal + .55 * dot(mic, normalize(soare.xz)) * aproape;
  vec3 apa = mix(adanc, clar, clamp(limpede, 0., 1.)) * (.62 + .5 * smoothstep(.45, 1., cald));
  float prin = max(0., dot(-ochi, normalize(vec3(soare.x + 1e-4, 0., soare.z)))); apa += clar * raza * (.16 * smoothstep(.05, .34, vVal + .5 * (mic.x + mic.y)) + .4 * prin * prin * smoothstep(0., .25, vVal + .4 * mic.y)) * (1. - .7 * larg);
  float plasa = min(a.b, b.b) + .45 * f.b; apa += clar * raza * .34 * smoothstep(.44, .92, plasa) * jos * aproape;   /* ochiurile de lumină */
  apa = mix(apa, 1.15 * clar * raza + .16, clamp(.62 * lapte, 0., .75));   /* apa plină de aer se albește pe dedesubt */
  vec3 c = mix(1.12 * apa, vazut, luciu);
  vec3 h = normalize(ochi + soare); float lucire = max(0., dot(normalize(vec3(-1.25 * panta.x, 1., -1.25 * panta.y)), h)); c += raza * (3.2 * smoothstep(.9975, .9993, lucire) * (1. - smoothstep(50., 240., departe)) + .25 * pow(lucire, 240.));
  spuma += .5 * smoothstep(.17, .3, vVal + .25 * (a.b - .4)) * smoothstep(.5, .72, .5 * (b.b + f.b) + .1) * (1. - larg);
  float joc = .22 * sin(1.1 * ceas + .22 * vLoc.x) + .2 * sin(.7 * ceas - .09 * vLoc.x) + 1.5 * (b.b - .45);
  float gol = smoothstep(-19., -16., p.x) * smoothstep(4., 1., p.x), fire = smoothstep(.3, .62, .55 * b.b + .55 * f.b);
  if (carena < 6.) spuma += (1. - gol) * fire * ((1. - smoothstep(-.1, 1.1, carena + joc)) * smoothstep(-1.2, -.3, carena) * .75 + .3 * (1. - smoothstep(.1, .5, abs(carena + 1.5 * joc - 1.9))) * step(0., carena));
  float mal = -(vLoc.z + 190. + 45. * sin(vLoc.x / 260. + .5) + 30. * sin(vLoc.x / 95.) + .00035 * vLoc.x * vLoc.x); if (mal > -30.) spuma += smoothstep(-26., -3., mal) * smoothstep(.55, .7, .5 + .5 * sin(.35 * mal + .6 * ceas + 3. * b.b));
  c = mix(c, vec3(.80 + .22 * cald), clamp(spuma, 0., .95)); c *= mix(1., .42, smoothstep(.2, -2., carena));
  gl_FragColor = vec4(mix(ceata, c, exp(-pow(.0012 * departe, 1.5))), ${simplu ? '1.' : 'mix(.90, 1., clamp(2. * luciu + spuma + smoothstep(10., 60., departe), 0., 1.))'}); }`;

/* Pânza apei: inele tot mai rare spre larg, mereu cu centrul sub cameră. Triunghiurile stau pe felii, de două ori la rând, ca să se poată desena orice evantai dintr-o bucată. */
function panza(inele, felii) {
  const crestere = Math.pow(1.0485, 200 / inele), loc = [], ix = [];
  for (let i = 0; i <= inele; i++) for (let f = 0; f <= felii; f++) { const r = i ? .4 * crestere ** i : 0, a = f / felii * 2 * Math.PI; loc.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
  for (let k = 0, n = felii + 1; k < 2 * felii; k++) for (let i = 0; i < inele; i++) { const a = i * n + k % felii; ix.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(loc, 3)); g.setIndex(ix); return Object.assign(g, { felie: 6 * inele, felii });
}

const PLAN = new T.Vector4(), RAZA = new T.Vector3(), TUR = 2 * Math.PI, COLT = new T.Vector4();
export class Marea {
  constructor(A, scena, unde, soare) {
    unde.wrapS = unde.wrapT = T.RepeatWrapping; this.ogl = new T.WebGLRenderTarget(64, 64, { type: T.HalfFloatType, samples: A.mic ? 0 : 4 }); this.n = 1e9; this.ochi = new T.PerspectiveCamera(); this.urm = 0;
    const v = x => ({ value: x }); this.U = { oglinda: v(this.ogl.texture), spreOglinda: v(new T.Matrix4()), unde: v(unde), ceas: v(0), dedesubt: v(0), soare: v(soare), raza: v(culoare()), adanc: v(culoare()), clar: v(culoare()), ceata: v(culoare()), fund: v(culoare()), cazut: v(Array.from({ length: IMPACTURI }, () => new T.Vector4(0, 0, -100, 0))) };
    this.el = new T.Mesh(panza(A.d(200, 110), A.d(240, 132)), new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, forceSinglePass: true, uniforms: this.U, vertexShader: VARF, fragmentShader: CULOARE(A.mic) })); this.el.frustumCulled = false; this.el.renderOrder = 5; scena.add(this.el);
  }
  cer(c, adancul) { const u = this.U; u.raza.value.set(c.raza); u.adanc.value.set(c.adanc); u.clar.value.set(c.clar); u.ceata.value.set(c.ceata); u.fund.value.copy(adancul); this.n = 1e9; }
  lovitura(x, z, t, forta) { this.U.cazut.value[this.urm++ % IMPACTURI].set(x, z, t, forta); }
  cadru(t, cam, sub) { this.U.ceas.value = t; this.U.dedesubt.value = sub ? 1 : 0; const g = this.el.geometry, [dela, cate] = sub ? [0, g.felii] : this.#evantai(cam, g); g.setDrawRange(dela * g.felie, cate * g.felie); const e = cam.matrixWorld.elements, l = cate < g.felii ? 1.6 / (Math.hypot(e[8], e[10]) || 1) : 0; this.el.position.set(Math.round(cam.position.x + e[8] * l), 0, Math.round(cam.position.z + e[10] * l)); }
  /* Feliile de mare care se văd: între marginile ecranului, cu puțin în plus. Când camera se uită mult în jos, toate. */
  #evantai(cam, g) {
    const e = cam.matrixWorld.elements, fata = Math.atan2(-e[10], -e[8]); let larg = 0;
    for (let i = 0; i < 4; i++) { const r = RAZA.set(i & 1 ? 1 : -1, i & 2 ? 1 : -1, .5).applyMatrix4(cam.projectionMatrixInverse).transformDirection(cam.matrixWorld); if (Math.hypot(r.x, r.z) < .45) return [0, g.felii]; const d = Math.atan2(r.z, r.x) - fata; larg = Math.max(larg, Math.abs(d - TUR * Math.round(d / TUR))); }
    const f = g.felii, cate = Math.ceil((2 * larg + .7) / TUR * f); return cate >= f ? [0, f] : [((Math.floor((fata - larg - .35) / TUR * f) % f) + f) % f, cate];
  }
  /* Desenează lumea văzută de sub apă, în oglindă. Planul de tăiere e chiar fața apei, ca partea scufundată a epavei să nu apară. */
  rasfrange(r, scena, cam, marime, rar, taiat) {
    if (this.ogl.width !== marime) { this.ogl.setSize(marime, Math.round(marime * (cam.aspect < 1 ? 1 : .5625))); this.n = 1e9; }
    if (++this.n < rar && !taiat) return; this.n = 0;
    const o = this.ochi, e = cam.matrixWorld.elements; o.position.set(e[12], -e[13], e[14]); o.up.set(e[4], -e[5], e[6]); o.lookAt(e[12] - e[8], -e[13] + e[9], e[14] - e[10]); o.updateMatrixWorld(); o.projectionMatrix.copy(cam.projectionMatrix);
    this.U.spreOglinda.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(o.projectionMatrix).multiply(o.matrixWorldInverse);
    const w = o.matrixWorldInverse.elements, plan = PLAN.set(w[4], w[5], w[6], o.position.y + .02), m = o.projectionMatrix.elements, colt = COLT.set((Math.sign(plan.x) + m[8]) / m[0], (Math.sign(plan.y) + m[9]) / m[5], -1, (1 + m[10]) / m[14]); plan.multiplyScalar(2 / plan.dot(colt));
    m[2] = plan.x; m[6] = plan.y; m[10] = plan.z + 1; m[14] = plan.w; o.projectionMatrixInverse.copy(o.projectionMatrix).invert();
    this.el.visible = false; r.setRenderTarget(this.ogl); r.clear(); r.render(scena, o); r.setRenderTarget(null); this.el.visible = true;
  }
  opreste() { this.ogl.dispose(); this.el.geometry.dispose(); this.el.material.dispose(); }
}
