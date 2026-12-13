/* Regulile cursei: viteză, linii, săritură, turbo, vieți, combo, puncte și trecerea prin portal. Nu desenează nimic; anunță prin „ev”. */
import { T } from '../../nucleu/lume3d.js';
import { intre01, strange } from './unelte.js';
const ORIZONT = 420, VITEZA_TREN = 42, f = new T.Vector3();

export class Cursa {
  constructor(ev) {
    Object.assign(this, { ev, stare: 'incarca', lume: null, s: 0, viteza: 20, linie: 0, x: 0, vx: 0, y: 0, vy: 0, timp: 0, zguduit: 0, turbo: 0, scut: 0, clipeste: false, ritm: 1, cadere: 0, inSalt: 0, urmatoarea: null });
    this.delaZero();
  }
  delaZero() { Object.assign(this, { scor: 0, combo: 0, monede: 0, vieti: 3, energie: 0, nivel: 0, distanta: 0, lumi: 1, prinse: 0 }); }
  get multiplicator() { return 1 + Math.min(7, Math.floor(this.combo / 12)); }
  get merge() { return this.stare === 'cursa' || this.stare === 'salt'; }
  porneste() { this.delaZero(); Object.assign(this, { stare: 'cursa', linie: 0, x: 0, vx: 0, y: 0, vy: 0, turbo: 0, scut: 2, zguduit: 0, clipeste: false, ritm: 1, viteza: 26, s: 6, cadere: 0 }); }
  laMeniu() { Object.assign(this, { stare: 'meniu', linie: 0, x: 0, vx: 0, y: 0, vy: 0, turbo: 0, zguduit: 0, ritm: 1, viteza: 15, cadere: 0 }); }

  schimba(parte) { if (this.stare !== 'cursa') return; const l = strange(this.linie + parte, -1, 1); if (l !== this.linie) { this.linie = l; this.ev.linie(); } }
  sare() { if (this.merge && this.y < .05) { this.vy = 9.6; this.ev.salt(); } }
  daTurbo() { if (this.stare === 'cursa' && this.energie >= 1 && this.turbo <= 0) { this.turbo = 5; this.ev.turbo(); } }

  /* Un pas de timp. Căderea de la final merge încetinit (ritm). */
  pas(dt) {
    const { lume, stare } = this, tr = lume.tr, d = dt * this.ritm, inainte = this.s; this.timp += dt;
    if (stare !== 'cadere' && stare !== 'final') {
      const tinta = stare === 'meniu' ? 15 : stare === 'salt' ? 120 : 43 + Math.min(26, this.nivel * 5) + (this.turbo > 0 ? 36 : 0);
      /* la vale prinde viteză, la deal o pierde */
      const deal = stare === 'cursa' ? tr.inainte(this.s, f).y * 13 : 0; this.viteza = strange(this.viteza + ((tinta - this.viteza) * (stare === 'salt' ? 2 : .5) - deal) * d, tinta * .62, tinta * 1.55); this.s += this.viteza * d;
    }
    this.turbo = Math.max(0, this.turbo - d); if (this.turbo > 0) this.energie = this.turbo / 5;
    this.scut = Math.max(0, this.scut - d); if (this.scut <= 0) this.clipeste = true; this.zguduit = Math.max(0, this.zguduit - d * 1.8);
    this.vx += ((this.linie * tr.latime(this.s) - this.x) * 130 - this.vx * 19) * d; this.x += this.vx * d;
    if (this.y > 0 || this.vy > 0) { this.vy -= 22 * d; this.y += this.vy * d; if (this.y <= 0) { this.y = this.vy = 0; this.zguduit = Math.max(this.zguduit, .18); } }
    if (this.merge) { this.distanta += this.viteza * d; this.scor += this.viteza * d * (this.turbo > 0 ? 1 : .5); }
    if (stare === 'cursa') this.#atinge(inainte, d);
    else if (stare === 'salt') { this.inSalt += d; if (this.s > tr.lung - 300) this.s = 20; if (this.inSalt > 2.4 && this.urmatoarea) this.ev.ajuns(this.urmatoarea); }
    else if (stare === 'cadere') { this.cadere += dt; this.ritm = .45; if (this.cadere > 2) { this.stare = 'final'; this.ritm = .1; this.ev.final(); } }
    else if (stare === 'meniu' && this.s > tr.lung - 330) this.s = 30;
  }
  /* Intră în tunelul dintre lumi; lumea următoare se construiește între timp. */
  salt() { Object.assign(this, { stare: 'salt', inSalt: 0, linie: 0, x: 0, urmatoarea: null }); }
  ajunge(lume) { Object.assign(this, { lume, s: 6, stare: 'cursa', urmatoarea: null, linie: 0, x: 0, scut: 1.4 }); }

  #lovit(ce, l) {
    if (this.turbo > 0) { if (ce !== 'gol') { this.scor += 150; this.ev.sfaramat(); } return; }
    if (this.scut > 0) return;
    this.vieti--; this.combo = 0; this.scut = 2; this.zguduit = 1; this.viteza *= .62; this.ev.lovit(ce, l);
    if (this.vieti <= 0) { this.stare = 'cadere'; this.cadere = 0; this.ev.cade(); }
  }
  #ia(l) {
    l.gata = true;
    if (l.fel === 'moneda') { this.monede++; this.combo++; this.scor += 25 * this.multiplicator; this.energie = Math.min(1, this.energie + .012); this.ev.moneda(l); return; }
    const puncte = l.obiect.puncte * this.multiplicator; this.scor += puncte; this.combo += 5; this.energie = Math.min(1, this.energie + .09); this.prinse++; this.ev.obiect(l, puncte);
  }
  #atinge(inainte, d) {
    const { lume, s } = this, tr = lume.tr, O = lume.obstacole, w = tr.latime(s);
    for (const g of O.goluri) if (s > g.de && s < g.pana && Math.abs(this.x - g.linie * w) < 1.3 && this.y < 1.2) { this.#lovit('gol'); if (this.linie === g.linie) this.linie = g.linie ? 0 : Math.random() < .5 ? -1 : 1; break; }
    while (O.prima < O.lista.length && O.lista[O.prima].gata) O.prima++;
    for (let i = O.prima; i < O.lista.length && this.stare === 'cursa'; i++) {
      const l = O.lista[i]; if (l.s > s + ORIZONT) break; if (l.gata) continue; const tren = l.fel === 'tren', unde = tren ? l.acum ?? l.s + 400 : l.s;
      if (unde < s - 12 && l.s < s - 12) { l.gata = true; continue; }
      const lateral = Math.abs(this.x - l.linie * tr.latime(unde));
      if (tren) { if (s > l.s - 250) { l.acum = (l.acum ?? l.s + 190) - VITEZA_TREN * d; if (Math.abs(l.acum - s) < 2.6 && lateral < 1.6 && this.y < 1.5) { l.gata = true; this.#lovit('tren', l); } } continue; }
      if (l.s > s + 1.2 || l.s <= inainte - .8) continue; const turbo = this.turbo > 0;
      if (l.fel === 'moneda' || l.fel === 'obiect') { if (lateral < (turbo ? 8 : 1.55) && Math.abs(this.y + 1.15 - l.y) < (turbo ? 3 : 1.4)) this.#ia(l); }
      else if (l.fel === 'stanca') { if (lateral < 1.5 && this.y < 1.9) { l.gata = true; this.#lovit('stanca', l); } }
      else if (lateral < 1.5 && this.y < .75) { l.gata = true; this.#lovit('laser', l); }
    }
    if (this.stare === 'cursa' && s >= lume.capat) {
      const poarta = lume.porti.reduce((a, b) => Math.abs(b.linie * w - this.x) < Math.abs(a.linie * w - this.x) ? b : a, lume.porti[1]); this.nivel++; this.lumi++; this.scor += 1500; this.ev.portal(poarta.id);
    }
  }
}
export const inclinat = c => ({ x: strange(c.vy * .025, -.2, .25), y: -c.vx * .02, z: -c.vx * .028 }), iute = v => intre01((v - 35) / 70);
