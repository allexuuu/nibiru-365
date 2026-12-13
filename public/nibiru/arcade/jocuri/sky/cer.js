/* Cerul și planetele. Cerul e o foaie pe tot ecranul care trece de la ziua de la festival la aerul subțire, apoi la spațiu; planetele stau pe o sferă în jurul camerei. */
import { LUMINA, peCer as bolta } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { lerp } from '../../nucleu/dom.js';

const { smoothstep, degToRad } = T.MathUtils, SFARSIT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
/* Citește o valoare dintr-un drum de puncte [[înălțime, valoare], …]. */
const peDrum = (x, puncte) => { if (x <= puncte[0][0]) return puncte[0][1]; for (let i = 1; i < puncte.length; i++) if (x < puncte[i][0]) return lerp(puncte[i - 1][1], puncte[i][1], (x - puncte[i - 1][0]) / (puncte[i][0] - puncte[i - 1][0])); return puncte.at(-1)[1]; };
/* După planeta NIBIRU drumul se repetă la nesfârșit. */
export const peCer = y => y < 2640 ? y : 1440 + (y - 2640) % 1200;

/* ---------- fundalul ---------- */
const fundal = straturi => `varying vec2 p; uniform sampler2D zi, spatiu, roz; uniform mat3 rotire; uniform vec2 camp; uniform vec4 parti; uniform float ridicat, orizont, invarte, ceata, fulger, umbra;
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
float zar(vec2 p, vec2 k){ return fract(sin(dot(p, k)) * 43758.5453); }
void main(){
  vec3 d = normalize(rotire * vec3(p * camp, -1.)); float sus = degrees(asin(clamp(d.y, -1., 1.))), lat = degrees(atan(d.x, -d.z));
  /* senin, din patru culori pe înălțime */
  vec3 c = mix(lin(vec3(.60, .71, .79)), lin(vec3(.46, .67, .82)), smoothstep(-16., -6., sus));
  c = mix(c, lin(vec3(.335, .585, .79)), smoothstep(-8., 4., sus)); c = mix(c, lin(vec3(.20, .44, .72)), smoothstep(3., 26., sus));
  /* nori: fotografia de zi */
  if (parti.x > .001) {
    float e = sus + ridicat; vec3 n = texture2D(zi, vec2(clamp(.5 + lat / 132., 0., 1.), 1. - (64. - clamp(e, -3., 62.)) / 84.)).rgb;
    n = mix(n, lin(vec3(.80, .86, .93)), smoothstep(2., -6., e) * .85); c = mix(c, n * 1.3, parti.x);
  }
  /* stratosfera: albastru închis cu dunga luminoasă a atmosferei */
  if (parti.y > .001) {
    float t = max(0., sus - orizont); vec3 a = lin(vec3(.012, .03, .10)) + lin(vec3(.08, .24, .62)) * exp(-t / 13.) + lin(vec3(.62, .80, .98)) * exp(-t / 3.2);
    c = mix(c, mix(a, lin(vec3(.82, .88, .95)), smoothstep(1., -5., sus - orizont)), parti.y);
  }
  /* spațiul: Calea Lactee, ceața roz de lângă NIBIRU și stele desenate */
  if (parti.z > .001) {
    vec2 q = vec2(lat / 360. + invarte, .5 + sus / 180.); vec3 s = texture2D(spatiu, vec2(q.x, q.y * .9 + .05)).rgb; float l = dot(s, vec3(.33)); s = s * 1.5 + s * s * 2. + vec3(.006, .006, .014);
    float nor = 0.; if (ceata > .01) nor = smoothstep(.12, .62, dot(texture2D(roz, vec2(lat / 150. + invarte * 2., .5 + sus / 95.)).rgb, vec3(.2, .6, .2)));
    s += ceata * .36 * nor * (.35 + l * 6.) * mix(vec3(.55, .04, .30), vec3(.16, .08, .5), smoothstep(-20., 25., sus)); s *= 1. + ceata * .5;
    for (int i = 0; i < ${straturi}; i++) {
      float f = float(i), z = f * .55 + 1.; vec2 a = (q * vec2(360. * cos(radians(sus)), 180.) + f * 17.3) * (1.6 / z), celula = floor(a);
      vec2 r = vec2(zar(celula, vec2(127.1, 311.7)), zar(celula, vec2(269.5, 183.3)));
      float departe = length(fract(a) - .5 - (r - .5) * .8) / 1.6 * z, raza = .016 + .03 * pow(r.y, 8.);
      s += step(.45, fract(r.x * 91.7 + r.y * 37.)) * smoothstep(raza, 0., departe) * (.3 + 3.2 * pow(r.x, 5.)) * mix(vec3(1., .82, .66), vec3(.7, .84, 1.), r.y);
    }
    s += parti.w * vec3(.05, .16, .5) * exp(-max(0., sus - orizont) / 4.5); c = mix(c, s, parti.z);
  }
  c += fulger * vec3(.55, .6, .8); c *= 1. - umbra * pow(length(p) * .62, 2.4); gl_FragColor = vec4(c, 1.);${SFARSIT}`;

/* ---------- planetele ---------- */
const VARF = 'varying vec3 fata, raza; varying vec2 q; void main(){ q = uv; fata = normalize(mat3(modelMatrix) * normal); vec4 l = modelMatrix * vec4(position, 1.); raza = l.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * l; }';
const COAJA = `varying vec3 fata, raza; varying vec2 q; uniform sampler2D harta, harta2, nori; uniform vec3 soare, aer; uniform float putere, timp;
float acoperit(vec2 p){ return smoothstep(.12, .9, texture2D(nori, p).r); }
void main(){
  vec3 n = normalize(fata), ochi = normalize(-raza), c = texture2D(harta, q).rgb; float lumina = dot(n, soare), zi = smoothstep(-.12, .25, lumina) * (.25 + .75 * max(lumina, 0.)), luciu = 0.;
#ifdef PAMANT
  /* peste Europa se așază o hartă mai fină, ca să se vadă România; apoi marea lucioasă și norii cu umbra lor */
  vec2 e = vec2((q.x * 360. - 165.) / 90., (q.y * 180. - 105.) / 50.), b = smoothstep(0., .06, min(e, 1. - e));
  c = mix(c * vec3(.95, 1., 1.1), texture2D(harta2, e).rgb, b.x * b.y);
  luciu = pow(max(dot(reflect(-soare, n), ochi), 0.), 38.) * smoothstep(0., .06, c.b - c.r) * .9;
  float nor = acoperit(vec2(q.x + timp, q.y)), sub = acoperit(vec2(q.x + timp + .0016, q.y + .0012));
  c *= 1. - sub * .45 * (1. - nor); c = mix(c, vec3(.93, .95, .98), nor * .95); luciu *= 1. - nor;
#endif
#ifdef ACASA
  float f1 = texture2D(harta2, vec2(q.x + timp, q.y)).g, f2 = texture2D(harta2, vec2(q.x * 2. + .3, q.y * 1.6)).g;
  c *= mix(.42, 1.5, smoothstep(.12, .7, f1 * .65 + f2 * .35)); c = mix(c, vec3(1., .55, .8), smoothstep(.55, .85, f2) * .35);
#endif
  float margine = 1. - max(dot(n, ochi), 0.);
  gl_FragColor = vec4(c * zi * putere + luciu * vec3(1., .92, .8) + aer * (pow(margine, 3.2) * 1.5 + .10) * smoothstep(-.25, .4, lumina), 1.);${SFARSIT}`;
const AURA = 'varying vec3 fata, raza; uniform vec3 soare, aer; void main(){ float f = max(0., dot(normalize(fata), normalize(raza))); gl_FragColor = vec4(aer * pow(f * TARIE, 3.) * smoothstep(-.35, .5, dot(normalize(fata), soare)), 1.); }';

function planeta(harta, fin, { soare, putere, aer = [0, 0, 0], aura = 0, tarie = 4.2, fel, harta2, nori, inel }) {
  const u = { harta: { value: harta }, harta2: { value: harta2 ?? null }, nori: { value: nori ?? null }, soare: { value: soare }, aer: { value: new T.Vector3(...aer) }, putere: { value: putere }, timp: { value: 0 } };
  const o = new T.Group(), glob = new T.Mesh(new T.SphereGeometry(1, fin ? 96 : 64, fin ? 72 : 48), new T.ShaderMaterial({ uniforms: u, defines: fel ? { [fel]: 1 } : {}, vertexShader: VARF, fragmentShader: COAJA })); o.add(glob);
  if (aura) o.add(new T.Mesh(new T.SphereGeometry(aura, 96, 64), new T.ShaderMaterial({ uniforms: u, defines: { TARIE: tarie.toFixed(1) }, vertexShader: VARF, fragmentShader: AURA, side: T.BackSide, ...LUMINA })));
  if (inel) {
    const g = new T.RingGeometry(1.25, 2.3, 128, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) - 1.25) / 1.05, .5);
    const disc = new T.Mesh(g, new T.MeshBasicMaterial({ map: inel, side: T.DoubleSide, transparent: true, color: '#e8d8b8' })); disc.rotation.x = Math.PI / 2; o.add(disc);
  }
  return { o, glob, u };
}

/* Lumina și reflexiile de pe obiecte, pictate pe o sferă și transformate într-o hartă de mediu. */
const MEDIU = {
  zi: '{ float sus = smoothstep(0., .8, n.y), pamant = smoothstep(0., .25, -n.y), nori = sin(7. * n.x + 5. * n.z) * sin(4. * n.x + 9. * n.y); c = vec3(.75, .80, .86) + sus * vec3(-.59, -.46, -.14); c += (vec3(.34, .30, .30) - c) * pamant; c += 14. * vec3(1., .93, .8) * pata(n, vec3(.5, .6, .6), .965, .99) + .45 * smoothstep(.45, .6, nori) * smoothstep(.1, .3, n.y); }',
  spatiu: 'c = vec3(.012, .014, .03); c += pata(n, vec3(.6, .5, .62), .955, .985) * 13. * vec3(1., .97, .92); c += pata(n, vec3(-.9, .25, -.1), .55, 1.) * 2.6 * vec3(1., .14, .52); c += pata(n, vec3(.2, -1., .1), .35, 1.) * 1.5 * vec3(.16, .42, 1.); c += pata(n, vec3(0., .3, 1.), .6, 1.) * .5 * vec3(.5, .55, .7);',
};
function mediu(gen, cod) {
  const s = new T.Scene(), o = new T.Mesh(new T.SphereGeometry(10, 48, 32), new T.ShaderMaterial({ side: T.BackSide, vertexShader: bolta('d'),
    fragmentShader: `varying vec3 d; float pata(vec3 n, vec3 spre, float a, float b){ return smoothstep(a, b, dot(n, normalize(spre))); } void main(){ vec3 n = normalize(d), c; ${cod} gl_FragColor = vec4(c, 1.); }` }));
  s.add(o); const tinta = gen.fromScene(s, .02); o.geometry.dispose(); o.material.dispose(); return tinta;
}

export function faCerul(vedere, tex, telefon) {
  const { scena, cam, m } = vedere, fin = !telefon;
  const u = { zi: { value: tex.sky_day }, spatiu: { value: tex.sky_space }, roz: { value: tex.pink }, rotire: { value: new T.Matrix3() }, camp: { value: new T.Vector2() }, parti: { value: new T.Vector4() }, ridicat: { value: 0 }, orizont: { value: -30 }, invarte: { value: 0 }, ceata: { value: 0 }, fulger: { value: 0 }, umbra: { value: 0 } };
  const foaie = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = vec4(p, .999, 1.); }', fragmentShader: fundal(fin ? 3 : 2) }));
  foaie.frustumCulled = false; foaie.renderOrder = -100; scena.add(foaie);

  const dir = (x, y, z) => new T.Vector3(x, y, z).normalize(), soare = dir(.72, .42, .55), bolta = new T.Group(); scena.add(bolta);
  const pamant = planeta(tex.earth, fin, { fel: 'PAMANT', harta2: tex.europa, nori: tex.eclouds, soare: dir(.35, .9, .3), putere: 1.25, aer: [.22, .5, 1], aura: 1.022, tarie: 4.6 });
  const nibiru = planeta(tex.pink, fin, { fel: 'ACASA', harta2: tex.jupiter, soare: dir(.5, .6, .62), putere: 1.3, aer: [1, .22, .62], aura: 1.05, tarie: 3.2 }); nibiru.o.rotation.z = -.3;
  /* Pe lângă ce treci, de jos în sus: între ce înălțimi se vede, cât de mare e (grade), în ce parte stă și cât de repede se învârte. */
  const trec = [
    { p: planeta(tex.moon, fin, { soare, putere: 1.5 }), de: 400, la: 770, mare: 7.4, lat: -3.2, iute: .06 },
    { p: planeta(tex.mars, fin, { soare, putere: 1.35, aer: [.5, .22, .1], aura: 1.015, tarie: 4 }), de: 700, la: 985, mare: 8.5, lat: 3.6, iute: .05 },
    { p: planeta(tex.jupiter, fin, { soare, putere: 1.25 }), de: 900, la: 1230, mare: 12, lat: -4.2, iute: .03 },
    { p: planeta(tex.saturn, fin, { soare, putere: 1.3, inel: tex.ring }), de: 1130, la: 1440, mare: 5.2, lat: 2.2, iute: .03 },
  ];
  trec[3].p.o.rotation.set(.42, 0, .3); bolta.add(pamant.o, nibiru.o, ...trec.map(t => t.p.o));

  /* Pune o planetă pe boltă: raza și poziția în grade, la 1000 de unități de cameră. */
  const asaza = (o, raza, sus, lat) => { const a = degToRad(sus), b = degToRad(lat); o.scale.setScalar(1000 * Math.sin(degToRad(raza))); o.position.set(Math.sin(b) * Math.cos(a), Math.sin(a), -Math.cos(b) * Math.cos(a)).multiplyScalar(1000); };
  /* Pământul stă mereu cu Europa (27°N, 30°E) spre noi și cu nordul în sus. */
  const N = degToRad(27), E = degToRad(30), europa = new T.Matrix4().makeBasis(new T.Vector3(-Math.sin(E), 0, -Math.cos(E)), new T.Vector3(-Math.sin(N) * Math.cos(E), Math.cos(N), Math.sin(N) * Math.sin(E)), new T.Vector3(Math.cos(N) * Math.cos(E), Math.sin(N), -Math.cos(N) * Math.sin(E))).invert();
  const spreNoi = new T.Vector3(), susul = new T.Vector3(), dreapta = new T.Vector3(), baza = new T.Matrix4(), DISC = [[185, 62], [330, 58], [430, 40], [520, 24], [640, 11], [760, 4], [860, 1]], ORIZONT = [[185, -27], [250, -14], [330, -9.5], [520, -8.5], [640, -11], [760, -19], [860, -30]];
  const ACASA_MARE = [[1480, 3], [1700, 6], [2050, 13], [2640, 20]], ACASA_SUS = [[1480, 0], [1700, 9], [2050, 2], [2300, -3], [2640, 0]];

  const gen = new T.PMREMGenerator(vedere.r), medii = { zi: mediu(gen, MEDIU.zi), spatiu: mediu(gen, MEDIU.spatiu) }; gen.dispose();

  return {
    u, medii,
    /* h = înălțimea pe harta cerului, ceas = secunde de joc, fulger = cât de aprins e cerul după un trăsnet */
    pas(h, ceas, fulger) {
      const lat = m.aspect > 1, imprastie = lat ? 3.4 : .55 + m.aspect * .7, iese = m.unghi + 12, orizont = h < 860 ? peDrum(h, ORIZONT) : -60;
      bolta.position.copy(cam.position);
      if (pamant.o.visible = h > 185 && h < 860) {
        const raza = peDrum(h, DISC); asaza(pamant.o, raza, orizont - raza, 0); pamant.u.timp.value = ceas * 4e-4;
        spreNoi.copy(pamant.o.position).normalize().negate(); susul.set(0, 1, 0).addScaledVector(spreNoi, -spreNoi.y).normalize(); dreapta.crossVectors(susul, spreNoi);
        pamant.o.quaternion.setFromRotationMatrix(baza.makeBasis(dreapta, susul, spreNoi).multiply(europa));
      }
      for (const t of trec) { const k = (h - t.de) / (t.la - t.de); if (t.p.o.visible = k > -.05 && k < 1.05) { asaza(t.p.o, t.mare * (lat ? 1 : .8), lerp(iese, -iese - 4, k), t.lat * imprastie); t.p.glob.rotation.y = ceas * t.iute + 1; } }
      if (nibiru.o.visible = h > 1480 && h < 2640) {
        ACASA_SUS[0][1] = iese + 6; ACASA_SUS[4][1] = -iese - 22;
        asaza(nibiru.o, peDrum(h, ACASA_MARE) * (lat ? 1 : .62), peDrum(h, ACASA_SUS), 2.6 * imprastie); nibiru.glob.rotation.y = ceas * .02;
      }
      const inalt = Math.tan(degToRad(m.unghi)); u.rotire.value.setFromMatrix4(cam.matrixWorld); u.camp.value.set(inalt * m.aspect, inalt);
      u.parti.value.set(smoothstep(h, 25, 75), smoothstep(h, 168, 250), smoothstep(h, 285, 380), 1 - smoothstep(h, 560, 860));
      u.ridicat.value = lerp(6, 30, smoothstep(h, 20, 220)); u.orizont.value = orizont; u.invarte.value = h * 12e-5; u.ceata.value = smoothstep(h, 1250, 1700); u.fulger.value = fulger; u.umbra.value = m.usor ? .3 : 0;
      const sus = h > 300; scena.environment = sus ? medii.spatiu.texture : medii.zi.texture;
      scena.environmentIntensity = sus ? lerp(.5, .95, smoothstep(h, 300, 380)) : lerp(1.05, .5, smoothstep(h, 220, 300));
    },
    opreste() { medii.zi.dispose(); medii.spatiu.dispose(); },
  };
}
