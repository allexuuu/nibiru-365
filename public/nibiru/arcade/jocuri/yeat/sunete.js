/* Sunetele jocului, făcute pe loc: clopot, ban, doză, fum, glitch, moarte. Tot aici e trusa de sinteză pe care o folosește și muzica. */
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
  /* respirația feței: zgomot filtrat, cu volum crescut și coborât lin */
  function respira(t, tip, q, de, la, d, sus, vf, gata, vol) { const s = T.c.createBufferSource(), g = T.c.createGain(), f = T.filtru(tip, de, q, g); s.buffer = zgomotAlb(); s.loop = true; aluneca(f.frequency, de, la, t, d); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(vol, t + vf); g.gain.linearRampToValueAtTime(.001, t + gata); g.connect(T.fx); s.connect(f); s.start(t); s.stop(t + gata + .1); }
  const S = {
    lovit(t) { clopot(t, 170, .5, 2.6, T.fx); clopot(t, 255, .25, 1.6, T.fx); suflu(t, .18, 'lowpass', 900, .7, .9, T.fx); aluneca(unda('sine', 120, t, .5, plic(t, .002, .7, .4, T.fx)).frequency, 120, 30, t, .35); },
    spart(t) { clopot(t, sansa(320, 520), .3, 1.1, T.fx); suflu(t, .25, 'highpass', 2200, .7, .5, T.fx); },
    doza(t, n = 0) { const f = 880 * 2 ** (Math.min(n, 24) / 24); clopot(t, f * 1.5, .12, .35, T.fx); aluneca(unda('sine', f * .4, t, .2, plic(t, .01, .16, .16, T.fx)).frequency, f * .4, f * .85, t, .14); },
    ban(t, n = 0) { unda('square', 1300 + Math.min(n, 14) * 70, t, .1, plic(t, .002, .07, .07, T.fx)); },
    razant(t) { aluneca(suflu(t, .3, 'bandpass', 600, 1.4, .4, T.fx).frequency, 600, 3200, t, .2); clopot(t + .03, 740, .06, .7, T.fx); },
    inspira(t) { respira(t, 'bandpass', 1.1, 500, 2600, 1.1, 0, 1.05, 1.2, .22); },
    sufla(t) { respira(t, 'lowpass', 1, 2200, 260, 2.4, 0, .2, 2.5, .5); },
    strica(t) { for (let i = 0; i < 4; i++) unda('square', sansa(200, 3000), t + i * .035, .05, plic(t + i * .035, .001, .05, .03, T.fx)); },
    energie(t) { aluneca(unda('sawtooth', 420, t, 1.5, plic(t, .05, .4, 1.3, T.fx)).frequency, 420, 48, t, 1.3); },
    pastila: t => arpegiu(t, [0, 4, 7, 12, 16], .06, 73, .12, .5), misiune: t => arpegiu(t, [0, 7, 12], .09, 68, .14, .7), sector(t) { [[49, .35, 2.5], [56, .25, 2.2], [61, .25, 2.4]].forEach(([n, v, d], i) => clopot(t + i * .2, ton(n), v, d, T.fx)); },
    moare(t) { const w = T.c.createWaveShaper(); w.curve = T.curba; w.connect(T.fx); aluneca(unda('sawtooth', 300, t, 2, plic(t, .01, .5, 1.9, w)).frequency, 300, 22, t, 1.8); for (let i = 0; i < 24; i++) unda('square', sansa(80, 2400) * (1 - i / 30), t + i * .06, .06, plic(t + i * .06, .001, .05, .04, T.fx)); },
  };
  return { fa(nume, ...x) { if (T.viu()) S[nume](T.c.currentTime, ...x); } };
}
