/* Materialele făcute din cod: cerul, marea, fasciculele de lumină, bălțile, portalurile și scânteile. Toate citesc același ceas și aceeași bătaie a muzicii. */
import { LUMINA, AER_DUBLU, AER, peObiect, zar, varf } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
export const CEAS = { value: 0 }, BATAIE = { value: 0 };
const cul = c => ({ value: new T.Color(c) });
const LOC = peObiect('loc');

/* O culoare mai tare decât albul: de aici vine strălucirea din jurul luminilor. */
export const aprins = (culoare, putere = 2, set = {}) => new T.MeshBasicMaterial({ color: new T.Color(culoare).multiplyScalar(putere), ...set });

/* Fotografia norilor se colorează după ora nivelului (închis → mijloc → fierbinte), iar sus sclipesc stele. */
export const cerul = (poza, ton) => new T.ShaderMaterial({
  depthWrite: false, fog: false, uniforms: { nori: { value: poza }, inchis: cul(ton.inchis), mijloc: cul(ton.mijloc), fierbinte: cul(ton.fierbinte), ceas: CEAS }, vertexShader: LOC,
  fragmentShader: `uniform sampler2D nori; uniform vec3 inchis, mijloc, fierbinte; uniform float ceas; varying vec2 loc;
    ${zar('sorti', 12.98, 78.23, 43758.5)}
    void main(){
      float nor = dot(texture2D(nori, vec2(loc.x, clamp(loc.y, .01, .99))).rgb, vec3(.35, .5, .15)), zare = pow(clamp(1. - loc.y, 0., 1.), 2.6);
      float cald = clamp(nor * .95 + zare * .35 - .16, 0., 1.);
      vec3 cer = mix(mix(inchis, mijloc, smoothstep(.05, .62, cald)), fierbinte, smoothstep(.55, 1.05, cald));
      vec2 patrat = floor(loc * vec2(620., 170.));
      float stea = step(.9965, sorti(patrat)) * smoothstep(.35, .8, loc.y) * (.5 + .5 * sin(ceas * 2. + sorti(patrat + 3.) * 40.));
      gl_FragColor = vec4(cer + stea * .9, 1.);
    }`,
});

/* Marea: valuri mici care prind lumina, mai ales pe dâra de sub planetă. */
export const marea = (ton, mijloc) => new T.ShaderMaterial({
  fog: false, uniforms: { ceas: CEAS, adanc: cul(ton.inchis), clar: cul(ton.mijloc), sclipire: cul(0xffa8d8), centru: { value: mijloc } },
  vertexShader: varf({ duce: { 'float departe': 'uv.y', 'vec2 apa': 'lume.xz' } }),
  fragmentShader: `uniform float ceas, centru; uniform vec3 adanc, clar, sclipire; varying float departe; varying vec2 apa;
    void main(){
      float val = sin(apa.x * .5 + ceas * .8) * sin(apa.y * 1.1 - ceas * 1.2) + sin(apa.x * 1.3 - ceas) * sin(apa.y * 2.1 + ceas * .7);
      float dist = (apa.x - centru) / 24., dara = exp(-dist * dist);
      gl_FragColor = vec4(mix(adanc * .7, clar * .8, departe * .8) + sclipire * smoothstep(1., 1.7, val + dara * .5) * (.18 + dara * .55), 1.);
    }`,
});

/* Con de lumină, desenat de multe ori dintr-o singură comandă: culoarea (cu puterea inclusă) vine de la fiecare copie. */
export const fasciculul = () => new T.ShaderMaterial({
  ...LUMINA, side: AER_DUBLU.side, fog: false, uniforms: { bataie: BATAIE },
  vertexShader: `varying vec3 culoare; varying float sus, fata;
    void main(){
      mat3 m = mat3(instanceMatrix); vec3 n = m * (normal / vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2])));
      vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.); fata = abs(dot(normalize(normalMatrix * n), normalize(-p.xyz))); sus = uv.y; culoare = instanceColor; gl_Position = projectionMatrix * p;
    }`,
  fragmentShader: 'uniform float bataie; varying vec3 culoare; varying float sus, fata; void main(){ gl_FragColor = vec4(culoare, pow(clamp(sus, 0., 1.), 1.8) * pow(clamp(fata, 0., 1.), 1.6) * (.55 + .6 * bataie)); }',
});

const BALTI = { roz: [0xff1f86, 0xff9ad0], turcoaz: [0x06c9c9, 0xa6fff4], noroi: [0x3f7a12, 0xb6f04a] };
/* Bălțile: suprafața face valuri, iar pe fața dinspre noi urcă bule. */
export const balta = fel => new T.ShaderMaterial({
  uniforms: { ceas: CEAS, bataie: BATAIE, baza: cul(BALTI[fel][0]), spuma: cul(BALTI[fel][1]), putere: { value: fel === 'noroi' ? .75 : 1.2 } },
  vertexShader: `uniform float ceas; varying vec3 lume, fata;
    void main(){
      lume = (modelMatrix * vec4(position, 1.)).xyz; fata = normal; vec3 p = position;
      p.y += step(.2, p.y) * (sin(lume.x * 3. + ceas * 2.6) * .05 + sin(lume.x * 5. - ceas * 2. + lume.z * 2.) * .03);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
    }`,
  fragmentShader: `uniform float ceas, bataie, putere; uniform vec3 baza, spuma; varying vec3 lume, fata;
    void main(){
      vec3 c;
      if (fata.y < .5) {
        float sus = fract(lume.y), rand = floor(lume.x * 2.3); vec2 bula = vec2(fract(lume.x * 2.3 + sin(rand) * 9.) - .5, (fract(sus * 1.4 - ceas * .35 + rand * .37) - .5) * 1.6);
        c = mix(baza * .8, spuma, smoothstep(.48, .64, sus) * .9) + spuma * smoothstep(.16, 0., length(bula)) * .6;
      } else {
        float val = smoothstep(.1, 1., sin(lume.x * 4. + ceas * 2. + sin(lume.z * 3. + ceas)) * sin(lume.z * 5. - ceas * 1.4 + lume.x));
        c = mix(baza, spuma, val * .75 + .18);
      }
      gl_FragColor = vec4(c * putere * (.9 + .2 * bataie), 1.);
    }`,
});

/* Portalul de la capăt: un vârtej care se aprinde când eroul lui stă în fața ușii. */
export const portalul = culoare => new T.ShaderMaterial({
  ...AER, uniforms: { ceas: CEAS, aprins: { value: 0 }, culoare: cul(culoare) },
  vertexShader: varf({ duce: { 'vec2 loc': 'position.xy - vec2(0., 1.3)' } }),
  fragmentShader: `uniform float ceas, aprins; uniform vec3 culoare; varying vec2 loc;
    void main(){ float inel = .5 + .5 * sin(length(loc) * 9. - ceas * 4. + atan(loc.y, loc.x) * 2.); gl_FragColor = vec4(mix(culoare * .3, culoare * 1.1 + .1, inel * (.4 + aprins * .6)), .72 + .25 * aprins); }`,
});

export const scantei = () => new T.ShaderMaterial({
  ...LUMINA,
  vertexShader: varf({ primeste: ['float marime', 'vec3 culoare'], duce: { 'vec3 c': 'culoare' }, marime: 'marime * 620. / -ochi.z' }),
  fragmentShader: 'varying vec3 c; void main(){ gl_FragColor = vec4(c * 1.4, smoothstep(.5, .1, length(gl_PointCoord - .5))); }',
});
