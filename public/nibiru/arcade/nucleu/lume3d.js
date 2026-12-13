/* Lumea 3D folosită de jocurile mari: randare, calitate care scade singură, modele, cer, obiecte multiple, particule, degete și taste. */
import { panzaGoala } from './pete2d.js';
import { AER, PLACA } from './gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { GLTFLoader } from '/nibiru/arcade/biblioteci/three/extra/GLTFLoader.js';
import { MeshoptDecoder } from '/nibiru/arcade/biblioteci/three/extra/meshopt_decoder.module.js';
import { mergeGeometries } from '/nibiru/arcade/biblioteci/three/extra/BufferGeometryUtils.js';
import { h } from './dom.js';
export { T };
export { clone as cloneaza } from '/nibiru/arcade/biblioteci/three/extra/SkeletonUtils.js';
export const telefon = matchMedia('(pointer:coarse)').matches;

export function lume3d(gazda, { camp = 60, departe = 900, aproape = .1, expunere = 1.05, umbre = true } = {}) {
  const ales = gazda.setari.grafica, trepte = { usoara: .85, auto: telefon ? 1.5 : 1.75, inalta: 2 };
  const w = { ceas: 0, usor: ales === 'usoara', oprit: false }, r = new T.WebGLRenderer({ antialias: !w.usor, ...PLACA, stencil: false });
  let dpr = Math.min(devicePixelRatio || 1, trepte[ales] ?? 1.5), id = 0, t0 = 0, mediu = 16, erori = 0, stabil = 0; const resurse = new Set();
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = expunere; r.shadowMap.enabled = umbre && !w.usor; r.shadowMap.type = T.PCFSoftShadowMap; r.info.autoReset = true;
  gazda.scena.append(r.domElement); w.r = r; w.scena = new T.Scene(); w.cam = new T.PerspectiveCamera(camp, 1, aproape, departe); w.camp = camp; w.L = 1; w.H = 1;
  /* Pe telefon ținut în picioare câmpul vizual se lărgește pe înălțime, ca să se vadă la fel de mult în lateral. */
  const masoara = () => { const b = gazda.scena.getBoundingClientRect(); if (!b.width) return; w.L = b.width; w.H = b.height; r.setPixelRatio(dpr); r.setSize(b.width, b.height, false); w.cam.aspect = b.width / b.height; w.cam.fov = w.cam.aspect < 1 ? Math.min(82, w.camp * (1 + (1 - w.cam.aspect) * .42)) : w.camp; w.cam.updateProjectionMatrix(); w.laMarime?.(); };
  w.campul = c => { if (Math.abs(c - w.camp) > .02) { w.camp = c; w.cam.fov = w.cam.aspect < 1 ? Math.min(92, c * (1 + (1 - w.cam.aspect) * .42)) : c; w.cam.updateProjectionMatrix(); } };
  const ob = new ResizeObserver(masoara); ob.observe(gazda.scena); masoara();
  r.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); w.oprit = true; cancelAnimationFrame(id); gazda.mesaj('Telefonul a oprit grafica 3D. Ieși și intră din nou în joc sau alege grafica „Ușoară” din profil.'); });

  /* --- resurse --- */
  const incarcator = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), tex = new T.TextureLoader(), aniz = Math.min(telefon ? 4 : 8, r.capabilities.getMaxAnisotropy());
  const potrivita = t => { t.anisotropy = aniz; const i = t.image, max = w.usor ? 512 : telefon ? 1024 : 2048; if (i?.width > max && !t.userData.mica) { const c = document.createElement('canvas'); c.width = max; c.height = Math.round(max * i.height / i.width); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); i.close?.(); t.image = c; t.userData.mica = true; t.needsUpdate = true; } return t; };
  const marcheaza = o => o.traverse(x => { if (!x.isMesh) return; resurse.add(x.geometry); for (const m of [x.material].flat()) { resurse.add(m); for (const k in m) if (m[k]?.isTexture) { potrivita(m[k]); resurse.add(m[k]); } } });
  w.model = async url => { let g; if (url.endsWith('.gz')) { const q = await fetch(url); if (!q.ok) throw new Error('Lipsește ' + url); g = await incarcator.parseAsync(await new Response(q.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), url.slice(0, url.lastIndexOf('/') + 1)); } else g = await incarcator.loadAsync(url); marcheaza(g.scene); return g; };
  w.modele = async h => Object.fromEntries(await Promise.all(Object.entries(h).map(async ([k, u]) => [k, await w.model(u)])));
  w.textura = async (url, { culoare = true, rep } = {}) => { const t = await tex.loadAsync(url); if (culoare) t.colorSpace = T.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...[rep].flat().concat(rep).slice(0, 2)); } resurse.add(t); return potrivita(t); };
  w.panza = (l, i, desen, { rep } = {}) => { const c = panzaGoala(l, i); desen(c.getContext('2d'), l, i); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniz; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...[rep].flat().concat(rep).slice(0, 2)); } resurse.add(t); return t; };
  w.pastreaza = (...x) => { x.forEach(q => resurse.add(q)); return x[0]; };
  /* Cerul: o fotografie echirectangulară, folosită și ca lumină și reflexii. */
  w.cer = (t, { lumina = 1, roteste = 0, fundal = true } = {}) => { t.mapping = T.EquirectangularReflectionMapping; const p = new T.PMREMGenerator(r), e = p.fromEquirectangular(t).texture; p.dispose(); resurse.add(e); w.scena.environment = e; w.scena.environmentIntensity = lumina; w.scena.environmentRotation.y = roteste; if (fundal) { w.scena.background = t; w.scena.backgroundRotation.y = roteste; } return e; };
  w.soare = (culoare = '#fff2dc', putere = 3, din = [30, 50, 20], raza = 26) => { const l = new T.DirectionalLight(culoare, putere); l.position.set(...din); w.scena.add(l, l.target); if (r.shadowMap.enabled) { l.castShadow = true; l.shadow.mapSize.setScalar(telefon ? 1024 : 2048); Object.assign(l.shadow.camera, { left: -raza, right: raza, top: raza, bottom: -raza, near: 1, far: 160 }); l.shadow.bias = -.0006; l.shadow.normalBias = .04; } const d = new T.Vector3(...din); l.urmeaza = p => { l.target.position.copy(p); l.position.copy(p).add(d); }; return l; };

  /* Un model devine listă de piese gata de copiat: aceleași materiale sunt unite într-o singură geometrie. */
  w.piese = (sursa, { inalt, lat, lung, centru = true, roteste = 0, jos = true } = {}) => {
    const o = sursa.scene ?? sursa; o.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o), s = b.getSize(new T.Vector3()), c = b.getCenter(new T.Vector3()), k = inalt ? inalt / s.y : lat ? lat / s.x : lung ? lung / Math.max(s.x, s.z) : 1;
    const m = new T.Matrix4().makeRotationY(roteste).multiply(new T.Matrix4().makeScale(k, k, k)).multiply(new T.Matrix4().makeTranslation(centru ? -c.x : 0, jos ? -b.min.y : -c.y, centru ? -c.z : 0)), dupa = new Map();
    o.traverse(x => { if (!x.isMesh) return; const mat = Array.isArray(x.material) ? x.material[0] : x.material; let g = x.geometry.clone(); for (const n of Object.keys(g.attributes)) { if (!['position', 'normal', 'uv'].includes(n)) { g.deleteAttribute(n); continue; } const a = g.attributes[n]; if (a.isInterleavedBufferAttribute || !(a.array instanceof Float32Array)) { const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j); g.setAttribute(n, new T.BufferAttribute(f, a.itemSize)); } } g.morphAttributes = {}; if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); if (g.index) g = g.toNonIndexed(); g.applyMatrix4(x.matrixWorld).applyMatrix4(m); (dupa.get(mat) ?? dupa.set(mat, []).get(mat)).push(g); });
    const l = [...dupa].map(([mat, g]) => ({ mat, geo: g.length > 1 ? mergeGeometries(g) : g[0] })); l.forEach(q => resurse.add(q.geo)); l.marime = s.multiplyScalar(k); return l;
  };
  /* Multe copii ale aceleiași piese, desenate dintr-o singură comandă. multime.pune(i, x, y, z, rotY, scara) */
  w.multime = (piese, cate, { umbra = true, primeste = false } = {}) => {
    const g = new T.Group(), o = new T.Object3D(), l = piese.map(q => { const m = new T.InstancedMesh(q.geo, q.mat, cate); m.frustumCulled = false; m.castShadow = umbra; m.receiveShadow = primeste; m.count = 0; g.add(m); return m; }), viu = new Uint8Array(cate); let n = 0; w.scena.add(g);
    /* se desenează doar până la ultimul copil viu, ca telefonul să nu lucreze degeaba */
    const numara = () => { while (n > 0 && !viu[n - 1]) n--; for (const m of l) m.count = n; g.visible = n > 0; };
    g.pune = (i, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); o.updateMatrix(); if (!viu[i]) { viu[i] = 1; n = Math.max(n, i + 1); numara(); } for (const m of l) { m.setMatrixAt(i, o.matrix); m.instanceMatrix.needsUpdate = true; } };
    g.matrice = (i, mm) => { if (!viu[i]) { viu[i] = 1; n = Math.max(n, i + 1); numara(); } for (const m of l) { m.setMatrixAt(i, mm); m.instanceMatrix.needsUpdate = true; } }; g.ascunde = i => { g.pune(i, 0, -9999, 0, 0, .0001); viu[i] = 0; numara(); }; g.visible = false; g.cate = cate; return g;
  };
  w.obiect = (piese, { umbra = true, primeste = false } = {}) => { const g = new T.Group(); for (const q of piese) { const m = new T.Mesh(q.geo, q.mat); m.castShadow = umbra; m.receiveShadow = primeste; g.add(m); } return g; };
  w.umbrePe = (o, da = true) => { o.traverse(x => { if (x.isMesh) { x.castShadow = da; x.receiveShadow = da; } }); return o; };

  /* Particule: un singur sistem, refolosit. */
  w.scantei = (max = 260, { marime = .5, tex: t, aditiv = true } = {}) => {
    const geo = new T.BufferGeometry(), P = new Float32Array(max * 3), C = new Float32Array(max * 3), S = new Float32Array(max), V = Array.from({ length: max }, () => ({ t: 0 })), c = new T.Color(); let urm = 0; geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('color', new T.BufferAttribute(C, 3)); geo.setAttribute('marime', new T.BufferAttribute(S, 1));
    const m = new T.PointsMaterial({ size: marime, map: t ?? w.panza(64, 64, g => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, '#fff'); d.addColorStop(.35, '#ffffffb0'); d.addColorStop(1, '#fff0'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); }), vertexColors: true, ...AER, blending: aditiv ? T.AdditiveBlending : T.NormalBlending }); m.onBeforeCompile = s => { s.vertexShader = 'attribute float marime;\n' + s.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * marime;'); };
    const p = new T.Points(geo, m); p.frustumCulled = false; w.scena.add(p); w.pastreaza(geo, m);
    p.arunca = (x, y, z, n, { culori = ['#fff'], viteza = 4, viata = .8, g = -6, m: mm = 1, dir = [0, 0, 0] } = {}) => { for (let i = 0; i < n; i++) { const k = urm = (urm + 1) % max, q = V[k], a = Math.random() * 6.283, u = Math.acos(2 * Math.random() - 1), v = viteza * (.4 + Math.random() * .6); q.t = q.v = viata * (.6 + Math.random() * .4); q.m = mm * (.6 + Math.random() * .7); q.g = g; q.d = [Math.sin(u) * Math.cos(a) * v + dir[0], Math.cos(u) * v + dir[1], Math.sin(u) * Math.sin(a) * v + dir[2]]; P.set([x, y, z], k * 3); c.set(culori[i % culori.length]); C.set([c.r, c.g, c.b], k * 3); } };
    p.pas = dt => { for (let i = 0; i < max; i++) { const q = V[i]; if (q.t <= 0) { S[i] = 0; continue; } q.t -= dt; q.d[1] += q.g * dt; for (let j = 0; j < 3; j++) P[i * 3 + j] += q.d[j] * dt; S[i] = Math.max(0, q.t / q.v) * q.m; } geo.attributes.position.needsUpdate = geo.attributes.marime.needsUpdate = geo.attributes.color.needsUpdate = true; }; return p;
  };
  /* Umbră rotundă, ieftină, sub personaje. */
  w.pata = (raza = .6, alfa = .5) => { const t = w.panza(64, 64, g => { const d = g.createRadialGradient(32, 32, 2, 32, 32, 32); d.addColorStop(0, `rgba(0,0,0,${alfa})`); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); }), m = new T.Mesh(w.pastreaza(new T.PlaneGeometry(raza * 2, raza * 2).rotateX(-Math.PI / 2)), w.pastreaza(new T.MeshBasicMaterial({ map: t, ...AER, polygonOffset: true, polygonOffsetFactor: -2 }))); m.renderOrder = 1; w.scena.add(m); return m; };

  /* --- comenzi --- */
  w.deget = { x: 0, y: 0, jos: false, dx: 0, dy: 0 }; let sx = 0, sy = 0, facut = false, ts = 0; const el = r.domElement, dg = w.deget, n = e => { dg.x = e.clientX / w.L * 2 - 1; dg.y = 1 - e.clientY / w.H * 2; };
  const ev = { pointerdown: e => { el.setPointerCapture?.(e.pointerId); n(e); sx = e.clientX; sy = e.clientY; dg.dx = dg.dy = 0; dg.jos = true; facut = false; ts = performance.now(); w.apasat?.(dg); }, pointermove: e => { const ox = dg.x, oy = dg.y; n(e); if (dg.jos) { dg.dx = (e.clientX - sx) / w.L; dg.dy = (e.clientY - sy) / w.H; w.tras?.(dg.x - ox, dg.y - oy); const a = e.clientX - sx, b = e.clientY - sy, prag = 26; if (!facut && Math.max(Math.abs(a), Math.abs(b)) > prag) { facut = !!w.gest; w.gest?.(Math.abs(a) > Math.abs(b) ? a > 0 ? 'dreapta' : 'stanga' : b > 0 ? 'jos' : 'sus'); /* poți lega mai multe gesturi fără să ridici degetul */ sx = e.clientX; sy = e.clientY; facut = false; } } else w.misca?.(dg); }, pointerup: e => { n(e); dg.jos = false; w.ridicat?.(dg); if (!facut && performance.now() - ts < 260 && Math.hypot(e.clientX - sx, e.clientY - sy) < 14) w.atins?.(dg); }, pointercancel: () => { dg.jos = false; w.ridicat?.(dg); } }; for (const k in ev) el.addEventListener(k, ev[k]);
  w.taste = new Set(); const G = { ArrowLeft: 'stanga', KeyA: 'stanga', ArrowRight: 'dreapta', KeyD: 'dreapta', ArrowUp: 'sus', KeyW: 'sus', ArrowDown: 'jos', KeyS: 'jos' }, taste = e => { if (e.type === 'keyup') { w.taste.delete(G[e.code] ?? e.code); w.tastaSus?.(e.code); return; } if (e.repeat) return; w.taste.add(G[e.code] ?? e.code); if (G[e.code]) w.gest?.(G[e.code]); w.tasta?.(e.code); if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); }; addEventListener('keydown', taste); addEventListener('keyup', taste); const golire = () => w.taste.clear(); addEventListener('blur', golire);

  /* --- bucla --- */
  w.porneste = pas => {
    r.compile?.(w.scena, w.cam); const cadru = t => {
      if (w.oprit) return; id = requestAnimationFrame(cadru); const brut = t - t0 || 16; t0 = t; if (document.hidden) return; const dt = Math.min(.05, brut / 1000); w.ceas += dt;
      try { pas(dt, w.ceas); r.render(w.scena, w.cam); erori = 0; } catch (e) { if (!erori++) console.error(e); }
      /* Dacă telefonul nu ține pasul, întâi scade rezoluția, apoi dispar umbrele. */
      if (brut < 250 && ++stabil > 60) { mediu += (brut - mediu) * .04; if (mediu > 24 && ales !== 'inalta') { if (dpr > .8) { dpr = Math.max(.8, dpr - .22); masoara(); } else if (r.shadowMap.enabled) { r.shadowMap.enabled = false; w.scena.traverse(x => { if (x.material) [x.material].flat().forEach(m => { m.needsUpdate = true; }); }); } mediu = 16; stabil = 0; } }
    }; id = requestAnimationFrame(cadru);
  };
  w.opreste = () => { w.oprit = true; cancelAnimationFrame(id); ob.disconnect(); removeEventListener('keydown', taste); removeEventListener('keyup', taste); removeEventListener('blur', golire); w.laOprire?.(); for (const q of resurse) { q.image?.close?.(); q.dispose?.(); } resurse.clear(); r.dispose(); r.forceContextLoss(); r.domElement.remove(); };
  /* Scris scurt peste joc, care dispare singur. */
  w.striga = (text, clasa = '') => { gazda.strat.querySelector('.striga')?.remove(); const d = h('div.striga' + (clasa && '.' + clasa), text); gazda.strat.append(d); setTimeout(() => d.remove(), 1300); }; w.stat = () => ({ dpr, comenzi: r.info.render.calls, triunghiuri: r.info.render.triangles, texturi: r.info.memory.textures, ms: Math.round(mediu) }); if (location.hostname === '127.0.0.1') window.__lume = w; return w;
}
/* Un personaj cu schelet: personaj.joaca('fuge') trece lin la altă mișcare. */
export function personaj(radacina, miscari) {
  const mix = new T.AnimationMixer(radacina), a = {}; let acum; for (const c of miscari) a[c.name] = mix.clipAction(c);
  return { radacina, mix, a, get nume() { return acum?.getClip().name; }, joaca(n, { trece = .14, iute = 1, odata = false, deLa = 0 } = {}) { const q = a[n]; if (!q) return; q.timeScale = iute; if (acum === q && !odata) return q; q.reset(); q.time = deLa; q.timeScale = iute; q.setLoop(odata ? T.LoopOnce : T.LoopRepeat, Infinity); q.clampWhenFinished = odata; q.enabled = true; q.setEffectiveWeight(1); if (acum && acum !== q) acum.crossFadeTo(q, trece, false); q.play(); acum = q; return q; }, pas: dt => mix.update(dt) };
}
