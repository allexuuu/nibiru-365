/* Drumul: bucăți de stradă legate prin viraje, cu obstacole, monede, gropi și câte un portal la capăt. Bucățile noi se zidesc din mers, câte puțin în fiecare cadru. */
import { varf } from '../../nucleu/gl.js';
import { T } from '../../nucleu/lume3d.js';
import { JUM, PIESA, BENZI, REGULI, intre, unul } from './date.js';
import { loc } from './copii.js';
import { GROPI } from './materiale.js';
export const inainte = h => new T.Vector3(Math.sin(h * Math.PI / 2), 0, -Math.cos(h * Math.PI / 2)), dreapta = h => new T.Vector3(Math.cos(h * Math.PI / 2), 0, Math.sin(h * Math.PI / 2));

class Bucata {
  constructor(p0, h, piese, fin) { this.p0 = p0; this.h = h; this.piese = piese; this.lung = piese * PIESA; this.fin = fin; this.spre = inainte(h); this.lat = dreapta(h); this.m = new T.Matrix4().makeRotationY(-h * Math.PI / 2).setPosition(p0); this.g = new T.Group(); this.g.matrixAutoUpdate = false; this.g.matrix.copy(this.m); this.obstacole = []; this.monede = []; this.goluri = []; this.copii = []; this.oameni = []; this.gata = false; }
  punct(x, s, y = 0, t = new T.Vector3()) { return t.copy(this.p0).addScaledVector(this.lat, x).addScaledVector(this.spre, s).setY(y); }
}

export class Traseu {
  constructor(scena, copii, zidari, A) {
    this.scena = scena; this.copii = copii; this.zidari = zidari; this.A = A; this.lumi = { cartier: this.#gol(), nibiru: this.#gol() }; this.fel = 'cartier'; this.lumina = new T.PointLight('#ff4fb0', 0, 30); this.lumina.position.y = -500; scena.add(this.lumina);
    this.geoPortal = new T.CircleGeometry(4.1, 48); this.matPortal = new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: { ceas: { value: 0 }, roz: { value: new T.Color('#ff3d9a') }, noapte: { value: new T.Color('#1b0a4a') } }, vertexShader: varf({ duce: { 'vec2 c': 'uv * 2. - 1.' } }),
      fragmentShader: 'varying vec2 c; uniform float ceas; uniform vec3 roz, noapte; void main(){ float r = length(c), u = atan(c.y, c.x), brate = (.5 + .5 * sin(3. * u + 11. * r - 4. * ceas)) * (.5 + .5 * sin(5. * u - 7. * r + 2.3 * ceas)); gl_FragColor = vec4(mix(noapte, roz, brate) + 1.4 * smoothstep(.35, 0., r) * vec3(1., .85, 1.), smoothstep(1., .93, r)); }' });
  }
  #gol() { return { lista: [], parcurs: 0, nr: 0, lucru: null, deFacut: [], i: 0 }; }
  get L() { return this.lumi[this.fel]; }
  get bucati() { return this.L.lista; }
  get acum() { return this.L.lista[this.L.i]; }
  get urmeaza() { return this.L.lista[this.L.i + 1]; }
  /* Pregătește un cartier sau un festival de la zero. Nu se vede până la „arata”. */
  pregateste(fel) { const L = this.lumi[fel]; for (const b of L.lista) this.#scoate(fel, b); Object.assign(L, this.#gol()); this.zidari[fel].reia?.(); this.#adauga(fel, new T.Vector3(), 0); if (fel === 'cartier') while (L.lista.length < 3 && this.urmatoarea(fel)); }
  arata(fel) { this.fel = fel; for (const f in this.lumi) for (const b of this.lumi[f].lista) b.g.visible = f === fel && b.gata; this.#aprindePortalul(); }
  #aprindePortalul() { const b = this.bucati.find(q => q.fin === 'portal'); this.lumina.intensity = b ? 160 : 0; if (b) b.punct(0, b.lung - 5, 4, this.lumina.position); }
  urmatoarea(fel) {
    const L = this.lumi[fel], u = L.lista.at(-1); if (u.fin === 'portal') return false; const h = u.h + (u.fin === 'dr' ? 1 : -1), colt = u.punct(0, u.lung + JUM); this.#adauga(fel, colt.addScaledVector(inainte(h), JUM), h); if (fel === this.fel) this.#aprindePortalul(); return true;
  }
  #adauga(fel, p0, h) {
    const L = this.lumi[fel], prima = !L.nr, n = fel === 'nibiru' ? 26 : prima ? 5 : Math.floor(intre(4, 7)); L.parcurs += n * PIESA; const b = new Bucata(p0, h, n, fel === 'nibiru' || L.parcurs > REGULI.portalDupa ? 'portal' : h > 0 ? 'st' : h < 0 ? 'dr' : unul(['st', 'dr'])); b.prima = prima; b.nr = L.nr++; b.fel = fel; b.g.visible = false; this.scena.add(b.g);
    if (b.fin === 'portal') { this.pune(b, 'portal', 0, b.lung - 1); const d = new T.Mesh(this.geoPortal, this.matPortal); d.position.set(0, 3.4, 1 - b.lung); b.g.add(d); } L.lista.push(b); L.deFacut.push(b);
  }
  /* zidește ce a rămas, dar nu mai mult de „ms” milisecunde într-un cadru */
  lucreaza(ms) {
    const gata = performance.now() + ms; for (const fel of [this.fel, this.fel === 'cartier' ? 'nibiru' : 'cartier']) { const L = this.lumi[fel]; while (L.deFacut.length) { const b = L.deFacut[0]; L.lucru ??= this.zidari[fel].bucata(b, this); if (L.lucru.next().done) { L.lucru = null; L.deFacut.shift(); b.gata = true; b.g.visible = fel === this.fel; b.g.updateMatrixWorld(true); } if (performance.now() > gata) return false; } } return true;
  }
  #scoate(fel, b) { this.scena.remove(b.g); this.copii[fel].scoate(b.copii); b.g.traverse(o => { if (o.alMeu) o.geometry.dispose(); if (o.alMeuDoarCopii) o.dispose(); }); b.scos = true; }
  /* după viraj: rămâne în spate doar strada abia părăsită, iar în față mai apare una */
  treci() { const L = this.L; if (++L.i > 1) { this.#scoate(this.fel, L.lista.shift()); L.i--; } while (L.lista.length - L.i < 3 && this.urmatoarea(this.fel)); }
  #gropi() { let i = 0; for (const b of this.bucati) for (const [a, c] of b.goluri) { if (i > 5) return; const p = b.punct(-1.75, a), q = b.punct(1.75, c); GROPI.value[i++].set(Math.min(p.x, q.x), Math.min(p.z, q.z), Math.max(p.x, q.x), Math.max(p.z, q.z)); } while (i < 6) GROPI.value[i++].set(0, 0, -1, -1); }

  /* unelte pentru zidari: „s” = câți metri de la începutul străzii */
  pune(b, nume, x, s, rot = 0, k = 1, y = 0, culoare, kx = k) { const c = this.copii[b.fel].pune(nume, loc(x, y, -s, rot, k, kx).premultiply(b.m), culoare); b.copii.push(c); return c; }
  obstacol(b, nume, banda, s, tip, { rot = 0, k = 1, lat = .95, jos = 0, ascuns = false } = {}) { const x = banda === null ? 0 : BENZI[banda]; if (!ascuns) this.pune(b, nume, x, s, rot, k); b.obstacole.push({ s, x, lat: banda === null ? 4 : lat, tip, jos, nume }); }
  bani(b, banda, s, cate = 6, arc = 0) { const nume = b.fel === 'nibiru' ? 'moneda_nb' : 'moneda_ro'; for (let i = 0; i < cate; i++) { const y = .55 + arc * Math.sin(Math.PI * i / (cate - 1)), la = s + i * 1.35; b.monede.push({ s: la, x: BENZI[banda], y, luata: false, c: this.pune(b, nume, BENZI[banda], la, 0, 1, y) }); } }
  pas(dt) { this.matPortal.uniforms.ceas.value += dt; if (this.fel === 'cartier') this.#gropi(); }
  opreste() { for (const f in this.lumi) for (const b of this.lumi[f].lista) this.#scoate(f, b); this.geoPortal.dispose(); this.matPortal.dispose(); }
}
