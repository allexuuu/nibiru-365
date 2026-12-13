/* Firul jocului: funcții async care așteaptă cadre, nu milisecunde, și care pot fi întrerupte oricând. Plus regizorul camerei. */
import { T, v3, apropie, zar } from './unelte.js';
export class Intrerupt extends Error {}

export class Fir {
  constructor() { this.asteapta = []; this.ceasuri = new Set(); }
  /* așteaptă până „fa(dt, dtLume)” spune da */
  pana(fa) { return this.inchis ? Promise.reject(new Intrerupt()) : new Promise((gata, stop) => this.asteapta.push({ fa, gata, stop })); }
  stai(s) { return this.pana(dt => (s -= dt) <= 0); }
  cadru(dt, dtLume) { const acum = this.asteapta; this.asteapta = []; for (const a of acum) { let r; try { r = a.fa(dt, dtLume); } catch (e) { a.stop(e); continue; } r ? a.gata(r) : this.asteapta.push(a); } for (const c of [...this.ceasuri]) if ((c.s -= dt) <= 0) { this.ceasuri.delete(c); c.fa(); } }
  /* ceva de făcut mai târziu, pe ceasul jocului; se uită la întrerupere */
  peste(s, fa) { this.ceasuri.add({ s, fa }); }
  intrerupe() { const a = this.asteapta; this.asteapta = []; this.ceasuri.clear(); for (const x of a) x.stop(new Intrerupt()); }
  inchide() { this.inchis = true; this.intrerupe(); }
}

export class Regizor {
  constructor() { this.cam = new T.PerspectiveCamera(40, 1, .08, 4000); this.cam.layers.enable(1); this.loc = v3(0, 5, 50); this.tinta = v3(); this.camp = 40; this.zgaltaie = 0; }
  get inalt() { return this.cam.aspect < 1; }
  /* „unde(dt)” întoarce [locul camerei, spre ce se uită]; „urma” = cât rămâne în spate, în secunde */
  plan(unde, { camp = 38, urma = 0 } = {}) { this.unde = unde; this.urma = urma; this.vrea = camp; this.nou = true; this.taiat = true; }
  memo() { return { unde: this.unde, urma: this.urma, vrea: this.vrea }; }
  reia(m) { this.plan(m.unde, { camp: m.vrea, urma: m.urma }); }
  cadru(dt) {
    if (!this.unde) return; const [loc, tinta] = this.unde(dt), k = this.nou || !this.urma ? 1 : apropie(dt, 1 / this.urma), c = this.cam;
    this.loc.lerp(loc, k); this.tinta.lerp(tinta, k); this.camp += (this.vrea - this.camp) * (this.nou ? 1 : apropie(dt, 3)); this.nou = false; c.position.copy(this.loc);
    if (this.zgaltaie > 0) { this.zgaltaie -= dt; const z = .06 * Math.max(0, this.zgaltaie); c.position.x += zar(-z, z); c.position.y += zar(-z, z); }
    c.lookAt(this.tinta); if (c.fov !== this.camp) { c.fov = this.camp; c.updateProjectionMatrix(); } c.updateMatrixWorld();
  }
}
