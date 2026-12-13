/* Blocul de unde fuge Selly: fațada, casa scării, apartamentul și balconul, cu ușile care se deschid în introducere. */
import { T } from '../../nucleu/lume3d.js';
import { BLOC_Z, ETAJ, SOCLU } from './date.js';
import { fatada, stilNou } from './blocuri.js';
import { loc } from './copii.js';
const PI2 = Math.PI / 2, JOS = 3.3, SUS = 5.9, LAT = 24, ADANC = 11;
export function casa(z, M, b, traseu) {
  const Z = d => BLOC_Z + d, K = M.casa, U = {}, stil = stilNou(true), acop = SOCLU + 5 * ETAJ + .45, usa = [JOS, JOS + 2.12], cutie = (m, w, h, d, x, y, dz, pas = 1) => z.cutie(m, w, h, d, x, y, Z(dz), 0, pas);
  fatada(z, M, [LAT, Z(0), -LAT, Z(0)], 5, stil, { goluri: [[LAT - .8, LAT + .8, 0, 2.35]], plin: [[LAT - 1.6, LAT + 1.6]] }); fatada(z, M, [-LAT, Z(ADANC), LAT, Z(ADANC)], 5, stil, { goluri: [[LAT - 8.6, LAT - 3.6, JOS, JOS + 2.85]] }); fatada(z, M, [LAT, Z(ADANC), LAT, Z(0)], 5, stil, { capat: true }); fatada(z, M, [-LAT, Z(0), -LAT, Z(ADANC)], 5, stil, { capat: true });
  z.podea(M.acoperis, -LAT, Z(0), LAT, Z(ADANC), acop - .05, 6); for (const [w, d, x, dz] of [[2 * LAT + .5, .5, 0, 0], [2 * LAT + .5, .5, 0, ADANC], [.5, ADANC + .5, -LAT, ADANC / 2], [.5, ADANC + .5, LAT, ADANC / 2]]) cutie(M.beton, w, .16, d, x, acop + .03, dz, 3);
  /* intrarea */
  cutie(M.beton, 2.8, .16, 1.6, 0, 2.62, -.8, 2); cutie(M.lampa, .3, .12, .2, 0, 2.48, -.25); cutie(M.beton, 2 * LAT, .06, 1.4, 0, .03, -.7, 3); cutie(M.trotuar, 3, .06, 1.4, 0, .03, -2.1, 3); for (const s of [-1, 1]) cutie(M.beton, .12, 2.35, .25, s * .86, 1.17, -.1); cutie(M.beton, 1.84, .12, .25, 0, 2.38, -.1);
  const lemn = M.lemnUsa, balama = (geo, mat, x, y, dz) => { const g = new T.Group(), m = new T.Mesh(geo, mat); m.castShadow = true; m.alMeu = true; g.add(m); g.position.set(x, y, Z(dz)); b.g.add(g); return g; };
  U.bloc = balama(new T.BoxGeometry(1.5, 2.28, .05).translate(.75, 1.14, 0), [lemn, lemn, lemn, lemn, K.usabloc, K.usabloc], -.75, 0, 0);
  /* casa scării */
  const D = 1.45, goluri = (m, xa, za, xb, zb, j, s, g = [], l = 1.6, h = 2.6) => z.cuGoluri(m, xa, Z(za), xb, Z(zb), j, s, g, l, h); goluri(K.scara, -D, 7.5, -D, 0, 0, 6.05, [[3.95, 4.85, 3.3, 5.45]], 3, 3.05); goluri(K.scara, D, 0, D, 7.5, 0, 6.05, [], 3, 3.05); goluri(K.scara, -D, 0, D, 0, 0, 6.05, [[.65, 2.25, 0, 2.35]], 3, 3.05); goluri(K.scara, D, 7.5, -D, 7.5, 0, 6.05, [], 3, 3.05);
  cutie(M.tavan, 2 * D, .1, 7.5, 0, 6.05, 3.75); cutie(M.lampa, .14, .14, .14, 0, 5.93, 5.5); z.podea(K.mozaic, -D, Z(0), D, Z(1.6), .02, 1.2); for (let i = 1; i < 5; i++) cutie(K.mozaic, 2 * D, .15 * i, .2, 0, .075 * i, 1.5 + .2 * i); cutie(K.mozaic, 2 * D, .6, 1.4, 0, .3, 3.1); cutie(K.mozaic, 2 * D, .2, 1.3, 0, 1.85, 6.85); cutie(K.mozaic, 2 * D, .2, 3.8, 0, 3.2, 1.9);
  const pas = 2.4 / 9, panta = Math.atan2(1.35, 2.4); for (let i = 0; i < 9; i++) { cutie(K.mozaic, 1.38, .15, pas, .74, .675 + .15 * i, 3.8 + (i + .5) * pas); cutie(K.mozaic, 1.38, .15, pas, -.74, 2.025 + .15 * i, 6.2 - (i + .5) * pas); }
  for (const [x, y, rot] of [[.74, 1.255, -panta], [-.74, 2.605, panta]]) z.inclinata(K.mozaic, 1.38, .16, Math.hypot(2.4, 1.35), x, y, Z(5), rot, 1);
  for (const [x, y0] of [[.06, .6], [-.06, 3.3]]) { z.teava(M.mana, [[x, y0 + .92, Z(3.8)], [x, 2.87, Z(6.2)]], .03); for (let i = 0; i < 10; i++) cutie(M.balustrada, .02, .9, .02, x, y0 + (1.95 - y0) * i / 9 + .45, 3.8 + 2.4 * i / 9); }
  z.teava(M.mana, [[.1, 4.22, Z(3.8)], [D, 4.22, Z(3.8)]], .03); for (let x = .15; x < D; x += .12) cutie(M.balustrada, .02, .9, .02, x, 3.75, 3.8);
  for (const [m, w, h, x, y, dz] of [[K.usa, .9, 2.1, -1, 1.65, 3.1], [K.usa, .9, 2.1, 1, 1.65, 3.1], [K.usa, .9, 2.1, 1, 4.35, 3.1], [K.cutii, 1.25, .83, 1, 1.45, .9]]) z.tablou(m, w, h, x * (D - .02), y, Z(dz), -x * PI2);
  U.apartament = balama(new T.BoxGeometry(.05, 2.12, .9).translate(0, 1.06, .45), [K.usa, K.usa, lemn, lemn, lemn, lemn], -D, JOS, 2.65);
  /* apartamentul: holul și sufrageria */
  for (const [m, x0, d0, xb, d1, y] of [[K.parchet, -6.9, 2.2, -D, 4, JOS + .005], [K.parchet, -8.8, 4, -3.4, 10.6, JOS + .005], [M.beton, -8.6, 10.6, -3.6, 11.9, JOS]]) z.podea(m, x0, Z(d0), xb, Z(d1), y, 1.6); cutie(M.tavan, 5.5, .1, 1.8, -4.17, SUS + .05, 3.1); cutie(M.tavan, 5.4, .1, 6.6, -6.1, SUS + .05, 7.3);
  for (const [xa, za, xb, zb, g] of [[-6.9, 2.2, -D, 2.2], [-D + .001, 2.2, -D + .001, 4, [.45, 1.35, ...usa]], [-D, 4, -6.9, 4, [4.05, 5.15, ...usa]], [-6.9, 4, -6.9, 2.2], [-8.8, 4, -3.4, 4, [2.2, 3.3, ...usa]], [-3.4, 4, -3.4, 10.6], [-3.4, 10.6, -8.8, 10.6, [1.8, 3.6, JOS, JOS + 2.25]], [-8.8, 10.6, -8.8, 4]]) goluri(K.tapet, xa, za, xb, zb, JOS, SUS, g ? [g] : []);
  cutie(M.beton, 5, 1, .12, -6.1, JOS + .5, 11.9, 2); for (const x of [-8.6, -3.6]) cutie(M.beton, .12, 1, 1.3, x, JOS + .5, 11.25, 2); cutie(M.beton, 5.2, .15, 1.45, -6.1, SUS + .1, 11.25, 2);
  U.balcon = [[-5.2, 1, 0], [-7, -1, .5]].map(([x, s, u0]) => { const g = new T.PlaneGeometry(.9, 2.25), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, u0 + u.getX(i) / 2); return balama(g.rotateY(Math.PI).translate(-s * .45, 1.125, 0), K.balcon, x, JOS, 10.6); });
  z.tablou(K.covor, 1.5, 2, -8.78, JOS + 1.45, Z(7.1), PI2); cutie(M.lemnCasa, .5, 2.25, 3.3, -3.66, JOS + 1.125, 7.8); z.tablou(K.vitrina, 3.3, 2.25, -3.92, JOS + 1.125, Z(7.8), -PI2);
  for (const [n, x, dz, rot] of [['canapea', -8.25, 7.1, PI2], ['tv', -3.95, 9.9, -PI2 - .5], ['masuta', -7.2, 7.1, 0]]) b.copii.push(traseu.copii.cartier.pune(n, loc(x, JOS, Z(dz), rot).premultiply(b.m))); b.usi = U; return U;
}
