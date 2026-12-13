/* Construiește pista care se vede: șine, dunga de lumină, țeava de susținere, traversele. Se face pe bucăți de 60 m, ca să nu oprească jocul. */
import { T } from '../../nucleu/lume3d.js';
import { mergeGeometries } from '/nibiru/arcade/biblioteci/three/extra/BufferGeometryUtils.js';
import { TUR, amesteca } from './unelte.js';
import { LINIE } from './traseu.js';
const BUCATA = 60, v = new T.Vector3(), q = new T.Quaternion(), unu = new T.Vector3(1, 1, 1);

/* Conturul unei țevi: punct și normală, cu ultimul punct peste primul. */
const contur = (laturi, raza, turtit = 1) => Array.from({ length: laturi + 1 }, (_, i) => { const u = i / laturi * TUR, c = Math.cos(u), s = Math.sin(u); return [c * raza * turtit, s * raza, c, s]; });

class Teava {
  constructor(semne) { this.p = []; this.n = []; this.uv = []; this.i = []; this.semne = semne ? { s: [], l: [] } : null; }
  trage(tr, linie, dela, panala, pas, lat, sus, forma, avert) {
    const pasi = Math.max(1, Math.round((panala - dela) / pas)), baza = this.p.length / 3, c = forma.length, o = new T.Vector3(), d = new T.Vector3(), u = new T.Vector3();
    for (let k = 0; k <= pasi; k++) {
      const s = amesteca(dela, panala, k / pasi), x0 = linie * tr.latime(s) + lat; tr.loc(s, o); tr.lateral(s, d); tr.insus(s, u);
      for (const [fx, fy, nx, ny] of forma) {
        v.copy(o).addScaledVector(d, x0 + fx).addScaledVector(u, sus + fy); this.p.push(v.x, v.y, v.z);
        this.n.push(d.x * nx + u.x * ny, d.y * nx + u.y * ny, d.z * nx + u.z * ny); this.uv.push(s * .25, (fx + fy) * 1.2);
        if (this.semne) { this.semne.s.push(s); this.semne.l.push(avert(s)); }
      }
    }
    for (let k = 0; k < pasi; k++) for (let j = 0; j < c - 1; j++) { const a = baza + k * c + j, b = a + c; this.i.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  geometrie() {
    const g = new T.BufferGeometry(), pune = (nume, sir, cate) => g.setAttribute(nume, new T.Float32BufferAttribute(sir, cate));
    pune('position', this.p, 3); pune('normal', this.n, 3); pune('uv', this.uv, 2); if (this.semne) { pune('metru', this.semne.s, 1); pune('pericol', this.semne.l, 1); }
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}

/* Traversa fiecărei linii și grinda care leagă cele trei linii. */
export function pieseSine(A) {
  const cutie = (x, y, z, px, py, pz, rot = 0) => new T.BoxGeometry(x, y, z).applyMatrix4(new T.Matrix4().makeTranslation(px, py, pz).multiply(new T.Matrix4().makeRotationZ(rot)));
  const traversa = [cutie(1.95, .1, A.d(.16, .2), 0, -.13, 0), cutie(.95, .09, .13, -.4, -.45, 0, -.82), cutie(.95, .09, .13, .4, -.45, 0, .82)];
  if (!A.mic) for (const x of [-.62, .62]) traversa.push(cutie(.16, .12, .26, x, -.06, 0));
  const grinda = [cutie(LINIE * 2 + .6, .2, .22, 0, -.82, 0), cutie(LINIE * 2, .1, .12, 0, -1.25, 0)];
  for (let k = -3; k <= 3; k++) grinda.push(cutie(.08, .5, .08, k * 1.1, -1.03, 0, k % 2 ? .5 : -.5));
  const r = { traversa: mergeGeometries(traversa), grinda: mergeGeometries(grinda) }; r.traversa.userData.comun = r.grinda.userData.comun = true; return r;
}

/* goluri: [{ linie, de, pana }] – porțiunile fără șină. Întoarce prin yield, la final grupul. */
export function* construiesteSine(A, tr, goluri, mat, piese, grup) {
  const F = A.d({ sina: contur(8, .085), pasS: 1.5, led: contur(4, .05), pasL: 2, spate: contur(10, .27, .85), pasT: 2, rar: 1.5 }, { sina: contur(5, .085), pasS: 2.5, led: contur(3, .05), pasL: 3, spate: contur(6, .27, .85), pasT: 4, rar: 3 });
  const lipsa = (linie, s) => goluri.some(g => g.linie === linie && s > g.de && s < g.pana);
  /* dunga clipește roșu pe ultimii 170 m dinaintea unui gol */
  const avert = (linie, s) => goluri.some(g => g.linie === linie && s > g.de - 170 && s <= g.de + 1) ? 1 : 0;
  for (let a = 0; a < tr.lung; a += BUCATA) {
    const b = Math.min(tr.lung, a + BUCATA), sina = new Teava(), spate = new Teava(), led = new Teava(true), traverse = [], grinzi = [];
    for (const linie of [-1, 0, 1]) {
      let intregi = [[a, b]];
      for (const g of goluri) if (g.linie === linie) intregi = intregi.flatMap(([x, y]) => g.pana <= x || g.de >= y ? [[x, y]] : [[x, g.de], [g.pana, y]].filter(([m, n]) => n > m));
      for (const [x, y] of intregi) {
        for (const parte of [-1, 1]) { sina.trage(tr, linie, x, y, F.pasS, parte * .62, 0, F.sina); led.trage(tr, linie, x, y, F.pasL, parte * .98, -.16, F.led, s => avert(linie, s)); }
        spate.trage(tr, linie, x, y, F.pasT, 0, -.78, F.spate);
      }
      for (let s = Math.ceil(a / F.rar) * F.rar; s < b; s += F.rar) if (!lipsa(linie, s)) traverse.push(new T.Matrix4().compose(tr.punct(s, linie * tr.latime(s), 0, v), tr.intoarcere(s, q), unu));
    }
    for (let s = Math.ceil(a / 12) * 12; s < b; s += 12) grinzi.push(new T.Matrix4().compose(tr.loc(s, v), tr.intoarcere(s, q), new T.Vector3(tr.latime(s) / LINIE, 1, 1)));
    for (const [t, m, umbra] of [[sina, mat.sina, true], [spate, mat.spate, true], [led, mat.led, false]]) { if (!t.i.length) continue; const o = new T.Mesh(t.geometrie(), m); o.castShadow = umbra; o.receiveShadow = true; grup.add(o); }
    for (const [geo, unde] of [[piese.traversa, traverse], [piese.grinda, grinzi]]) if (unde.length) { const o = new T.InstancedMesh(geo, mat.traversa, unde.length); unde.forEach((m, i) => o.setMatrixAt(i, m)); o.computeBoundingSphere(); o.castShadow = o.receiveShadow = true; grup.add(o); }
    yield;
  }
}
