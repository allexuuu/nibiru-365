/* Blocurile din cartier: pereți cu ferestre, balcoane, intrări și rufe la geam, sau fațade din poze cu relief. */
import { T } from '../../nucleu/lume3d.js';
import { ETAJ, SOCLU, intre, unul, sansa } from './date.js';
const C = (c, k = 1) => { const x = new T.Color(c); return [x.r * k, x.g * k, x.b * k]; }, inmult = (a, k) => typeof k === 'number' ? a.map(v => v * k) : a.map((v, i) => v * k[i]), ALB = [1, 1, 1];
/* planșa „elemente”: 4 pe lat, 3 pe înalt */
const FEL = { lemn: 0, pvc: 1, carton: 2, rulou: 3, gratii: 4, verde: 5, tabla: 6, albastru: 7, rufe: 8, scanduri: 9, aer: 10 }, felia = i => [i % 4 / 4 + .004, 1 - (Math.floor(i / 4) + 1) / 3 + .004, (i % 4 + 1) / 4 - .004, 1 - Math.floor(i / 4) / 3 - .004], bucata = ([a, b, c, d], x0, y0, x1, y1) => [a + (c - a) * x0, b + (d - b) * y0, a + (c - a) * x1, b + (d - b) * y1];
const PETICE = ['#e6d49a', '#dcb487', '#c4d2b4', '#ece8de', '#d8c0c4', '#b8cad8', '#e2c9a0'].map(c => C(c)), RUFE = ['#c0392b', '#2e86c1', '#f1c40f', '#ecf0f1', '#8e44ad', '#e67e22', '#16a085', '#f5b7b1', '#34495e'];

/* ---------- fațadele din poze ---------- */
/* fiecare apartament din poză: planșa, coloana, rândurile, lățimea în metri, mărimea în pixeli și ce iese sau intră: [x1, y1, x2, y2, adâncime] */
const i1 = (...a) => [...a, -1], g1 = (...a) => [...a, -.14], g2 = (...a) => [...a, -.12], ac = (...a) => [...a, .35], APARTAMENTE = {
  A: ['bA', 0, .3125, 6, [0, 1, 2, 3, 4, 5], 6.4, 625, 250, [[i1(8, 15, 328, 163), i1(345, 15, 625, 155)], [i1(0, 12, 612, 155)], [g1(5, 15, 320, 155), g1(340, 15, 622, 155), ac(413, 140, 492, 190)], [g1(0, 12, 612, 155)], [g1(5, 45, 318, 152), [340, 40, 612, 150, -.16], ac(390, 160, 468, 208), ac(495, 158, 572, 205)], [g1(0, 10, 610, 145), ac(0, 153, 52, 195), ac(292, 152, 362, 196)]]],
  B: ['bA', .3125, .4922, 6, [0, 1], 3.7, 359, 250, [[i1(0, 12, 350, 157)], [g2(5, 15, 345, 160), ac(250, 153, 325, 203)]]],
  C: ['bA', .4922, .6836, 6, [0, 1, 3, 5], 3.9, 383, 250, [[[20, 22, 360, 128, -.1]], [i1(5, 10, 372, 160)], [g1(10, 12, 380, 145), ac(4, 147, 80, 195)], [g1(20, 12, 375, 145)]]],
  D: ['bA', .6836, 1, 6, [0, 1, 2, 3, 4, 5], 6.5, 633, 250, [[i1(0, 10, 290, 152), i1(302, 10, 633, 155)], [g1(10, 8, 628, 155)], [g1(10, 10, 295, 150), g1(310, 10, 622, 145), ac(501, 142, 578, 190)], [g1(20, 10, 305, 142), g1(305, 10, 625, 140), ac(71, 143, 152, 192)], [g1(5, 10, 298, 145), g1(315, 8, 630, 140), ac(528, 175, 603, 225)], [i1(18, 10, 633, 150)]]],
  L: ['bB', 0, .3981, 8, [0, 1, 2, 3, 4, 5, 6, 7], 6.5, 653, 191, [[g1(12, 12, 295, 108), g1(320, 12, 642, 115), ac(18, 100, 108, 148)], [i1(8, 8, 645, 113)], [g1(5, 10, 295, 108), g1(318, 12, 640, 175), ac(108, 102, 192, 148)], [g1(8, 12, 645, 117)], [[15, 15, 292, 122, -.16], [312, 15, 628, 122, -.16], ac(515, 116, 600, 161)], [i1(8, 22, 645, 130)], [i1(8, 28, 292, 127), i1(308, 25, 650, 128)], [i1(8, 22, 650, 133)]]],
  V: ['bB', .3981, .6311, 8, [0, 1, 2, 3, 4, 5, 6, 7], 3.8, 382, 191, Array(8).fill([g2(2, 15, 187, 180), g2(193, 15, 378, 180)])],
  M: ['bB', .6311, 1, 8, [0, 1, 2, 3, 5, 6, 7], 6.1, 605, 191, [[g2(8, 10, 328, 178), g2(345, 8, 605, 118), ac(368, 105, 440, 160)], [i1(5, 15, 595, 117)], [g1(8, 12, 332, 108), g1(358, 10, 605, 108), ac(513, 110, 593, 158)], [g1(8, 14, 605, 112)], [g1(5, 18, 605, 120), ac(22, 120, 103, 165)], [i1(8, 18, 360, 120), i1(372, 18, 605, 113)], [g1(5, 12, 605, 115), ac(525, 115, 597, 158)]]],
}, FAMILII = { bA: ['A', 'B', 'C', 'D'], bB: ['L', 'V', 'M'] }, facute = new Map();

/* Un apartament devine o listă de fețe: fundul fiecărei adâncituri și marginile ei. Coordonatele merg de la 0 la 1. */
function relief(nume, rand, oglinda, plat) {
  const cheie = nume + rand + oglinda + plat; if (facute.has(cheie)) return facute.get(cheie);
  const [, u0, u1, n, randuri, lat, W, H, tot] = APARTAMENTE[nume], zone = plat ? [] : tot[rand].map(([a, b, c, d, z]) => oglinda ? [1 - c / W, b / H, 1 - a / W, d / H, z] : [a / W, b / H, c / W, d / H, z]), ord = k => [...new Set([0, 1, ...zone.flatMap(q => [q[k], q[k + 2]])])].sort((a, b) => a - b), X = ord(0), Y = ord(1), fete = [];
  const sus = 1 - randuri[rand] / n, jos = 1 - (randuri[rand] + 1) / n, U = x => oglinda ? u1 + (u0 - u1) * x : u0 + (u1 - u0) * x, V = y => sus + (jos - sus) * y;
  const ad = (i, j) => { if (i < 0 || j < 0 || i > X.length - 2 || j > Y.length - 2) return 0; const x = (X[i] + X[i + 1]) / 2, y = (Y[j] + Y[j + 1]) / 2; return zone.findLast(q => x > q[0] && x < q[2] && y > q[1] && y < q[3])?.[4] ?? 0; };
  const fata = (colturi, uv, lumina) => fete.push({ colturi: colturi.map(([x, y, z]) => [x, 1 - y, z]), uv: uv.flatMap(([x, y]) => [U(x), V(y)]), lumina }), tine = v => Math.min(.998, Math.max(.002, v));
  for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < X.length - 1; i++) { const z = ad(i, j), c = [[X[i], Y[j + 1]], [X[i + 1], Y[j + 1]], [X[i + 1], Y[j]], [X[i], Y[j]]]; fata(c.map(p => [...p, z]), c, z < -.5 ? [1.5, 1.5, 1.15, 1.15] : [1, 1, 1, 1]); }
  /* marginile: între două celule cu adâncimi diferite. Poza de lângă margine se întinde puțin pe ele. */
  const muchii = (nA, nB, vecin, pas, marime, perete) => {
    for (let b = 0; b < nB.length - 1; b++) for (let a = 0; a < nA.length; a++) {
      const z1 = vecin(a - 1, b), z2 = vecin(a, b); if (z1 === z2) continue; const mare = Math.max(z1, z2), mic = Math.min(z1, z2), prima = z1 > z2, spre = prima ? a ? -1 : 1 : a < nA.length - 1 ? 1 : -1;
      perete(nA[a], nB[b], nB[b + 1], mare, mic, tine(nA[a] + spre * pas), tine(nA[a] + spre * Math.min(.26, mare - mic) / marime), prima);
    }
  };
  muchii(X, Y, (i, j) => ad(i, j), .006, lat, (x, y0, y1, z, w, ua, ub, dr) => { const [a, b] = w < -.5 ? [.62, .9] : [.8, .95]; if (dr) fata([[x, y1, z], [x, y1, w], [x, y0, w], [x, y0, z]], [[ua, y1], [ub, y1], [ub, y0], [ua, y0]], [b, a, a, b]); else fata([[x, y1, w], [x, y1, z], [x, y0, z], [x, y0, w]], [[ub, y1], [ua, y1], [ua, y0], [ub, y0]], [a, b, b, a]); });
  muchii(Y, X, (j, i) => ad(i, j), .008, ETAJ, (y, x0, x1, z, w, va, vb, josul) => { if (josul) fata([[x0, y, w], [x1, y, w], [x1, y, z], [x0, y, z]], [[x0, vb], [x1, vb], [x1, va], [x0, va]], w < -.5 ? [.5, .5, .8, .8] : [.65, .65, .8, .8]); else fata([[x0, y, z], [x1, y, z], [x1, y, w], [x0, y, w]], [[x0, va], [x1, va], [x1, vb], [x0, vb]], [1, 1, .8, .8]); });
  facute.set(cheie, fete); return fete;
}
function dinPoze(z, M, P, L, etaje, { fam, nuanta, cuRelief }) {
  let bun = null; for (let i = 0; i < 16; i++) { const l = []; let s = 0; while (s < L - 1) { const n = unul(FAMILII[fam]); l.push(n); s += APARTAMENTE[n][5]; } if (l.length > 1 && s - L > APARTAMENTE[l.at(-1)][5] / 2) s -= APARTAMENTE[l.pop()][5]; const greseala = Math.abs(Math.log(L / s)); if (!bun || greseala < bun.greseala) bun = { greseala, l, k: L / s }; }
  let la = 0; for (const n of bun.l) { const lat = APARTAMENTE[n][5] * bun.k, og = sansa(.5); for (let e = 1; e < etaje; e++) for (const f of relief(n, Math.floor(Math.random() * APARTAMENTE[n][4].length), og, !cuRelief)) z.patru(M.fatada[fam], ...f.colturi.map(([x, y, d]) => P(la + x * lat, SOCLU + (e + y) * ETAJ, d)), f.uv, f.lumina.map(k => inmult(nuanta, k))); la += lat; }
}

/* ---------- pereții zidiți ---------- */
export function stilNou(cuminte = false) {
  const k = cuminte ? intre(.3, .69) : Math.random(), f = FEL; if (k < .22) return { nou: true, baza: C('#dcdad4'), banda: C(unul(['#86a9cf', '#d9a463', '#a3c28e', '#c98f80'])), petice: 0, geam: [f.pvc, f.pvc, f.pvc, f.rulou], balcon: [f.albastru], catBalcon: .3, lat: intre(2.8, 3.2) };
  return { baza: C(unul(['#c4c1ba', '#b8b5ae', '#cac6be', '#b2aea6'])), petice: k < .7 ? .2 : .05, geam: [f.lemn, f.lemn, f.pvc, f.pvc, f.pvc, f.carton, f.rulou, f.verde], balcon: [f.tabla, f.albastru, f.rufe, f.scanduri, f.tabla, f.scanduri], catBalcon: intre(.2, .45), lat: intre(2.5, 3.1) };
}
const BALCON_JOS = C('#b5b1aa'), FARFURIE = new T.CylinderGeometry(.3, .09, .12, 12, 1, true).rotateX(-Math.PI / 2 - .35), drept = u => [u[0], u[1], u[2], u[1], u[2], u[3], u[0], u[3]];

/* Un perete întreg. capat: fără ferestre mari; intrari: cu scări de bloc; simplu: pentru blocurile din spate. Întoarce locurile intrărilor. */
export function fatada(z, M, [x1, z1, x2, z2], etaje, stil, { goluri = [], plin = [], capat = false, intrari = false, simplu = false, poze = null } = {}) {
  const L = Math.hypot(x2 - x1, z2 - z1); if (L < 1) return []; const ax = (x2 - x1) / L, az = (z2 - z1) / L, P = (s, y, d = 0) => [x1 + ax * s - az * d, y, z1 + az * s + ax * d], sus = SOCLU + etaje * ETAJ, n = Math.max(1, Math.round(L / stil.lat)), lat = L / n, usi = [], rot = Math.atan2(-az, ax);
  const zid = (a, b, j, s, d, c, c2 = c) => { if (b - a > .005 && s - j > .005) z.patru(M.zid, P(a, j, d), P(b, j, d), P(b, s, d), P(a, s, d), [a, j, b, j, b, s, a, s], [c, c, c2, c2]); };
  /* o cutie care iese din perete, de la adâncimea d0 la d1 */
  const iese = (m, a, b, j, s, d0, d1, uF, uL, c = ALB) => {
    const u = (x, y) => drept([0, 0, x / 2, y / 2]), D = d1 - d0; z.patru(m, P(a, j, d1), P(b, j, d1), P(b, s, d1), P(a, s, d1), uF ? drept(uF) : u(b - a, s - j), c);
    for (const [p, q] of [[P(a, j, d0), P(a, j, d1)], [P(b, j, d1), P(b, j, d0)]]) z.patru(m, p, q, [q[0], s, q[2]], [p[0], s, p[2]], uL ? drept(uL) : u(D, s - j), c);
    z.patru(m, P(a, s, d1), P(b, s, d1), P(b, s, d0), P(a, s, d0), uL ? drept(uL) : u(b - a, D), c); z.patru(m, P(a, j, d0), P(b, j, d0), P(b, j, d1), P(a, j, d1), uL ? drept(uL) : u(b - a, D), c);
  };
  /* o adâncitură cu ceva în fund: geam sau ușă */
  const nisa = (a, b, j, s, d, c, m, uv, ad = .17) => {
    const k = inmult(c, .78), f = d - ad, w = b - a, h = s - j; z.patru(M.zid, P(a, j, d), P(a, j, f), P(a, s, f), P(a, s, d), [0, 0, ad, 0, ad, h, 0, h], k); z.patru(M.zid, P(b, j, f), P(b, j, d), P(b, s, d), P(b, s, f), [0, 0, ad, 0, ad, h, 0, h], k);
    z.patru(M.zid, P(a, j, d), P(b, j, d), P(b, j, f), P(a, j, f), [0, 0, w, 0, w, ad, 0, ad], k); z.patru(M.zid, P(a, s, f), P(b, s, f), P(b, s, d), P(a, s, d), [0, 0, w, 0, w, ad, 0, ad], inmult(k, .7)); z.patru(m, P(a, j, f), P(b, j, f), P(b, s, f), P(a, s, f), drept(uv));
  };
  /* perete cu un geam în el și, uneori, ce atârnă sub geam: aer condiționat, antenă, rufe */
  const cuGeam = (a, b, j, s, d, c, g0, g1, gj, gs, fel, extra) => {
    const murdar = inmult(c, intre(.72, .86)); zid(a, g0, j, s, d, c); zid(g1, b, j, s, d, c); zid(g0, g1, j, gj, d, c, murdar); zid(g0, g1, gs, s, d, c); if (simplu) return z.patru(M.ferestre, P(g0, gj, d + .01), P(g1, gj, d + .01), P(g1, gs, d + .01), P(g0, gs, d + .01), drept(felia(fel)));
    nisa(g0, g1, gj, gs, d, c, M.ferestre, felia(fel)); iese(M.tabla, g0 - .05, g1 + .05, gj - .05, gj, d, d + .09); if (!extra) return; const k = Math.random(), intors = new T.Matrix4().makeRotationY(rot);
    if (k < .24) { const x = g1 + .85 < b ? g1 + .1 : g0 - .85; if (x > a) iese(M.ferestre, x, x + .75, gj - .62, gj - .1, d, d + .3, felia(FEL.aer), bucata(felia(FEL.aer), .02, .08, .9, .98)); }
    else if (k < .34) { z.forma(M.antena, FARFURIE, intors.setPosition(...P(g1 + .3, gs - .1, d + .25))); z.cutieM(M.antena, .03, .03, .3, intors.setPosition(...P(g1 + .3, gs - .15, d + .12))); }
    else if (k < .42) { const y = gj - .08; iese(M.cablu, g0 - .2, g1 + .2, y - .012, y, d + .3, d + .312); for (let x = g0 - .1; x < g1; x += intre(.28, .5)) { const h = intre(.35, .7), w = intre(.22, .4); z.patru(M.rufa(unul(RUFE), intre(.75, 1)), P(x, y - h, d + .31), P(x + w, y - h, d + .31), P(x + w, y, d + .31), P(x, y, d + .31), [0, 0, 1, 0, 1, 1, 0, 1]); } }
  };
  if (capat) {
    const mijloc = Math.floor(n / 2), are = sansa(.6); for (let i = 0; i < n; i++) for (let e = 0; e < etaje; e++) { const a = i * lat, b = a + lat, j = SOCLU + e * ETAJ, c = inmult(stil.baza, intre(.9, 1.04)), m = (a + b) / 2; if (are && i === mijloc && e) cuGeam(a, b, j, j + ETAJ, 0, c, m - .32, m + .32, j + 1.35, j + 1.97, unul(stil.geam), false); else zid(a, b, j, j + ETAJ, 0, c); }
  } else {
    const scari = i => intrari && n >= 4 && i % 5 === 2 && i < n - 1, cuBalcon = Array.from({ length: n }, (_, i) => !scari(i) && i > 0 && i < n - 1 && sansa(stil.catBalcon)), felB = cuBalcon.map(() => unul(stil.balcon)), balcon = cuBalcon.map(da => Array.from({ length: etaje }, (_, e) => da && e > 0 && sansa(.9)));
    for (let i = 0; i < n; i++) for (let e = 0; e < (poze ? 1 : etaje); e++) {
      const a = i * lat, b = a + lat, m = (a + b) / 2, j = SOCLU + e * ETAJ, s = j + ETAJ; let c = inmult(stil.nou && (scari(i) || i % 4 === 1) ? stil.banda : stil.baza, intre(.92, 1.05)), d = 0;
      if (!simplu && !goluri.length && e > 0 && !balcon[i][e] && sansa(stil.petice)) { c = inmult(unul(PETICE), intre(.92, 1.02)); d = .07; const k = inmult(c, .85); for (const [x, p, q] of [[a, 0, d], [b, d, 0]]) z.patru(M.zid, P(x, j, p), P(x, j, q), P(x, s, q), P(x, s, p), [0, 0, d, 0, d, ETAJ, 0, ETAJ], k); for (const [y, p, q] of [[s, d, 0], [j, 0, d]]) z.patru(M.zid, P(a, y, p), P(b, y, p), P(b, y, q), P(a, y, q), [0, 0, lat, 0, lat, d, 0, d], k); }
      const g = goluri.find(q => q[0] < b && q[1] > a && q[2] < s && q[3] > j); if (g) { const g0 = Math.max(g[0], a), gg = Math.min(g[1], b), y0 = Math.max(g[2], j), y1 = Math.min(g[3], s); zid(a, g0, j, s, 0, c); zid(gg, b, j, s, 0, c); zid(g0, gg, j, y0, 0, c); zid(g0, gg, y1, s, 0, c); continue; }
      if (plin.some(q => m > q[0] && m < q[1])) { zid(a, b, j, s, d, c); continue; }
      if (scari(i)) {
        if (e) { cuGeam(a, b, j, s, d, c, m - .5, m + .5, j + .35, j + 1.55, FEL.lemn, false); continue; }
        usi.push(m); zid(a, m - .8, j, s, 0, c); zid(m + .8, b, j, s, 0, c); zid(m - .8, m + .8, 2.4, s, 0, c); if (simplu) continue; nisa(m - .8, m + .8, .3, 2.4, 0, c, M.casa.usabloc, [0, 0, 1, 1], .25); iese(M.beton, m - 1.4, m + 1.4, 2.55, 2.72, 0, 1.6); iese(M.beton, m - 1.1, m + 1.1, 0, .3, 0, 1.2); iese(M.lampa, m - .15, m + .15, 2.42, 2.52, 0, .2); continue;
      }
      if (balcon[i][e]) {
        zid(a, b, j, s, 0, c); const l = a + .2, r = b - .2, f = felia(felB[i] === FEL.rufe || sansa(.25) ? unul(stil.balcon) : felB[i]); iese(M.beton, l - .06, r + .06, j - .16, j, 0, 1.02, null, null, BALCON_JOS);
        if (simplu) z.patru(M.ferestre, P(l, j, 1), P(r, j, 1), P(r, s - .12, 1), P(l, s - .12, 1), drept(f)); else { iese(M.ferestre, l, r, j, s - .12, 0, .96, f, bucata(f, .01, .02, .12, .42)); if (!balcon[i][e + 1]) iese(M.tabla, l - .1, r + .1, s - .12, s - .05, 0, 1.1); } continue;
      }
      const mic = sansa(.14), w = mic ? .62 : Math.min(lat - .7, unul([1.2, 1.2, 1.45, 1.05])), y = j + (mic ? 1.45 : .82) + (e ? 0 : .2), g0 = m - w / 2 + (mic ? intre(-.4, .4) : 0); cuGeam(a, b, j, s, d, c, g0, g0 + w, y, y + (mic ? .62 : 1.38), e === 0 && sansa(.45) ? FEL.gratii : unul(stil.geam), e > 0 && !simplu);
    }
    if (poze) dinPoze(z, M, P, L, etaje, poze); else if (!simplu) { for (let i = 4; i < n; i += 4) if (sansa(.6)) iese(M.burlan, i * lat - .06, i * lat + .06, 0, sus + .3, .03, .15); for (let e = 1; e < etaje; e++) { const y = SOCLU + e * ETAJ; zid(0, L, y - .018, y + .018, .004, inmult(stil.baza, .55)); } }
  }
  /* soclul și atticul */
  const k = inmult(stil.baza, .5), taie = [...usi.map(m => [m - .8, m + .8]), ...goluri.filter(q => q[2] < SOCLU).map(q => [q[0], q[1]]), [L, L]].sort((a, b) => a[0] - b[0]), D = .05, H = SOCLU; let la = 0;
  for (const [a, b] of taie) { if (a > la) { const w = a - la; zid(la, a, 0, H, D, k, inmult(k, 1.15)); z.patru(M.zid, P(la, H, D), P(a, H, D), P(a, H, 0), P(la, H, 0), [0, 0, w, 0, w, D, 0, D], k); for (const [x, p, q] of [[la, 0, D], [a, D, 0]]) z.patru(M.zid, P(x, 0, p), P(x, 0, q), P(x, H, q), P(x, H, p), [0, 0, D, 0, D, H, 0, H], k); } la = Math.max(la, b); }
  zid(0, L, sus, sus + .45, 0, inmult(stil.baza, .82)); return usi;
}

/* Un bloc întreg, între x1..x2 și metrii s1..s2 ai străzii. „fata”: peretele cu intrări (0 spre începutul străzii, 1 dreapta, 2 capăt, 3 stânga). */
export function bloc(z, M, x1, x2, s1, s2, inalt, fata = -1, simplu = false) {
  const f = -s1, b = -s2, w = x2 - x1, d = f - b, lung = d >= w, etaje = Math.max(1, Math.round((inalt - SOCLU) / ETAJ)), stil = stilNou(), usi = []; let poze = null;
  if (etaje > 1) { const nuanta = C(unul(['#ffffff', '#ffffff', '#f6f1e8', '#eef0f3', '#f7ece2', '#edf2e6', '#f4e8e6'])); poze = { fam: unul(['bA', 'bB']), nuanta }; stil.baza = inmult(C(unul(['#d9d0bd', '#d2c8b3', '#ddd5c3'])), nuanta); stil.petice = 0; stil.nou = false; }
  [[x1, f, x2, f], [x2, f, x2, b], [x2, b, x1, b], [x1, b, x1, f]].forEach((p, i) => { const mare = i % 2 ? lung : !lung; for (const u of fatada(z, M, p, etaje, stil, { capat: !mare, intrari: mare && i === fata, simplu, poze: mare && poze ? { ...poze, cuRelief: i === fata && !simplu } : null })) usi.push(i === 3 ? s2 - u : i === 1 ? s1 + u : u); });
  const h = SOCLU + etaje * ETAJ + .45, mx = (x1 + x2) / 2, mz = (f + b) / 2; z.podea(M.acoperis, x1, b, x2, f, h - .05, 6); for (const [l, a, x, y] of [[w + .5, .5, mx, f], [w + .5, .5, mx, b], [.5, d + .5, x1, mz], [.5, d + .5, x2, mz]]) z.cutie(M.beton, l, .16, a, x, h + .03, y, 0, 3);
  if (!simplu) { if (sansa(.7)) z.cutie(M.beton, intre(2.5, 3.5), 2.2, intre(2.5, 3.2), intre(x1 + 3, x2 - 3), h + 1.1, intre(b + 3, f - 3), 0, 3); for (let i = Math.floor(intre(2, 6)); i > 0; i--) { const x = intre(x1 + 1, x2 - 1), y = intre(b + 1, f - 1), s = intre(1.5, 3.2); z.cutie(M.fier, .05, s, .05, x, h + s / 2, y); z.cutie(M.fier, intre(.6, 1.2), .03, .03, x, h + s - .2, y, intre(0, 3)); } }
  z.cutie(M.beton, w + .9, .14, d + .9, mx, .07, mz, 0, 3); return { lung, usi };
}
