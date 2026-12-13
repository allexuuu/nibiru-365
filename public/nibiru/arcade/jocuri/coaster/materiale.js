/* Materialele și piesele de decor folosite de mai multe lumi. Se fac o singură dată și rămân până la ieșirea din joc. */
import { LUMINA, varf } from '../../nucleu/gl.js';
import { T } from '../../nucleu/lume3d.js';
import { mergeGeometries } from '/nibiru/arcade/biblioteci/three/extra/BufferGeometryUtils.js';
import { inLoc } from '../../nucleu/insertii.js';
import { piese } from './resurse.js';
export const BECURI = [[1, .62, .18], [1, .2, .45], [1, .85, .5], [.25, .65, 1], [.7, .3, 1]];
const std = o => new T.MeshStandardMaterial(o);

export function materiale(A, R) {
  const facute = new Map(), ceas = { value: 0 }, ritm = { value: 0 };
  /* „o dată” ține minte materialul după nume, ca programele plăcii video să nu se compileze iar la fiecare lume */
  const odata = (nume, fa) => { if (!facute.has(nume)) facute.set(nume, fa()); return facute.get(nume); };
  const suprafata = (nume, set = {}) => { const t = R.plan[nume]; return std({ map: t.d, normalMap: t.n, roughnessMap: t.r, metalnessMap: t.r, metalness: 1, roughness: 1, ...set }); };
  const M = {
    odata, suprafata, ceas, ritm,
    sina: std({ color: 0xa9adb6, metalness: 1, roughness: .33, envMapIntensity: .75 }), traversa: std({ color: 0x24242a, metalness: .85, roughness: .45 }),
    spate: culoare => odata('spate' + culoare, () => std({ color: culoare, metalness: .35, roughness: .38, normalMap: R.plan.metal_plate_02.n, normalScale: new T.Vector2(.5, .5), envMapIntensity: 1.2 })),
    beton: suprafata('concrete_panels', { metalness: 0, metalnessMap: null }), aur: std({ color: 0xd9913a, metalness: 1, roughness: .3, envMapIntensity: .9 }), rosu: new T.MeshBasicMaterial({ color: new T.Color(6, .25, .12) }),
    /* dunga de lumină de pe margini: valuri care aleargă, roșu intermitent înainte de un gol */
    led: new T.ShaderMaterial({
      side: T.DoubleSide, uniforms: { ceas, ritm, una: { value: new T.Color() }, doua: { value: new T.Color() }, ceata: { value: new T.Color() }, deasa: { value: .002 } },
      vertexShader: `attribute float metru, pericol; varying vec3 date;
        void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); date = vec3(metru, pericol, -p.z); gl_Position = projectionMatrix * p; }`,
      fragmentShader: `varying vec3 date; uniform float ceas, ritm, deasa; uniform vec3 una, doua, ceata;
        void main(){
          float puls = pow(fract(date.x / 46. - ceas * 1.1), 5.); vec3 c = mix(una, doua, .5 + .5 * sin(date.x * .018)) * (.7 + puls * 3.2 + ritm * 1.7);
          if (date.y > .5) c = vec3(6., .12, .08) * (.25 + step(.5, fract(ceas * 3.5 - date.x * .08)));
          float d = deasa * date.z; gl_FragColor = vec4(mix(c, ceata, .85 * (1. - exp(-d * d))), 1.);
        }`,
    }),
    /* becurile de pe arcuri și roți: puncte care clipesc pe rând */
    bec: new T.ShaderMaterial({
      ...LUMINA, uniforms: { ceas, ritm, inalt: { value: 900 } },
      vertexShader: `attribute vec3 color; attribute float faza; varying vec3 c; uniform float ceas, ritm, inalt;
        void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); float m = inalt * .95 / -p.z, aprins = .35 + .65 * smoothstep(.35, 1., .5 + .5 * sin(faza - ceas * 5.)) + ritm * .5;
          gl_PointSize = clamp(m, 2.4, 44.); c = color * aprins * 3.4 * clamp(m / 2.4, .3, 1.); gl_Position = projectionMatrix * p; }`,
      fragmentShader: `varying vec3 c; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(c * (smoothstep(.5, 0., d) * .5 + smoothstep(.22, .12, d)), 1.); }`,
    }),
    planeta: (harta, soare) => new T.ShaderMaterial({
      uniforms: { harta: { value: harta }, soare: { value: new T.Vector3(...soare).normalize() }, margine: { value: new T.Color(1, .6, .3) } },
      vertexShader: varf({ duce: { 'vec2 u': 'uv', 'vec3 n': 'mat3(modelMatrix) * normal', 'vec3 w': 'cameraPosition - lume.xyz' } }),
      fragmentShader: `varying vec2 u; varying vec3 n, w; uniform sampler2D harta; uniform vec3 soare, margine;
        void main(){ vec3 c = texture2D(harta, u).rgb, N = normalize(n); float zi = dot(N, soare), contur = pow(1. - max(dot(N, normalize(w)), 0.), 3.);
          c = mix(c, c * c, .6) * .8; gl_FragColor = vec4(c * (smoothstep(-.18, .9, zi) * 1.15 + .01) + margine * contur * smoothstep(-.3, .6, zi) * .4, 1.); }`,
    }),
    solNisip: () => teren('nisip', 'red_sand', 0xffe0c4), solLuna: () => teren('praf', 'moon_02', 0xe8e6e2),
  };
  /* Solul amestecă aceeași textură la trei mărimi, ca să nu se vadă că se repetă. */
  const teren = (nume, harta, culoare) => odata(nume, () => {
    const m = std({ map: R.plan[harta].d, normalMap: R.plan[harta].n, roughness: 1, normalScale: new T.Vector2(1.3, 1.3), color: culoare, envMapIntensity: .55 });
    m.onBeforeCompile = s => { s.fragmentShader = inLoc(s.fragmentShader, { map_fragment: 'vec3 aproape = texture2D(map, vMapUv).rgb, mediu = texture2D(map, vMapUv * .137 + .3).rgb; float pete = texture2D(map, vMapUv * .031).g; diffuseColor.rgb *= mix(aproape, mediu, .5) * mix(.65, 1.45, pete * 1.2);' }); };
    m.customProgramCacheKey = () => 'co-teren'; return m;
  });
  const una = (n, set) => piese(R.model[n], { mare: 1, ...set });
  M.stanci = ['rock1', 'rock3', 'rock5', 'rock7'].map(n => una(n)[0]); M.faleze = ['cliff1', 'cliff2'].map(n => una(n)[0]); M.bolovan = una('boulder')[0];
  M.copaci = ['tree1', 'tree2'].map(n => una(n, { jos: true })); for (const { mat } of M.copaci.flat()) { mat.alphaTest = .4; mat.side = T.DoubleSide; mat.transparent = false; }
  M.statuie = mergeGeometries(una('emu', { jos: true }).map(p => { const g = p.geo.clone(); g.deleteAttribute('uv'); return g; }));
  for (const g of [...M.stanci, ...M.faleze, M.bolovan, ...M.copaci.flat()].map(p => p.geo).concat(M.statuie)) g.userData.comun = true;
  return M;
}

/* Un nor de becuri: fiecare punct e { p: [x, y, z], c: culoare, f: faza }. */
export function norBecuri(M, puncte) {
  const g = new T.BufferGeometry(), a = (nume, sir, n) => g.setAttribute(nume, new T.Float32BufferAttribute(sir, n));
  a('position', puncte.flatMap(q => q.p), 3); a('color', puncte.flatMap(q => q.c), 3); a('faza', puncte.map(q => q.f), 1); g.computeBoundingSphere(); return new T.Points(g, M.bec);
}
/* Multe copii ale aceleiași piese. Pe telefon se împart pe pătrate de 240 m, ca ce e în spate să nu se deseneze. */
export function multime(A, { geo, mat }, locuri, umbra = false, culori) {
  const fa = (l, c) => { const m = new T.InstancedMesh(geo, mat, Math.max(1, l.length)); m.count = l.length; l.forEach((x, i) => { m.setMatrixAt(i, x); if (c) m.setColorAt(i, c[i]); }); if (l.length) m.computeBoundingSphere(); m.castShadow = umbra; m.receiveShadow = true; return m; };
  if (!A.mic || locuri.length < 8) return fa(locuri, culori);
  const patrate = new Map(), g = new T.Group(); g.userData.impartit = true;
  locuri.forEach((m, i) => { const k = Math.floor(m.elements[12] / 240) + '|' + Math.floor(m.elements[14] / 240), p = patrate.get(k) ?? patrate.set(k, { l: [], c: [] }).get(k); p.l.push(m); if (culori) p.c.push(culori[i]); });
  for (const { l, c } of patrate.values()) g.add(fa(l, culori && c)); return g;
}
