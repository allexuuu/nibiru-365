/* Regulile alergării, fără nimic desenat: viteză, benzi, sărituri, viraje, obstacole, monede și jandarmii din spate. */
import { JUM, BENZI, REGULI as G, strange, spre } from './date.js';
const PAS = 1 / 60;
export class Alergare {
  /* ev: ce se aude și se vede când se întâmplă ceva */
  constructor(traseu, ev) { this.traseu = traseu; this.ev = ev; this.st = 'incarca'; this.nou(); }
  nou() { Object.assign(this, { s: -20, x: 0, banda: 1, y: 0, vy: 0, jos: 0, v: G.vStart, dist: 0, monede: 0, scor: 0, jd: 30, vinovat: 0, zguduit: 0, impiedicat: 0, intoarce: false, sareIar: 0, atins: 0, cadere: false, tMort: 0, timp: 0, inCos: false, pasi: 0 }); }
  start() { Object.assign(this, { st: 'fuga', s: -10, x: 0, banda: 1, y: 0, vy: 0, jd: 9 }); }
  get b() { return this.traseu.acum; }
  get viteza() { return this.v * (this.inCos ? G.vant : 1); }

  comanda(c) {
    if (this.st !== 'fuga') return; const b = this.b;
    if (c === 'st' || c === 'dr') {
      if (b.fin !== 'portal' && this.s > b.lung - G.viraj) { if (b.fin === c) this.intoarce = true; else this.#zgarie(); return; }
      const n = this.banda + (c === 'dr' ? 1 : -1); if (n < 0 || n > 2) this.zguduit = Math.max(this.zguduit, .1); else this.banda = n;
    } else if (c === 'sus') { if (this.y > .01) this.sareIar = .18; else { this.vy = this.inCos ? G.sarituraCos : G.saritura; this.y = .02; this.jos = 0; this.ev.sare(); } }
    else { this.jos = G.alunecare; this.vy = Math.min(this.vy, G.caderea); this.ev.aluneca(); }
  }
  /* prima greșeală aduce jandarmii aproape; a doua, în cinci secunde, înseamnă prins */
  #zgarie() { if (this.vinovat > 4.2) return; if (this.vinovat > 0) return this.#gata('Te-au prins jandarmii'); this.vinovat = G.iertare; this.impiedicat = .38; this.zguduit = .35; this.jd = 2.1; this.v = Math.max(10, this.v * .82); this.ev.zgarie(); }
  #gata(motiv, cadere = false) { if (this.st !== 'fuga') return; this.st = 'mort'; this.tMort = 0; this.cadere = cadere; if (!cadere && !this.inCos) this.jd = Math.min(this.jd, 2.6); this.ev.prins(motiv); }

  pas(dt) { for (; dt > 1e-6 && this.st === 'fuga'; dt -= PAS) this.#pasMic(Math.min(dt, PAS)); }
  #pasMic(dt) {
    const s0 = this.s, d = this.viteza * dt; this.timp += dt; this.v = Math.min(G.vMax, this.v + G.accel * dt); this.s += d; this.dist += d; this.scor += d * (this.inCos ? 2 : 1);
    this.vinovat = Math.max(0, this.vinovat - dt); this.zguduit = Math.max(0, this.zguduit - dt); this.jd += ((this.vinovat > 0 ? 2.3 : this.dist < 25 ? 2.6 : 9) - this.jd) * spre(1.1, dt);
    let b = this.b; const semn = b.fin === 'dr' ? 1 : -1;
    if (this.intoarce && this.s >= b.lung + JUM - .8 - BENZI[this.banda] * semn) {
      /* colțul: locul din strada veche se citește cu măsurile celei noi */
      const u = this.traseu.urmeaza, p = b.punct(this.x, this.s).sub(u.p0); this.s = p.dot(u.spre); this.x = p.dot(u.lat); this.banda = this.x < -1.1 ? 0 : this.x > 1.1 ? 2 : 1; this.intoarce = false; this.traseu.treci(); b = this.b; this.ev.strada(b.strada);
    } else if (b.fin === 'portal') { if (this.s > b.lung - 1) return this.ev.portal(); } else if (this.s > b.lung + 2 * JUM - .7) return this.#gata('Ai ratat virajul');
    if (this.y > 0 || this.vy > 0) { this.vy -= G.gravitatie * dt; this.y = Math.max(0, this.y + this.vy * dt); if (!this.y) { this.vy = 0; this.atins = .22; this.ev.pas(); if (this.sareIar > 0) { this.sareIar = 0; this.comanda('sus'); } } }
    for (const k of ['sareIar', 'atins', 'jos', 'impiedicat']) this[k] = Math.max(0, this[k] - dt); this.x += (BENZI[this.banda] - this.x) * spre(15, dt);
    const { s, y } = this; if (y < .05 && b.goluri.some(g => s > g[0] && s < g[1])) return this.#gata('Ai căzut în groapă', true);
    for (const o of b.obstacole) { if (o.lovit || o.s <= s0 - .1 || o.s > s + .35 || Math.abs(o.x - this.x) >= o.lat + .15) continue; if (o.tip === 'jos' ? y > .55 : o.tip === 'sus' && this.jos > 0) continue; o.lovit = true; if (o.tip === 'plin') return this.#gata('Te-ai oprit în decor'); this.#zgarie(); if (this.st !== 'fuga') return; }
    for (const m of b.monede) if (!m.luata && Math.abs(m.s - s) < .9 && Math.abs(m.x - this.x) < 1 && Math.abs(m.y - y - .5) < 1.25) { m.luata = true; this.monede++; this.scor += G.moneda; this.ev.moneda(m, this.monede % 8); }
    if (!this.inCos && this.y <= .05 && !this.jos && !this.impiedicat) { const ritm = strange(this.v / 10, 1, 1.5); this.pasi += dt * ritm; if (this.pasi > .2667) { this.pasi = 0; this.ev.pas(); } }
  }
  /* după ce a fost prins: cade în groapă sau jandarmii îl ajung */
  pasMort(dt) { this.tMort += dt; if (this.cadere) this.y -= (6 + this.tMort * 26) * dt; this.jd += (1.3 - this.jd) * spre(2.5, dt); }
}
