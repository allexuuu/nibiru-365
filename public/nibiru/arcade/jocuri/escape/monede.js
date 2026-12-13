/* Monedele: 50 de bani în cartier și moneda cu N la festival. Fiecare e o singură formă. */
import { centrat } from '../../nucleu/pete2d.js';
import { T } from '../../nucleu/lume3d.js';
import { CEAS, dinCanvas, modifica } from './materiale.js';
import { mergeGeometries } from '/nibiru/arcade/biblioteci/three/extra/BufferGeometryUtils.js';
const RAZA = .3, SUS = .3;
const cerc = r => new T.Shape().absarc(0, 0, r, 0, Math.PI * 2, false), gaura = r => new T.Path().absarc(0, 0, r, 0, Math.PI * 2, true);
const gros = (forma, adanc, tesit, curbe) => new T.ExtrudeGeometry(forma, { depth: adanc, bevelEnabled: tesit > 0, bevelThickness: tesit, bevelSize: tesit, bevelSegments: curbe > 20 ? 2 : 1, curveSegments: curbe }).translate(0, 0, -adanc / 2);
/* se învârt din placa video: toate odată, trei radiani pe secundă */
const ROTIRE = { antet: 'uniform float ceas; vec3 rotit(vec3 p){ float c = cos(3. * ceas), s = sin(3. * ceas); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }', beginnormal_vertex: '+objectNormal = rotit(objectNormal);', begin_vertex: '+transformed = rotit(transformed);' };
const aur = (culoare, rug, lumina, extra) => modifica(new T.MeshStandardMaterial({ color: culoare, metalness: 1, roughness: rug, emissive: lumina, emissiveIntensity: .7, ...extra }), 'moneda', { ceas: CEAS }, ROTIRE);
const una = l => mergeGeometries(l.map(g => { const r = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(r.attributes)) if (!['position', 'normal', 'uv'].includes(k)) r.deleteAttribute(k); return r; })).translate(0, SUS, 0);
export const monede = {
  nibiru(curbe) {
    const cati = curbe > 20 ? 72 : 36;
    const inel = cerc(RAZA); inel.holes.push(gaura(RAZA - .035)); const N = new T.Shape([[-.105, -.13], [-.06, -.13], [-.06, .04], [.06, -.13], [.105, -.13], [.105, .13], [.06, .13], [.06, -.04], [-.06, .13], [-.105, .13]].map(p => new T.Vector2(...p)));
    const zimti = Array.from({ length: cati }, (_, i) => { const a = i / cati * Math.PI * 2; return new T.BoxGeometry(.012, .02, .05).rotateZ(a).translate(-Math.sin(a) * RAZA, Math.cos(a) * RAZA, 0); });
    return [{ geo: una([gros(cerc(RAZA), .045, .012, curbe)]), mat: aur('#d9a640', .38, '#2c1a00') }, { geo: una([gros(inel, .066, .008, curbe), gros(N, .07, .006, 2), ...zimti]), mat: aur('#f2bf55', .24, '#3d2400') }];
  },
  lei() {
    const fata = dinCanvas(256, 256, c => { c.fillStyle = '#caa04a'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#7a5a1c'; c.lineWidth = 7; c.beginPath(); c.arc(128, 128, 112, 0, 7); c.stroke(); centrat(c); for (const [t, marime, y, x, cul] of [['50', 112, 112, 128, '#6e4f16'], ['BANI', 40, 186, 128, '#6e4f16'], ['50', 112, 108, 124, 'rgba(255,240,190,.5)']]) { c.fillStyle = cul; c.font = `bold ${marime}px Arial`; c.fillText(t, x, y); } });
    const disc = s => new T.CircleGeometry(RAZA * .92, 32).rotateY(s > 0 ? 0 : Math.PI).translate(0, 0, s * .025);
    return [{ geo: una([new T.CylinderGeometry(RAZA * .92, RAZA * .92, .05, 32, 1, true).rotateX(Math.PI / 2)]), mat: aur('#f2bf55', .24, '#3d2400') }, { geo: una([disc(1), disc(-1)]), mat: aur('#ffe7a0', .32, '#3d2800', { map: fata, metalness: .85, emissiveIntensity: .6 }) }];
  },
};
