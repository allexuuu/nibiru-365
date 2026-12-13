/* Festivalul Nibiru: parcul cu planete, strada cu standuri și scena mare. Decorul se așază o singură dată, la încărcare; obstacolele se schimbă la fiecare vizită. */
import { LUMINA, AER_DUBLU, ASCUNS, varf } from '../../nucleu/gl.js';
import { T } from '../../nucleu/lume3d.js';
import { PIESA, intre, unul, sansa, neted } from './date.js';
import { doarVazut, loc } from './copii.js';
import { CEAS, ZGOMOT, modifica, repeta } from './materiale.js';
const PARC = [42, 120], MARGINE = 6.2, ARENA = 212, PI = Math.PI;
const IARBA = `float eIarba(vec3 l){ float d = -l.z, x = abs(l.x); return max(step(24., x), step(${MARGINE}, x) * step(${PARC[0]}., d) * step(d, ${PARC[1]}.)); }`;
/* [fel, x, metri, rotire, mărime, înălțime] */
const DECOR = [['sfera', -13.5, 30, .4], ['cort', 14, 8], ['cort', 14, 14.6], ['cort', 14, 21.2], ['cort', -20.5, 12], ['cort', 20.6, 14.6], ['mural_b', 30, 22, 1 - PI / 2], ['arcada', 0, 39],
  ...[[-9.5, 6], [-9.5, -8], [9, -6], [10, 32], [-22, 34], [19, 34], [-17.5, 128], [17.5, 128], [-18, 160], [18, 178], [-18, 200], ...[238, 262, 286].flatMap(m => [[-27, m], [27, m]])].map(p => ['umbrela', ...p]),
  ...[['magenta', -13.5, 54, 1.1], ['jupiter', 14.5, 62, 1.2], ['pamant', -14, 76, 1.15], ['saturn', 17, 84, 1.05], ['marte', -13.5, 98, 1.1], ['uranus', 13.5, 106, 1.1], ['uranus', -31, 66, 1.2], ['marte', 33, 74, 1.1], ['jupiter', -33, 90, 1.2], ['magenta', 34, 100, 1.2], ['pamant', 32, 118, 1], ['saturn', -32, 114, 1]].map(([n, x, m, k]) => ['pl_' + n, x, m, x > 0 ? -.75 : .75, k]),
  ['mural_a', -26, 140, PI / 2 - 1], ['mural_b', 27, 158, 1 - PI / 2], ['mural_a', 27, 196, 1 - PI / 2], ['roata', 44, 182, .5], ['scena_mare', 0, 344],
  ...[['hotel', -58, 20], ['hotel_b', 58, 50], ['hotel', 62, 128], ['hotel_b', -60, 120], ['hotel_b', -56, 205], ['hotel', 58, 240], ['hotel', -60, 270]].map(([n, x, m]) => [n, x, m, x > 0 ? .5 - PI / 2 : PI / 2 - .5, 1.1]), ['hotel_b', -36, 372, 0, 1.1], ['hotel', 44, 380, 0, 1.1]];
const STANDURI = ['st_premii', 'ct_bar', 'st_inghetata', 'ct_limonada', 'st_baloane', 'ct_cocktail', 'st_burger', 'ct_burger'], BALOANE = [[-38, 150, 34], [46, 210, 46], [-62, 260, 52]];
/* fel: cât de departe se vede pe calculator și pe telefon */
const DEPARTE = { felinar: [400, 170], steag_roz: [400, 170], steag_mov: [400, 170], scaun_bar: [120, 45], jardiniera: [200, 80], tufa: [160, 70], bordura: [260, 110], gard_lung: [240, 110], cort: [500, 260], umbrela: [400, 200], masa: [160, 60], moneda_nb: [160, 75], balon: [900, 900], hotel: [900, 900], hotel_b: [900, 900], scena_mare: [900, 900], turn_led: [500, 400], roata: [700, 700], mural_a: [500, 300], mural_b: [500, 300] };

export function festival(R, A, scena, copii, traseu) {
  const g = doarVazut(new T.Group()); g.visible = false; scena.add(g); const L = R.lib, P = R.poza, nume = new Set([...DECOR.map(d => d[0]), ...STANDURI, ...Object.keys(DEPARTE), 'ghirlanda', 'placa', 'caruc', 'butoi3', 'boxa', 'bar_jos', 'gard_obst', 'bariera', 'portal']);
  for (const n of nume) if (n !== 'balon') copii.fel(n, L[n], { departe: A.d(...(DEPARTE[n] ?? [420, 230])), umbra: n !== 'roata' && !/^hotel|^mural/.test(n) }); for (const k of ['nib_pavaj_color', 'nib_pavaj_normal', 'nib_pavaj_arm', 'nib_iarba_color', 'nib_iarba_normal']) repeta(P[k]);
  const pune = (n, x, s, rot = 0, k = 1, y = 0, kx = k) => copii.pune(n, loc(x, y, -s, rot, k, kx));
  for (const d of DECOR) pune(...d); const spreDrum = (x, abatere) => x > 0 ? abatere - PI / 2 : PI / 2 - abatere;
  for (const m of [-1, 1]) {
    for (let s = 42; s < 120; s += 12) pune('bordura', m * 6.2, s); for (const s of PARC) for (const x of [12, 18.2]) pune('bordura', m * x, s, PI / 2);
    for (let i = 0; i < 9; i++) { const n = STANDURI[(i + (m > 0 ? 4 : 0)) % 8], s = 131 + i * 9 + (m > 0 ? 2.5 : 0); pune(n, m * (n[0] === 's' ? 10 : 9.4), s, spreDrum(m, .12)); if (n[0] === 'c') for (const k of [-1.3, 0, 1.3]) pune('scaun_bar', m * 7.35, s + k); else if (i % 2) pune('masa', m * 7.1, s + 4.6, .4 * i, 1.05); }
    for (let s = 214; s < 308; s += 2.26) pune('gard_lung', m * 4.95, s); for (let i = 0; i < 4; i++) pune('turn_led', m * 12.5, 226 + i * 24, -m * .5); for (let s = 216; s < 320; s += 6.6) pune('cort', m * 36, s);
    for (let s = -18; s < 320; s += 18) { const x = m * (s > 124 && s < ARENA ? 6.2 : 6.9); pune('felinar', x, s, m > 0 ? PI : 0); pune(s / 18 & 1 ? 'steag_roz' : 'steag_mov', x, s, m > 0 ? 0 : PI); }
    for (let s = 3; s < 40; s += 7) pune('jardiniera', m * 7.4, s + 3, s); for (let s = 218; s < 312; s += 16) pune('jardiniera', m * 7.2, s, s, .9); for (let s = 46; s < 118; s += 5) if (sansa(.75)) pune('tufa', m * intre(7.6, 20), s + intre(0, 4), intre(0, 6), intre(.5, .85));
  }
  for (let s = 127; s < ARENA; s += 14) pune('ghirlanda', 0, s, 0, 1, 0, .7);

  /* jos: pavaj cu benzi închise și bălți, iarbă în parc și pe margini */
  const U = { ochi: { value: 0 }, ceas: CEAS }, poze = { pavaj: P.nib_pavaj_color, pavajN: P.nib_pavaj_normal, pavajA: P.nib_pavaj_arm, verde: P.nib_iarba_color, verdeN: P.nib_iarba_normal }, inLume = { antet: 'varying vec3 inLume;', begin_vertex: '+inLume = (modelMatrix * vec4(position, 1.)).xyz;' };
  const sol = new T.Mesh(new T.PlaneGeometry(520, 760).rotateX(-PI / 2).translate(0, 0, -240), modifica(new T.MeshStandardMaterial({ roughness: 1 }), 'festival', Object.fromEntries(Object.entries(poze).map(([k, value]) => [k, { value }])), inLume, {
    antet: `varying vec3 inLume; uniform sampler2D pavaj, pavajN, pavajA, verde, verdeN; float iarba, balta; ${ZGOMOT} ${IARBA}`,
    map_fragment: `iarba = eIarba(inLume); vec2 g = vec2(inLume.x, -inLume.z), uP = g / 3.2, uI = g / 2.6, uR = vec2(dot(inLume.xz, vec2(.86, .5)), dot(inLume.xz, vec2(.5, -.86))) / 9.; float nor = val(inLume.xz * .11) * .6 + val(inLume.xz * .37) * .4, x = abs(inLume.x);
      vec3 p = texture2D(pavaj, uP).rgb; p = mix(vec3(dot(p, vec3(.33))), p, .32) * vec3(1.3, 1.31, 1.33); p *= mix(1., .58, max(step(.82, fract(g.y / 9.6)), step(3.45, x) * step(x, 3.85))) * (.82 + .36 * nor);
      balta = (1. - iarba) * smoothstep(.56, .72, .72 * val(inLume.xz * vec2(.35, .22) + 7.) + .28 * val(inLume.xz * 1.4)); p *= 1. - .45 * balta; diffuseColor.rgb = mix(p, mix(texture2D(verde, uI).rgb, texture2D(verde, uR).rgb, .4) * vec3(.5, .84, .36) * (.7 + .6 * nor), iarba);`,
    roughnessmap_fragment: 'vec3 fel = texture2D(pavajA, uP).rgb; diffuseColor.rgb *= mix(mix(1., fel.r, .8), 1., iarba); float roughnessFactor = mix(mix(.35 + .6 * fel.g, .06, balta), .95, iarba);',
    normal_fragment_maps: 'vec3 rel = mix(texture2D(pavajN, uP).xyz, texture2D(verdeN, uI).xyz, iarba) * 2. - 1.; rel.xy *= mix(mix(1.25, .04, balta), 1.2, iarba); normal = normalize((viewMatrix * vec4(rel.x, rel.z, -rel.y, 0.)).xyz);' })); sol.receiveShadow = true; g.add(sol);

  /* firele de iarbă merg cu camera: cele rămase în urmă apar din nou în față */
  const LUNG = 64, cate = A.d(15000, A.usor ? 1400 : 2600), v = [], fir = [], ix = []; for (let i = 0; i < 5; i++) { const u = i * 2.4 + .3, r = .07 * Math.sqrt(i), x = Math.cos(u * 1.7) * r, z = Math.sin(u * 1.7) * r, h = .1 + .07 * (i * 37 % 10 / 10), c = Math.cos(u), s = Math.sin(u), n = v.length / 3; for (const [l, sus, aplecat, f] of [[-1, 0, 0, 0], [1, 0, 0, 0], [-.7, .55, .35, .55], [.7, .55, .35, .55], [0, 1, 1, 1]]) { v.push(x + s * .011 * l + c * .05 * aplecat, h * sus, z - c * .011 * l + s * .05 * aplecat); fir.push(f); } ix.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4); }
  const gi = new T.InstancedBufferGeometry(), unde = new Float32Array(cate * 4); gi.setIndex(ix); gi.setAttribute('position', new T.Float32BufferAttribute(v, 3)); gi.setAttribute('normal', new T.Float32BufferAttribute(v.map((_, i) => +(i % 3 === 1)), 3)); gi.setAttribute('fir', new T.Float32BufferAttribute(fir, 1)); for (let i = 0; i < cate; i++) unde.set([(i % 2 ? 1 : -1) * (6.38 + 13 * Math.random() ** 1.5), Math.random() * LUNG, Math.random() * 6.28, intre(.7, 1.4)], i * 4); gi.setAttribute('unde', new T.InstancedBufferAttribute(unde, 4)); gi.instanceCount = cate;
  const iarba = new T.Mesh(gi, modifica(new T.MeshLambertMaterial({ side: T.DoubleSide }), 'fire', U, { antet: `attribute float fir; attribute vec4 unde; uniform float ochi, ceas; varying float cat, nuanta; ${ZGOMOT} ${IARBA}`, begin_vertex: `float langa = ochi + 4., z = langa - mod(langa + unde.y, ${LUNG}.); vec3 rad = vec3(unde.x, 0., z), transformed = position; transformed.xz = mat2(cos(unde.z), sin(unde.z), -sin(unde.z), cos(unde.z)) * transformed.xz; transformed.x += .05 * fir * fir * sin(1.9 * ceas + .6 * rad.x + .5 * rad.z); transformed = rad + transformed * unde.w * eIarba(rad) * (1. - smoothstep(34., 58., ochi - z)); cat = fir; nuanta = val(rad.xz * .5);` },
    { antet: 'varying float cat, nuanta;', color_fragment: 'diffuseColor.rgb = mix(vec3(.012, .04, .008), mix(vec3(.055, .17, .03), vec3(.12, .2, .045), nuanta), cat);', normal_fragment_begin: 'vec3 normal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz), nonPerturbedNormal = normal;' })); iarba.frustumCulled = false; iarba.receiveShadow = !A.mic; iarba.faraAdanc = true; g.add(iarba);

  /* copacii de pe margini sunt poze întoarse mereu spre cameră */
  const C = [], pom = (x, s, h, poze, y = -.2) => C.push([x, y, -s, h, unul(poze)]);
  for (let i = 0; i < 520; i++) { const x = unul([-1, 1]) * (sansa(.75) ? intre(40, 100) : intre(27, 40)), s = intre(-60, 420), a = Math.abs(x); if (Math.abs(a - 58) < 10 && a < 70 && sansa(.7) || s > 124 && a < 36 || s > 325 && a < 60) continue; pom(x, s, intre(6, 10.5), [3, 7, 3, 7, 2]); }
  for (let i = 0; i < 90; i++) pom(intre(-120, 120), intre(385, 430), intre(9, 14), [3, 7, 0]); for (let i = 0; i < 60; i++) pom(intre(-110, 110), intre(-80, -45), intre(8, 13), [3, 7]); for (const x of [-22, 22]) for (let s = 48; s < 118; s += 12) pom(x + intre(-1, 1), s + intre(0, 5), intre(4.4, 6), [3, 7], -.1);
  const plan = new T.PlaneGeometry(1, 1).translate(0, .5, 0), gc = new T.InstancedBufferGeometry(); gc.index = plan.index; for (const k of ['position', 'normal', 'uv']) gc.setAttribute(k, plan.attributes[k]); gc.setAttribute('loc', new T.InstancedBufferAttribute(Float32Array.from(C.flatMap(c => c.slice(0, 3))), 3)); gc.setAttribute('pom', new T.InstancedBufferAttribute(Float32Array.from(C.flatMap(c => c.slice(3))), 2)); gc.instanceCount = C.length;
  const copaci = new T.Mesh(gc, modifica(new T.MeshLambertMaterial({ map: P.copaci, alphaTest: .34, side: T.BackSide }), 'poze-copaci', { ceas: CEAS }, { antet: 'attribute vec3 loc; attribute vec2 pom; uniform float ceas; varying float nuanta;',
    uv_vertex: '+vec3 spre = normalize(vec3(cameraPosition.x - loc.x, 0., cameraPosition.z - loc.z)), lat = vec3(spre.z, 0., -spre.x); nuanta = .72 + .5 * fract(loc.z * 3.17 + loc.x); vMapUv = (vec2(mod(pom.y, 4.), 1. - floor(pom.y / 4.)) + .002 + .996 * vec2(fract(loc.x * 7.31) > .5 ? uv.x : 1. - uv.x, uv.y)) / vec2(4., 2.);',
    beginnormal_vertex: 'vec3 objectNormal = normalize(.35 * spre + 1.1 * position.x * lat + vec3(0., .35 + .8 * position.y, 0.));', defaultnormal_vertex: 'vec3 transformedNormal = normalize((viewMatrix * vec4(objectNormal, 0.)).xyz);', begin_vertex: 'vec3 transformed = loc + pom.x * (lat * (position.x + .012 * position.y * position.y * sin(1.6 * ceas + .4 * loc.x + .3 * loc.z)) + vec3(0., position.y, 0.));', project_vertex: 'vec4 mvPosition = viewMatrix * vec4(transformed, 1.); gl_Position = projectionMatrix * mvPosition;', worldpos_vertex: 'vec4 worldPosition = vec4(transformed, 1.);' },
    { antet: 'varying float nuanta;', map_fragment: '+diffuseColor.rgb *= nuanta;' })); copaci.frustumCulled = false; copaci.faraAdanc = true; g.add(copaci);

  /* luminile: felinarele următoare, neonul standurilor și reflectoarele scenei */
  const felinare = Array.from({ length: A.mic ? 2 : 4 }, () => new T.PointLight('#ffc27a', 0, 20, 1.5)), neon = ['#ff4fb0', '#9a5cff'].map(c => new T.PointLight(c, 0, 18, 1.4)); g.add(...felinare, ...neon);
  const con = new T.CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, -.5, 0).rotateX(PI), raze = []; { const p = con.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < .5) { p.setX(i, p.getX(i) * .02); p.setZ(i, p.getZ(i) * .02); } con.computeVertexNormals(); }
  const raza = (c, x, y, z, lat, lung) => { const m = new T.Mesh(con, new T.ShaderMaterial({ ...LUMINA, side: AER_DUBLU.side, uniforms: { culoare: { value: new T.Color(c) }, tarie: { value: .2 } }, vertexShader: varf({ duce: { 'float sus': 'position.y', 'vec3 n': 'normalMatrix * normal', 'vec3 spre': '-ochi.xyz' } }), fragmentShader: 'uniform vec3 culoare; uniform float tarie; varying float sus; varying vec3 n, spre; void main(){ float miez = pow(abs(dot(normalize(n), normalize(spre))), 2.2); gl_FragColor = vec4(culoare * (tarie * miez * pow(max(0., 1. - sus), 1.6)), 1.); }' })); m.scale.set(lat, lung, lat); m.position.set(x, y, z); m.frustumCulled = false; raze.push(m); g.add(m); };
  for (let i = 0; i < 10; i++) raza(['#ff3fa4', '#8a4bff', '#38c6ff', '#ff8a3a'][i % 4], (i - 4.5) * 5.2, 3 + i % 2 * 14, -338, 4, 95); for (let i = 0; i < 8; i++) raza(i % 3 ? '#2f8dff' : '#bfe3ff', i % 2 ? 12.5 : -12.5, 9.5, -226 - (i >> 1) * 24, 2.4, 120);
  const baloane = BALOANE.map(([x, s, y]) => { const b = new T.Group(); for (const p of L.balon) b.add(new T.Mesh(p.geo, p.mat)); b.position.set(x, y, -s); g.add(b); return { b, y }; }); let ceas = 0;

  return {
    g, *bucata(b) {
      for (let p = 2; p < b.piese - 1; p++) {
        const s = p * PIESA + 6, u = Math.random(), liber = Math.floor(Math.random() * 3), benzi = [0, 1, 2];
        if (u < .18) { traseu.obstacol(b, 'bar_jos', null, s, 'sus', { jos: 1.5786 }); traseu.bani(b, liber, s - 3); }
        else if (u < .62) { for (const i of benzi) if (i !== liber) { const n = unul(s > 206 ? ['boxa', 'boxa', 'caruc'] : ['caruc', 'butoi3', 'jardiniera', 'caruc']), car = n === 'caruc'; traseu.obstacol(b, n, i, s, 'plin', { rot: car ? intre(-.25, .25) : 0, k: car ? .86 : 1 }); } traseu.bani(b, liber, s - 3.4); }
        else if (u < .85) { const n = unul(['gard_obst', 'bariera']); for (const i of benzi) traseu.obstacol(b, n, i, s, 'jos', { k: n === 'bariera' ? .84 : .96 }); traseu.bani(b, liber, s - 3.4, 6, 1.35); }
        else traseu.bani(b, liber, s - 4, 8);
      }
    },
    arata(da) { g.visible = da; },
    /* noapte: 0 la apus, 1 când s-a întunecat */
    pas(dt, z, noapte) {
      ceas += dt; U.ochi.value = z; const i0 = Math.floor((-z - 4) / 18) + 1; felinare.forEach((l, i) => { l.position.set(i % 2 ? 6.2 : -6.2, 7.4, -(i0 + (i >> 1)) * 18); l.intensity = 34 * (1 + 1.6 * noapte); }); neon.forEach((l, i) => { l.position.set(i ? 6.6 : -6.6, 2.2, z - 9); l.intensity = -z > 90 ? 16 : 0; });
      raze.forEach((m, i) => { m.visible = -z > 60; m.rotation.set(.5 + .3 * Math.sin(ceas * .7 + i * 1.7), 0, (i % 2 ? .6 : -.6) * Math.sin(ceas * .9 + i * 2.3)); m.material.uniforms.tarie.value = (.1 + .12 * Math.sin(ceas * 4.7 + i * 1.3) ** 2) * (.6 + 2.6 * noapte); }); baloane.forEach(({ b, y }, i) => { b.position.y = y + 1.5 * Math.sin(ceas * .3 + i * 2); });
    },
  };
}

/* Artificiile de deasupra scenei. */
export function artificii(scena, A) {
  const FOC = A.d(22, 12), BUC = A.d(170, 90), n = FOC * BUC, g = new T.BufferGeometry(), a = (k, d, x) => { const t = new T.BufferAttribute(new Float32Array(n * d).fill(x ?? 0), d); g.setAttribute(k, t); return t; }, poz = a('position', 3), nas = a('nascut', 1, -99), cul = a('culoare', 3), dir = a('avant', 4), v = new T.Vector3();
  for (let i = 0; i < n; i++) { v.randomDirection().multiplyScalar(intre(.82, 1)); dir.setXYZW(i, v.x, v.y, v.z, Math.random()); }
  const U = { ceas: { value: 0 }, inalt: { value: 600 } }, m = new T.Points(g, new T.ShaderMaterial({ uniforms: U, ...LUMINA,
    vertexShader: 'attribute vec4 avant; attribute vec3 culoare; attribute float nascut; uniform float ceas, inalt; varying vec4 foc; void main(){ float ani = ceas - nascut; if (ani < 0. || ani > 3.) { ' + ASCUNS + ' gl_PointSize = 0.; return; } float tanar = step(ani, .12), zbor = (11. + 5. * avant.w) * (1. - exp(-1.7 * ani)) / 1.7; vec4 p = modelViewMatrix * vec4(position + avant.xyz * zbor - vec3(0., 1.9 * ani * ani, 0.), 1.); gl_Position = projectionMatrix * p; gl_PointSize = .6 * inalt * mix(1., 3.2, tanar) * mix(.55, 1., step(.5, fract(13. * ceas + 7. * avant.w))) / max(1., -p.z); foc = vec4(culoare * mix(1., 2.2, tanar), 1. - smoothstep(1.1 + .9 * avant.w, 2.9, ani)); }',
    fragmentShader: 'varying vec4 foc; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(foc.rgb * foc.a * 7. * exp(-3.5 * r * r), 1.); }' })), urm = new Float32Array(FOC); m.frustumCulled = false; m.renderOrder = 5; m.visible = false; m.faraAdanc = true; scena.add(m); const PALETA = ['#ff3d9a', '#ffd36b', '#8a5bff', '#3fd0ff', '#ffffff', '#ff7a2f', '#ff4fd8'].map(c => new T.Color(c));
  return { arata(da) { m.visible = da; if (da) { urm.fill(0); nas.array.fill(-99); nas.needsUpdate = true; } }, pas(dt, inalt) {
    if (!m.visible) return; U.inalt.value = inalt; const t = U.ceas.value += dt; let nou = false; for (let f = 0; f < FOC; f++) { if (t < urm[f]) continue; const x = intre(-48, 48), y = intre(34, 72), z = intre(-392, -330), c = unul(PALETA), d = sansa(.35) ? unul(PALETA) : c; for (let i = f * BUC; i < (f + 1) * BUC; i++) { const k = i % 2 ? c : d; poz.setXYZ(i, x, y, z); nas.setX(i, t); cul.setXYZ(i, k.r, k.g, k.b); } urm[f] = t + intre(3, 6.5); nou = true; } if (nou) poz.needsUpdate = nas.needsUpdate = cul.needsUpdate = true; } };
}
export const catNoapte = z => neted(-z, 60, 235);
