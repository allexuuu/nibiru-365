/* Sunetele sunt făcute pe loc cu WebAudio; niciun fișier de descărcat. Pornesc abia după prima atingere. */
import { stare } from './stare.js';
let ctx, iesire, zgomot;
const STINS = .0008; // curba nu poate ajunge la zero, dar atât nu se mai aude
export function audio() {
  if (!ctx) {
    ctx = new (motorAudio())();
    const comp = ctx.createDynamicsCompressor(); iesire = ctx.createGain(); iesire.gain.value = .5; iesire.connect(comp).connect(ctx.destination);
    zgomot = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); zgomot.copyToChannel(Float32Array.from({ length: zgomot.length }, () => Math.random() * 2 - 1), 0);
  }
  if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
  return ctx;
}
addEventListener('pointerdown', () => stare.setari.sunet && audio(), { passive: true });
addEventListener('visibilitychange', () => ctx && (document.hidden ? ctx.suspend() : stare.setari.sunet && ctx.resume()));

/* Duce o valoare prin puncte: [moment, cât] sare, [moment, cât, 'drept'] urcă liniar, [moment, cât, 'curb'] scade cum se aude firesc. */
export function duce(param, ...puncte) {
  for (const [la, cat, cum] of puncte) {
    if (cum === 'drept') param.linearRampToValueAtTime(cat, la);
    else if (cum === 'curb') param.exponentialRampToValueAtTime(cat, la);
    else param.setValueAtTime(cat, la);
  }
}
/* Oprește un sunet care merge în buclă, în sfert de secundă, ca să nu pocnească. */
export function stinge(c, volum, ...surse) {
  const acum = c.currentTime;
  volum.cancelScheduledValues(acum); duce(volum, [acum, volum.value], [acum + .25, 0, 'drept']);
  for (const s of surse) s.stop(acum + .3);
}
export function nota(frec, durata = .15, { tip = 'triangle', vol = .25, spre = frec, dupa = 0, unde = iesire } = {}) {
  if (!ctx || !stare.setari.sunet || ctx.state !== 'running') return;
  const t = ctx.currentTime + dupa, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tip; duce(o.frequency, [t, frec], [t + durata, Math.max(20, spre), 'curb']);
  duce(g.gain, [t, 0], [t + .008, vol, 'drept'], [t + durata, STINS, 'curb']);
  o.connect(g).connect(unde); o.start(t); o.stop(t + durata + .02);
}
export function suflu(durata = .2, { vol = .25, frec = 1200, spre = frec, q = .8, tip = 'bandpass', dupa = 0 } = {}) {
  if (!ctx || !stare.setari.sunet || ctx.state !== 'running') return;
  const t = ctx.currentTime + dupa, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = zgomot; s.loop = true; f.type = tip; f.Q.value = q; duce(f.frequency, [t, frec], [t + durata, Math.max(30, spre), 'curb']);
  duce(g.gain, [t, vol], [t + durata, STINS, 'curb']);
  s.connect(f).connect(g).connect(iesire); s.start(t, Math.random() * .5); s.stop(t + durata + .02);
}
export const iesireAudio = () => iesire, zgomotAlb = () => zgomot;
const acord = (note, pas, o) => note.forEach((n, i) => nota(n, .22, { ...o, dupa: i * pas }));
export const sunet = {
  apasa: () => nota(520, .05, { vol: .12, spre: 380 }),
  moneda: (treapta = 0) => { const b = 880 * 2 ** (Math.min(treapta, 12) / 12); nota(b, .07, { vol: .16 }); nota(b * 1.5, .16, { vol: .16, dupa: .05 }); },
  hartie: () => suflu(.12, { vol: .22, frec: 3800, spre: 900 }),
  lovit: () => { nota(170, .22, { tip: 'square', vol: .18, spre: 45 }); suflu(.18, { vol: .3, frec: 700, spre: 120 }); },
  sarit: () => nota(260, .2, { vol: .2, spre: 620 }),
  apa: () => suflu(.6, { vol: .4, frec: 1600, spre: 250, q: .5 }),
  motor: () => suflu(1.1, { vol: .35, frec: 180, spre: 900, q: .6 }),
  bum: () => { suflu(.7, { vol: .6, frec: 900, spre: 60, tip: 'lowpass' }); nota(90, .5, { tip: 'sine', vol: .5, spre: 30 }); },
  bine: () => acord([523, 659, 784], .07, { vol: .18 }),
  castig: () => acord([523, 659, 784, 1047, 1319], .09, { vol: .2 }),
  pierdut: () => acord([392, 330, 262], .13, { vol: .2, tip: 'sine' }),
  tic: () => nota(1400, .025, { vol: .09, tip: 'square' }),
};
export const vibreaza = ms => stare.setari.vibratii && navigator.vibrate?.(ms);

/* Ritm de fundal: model = { bpm, pasi:[funcții apelate la fiecare 1/16] } */
export function ritm(bpm, laPas) {
  let pas = 0, urm = 0; const s = 60 / bpm / 4;
  const id = setInterval(() => {
    if (!ctx || ctx.state !== 'running' || !stare.setari.muzica) { urm = 0; return; }
    if (!urm || urm < ctx.currentTime - .3) urm = ctx.currentTime + .05;
    while (urm < ctx.currentTime + .15) { laPas(pas++, urm - ctx.currentTime); urm += s; }
  }, 50);
  return () => clearInterval(id);
}
export const toba = {
  jos: d => nota(130, .22, { tip: 'sine', vol: .55, spre: 42, dupa: d }),
  mic: d => suflu(.13, { vol: .25, frec: 1800, dupa: d }),
  fus: d => suflu(.035, { vol: .1, frec: 8500, tip: 'highpass', dupa: d }),
  bas: (d, f, l = .18) => nota(f, l, { tip: 'sawtooth', vol: .1, dupa: d }),
};

/* Umple o bandă cu valori la întâmplare între -1 și 1: din ea se fac vântul, aplauzele, ploaia. */
export function umpleCuZgomot(banda) {
  let loc = banda.length;
  while (loc--) banda[loc] = 1 - 2 * Math.random();
}

/* Safari mai vechi îi spune altfel. */
export function motorAudio() { return window.AudioContext ?? window.webkitAudioContext; }
