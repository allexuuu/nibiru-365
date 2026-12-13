/* Cerul de zi din cartier și cel de seară de la festival, plus lumina pe care o dau asupra lucrurilor. */
import { peCer } from '../../nucleu/gl.js';
import { T } from '../../nucleu/lume3d.js';
import { HDRLoader } from '/nibiru/arcade/biblioteci/three/extra/HDRLoader.js';
import { LUMINI } from './date.js';
const CUPOLA = 'varying vec3 spreCer; void main(){ spreCer = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position * 10., 1.); gl_Position = vec4(p.xy, p.w * .99999, p.w); }';
/* Cerul de seară e strâns într-o poză obișnuită: c / (1 + c). Aici se desface la loc. */
const SEARA = `uniform sampler2D poza; uniform float rotit; vec3 seara(vec3 d){ float lung = (atan(d.z, d.x) + rotit) / 6.2831853 + .5, sus = asin(clamp(d.y, -1., 1.)) / 3.14159265 + .5; vec3 c = min(texture2D(poza, vec2(fract(lung), sus)).rgb, vec3(.985)); return c / (1. - c); }`;
const cupola = (uniforms, fragmentShader) => { const m = new T.Mesh(new T.SphereGeometry(1, 48, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms, vertexShader: CUPOLA, fragmentShader })); m.frustumCulled = false; m.renderOrder = -10; m.visible = false; return m; };

export function ceruri(r, R) {
  for (const n of ['cer_zi', 'cer_seara']) { const t = R.poza[n]; t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.anisotropy = 1; t.wrapS = T.RepeatWrapping; } const C = LUMINI.cartier, N = LUMINI.nibiru;
  const zi = cupola({ poza: { value: R.poza.cer_zi }, ceata: { value: new T.Color(C.ceata) }, soare: { value: new T.Vector3(...C.dir).normalize() }, aur: { value: new T.Color('#c9b38a').multiplyScalar(.55) } }, `varying vec3 spreCer; uniform sampler2D poza; uniform vec3 ceata, soare, aur;
    void main(){ vec3 d = normalize(spreCer); float jos = acos(clamp(d.y, -1., 1.)) / 1.75929; vec3 c = texture2D(poza, vec2(atan(d.z, d.x) / 6.2831853 + .5, 1. - min(jos, 1.))).rgb; c = 1.5 * mix(vec3(dot(c, vec3(.3, .55, .15))), c, .74);
    float s = max(0., dot(d, soare)); gl_FragColor = vec4(mix(c, ceata + aur * (.35 * s * s * s + .65 * pow(s, 16.)), .85 * smoothstep(.16, -.02, d.y)), 1.); }`);
  const seara = cupola({ poza: { value: R.poza.cer_seara }, rotit: { value: N.rotit }, tarie: { value: N.fundal } }, `varying vec3 spreCer; ${SEARA} uniform float tarie; void main(){ gl_FragColor = vec4(seara(normalize(spreCer)) * tarie, 1.); }`);
  /* lumina: cerul văzut dintr-o sferă se întoarce în hărți de reflexii */
  const f = new T.PMREMGenerator(r), hdr = new HDRLoader().parse(R.luminaZi), t = new T.DataTexture(hdr.data, hdr.width, hdr.height, T.RGBAFormat, hdr.type); Object.assign(t, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, flipY: true, needsUpdate: true });
  const lumineaza = (uniforms, corp) => { const s = new T.Scene(), m = new T.Mesh(new T.SphereGeometry(5, 48, 32), new T.ShaderMaterial({ side: T.BackSide, uniforms, vertexShader: peCer('spreCer'), fragmentShader: `varying vec3 spreCer; ${corp}` })); s.add(m); const x = f.fromScene(s, 0, .1, 20); m.geometry.dispose(); m.material.dispose(); return x; };
  const tinte = [lumineaza({ poza: { value: t } }, 'uniform sampler2D poza; void main(){ vec3 d = normalize(spreCer); vec3 c = min(texture2D(poza, vec2(atan(d.z, d.x) / 6.2831853 + .5, max(.505, asin(clamp(d.y, -1., 1.)) / 3.14159265 + .5))).rgb, vec3(5.)); c = mix(vec3(dot(c, vec3(.3, .58, .12))), c, .4); gl_FragColor = vec4(mix(vec3(.36, .335, .3), c, smoothstep(-.06, .05, d.y)), 1.); }'),
    lumineaza({ poza: { value: R.poza.cer_seara }, rotit: { value: 0 } }, `${SEARA} void main(){ gl_FragColor = vec4(seara(normalize(spreCer)), 1.); }`)];
  t.dispose(); f.dispose(); return { zi, seara, lumina: { cartier: tinte[0].texture, nibiru: tinte[1].texture }, opreste() { for (const x of tinte) x.dispose(); } };
}
