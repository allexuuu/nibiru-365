/* Sunetele și muzica, făcute pe loc cu WebAudio. Au ieșirea lor: un ecou pentru muzică, vântul care crește cu viteza și un volum general pentru pauză și sonorul oprit. */
import { audio, duce, zgomotAlb } from '../../nucleu/sunet.js';
import { limita } from '../../nucleu/dom.js';

const nota = i => 440 * 2 ** ((i - 69) / 12), SAISPREZECIME = 60 / 124 / 4;
const ACORDURI = [[57, 60, 64, 67], [53, 57, 60, 64], [60, 64, 67, 71], [55, 59, 62, 66]], BAS = new Set([0, 3, 6, 8, 11, 14]), ARPEGIU = [0, 2, 1, 3, 2, 1, 3, 2], MELODIE = { 0: 0, 2: 3, 4: 2, 7: 1, 9: 3, 11: 2, 15: 0 };

export function faSunetele(setari) {
  let c = null, volum, muzica, vant, filtruVant, sursaVant, legate = [], canta = false, tacut = false, pas = 0, urm = 0, plin = 0;
  const porneste = () => {
    if (!setari.sunet) return false; audio(); if (c) return true; c = audio();
    const nod = (fel, seteaza = {}) => { const n = c['create' + fel](fel === 'Delay' ? 1 : undefined); for (const k in seteaza) n[k].value = seteaza[k]; legate.push(n); return n; };
    const strange = nod('DynamicsCompressor', { threshold: -14, ratio: 4 }); volum = nod('Gain', { gain: .8 }); muzica = nod('Gain', { gain: .5 }); volum.connect(strange).connect(c.destination); muzica.connect(volum);
    const ecou = nod('Delay', { delayTime: .366 }), iar = nod('Gain', { gain: .34 }), ud = nod('Gain', { gain: .22 }); muzica.connect(ecou); ecou.connect(iar).connect(ecou); ecou.connect(ud).connect(volum);
    filtruVant = nod('BiquadFilter', { Q: .6 }); filtruVant.type = 'bandpass'; vant = nod('Gain', { gain: 0 }); sursaVant = nod('BufferSource'); sursaVant.buffer = zgomotAlb(); sursaVant.loop = true; sursaVant.connect(filtruVant).connect(vant).connect(volum); sursaVant.start();
    return true;
  };
  const aude = () => c && setari.sunet && c.state === 'running';

  const aluneca = (fin, spre) => spre ? [[fin, spre, 'curb']] : [];
  function ton(f, t, dur, tip, vol, spre, unde = volum, filtru = 0) {
    const o = new OscillatorNode(c, { type: tip }), g = new GainNode(c), fin = t + dur; let din = o;
    duce(o.frequency, [t, f], ...aluneca(fin, spre)); duce(g.gain, [t, 0], [t + .006, vol, 'drept'], [fin, 8e-4, 'curb']);
    if (filtru) { const q = new BiquadFilterNode(c); duce(q.frequency, [t, filtru], [fin, Math.max(120, filtru * .3), 'curb']); din = o.connect(q); }
    din.connect(g).connect(unde); o.start(t); o.stop(t + dur + .02);
  }
  function fosnet(t, dur, f, vol, spre, unde = volum, tip = 'bandpass') {
    const s = new AudioBufferSourceNode(c, { buffer: zgomotAlb(), loop: true }), q = new BiquadFilterNode(c, { type: tip, Q: .8 }), g = new GainNode(c);
    duce(q.frequency, [t, f], ...aluneca(t + dur, spre)); duce(g.gain, [t, vol], [t + dur, 8e-4, 'curb']); s.connect(q).connect(g).connect(unde); s.start(t, Math.random() * .9); s.stop(t + dur + .02);
  }
  const sir = (t, note, pas, dur, tip, vol) => note.forEach((n, i) => ton(nota(n), t + i * pas, dur, tip, vol));
  const EFECTE = {
    saritura: (t, n) => { const f = nota(62 + [0, 2, 4, 7, 9][n % 5] + 12 * Math.min(2, n / 5 | 0)); ton(f, t, .22, 'triangle', .3, f * 1.02); ton(150, t, .14, 'sine', .5, 60); fosnet(t, .06, 2400, .16); },
    boost: t => { fosnet(t, .75, 500, .5, 3800); ton(90, t, .6, 'sawtooth', .16, 240); ton(440, t, .5, 'sine', .12, 1320); },
    minge: t => sir(t, [72, 76, 79, 84], .055, .28, 'sine', .22),
    stea: (t, n) => ton(nota(86 + n % 6), t, .13, 'sine', .13),
    lovit: t => { fosnet(t, .35, 900, .6, 120); ton(120, t, .4, 'square', .22, 40); },
    trasnet: t => { fosnet(t, .5, 5200, .55, 300); ton(80, t, .8, 'sawtooth', .3, 30); },
    inel: t => { ton(nota(60), t, .7, 'sawtooth', .14, nota(84)); fosnet(t, .6, 900, .3, 5200); },
    nova: t => { sir(t, [60, 67, 72, 76, 79, 84], .05, .9, 'sawtooth', .1); fosnet(t, 1.2, 300, .5, 6500); },
    lansare: t => { fosnet(t, 2.6, 160, .9, 900); ton(48, t, 2.2, 'sawtooth', .35, 95); },
    final: t => sir(t, [67, 63, 60, 55], .16, .4, 'triangle', .22),
    zona: t => sir(t, [72, 76, 79, 83, 88], .07, .8, 'sine', .12),
    apasa: t => ton(nota(79), t, .07, 'triangle', .16),
    cumpara: t => sir(t, [72, 79, 84], .06, .2, 'triangle', .2),
    atentie: t => { ton(nota(81), t, .07, 'square', .05); ton(nota(81), t + .12, .07, 'square', .05); },
    gol: t => ton(140, t, .1, 'square', .08),
  };
  /* Muzica adaugă straturi pe măsură ce urci: tobe, bas, acorduri, apoi arpegiul și melodia. „plin” merge de la 0 la 1,4. */
  function pasMuzica(i, t) {
    const n = i % 16, a = ACORDURI[(i >> 5) % 4], p = plin;
    if (n % 4 === 0) ton(140, t, .24, 'sine', p > .02 ? .85 : .5, 42, muzica);
    if (n % 4 === 2 && p > .05) fosnet(t, .05, 8500, .22, 0, muzica, 'highpass'); if (n % 2 && p > .22) fosnet(t, .025, 1e4, .08, 0, muzica, 'highpass'); if ((n === 4 || n === 12) && p > .1) fosnet(t, .16, 1900, .34, 0, muzica);
    if (BAS.has(n)) ton(nota(a[0] - 24), t, .2, 'sawtooth', .3, 0, muzica, 520 + p * 600);
    if (i % 32 === 0) for (const x of a) for (const k of [1, 1.006]) ton(nota(x) * k, t, SAISPREZECIME * 31, 'sawtooth', .05, 0, muzica, 900 + p * 900);
    if (p > .12 && n % 2 === 0) ton(nota(a[ARPEGIU[n / 2]] + 12), t, .2, 'square', .055 + p * .03, 0, muzica, 1800 + p * 2500);
    if (p > .4 && n in MELODIE) ton(nota(a[MELODIE[n]] + 24), t, .34, 'sawtooth', .07, 0, muzica, 4200);
  }
  const potriveste = () => { if (c) volum.gain.setTargetAtTime(setari.sunet && !tacut ? .8 : 0, c.currentTime, .03); };
  return {
    /* Merge și cât contextul abia pornește: nota așteaptă și se aude la trezire. */
    fa(nume, n = 0) { if (c && setari.sunet && !tacut && !document.hidden) EFECTE[nume](c.currentTime, n); },
    porneste() { porneste(); potriveste(); }, potriveste,
    tacere(da) { tacut = da; potriveste(); },
    muzica(da) { canta = da; pas = 0; urm = 0; },
    vant(viteza, aer) { if (!aude()) return; vant.gain.setTargetAtTime(Math.min(.3, viteza * .013) * aer, c.currentTime, .15); filtruVant.frequency.setTargetAtTime(280 + viteza * 42, c.currentTime, .15); },
    cat(urcat, nova) { plin = limita(urcat, 0, 1) + (nova ? .4 : 0); },
    pas() { if (!canta || !setari.muzica || !aude()) return; const t = c.currentTime; if (urm < t - .4) urm = t + .05; for (; urm < t + .12; urm += SAISPREZECIME) pasMuzica(pas++, urm); },
    opreste() { canta = false; if (!c) return; try { sursaVant.stop(); } catch { /* oprit deja */ } for (const n of legate) n.disconnect(); legate = []; c = null; },
  };
}
