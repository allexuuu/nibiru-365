/* Sunetele, toate făcute din oscilatoare și zgomot: pași, sărituri, monede, fluierul jandarmilor, roțile căruciorului și ritmul de fundal. */
import { umpleCuZgomot, motorAudio } from '../../nucleu/sunet.js';
const nota = n => 440 * 2 ** ((n - 69) / 12), BAS = [33, 33, 36, 31], SUNA = [69, 72, 74, 76, 79, 81], OPTIME = 60 / 142 / 2;
export class Sunete {
  constructor(pornit) { this.pornit = pornit; this.ctx = null; this.ceas = 0; }
  /* se cheamă la prima atingere; înainte browserul nu dă voie */
  trezeste() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; } const F = motorAudio(); if (!F) return; const c = this.ctx = new F(), volum = v => { const g = c.createGain(); g.gain.value = v; return g; };
    this.tot = volum(this.pornit ? .55 : 0); this.tot.connect(c.destination); this.muzica = volum(.32); this.muzica.connect(this.tot); const b = this.fosnet = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); umpleCuZgomot(d);
    this.roata = volum(0); this.roata.connect(this.tot); const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .8; s.connect(f).connect(this.roata); s.start(); this.n = 0; this.cand = c.currentTime + .1; this.ceas = setInterval(() => this.#ritm(), 60);
  }
  #ritm() {
    const c = this.ctx; if (c.state !== 'running') return; if (this.cand < c.currentTime - .3) this.cand = c.currentTime + .05;
    for (; this.cand < c.currentTime + .2; this.n++, this.cand += OPTIME) { const p = this.n % 16, a = (this.n >> 4) % 4, t = this.cand, m = this.muzica; if (p === 0 || p === 6 || p === 11) this.ton(nota(BAS[a]) * 1.6, nota(BAS[a]), .42, 'sine', .9, t, m); if (p === 8) this.zgomot(.16, 1700, .5, t, m); if (!(p % 2) || a === 3 && p > 11) this.zgomot(.035, 8500, .16, t, m); if ([0, 3, 7, 10, 14].includes(p)) this.ton(nota(SUNA[(p * 5 + a * 2) % 6]), 0, .3, 'triangle', .16, t, m); }
  }
  ton(de, pana, cat, fel, tare, t = this.ctx.currentTime, unde = this.tot) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = fel; o.frequency.setValueAtTime(de, t); if (pana) o.frequency.exponentialRampToValueAtTime(pana, t + cat * .4); g.gain.setValueAtTime(tare, t); g.gain.exponentialRampToValueAtTime(.001, t + cat); o.connect(g).connect(unde); o.start(t); o.stop(t + cat); }
  zgomot(cat, inalt, tare, t = this.ctx.currentTime, unde = this.tot) { const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); s.buffer = this.fosnet; f.type = 'bandpass'; f.frequency.value = inalt; g.gain.setValueAtTime(tare, t); g.gain.exponentialRampToValueAtTime(.001, t + cat); s.connect(f).connect(g).connect(unde); s.start(t, Math.random() * .5); s.stop(t + cat); }
  reda(ce, n = 0) {
    if (this.ctx?.state !== 'running') return;
    ({ pas: () => this.zgomot(.07, 380, .5), sare: () => this.zgomot(.22, 900, .4), aluneca: () => this.zgomot(.5, 600, .6), moneda: () => { this.ton(1180 + n * 60, 0, .22, 'triangle', .22); this.ton(1770 + n * 60, 0, .3, 'sine', .14); }, loveste: () => { this.ton(150, 45, .35, 'sine', 1); this.zgomot(.2, 1200, .8); }, fluier: () => { this.ton(2350, 2500, .35, 'square', .07); this.ton(2420, 2300, .35, 'square', .05); }, portal: () => { this.ton(160, 1300, 1.1, 'sine', .5); this.zgomot(1, 2600, .4); } })[ce]();
  }
  roti(v) { this.roata?.gain.setTargetAtTime(v, this.ctx.currentTime, .1); }
  comuta() { this.pornit = !this.pornit; this.tot?.gain.setTargetAtTime(this.pornit ? .55 : 0, this.ctx.currentTime, .02); return this.pornit; }
  tacere(da) { if (this.ctx) da ? this.ctx.suspend() : this.ctx.resume(); }
  opreste() { clearInterval(this.ceas); this.ctx?.close(); this.ctx = null; this.tot = this.roata = null; }
}
