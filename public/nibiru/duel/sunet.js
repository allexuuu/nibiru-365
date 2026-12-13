/* Sunetul duelului: cântă o singură piesă odată, din fișierul casei de discuri sau, fără fișier, din ritmul ei.
   const s = new Muzica({ laStop }); await s.canta(piesa, deLaMs) → true dacă se aude; s.opreste(); s.gata().
   Prima dată se cheamă dintr-o atingere, altfel telefonul nu lasă sunetul să pornească. */
import { Sunet } from '/nibiru/album/joc.js';
import { harta, INTRARE, PAS_MS } from '/nibiru/album/sim.js';

const AVANS = 180;   // ms până la prima bătaie: cât îi ia sunetului să ajungă la boxă

export class Muzica {
  constructor({ laStop } = {}) { this.s = new Sunet(false); this.laStop = laStop; this.rand = 0; this.ceas = 0; }
  get merge() { return !!this.ceas; }
  async canta(p, deLa = 0) {
    this.opreste(); const eu = ++this.rand, s = this.s; s.trezeste(); if (!s.c) return false;
    const asteapta = (x, ms) => Promise.race([x, new Promise(r => setTimeout(r, ms))]);
    if (s.c.state !== 'running') await asteapta(s.c.resume().catch(() => {}), 1500);
    delete s.buf[0]; await asteapta(s.incarca([p]), 4000);
    if (eu !== this.rand || !s.c || s.c.state !== 'running') return false;
    const H = harta([p]), note = H.ev.filter(e => !e.tip), dinFisier = !!s.buf[0], t0 = performance.now() - INTRARE * PAS_MS + AVANS - (dinFisier ? 0 : deLa), gataLa = t0 + H.piese[0].stop * PAS_MS;
    let i = 0; s.porneste(H, [p], t0);
    const pas = () => {
      const acum = performance.now(); if (s.c?.state !== 'running' || acum > gataLa) { this.opreste(); return this.laStop?.(); }
      s.mergi(acum);
      for (; i < note.length && t0 + note[i].t * PAS_MS < acum + 120; i++) if (!dinFisier && t0 + note[i].t * PAS_MS > acum - 40) s.nota({ ...note[i], piesa: 0 }, true);
    };
    pas(); this.ceas = setInterval(pas, 25); return true;
  }
  opreste() { this.rand++; clearInterval(this.ceas); this.ceas = 0; try { this.s.opreste(); } catch (e) {} }
  // gongul de pe ecranul mare, când se vede rezultatul
  gong() { const s = this.s; if (s.c?.state !== 'running') return; const t = s.c.currentTime; [[98, .24, 3], [147, .13, 2.4], [233, .08, 1.8], [311, .05, 1.2], [523, .025, .7]].forEach(([f, v, d]) => s.osc('sine', f, t, d, s.env(t, v, .004, d - .1, s.iesire))); }
  gata() { this.opreste(); this.s.gata(); }
}
