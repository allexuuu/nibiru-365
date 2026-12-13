/* De la scenă la ecran: scena cu lumini mai tari decât albul, umbra din colțuri (doar pe calculator), strălucirea, culorile de film, apoi claritatea și viteza. */
import { TRIUNGHI } from '../../nucleu/gl.js';
import { T } from '../../nucleu/lume3d.js';
const SUS = 'varying vec2 u; void main(){ u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', TREPTE = 5;
const trecere = (uniforms, fragmentShader, defines = {}) => new T.ShaderMaterial({ uniforms, vertexShader: SUS, fragmentShader: 'varying vec2 u; ' + fragmentShader, defines, depthTest: false, depthWrite: false, toneMapped: false });
/* pixelii stricați (infinit sau „nu e număr”) s-ar împrăștia prin strălucire pe tot ecranul */
const BUN = 'vec3 bun(vec3 c){ uvec3 b = floatBitsToUint(c) & 0x7f800000u; return any(equal(b, uvec3(0x7f800000u))) ? vec3(0.) : clamp(c, 0., 60.); }';

export function imagine(r, A) {
  const zgarcit = A.mic, tinta = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, ...o }), px = { value: new T.Vector2(1, 1) };
  const scenaT = tinta({ depthBuffer: true, samples: A.probe }); if (!zgarcit) scenaT.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType); const color = new T.WebGLRenderTarget(4, 4, { depthBuffer: false }), lum = Array.from({ length: TREPTE }, () => [tinta(), tinta()]), umbraT = zgarcit ? null : [0, 1].map(() => new T.WebGLRenderTarget(4, 4, { depthBuffer: false, format: T.RedFormat })), razeT = zgarcit ? null : tinta();
  const foaie = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(TRIUNGHI, 3))), ochi = new T.Camera(); foaie.frustumCulled = false;
  const scena = { value: scenaT.texture }, adanc = { value: scenaT.depthTexture }, trage = (mat, unde) => { foaie.material = mat; r.setRenderTarget(unde); r.render(foaie, ochi); };

  /* strălucirea: ce trece de prag se estompează pe cinci mărimi, din ce în ce mai larg */
  const prag = trecere({ scena, limita: { value: .9 } }, `uniform sampler2D scena; uniform float limita; ${BUN} void main(){ vec3 c = bun(texture2D(scena, u).rgb); gl_FragColor = vec4(c * smoothstep(limita, limita + .01, dot(c, vec3(.2126, .7152, .0722))), 1.); }`);
  /* clopotul e tăiat la o abatere, deci fiecare mărime păstrează cam jumătate din lumina celei dinainte */
  const raze = zgarcit ? [6, 8, 11, 14, 17] : [6, 10, 14, 18, 22], est = raze.map(n => { const g = [], linii = []; for (let i = 1 - n; i < n; i++) g.push(Math.exp(-.5 * (i / n) ** 2) / (n * 2.50663)); for (let i = 0; i < g.length; i += 2) { const a = g[i], b = g[i + 1] ?? 0, loc = i + 1 - n + b / (a + b); linii.push(`c += ${(a + b).toFixed(6)} * texture2D(poza, u + pas * ${loc.toFixed(4)}).rgb;`); } return trecere({ poza: { value: null }, pas: { value: new T.Vector2() } }, `uniform sampler2D poza; uniform vec2 pas; void main(){ vec3 c = vec3(0.); ${linii.join(' ')} gl_FragColor = vec4(c, 1.); }`); });

  /* umbra din colțuri: din adâncime se află cât din jurul fiecărui punct e astupat */
  const colturi = zgarcit ? null : trecere({ adanc, px, p: { value: new T.Vector4() }, ad: { value: new T.Vector2() } }, `uniform sampler2D adanc; uniform vec2 px, ad; uniform vec4 p; float departe(vec2 q){ return ad.x * ad.y / (ad.y - textureLod(adanc, q, 0.).r * (ad.y - ad.x)); } vec3 loc(vec2 q){ float z = departe(q); return vec3((q * 2. - 1.) * p.xy * z, -z); }
    void main(){ vec3 a = loc(u); if (-a.z > 90.) { gl_FragColor = vec4(1.); return; } vec2 q = px * 2.; vec3 dx = loc(u + vec2(q.x, 0.)) - a, sx = a - loc(u - vec2(q.x, 0.)), dy = loc(u + vec2(0., q.y)) - a, sy = a - loc(u - vec2(0., q.y)); vec3 n = normalize(cross(abs(dx.z) < abs(sx.z) ? dx : sx, abs(dy.z) < abs(sy.z) ? dy : sy));
      float unghi = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), acoperit = 0., raza = .9 / -a.z; for (int i = 0; i < 12; i++) { float k = (float(i) + .5) / 12., t = unghi + float(i) * 2.39996; vec3 d = loc(u + vec2(cos(t), sin(t)) * k * raza / p.xy * .5) - a; float l = length(d); acoperit += max(0., dot(n, d / max(l, 1e-4)) - .08) * (1. - smoothstep(.45, 1.1, l)); }
      gl_FragColor = vec4(mix(1., pow(clamp(1. - acoperit / 12. * 3.2, 0., 1.), 1.15), .9 * (1. - smoothstep(60., 90., -a.z)))); }`);
  const neteda = zgarcit ? null : trecere({ poza: { value: null }, adanc, px, ad: colturi.uniforms.ad, pas: { value: 1 } }, 'uniform sampler2D poza, adanc; uniform vec2 px, ad; uniform float pas; float z(vec2 q){ return ad.x * ad.y / (ad.y - textureLod(adanc, q, 0.).r * (ad.y - ad.x)); } void main(){ float a = z(u), s = 0., k = 0.; for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) { vec2 q = u + (vec2(x, y) + .5) * px * 2.; float g = exp(-abs(z(q) - a) / (.02 * a + .05)); s += g * texture2D(poza, q).r; k += g; } gl_FragColor = vec4(s / max(k, 1e-4)); }');
  /* razele de soare din cartier: lumina prea tare de pe cer se trage spre fiecare punct */
  const soare = zgarcit ? null : trecere({ scena, spre: { value: new T.Vector2() }, raport: { value: 1 } }, `uniform sampler2D scena; uniform vec2 spre; uniform float raport; ${BUN} void main(){ vec2 pas = (spre - u) / 28., q = u + pas * fract(sin(dot(u, vec2(12.9898, 78.233))) * 43758.5); vec3 s = vec3(0.); float k = 1.; for (int i = 0; i < 28; i++) { q += pas; vec3 c = bun(texture2D(scena, clamp(q, 0., 1.)).rgb); float l = dot(c, vec3(.3, .55, .15)); s += k * clamp(l - 1.15, 0., 1.2) * min(c / max(l, .001), vec3(1.6)); k *= .936; } s *= vec3(1., .82, .6) * 1.6 / 28. * (1. - smoothstep(.2, 1.6, length((u - spre) * vec2(raport, 1.)))); gl_FragColor = vec4(s / (1. + s), 1.); }`);

  /* culorile de film: AgX cald în cartier, ACES la festival, apoi contrast, saturație și margini întunecate */
  const K = { scena, halou: { value: lum[0][1].texture }, tarie: { value: .14 }, zi: { value: 1 }, expunere: { value: 1 }, satura: { value: 1.06 }, contrast: { value: 1 }, curba: { value: .46 }, umbra: { value: umbraT?.[1].texture ?? null }, raze: { value: razeT?.texture ?? null }, cuRaze: { value: 0 } };
  const filmul = trecere(K, `uniform sampler2D scena, halou, umbra, raze; uniform float tarie, zi, expunere, satura, contrast, curba, cuRaze; const vec3 OCHI = vec3(.2126, .7152, .0722); ${BUN}
    const mat3 SPRE_2020 = mat3(.6274, .0691, .0164, .3293, .9195, .0880, .0433, .0113, .8956), DIN_2020 = mat3(1.6605, -.1246, -.0182, -.5876, 1.1329, -.1006, -.0728, -.0083, 1.1187);
    const mat3 AGX_INTRARE = mat3(.856627153, .137318973, .111898212, .095121241, .761241991, .076799419, .048251606, .101439036, .811302368), AGX_IESIRE = mat3(1.127100582, -.141329763, -.141329763, -.110606643, 1.157823702, -.110606643, -.016493939, -.016493939, 1.251936407);
    vec3 cald(vec3 c){ c = clamp((log2(max(AGX_INTRARE * (SPRE_2020 * c), 1e-10)) + 12.47393) / 16.5, 0., 1.); vec3 p = c * c, q = p * p; c = -.00232 + .1191 * c + .4298 * p - 6.868 * p * c + 31.96 * q - 40.14 * q * c + 15.5 * q * p; c = pow(max(c, 0.), vec3(1.38)); c = mix(vec3(dot(c, OCHI)), c, 1.26); return clamp(DIN_2020 * pow(max(AGX_IESIRE * c, 0.), vec3(2.2)), 0., 1.); }
    vec3 aces(vec3 c){ c = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777) * (c * expunere / .6); c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .432951) + .238081); return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.); }
    void main(){ vec3 c = bun(texture2D(scena, u).rgb);
      #ifdef BOGAT
      c *= texture2D(umbra, u).r; c += cuRaze * texture2D(raze, u).rgb;
      #endif
      c += tarie * texture2D(halou, u).rgb; c = zi > .5 ? cald(c * vec3(1.683, 1.65, 1.6005)) : aces(c); c = mix(12.92 * c, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
      c = mix(vec3(dot(c, OCHI)), c, satura); c = clamp((c - .46) * contrast + .46, 0., 1.); c = mix(c, c * c * (3. - 2. * c), curba); c += mix(vec3(-.008, -.002, .016), vec3(.014, .005, -.012), smoothstep(.15, .75, dot(c, OCHI))); vec2 q = u - .5; gl_FragColor = vec4(clamp(c * (1. - .34 * dot(q, q)), 0., 1.), 1.); }`, zgarcit ? {} : { BOGAT: 1 });
  const ultima = trecere({ poza: { value: color.texture }, px, iute: { value: 0 } }, 'uniform sampler2D poza; uniform vec2 px; uniform float iute; void main(){ vec3 c = texture2D(poza, u).rgb, l = .25 * (texture2D(poza, u + vec2(px.x, 0.)).rgb + texture2D(poza, u - vec2(px.x, 0.)).rgb + texture2D(poza, u + vec2(0., px.y)).rgb + texture2D(poza, u - vec2(0., px.y)).rgb); c += .55 * (1. + c) * clamp(c - l, -.08, .08); vec2 d = u - vec2(.5, .47); float k = iute * smoothstep(.16, .78, length(d)); if (k > .01) { for (int i = 1; i < 9; i++) c += texture2D(poza, u - d * (float(i) * .009375 * k)).rgb; c /= 9.; } gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }');

  return {
    K, iute: ultima.uniforms.iute, limita: prag.uniforms.limita, soare: soare?.uniforms,
    masoara(w, h) { w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h)); px.value.set(1 / w, 1 / h); scenaT.setSize(w, h); color.setSize(w, h); for (const t of [...umbraT ?? [], razeT]) t?.setSize(w >> 1, h >> 1); lum.forEach((l, i) => { const k = 2 ** (i + 1); for (const t of l) t.setSize(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k))); }); if (soare) soare.uniforms.raport.value = w / h; },
    deseneaza(lume, cam) {
      r.setRenderTarget(scenaT); r.clear(); r.render(lume, cam); const auto = r.autoClear; r.autoClear = false;
      if (colturi) { const e = cam.projectionMatrix.elements; colturi.uniforms.p.value.set(1 / e[0], 1 / e[5], 0, 0); colturi.uniforms.ad.value.set(cam.near, cam.far); trage(colturi, umbraT[0]); neteda.uniforms.poza.value = umbraT[0].texture; trage(neteda, umbraT[1]); if (K.cuRaze.value > 0) trage(soare, razeT); }
      trage(prag, lum[0][0]); let din = lum[0][0]; lum.forEach(([a, b], i) => { const m = est[i], { poza, pas } = m.uniforms; poza.value = din.texture; pas.value.set(1 / b.width, 0); trage(m, b); poza.value = b.texture; pas.value.set(0, 1 / a.height); trage(m, a); din = a; });
      /* mărimile se adună de la cea mai mare spre cea mai mică, fiecare cu aceeași parte */
      for (let i = TREPTE - 1; i >= 0; i--) { aduna.uniforms.a.value = lum[i][0].texture; aduna.uniforms.b.value = i === TREPTE - 1 ? lum[i][0].texture : lum[i + 1][1].texture; aduna.uniforms.k.value = i === TREPTE - 1 ? 0 : 1; trage(aduna, lum[i][1]); }
      trage(filmul, color); trage(ultima, null); r.autoClear = auto;
    },
    opreste() { for (const t of [scenaT, color, ...lum.flat(), ...umbraT ?? [], razeT]) t?.dispose(); scenaT.depthTexture?.dispose(); for (const m of [prag, ...est, colturi, neteda, soare, filmul, ultima, aduna]) m?.dispose(); foaie.geometry.dispose(); },
  };
}
const aduna = trecere({ a: { value: null }, b: { value: null }, k: { value: 1 } }, 'uniform sampler2D a, b; uniform float k; void main(){ gl_FragColor = vec4(.6 * texture2D(a, u).rgb + k * texture2D(b, u).rgb, 1.); }');
