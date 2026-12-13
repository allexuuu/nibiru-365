/* Regulile și fizica unui drum, fără nimic desenat: mers, sărituri, lifturi, porți, cutii, butoane, bălți, monede și ușile de la capăt.
   Merge în pași egali de 1/60 s, deci se joacă la fel pe orice telefon (și se poate verifica din afara paginii). */
import { ASTRO, OM } from './niveluri.js';
export const PAS = 1 / 60;
const LIPIT = 1e-4, GREUTATE = 38, MERS = 6.4, SALT = 14.3, PRAG = .36;
const APA = .68; /* cât de plin e pătratul unei bălți */
/* Cine moare în ce: balta roz îl arde pe festivalier, cea turcoaz pe astronaut, noroiul pe amândoi. */
const ucide = (fel, cine) => fel === 'noroi' || fel === (cine === OM ? 'roz' : 'turcoaz');
const peste = (a, b) => a.x < b.x + b.w - LIPIT && a.x + a.w > b.x + LIPIT && a.y < b.y + b.h - LIPIT && a.y + a.h > b.y + LIPIT;
const spre = (v, tinta, pas) => v + Math.sign(tinta - v) * Math.min(pas, Math.abs(tinta - v));
const intre01 = v => Math.max(0, Math.min(1, v));

export class Partida {
  #celule = new Map(); #evenimente = []; #a = []; #b = []; #proba = { x: 0, y: 0, w: 0, h: 0 }; #tinta = { x: 0, y: 0, w: 0, h: 0 }; #locuri = []; #mobile;
  constructor(nivel) {
    this.nivel = nivel; this.t = 0; this.sfarsit = null; this.adunate = [0, 0];
    this.eroi = nivel.start.map(([x, y], cine) => ({ cine, x: x - .35, y, vx: 0, vy: 0, w: .7, h: 1.6, jos: true, fata: 1, iarta: 0, vrea: 0, tinut: false, laUsa: false, impinge: false }));
    this.cutii = nivel.cutii.map(([x, y]) => ({ x, y, w: 1.1, h: 1.1, vy: 0, fixata: false }));
    this.lifturi = nivel.lifturi.map(d => ({ d, x: d.din[0], y: d.din[1], w: d.w, h: d.h, k: 0, sens: 1, sta: 0, ritm: d.viteza / Math.hypot(d.pana[0] - d.din[0], d.pana[1] - d.din[1]) }));
    this.butoane = nivel.butoane.map(() => false); this.manete = nivel.manete.map(() => false); this.luate = nivel.monede.map(() => false);
    this.#mobile = [...this.eroi, ...this.cutii]; this.#locuri = this.#mobile.map(() => [0, 0]);
  }

  /* --- ce e solid în jurul unui corp --- */
  #celula(col, rand) {
    const cheie = col * 1000 + rand; let c = this.#celule.get(cheie);
    if (c === undefined) {
      const { lat, harta } = this.nivel, fel = col < 0 || col >= lat ? 'zid' : harta[rand]?.[col];
      this.#celule.set(cheie, c = fel ? { x: col, y: rand, w: 1, h: fel === 'zid' ? 1 : APA } : null);
    }
    return c;
  }
  #ziduri(c, lista) {
    lista.length = 0;
    const x1 = Math.floor(c.x + c.w + .1), y0 = Math.floor(c.y - .5), y1 = Math.floor(c.y + c.h + .1);
    for (let x = Math.floor(c.x - .1); x <= x1; x++) for (let y = y0; y <= y1; y++) { const p = this.#celula(x, y); if (p) lista.push(p); }
    return lista;
  }
  #solide(c, lista, fara) { this.#ziduri(c, lista); lista.push(...this.lifturi); for (const q of this.cutii) if (q !== fara) lista.push(q); return lista; }
  #liber(x, y, w, h, fara) { const p = this.#proba; p.x = x; p.y = y; p.w = w; p.h = h; return !this.#solide(p, this.#b, fara).some(s => peste(p, s)); }

  /* --- mișcare --- */
  #impinge(cutie, dx) {
    if (cutie.fixata || !this.#liber(cutie.x + dx, cutie.y + .02, cutie.w, cutie.h - .04, cutie)) return false;
    for (const e of this.eroi) if (peste(this.#proba, e) && (e.x + e.w / 2 - (cutie.x + cutie.w / 2)) * dx > 0) return false;
    cutie.x += dx; return true;
  }
  #lateral(e, dx) {
    e.x += dx; e.impinge = false;
    for (const s of this.#solide(e, this.#a, null)) {
      if (!peste(e, s)) continue;
      const varf = s.y + s.h, treapta = varf - e.y;
      if (e.jos && treapta > 0 && treapta <= PRAG && this.#liber(e.x, varf + LIPIT, e.w, e.h, null)) { e.y = varf + LIPIT; continue; }
      const langa = () => { e.x = dx > 0 ? s.x - e.w - LIPIT : s.x + s.w + LIPIT; };
      if (e.jos && e.y < varf - .3 && this.cutii.includes(s)) { e.impinge = true; if (this.#impinge(s, dx * .62)) { langa(); e.vx *= .8; continue; } }
      langa(); e.vx = 0;
    }
  }
  #vertical(c, dy, fara) {
    c.y += dy; c.jos = false;
    for (const s of this.#solide(c, this.#a, fara)) {
      if (!peste(c, s)) continue;
      if (dy <= 0) { c.y = s.y + s.h + LIPIT / 2; c.jos = true; } else c.y = s.y - c.h - LIPIT;
      c.vy = 0;
    }
  }

  /* --- mecanisme --- */
  #pornit(canal) { return !canal || this.nivel.butoane.some((b, i) => b.canal === canal && this.butoane[i]) || this.nivel.manete.some((m, i) => m.canal === canal && this.manete[i]); }
  #apasari() {
    const z = this.#proba;
    this.nivel.butoane.forEach((b, i) => {
      z.x = b.x - .55; z.y = b.y; z.w = 1.1; z.h = .3; const apasat = this.#mobile.some(c => peste(c, z));
      for (const c of this.cutii) if (!c.fixata && peste(c, z) && Math.abs(c.x + c.w / 2 - b.x) < .4) { c.fixata = true; c.x = b.x - c.w / 2; this.#spune('fixat', i); }
      if (apasat !== this.butoane[i]) { this.butoane[i] = apasat; this.#spune(apasat ? 'apasa' : 'lasa', i); }
    });
    this.nivel.manete.forEach((m, i) => { if (this.manete[i]) return; z.x = m.x - .35; z.y = m.y; z.w = .7; z.h = 1; if (this.eroi.some(e => peste(e, z))) { this.manete[i] = true; this.#spune('maneta', i); } });
  }
  #lift(l) {
    const { d } = l, merge = this.#pornit(d.canal), pas = l.ritm * PAS; let k = l.k;
    if (!d.singur) k += merge ? pas : -pas;
    else if (merge) { if (l.sta > 0) l.sta -= PAS; else { k += l.sens * pas; if (k >= 1 || k <= 0) { l.sens = k >= 1 ? -1 : 1; l.sta = 1.1; } } }
    k = intre01(k); if (d.poarta) return this.#poarta(l, k);
    const x = d.din[0] + (d.pana[0] - d.din[0]) * k, y = d.din[1] + (d.pana[1] - d.din[1]) * k, dx = x - l.x, dy = y - l.y;
    if (!dx && !dy) { l.k = k; return; }
    const z = this.#tinta; z.x = x; z.y = y; z.w = l.w; z.h = l.h; let prins = false;
    /* Cine stă pe lift merge cu el; cine e lovit din lateral e împins; cine ar fi strivit oprește liftul. */
    this.#mobile.forEach((c, i) => { this.#locuri[i][0] = c.x; this.#locuri[i][1] = c.y; c.calare = c.x < l.x + l.w && c.x + c.w > l.x && Math.abs(c.y - (l.y + l.h)) < .06 && c.vy <= .01; });
    for (const c of this.#mobile) if (c.calare) { c.x += dx; c.y = y + l.h + LIPIT / 2; } else if (peste(c, z)) { if (dy && !dx) prins = true; else c.x += dx; }
    if (!prins && dy > 0) prins = this.#mobile.some(c => c.calare && this.#ziduri(c, this.#b).some(s => peste(c, s)));
    if (prins) { this.#mobile.forEach((c, i) => { [c.x, c.y] = this.#locuri[i]; }); if (d.singur) { l.sens *= -1; l.sta = .3; } return; }
    l.x = x; l.y = y; l.k = k;
  }
  #poarta(l, k) {
    const { d } = l, z = this.#tinta; z.h = Math.max(.12, d.h * (1 - k)); z.x = l.x; z.y = d.din[1] + d.h - z.h; z.w = l.w;
    if (k < l.k && this.#mobile.some(c => peste(c, z))) return; /* nu se închide peste cineva */
    l.y = z.y; l.h = z.h; l.k = k;
  }

  /* --- un erou --- */
  #erou(e, c) {
    const incotro = (c.dreapta ? 1 : 0) - (c.stanga ? 1 : 0);
    if (incotro) e.fata = incotro;
    e.vx = spre(e.vx, incotro * MERS, (incotro ? 60 : 70) * PAS);
    /* Săritura iartă: merge și dacă apeși puțin înainte să atingi podeaua sau puțin după margine; ridici degetul, sari mai jos. */
    e.vrea = c.sus && !e.tinut ? .12 : Math.max(0, e.vrea - PAS); e.iarta = e.jos ? .09 : Math.max(0, e.iarta - PAS);
    if (e.vrea > 0 && e.iarta > 0) { e.vy = SALT; e.vrea = e.iarta = 0; e.jos = false; this.#spune('sare', e.cine); }
    if (!c.sus && e.tinut && e.vy > 5) e.vy *= .55;
    e.tinut = !!c.sus;
    const eraJos = e.jos, cadere = e.vy; e.vy = Math.max(-24, e.vy - GREUTATE * PAS);
    if (Math.abs(e.vx) > .01) this.#lateral(e, e.vx * PAS); else e.impinge = false;
    this.#vertical(e, e.vy * PAS, null);
    if (e.jos && !eraJos && cadere < -6) this.#spune('cade', e.cine);
    this.#urmari(e);
  }
  #urmari(e) {
    const rand = Math.floor(e.y - .1), talpi = this.nivel.harta[rand];
    for (const x of [e.x + .14, e.x + e.w / 2, e.x + e.w - .14]) {
      const fel = talpi?.[Math.floor(x)];
      if (fel && fel !== 'zid' && e.y < rand + .95 && ucide(fel, e.cine)) { this.sfarsit = 'mort'; this.#spune('mort', e.cine, fel); return; }
    }
    const z = this.#proba; z.w = z.h = 1;
    this.nivel.monede.forEach((m, i) => { if (m.cine !== e.cine || this.luate[i]) return; z.x = m.x - .5; z.y = m.y - .5; if (peste(e, z)) { this.luate[i] = true; this.adunate[e.cine]++; this.#spune('moneda', e.cine, i); } });
    const [ux, uy] = this.nivel.usi[e.cine], la = e.jos && Math.abs(e.x + e.w / 2 - ux) < .7 && Math.abs(e.y - uy) < .6;
    if (la !== e.laUsa) { e.laUsa = la; this.#spune(la ? 'usa' : 'pleaca', e.cine); }
  }
  #spune(fel, cine, ce) { this.#evenimente.push({ fel, cine, ce }); }

  /* Un pas de 1/60 s. comenzi = [{ stanga, dreapta, sus }, { … }]; întoarce ce s-a întâmplat (lista se refolosește la pasul următor). */
  pas(comenzi) {
    const ev = this.#evenimente; ev.length = 0; if (this.sfarsit) return ev;
    this.t += PAS; this.#apasari();
    for (const l of this.lifturi) this.#lift(l);
    for (const c of this.cutii) { c.vy = Math.max(-22, c.vy - GREUTATE * PAS); this.#vertical(c, c.vy * PAS, c); }
    for (const e of this.eroi) this.#erou(e, comenzi[e.cine]);
    if (!this.sfarsit && this.eroi[ASTRO].laUsa && this.eroi[OM].laUsa) { this.sfarsit = 'ajuns'; this.#spune('ajuns'); }
    return ev;
  }
  get monede() { return this.adunate[0] + this.adunate[1]; }
}
