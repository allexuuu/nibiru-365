/* Ce se vede în jurul pistei în fiecare lume. Fiecare funcție lucrează pe „șantierul” ei și se oprește din când în când (yield). */
import { T } from '../../nucleu/lume3d.js';
import { dupa, inLoc } from '../../nucleu/insertii.js';
import { TUR, amesteca, lin, relief } from './unelte.js';
import { LINIE } from './traseu.js';
import { multime, BECURI } from './materiale.js';
const v = new T.Vector3(), q = new T.Quaternion(), unu = new T.Vector3(1, 1, 1), B = BECURI;

/* Terenul din Deșert și de pe Lună: dealuri care nu urcă niciodată peste pistă. Întoarce funcția înălțimii. */
function* sol(S, samanta, nisip) {
  const { tr, A, M, zar } = S, zgomot = relief(samanta), P = tr.poz, n = tr.n, cutie = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
  for (let i = 0; i < n; i += 20) { cutie.x0 = Math.min(cutie.x0, P[i * 3]); cutie.x1 = Math.max(cutie.x1, P[i * 3]); cutie.z0 = Math.min(cutie.z0, P[i * 3 + 2]); cutie.z1 = Math.max(cutie.z1, P[i * 3 + 2]); }
  cutie.x0 -= 620; cutie.z0 -= 620; cutie.x1 += 620; cutie.z1 += 620;
  /* pătrate de 40 m în care știm ce bucăți de pistă trec, ca să aflăm repede cât e de aproape */
  const PATRAT = 40, vecini = new Map(), cheie = (i, j) => i * 4096 + j, cell = x => Math.floor(x / PATRAT);
  for (let i = 0; i < n; i += 6) { const k = cheie(cell(P[i * 3]), cell(P[i * 3 + 2])); (vecini.get(k) ?? vecini.set(k, []).get(k)).push(i * 3); }
  const cratere = nisip ? [] : Array.from({ length: 70 }, () => ({ x: amesteca(cutie.x0, cutie.x1, zar()), z: amesteca(cutie.z0, cutie.z1, zar()), r: 18 + zar() ** 2 * 80 }));
  const inalt = (x, z) => {
    let d = 1e4, tavan = 1e4; const ci = cell(x), cj = cell(z);
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const i of vecini.get(cheie(ci + a, cj + b)) ?? []) { const l = Math.hypot(P[i] - x, P[i + 2] - z); if (l < d) d = l; if (l < 32) tavan = Math.min(tavan, P[i + 1]); }
    let y = nisip ? Math.abs(zgomot(x * .006, z * .011) - .47) * 46 - 4 + zgomot(x * .03, z * .03, 2) * 3 : zgomot(x * .01, z * .01) * 22 - 8;
    y += lin((d - 90) / 260) * zgomot(x * .0035 + 9, z * .0035) ** 2 * (nisip ? 210 : 150);
    for (const c of cratere) { const k = Math.hypot(x - c.x, z - c.z) / c.r; if (k < 1.5) y += c.r * .2 * (k < 1 ? k * k - .85 : .15 * (1 - lin((k - 1) * 2))); }
    return Math.min(y, tavan - 9);
  };
  const pas = A.d(11, 20), nx = Math.ceil((cutie.x1 - cutie.x0) / pas), nz = Math.ceil((cutie.z1 - cutie.z0) / pas), geo = new T.PlaneGeometry(nx * pas, nz * pas, nx, nz).rotateX(-Math.PI / 2).translate((cutie.x0 + cutie.x1) / 2, 0, (cutie.z0 + cutie.z1) / 2), p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { p.setY(i, inalt(p.getX(i), p.getZ(i))); uv.setXY(i, p.getX(i) / 16, p.getZ(i) / 16); if (i % 1500 === 0) yield; }
  geo.computeVertexNormals(); const m = new T.Mesh(geo, nisip ? M.solNisip() : M.solLuna()); m.receiveShadow = true; S.grup.add(m); yield;
  /* stâlpii care țin pista, acolo unde nu stă cu capul în jos */
  const stalpi = [];
  for (let s = 20; s < tr.lung - 10; s += 32) if (tr.sus[s * 3 + 1] >= .72 && !tr.rast[s]) for (const x of [-LINIE * .95, LINIE * .95]) { tr.punct(s, x, -1.2, v); const jos = inalt(v.x, v.z) - 3, h = v.y - jos; if (h > 2) stalpi.push(new T.Matrix4().compose(new T.Vector3(v.x, jos + h / 2, v.z), q.identity(), new T.Vector3(1, h, 1))); }
  S.grup.add(multime(A, { geo: new T.CylinderGeometry(.42, .55, 1, 14), mat: S.spate }, stalpi, true)); yield;
  return inalt;
}
/* Așază this.p pe pământ și verifică din nou distanța până la pistă. */
const peSol = (S, inalt, ridicat, raza, pas = 4) => { S.p.y = inalt(S.p.x, S.p.z) + ridicat; return S.liber(raza, pas); };

function* desert(S, samanta) {
  const { A, M, zar } = S, inalt = yield* sol(S, samanta, true);
  for (const f of M.faleze) { f.mat.color.set(0xf0c0a8); S.imprastie(f, A.d(44, 32), () => { const lat = S.parte() * (40 + zar() * 220), m = 38 + zar() * 95; if (S.loc(S.pePista(), lat, 0, m * .5) && peSol(S, inalt, m * .08, m * .5 + 11, 6)) return S.matrice(m, (zar() - .5) * .2, S.unghi(), (zar() - .5) * .2); }, true); yield; }
  const copaci = [[], []];
  for (let i = 0; i < A.d(130, 70); i++) if (S.loc(S.pePista(), S.parte() * (13 + zar() * 70), 0, 2) && peSol(S, inalt, -.3, 14)) copaci[i % 2].push(S.matrice(i % 2 ? 7 + zar() * 5 : 11 + zar() * 8, 0, S.unghi(), (zar() - .5) * .12));
  M.copaci.forEach((c, i) => c.forEach(p => S.grup.add(multime(A, p, copaci[i])))); yield;
  M.bolovan.mat.color.set(0xffc49c); S.imprastie(M.bolovan, A.d(150, 90), () => { if (S.loc(S.pePista(), S.parte() * (12 + zar() * 80), 0, 4) && peSol(S, inalt, .5, Math.sqrt(260))) return S.matrice(4 + zar() ** 2 * 16, 0, S.unghi(), 0); }, true);
  for (let i = 0; i < 4; i++) { const s = 380 + i * 520, lat = i % 2 ? 58 : -58; S.loc(s, lat, 0, 10); const y = inalt(S.p.x, S.p.z) - S.tr.loc(s, v).y; S.statuie(s, lat, y - 14, 62, M.aur, .5); }
  S.planeta('jupiter', 620, [1700, 900, -3600], [-.5, -.1, .6], { rotita: [0, 0, .3] }); S.planeta('venus', 130, [-1300, 1300, -3300], [.6, .35, .6]);
}
function* luna(S, samanta) {
  const { A, M, zar } = S, inalt = yield* sol(S, samanta, false);
  for (const r of M.stanci) { r.mat.color.set(0xd8d6d2); S.imprastie(r, A.d(110, 60), () => { const m = 3 + zar() ** 3 * 42; if (S.loc(S.pePista(), S.parte() * (13 + zar() ** 1.5 * 200), 0, m * .6) && peSol(S, inalt, m * .1, m * .6 + 12)) return S.matrice(m, zar() * .6, S.unghi(), zar() * .6); }, true); yield; }
  S.arcuri(210, [B[3], B[4]]);
  for (let i = 0; i < 4; i++) { const s = 300 + i * 560, lat = i % 2 ? 46 : -46; S.loc(s, lat, 0, 10); const y = inalt(S.p.x, S.p.z) - S.tr.loc(s, v).y; S.statuie(s, lat, y, 46, M.aur, .1); }
  S.planeta('mars', 900, [-1300, 1150, -3300], [.8, .4, .5]); S.planeta('saturn', 300, [2500, 1200, -2600], [.6, .35, .6], { rotita: [.5, 0, -.4], inel: true });
}
function* orbita(S) {
  const { A, M, zar, tr } = S;
  for (const r of M.stanci) { r.mat.color.set(0xa9988f); S.imprastie(r, A.d(95, 55), () => { const m = 2.5 + zar() ** 3 * 46; if (S.loc(S.pePista(), S.parte() * (m + 14 + zar() ** 1.6 * 240), (zar() - .5) * 180, m * .6)) return S.matrice(m); }); yield; }
  for (let i = 0; i < 7; i++) {
    const s = 130 + i * 340, raza = 46 + zar() * 26, lat = (i % 2 ? 1 : -1) * (raza + 34); if (!S.loc(s, lat, 8, raza)) continue;
    const r = S.roata(raza), f = tr.inainte(s, v); r.position.copy(S.p); r.rotation.y = Math.atan2(-f.x, -f.z) + (lat > 0 ? -.75 : .75); yield;
  }
  for (let i = 0; i < 5; i++) { const o = S.statuie(300 + i * 430, i % 2 ? -64 : 64, -22, 74, M.aur, .6); if (!o) continue; const y = o.position.y; S.misca.push(({ dt, t }) => { o.position.y = y + Math.sin(t * .4 + i) * 4; o.rotation.y += dt * .05; }); }
  S.arcuri(160, [B[0], B[1], B[2]]); yield;
  const bila = { geo: new T.SphereGeometry(1, A.d(28, 14), A.d(20, 10)), mat: M.odata('bila', () => new T.MeshStandardMaterial({ metalness: 1, roughness: .12, envMapIntensity: 1.6 })) };
  S.imprastie(bila, A.d(150, 90), () => S.loc(S.pePista(), S.parte() * (12 + zar() * 50), (zar() - .3) * 34, 4) && S.matrice(.8 + zar() * 2.2, 0, 0, 0), false, i => new T.Color(...B[i % 5]));
  S.planeta('jupiter', 820, [2500, 620, 2700], [-.9, .35, .1], { rotita: [0, 0, .25] }); S.planeta('saturn', 900, [-1500, 620, -3300], [.6, .35, .6], { rotita: [.35, 0, .3], inel: true }); S.planeta('mars', 260, [2100, -500, -2600], [.6, .35, .6]);
}
function* apus(S) {
  const { A, M, R, zar, tr } = S;
  /* apa se mută odată cu tine, dar valurile rămân pe loc */
  const unde = M.odata('unde', () => { const t = R.plan.moon_02.n.clone(); t.repeat.set(90, 90); t.needsUpdate = true; return t; }), apa = new T.Mesh(new T.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), M.odata('apa', () => new T.MeshStandardMaterial({ color: 0x4b3f5c, metalness: .96, roughness: .13, normalMap: unde, normalScale: new T.Vector2(.16, .16), envMapIntensity: 1.15 })));
  apa.position.y = -6; apa.receiveShadow = true; S.grup.add(apa); S.misca.push(({ t, cam }) => { apa.position.x = cam.x; apa.position.z = cam.z; unde.offset.set(cam.x / 100, -cam.z / 100 + t * .01); });
  for (const f of M.faleze) {
    f.mat.color.set(0xd9b9a6);
    S.imprastie(f, A.d(60, 44), () => { const m = 40 + zar() * 110, sus = zar() < .45; if (!S.loc(S.pePista(), S.parte() * (45 + zar() * 260), sus ? 20 + zar() * 60 : 0, m * .55)) return; if (!sus) { S.p.y = -8; if (!S.liber(m * .55 + 11, 6)) return; } return S.matrice(m, sus ? Math.PI + (zar() - .5) * .5 : 0, S.unghi(), (zar() - .5) * .3); }, true); yield;
  }
  M.bolovan.mat.color.set(0xd9b9a6); S.imprastie(M.bolovan, A.d(110, 70), () => S.loc(S.pePista(), S.parte() * (14 + zar() * 90), (zar() - .35) * 60, 12) && S.matrice(5 + zar() ** 2 * 20), true);
  const inel = new T.TorusGeometry(1, .13, A.d(20, 8), A.d(90, 44)), uv = inel.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 16, uv.getY(i) * 2);
  const porti = []; for (let s = 220; s < tr.lung - 240; s += 230) porti.push(new T.Matrix4().compose(tr.punct(s, 0, 3, v), tr.intoarcere(s, q), new T.Vector3(17, 17, 17))); S.grup.add(multime(A, { geo: inel, mat: M.beton }, porti, true)); yield;
  const piatra = M.odata('piatra', () => new T.MeshStandardMaterial({ color: 0xcdb9a4, roughness: .7 })), oglinda = M.odata('oglinda', () => new T.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .03, envMapIntensity: 1.2 }));
  for (let i = 0; i < 4; i++) S.statuie(330 + i * 540, i % 2 ? -62 : 62, -44, 88, piatra, .25);
  for (let i = 0; i < 9; i++) if (S.loc(150 + i * 250, S.parte() * (36 + zar() * 30), 8 + zar() * 26, 13)) { const b = new T.Mesh(new T.SphereGeometry(6 + zar() * 8, A.d(64, 28), A.d(48, 20)), oglinda); b.position.copy(S.p); S.grup.add(b); }
}
function* tunel(S) {
  const { A, M, zar, tr } = S, JUR = A.d(40, 24), FELIE = 90, LUNG = A.d(30, 18);
  const perete = M.odata('perete', () => {
    const m = M.suprafata('blue_metal_plate', { side: T.DoubleSide, color: 0xcbb8e6, envMapIntensity: .85 });
    /* trei perechi de linii de neon care se răsucesc pe perete */
    m.onBeforeCompile = s => {
      s.uniforms.ceas = M.ceas; s.uniforms.ritm = M.ritm;
      s.vertexShader = dupa(s.vertexShader, { common: 'attribute vec2 pePerete; varying vec2 vPerete;', begin_vertex: 'vPerete = pePerete;' });
      s.fragmentShader = inLoc(dupa(s.fragmentShader, { common: 'varying vec2 vPerete; uniform float ceas, ritm;' }), { emissivemap_fragment: `
        float unghi = vPerete.x * 6.2831853, metru = vPerete.y, linii = 0.;
        for (int i = 0; i < 3; i++) { float k = float(i); linii += smoothstep(.018, 0., abs(sin(unghi * (3. + k) + metru * .035 * (1. + k) + (k - 1.) * ceas * .9))) * (1.2 - .3 * k); }
        vec3 neon = .5 + .5 * cos(6.283 * (metru * .0016 + vec3(0., .33, .62)) + ceas * .5);
        totalEmissiveRadiance += neon * linii * (1.1 + ritm * 2.2) + neon.zxy * smoothstep(.9992, 1., sin(metru * .07 + ceas * 4.)) * 2.2;` });
    };
    m.customProgramCacheKey = () => 'co-perete'; return m;
  });
  const ax = new T.Vector3();
  for (let a = 0; a < tr.lung; a += FELIE) {
    const poz = [], nor = [], uv = [], pe = [], idx = [];
    for (let i = 0; i <= LUNG; i++) {
      const s = Math.min(tr.lung, a + FELIE * i / LUNG), raza = 17 + lin((s - tr.lung + 200) / 90) * 9; tr.punct(s, 0, 2, ax);
      for (let j = 0; j <= JUR; j++) { const u = j / JUR * TUR; tr.punct(s, Math.cos(u) * raza, 2 + Math.sin(u) * raza, v); poz.push(v.x, v.y, v.z); v.subVectors(ax, v).normalize(); nor.push(v.x, v.y, v.z); uv.push(s / 12, j / JUR * 9); pe.push(j / JUR, s); }
    }
    for (let i = 0; i < LUNG; i++) for (let j = 0; j < JUR; j++) { const k = i * (JUR + 1) + j, d = k + JUR + 1; idx.push(k, k + 1, d, k + 1, d + 1, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(poz, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('pePerete', new T.Float32BufferAttribute(pe, 2)); g.setIndex(idx); S.grup.add(new T.Mesh(g, perete)); yield;
  }
  const cercuri = []; for (let s = 20; s < tr.lung - 210; s += 24) cercuri.push(new T.Matrix4().compose(tr.punct(s, 0, 2, v), tr.intoarcere(s, q), unu));
  const cerc = new T.TorusGeometry(16.85, .75, A.d(10, 5), A.d(72, 36)), cu = cerc.attributes.uv; for (let i = 0; i < cu.count; i++) cu.setXY(i, cu.getX(i) * 26, cu.getY(i) * 1.5);
  S.grup.add(multime(A, { geo: cerc, mat: M.odata('rugina', () => M.suprafata('rusty_metal_02', { color: 0x8a7a80 })) }, cercuri)); S.arcuri(64, [B[1], B[4], B[3]], 11.5);
  const cioburi = { geo: new T.IcosahedronGeometry(1, A.d(5, 2)), mat: M.odata('ciob', () => new T.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: .04, envMapIntensity: 1.6 })) };
  S.imprastie(cioburi, 120, () => { const u = zar() * TUR, r = 10 + zar() * 5; tr.punct(zar() * (tr.lung - 200), Math.cos(u) * r, 2 + Math.sin(u) * r, S.p); return S.matrice(.3 + zar() * .9); });
}
export const DECOR = { orbita, desert, luna, apus, tunel };
