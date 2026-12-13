/* Lumea întreagă: aduce fișierele, pune epava, marea, țărmul și cerul la un loc și le desenează în fiecare cadru. */
import { LUMEA } from './date.js';
import { AER_DUBLU, PLACA, varf } from '../../nucleu/gl.js';
import { T, v3, culoare, zar, TUR } from './unelte.js';
import { pachet, descarca } from './pachet.js';
import { Umbre, STRAT } from './umbre.js';
import { Cer } from './cer.js';
import { Marea, valLa } from './marea.js';
import { Stropi, Scantei } from './stropi.js';
import { epava, lucruri, leagana } from './epava.js';
import { tarm, POARTA } from './tarm.js';
import { Plutitoare, Public } from './plutitoare.js';
import { Randare, luminaDe } from './randare.js';
import { Corp } from './selly.js';
import { Casca, formeCasca } from './casca.js';
import { panze, deInot, vopseste, imbraca } from './tinute.js';

const TABLE = ['aerial_grass_rock_diff', 'coast_sand_01_diff', 'rock_face_03_diff', 'rusty_metal_04_diff'];
const OAMENI = LUMEA;

const CAP = v3();
export class Lume {
  constructor(panza, A, baza, oprire) {
    const r = this.r = new T.WebGLRenderer({ canvas: panza, antialias: false, stencil: false, ...PLACA }); r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.autoClear = true; r.setClearColor(0, 1);
    Object.assign(this, { A, baza: baza + 'm2/', oprire, t: 0, bucurie: 0, tex: {}, R: {}, loc: v3(-10.5, 6, 9.5) }); this.scena = new T.Scene(); this.scena.matrixWorldAutoUpdate = false; this.umbre = new Umbre(A); this.adanc = culoare('#033a66'); this.treapta = A.trepte[A.inceput]; this.centru = v3(); this.inalt = { value: 900 }; this.ms = 0;
  }
  expunere() { return luminaDe(this.cer.nume); }
  async #poza(cale, { culori, tivit = true, intors = true, aniso = this.A.d(8, 4) } = {}) { const i = new Image(); i.src = this.baza + cale; await i.decode(); const t = new T.Texture(i); if (culori) t.colorSpace = T.SRGBColorSpace; if (tivit) t.wrapS = t.wrapT = T.RepeatWrapping; t.flipY = intors; t.anisotropy = aniso; t.needsUpdate = true; return t; }
  async #aduna(lista, pas) { let gata = 0; await Promise.all(lista.map(async ([unde, nume, p]) => { unde[nume] = await p; pas?.(++gata / lista.length); })); if (this.oprire.aborted) throw this.oprire.reason; }

  async incarca(pas) {
    const { A, tex, R, baza, scena, r } = this, d = A.dosar, bin = n => pachet(`${baza}${n}.bin`, this.oprire);
    this.cer = new Cer(A, r, scena, baza, this.umbre, POARTA); const cerul = this.cer.pregateste('zi');
    await this.#aduna([...TABLE.map(n => [tex, n, this.#poza(`${d}t/${n}.webp`, { culori: n.endsWith('diff') })]), [tex, 'carena', this.#poza(`${d}carena.webp`, { culori: true, tivit: false })], [tex, 'apa', this.#poza('apa.webp')], [tex, 'copaci', this.#poza('copaci.webp', { culori: true, tivit: false })], [tex, 'fata1', this.#poza('fata-1.webp', { culori: true, tivit: false, intors: false })], [tex, 'fata2', this.#poza('fata-2.webp', { culori: true, tivit: false, intors: false })], [R, 'roz', this.#poza('roz.webp').then(t => t.image)],
      ...['epava', 'tarm', 'costum', 'casca'].map(n => [R, n, bin(d + n)]), ...['barca', 'salvare', 'salupa', 'miscari', 'fata'].map(n => [R, n, bin(n)]), [R, 'copaci', descarca(baza + 'copaci.bin', this.oprire)], [R, 'cer', cerul], ...['800 40px DiveLat', '40px Anton', '600 16px DiveTxt'].map((f, i) => [{}, i, document.fonts.load(f, 'AȘ').catch(() => {})])], k => pas(.75 * k));
    tex.nisip = tex.coast_sand_01_diff.clone(); tex.nisip.repeat.set(60, 60); const respira = async k => { pas(k); await new Promise(g => setTimeout(g)); if (this.oprire.aborted) throw this.oprire.reason; };
    this.marea = new Marea(A, scena, tex.apa, this.cer.dir); this.stropi = new Stropi(A, scena); this.scantei = new Scantei(scena, this.cer.pata, this.inalt); await this.seFace('zi'); await respira(.78);
    epava(this); await respira(.81); tarm(this); await respira(.84); this.plut = new Plutitoare(this); this.monede = new Monede(this); this.#raze(); this.casti = formeCasca(R.casca); await this.corpul('nibiru'); await respira(.88);
    this.post = new Randare(r, A); for (const t of Object.values(tex)) { r.initTexture(t); if (performance.now() - this.ms > 30) { await respira(.9); this.ms = performance.now(); } }
    await this.#incalzeste(scena); pas(.97); await this.#proba(); pas(1); R.epava = R.tarm = R.copaci = R.costum = R.casca = R.barca = R.salvare = R.salupa = null;
  }
  async #incalzeste(ce) { const c = new T.PerspectiveCamera(60, 1, .1, 4000); c.layers.enable(1); c.position.set(-30, 25, 60); c.lookAt(0, 8, 0); c.updateMatrixWorld(); this.lucru = this.r.compileAsync(ce, c, this.scena); await this.lucru; this.lucru = null; if (this.oprire.aborted) throw this.oprire.reason; }
  /* Desenează tot o dată, și ce e ascuns, pe o imagine de 4 pixeli: abia la primul desen își termină placa video programele. */
  async #proba() {
    const { r, scena, post } = this, ascunse = [], c = new T.PerspectiveCamera(100, 1, .1, 4000); c.layers.enable(1); scena.traverse(o => { if (!o.visible) { o.visible = true; ascunse.push(o); } }); scena.updateMatrixWorld();
    for (const [y, fel] of [[26, 1], [-1.5, 0]]) { c.position.set(-26, y, 40); c.lookAt(0, y - 4, 0); c.updateMatrixWorld(); this.umbre.cadru(r, scena, this.cer.dir, this.loc, this.loc, 0, true); this.marea.U.dedesubt.value = y < 0 ? 1 : 0; if (y > 0) this.marea.rasfrange(r, scena, c, this.treapta.oglinda, 0, true); post.fel = fel; post.cadru(scena, c, 'zi', this.cer.dir, y < 0, 0); }
    for (const o of ascunse) o.visible = false; r.setRenderTarget(null); await new Promise(g => setTimeout(g)); if (this.oprire.aborted) throw this.oprire.reason;
  }
  /* Obiectele de pe punte și oamenii vin după ce a apărut meniul. */
  async restul() {
    const { A, tex, R, baza, r } = this, bin = n => pachet(`${baza}${n}.bin`, this.oprire), atlas = culori => ({ culori, tivit: false, intors: false });
    await this.#aduna([[R, 'obiecte', bin('obiecte')], [R, 'public', bin(A.dosar + 'public')], [tex, 'lucruri_d', this.#poza('obiecte-d.webp', atlas(true))], [tex, 'lucruri_a', this.#poza('obiecte-a.webp', atlas())], [tex, 'lucruri_n', this.#poza('obiecte-n.webp', atlas())], ...OAMENI.map(n => [tex, 'om-' + n, this.#poza(`om-${n}.webp`, atlas(true))])]);
    for (const n in tex) if (/^(om-|lucruri)/.test(n)) { r.initTexture(tex[n]); await new Promise(g => setTimeout(g, 20)); } if (this.oprire.aborted) return;
    /* se fac într-o scenă deoparte, se pregătesc și abia apoi apar */
    const deoparte = new T.Group(), adevarata = this.scena; const K = Object.create(this, { scena: { value: deoparte } }); lucruri(K); this.formeLucruri = K.formeLucruri; this.matLucruri = K.matLucruri; const oameni = new Public(K, this.plut); await this.#incalzeste(deoparte); for (const c of [...deoparte.children]) adevarata.add(c); this.oameni = oameni; this.plut.geamanduri(); R.public = R.obiecte = null;
    for (const c of ['apus', 'noapte']) { await new Promise(g => setTimeout(g, 400)); if (this.oprire.aborted) return; await this.cer.pregateste(c); }
  }
  /* Selly în ținuta cerută. Costumul de baie are alt corp, adus doar când e nevoie. */
  async corpul(id) {
    const inot = id === 'baie', fel = inot ? 'inot' : 'costum'; this.corpuri ??= {};
    if (!this.corpuri[fel]) {
      const date = inot ? await pachet(this.baza + 'inot.bin', this.oprire) : this.R.costum; if (this.oprire.aborted) throw this.oprire.reason; const casca = new Casca(this, this.casti), m = inot ? deInot(this) : panze(this, casca.ud), c = new Corp(date, this.R.miscari, m); c.panze = m; c.casca = casca; c.prinde(casca.el, 'Head'); this.corpuri[fel] = c; c.afara.visible = inot; if (inot) { await this.#incalzeste(c.afara); this.scena.add(c.afara); } else this.scena.add(c.afara);
    }
    const c = this.corpuri[fel]; if (!inot && c.tinuta !== id) { c.tinuta = id; vopseste(c, id); imbraca(this, c, id); } for (const x of Object.values(this.corpuri)) x.afara.visible = x === c; return this.corp = c;
  }
  async seFace(nume) { if (this.cer.nume === nume) return false; await this.cer.pune(nume); if (this.oprire.aborted) throw this.oprire.reason; const { c } = this.cer; this.marea.cer(c, this.cer.adancul); this.stropi.cer(c, this.cer.dir); this.adanc.set(c.adanc); this.tonRaze?.set(c.clar).lerp(culoare('#fff'), .35); if (this.plut) this.plut.matPasare.emissiveIntensity = c.pasari; return true; }
  impact(p, f, viteza, v) { this.stropi.lovitura(p.x, p.z, this.t, f, viteza, v); this.marea.lovitura(p.x, p.z, this.t, .45 + .8 * f); }
  artificiu(x, y, z, k) { this.scantei.artificiu(x, y, z, this.t, k); }
  /* razele de soare de sub apă, un singur obiect care merge cu camera */
  #raze() {
    const loc = [], u = [], faza = [], ix = [], o = new T.Object3D(), v = v3(); for (let i = 0; i < 16; i++) { const l = zar(.175, .625), f = zar(9); o.position.set(zar(-6.5, 6.5), -3.6, zar(-6.5, 6.5)); o.rotation.set(.12, zar(3), .28); o.updateMatrix(); for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { v.set(x * l, y * 8 - 4, 0).applyMatrix4(o.matrix); loc.push(v.x, v.y, v.z); u.push((x + 1) / 2, y); faza.push(f); } ix.push(...[0, 1, 2, 0, 2, 3].map(k => k + 4 * i)); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(loc, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('faza', new T.Float32BufferAttribute(faza, 1)); g.setIndex(ix); this.tonRaze = culoare('#bff');
    this.raze = new T.Mesh(g, new T.ShaderMaterial({ ...AER_DUBLU, forceSinglePass: true, blending: T.AdditiveBlending, uniforms: { ceas: this.cer.U.ceas, ton: { value: this.tonRaze } }, vertexShader: varf({ primeste: ['float faza'], duce: { 'vec2 u': 'uv', 'float f': 'faza' } }), fragmentShader: 'uniform float ceas; uniform vec3 ton; varying vec2 u; varying float f; void main() { gl_FragColor = vec4(ton * .05 * u.y * u.y * smoothstep(1., .75, u.y) * (1. + sin(.9 * ceas + 7. * f)) * smoothstep(0., .5, min(u.x, 1. - u.x)), 1.); }' }));
    this.raze.visible = false; this.raze.renderOrder = 6; this.raze.frustumCulled = false; this.scena.add(this.raze);
  }
  masoara(l, h, puncte) { const r = this.r; r.setPixelRatio(puncte * this.treapta.puncte); r.setSize(l, h, false); const k = r.getPixelRatio(); this.post.masoara(l * k, h * k, k); this.post.fel = this.treapta.colturi; this.inalt.value = h * k; }
  /* dt = cât a trecut în lume (poate curge mai încet decât ceasul adevărat) */
  cadru(dt, cam, taiat) {
    const { t, r, scena, treapta: q, corp } = this, ochi = cam.position, sub = ochi.y < valLa(ochi.x, ochi.z, t); this.n = (this.n || 0) + 1;
    this.cer.cadru(t, ochi, sub, this.loc); this.marea.cadru(t, cam, sub); this.stropi.cadru(t); this.scantei.cadru(t); this.plut.cadru(t); leagana(this.salupa, t); this.monede.cadru(t); this.restOameni = (this.restOameni || 0) + dt; if (this.oameni && this.n % q.oameniLa === 0) { this.oameni.cadru(this.restOameni, this.bucurie); this.restOameni = 0; }
    if (this.A.mic) this.fund.visible = sub;   // pe telefon apa e opacă de sus, deci nisipul se desenează numai de sub ea
    this.raze.visible = sub; if (sub) this.raze.position.set(ochi.x, 0, ochi.z);
    /* o singură dată pe cadru, nu la fiecare din cele trei desene ale lumii */
    scena.updateMatrixWorld(); this.centru.setFromMatrixPosition(corp.os.Hips.matrixWorld).lerp(CAP.setFromMatrixPosition(corp.os.Head.matrixWorld), .4); this.umbre.cadru(r, scena, this.cer.dir, this.loc, this.centru, q.umbraLa, !sub);
    if (!sub && ochi.y > .05) this.marea.rasfrange(r, scena, cam, q.oglinda, q.oglindaLa, taiat); this.post.cadru(scena, cam, this.cer.nume, this.cer.dir, sub, t);
  }
  /* Dacă se iese în mijlocul pregătirii materialelor, three.js trebuie lăsat întâi să termine verificarea lor. */
  opreste() { this.lucru ? this.lucru.then(() => this.#elibereaza()) : this.#elibereaza(); }
  #elibereaza() {
    for (const c of Object.values(this.corpuri || {})) c.opreste(); for (const x of [this.cer, this.marea, this.stropi, this.scantei, this.oameni, this.post, this.umbre]) x?.opreste(); for (const t of Object.values(this.tex)) t.dispose();
    this.scena.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const t of [m.map, m.emissiveMap]) t?.dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); }); this.scena.environment = null; this.r.setRenderTarget(null); this.r.dispose(); this.r.forceContextLoss();
  }
}

/* Cele șase monede de pe drumul săriturii. */
class Monede {
  constructor({ scena }) {
    this.toate = Array.from({ length: 6 }, () => ({ loc: v3(), vie: false })); this.o = new T.Object3D(); const lac = o => new T.MeshPhysicalMaterial(o), stea = new T.Shape(Array.from({ length: 10 }, (_, i) => new T.Vector2(Math.sin(i * TUR / 10), Math.cos(i * TUR / 10)).multiplyScalar(i % 2 ? .085 : .19))), fata = s => new T.ExtrudeGeometry(stea, { depth: .02, bevelEnabled: false }).rotateY(s < 0 ? Math.PI : 0).translate(0, 0, .035 * s);
    this.bucati = [[new T.CylinderGeometry(.3, .3, .07, 32).rotateX(Math.PI / 2), lac({ color: '#ff2f95', emissive: '#ff1f8a', emissiveIntensity: .55, roughness: .25, clearcoat: 1 })], [new T.TorusGeometry(.3, .05, 10, 40), lac({ color: '#ffd9ee', metalness: .7, roughness: .2 })], [fata(1), new T.MeshBasicMaterial()], [fata(-1), new T.MeshBasicMaterial()]].map(([g, m]) => { const i = new T.InstancedMesh(g, m, 6); i.frustumCulled = false; i.visible = false; i.layers.set(STRAT.numaiAici); scena.add(i); return i; });
  }
  ascunde() { for (const m of this.toate) m.vie = false; for (const b of this.bucati) b.visible = false; }
  cadru(t) { const vii = this.toate.some(m => m.vie); this.toate.forEach((m, i) => { this.o.position.copy(m.loc); this.o.rotation.y = 3 * t % TUR; this.o.scale.setScalar(m.vie ? .8 : 0); this.o.updateMatrix(); for (const b of this.bucati) b.setMatrixAt(i, this.o.matrix); }); for (const b of this.bucati) { b.visible = vii; b.instanceMatrix.needsUpdate = true; } }
}
