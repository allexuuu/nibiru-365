/* Imaginea finală pe calculator: strălucire în jurul luminilor, mișcare încețoșată pe înălțime, margini colorate, culori neutre și fulgerul de pe ecran.
   Telefoanele desenează direct pe ecran, fără pasul ăsta. */
import { pePanza, zar } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';

const VARF = pePanza('v');
const TREPTE = 5, RAZA = .55;

/* Păstrează doar ce e mai luminos decât albul și taie vârfurile, ca un punct foarte tare să nu umple ecranul. */
const ALEGE = `varying vec2 v; uniform sampler2D poza;
void main(){ vec4 c = min(texture2D(poza, v), vec4(2.6)); float l = dot(c.rgb, vec3(.2126729, .7151522, .0721750)); gl_FragColor = vec4(c.rgb * smoothstep(1., 1.01, l), 1.); }`;

const INTINDE = raza => `varying vec2 v; uniform sampler2D poza; uniform vec2 pas;
void main(){ vec3 s = texture2D(poza, v).rgb; float g = 1.;
  for (int i = 1; i < ${raza}; i++) { float x = float(i), k = exp(-.5 * x * x / ${(raza * raza).toFixed(1)}); s += (texture2D(poza, v + pas * x).rgb + texture2D(poza, v - pas * x).rgb) * k; g += 2. * k; }
  gl_FragColor = vec4(s / g, 1.); }`;

/* Fiecare treaptă cântărește altfel: cele mici dau miezul, cele mari aura. */
const pondere = i => { const f = 1 - i * .2; return (f + (1.2 - 2 * f) * RAZA).toFixed(3); };

const ADUNA = `varying vec2 v; uniform sampler2D poza, ${Array.from({ length: TREPTE }, (_, i) => 'l' + i).join(', ')}; uniform float putere;
void main(){ gl_FragColor = vec4(texture2D(poza, v).rgb + putere * (${Array.from({ length: TREPTE }, (_, i) => `${pondere(i)} * texture2D(l${i}, v).rgb`).join(' + ')}), 1.); }`;

const FINAL = `varying vec2 v; uniform sampler2D poza; uniform float ceas, intins, margini; uniform vec4 fulger;
${zar('zar', 12.9898, 78.233)}
vec3 ia(vec2 p){ return texture2D(poza, p).rgb; }
/* Ton neutru: culorile rămân cum sunt, doar ce depășește albul se strânge blând. */
vec3 neutru(vec3 c){
  float jos = min(c.r, min(c.g, c.b)); c -= jos < .08 ? jos - 6.25 * jos * jos : .04;
  float sus = max(c.r, max(c.g, c.b)); if (sus < .76) return c;
  float strans = 1. - .0576 / (sus - .52); c *= strans / sus;
  return mix(c, vec3(strans), 1. - 1. / (.15 * (sus - strans) + 1.));
}
void main(){
  vec2 d = v - .5; float r = length(d), z = zar(gl_FragCoord.xy + fract(ceas) * 61.); vec2 m = d * r * margini; vec3 c = vec3(0.);
  if (intins > .002) {
    float t = smoothstep(.1, .7, abs(d.x) * 1.2 + abs(d.y) * .5) * intins;
    for (int i = 0; i < 10; i++) { vec2 q = v - vec2(d.x * .25, 1.) * t * ((float(i) + z) / 10. - .5); c += vec3(ia(q + m).r, ia(q).g, ia(q - m).b); }
    c /= 10.;
  } else c = vec3(ia(v + m).r, ia(v).g, ia(v - m).b);
  c = neutru(max(c, 0.)); c = max(vec3(0.), mix(vec3(dot(c, vec3(.3, .59, .11))), c, 1.06));
  c *= 1. - .34 * pow(r * 1.22, 2.4);
  c = mix(c, fulger.rgb, fulger.a * .85 * mix(smoothstep(.12, .72, r), 1., pow(fulger.a, 4.)));
  gl_FragColor = vec4(pow(c, vec3(1. / 2.2)) + (z - .5) * .022, 1.);
}`;

export function lucire(r) {
  const tinta = { type: T.HalfFloatType, depthBuffer: false }, scena = new T.WebGLRenderTarget(8, 8, { type: T.HalfFloatType, samples: 4 }), luminos = new T.WebGLRenderTarget(8, 8, tinta), intreg = new T.WebGLRenderTarget(8, 8, tinta);
  const trepte = Array.from({ length: TREPTE }, () => [new T.WebGLRenderTarget(8, 8, tinta), new T.WebGLRenderTarget(8, 8, tinta)]);
  const material = (cod, uniforms) => new T.ShaderMaterial({ vertexShader: VARF, fragmentShader: cod, uniforms, depthTest: false, depthWrite: false });
  const alege = material(ALEGE, { poza: { value: scena.texture } }), intinde = trepte.map((_, i) => material(INTINDE(3 + i * 2), { poza: { value: null }, pas: { value: new T.Vector2() } }));
  const aduna = material(ADUNA, { poza: { value: scena.texture }, putere: { value: .3 }, ...Object.fromEntries(trepte.map((t, i) => ['l' + i, { value: t[1].texture }])) });
  const final = material(FINAL, { poza: { value: intreg.texture }, ceas: { value: 0 }, intins: { value: 0 }, margini: { value: 0 }, fulger: { value: new T.Vector4(1, 1, 1, 0) } });
  const foaie = new T.Mesh(new T.PlaneGeometry(2, 2), final), cutie = new T.Scene(), ochi = new T.Camera(); foaie.frustumCulled = false; cutie.add(foaie);
  const trece = (mat, unde) => { foaie.material = mat; r.setRenderTarget(unde); r.render(cutie, ochi); };
  return {
    u: final.uniforms, putere: aduna.uniforms.putere,
    marime(l, i) { scena.setSize(l, i); intreg.setSize(l, i); l = Math.round(l / 4); i = Math.round(i / 4); luminos.setSize(l, i); for (const t of trepte) { t[0].setSize(l, i); t[1].setSize(l, i); l = Math.max(1, Math.round(l / 2)); i = Math.max(1, Math.round(i / 2)); } },
    deseneaza(lume, cam) {
      r.setRenderTarget(scena); r.render(lume, cam); trece(alege, luminos); let din = luminos;
      trepte.forEach(([a, b], i) => { const m = intinde[i].uniforms; m.poza.value = din.texture; m.pas.value.set(1 / a.width, 0); trece(intinde[i], a); m.poza.value = a.texture; m.pas.value.set(0, 1 / a.height); trece(intinde[i], b); din = b; });
      trece(aduna, intreg); trece(final, null);
    },
    arunca() { for (const x of [scena, luminos, intreg, ...trepte.flat(), alege, ...intinde, aduna, final, foaie.geometry]) x.dispose(); },
  };
}
