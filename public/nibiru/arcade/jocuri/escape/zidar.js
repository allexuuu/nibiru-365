/* Zidarul: adună pereți, cutii și țevi direct în liste de numere, pe materiale, și scoate la sfârșit câte o singură formă pentru fiecare material. */
import { T } from '../../nucleu/lume3d.js';
const A = new T.Vector3(), B = new T.Vector3(), N = new T.Vector3(), M = new T.Matrix4(), E = new T.Euler(), Q = new T.Quaternion(), UNU = new T.Vector3(1, 1, 1), ALB = [1, 1, 1];

class Gramada {
  constructor() { this.loc = new Float32Array(3072); this.nor = new Int8Array(4096); this.uv = new Float32Array(2048); this.cul = new Uint16Array(4096); this.ix = []; this.n = 0; this.colorat = false; }
  mareste() { for (const k of ['loc', 'nor', 'uv', 'cul']) { const v = this[k], nou = new v.constructor(v.length * 2); nou.set(v); this[k] = nou; } }
  punct(x, y, z, nx, ny, nz, u, v, r, g, b) {
    const i = this.n++; if (i * 3 + 3 > this.loc.length) this.mareste(); const { loc, nor, uv, cul } = this;
    loc[i * 3] = x; loc[i * 3 + 1] = y; loc[i * 3 + 2] = z; nor[i * 4] = nx * 127; nor[i * 4 + 1] = ny * 127; nor[i * 4 + 2] = nz * 127; uv[i * 2] = u; uv[i * 2 + 1] = v;
    cul[i * 4] = r * 32767; cul[i * 4 + 1] = g * 32767; cul[i * 4 + 2] = b * 32767; cul[i * 4 + 3] = 65535; return i;
  }
}
/* O vopsea simplă: o culoare, cât e de aspră și cât e de metalică. Toate vopselele stau în același material. */
export const vopsea = (mat, culoare, aspru = .9, metal = 0) => { const c = new T.Color(culoare); return { mat, c: [c.r, c.g, c.b], rm: [aspru, metal] }; };

export class Zidar {
  constructor() { this.g = new Map(); }
  ia(m) { const mat = m.mat ?? m; let g = this.g.get(mat); if (!g) this.g.set(mat, g = new Gramada()); return g; }
  /* patru colțuri, în sens invers acelor de ceas văzute din față; uv: opt numere; c: o culoare sau patru */
  patru(m, a, b, c, d, uv, cul = ALB) {
    const g = this.ia(m), p = [a, b, c, d]; N.copy(A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])).cross(B.set(d[0] - a[0], d[1] - a[1], d[2] - a[2])); if (N.lengthSq() < 1e-12) { N.copy(A.set(c[0] - b[0], c[1] - b[1], c[2] - b[2])).cross(B); } N.normalize();
    let i0 = 0; for (let i = 0; i < 4; i++) { const k = m.c ?? (Array.isArray(cul[0]) ? cul[i] : cul), q = p[i], i1 = g.punct(q[0], q[1], q[2], N.x, N.y, N.z, m.rm ? m.rm[0] : uv[i * 2], m.rm ? m.rm[1] : uv[i * 2 + 1], k[0], k[1], k[2]); if (!i) i0 = i1; }
    if (m.c || cul !== ALB) g.colorat = true; g.ix.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
  }
  zid(m, x1, z1, x2, z2, jos, sus, u1 = 0, u2 = 1, v1 = 0, v2 = 1) { this.patru(m, [x1, jos, z1], [x2, jos, z2], [x2, sus, z2], [x1, sus, z1], [u1, v1, u2, v1, u2, v2, u1, v2]); }
  podea(m, x1, z1, x2, z2, y, pas = 4) { const a = Math.min(x1, x2), b = Math.max(x1, x2), c = Math.min(z1, z2), d = Math.max(z1, z2); this.patru(m, [a, y, d], [b, y, d], [b, y, c], [a, y, c], [a, -d, b, -d, b, -c, a, -c].map(v => v / pas)); }
  cutie(m, w, h, d, x, y, z, rotY = 0, pas = 2) { this.cutieM(m, w, h, d, M.makeRotationY(rotY).setPosition(x, y, z), pas); }
  cutieM(m, w, h, d, mat, pas = 2) {
    const g = this.ia(m), e = mat.elements, k = m.c ?? ALB; if (m.c) g.colorat = true;
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
      N.set(+(ax === 0) * s, +(ax === 1) * s, +(ax === 2) * s).transformDirection(mat); let i0 = 0;
      for (let i = 0; i < 4; i++) {
        const p = (i === 1 || i === 2 ? .5 : -.5) * s, q = i > 1 ? .5 : -.5, x = (ax === 0 ? s / 2 : ax === 1 ? p * s : p) * w, y = (ax === 1 ? s / 2 : q) * h, z = (ax === 2 ? s / 2 : ax === 0 ? -p : -q * s) * d;
        const i1 = g.punct(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14], N.x, N.y, N.z, m.rm ? m.rm[0] : (ax === 0 ? z : x) / pas, m.rm ? m.rm[1] : (ax === 1 ? z : y) / pas, k[0], k[1], k[2]); if (!i) i0 = i1;
      }
      if (ax === 1) g.ix.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); else g.ix.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
    }
  }
  inclinata(m, w, h, d, x, y, z, rotX, pas = 2) { this.cutieM(m, w, h, d, M.compose(A.set(x, y, z), Q.setFromEuler(E.set(rotX, 0, 0)), UNU), pas); }
  /* un tablou: dreptunghi cu poza întreagă pe el, întors spre „rotY” */
  tablou(m, w, h, x, y, z, rotY) { const c = Math.cos(rotY) * w / 2, s = -Math.sin(rotY) * w / 2; this.patru(m, [x - c, y - h / 2, z - s], [x + c, y - h / 2, z + s], [x + c, y + h / 2, z + s], [x - c, y + h / 2, z - s], [0, 0, 1, 0, 1, 1, 0, 1]); }
  /* o țeavă prin punctele date, cu „laturi” fețe */
  teava(m, puncte, raza, laturi = 6, repetari = 12) {
    const g = this.ia(m), k = m.c ?? ALB, n = puncte.length; if (m.c) g.colorat = true; let dinainte = 0;
    for (let i = 0; i < n; i++) {
      const a = puncte[Math.max(0, i - 1)], b = puncte[Math.min(n - 1, i + 1)], dir = A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), lat = B.set(0, 1, 0).cross(dir); if (lat.lengthSq() < .01) lat.set(1, 0, 0); lat.normalize(); const sus = N.copy(dir).cross(lat), p = puncte[i]; let i0 = 0;
      for (let j = 0; j <= laturi; j++) { const t = j / laturi * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), nx = lat.x * c + sus.x * s, ny = lat.y * c + sus.y * s, nz = lat.z * c + sus.z * s, i1 = g.punct(p[0] + nx * raza, p[1] + ny * raza, p[2] + nz * raza, nx, ny, nz, m.rm ? m.rm[0] : i / (n - 1) * (m.rm ? 1 : 1), m.rm ? m.rm[1] : j / laturi, k[0], k[1], k[2]); if (!j) i0 = i1; }
      if (i) for (let j = 0; j < laturi; j++) { const p0 = dinainte + j, q0 = i0 + j; g.ix.push(p0, p0 + 1, q0 + 1, p0, q0 + 1, q0); } dinainte = i0;
    }
  }
  /* orice formă three.js, cu sau fără mutare */
  forma(m, geo, mat) {
    const g = this.ia(m), p = geo.attributes.position, n = geo.attributes.normal, u = geo.attributes.uv, k = m.c ?? ALB; if (m.c) g.colorat = true; const i0 = g.n;
    for (let i = 0; i < p.count; i++) { A.fromBufferAttribute(p, i); B.fromBufferAttribute(n, i); if (mat) { A.applyMatrix4(mat); B.transformDirection(mat); } g.punct(A.x, A.y, A.z, B.x, B.y, B.z, m.rm ? m.rm[0] : u ? u.getX(i) : 0, m.rm ? m.rm[1] : u ? u.getY(i) : 0, k[0], k[1], k[2]); }
    if (geo.index) for (const i of geo.index.array) g.ix.push(i0 + i); else for (let i = 0; i < p.count; i++) g.ix.push(i0 + i);
  }
  /* un perete cu goluri: [de la, până la, jos, sus] */
  cuGoluri(m, x1, z1, x2, z2, jos, sus, goluri = [], lat = 2, inalt = 2.8) {
    const L = Math.hypot(x2 - x1, z2 - z1), p = s => [x1 + (x2 - x1) * s / L, z1 + (z2 - z1) * s / L], bucata = (a, b, j, s) => { if (b - a < .001 || s - j < .001) return; this.zid(m, ...p(a), ...p(b), j, s, a / lat, b / lat, (j - jos) / inalt, (s - jos) / inalt); };
    let la = 0; for (const [a, b, j, s] of goluri.toSorted((q, w) => q[0] - w[0])) { bucata(la, a, jos, sus); bucata(a, b, jos, j); bucata(a, b, s, sus); la = b; } bucata(la, L, jos, sus);
  }
  forme() {
    const r = []; for (const [mat, g] of this.g) {
      if (!g.n) continue; const geo = new T.BufferGeometry(), n = g.n; geo.setAttribute('position', new T.BufferAttribute(g.loc.slice(0, n * 3), 3)); geo.setAttribute('normal', new T.BufferAttribute(g.nor.slice(0, n * 4), 4, true)); geo.setAttribute('uv', new T.BufferAttribute(g.uv.slice(0, n * 2), 2));
      if (mat.vertexColors) geo.setAttribute('color', new T.BufferAttribute(g.cul.slice(0, n * 4), 4, true)); geo.setIndex(n < 65536 ? new T.BufferAttribute(Uint16Array.from(g.ix), 1) : new T.BufferAttribute(Uint32Array.from(g.ix), 1)); geo.computeBoundingSphere(); r.push({ geo, mat });
    }
    return r;
  }
  grup(umbra = true) { const g = new T.Group(); for (const { geo, mat } of this.forme()) { const m = new T.Mesh(geo, mat); m.castShadow = umbra && mat.faraUmbra !== true; m.receiveShadow = umbra; m.alMeu = true; g.add(m); } return g; }
}
