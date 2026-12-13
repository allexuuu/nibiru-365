/* Sunetele cursei: vântul și huruitul care cresc cu viteza, plus efectele scurte. Totul e făcut pe loc, fără fișiere. */
import { audio, umpleCuZgomot } from '../../nucleu/sunet.js';

export class Sunete {
  constructor() { this.ctx = null; this.vol = .7; }
  /* Pornește abia la prima atingere; folosește același aparat audio ca restul aplicației. */
  trezeste() {
    const c = audio(); if (this.ctx) return c; this.ctx = c;
    this.iesire = c.createDynamicsCompressor(); this.muzica = c.createGain(); this.efecte = c.createGain(); this.muzica.connect(this.iesire); this.efecte.connect(this.iesire); this.iesire.connect(c.destination);
    this.fosnet = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = this.fosnet.getChannelData(0); umpleCuZgomot(d);
    const curent = (tip, frec, q) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.fosnet; s.loop = true; f.type = tip; f.frequency.value = frec; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(this.efecte); s.start(); return { s, f, g }; };
    this.vant = curent('bandpass', 600, .6); this.sine = curent('lowpass', 120, 4); this.volum(this.vol); return c;
  }
  volum(v) { this.vol = v; if (!this.ctx) return; this.muzica.gain.value = v; this.efecte.gain.value = v ? .55 : 0; }
  ton(tip, frec, cand, urca, vol, scade, { spre, filtru, unde = this.efecte } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), gata = cand + urca + scade; o.type = tip; o.frequency.setValueAtTime(frec, cand); if (spre) o.frequency.exponentialRampToValueAtTime(spre, gata);
    g.gain.setValueAtTime(1e-4, cand); g.gain.linearRampToValueAtTime(vol, cand + urca); g.gain.exponentialRampToValueAtTime(1e-4, gata); let n = o; if (filtru) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtru; n = o.connect(f); }
    n.connect(g).connect(unde); o.start(cand); o.stop(gata + .05);
  }
  fas(cand, vol, cat, frec, { tip = 'highpass', unde = this.efecte } = {}) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.fosnet; f.type = tip; f.frequency.value = frec; g.gain.setValueAtTime(vol, cand); g.gain.exponentialRampToValueAtTime(1e-4, cand + cat); s.connect(f).connect(g).connect(unde); s.start(cand, Math.random()); s.stop(cand + cat + .05);
  }
  mers(viteza, merge) {
    if (!this.ctx) return; const t = this.ctx.currentTime, lent = (p, v) => p.setTargetAtTime(v, t, .15);
    lent(this.vant.g.gain, merge ? Math.min(.22, viteza * .0022) : 0); lent(this.vant.f.frequency, 300 + viteza * 14); lent(this.sine.g.gain, merge ? .34 : 0); lent(this.sine.f.frequency, 70 + viteza * 1.6);
  }
  reda(nume, n = 0) { if (this.ctx) EFECTE[nume]?.(this, this.ctx.currentTime, n); }
  opreste() { if (!this.ctx) return; for (const c of [this.vant, this.sine]) { c.s.stop(); c.s.disconnect(); } for (const n of [this.iesire, this.muzica, this.efecte]) n.disconnect(); this.ctx = null; }
}
const semiton = (f, n) => f * 2 ** (n / 12);
const EFECTE = {
  moneda(S, t, n) { const f = semiton(780, Math.min(n, 14)); S.ton('triangle', f, t, .002, .16, .1); S.ton('sine', f * 2, t + .03, .002, .07, .14); },
  obiect(S, t, raritate) { [0, 4, 7, 12, 16].slice(0, 2 + raritate).forEach((n, i) => S.ton('triangle', semiton(523, n), t + i * .06, .003, .2, .35)); },
  linie(S, t) { S.fas(t, .2, .18, 1400, { tip: 'bandpass' }); S.ton('sawtooth', 190, t, .004, .07, .12, { spre: 420, filtru: 1200 }); },
  salt(S, t) { S.ton('sine', 180, t, .005, .25, .3, { spre: 620 }); },
  lovit(S, t) { S.fas(t, .9, .5, 500, { tip: 'lowpass' }); S.ton('sawtooth', 150, t, .003, .4, .5, { spre: 32, filtru: 900 }); },
  portal(S, t) { S.fas(t, .6, 1.8, 900, { tip: 'bandpass' }); S.ton('sawtooth', 70, t, .1, .3, 1.6, { spre: 700, filtru: 2400 }); },
  turbo(S, t) { S.ton('sawtooth', 110, t, .02, .3, .8, { spre: 880, filtru: 3000 }); S.fas(t, .4, .9, 2200, { tip: 'bandpass' }); },
  gata(S, t) { S.ton('sawtooth', 220, t, .01, .3, 1.6, { spre: 30, filtru: 1400 }); S.fas(t, .5, 1.2, 400, { tip: 'lowpass' }); },
  apasa(S, t) { S.ton('triangle', 520, t, .002, .14, .08, { spre: 760 }); },
};
