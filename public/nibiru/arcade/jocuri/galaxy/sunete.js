/* Sunetele păcănelelor: înregistrări CC0 (Kenney), cu o notă făcută pe loc când fișierul nu e încă încărcat. */
import { audio, iesireAudio, nota, stinge, suflu } from '../../nucleu/sunet.js';
import { stare } from '../../nucleu/stare.js';
const NUME = ['start', 'loop', 'stop', 'bonus', 'antic', 'expand', 'laser', 'win1', 'win2', 'win3', 'coin', 'coins', 'click', 'tick', 'jp', 'reveal', 'boom'], ton = k => 261.63 * 2 ** (k / 12);
export function sunete(dosar) {
  const gata = {}; let cerut = false, bucla = null, ultimaMoneda = 0;
  function incarca() { if (cerut || !stare.setari.sunet) return; cerut = true; const c = audio(); for (const n of NUME) fetch(`${dosar}${n}.wav`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => c.decodeAudioData(b)).then(b => { gata[n] = b; }).catch(() => {}); }
  function canta(n, vol = .5, viteza = 1, repeta = false) { incarca(); const b = gata[n]; if (!b || !stare.setari.sunet) return null; const c = audio(), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = viteza; g.gain.value = vol; if (repeta) { s.loop = true; s.loopStart = .25; s.loopEnd = Math.max(.5, b.duration - .3); } s.connect(g).connect(iesireAudio()); s.start(); return { c, s, g }; }
  const gama = (l, baza, o, pas = .08) => l.forEach((x, i) => nota(ton(baza + x), o.d ?? .25, { vol: .2, ...o, dupa: i * pas })), SUS = [0, 4, 7, 12, 16, 19, 24];
  const taci = () => { if (bucla) stinge(bucla.c, bucla.g.gain, bucla.s); bucla = null; };
  return {
    taci, porneste() { canta('start', .35) ?? suflu(.35, { vol: .25, frec: 900 }); taci(); bucla = canta('loop', .22, 1, true); }, opreste(i) { nota(90, .12, { tip: 'sine', vol: .4, spre: 45 }); canta('stop', .28, 1.1 + i * .05) ?? suflu(.07, { vol: .35, frec: 2400 - i * 200 }); },
    bonus(n) { canta('bonus', .55, .9 + n * .12) ?? gama([0, 7, 12, 16], 24 + n * 2, {}, .05); }, suspans() { canta('antic', .5, .85) ?? nota(180, 1.1, { tip: 'sawtooth', vol: .07, spre: 720 }); }, intinde() { canta('laser', .3, .8); canta('expand') ?? nota(300, .5, { tip: 'sawtooth', vol: .1, spre: 900 }); },
    castig(x) { canta(x < 1 ? 'win1' : x < 5 ? 'win2' : 'win3', .45); gama(SUS.slice(0, x < 1 ? 3 : x < 5 ? 4 : 7), 24, { d: .22 }); }, moneda() { const t = performance.now(); if (t - ultimaMoneda < 110) return; ultimaMoneda = t; canta('coin', .22, .85 + Math.random() * .4) ?? nota(2100, .06, { tip: 'square', vol: .035 }); if (Math.random() < .08) canta('coins', .3); },
    mare() { canta('boom', .55); canta('win3'); gama([0, 4, 7, 12, 7, 12, 16, 19, 24], 24, { d: .3 }, .11); }, tic() { canta('tick', .45, 1 + Math.random() * .2) ?? nota(1400, .03, { tip: 'square', vol: .05 }); }, deschide(k) { canta('reveal', .45, 1 + k * .08) ?? nota(ton(24 + k * 3), .2); },
    jackpot() { canta('jp', .6); canta('expand', .4, 1.3); gama(SUS, 24, { d: .35 }, .07); }, fanfara() { gama([...SUS, 28], 24, { d: .4 }); suflu(.8, { vol: .12, frec: 5000, dupa: .2 }); }, clic() { canta('click') ?? nota(900, .04, { tip: 'sine', vol: .08 }); },
  };
}
