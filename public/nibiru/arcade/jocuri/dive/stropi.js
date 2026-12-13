/* Stropii, ceața, bulele și coroana de apă care se ridică la intrare. Totul se socotește pe placa video, din locul și viteza de plecare. */
import { LUMINA, AER_DUBLU, zar as zarGl, ASCUNS } from '../../nucleu/gl.js';
import { T, v3, culoare, zar, TUR } from './unelte.js';
const STROP = 0, CEATA = 1, BULA = 2, r = Math.random, clopot = a => (r() + r() + r() - 1.5) * a;

const VARF = `attribute vec3 loc, iute; attribute vec4 fel; uniform float ceas; varying float tarie, ce; varying vec2 u;
void main() {
  float s = ceas - fel.x, k = s / fel.y; ce = fel.w; u = position.xy; tarie = 0.; ${ASCUNS} if (s < 0. || k > 1.) return;
  bool strop = ce < .5, bula = ce > 1.5; float franare = strop ? .35 : bula ? 2.2 : 1.8, mers = exp(-franare * s), cade = strop ? 4.6 : .9; vec3 v = iute * mers, p = loc + iute * (1. - mers) / franare;
  if (bula) { p.y += .6 * s; if (p.y > -.08) return; } else { p.y -= cade * s * s; v.y -= 2. * cade * s; if (p.y < -.04) return; }
  tarie = strop ? .8 * (1. - k * k) : bula ? .55 * (1. - k) : .06 * (1. - k) * smoothstep(0., .1, k);
  vec4 q = viewMatrix * vec4(p, 1.); float marime = fel.z * (strop ? .62 : bula ? 1. : 1. + 3.2 * k);
  if (strop) { vec2 d = (viewMatrix * vec4(v, 0.)).xy; float l = length(d); d = l > .01 ? d / l : vec2(0., 1.); q.xy += d * u.y * (marime + min(.12, .009 * l)) + vec2(-d.y, d.x) * u.x * marime; }
  else { if (!bula) { tarie *= smoothstep(1.2, 3.6, -q.z); if (tarie < .003) return; } float a = 1.7 * float(gl_InstanceID) + .4 * s; q.xy += marime * vec2(u.x * cos(a) - u.y * sin(a), u.x * sin(a) + u.y * cos(a)); }
  gl_Position = projectionMatrix * q; }`;
const PIXEL = `uniform sampler2D pete; uniform vec3 ton; varying float tarie, ce; varying vec2 u;
void main() { float a = ce > 1.5 ? smoothstep(1., .85, length(u)) * (.18 + .8 * smoothstep(.55, .95, length(u))) + .9 * smoothstep(.35, 0., distance(u, vec2(-.35, .4))) : texture2D(pete, vec2((u.x + 1.) * .25 + (ce > .5 ? .5 : 0.), u.y * .5 + .5)).a;
  a *= tarie; if (a < .004) discard; gl_FragColor = vec4(ton, a); }`;

/* Două pete una lângă alta: un strop rotund și un norișor. */
function pete() {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 256; c.height = 128;
  const pata = (px, py, raza, trepte, st, l) => { const g = x.createRadialGradient(px, py, 0, px, py, raza); for (const [k, a] of trepte) g.addColorStop(k, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(st, 0, l, 128); };
  pata(64, 64, 60, [[0, 1], [.35, .85], [.7, .22], [1, 0]], 0, 128);
  for (let i = 0; i < 90; i++) { const a = zar(TUR), d = 44 * r() ** .8; pata(192 + Math.cos(a) * d, 64 + Math.sin(a) * d, zar(8, 24), [[0, .13], [1, 0]], 128, 128); }
  return new T.CanvasTexture(c);
}

/* Peretele de apă: „guler” = coroana deschisă în jurul corpului, altfel coloana care țâșnește din mijloc. */
const RUPT = `${zarGl('grunte', 127.1, 311.7)}
float valuri(vec2 p) { vec2 c = floor(p), t = smoothstep(0., 1., p - c); return mix(mix(grunte(c), grunte(c + vec2(1., 0.)), t.x), mix(grunte(c + vec2(0., 1.)), grunte(c + 1.), t.x), t.y); }`;
const perete = guler => new T.ShaderMaterial({
  ...AER_DUBLU, forceSinglePass: true,
  uniforms: { ceas: { value: 0 }, plecat: { value: -99 }, forta: { value: 1 }, sort: { value: 0 }, lat: { value: 0 }, ton: { value: culoare() }, soare: { value: v3(.4, .8, .3) }, cer: { value: culoare('#9fd3ff') }, apa: { value: culoare('#0f97a8') } },
  vertexShader: RUPT + `uniform float ceas, plecat, forta, sort, lat; varying vec3 vLoc, vFata; varying vec2 u; varying float varsta;
    void main() { u = uv; varsta = ceas - plecat; float sus = position.y + .5, unghi = atan(position.z, position.x), raza, inalt;
      ${guler ? `float k = clamp(varsta / (.55 + .55 * forta), 0., 1.); inalt = (.14 + 1.55 * forta) * sin(3.1416 * pow(k, .6)) * mix(.5, 1.35, valuri(vec2(4.5 * unghi + sort, 0.)));
        /* pe burtă apa nu sare în cerc: iese în două aripi, pe lângă corp */
        float aripa = pow(abs(cos(unghi)), 1.7); inalt *= mix(1., .1 + .8 * aripa, lat);
        raza = (.15 + (.28 + 1.9 * forta) * (1. - exp(-3.2 * varsta))) * mix(1., .6 + .55 * aripa, lat) * (1. + sus * (.18 + .3 * forta + .45 * lat * aripa)) + sus * (.06 * sin(7. * unghi + sort) + .04 * sus * sin(17. * unghi + 3. * sort));`
      : `float s = varsta - .2; inalt = s < 0. ? 0. : (.35 + 2.2 * forta) * sin(3.1416 * pow(clamp(s / (.6 + .6 * forta), 0., 1.), .7)); raza = (.16 + .2 * forta) * (1. - .7 * sus) * (.55 + .9 * valuri(vec2(2.6 * unghi + sort, 3. * sus - 2. * varsta)));`}
      vec3 p = vec3(cos(unghi) * raza, sus * inalt, sin(unghi) * raza); vFata = vec3(p.x, .25, p.z); vec4 l = modelMatrix * vec4(p, 1.); vLoc = l.xyz; gl_Position = projectionMatrix * viewMatrix * l; }`,
  fragmentShader: RUPT + `uniform float sort, lat; uniform vec3 ton, soare, cer, apa; varying vec3 vLoc, vFata; varying vec2 u; varying float varsta;
    void main() { if (varsta < 0. || varsta > 1.8) discard; float stins = lat * smoothstep(.04, .26, varsta);
      float fire = .55 * valuri(vec2(38. * u.x + sort, 1.6 * u.y - 1.2 * varsta)) + .3 * valuri(vec2(95. * u.x + 2. * sort, 5. * u.y - 3. * varsta)) + .15 * valuri(vec2(260. * u.x, 16. * u.y - 6. * varsta));
      float gol = ${guler ? 'smoothstep(.35, 1.05, u.y) * (.75 + 1.1 * varsta) + .5 * smoothstep(.55, 1.4, varsta)' : 'smoothstep(.0, .95, u.y) * (.62 + .7 * varsta) + .18 + .5 * smoothstep(.7, 1.4, varsta)'}, plin = smoothstep(gol - .06, gol + .06, fire + .08 - .5 * stins - .16 * lat * u.y); if (plin < .02) discard;
      vec3 v = normalize(cameraPosition - vLoc), n = normalize(vFata) * (gl_FrontFacing ? 1. : -1.); float muchie = 1. - abs(dot(n, v)); muchie *= muchie; float alb = clamp(.7 * smoothstep(.35, .75, fire) + .5 * smoothstep(.3, .9, u.y), 0., 1.);
      vec3 c = mix(1.25 * apa + .3 * cer, ton, .45 + .55 * alb) * (.55 + .45 * max(0., dot(n, soare))) + .35 * cer * muchie + 1.6 * pow(max(0., dot(reflect(-soare, n), v)), 40.);
      gl_FragColor = vec4(c, clamp(plin * (.35 + .55 * alb + .2 * muchie) * (.7 + .5 * fire), 0., .95) * (1. - smoothstep(1.1, 1.8, varsta)) * (1. - .85 * stins) * smoothstep(0., .22, u.y)); }`,
});

export class Stropi {
  constructor(A, scena) {
    const max = this.max = A.d(12000, 7000), g = this.g = new T.InstancedBufferGeometry(); this.cat = A.stropi; this.i = 0; this.scris = []; this.ultimul = -1;
    g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = max;
    this.date = [['loc', 3], ['iute', 3], ['fel', 4]].map(([n, k]) => { const a = new T.InstancedBufferAttribute(new Float32Array(max * k), k).setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; }); for (let i = 0; i < max; i++) this.date[2].setXYZW(i, -99, 1, 0, 0);
    this.ton = culoare(); this.U = { ceas: { value: 0 }, pete: { value: pete() }, ton: { value: this.ton } };
    this.el = new T.Mesh(g, new T.ShaderMaterial({ ...AER_DUBLU, forceSinglePass: true, uniforms: this.U, vertexShader: VARF, fragmentShader: PIXEL })); this.el.frustumCulled = false; this.el.renderOrder = 8; scena.add(this.el);
    this.pereti = [0, 1].map(() => [[96, 10, true], [32, 14, false]].map(([felii, rand, guler]) => { const m = new T.Mesh(new T.CylinderGeometry(1, 1, 1, felii, rand, true), perete(guler)); m.frustumCulled = false; m.renderOrder = 7; m.visible = false; m.material.uniforms.ceas = this.U.ceas; m.material.uniforms.ton = this.U.ton; scena.add(m); return m; })); this.randul = 0;
  }
  cer(c, soare) { for (const m of this.pereti.flat()) { const u = m.material.uniforms; u.soare.value.copy(soare); u.cer.value.set(c.ceata); u.apa.value.set(c.clar); } }
  /* un grăunte: loc, viteză, când pleacă, cât trăiește, mărime, fel */
  unul(x, y, z, a, b, c, cand, viata, marime, fel) { const i = this.i++ % this.max, [p, v, d] = this.date; p.setXYZ(i, x, y, z); v.setXYZ(i, a, b, c); d.setXYZW(i, cand, viata, marime, fel); this.ultimul = Math.max(this.ultimul, cand + viata); this.nou = (this.nou || 0) + 1; }
  /* n grăunți aruncați în cerc; „fa” spune viteza în afară, viteza în sus, raza de plecare, abaterea, întârzierea, viața, mărimea */
  #jerba(n, x, y, z, t, fel, fa) { for (let i = Math.round(n * (fel === CEATA ? 1 : this.cat)); i--;) { const a = zar(TUR), o = fa(), s = Math.sin(a), c = Math.cos(a); this.unul(x + c * o.raza, y, z + s * o.raza, c * o.afara + clopot(o.abatere || 0), o.sus + clopot(o.abatereSus || 0), s * o.afara + clopot(o.abatere || 0), t + (o.dupa || 0), o.viata, o.marime, fel); } }
  /* f: 0 = intrare de scufundător, peste 1 = bombă */
  lovitura(x, z, t, f, viteza = 14, v = false) {
    const k = .75 + viteza / 56, H = .55 + .65 * f;
    for (const m of this.pereti[this.randul++ % 2]) { m.position.set(x, -.02, z); m.visible = true; const u = m.material.uniforms; u.plecat.value = t; u.forta.value = f; u.sort.value = zar(50); u.lat.value = v ? 1 : 0; }
    for (let j = Math.round(16 + 26 * f); j--;) { const a = zar(TUR), c = Math.cos(a), s = Math.sin(a), sus = (1.6 + zar(2.2) + zar(5.2) * f) * k, afara = (.45 + zar(.5 + 2.8 * f)) * k, n = Math.round((26 + 30 * f) * this.cat); for (let i = 0; i < n; i++) { const q = i / n, d = .16 + .25 * f * r(); this.unul(x + c * d, .02, z + s * d, c * afara * q + clopot(.35), sus * q + clopot(.35), s * afara * q + clopot(.35), t + zar(.05), zar(.45, 1.35), .008 + r() * r() * .025 * (1.4 - q), STROP); } }
    this.#jerba(250 + 1300 * f, x, .05, z, t, STROP, () => ({ raza: .2, afara: zar(.8 + 3.6 * f), abatere: .6, sus: (1 + r() * r() * (3 + 7 * f)) * k, dupa: zar(.12), viata: zar(.5, 1.6), marime: .006 + .016 * r() * r() }));
    this.#jerba(120 + 200 * f, x, 0, z, t, STROP, () => { const q = r() ** .55; return { raza: zar(.14), afara: 0, abatere: (.35 + .8 * f) * q, sus: (2.8 + 4.6 * (.35 + .65 * f)) * q * k, dupa: zar(.24, .38), viata: zar(.7, 1.5), marime: .008 + .028 * r() * r() }; });
    this.#jerba(34 + 120 * f, x, .15, z, t, CEATA, () => ({ raza: .3, afara: zar(.7 + 2.4 * f), sus: .6 + zar(1.6 + 3.6 * f), dupa: zar(.3), viata: zar(.8, 2), marime: .14 + zar(.22 + .3 * f) }));
    this.#jerba(160 + 620 * f, x, .05, z, t, STROP, () => ({ raza: .3, afara: zar(.4, 2.8) * (.45 + f), sus: (2.2 + 7 * r() * r()) * H, dupa: zar(.09), viata: zar(.8, 1.7), marime: .014 + .055 * r() * r() }));
    for (let i = Math.round((90 + 420 * f) * this.cat); i--;) { const q = r() ** .6, g = (.25 + .7 * f) * q; this.unul(x, .05, z, zar(-g, g), (3.5 + 6.5 * f) * q, zar(-g, g), t + zar(.16, .32), zar(.9, 1.7), .02 + .06 * r() * r(), STROP); }
    /* intrarea oblică: două aripi de apă, în stânga și în dreapta, ca un V; coloana din mijloc vine după ele */
    if (v) for (const s of [-1, 1]) { for (let i = Math.round(760 * this.cat); i--;) { const q = r() ** .6; this.unul(x + s * .2, .03, z + clopot(.9), s * (1.4 + 3 * q + clopot(.3)) * H, (2 + 5.4 * q + clopot(.5)) * H, clopot(.8), t + zar(.1), zar(.8, 1.6), .01 + .042 * r() * r(), STROP); } for (let i = 20; i--;) { const q = r(); this.unul(x + s * .3, .1, z + clopot(.9), s * (2 + 4 * q), 2 + 4.5 * q, clopot(1), t + zar(.12), zar(.7, 1.3), zar(.14, .32), CEATA); } }
    this.#jerba(12 + 60 * f, x, .2, z, t, CEATA, () => ({ raza: .35, afara: zar(1 + 2.2 * f), sus: zar(1, 6) * H, dupa: zar(.22), viata: zar(.7, 1.6), marime: zar(.2, .55) }));
  }
  bule(x, y, z, t, n, d) { for (let i = 0; i < n; i++) this.unul(x + zar(-d, d), y + zar(-d, d), z + zar(-d, d), zar(-.35, .35), zar(-.3, .2), zar(-.35, .35), t + zar(.1), zar(1, 2.8), .006 + .035 * r() * r(), BULA); }
  picura(x, y, z, t, n) { for (let i = 0; i < n; i++) this.unul(x + zar(-.2, .2), y + zar(-.3, .3), z + zar(-.15, .15), zar(-.3, .3), zar(.5), zar(-.3, .3), t, .5, zar(.003, .007), STROP); }
  cadru(t) {
    this.U.ceas.value = t; this.el.visible = t < this.ultimul; for (const m of this.pereti.flat()) m.visible &&= t - m.material.uniforms.plecat.value < 1.8;
    if (!this.nou) return; this.g.instanceCount = Math.min(this.max, this.i); const n = Math.min(this.nou, this.max), de = (this.i - n) % this.max; this.nou = 0;
    for (const a of this.date) { a.clearUpdateRanges(); const k = a.itemSize; a.addUpdateRange(Math.max(0, de) * k, Math.min(n, this.max - de) * k); if (de + n > this.max) a.addUpdateRange(0, (de + n - this.max) * k); a.needsUpdate = true; }
  }
  opreste() { this.U.pete.value.dispose(); this.g.dispose(); this.el.material.dispose(); for (const m of this.pereti.flat()) { m.geometry.dispose(); m.material.dispose(); } }
}

/* Artificiile și scânteile: puncte luminoase care se sting. */
export class Scantei {
  constructor(scena, pata, inalt) {
    const n = this.n = 2600, g = this.g = new T.BufferGeometry(); this.i = 0; this.ultimul = -1; this.date = [['position', 3], ['iute', 3], ['ton', 3], ['viata', 2]].map(([nume, k]) => { const a = new T.BufferAttribute(new Float32Array(n * k), k).setUsage(T.DynamicDrawUsage); g.setAttribute(nume, a); return a; }); for (let i = 0; i < n; i++) this.date[3].setXY(i, -99, 1);
    this.U = { ceas: { value: 0 }, pata: { value: pata }, inalt };
    this.el = new T.Points(g, new T.ShaderMaterial({ ...LUMINA, uniforms: this.U, vertexShader: `attribute vec3 iute, ton; attribute vec2 viata; uniform float ceas, inalt; varying vec3 c;
      void main() { float s = ceas - viata.x, k = s / viata.y; c = vec3(0.); gl_PointSize = 0.; ${ASCUNS} if (s < 0. || k > 1.) return; vec4 q = viewMatrix * vec4(position + iute * (1. - exp(-1.7 * s)) / 1.7 - vec3(0., 2.4 * s * s, 0.), 1.);
        c = ton * (1. - k) * (1. - k) * (k < .55 ? 1. : 1. + .8 * sin(40. * s + position.x)); gl_PointSize = min(26., 1.35 * inalt / -q.z * (1.2 - .6 * k)); gl_Position = projectionMatrix * q; }`, fragmentShader: 'uniform sampler2D pata; varying vec3 c; void main() { gl_FragColor = vec4(2.2 * c * texture2D(pata, gl_PointCoord).a, 1.); }' }));
    this.el.frustumCulled = false; this.el.renderOrder = -40; scena.add(this.el); this.tonuri = ['#ff2f95', '#ffffff', '#b04cff', '#35d6ff', '#ffb21a', '#ff7ac0'].map(culoare);
  }
  #unul(x, y, z, a, b, c, ton, t, viata) { const i = this.i++ % this.n, [p, v, q, d] = this.date; p.setXYZ(i, x, y, z); v.setXYZ(i, a, b, c); q.setXYZ(i, ton.r, ton.g, ton.b); d.setXY(i, t, viata); this.ultimul = Math.max(this.ultimul, t + viata); this.nou = true; }
  artificiu(x, y, z, t, k = 1) { const doua = [0, 1].map(() => this.tonuri[zar(6) | 0]); for (let j = 0; j < 170; j++) { const u = zar(-1, 1), a = zar(TUR), c = Math.sqrt(1 - u * u), w = (j % 3 ? 26 : 15) * k * zar(.9, 1.08); this.#unul(x, y, z, Math.cos(a) * c * w, u * w, Math.sin(a) * c * w, doua[j % 3 ? 0 : 1], t + zar(.03), zar(1.5, 2.4)); } }
  scanteie(p, iute, ton, n, viata, t) { const q = culoare(ton); while (n--) this.#unul(p.x + zar(-.15, .15), p.y + zar(-.15, .15), p.z + zar(-.15, .15), zar(-.5, .5) * iute, zar(-.2, .8) * iute, zar(-.5, .5) * iute, q, t, viata * zar(.6, 1.2)); }
  cadru(t) { this.U.ceas.value = t; this.el.visible = t < this.ultimul; if (this.nou) { for (const a of this.date) a.needsUpdate = true; this.nou = false; } }
  opreste() { this.g.dispose(); this.el.material.dispose(); }
}
