/* Muzica festivalului (beat la 122 bpm, făcut din cod) și efectele jocului. Se aud numai dacă sunetul aplicației e pornit. */
import { audio, iesireAudio, zgomotAlb } from '../../nucleu/sunet.js';
import { stare } from '../../nucleu/stare.js';
const PAS = 60 / 122 / 4, ACORDURI = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]], MELODIE = [0, 2, 1, 3, 2, 1, 3, 2], RITM = [0, 3, 6, 10, 13], hz = n => 440 * 2 ** ((n - 69) / 12);

export class Sunete {
  #ctx = null; #iesire = null; #ceas = 0; #urm = 0; #pas = 0; #batai = []; #vrea = false;
  /* Cheamă-l la o atingere: telefoanele pornesc sunetul numai atunci. */
  trezeste() {
    if (!stare.setari.sunet) return; const c = audio(); if (this.#ctx) return; this.#ctx = c; const g = c.createGain(), strans = c.createDynamicsCompressor(); g.gain.value = .6; g.connect(strans).connect(iesireAudio()); this.#iesire = { g, strans };
    if (this.#vrea) this.canta(true);
  }
  get #tace() { return !this.#ctx || !stare.setari.sunet || this.#ctx.state !== 'running'; }
  #plic(la, atac, varf, stins) { const g = this.#ctx.createGain(); g.gain.setValueAtTime(1e-4, la); g.gain.linearRampToValueAtTime(varf, la + atac); g.gain.exponentialRampToValueAtTime(1e-4, la + atac + stins); g.connect(this.#iesire.g); return g; }
  #ton(tip, frec, la, [atac, varf, stins], { spre, trece } = {}) {
    const o = this.#ctx.createOscillator(), g = this.#plic(la, atac, varf, stins), gata = la + atac + stins; o.type = tip; o.frequency.setValueAtTime(frec, la); if (spre) o.frequency.exponentialRampToValueAtTime(spre, gata);
    if (trece) { const f = this.#ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(trece, la); f.Q.value = 6; o.connect(f).connect(g); } else o.connect(g);
    o.start(la); o.stop(gata + .05);
  }
  #fasait(la, durata, varf, peste) { const s = this.#ctx.createBufferSource(), f = this.#ctx.createBiquadFilter(); s.buffer = zgomotAlb(); f.type = 'highpass'; f.frequency.value = peste; s.connect(f).connect(this.#plic(la, .001, varf, durata)); s.start(la, Math.random() * .2); s.stop(la + durata + .05); }

  /* --- muzica --- */
  canta(da) { this.#vrea = da; clearInterval(this.#ceas); this.#ceas = 0; this.#batai.length = 0; if (!da || !this.#ctx || !stare.setari.muzica) return; this.#urm = 0; this.#ceas = setInterval(() => this.#scrie(), 40); }
  get canta_() { return !!this.#ceas && !this.#tace; }
  #scrie() {
    if (this.#tace) { this.#urm = 0; return; } const acum = this.#ctx.currentTime; if (this.#urm < acum) this.#urm = acum + .05;
    for (; this.#urm < acum + .15; this.#urm += PAS, this.#pas++) this.#treapta(this.#pas, this.#urm);
  }
  #treapta(n, la) {
    const s = n % 16, masura = Math.floor(n / 16), a = ACORDURI[Math.floor(masura / 2) % 4];
    if (s % 4 === 0) { this.#ton('sine', 140, la, [.002, .55, .22], { spre: 42 }); this.#batai.push(la); } else this.#ton('sawtooth', hz(a[0] - 24), la, [.004, .14, PAS * .9], { trece: 300 + 250 * Math.sin(n / 22) });
    if (s % 4 === 2) this.#fasait(la, .12, .07, 8000); if (s % 2) this.#fasait(la, .035, .03, 9500); if (s === 4 || s === 12) this.#fasait(la, .18, .13, 1800);
    if (masura % 8 >= 2 && RITM.includes(s)) for (const x of a) this.#ton('sawtooth', hz(x), la, [.005, .03, .16], { trece: 900 + 900 * Math.abs(Math.sin(n / 60)) });
    if (masura % 8 >= 4) this.#ton('square', hz(a[MELODIE[n % 8]] + 12), la, [.004, .02, .12], { trece: 2600 });
  }
  /* A bătut toba de la ultima întrebare? Luminile sclipesc după ea. */
  abatut() { let da = false; while (this.#batai.length && this.#batai[0] <= this.#ctx.currentTime) { this.#batai.shift(); da = true; } return da; }

  /* --- efecte --- */
  fa(fel, cine = 0) {
    if (this.#tace) return; const t = this.#ctx.currentTime, ton = (...x) => this.#ton(...x);
    ({
      sare: () => ton('triangle', cine ? 330 : 250, t, [.004, .18, .14], { spre: cine ? 720 : 540 }),
      moneda: () => { ton('triangle', 880, t, [.003, .2, .1]); ton('triangle', 1320, t + .07, [.003, .2, .2]); },
      apasa: () => ton('square', 180, t, [.003, .12, .08], { spre: 110 }),
      maneta: () => { this.#fasait(t, .2, .05, 1200); ton('square', 120, t, [.003, .16, .12], { spre: 220 }); },
      mort: () => { ton('sawtooth', 320, t, [.005, .25, .5], { spre: 50, trece: 1400 }); this.#fasait(t, .2, .3, 600); },
      usa: () => ton('sine', cine ? 660 : 520, t, [.01, .18, .25]),
      ajuns: () => [523, 659, 784, 1047, 1319].forEach((f, i) => ton('sawtooth', f, t + i * .1, [.005, .13, .4], { trece: 3500 })),
      cade: () => this.#fasait(t, .06, .05, 500),
      atinge: () => ton('triangle', 600, t, [.003, .12, .07], { spre: 800 }),
    })[fel]?.();
  }
  opreste() { this.canta(false); this.#iesire?.g.disconnect(); this.#iesire?.strans.disconnect(); this.#ctx = this.#iesire = null; }
}
