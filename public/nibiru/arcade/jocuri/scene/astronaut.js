/* Astronautul NIBIRU vine ca o statuie. Aici primește schelet (9 oase), greutăți pe oase după poziție și mișcări scrise din formule. */
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
/* [os, osul de care ține, x, y, z] în spațiul modelului */
const OASE = [['bazin', -1, 0, -.06, -.04], ['spate', 0, 0, 0, -.04], ['cap', 1, 0, .25, -.03], ['coapsaS', 0, .095, -.06, -.04], ['gambaS', 3, .105, -.27, -.04], ['talpaS', 4, .115, -.42, -.07], ['coapsaD', 0, -.095, -.06, -.04], ['gambaD', 6, -.105, -.27, -.04], ['talpaD', 7, -.115, -.42, -.07]];
const lin = T.MathUtils.smoothstep;

/* Cât ține fiecare os de un punct: picioarele sub brâu, capul peste umeri, restul trunchiul; între ele se trece lin. */
function tinutDe(x, y) {
  const picior = 1 - lin(y, -.125, -.045), trunchi = lin(y, -.045, .03), cap = Math.abs(x) < .165 || y > .33 ? lin(y, .25, .295) : 0, gamba = 1 - lin(y, -.31, -.23), talpa = 1 - lin(y, -.44, -.395), stanga = lin(x, -.014, .014);
  const unPicior = p => [p * (1 - gamba), p * gamba * (1 - talpa), p * gamba * talpa];
  return [Math.max(0, 1 - trunchi - picior), trunchi * (1 - cap), trunchi * cap, ...unPicior(picior * stanga), ...unPicior(picior * (1 - stanga))];
}
function forma(model) {
  let sursa; model.scene.updateMatrixWorld(true); model.scene.traverse(o => { if (o.isMesh) sursa = o; });
  const { position, uv } = sursa.geometry.attributes, n = position.count, loc = new Float32Array(n * 3), norm = new Float32Array(n * 3), os = new Uint16Array(n * 4), cat = new Float32Array(n * 4), v = new T.Vector3();
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(position, i).applyMatrix4(sursa.matrixWorld).toArray(loc, i * 3); const g = tinutDe(v.x, v.y), tari = g.map((x, k) => [x, k]).sort((a, b) => b[0] - a[0]).slice(0, 4), tot = tari.reduce((s, [x]) => s + x, 0) || 1;
    tari.forEach(([x, k], j) => { os[i * 4 + j] = k; cat[i * 4 + j] = x / tot; });
  }
  /* Normale netede și peste cusăturile texturii: punctele din același loc își adună fețele. */
  const cheie = i => [0, 1, 2].map(k => Math.round(loc[i * 3 + k] * 4000)).join(), chei = Array.from({ length: n }, (_, i) => cheie(i)), suma = new Map(), idx = sursa.geometry.index, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (let f = 0; f < idx.count; f += 3) { const t = [0, 1, 2].map(k => idx.getX(f + k)); a.fromArray(loc, t[0] * 3); b.fromArray(loc, t[1] * 3).sub(a); c.fromArray(loc, t[2] * 3).sub(a); b.cross(c); for (const p of t) { const s = suma.get(chei[p]); s ? s.add(b) : suma.set(chei[p], b.clone()); } }
  suma.forEach(s => s.normalize()); chei.forEach((k, i) => suma.get(k)?.toArray(norm, i * 3));
  const g = new T.BufferGeometry(); for (const [nume, x, d] of [['position', loc, 3], ['normal', norm, 3], ['skinIndex', os, 4], ['skinWeight', cat, 4]]) g.setAttribute(nume, new T.BufferAttribute(x, d));
  return { geo: g.setAttribute('uv', uv).setIndex(idx), poza: sursa.material.map };
}

/* O mișcare: fel(unghi 0…2π) → rotirile oaselor; „sus” ridică bazinul. */
function miscare(nume, durata, fel) {
  const PASI = 24, timpi = [], q = new T.Quaternion(), e = new T.Euler(), rotiri = OASE.map(() => []), bazin = [];
  for (let i = 0; i <= PASI; i++) { const p = fel(i / PASI * Math.PI * 2); timpi.push(durata * i / PASI); OASE.forEach(([os], k) => rotiri[k].push(...q.setFromEuler(e.set(...(p[os] ?? [0, 0, 0]))).toArray())); bazin.push(0, -.06 + (p.sus ?? 0), -.04); }
  return new T.AnimationClip(nume, durata, [...OASE.map(([os], k) => new T.QuaternionKeyframeTrack(os + '.quaternion', timpi, rotiri[k])), new T.VectorKeyframeTrack('bazin.position', timpi, bazin)]);
}
const { sin, cos, max, abs, PI } = Math;
const pas = u => [[-.2 - .8 * sin(u), 0, 0], [.22 + 1.15 * max(0, cos(u)), 0, 0], [.25 * sin(u) - .1, 0, 0]];
const miscari = () => [
  miscare('Idle', 2.6, u => ({ spate: [.02 + .018 * sin(u), .03 * sin(u), 0], cap: [-.02 * sin(u), .1 * sin(u), 0], sus: .004 * sin(u) })),
  miscare('Run', .58, u => { const [cs, gs, ts] = pas(u), [cd, gd, td] = pas(u + PI); return { bazin: [0, -.12 * sin(u), .05 * cos(u)], spate: [.2, .2 * sin(u), -.05 * cos(u)], cap: [-.14, -.1 * sin(u), 0], coapsaS: cs, gambaS: gs, talpaS: ts, coapsaD: cd, gambaD: gd, talpaD: td, sus: .03 * abs(cos(u)) - .015 }; }),
  miscare('Air', .9, u => ({ spate: [.1, 0, 0], cap: [-.1, 0, 0], coapsaS: [-.85 + .06 * sin(u), 0, .08], gambaS: [1, 0, 0], talpaS: [.3, 0, 0], coapsaD: [.3 + .06 * sin(u), 0, -.08], gambaD: [.55, 0, 0], talpaD: [.35, 0, 0] })),
  miscare('Wave', .72, u => { const s = max(0, sin(u)); return { spate: [-.12 * s, .22 * sin(u), .14 * cos(u)], cap: [-.1 * s, 0, -.1 * cos(u)], coapsaS: [-.55 * s, 0, .16 * s], gambaS: [.8 * s, 0, 0], coapsaD: [-.2 * s, 0, -.16 * s], gambaD: [.6 * s, 0, 0], sus: .13 * s }; }),
];
/* Abțibildul NIBIRU de pe minge: un disc așezat pe sferă. */
function abtibild(poza, stralucire) {
  const R = .1035, g = new T.RingGeometry(1e-4, 1, 40, 10), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) * R * .72, y = p.getY(i) * R * .72; p.setXYZ(i, x, y, Math.sqrt(R * R - x * x - y * y)); } g.computeVertexNormals();
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: poza, roughness: .25, emissive: 0xffffff, emissiveMap: poza, emissiveIntensity: stralucire })); m.position.set(-.0046, .1404, .1795); return m;
}
export function astronaut(R) {
  const { geo, poza } = forma(R.modele.astronaut), corp = new T.SkinnedMesh(geo, new T.MeshStandardMaterial({ map: poza, roughness: .5, metalness: .05, emissive: 0xffffff, emissiveMap: poza, emissiveIntensity: .16 })), oase = [], obiect = new T.Group();
  for (const [nume, tata, x, y, z] of OASE) { const b = new T.Bone(), [, , px, py, pz] = OASE[tata] ?? [0, 0, 0, 0, 0]; b.name = nume; b.position.set(x - px, y - py, z - pz); (oase[tata] ?? corp).add(b); oase.push(b); }
  corp.updateMatrixWorld(true); corp.bind(new T.Skeleton(oase)); obiect.add(corp); oase[1].add(abtibild(R.poze.abtibild, .25)); return { obiect, miscari: miscari() };
}
