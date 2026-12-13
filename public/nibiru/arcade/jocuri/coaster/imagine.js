/* Drumul imaginii până pe ecran: scena se desenează cu lumini mai tari decât albul, strălucirea se împrăștie, apoi vin mișcarea, culorile și marginile întunecate. */
import { pePanza } from '../../nucleu/gl.js';
import { T } from '../../nucleu/lume3d.js';
const TREPTE = 5, LATIMI = [3, 5, 7, 9, 11], FORTE = [1, .8, .6, .4, .2], INTINDERE = .6, VARF = pePanza('u');
/* Un pixel stricat (infinit) s-ar împrăștia pe tot ecranul, deci se stinge aici. */
const CURAT = 'vec3 curat(vec3 c){ uvec3 e = floatBitsToUint(c) & uvec3(0x7f800000u); return e.r == 0x7f800000u || e.g == 0x7f800000u || e.b == 0x7f800000u ? vec3(0.) : clamp(c, 0., 24.); }';

/* Estompare pe o direcție. Două puncte vecine se citesc dintr-o singură atingere, între ele. */
function estompare(n) {
  const g = Array.from({ length: n }, (_, i) => Math.exp(-.5 * i * i / (n * n))), tot = g[0] + 2 * g.slice(1).reduce((a, b) => a + b, 0), luari = [];
  for (let i = 1; i < n; i += 2) { const a = g[i], b = g[i + 1] ?? 0; luari.push([(i * a + (i + 1) * b) / (a + b), (a + b) / tot]); }
  return new T.ShaderMaterial({ uniforms: { sursa: { value: null }, pas: { value: new T.Vector2() } }, vertexShader: VARF, depthTest: false, depthWrite: false,
    fragmentShader: `varying vec2 u; uniform sampler2D sursa; uniform vec2 pas; void main(){ vec3 c = texture2D(sursa, u).rgb * ${(g[0] / tot).toFixed(6)}; ${luari.map(([d, k]) => `c += (texture2D(sursa, u + pas * ${d.toFixed(5)}).rgb + texture2D(sursa, u - pas * ${d.toFixed(5)}).rgb) * ${k.toFixed(6)};`).join(' ')} gl_FragColor = vec4(c, 1.); }` });
}

export function imagine(r, A) {
  const tinta = (extra = {}) => new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, depthBuffer: false, ...extra }), scenaT = tinta({ depthBuffer: true, samples: A.probe }), clar = tinta(), a = [], b = []; for (let i = 0; i < TREPTE; i++) { a.push(tinta()); b.push(tinta()); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3)); geo.setAttribute('uv', new T.Float32BufferAttribute([0, 2, 0, 0, 2, 0], 2));
  const foaie = new T.Mesh(geo), ochi = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); foaie.frustumCulled = false;
  const prag = new T.ShaderMaterial({ uniforms: { sursa: { value: scenaT.texture } }, vertexShader: VARF, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 u; uniform sampler2D sursa; ${CURAT} void main(){ vec3 c = curat(texture2D(sursa, u).rgb); gl_FragColor = vec4(c * smoothstep(.92, .93, dot(c, vec3(.2126, .7152, .0722))), 1.); }` });
  const est = LATIMI.map(estompare);
  const aduna = new T.ShaderMaterial({ uniforms: Object.fromEntries(b.map((t, i) => ['s' + i, { value: t.texture }])), vertexShader: VARF, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 u; ${b.map((_, i) => `uniform sampler2D s${i};`).join(' ')} void main(){ gl_FragColor = vec4(${FORTE.map((f, i) => `${(f + (1.2 - f - f) * INTINDERE).toFixed(4)} * texture2D(s${i}, u).rgb`).join(' + ')}, 1.); }` });
  const U = { sursa: { value: scenaT.texture }, halou: { value: a[0].texture }, tarie: { value: .5 }, timp: { value: 0 }, fuga: { value: 0 }, franjuri: { value: .0012 }, fulger: { value: new T.Vector4(1, 1, 1, 0) }, nuanta: { value: new T.Vector3(1, 1, 1) }, cenusiu: { value: 0 } };
  const PASI = A.mic ? 5 : 12, citire = A.mic ? 'c += vezi(p);' : 'c += vec3(vezi(p + f).r, vezi(p).g, vezi(p - f).b);';
  const final = new T.ShaderMaterial({ uniforms: U, vertexShader: VARF, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 u; uniform sampler2D sursa, halou; uniform float tarie, timp, fuga, franjuri, cenusiu; uniform vec4 fulger; uniform vec3 nuanta; ${CURAT}
    vec3 vezi(vec2 p){ return curat(texture2D(sursa, p).rgb) + texture2D(halou, p).rgb * tarie; }
    void main(){
      vec2 d = u - vec2(.5, .56), f; float r = length(d), bob = fract(sin(dot(gl_FragCoord.xy + fract(timp) * 61., vec2(12.9898, 78.233))) * 43758.5453); f = d * r * franjuri * 8.; vec3 c = vec3(0.);
      if (fuga > .002) { float m = smoothstep(.12, .75, r) * fuga; for (int i = 0; i < ${PASI}; i++) { vec2 p = u - d * m * (float(i) + bob) / ${PASI}.; ${citire} } c /= ${PASI}.; }
      else c = vec3(vezi(u + f).r, vezi(u).g, vezi(u - f).b);
      c *= 1.05 * .92 * nuanta; c = clamp(c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14), 0., 1.);
      c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.12 - cenusiu); c = mix(c, c * c * (3. - 2. * c), .22); c *= 1. - .42 * pow(r * 1.25, 2.6);
      c = mix(c, fulger.rgb, fulger.a); gl_FragColor = vec4(pow(max(c, 0.), vec3(1. / 2.2)) + (bob - .5) * .028, 1.); }` });
  const trece = (mat, unde) => { foaie.material = mat; r.setRenderTarget(unde); r.render(foaie, ochi); };
  return {
    U,
    masoara(l, h) { l = Math.max(8, Math.floor(l)); h = Math.max(8, Math.floor(h)); scenaT.setSize(l, h); l = Math.round(l / 4); h = Math.round(h / 4); clar.setSize(l, h); for (let i = 0; i < TREPTE; i++) { const x = Math.max(1, l), y = Math.max(1, h); a[i].setSize(x, y); b[i].setSize(x, y); a[i].userData = [1 / x, 1 / y]; l = Math.round(l / 2); h = Math.round(h / 2); } },
    deseneaza(scena, cam) {
      r.setRenderTarget(scenaT); r.render(scena, cam); trece(prag, clar); let sursa = clar;
      for (let i = 0; i < TREPTE; i++) { const u = est[i].uniforms, [x, y] = a[i].userData; u.sursa.value = sursa.texture; u.pas.value.set(x, 0); trece(est[i], a[i]); u.sursa.value = a[i].texture; u.pas.value.set(0, y); trece(est[i], b[i]); sursa = b[i]; }
      trece(aduna, a[0]); trece(final, null);
    },
    opreste() { for (const t of [scenaT, clar, ...a, ...b]) t.dispose(); for (const m of [prag, ...est, aduna, final]) m.dispose(); geo.dispose(); },
  };
}
