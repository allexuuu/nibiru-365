/* Obiectele făcute din cod pentru cartier: sârma cu rufe, țevile de termoficare, mănunchiurile de iarbă. */
import { T } from '../../nucleu/lume3d.js';
import { intre, unul } from './date.js';
import { Zidar } from './zidar.js';
import { dinCanvas } from './materiale.js';

/* Rufe pe sârmă, întinse peste stradă: pe sub ele se trece aplecat. */
const HAINE = [[.9, 1], [.7, 1.15], [.62, 1.25], [1.15, 1.1], [.85, 1.05], [.6, 1]];
function pozaRufe(c) {
  const t = Math.random, dunga = (x0, y0, x1, y1, pasi, ...zona) => { const g = c.createLinearGradient(x0, y0, x1, y1); pasi.forEach((a, i) => g.addColorStop(i / (pasi.length - 1), `rgba(0,0,0,${a})`)); c.fillStyle = g; c.fillRect(...zona); };
  const haina = (puncte, culoare, zgomot, detalii) => {
    c.beginPath(); puncte.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = culoare; c.fill(); c.save(); c.clip();
    for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(${t() < .5 ? '0,0,0' : '255,255,255'},${t() * zgomot})`; c.fillRect(t() * 256, t() * 256, 1 + t() * 2, 1); } for (let i = 0; i < 9; i++) { const x = t() * 256; dunga(x - 14, 0, x + 14, 0, [0, .08 + t() * .12, 0], x - 14, 0, 28, 256); } dunga(0, 0, 0, 40, [.25, 0], 0, 0, 256, 40); detalii?.(); c.restore();
  };
  const fa = [
    () => haina([[60, 0], [100, 0], [128, 12], [156, 0], [196, 0], [256, 50], [226, 96], [200, 78], [200, 256], [56, 256], [56, 78], [30, 96], [0, 50]], unul(['#e8e6e1', '#2d3e63', '#7a1f24', '#3c3f43', '#c9b48a']), .1),
    () => haina([[20, 0], [236, 0], [236, 256], [20, 256]], unul(['#d8cbb0', '#b9d1de', '#e3b9b0']), .08, () => { c.globalAlpha = .85; for (let y = 30; y < 250; y += 46) { c.fillStyle = unul(['#8a2b2b', '#2b4f8a', '#2f6b4a', '#d1a23a']); c.fillRect(20, y, 216, 12); } }),
    () => haina([[50, 0], [206, 0], [214, 256], [140, 256], [128, 70], [116, 256], [42, 256]], unul(['#3b4a66', '#2e2f33', '#5b5245', '#4a5a3a']), .12, () => { c.fillStyle = '#00000040'; c.fillRect(50, 0, 156, 14); }),
    () => haina([[0, 0], [256, 0], [256, 256], [0, 256]], '#eeeae2', .06, () => { c.globalAlpha = .45; c.fillStyle = unul(['#9db7d6', '#d6a19d', '#b5cf9e']); for (let i = 0; i < 8; i++) { c.fillRect(i * 32, 0, 12, 256); c.fillRect(0, i * 32, 256, 12); } }),
    () => haina([[40, 0], [216, 0], [256, 40], [236, 150], [210, 140], [206, 256], [50, 256], [46, 140], [20, 150], [0, 40]], unul(['#f2f0ea', '#a9c2dc', '#d9d1bf']), .06, () => { c.fillStyle = '#0000002e'; c.fillRect(126, 0, 4, 256); c.fillStyle = '#dddddd'; for (let y = 30; y < 250; y += 36) { c.beginPath(); c.arc(118, y, 3, 0, 7); c.fill(); } }),
    () => haina([[30, 0], [226, 0], [226, 230], [30, 230]], unul(['#c8463c', '#e0c25a', '#4f86b8', '#f0efe8', '#6a4c86']), .1, () => { c.fillStyle = '#ffffff59'; c.fillRect(30, 205, 196, 8); })];
  fa.forEach((f, i) => { c.save(); c.translate(i % 3 * 256, i < 3 ? 256 : 0); f(); c.restore(); });
}
export function rufe(M) {
  const JOS = 1.63, SUS = JOS + 1.3, z = new Zidar(), panza = new T.MeshStandardMaterial({ map: dinCanvas(768, 512, pozaRufe, 8), roughness: .96, side: T.DoubleSide, alphaTest: .5 });
  for (const s of [-1, 1]) z.cutie(M.lemnUsa, .16, SUS + .5, .16, s * 3.45, (SUS + .5) / 2, 0, 0, 1); z.teava(M.bambus, [[-3.6, SUS, 0], [3.6, SUS, 0]], .05, 10);
  for (let x = -3.1; x < 2.9;) {
    const f = Math.floor(Math.random() * 6), w = HAINE[f][0] * intre(.8, 1.05), h = HAINE[f][1] * intre(.85, 1.05), g = new T.PlaneGeometry(w, h, 6, 6), p = g.attributes.position, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), k = b / h + .5; p.setXYZ(i, a, b - .035 * k * Math.cos(a / w * Math.PI), .035 * Math.sin(7 * a + 3 * x) + .02 * Math.sin(5 * b + x) + (1 - k) * intre(-.04, .04)); u.setXY(i, (f % 3 + u.getX(i)) / 3, (Math.floor(f / 3) + u.getY(i)) / 2); }
    g.computeVertexNormals(); z.forma(panza, g, new T.Matrix4().makeRotationY(intre(-.12, .12)).setPosition(x + w / 2, SUS - h / 2 - .02, intre(-.03, .03))); for (const s of [-.4, .4]) z.cutie(M.carlig, .025, .07, .03, x + w / 2 + s * w, SUS - .02, 0); x += w + intre(.06, .25);
  }
  return z.forme();
}
/* Țevile: cele de jos se sar, cele arcuite peste stradă se trec pe dedesubt. */
export function tevi(M) {
  const j = new Zidar(), s = new Zidar(); for (const d of [-.28, .28]) j.teava(M.teava, [[-40, .34, d], [0, .34, d], [40, .34, d]], .21, 14); for (let x = -36.8; x < 40; x += 6) j.cutie(M.beton, .5, .16, 1.2, x, .08, 0, 0, 1);
  const curba = new T.CatmullRomCurve3([[-9, -.3], [-8, 1.092], [-6.6, 1.82], [6.6, 1.82], [8, 1.092], [9, -.3]].map(([x, y]) => new T.Vector3(x, y, 0))).getPoints(40); for (const d of [-.25, .25]) s.teava(M.teava, curba.map(p => [p.x, p.y, d]), .2, 12); for (const x of [-5.6, 5.6]) s.cutie(M.fier, .14, 1.82, .14, x, .91, 0); return [j.forme(), s.forme()];
}
/* foi verticale cu iarba din poză; normala e în sus, ca să prindă lumina ca pământul */
function foi(lista) {
  const p = [], uv = [], ix = []; for (const { x = 0, z = 0, rot, lat, inalt, aplecat = [0, 0], poza: [u, v, w, h] } of lista) { const c = Math.cos(rot) * lat, s = Math.sin(rot) * lat, n = p.length / 3, [a, b] = aplecat; p.push(x - c, 0, z - s, x + c, 0, z + s, x + c + a, inalt, z + s + b, x - c + a, inalt, z - s + b); uv.push(u, v, u + w, v, u + w, v + h, u, v + h); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => +(i % 3 === 1)), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
}
const FIRE = [[0, .5, .5, -.49, 2.1], [.5, .5, .5, -.49, 1.9], [0, 1, .332, -.49, 1.45], [.332, 1, .334, -.49, 2], [.666, 1, .334, -.49, 1.6]];
export const manunchi = () => foi(Array.from({ length: 13 }, (_, i) => { const f = FIRE[i % 5], rot = intre(0, 6.28), r = Math.sqrt(Math.random()) * .55, inalt = intre(.1, .185); return { x: Math.cos(rot * 3.7) * r, z: Math.sin(rot * 3.7) * r, rot, inalt, lat: inalt * f[4] * .62, aplecat: [intre(-.035, .035), intre(-.035, .035)], poza: f }; }));
export const smocUscat = () => foi([0, 1, 2].map(i => ({ rot: i * Math.PI / 3, lat: .45, inalt: .55, poza: [0, 0, 1, 1] })));
