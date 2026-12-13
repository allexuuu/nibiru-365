/* Sunetele jocului, făcute pe loc: lovitură, bancnotă, telefon, tunet, motor, cădere. Tot aici e trusa de sinteză pe care o folosește și muzica. */
import { audio, iesireAudio, zgomotAlb } from '../../nucleu/sunet.js';
import { stare } from '../../nucleu/stare.js';
import { sansa } from './nuante.js';

/* Nota MIDI → frecvență */
export const ton = n => 440 * 2 ** ((n - 69) / 12);
const CLOPOT = [[.5, .5, 1.4], [1, 1, 1], [1.19, .55, .8], [1.5, .4, .7], [2, .6, .55], [2.74, .28, .4], [3.76, .16, .25]];

export function facTrusa() {
  let c = null, bus = null, fx = null, curba = null, tacut = false;
  const viu = () => !!c && c.state === 'running' && stare.setari.sunet;
  const T = {
    get c() { return c; }, get bus() { return bus; }, get fx() { return fx; }, get curba() { return curba; }, viu,
    /* Se cheamă la atingere: browserul nu lasă sunet înainte. */
    porneste() {
      if (!stare.setari.sunet) return false; if (c) { audio(); return true; }
      c = audio(); if (!c) return false; bus = c.createGain(); bus.gain.value = tacut ? 0 : 1.5; bus.connect(iesireAudio()); fx = c.createGain(); fx.gain.value = .8; fx.connect(bus);
      curba = Float32Array.from({ length: 1024 }, (_, i) => Math.tanh((i / 512 - 1) * 3.2)); return true;
    },
    taci(da) { tacut = da; if (c) bus.gain.setTargetAtTime(da ? 0 : 1.5, c.currentTime, .02); },
    opreste() { if (c) { bus.gain.cancelScheduledValues(0); bus.gain.value = 0; bus.disconnect(); c = null; } },
    /* volum care urcă în „urca” secunde și se stinge în „stinge” */
    plic(t, urca, vol, stinge, unde) { const g = c.createGain(); g.gain.setValueAtTime(1e-4, t); g.gain.exponentialRampToValueAtTime(vol, t + urca); g.gain.exponentialRampToValueAtTime(1e-4, t + urca + stinge); g.connect(unde); return g; },
    unda(tip, f, t, d, unde, dezacord = 0) { const o = c.createOscillator(); o.type = tip; o.frequency.value = f; o.detune.value = dezacord; o.connect(unde); o.start(t); o.stop(t + d); return o; },
    filtru(tip, f, q, unde) { const x = c.createBiquadFilter(); x.type = tip; x.frequency.value = f; x.Q.value = q; x.connect(unde); return x; },
    suflu(t, d, tip, f, q, vol, unde) { const s = c.createBufferSource(), x = T.filtru(tip, f, q, T.plic(t, .002, vol, d, unde)); s.buffer = zgomotAlb(); s.loop = true; s.connect(x); s.start(t, sansa(.8)); s.stop(t + d + .05); return x; },
    clopot(t, f, vol, d, unde) { for (const [k, v, l] of CLOPOT) T.unda('sine', f * k, t, d * l + .1, T.plic(t, .003, vol * v, d * l, unde), sansa(-4, 4)); },
    aluneca(p, din, la, t, d) { p.setValueAtTime(din, t); p.exponentialRampToValueAtTime(la, t + d); },
  };
  return T;
}

export function facSunete(T) {
  const { plic, unda, suflu, clopot, aluneca } = T, arpegiu = (t, note, pas, baza, vol, d) => note.forEach((n, i) => clopot(t + i * pas, ton(baza + n), vol, d, T.fx));
  /* Foșnetul unei pânze grele: câteva suflări scurte și joase. */
  const stofa = (t, vol) => { for (let i = 0; i < 4; i++) suflu(t + i * .045, .07, 'bandpass', sansa(260, 620), .8, vol * (1 - i * .18), T.fx); };
  let motor = null;
  function faMotor() {
    const { c } = T, g = c.createGain(), s = c.createBufferSource(), jos = T.filtru('lowpass', 420, .6, g), sus = c.createGain(), b = T.filtru('bandpass', 1500, 2.2, sus), o = c.createOscillator(), og = c.createGain(); s.buffer = zgomotAlb(); s.loop = true; s.connect(jos); s.connect(b); sus.gain.value = .16; sus.connect(g); o.type = 'triangle'; o.frequency.value = 96; og.gain.value = .10; o.connect(og); og.connect(g); g.gain.value = 0; g.connect(T.fx); s.start(); o.start(); motor = { c, g, jos, b, o, s };
  }
  const S = {
    lovit(t) { stofa(t, .9); aluneca(unda('sine', 130, t, .5, plic(t, .002, .9, .4, T.fx)).frequency, 130, 34, t, .3); suflu(t, .12, 'lowpass', 700, .7, .9, T.fx); },
    spart(t) { stofa(t, .6); aluneca(suflu(t, .35, 'bandpass', 700, 1, .4, T.fx).frequency, 700, 2600, t, .25); },
    cade(t) { stofa(t, .25); },
    /* „ding”-ul din cabină, mai înalt cu cât combo-ul e mai mare */
    doza(t, n = 0) { const f = 587 * 2 ** (Math.min(n, 24) / 24); clopot(t, f * 1.26, .13, .5, T.fx); clopot(t + .11, f, .12, .8, T.fx); },
    ban(t, n = 0) { suflu(t, .05, 'highpass', 4200, .6, .22, T.fx); unda('triangle', 1500 + Math.min(n, 14) * 60, t, .08, plic(t, .002, .05, .06, T.fx)); },
    razant(t) { aluneca(suflu(t, .42, 'bandpass', 500, 1.2, .55, T.fx).frequency, 500, 2900, t, .26); },
    tunet(t) { suflu(t, 1.5, 'lowpass', 190, .7, .85, T.fx); suflu(t + .05, .25, 'lowpass', 900, .7, .35, T.fx); },
    energie(t) { clopot(t, 523, .2, 1.4, T.fx); clopot(t + .16, 392, .2, 1.8, T.fx); aluneca(suflu(t, 1.1, 'lowpass', 2400, .7, .3, T.fx).frequency, 2400, 180, t, 1); },
    pastila: t => arpegiu(t, [0, 4, 7, 12, 16], .07, 72, .12, .6), misiune: t => arpegiu(t, [0, 7, 12], .09, 67, .14, .7), sector(t) { [[76, .22, 1.6], [72, .22, 2.2]].forEach(([n, v, d], i) => clopot(t + i * .42, ton(n), v, d, T.fx)); },
    moare(t) { aluneca(unda('sawtooth', 420, t, 2.2, plic(t, .05, .16, 2, T.filtru('lowpass', 900, 1, T.fx))).frequency, 420, 60, t, 2); suflu(t, 1.9, 'lowpass', 500, .7, .7, T.fx); stofa(t, .8); },
  };
  return {
    fa(nume, ...x) { if (T.viu()) S[nume](T.c.currentTime, ...x); },
    /* Motoarele se aud cât zbori; 0 = tac. */
    motor(v) { if (!T.viu()) return; if (motor?.c !== T.c) { if (!v) return; faMotor(); } const t = T.c.currentTime, { g, jos, b, o } = motor; g.gain.setTargetAtTime(v ? .10 + v * .0011 : 0, t, .3); jos.frequency.setTargetAtTime(300 + v * 5, t, .3); b.frequency.setTargetAtTime(1100 + v * 14, t, .3); o.frequency.setTargetAtTime(82 + v * .5, t, .3); },
    opreste() { if (motor) { try { motor.s.stop(); motor.o.stop(); } catch { /* deja oprite */ } motor.g.disconnect(); motor = null; } },
  };
}
