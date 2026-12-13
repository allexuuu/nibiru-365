/* Ce plutește și ce zboară: bărcile LOZANA, colacii mari portocalii, mingile roz, geamandurile și pescărușii. */
import { LUMEA } from './date.js';
import { dupa, inLoc } from '../../nucleu/insertii.js';
import { AER } from '../../nucleu/gl.js';
import { T, desen, zar, strans } from './unelte.js';
import { forma } from './pachet.js';
import { lumineaza, STRAT, fara } from './umbre.js';
import { valLa } from './marea.js';

const BARCI = [[10, 26, 2.6], [-44, 30, .5], [34, 33, 3.05], [-72, 24, 2.2]], SALVARI = [[-27, 57, 1.2], [48, 44, -.9]], GEAMANDURI = [[-60, 55], [-25, 58], [10, 60], [45, 56]];
const MINGI = [[38, 24, .9], [52, 27, 1.1], [26, 30, .8], [58, 19, .7], [1, 13.6, 1], [-21, 13.5, .9], [-34, 33, 1.1], [15, 17, 1.2], [-48, 20, .8], [-3.4, 11.6, .7]];
const PASARI = 14;

export class Plutitoare {
  constructor(K) {
    const { scena, R, umbre } = K; this.toate = []; this.o = new T.Object3D(); const std = o => lumineaza(new T.MeshStandardMaterial(o), umbre);
    const mat = { barca_alb: std({ color: '#eef1f2', roughness: .35, side: T.DoubleSide }), copertina: std({ color: '#c4231b', roughness: .85, side: T.DoubleSide }), salvare: std({ color: '#e2541b', roughness: .55 }) };
    /* fiecare fel e o singură plasă repetată; „plute” ține minte unde stă fiecare */
    const fel = (g, m, plute, umbra = true) => { const i = new T.InstancedMesh(g, m, plute.length); i.frustumCulled = false; if (umbra) i.layers.enable(STRAT.umbra); else fara(i); scena.add(i); this.toate.push({ i, plute }); return i; };
    const pluta = ([x, z, ry], y, k = 1, inclin = [0, 0]) => ({ x, z, y, k, ry: ry ?? zar(6), faza: zar(9), inclin, m: new T.Matrix4() });
    this.barci = BARCI.map(b => pluta(b, .12)); for (const p of R.barca.m) fel(forma(p), mat[p.mat], this.barci); const salvari = SALVARI.map(s => pluta(s, .05)); for (const p of R.salvare.m) fel(forma(p), mat[p.mat], salvari);
    const nume = desen(512, 96, (x, l, h) => { x.fillStyle = '#b31d18'; x.font = '800 92px DiveLat, sans-serif'; x.textBaseline = 'middle'; x.fillText('LOZANA', 80, .55 * h); }), scris = std({ map: nume, ...AER });
    for (const s of [1, -1]) fel(new T.PlaneGeometry(2.6, .5).rotateY(s < 0 ? Math.PI : 0).translate(-.8, .62, s * 1.645), scris, this.barci, false);
    const coaja = desen(1024, 512, (x, l, h) => { x.fillStyle = '#ff1f7a'; x.fillRect(0, 0, l, h); x.globalAlpha = .35; x.drawImage(R.roz, 0, 0, l, h); x.globalAlpha = 1; x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '92px Anton'; for (const u of [.25, .75]) x.fillText('NIBIRU', u * l, .56 * h); });
    this.matMinge = lumineaza(new T.MeshPhysicalMaterial({ map: coaja, roughness: .16, clearcoat: 1, clearcoatRoughness: .08, envMapIntensity: 1.2 }), umbre); const bila = this.bila = new T.SphereGeometry(1, 32, 22);
    fel(bila, this.matMinge, MINGI.map(([x, z, k]) => { const p = pluta([x, z], .55 * k, k); p.minge = new T.Matrix4().makeRotationFromEuler(new T.Euler(.3, zar(6), .2)); return p; }));
    /* patru mingi mari care apar doar la „Păpușa” */
    this.mari = [0, 1, 2, 3].map(() => { const m = new T.Mesh(bila, this.matMinge); m.visible = false; m.rotation.set(.3, zar(6), .2); m.layers.enable(STRAT.umbra); scena.add(m); return m; });
    this.geamanduri = () => fel(K.formeLucruri.ocean_buoy, K.matLucruri, GEAMANDURI.map(g => pluta(g, -.3, .602)));
    const pana = this.pana = new T.BufferGeometry(); pana.setAttribute('position', new T.Float32BufferAttribute([0, 0, .28, -.12, 0, -.2, .12, 0, -.2, 0, 0, .1, -.75, 0, -.12, -.1, 0, -.14, 0, 0, .1, .1, 0, -.14, .75, 0, -.12], 3)); pana.computeVertexNormals(); pana.setAttribute('varf', new T.Float32BufferAttribute([0, 0, 0, 0, 1, 0, 0, 0, 1], 1));
    const m = this.matPasare = new T.MeshStandardMaterial({ color: '#e9ecee', side: T.DoubleSide, roughness: .8, emissive: '#cfd6dc', emissiveIntensity: .55 }); m.onBeforeCompile = s => { s.vertexShader = inLoc(dupa(s.vertexShader, { common: 'attribute float varf, bataie;' }), { begin_vertex: 'vec3 transformed = position; transformed.y += varf * bataie;' }); }; m.customProgramCacheKey = () => 'dive|pasari';
    this.pasari = new T.InstancedMesh(pana, m, PASARI); this.bataie = new T.InstancedBufferAttribute(new Float32Array(PASARI), 1); pana.setAttribute('bataie', this.bataie); this.pasari.frustumCulled = false; scena.add(fara(this.pasari)); this.tura = 0;
    this.zbor = Array.from({ length: PASARI }, () => ({ raza: zar(14, 59), sus: zar(24, 42), iute: zar(.08, .18) * (Math.random() < .5 ? -1 : 1), faza: zar(9), x: zar(-20, 30) }));
  }
  cadru(t) {
    const { o } = this, tura = ++this.tura;
    for (const { i, plute } of this.toate) {
      plute.forEach((p, k) => {
        if (p.tura !== tura) { const y = valLa(p.x, p.z, t); o.position.set(p.x, p.y + y, p.z); o.rotation.set(.35 * (valLa(p.x, p.z + 2, t) - y) + .02 * Math.sin(.9 * t + p.faza), p.ry, .35 * (y - valLa(p.x + 2, p.z, t)) + .025 * Math.sin(.7 * t + p.faza), 'XYZ'); o.scale.setScalar(p.k); o.updateMatrix(); p.m.copy(o.matrix); if (p.minge) p.m.multiply(p.minge); p.tura = tura; }
        i.setMatrixAt(k, p.m);
      }); i.instanceMatrix.needsUpdate = true;
    }
    o.scale.setScalar(1);
    this.zbor.forEach((p, k) => { const a = t * p.iute + p.faza, s = Math.sign(p.iute); o.position.set(p.x + p.raza * Math.cos(a), p.sus + 2 * Math.sin(.4 * t + p.faza), p.raza * Math.sin(a)); o.rotation.set(0, s > 0 ? Math.PI - a : -a, .35 * s, 'YXZ'); o.updateMatrix(); this.pasari.setMatrixAt(k, o.matrix); this.bataie.setX(k, .28 * Math.sin(6 * t + p.faza) * Math.max(0, Math.sin(.5 * t + 3 * p.faza))); });
    this.pasari.instanceMatrix.needsUpdate = this.bataie.needsUpdate = true;
  }
}

/* Oamenii din bărci și de pe epavă. Mișcările sunt gata socotite ca matrice, puse într-o textură: nu costă nimic procesorul. */
const PE_EPAVA = [[-29.6, 7.3, 6.8], [-28.3, 7.3, 6.5], [-38.6, 7.5, 6.4], [-48.5, 8.2, 4.8], [20.5, 7.3, 6.4], [22, 7.3, 6.7], [4.6, 9.5, 6.6]], ORDINE = LUMEA;
const NERV = `uniform sampler2D miscari; uniform vec2 cadre; attribute vec4 om; attribute vec2 skinIndexM, skinWeightM;
  mat4 osul(float os, float rand) { vec4 a = texture2D(miscari, vec2((3. * os + .5) / cadre.x, rand)), b = texture2D(miscari, vec2((3. * os + 1.5) / cadre.x, rand)), c = texture2D(miscari, vec2((3. * os + 2.5) / cadre.x, rand)); return transpose(mat4(a, b, c, vec4(0., 0., 0., 1.))); }
  mat4 trupul(float rand) { return skinWeightM.x * osul(skinIndexM.x, rand) + skinWeightM.y * osul(skinIndexM.y, rand); }`;
export class Public {
  constructor(K, plutitoare) {
    this.oameni = []; this.feluri = []; const cati = Object.fromEntries(ORDINE.map(n => [n, []])); let k = 0;
    const om = (barca, x, y, z, ry) => { const o = { barca, m: new T.Matrix4().makeRotationY(ry).setPosition(x, y, z), w: 0, prag: zar(), iute: zar(.85, 1.15), s: zar(6), a: zar(8) }; cati[ORDINE[k++ % ORDINE.length]].push(o); this.oameni.push(o); };
    for (const b of plutitoare.barci) for (let i = 0; i < 5; i++) om(b, -3.3 + 1.25 * i + zar(.3), .34, (i % 2 ? -.7 : .7) + zar(.2), 0); for (const [x, y, z] of PE_EPAVA) om(null, x, y, z, zar(-.3, .3));
    for (const p of K.R.public.m) {
      const g = forma({ ...p, os: null }), F = p.cl.stat.F, lat = 3 * p.oase, d = new Uint16Array(lat * 2 * F * 4), h = T.DataUtils.toHalfFloat; g.setAttribute('skinIndexM', new T.BufferAttribute(p.os, 2)); g.setAttribute('skinWeightM', new T.BufferAttribute(p.gr, 2, true));
      [p.cl.stat, p.cl.aplauze].forEach((c, i) => { for (let j = 0; j < c.M.length; j++) d[i * lat * F * 4 + j] = h(c.M[j]); }); const t = new T.DataTexture(d, lat, 2 * F, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true;
      const lista = cati[p.n], at = new T.InstancedBufferAttribute(new Float32Array(lista.length * 4), 4).setUsage(T.DynamicDrawUsage); g.setAttribute('om', at);
      const m = new T.MeshStandardMaterial({ map: K.tex['om-' + p.n], alphaTest: .4, side: T.DoubleSide, roughness: .75 });
      m.onBeforeCompile = s => { s.uniforms.miscari = { value: t }; s.uniforms.cadre = { value: new T.Vector2(lat, 2 * F) }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + NERV).replace('#include <beginnormal_vertex>', 'mat4 trup = om.z < .01 ? trupul(om.x) : om.z * trupul(om.y) + (1. - om.z) * trupul(om.x); vec3 objectNormal = normalize(mat3(trup) * normal);').replace('#include <begin_vertex>', 'vec3 transformed = (trup * vec4(position, 1.)).xyz;'); }; m.customProgramCacheKey = () => 'dive|public';
      const i = new T.InstancedMesh(g, m, lista.length); i.frustumCulled = false; i.layers.set(STRAT.numaiAici); K.scena.add(i); this.feluri.push({ i, at, t, lista, F, dur: [p.cl.stat.dur, p.cl.aplauze.dur] });
    }
    this.mm = new T.Matrix4();
  }
  cadru(dt, bucurie) {
    for (const { i, at, lista, F, dur } of this.feluri) {
      lista.forEach((o, k) => {
        o.w += ((bucurie > .8 * o.prag ? bucurie : 0) - o.w) * Math.min(1, 3 * dt); 
        /* om = rândul din „stă”, rândul din „aplaudă”, cât din al doilea; între două rânduri amestecă placa video */
        const rand = (s, d) => (.5 + s / d * (F - 1)) / (2 * F); at.setXYZW(k, rand(o.s, dur[0]), .5 + rand(o.a, dur[1]), strans(o.w), 0); i.setMatrixAt(k, o.barca ? this.mm.multiplyMatrices(o.barca.m, o.m) : o.m);
      }); at.needsUpdate = i.instanceMatrix.needsUpdate = true;
    }
  }
  opreste() { for (const f of this.feluri) f.t.dispose(); }
}
