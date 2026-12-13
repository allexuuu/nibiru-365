/* Străzile cartierului: asfalt, trotuare, blocuri, curți, garduri, stâlpi, gropi, mașini parcate și tot ce zace pe margine. */
import { T } from '../../nucleu/lume3d.js';
import { JUM, PIESA, BLOC_Z, STRAZI, VOPSELE, MASINI, BENZI, intre, unul, sansa, strange } from './date.js';
import { Zidar } from './zidar.js';
import { bloc } from './blocuri.js';
import { casa } from './casa.js';
import { rufe, tevi, manunchi, smocUscat } from './obiecte.js';
const PI2 = Math.PI / 2, CULORI = VOPSELE.map(c => new T.Color(c)), PARCATE = [...Object.keys(MASINI), 'logan', 'logan', 'dacia1310'], COPACI = { small: 5.14, a: 10.27, b: 12.03 };
/* bucăți din planșa cu pete: fisuri, pete de ulei, capac de canal, gunoi la bordură */
const colt = (x, y, w, h, u0, v0) => [(x + u0) / 2, (y + v0) / 2, (x + w + u0) / 2, (y + h + v0) / 2], PATA = { fisuri: [[0, 0, 1, .24], [0, .27, 1, .23], [0, .505, 1, .215], [0, .74, .5, .25], [.5, .74, .5, .25]].map(p => colt(...p, 0, 0)), ulei: [[.08, .04, .4, .4], [.52, .01, .45, .44], [.08, .52, .42, .46], [.55, .57, .4, .35]].map(p => colt(...p, 1, 0)), capac: colt(.01, .015, .98, .975, 0, 1), rigola: [.75, .505, .998, .995] };

export function cartier(R, A, M, copii) {
  const L = R.lib; M.lemnUsa = new T.MeshStandardMaterial({ map: R.poza.lemn_c, normalMap: R.poza.lemn_n, roughness: .85, color: '#b58a66' }); M.bambus = { ...M.lemnCasa, c: [.27, .38, .09], rm: [.5, 0] };
  const [teavaJos, teavaSus] = tevi(M), F = (n, p, departe, o) => copii.fel(n, p, { departe: A.d(...departe), ...o });
  F('teava_jos', teavaJos, [400, 200]); F('teava_sus', teavaSus, [400, 200]); F('rufe', rufe(M), [300, 160]); F('tomberoane', L.tomberoane, [260, 140]); F('moneda_ro', L.moneda_ro, [160, 80]); F('portal', L.portal, [400, 300]);
  for (const n of ['tomberon', 'container', 'caine', 'gunoi', 'canapea', 'tv', 'masuta']) F(n, L[n], n === 'container' ? [260, 110] : [160, 60]); for (const n in MASINI) F('auto_' + n, L['auto_' + n], [320, 130]);
  for (const n in L) if (n.startsWith('p_')) F(n, L[n], n === 'p_garage' ? [300, 130] : n === 'p_bush' ? [170, 60] : [150, 55]); for (const n in COPACI) F('copac_' + n, L['copac_' + n], [420, 170], A.usor ? {} : { aproape: L['des_' + n], pana: A.d(42, 20) });
  F('umbra_masina', [{ geo: new T.PlaneGeometry(2.5, 5.1).rotateX(-PI2), mat: M.umbraMasina }], [140, 60], { umbra: false, primeste: false }); const geoIarba = manunchi(), geoSmoc = smocUscat();

  /* ce loc e deja luat, ca blocurile unei străzi să nu cadă peste altă stradă */
  let ocupate = [], strada = 0;
  const dreptunghi = (b, x1, x2, s1, s2) => { const p = b.punct(x1, s1), q = b.punct(x2, s2); return [Math.min(p.x, q.x), Math.min(p.z, q.z), Math.max(p.x, q.x), Math.max(p.z, q.z)]; }, ocupa = r => { ocupate.push(r); if (ocupate.length > 160) ocupate.splice(0, 20); }, ia = r => !ocupate.some(o => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]) && (ocupa(r), true);

  function groapa(z, b, s0) {
    const a = s0 + 4.1, c = s0 + 7.9, H = 3.2, m = -(a + c) / 2, mal = (x1, s1, x2, s2, u) => z.zid(M.groapa, x1, -s1, x2, -s2, -H, .01, 0, u, 0, H / 3);
    z.podea(M.asfalt, -JUM, -s0 - PIESA, JUM, -c, .012, 5); z.podea(M.asfalt, -JUM, -a, JUM, -s0, .012, 5); mal(JUM, a, -JUM, a, 2.4); mal(-JUM, c, JUM, c, 2.4); mal(-JUM, a, -JUM, c, 1.27); mal(JUM, c, JUM, a, 1.27); z.podea(M.fund, -JUM - 3, -c, JUM + 3, -a, -H, 2); z.teava(M.teava, [[-JUM - 1, .45 - H, m - .4], [JUM + 1, .45 - H, m - .4]], .42, 14);
    for (let i = 0; i < 7; i++) z.cutie(M.beton, intre(.2, .5), intre(.15, .3), intre(.2, .5), intre(-JUM, JUM), .1 - H, -intre(a + .3, c - .3), intre(0, 3), 1); for (const p of [-1, 1]) { z.cutie(M.groapa, 1.8, .7, 3, p * (JUM + 1.3), .35, m); for (const s of [a - .3, c + .3]) z.cutie(M.rosu, .06, 1, .06, p * (JUM + .3), .5, -s); } b.goluri.push([a, c]);
  }
  function gard(z, m, x1, z1, x2, z2) { const l = Math.hypot(x2 - x1, z2 - z1), rot = Math.atan2(x2 - x1, z2 - z1), pas = A.d(.14, .2); for (const y of [1.05, .15]) z.cutie(m, .04, .04, l, (x1 + x2) / 2, y, (z1 + z2) / 2, rot); for (let d = 0; d <= l; d += pas) z.cutie(m, .018, 1.05, .018, x1 + (x2 - x1) * d / l, .525, z1 + (z2 - z1) * d / l); }
  /* aleile de la intrări și gărduțele dintre ele */
  function inFata(z, parte, x, s1, s2, usi, poteci) {
    const m = unul(M.garduri), h = parte * (JUM + 2.6), capete = [s1 - 1, ...usi.sort((a, b) => a - b), s2 + 1]; for (const u of usi) { z.cutie(M.beton, Math.abs(x - h), .08, 1.7, (x + h) / 2, .04, -u); poteci.push([Math.min(x, h) - .1, Math.max(x, h) + .1, u - 1, u + 1]); }
    for (let i = 1; i < capete.length; i++) { const a = -capete[i - 1] - 1.6, b = 1.6 - capete[i]; if (a - b < 4 || sansa(.35)) continue; const y = parte * Math.max(6.6, Math.abs(x) - intre(2, 3.2)), w = x - parte * .2; gard(z, m, y, a, y, b); for (const c of [a, b]) gard(z, m, w, c, y, c); }
  }
  const cabluri = (z, x1, z1, x2, z2, y, n) => { const sag = 4 * (.02 * Math.hypot(x2 - x1, z2 - z1) + .25); for (let i = 0; i < n; i++) z.teava(M.cablu, Array.from({ length: 9 }, (_, k) => { const t = k / 8; return [x1 + (x2 - x1) * t, y - .35 * i - sag * t * (1 - t), z1 + (z2 - z1) * t + .05 * i]; }), .012, 3); };
  const stalp = (z, x, s, p) => { z.cutie(M.stalp, .26, 9, .2, x, 4.5, -s); z.cutie(M.stalp, .3, .2, .3, x, 8.9, -s); z.teava(M.lampa, [[0, 8.2], [.16, 8.52], [.5, 8.9], [1.4, 9]].map(([d, y]) => [x - p * d, y, -s]), .045, 5); z.cutie(M.lampa, .55, .16, .26, x - p * 1.55, 8.95, -s); };

  function* blocuri(z, b, p, cot, poteci) {
    const n = b.lung, gata = p === cot ? n - 8 : cot ? n + 2 * JUM + 4 : n + 6; let s = b.prima ? -6 : intre(-4, 6);
    while (s < gata - 10) {
      const x = p * intre(9.6, 11.5); let w = 11, l = 11; if (sansa(.7)) { const k = Math.min(16.4 * unul([2, 3, 3, 4]), gata - s); if (k < 24.6) break; l = Math.floor(k / 16.4) * 16.4; } else { w = Math.min(16.4 * unul([1.6, 2]), 30); if (s + l > gata) break; }
      const x1 = p > 0 ? x : x - w; if (ia(dreptunghi(b, x1, x1 + w, s, s + l))) { const r = bloc(z, M, x1, x1 + w, s, s + l, 14.3, p > 0 ? 3 : 1); if (r.lung) inFata(z, p, x, s, s + l, r.usi, poteci); yield; } s += l + intre(3.5, 9);
    }
    for (let i = 0; i < 5; i++) { const inalt = sansa(.35) ? 30 : 14.3, l = 16.4 * unul([2, 3]), s1 = intre(-20, n), x = p * intre(25, p === cot ? 33 : 40), x1 = p > 0 ? x : x - 11; if (ia(dreptunghi(b, x1 - 2, x1 + 13, s1 - 2, s1 + l + 2))) { bloc(z, M, x1, x1 + 11, s1, s1 + l, inalt, -1, true); yield; } }
  }
  function curti(z, b, t, p, cot) {
    const rot = -p * PI2, pune = (n, x, s, r = intre(0, 6.28), k = 1) => t.pune(b, 'p_' + n, x, s, r, k);
    for (let i = 0; i < 7; i++) {
      const fel = unul(['garaje', 'garaje', 'joaca', 'parc']), gar = fel === 'garaje', s = intre(-6, b.lung - 6), f = intre(13, p === cot ? 30 : 40), x = p * f, lat = gar ? 6.2 : 11, n = Math.floor(intre(3, 8)), l = gar ? n * 2.95 : 12, loc = gar ? 2 : 1, x1 = Math.min(x, x + p * lat), x2 = x1 + lat, X = k => p * (f + 11 * k), S = k => s + 12 * k; if (!ia(dreptunghi(b, x1 - 1, x2 + 1, s - loc, s + l + loc))) continue;
      if (gar) { z.podea(M.asfalt, x1 - (p > 0 ? 3.4 : .2), -s - l - .3, x2 + (p < 0 ? 3.4 : .2), .3 - s, .01, 5); for (let k = 0; k < n; k++) pune('garage', p * (f + 2.9), s + 1.47 + k * 2.95, rot); }
      else if (fel === 'joaca') { z.podea(M.pamant, x1, -s - 12, x2, -s, .01, 3); pune('swing', X(.5), S(.25), intre(-.2, .2)); pune('slide', X(.25), S(.7)); pune('seesaw', X(.75), S(.7)); if (sansa(.7)) pune('climber', X(.5), S(.5)); pune('bench', X(.06), S(.5), rot + Math.PI); }
      else { for (let k = 0; k < 6; k++) pune('bush', X(intre(.1, .9)), S(intre(.1, .9)), undefined, intre(.8, 1.4)); pune('bench', X(.1), S(.4), rot + Math.PI); pune('trashcan', X(.1), S(.55), rot + Math.PI); }
    }
  }
  function decor(b, t, cot) {
    for (const p of [-1, 1]) {
      const G = p === cot ? b.lung - 8 : b.lung, rot = -p * PI2, pune = (n, x, s, r = intre(0, 6.28), k = 1, y = 0) => t.pune(b, n, p * (JUM + x), s, r, k, y);
      for (let s = b.prima ? -10 : 0; s < G; s += intre(5, 11)) if (sansa(.33)) { const h = intre(7, 12.5), n = h < 8 ? 'small' : sansa(.55) ? 'a' : 'b'; pune('copac_' + n, intre(2.9, 4.2), s, undefined, strange(h / COPACI[n], .75, 1.3), -.1); }
      for (let s = b.prima ? 2 : intre(2, 8); s < G - 4; s += intre(5.5, 14)) { if (sansa(.5)) continue; const n = unul(PARCATE), x = p * (JUM + 1.55), r = (p > 0 ? 0 : Math.PI) + intre(-.05, .05), k = n === 'ducato' ? 1.2 : 1; t.pune(b, 'auto_' + n, x, s, r, 1, .16, unul(CULORI)); t.pune(b, 'umbra_masina', x, s, r, k * .95, .158, undefined, k * .9); }
      if (sansa(.7)) { const s = intre(4, G - 6); for (let i = unul([2, 3, 4]); i-- > 0;) pune('tomberon', 2.9, s + i * .8, intre(-.3, .3) + rot); } if (sansa(.35)) pune('container', 4.4, intre(6, G - 6), PI2 + intre(-.2, .2)); if (sansa(.5)) pune('gunoi', intre(3, 4.5), intre(4, G - 4)); if (sansa(.45)) pune('caine', intre(1, 2.2), intre(6, G - 6), undefined, 1, .16);
      for (let s = intre(0, 6); s < G - 2; s += intre(4, 9)) if (sansa(.55)) pune('p_bush', intre(3.3, 5.4), s, undefined, intre(.6, 1.15)); if (sansa(.55)) { const s = intre(4, G - 6); pune('p_bench', 3.05, s, rot + intre(-.06, .06)); if (sansa(.6)) pune('p_trashcan', 3, s + 1.5, rot); } if (sansa(.3)) pune('p_hydrant', 2.85, intre(3, G - 3)); if (sansa(.45)) pune('p_utilbox', 5.5, intre(3, G - 3), rot); if (sansa(.2)) pune('p_bike', 5.1, intre(4, G - 4), intre(-.2, .2));
      const s = intre(4, G - 6); for (let i = unul([0, 1, 2, 3]); i-- > 0;) pune(unul(['p_trashbag', 'p_trashbag', 'p_cardboard', 'p_tyre']), intre(3.2, 4.6), s + intre(-1.5, 1.5), undefined, intre(.8, 1)); for (let i = 0; i < 2; i++) if (sansa(.6)) { const q = b.punct(p * (JUM + intre(3, 4.6)), intre(5, G - 5)); b.oameni.push({ x: q.x, y: 0, z: q.z, rot: rot - b.h * PI2, fel: Math.floor(intre(0, 9)) }); }
    }
  }
  function pete(z, s1, s2) {
    const pune = (x, s, rot, w, l, u, k, y = .02) => { const c = Math.cos(rot), n = Math.sin(rot), P = (a, b) => [x + c * w * a - n * l * b, y, -(s + n * w * a + c * l * b)]; z.patru(M.pete, P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]], k); };
    for (let s = s1 + intre(0, 5); s < s2 - 1; s += intre(3.5, 10)) { const x = intre(-.85, .85) * JUM; if (sansa(.22)) { const r = intre(.35, .85); pune(x, s, intre(0, 6.28), r, r, unul(PATA.ulei), [.62, .6, .56]); } else { const i = Math.floor(Math.random() * 5), l = i < 3 ? intre(1.2, 2.6) : intre(.7, 1.4), k = intre(.5, .72); pune(x, s, sansa(.5) ? PI2 : -PI2, l, l * (i < 3 ? .25 : .5), PATA.fisuri[i], [k, k * .98, k * .95]); } }
    for (let s = s1 + intre(4, 14); s < s2 - 2; s += intre(16, 34)) { const r = intre(.36, .4); pune(intre(-.5, .5) * JUM, s, intre(0, 6.28), r, r, PATA.capac, [.78, .76, .74], .024); }
    for (const p of [-1, 1]) for (let s = s1 + intre(0, 4); s < s2 - 4; s += intre(4, 12)) if (sansa(.65)) { const l = intre(1, 2.2), k = intre(.42, .6); pune(p * (JUM - .33), s + l, p > 0 ? 0 : Math.PI, .31, l, PATA.rigola, [k, k * .88, k * .74], .022); }
  }
  /* iarba: mănunchiuri dese pe cele două fâșii de lângă trotuar, plus smocuri uscate */
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), v1 = new T.Vector3(), v2 = new T.Vector3(), SUS = new T.Vector3(0, 1, 0), cul = new T.Color();
  function verdeata(b, cot, poteci) {
    const l = [], PAS = A.d(.58, A.usor ? 1.05 : .82), s0 = b.prima ? -12 : 0, plasa = (geo, mat, locuri, unde) => { if (!locuri.length) return; const g = new T.InstancedMesh(geo, mat, locuri.length); g.receiveShadow = true; g.faraAdanc = true; g.alMeuDoarCopii = true; locuri.forEach((p, i) => unde(g, p, i)); g.computeBoundingSphere(); b.g.add(g); }, asaza = (x, s, rot, kx, ky) => m4.compose(v1.set(x, 0, -s), q4.setFromAxisAngle(SUS, rot), v2.set(kx, ky, kx));
    for (const parte of [-1, 1]) { const x0 = parte > 0 ? JUM + 2.7 : -JUM - 5.9, s1 = parte === cot ? b.lung - 4 : b.lung; for (let x = x0 + PAS / 2; x < x0 + 3.2; x += PAS) for (let y = s0 + PAS / 2; y < s1; y += PAS) { const X = x + intre(-.4, .4) * PAS, Y = y + intre(-.4, .4) * PAS; if (!poteci.some(r => X > r[0] && X < r[1] && Y > r[2] && Y < r[3]) && sansa(.775 + .225 * Math.sin(X * .31 + Y * .17) * Math.sin(Y * .23 - X * .11))) l.push([X, Y]); } }
    plasa(geoIarba, M.iarba, l, (g, [x, y], i) => { const k = intre(.6, 1.35) * A.d(1, 1.25), uscat = Math.max(0, Math.random() - .8) * 2.6, v = intre(.78, 1.18); g.setMatrixAt(i, asaza(x, y, intre(0, 6.28), k, k * intre(.8, 1.3))); g.setColorAt(i, cul.setRGB(v * (1 + .55 * uscat), v * (1 - .02 * uscat), v * (1 - .1 * uscat))); });
    const smocuri = []; for (let i = 0; i < 90; i++) { const parte = unul([-1, 1]), x = intre(2.3, 6.2); if (x < 3.4 || x > 4.4 || sansa(.3)) smocuri.push([parte * (JUM + x), intre(-2, b.lung - (parte === cot ? 8 : 0))]); } plasa(geoSmoc, M.uscata, smocuri, (g, [x, y], i) => g.setMatrixAt(i, asaza(x, y, intre(0, 6), intre(.7, 1.4), intre(.35, .95))));
  }
  function incurca(b, t, s) {
    const k = Math.random(), liber = Math.floor(Math.random() * 3), doua = fa => { for (let i = 0; i < 3; i++) if (i !== liber) fa(i); }, bani = (inainte, cate, arc) => t.bani(b, liber, s - inainte, cate, arc);
    if (k < .2) { t.obstacol(b, 'teava_jos', null, s, 'jos'); bani(3.4, 6, 1.35); } else if (k < .36) { t.obstacol(b, 'teava_sus', null, s, 'sus', { jos: 1.62 }); bani(3, 5); } else if (k < .5) { t.obstacol(b, 'rufe', null, s, 'sus', { jos: 1.63 }); bani(3, 5); }
    else if (k < .74) { doua(i => t.obstacol(b, 'auto_logan', i, s, 'plin', { rot: intre(-.12, .12) })); bani(3.4); } else if (k < .88) { doua(i => t.obstacol(b, 'tomberoane', i, s, 'plin', { rot: intre(-.2, .2) })); bani(3.4); } else { doua(i => t.obstacol(b, 'gunoi', i, s, 'jos', { rot: intre(-3, 3) })); bani(3.4, 6, 1.35); }
  }

  return {
    reia() { ocupate = []; strada = Math.floor(Math.random() * STRAZI.length); },
    /* zidește o stradă pe felii: după fiecare „yield” jocul poate desena un cadru */
    *bucata(b, t) {
      const z = new Zidar(), n = b.lung, cot = b.fin === 'dr' ? 1 : b.fin === 'st' ? -1 : 0, capat = cot ? n + 2 * JUM : n, s0 = b.prima ? -14 : 0, poteci = [], nr = strada++ % STRAZI.length; b.strada = STRAZI[nr];
      ocupa(dreptunghi(b, -9.5, 9.5, b.prima ? -14 : -2, capat + 3)); if (b.prima) ocupa(dreptunghi(b, -25, 25, -BLOC_Z - 14, 2.5 - BLOC_Z)); if (cot) ocupa(dreptunghi(b, cot > 0 ? 3 : -130, cot > 0 ? 130 : -3, n + JUM - 9.5, n + JUM + 9.5));
      let dupaGroapa = false; const deLa = b.prima ? 3 : 1; for (let i = 0; i < b.piese; i++) { const s = i * PIESA, joc = i >= deLa && i < b.piese - 1 && !dupaGroapa; dupaGroapa = false; if (joc && sansa(.14)) { groapa(z, b, s); dupaGroapa = true; t.bani(b, 1, s + 2.6, 6, 1.4); continue; } z.podea(M.asfalt, -JUM, -s - PIESA, JUM, -s, .012, 5); if (joc) incurca(b, t, s + 6); else if (!(b.prima && !i) && sansa(.7)) t.bani(b, Math.floor(Math.random() * 3), s + 2); }
      if (cot) z.podea(M.asfalt, -JUM, -capat, JUM, -n, .012, 5); if (b.prima) { z.podea(M.asfalt, -JUM, 14, JUM, 0, .012, 5); casa(z, M, b, t); yield; }
      const TR = JUM + 2.6, trotuar = (x1, x2, a, c) => { z.cutie(M.trotuar, x2 - x1, .24, c - a, (x1 + x2) / 2, .02, -(a + c) / 2, 0, 3); for (const x of [x1, x2]) if (Math.abs(Math.abs(x) - JUM) < .01) z.cutie(M.bordura, .16, .26, c - a, x + Math.sign(x) * .08, .03, -(a + c) / 2, 0, 1); };
      trotuar(JUM, TR, s0, cot > 0 ? n - 2.6 : cot ? capat + 2.6 : n); trotuar(-TR, -JUM, s0, cot < 0 ? n - 2.6 : cot ? capat + 2.6 : n); if (cot) { z.cutie(M.trotuar, 2 * JUM, .24, 2.6, 0, .02, -capat - 1.3, 0, 3); z.cutie(M.bordura, 2 * JUM, .26, .16, 0, .03, -capat - .08, 0, 1); }
      const X = JUM + 2.26, sus = 1 - nr / STRAZI.length, jos = sus - 1 / STRAZI.length; z.cutie(M.fier, .07, 2.6, .07, X + .04, 1.3, -3); z.patru(M.placute, [X, 2.315, -3.55], [X, 2.315, -2.45], [X, 2.585, -2.45], [X, 2.585, -3.55], [0, jos, 1, jos, 1, sus, 0, sus]); yield;
      for (const p of [-1, 1]) yield* blocuri(z, b, p, cot, poteci); for (const p of [-1, 1]) curti(z, b, t, p, cot); yield;
      const s1 = capat + 6.5, x1 = cot > 0 ? -41.2 : cot ? -8 : -24.6; if (ia(dreptunghi(b, x1, x1 + 49.2, s1, s1 + 11))) bloc(z, M, x1, x1 + 49.2, s1, s1 + 11, 14.3, 0); else if (ia(dreptunghi(b, -10, 10, capat + 3, capat + 10))) for (let x = -9; x < 6.1; x += 3.05) { z.cutie(M.tabla, 3, 2.3, 6, x + 1.5, 1.15, -capat - 7.5); z.cutie(M.fier, 2.6, 2, .04, x + 1.5, 1, -capat - 4.49); } yield;
      const st = []; for (let s = b.prima ? -8 : 6, i = 0; s < (cot ? n - 6 : n); s += intre(24, 32), i++) { const p = i % 2 ? 1 : -1; stalp(z, p * (JUM + 2.25), s, p); st.push([p * (JUM + 2.25), s]); } st.forEach(([x, s], i) => { if (i) cabluri(z, st[i - 1][0], -st[i - 1][1], x, -s, 7.6, 3); if (sansa(.6)) cabluri(z, x, -s, -x * 3.1, -s + intre(-6, 6), 7.2, 2); });
      pete(z, s0, cot ? n - 1 : n); yield; decor(b, t, cot); yield; verdeata(b, cot, poteci); yield; const g = z.grup(); for (const m of g.children) if (m.material === M.pete) m.renderOrder = 2; b.g.add(g);
    },
    /* blocurile din zare merg cu jucătorul */
    orizont() {
      const z = new Zidar(), m = new T.Matrix4(); for (let i = 0; i < 70; i++) { const a = intre(0, 6.283), r = intre(150, 420), w = intre(30, 90), h = unul([14, 28, 28, 31, 22]), g = new T.BoxGeometry(w, h, 12), n = g.attributes.normal, p = g.attributes.position, u = g.attributes.uv; for (let k = 0; k < p.count; k++) u.setXY(k, u.getX(k) * (Math.abs(n.getX(k)) > .5 ? 12 : w) / 16, (p.getY(k) + h / 2) / 11.2); z.forma(M.inalt, g, m.makeRotationY(unul([0, PI2]) + intre(-.15, .15)).setPosition(Math.cos(a) * r, h / 2, Math.sin(a) * r)); }
      const g = z.grup(false); g.traverse(o => { o.frustumCulled = false; }); return g;
    },
    opreste() { geoIarba.dispose(); geoSmoc.dispose(); },
  };
}
