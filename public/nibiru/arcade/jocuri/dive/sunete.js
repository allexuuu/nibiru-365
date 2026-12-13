/* Sunetul, făcut tot pe loc: marea, vântul, plesnetul apei, publicul, pescărușii și muzica de festival la 124 de bătăi pe minut. */
import { umpleCuZgomot, motorAudio } from '../../nucleu/sunet.js';
import { zar } from './unelte.js';
const TARE = .8, MIC = 4e-4, SAISPREZECIME = 60 / 124 / 4, nota = n => 440 * 2 ** ((n - 69) / 12);
const ACORDURI = [[57, 60, 64, 71], [53, 57, 60, 67], [48, 55, 60, 64], [55, 59, 62, 69]], MERS = [0, 2, 1, 3, 2, 1, 3, 0, 2, 3, 1, 2, 0, 3, 1, 2];

export class Sunete {
  constructor(mut) { this.mut = mut; this.energie = .5; this.i = 0; this.ceasuri = new Set(); }
  /* Pornește abia la prima atingere, cum cer telefoanele. */
  trezeste() {
    if (this.oprit) return; if (this.c) { if (this.c.state === 'suspended' && !document.hidden) this.c.resume().catch(() => {}); return; }
    const C = motorAudio(); if (!C) return; const c = this.c = new C(); this.iesire = c.createGain(); this.iesire.gain.value = this.mut ? 0 : TARE; this.iesire.connect(c.destination);
    this.fosnet = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const d = this.fosnet.getChannelData(0); umpleCuZgomot(d);
    const val = (g, frec, cat) => { const o = c.createOscillator(), a = c.createGain(); o.frequency.value = frec; a.gain.value = cat; o.connect(a).connect(g); o.start(); };
    val(this.#fundal('lowpass', 420, .5, .1).gain, .11, .045); val(this.#fundal('bandpass', 900, .6, .035).gain, .17, .02); this.vant = this.#fundal('bandpass', 380, 1.4, .02); this.multime = this.#fundal('bandpass', 750, .9, .012);
    this.boxa = c.createGain(); this.boxa.gain.value = 0; this.boxa.connect(c.createDynamicsCompressor()).connect(this.iesire); this.pompa = c.createGain(); this.pompa.connect(this.boxa); this.urm = 0;
    this.ceas = setInterval(() => this.#canta(), 60); this.pescari = setInterval(() => { if (Math.random() < .4) this.#pescarus(); }, 5000); this.canta(this.cuMuzica);
  }
  #fundal(tip, frec, q, vol) { const { c } = this, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.fosnet; s.loop = true; f.type = tip; f.frequency.value = frec; f.Q.value = q; g.gain.value = vol; s.connect(f).connect(g).connect(this.iesire); s.start(0, zar(2)); return { gain: g.gain, frec: f.frequency }; }
  #plic(g, t, urca, tine, vol) { g.setValueAtTime(1e-4, t); g.linearRampToValueAtTime(vol, t + urca); g.exponentialRampToValueAtTime(MIC, t + tine); }
  #peste(ms, fa) { const id = setTimeout(() => { this.ceasuri.delete(id); if (!this.oprit) fa(); }, ms); this.ceasuri.add(id); }
  get viu() { return this.c?.state === 'running'; }
  ton(frec, vol, tine, tip = 'sine', spre) { if (!this.viu) return; const { c } = this, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = tip; o.frequency.setValueAtTime(frec, t); if (spre) o.frequency.exponentialRampToValueAtTime(spre, t + tine); this.#plic(g.gain, t, .01, tine, vol); o.connect(g).connect(this.iesire); o.start(t); o.stop(t + tine + .05); }
  suflu(tip, frec, q, vol, tine, spre, unde = this.iesire, t = this.c?.currentTime) { if (!this.viu) return; const { c } = this, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.fosnet; f.type = tip; f.Q.value = q; f.frequency.setValueAtTime(frec, t); if (spre) f.frequency.exponentialRampToValueAtTime(spre, t + tine); this.#plic(g.gain, t, .006, tine, vol); s.connect(f).connect(g).connect(unde); s.start(t, zar(1.5)); s.stop(t + tine + .1); }

  plescait(f) { this.suflu('lowpass', 1800 - 900 * f, .4, .35 + .6 * f, .35 + .9 * f, 260); this.suflu('highpass', 4200, .5, .18 + .2 * f, .5 + .6 * f); this.ton(120 - 40 * f, .4 + .4 * f, .22, 'sine', 45); this.#peste(220, () => this.suflu('bandpass', 2600, .5, .12 + .2 * f, 1.2, 900)); }
  saltul() { this.suflu('bandpass', 700, .8, .12, .2); this.ton(85, .2, .12, 'sine', 50); }
  apasa() { this.ton(880, .07, .09, 'triangle'); }
  bine() { this.ton(660, .09, .12, 'triangle'); this.#peste(80, () => this.ton(990, .1, .2, 'triangle')); }
  moneda(n) { this.ton(900 + 110 * n, .08, .14, 'triangle'); }
  boing() { this.ton(160, .3, .25, 'sine', 420); }
  aplauze(v) {
    if (!this.viu) return; const t = this.c.currentTime, g = this.multime.gain; g.cancelScheduledValues(t); g.setTargetAtTime(.02 + .2 * v, t, .12); g.setTargetAtTime(.012, t + 1.6 + 1.6 * v, .9);
    for (let i = 0; i < 38 * v; i++) this.#peste(zar(120, 1520 + 2000 * v), () => this.suflu('bandpass', zar(1300, 2600), 1.6, .04 * v * zar(.4, 1.4), .05));
    if (v > .6) for (let i = 0; i < 2; i++) this.#peste(zar(300, 1200), () => { this.ton(1900, .035, .18, 'sine', 2700); this.#peste(180, () => this.ton(2600, .035, .28, 'sine', 1700)); });
  }
  #pescarus() { const f = zar(1300, 1700); for (let i = 0; i < 3; i++) this.#peste(260 * i, () => this.ton(1.2 * f, .014, .22, 'sawtooth', .75 * f)); }
  bate(v) { if (!this.c) return; const t = this.c.currentTime; this.vant.gain.setTargetAtTime(.015 + .2 * v, t, .15); this.vant.frec.setTargetAtTime(300 + 700 * v, t, .2); }
  subApa(da) { if (this.c && !this.mut) this.iesire.gain.setTargetAtTime(da ? .35 : TARE, this.c.currentTime, .05); }
  taci(da) { this.mut = da; if (this.c) { this.iesire.gain.cancelScheduledValues(0); this.iesire.gain.value = da ? 0 : TARE; } }
  /* pentru clipul salvat */
  flux() { if (!this.c) return null; if (!this.banda) { this.banda = this.c.createMediaStreamDestination(); this.iesire.connect(this.banda); } return this.banda.stream; }

  /* --- muzica --- */
  canta(da) { this.cuMuzica = da; if (this.c) this.boxa.gain.setTargetAtTime(da ? .2 : 0, this.c.currentTime, .3); }
  #canta() { if (!this.viu || !this.cuMuzica || this.mut) return; const acum = this.c.currentTime; if (this.urm < acum) this.urm = acum + .05; for (; this.urm < acum + .22; this.urm += SAISPREZECIME) this.#bataie(this.i++, this.urm); }
  #coarda(tip, frec, t, tine, vol, taie, dez = 0) { const { c } = this, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = tip; o.frequency.value = frec; o.detune.value = dez; f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(taie, t); f.frequency.exponentialRampToValueAtTime(Math.max(80, .3 * taie), t + tine); this.#plic(g.gain, t, .006, tine, vol); o.connect(f).connect(g).connect(this.pompa); o.start(t); o.stop(t + tine + .1); }
  #toba(t) { const { c } = this, o = c.createOscillator(), g = c.createGain(), p = this.pompa.gain; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(44, t + .09); this.#plic(g.gain, t, .002, .24, .95); o.connect(g).connect(this.boxa); o.start(t); o.stop(t + .4); p.cancelScheduledValues(t); p.setValueAtTime(.25, t); p.linearRampToValueAtTime(1, t + .26); }
  #bataie(n, t) {
    const b = n % 16, masura = n >> 4, acord = ACORDURI[masura % 4], e = this.energie, plin = e > .55 || (masura >> 3) % 2 === 1, cinel = (frec, vol, tine, tip = 'highpass') => this.suflu(tip, frec, .7, vol, tine, 0, this.boxa, t);
    if (e > .25) { if (b % 4 === 0) this.#toba(t); if (b % 4 === 2) cinel(8000, .16, .05); } if (plin && b % 2) cinel(9500, .05, .025); if (e > .35 && (b === 4 || b === 12)) cinel(1700, .22, .13, 'bandpass'); if (b === 14 && masura % 4 === 3) cinel(3500, .1, .5);
    if (b % 4 === 2 || plin && b % 4 === 3) this.#coarda('sawtooth', nota(acord[0] - 24), t, 1.6 * SAISPREZECIME, .5, 520);
    if (b === 0 || b === 6 || b === 10) for (const x of acord) for (const dez of [-9, 9]) this.#coarda('sawtooth', nota(x), t, (b ? 3 : 5) * SAISPREZECIME, .06, plin ? 3200 : 1500, dez);
    if (plin) this.#coarda('square', nota(acord[MERS[b]] + (b % 3 ? 12 : 24)), t, 1.1 * SAISPREZECIME, .055, 4200);
  }
  ascunde(da) { if (this.c) (da ? this.c.suspend() : this.c.resume()).catch(() => {}); }
  opreste() { this.oprit = true; clearInterval(this.ceas); clearInterval(this.pescari); for (const id of this.ceasuri) clearTimeout(id); this.c?.close().catch(() => {}); }
}
