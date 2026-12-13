/* Jocul albumului: ecranul albumului, jocul pe trei benzi și finalul.
   deschide({ api, laIesire, laBon, laFinal, laStele, mut }) → { inchide }; scena(el): ecranul mare; panou(el): pagina organizatorului.
   Tot ce ține de album vine de la server, din date/album.json.
   Regulile și scorul sunt în sim.js, același fișier pe care îl rulează și serverul. Aici e doar ce se vede și ce se aude. */
import { PAS_MS, SCUT, PRAGURI, INTRARE, PUNCTE, harta, Partida, pune, inmultitor } from './sim.js';

const BAZA = '/nibiru/', ASTRO = BAZA + 'img/astronaut.webp', PLANETA = BAZA + 'sky/a/planet.webp';
const PORNIRE = 1200;        // ms de la deschiderea jocului până la pasul 0
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = n => Math.round(n || 0).toLocaleString('ro-RO');
const mic = s => String(s).charAt(0).toLowerCase() + String(s).slice(1);
const nr = (n, unu, multe) => n === 1 ? 'o ' + unu : fmt(n) + (n === 0 || (n % 100 > 0 && n % 100 < 20) ? ' ' : ' de ') + multe;
const tine = (v, a, b) => v < a ? a : v > b ? b : v;
const linistit = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const culoare = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
const poza = src => new Promise(da => { const i = new Image(); i.onload = () => da(i); i.onerror = () => da(null); i.src = src; });
const tinut = { ia(k, d) { try { return JSON.parse(localStorage.getItem('nbr_album_' + k)) ?? d; } catch (e) { return d; } }, pune(k, v) { try { localStorage.setItem('nbr_album_' + k, JSON.stringify(v)); } catch (e) {} } };
const stil = () => { if (!document.querySelector('link[href$="album/joc.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = BAZA + 'album/joc.css'; document.head.append(l); } };
const vibreaza = t => { try { navigator.vibrate && navigator.vibrate(t); } catch (e) {} };

const I = {
  inapoi: '<path d="M15 18l-6-6 6-6"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', joaca: '<path d="M7 5v14l12-7z" fill="currentColor" stroke="none"/>', ceas: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  sunet: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', mut: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>',
  casti: '<path d="M4 15v-2.500a8 8 0 0 1 16 0V15"/><rect x="3" y="14" width="4.500" height="7" rx="2"/><rect x="16.500" y="14" width="4.500" height="7" rx="2"/>', bifa: '<path d="M20 6.500L9.500 17.500 4 12"/>', scut: '<path d="M12 2.500l8 3v6c0 5-3.400 8.600-8 10-4.600-1.400-8-5-8-10v-6z" fill="currentColor" stroke="none"/>',
  vinil: '<circle cx="12" cy="12" r="9.500"/><circle cx="12" cy="12" r="3.300" fill="currentColor" stroke="none"/><path d="M6 12a6 6 0 0 1 6-6M18 12a6 6 0 0 1-6 6"/>', tricou: '<path d="M8.500 3.500L3 6.500l2 4.500 2-.8v10.300h10V10.200l2 .8 2-4.500-5.500-3a3.500 3.500 0 0 1-7 0z"/>',
  hanorac: '<path d="M8 6L4 8.500 2.500 19H6v-5M16 6l4 2.500L21.500 19H18v-5"/><path d="M8 6c0-5 8-5 8 0l2 2v12.500H6V8z"/><path d="M8 6c1 3 7 3 8 0M9 15.500h6"/>', cadou: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.500 8a2.500 2.500 0 0 1 0-5C11 3 12 8 12 8s1-5 4.500-5a2.500 2.500 0 0 1 0 5"/>',
  deget: '<path d="M9 11.500V5a2 2 0 0 1 4 0v5.500l5 1.200a2.500 2.500 0 0 1 1.900 2.900l-.7 3.900a3.500 3.500 0 0 1-3.400 2.900h-4a3.500 3.500 0 0 1-2.800-1.400L5 15.200a1.700 1.700 0 0 1 2.600-2.200z" fill="currentColor"/>'
};
const ic = (n, c = '') => `<svg class="ab-ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || I.cadou}</svg>`;
const STEA = '<svg class="ab-ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.800l3.100 6.600 7.200.9-5.300 5 1.400 7.100L12 17.900l-6.400 3.500 1.400-7.100-5.300-5 7.200-.9z"/></svg>';

/* legătura obișnuită cu serverul */
const API = () => { const NP = window.NP; return { ecran: () => NP.get('/api/album'), incepe: () => NP.post('/api/album/incepe'), termina: p => NP.post('/api/album/termina', p), pauza: p => NP.post('/api/album/pauza', p), asculta: () => NP.post('/api/album/asculta') }; };

/* =====================================================================
   SUNETUL — ritm original, făcut pe loc. Notele prinse cântă melodia; cele scăpate lasă gol.
   Cu fișierul artistului (piese[].sunet) se aude fragmentul lui, iar nota prinsă e doar un clinchet.
   ===================================================================== */
const STIL = {
  pop: { K: 'x.......x..x....', S: '....x.......x...', H: 'x.x.x.x.x.x.x.x.', B: '0..0..0.0..0..2.', A: [0, -4, 3, -2], pad: .04, bas: 'triangle' },
  dans: { K: 'x...x...x...x...', S: '....x.......x...', H: '..o...o...o...o.', B: '..0...0...0..00.', A: [0, 3, -2, -4], pad: .036, bas: 'sawtooth' },
  latino: { K: 'x...x...x...x...', S: '...x..x....x..x.', H: 'x.x.x.x.x.x.x.x.', B: '0.....0.0.....2.', A: [0, -2, -4, -5], pad: .03, bas: 'triangle' },
  noapte: { K: 'x.....x...x.....', S: '........x.......', H: 'x.x.x.xxx.x.xxxx', B: '0.....0...0.....', A: [0, 0, -4, -2], pad: .044, bas: 'sine' },
  club: { K: 'x...x...x...x...', S: '....x.......x...', H: 'x.ox..oxx.ox..ox', B: '0.00.0.00.00.0.0', A: [0, -4, -2, 3], pad: .04, bas: 'sawtooth' },
  final: { K: 'x...x...x...x...', S: '....x.......x.xx', H: 'x.o.x.o.x.o.x.o.', B: '0.3.0.3.0.3.0.3.', A: [-4, -2, 0, 3], pad: .044, bas: 'sawtooth' }
};
const ACORD = { 0: [0, 3, 7], 3: [0, 4, 7], '-2': [0, 4, 7], '-4': [0, 4, 7], '-5': [0, 3, 7] };
const MERS = [0, 2, 1, 3, 2, 4, 3, 1, 2, 5, 4, 3, 1, 2, 3, 0];
const hz = m => 440 * 2 ** ((m - 69) / 12);
export class Sunet {
  constructor(mut) { this.mut = mut; this.c = null; this.buf = {}; this.sursa = null; }
  // se cheamă din atingere, altfel telefonul nu lasă sunetul să pornească
  trezeste() {
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'playback';
      if (!this.c) this.construieste(new (window.AudioContext || window.webkitAudioContext)());
      if (this.c.state !== 'running') this.c.resume();
    } catch (e) { this.c = null; }
  }
  construieste(c) {
    this.c = c; const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .16; const tavan = c.createGain(); tavan.gain.value = .92; comp.connect(tavan); tavan.connect(c.destination);
    this.iesire = c.createGain(); this.iesire.gain.value = this.mut ? 0 : .86; this.iesire.connect(comp); this.baza = c.createGain(); this.baza.connect(this.iesire);
    this.ecou = c.createDelay(.8); const r = c.createGain(), f = c.createBiquadFilter(); r.gain.value = .3; f.type = 'highpass'; f.frequency.value = 500; this.ecou.connect(f); f.connect(r); r.connect(this.ecou); r.connect(this.iesire);
    const n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); let z = 1; for (let i = 0; i < d.length; i++) { z = z * 16807 % 2147483647; d[i] = z / 1073741823.5 - 1; } this.zgomot = n;
  }
  taci(da) { this.mut = da; if (this.c) this.iesire.gain.setTargetAtTime(da ? 0 : .86, this.c.currentTime, .02); }
  async incarca(piese) { if (!this.c) return; await Promise.all(piese.map(async (p, i) => { if (!p.sunet) return; try { const b = await (await fetch(p.sunet)).arrayBuffer(); this.buf[i] = await new Promise((da, nu) => this.c.decodeAudioData(b, da, nu)); } catch (e) { delete this.buf[i]; } })); }
  // t0: momentul (performance.now) al pasului 0
  porneste(H, piese, t0) {
    this.H = H; this.P = piese; this.urm = 0; this.grila = []; this.note = {}; const n = {}; H.ev.forEach(e => { if (!e.tip) { n[e.piesa] = (n[e.piesa] ?? -1) + 1; this.note[e.piesa + ':' + e.k] = n[e.piesa]; } });
    H.piese.forEach((p, i) => { for (let k = 0; k < p.masuri * 16; k++) this.grila.push({ t: p.start + Math.floor((k * 3000 + p.bpm) / (2 * p.bpm)), i, k }); }); this.aliniaza(t0);
  }
  aliniaza(t0) { this.t0 = t0; if (!this.c) return; this.dif = this.c.currentTime * 1000 - performance.now() - Math.min(120, ((this.c.outputLatency || this.c.baseLatency || 0) * 1000)); }
  la(pas) { return (this.t0 + pas * PAS_MS + this.dif) / 1000; }
  // se cheamă la fiecare cadru; pune în coadă ce urmează în 140 ms
  mergi(acum) {
    if (!this.c || this.c.state !== 'running' || !this.grila) return; const masurat = this.c.currentTime * 1000 - performance.now() - Math.min(120, ((this.c.outputLatency || this.c.baseLatency || 0) * 1000)); if (Math.abs(masurat - this.dif) > 45) this.dif = masurat;
    while (this.urm < this.grila.length && this.t0 + this.grila[this.urm].t * PAS_MS < acum + 140) { const g = this.grila[this.urm++], t = this.la(g.t); if (t > this.c.currentTime - .03) this.treapta(g, Math.max(t, this.c.currentTime)); }
  }
  env(t, v, a, d, catre = this.baza) { const g = this.c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(catre); return g; }
  osc(tip, f, t, dur, g, dez = 0) { const o = this.c.createOscillator(); o.type = tip; o.frequency.setValueAtTime(f, t); o.detune.value = dez; o.connect(g); o.start(t); o.stop(t + dur); return o; }
  suflu(t, v, d, tip, f, q = 1) { const s = this.c.createBufferSource(), b = this.c.createBiquadFilter(); s.buffer = this.zgomot; b.type = tip; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(this.env(t, v, .001, d)); s.start(t, (t * 7.3) % .6, d + .05); }
  treapta({ i, k }, t) {
    const p = this.P[i], s = STIL[p.stil] || STIL.pop, j = k % 16, m = k / 16 | 0;
    if (this.buf[i]) { if (k === 0) { const b = this.c.createBufferSource(), g = this.c.createGain(), d = (this.H.piese[i].stop - this.H.piese[i].start) * PAS_MS / 1000; b.buffer = this.buf[i]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.8, t + .03); g.gain.setValueAtTime(.8, t + d - .12); g.gain.linearRampToValueAtTime(0, t + d); b.connect(g); g.connect(this.baza); b.start(t); b.stop(t + d + .02); this.sursa = b; } return; }
    const ac = s.A[m % s.A.length], r = p.ton + ac, ton = 60 / p.bpm / 4;
    if (s.K[j] === 'x') { const g = this.env(t, .58, .003, .24), o = this.osc('sine', 155, t, .3, g); o.frequency.exponentialRampToValueAtTime(44, t + .11); }
    if (s.S[j] === 'x') { this.suflu(t, .26, .14, 'bandpass', 1900, .7); this.osc('triangle', 190, t, .1, this.env(t, .16, .001, .08)); }
    if (s.H[j] === 'x') this.suflu(t, j % 4 ? .06 : .09, .035, 'highpass', 8200); else if (s.H[j] === 'o') this.suflu(t, .085, .16, 'highpass', 7200);
    if (s.B[j] !== '.') { const q = +s.B[j], lung = p.stil === 'noapte' ? .55 : ton * 1.7, f = this.c.createBiquadFilter(), n = r - 12 + [0, 3, 7, 12][q]; f.type = 'lowpass'; f.frequency.setValueAtTime(s.bas === 'sawtooth' ? 620 : 900, t); f.frequency.exponentialRampToValueAtTime(160, t + lung); f.Q.value = 4; f.connect(this.env(t, s.bas === 'sawtooth' ? .17 : .27, .006, lung)); this.osc(s.bas, hz(n), t, lung + .05, f); if (s.bas !== 'sine') this.osc('sine', hz(n - 12), t, lung + .05, f); }
    if (j === 0) { const d = ton * 16, g = this.c.createGain(), f = this.c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1500, t + d * .6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(s.pad, t + .12); g.gain.setValueAtTime(s.pad, t + d - .1); g.gain.linearRampToValueAtTime(0, t + d + .08); f.connect(g); g.connect(this.baza); for (const x of ACORD[ac]) { this.osc('sawtooth', hz(r + 12 + x), t, d + .1, f, -7); this.osc('sawtooth', hz(r + 12 + x), t, d + .1, f, 8); } }
  }
  nota(o, precis) {
    if (!this.c || !this.P) return; const p = this.P[o.piesa], s = STIL[p.stil] || STIL.pop, t = Math.max(this.c.currentTime, this.la(o.t));
    if (this.buf[o.piesa]) { this.suflu(t, precis ? .16 : .1, .05, 'highpass', 6000); return; }
    const n = this.note[o.piesa + ':' + o.k] || 0, ac = s.A[(o.k / 16 | 0) % s.A.length], A = ACORD[ac], u = MERS[n % MERS.length], m = p.ton + 24 + ac + A[u % 3] + 12 * (u / 3 | 0), g = this.env(t, .34, .003, .36, this.iesire); g.connect(this.ecou);
    this.osc('triangle', hz(m), t, .4, g); this.osc('square', hz(m), t, .4, this.env(t, .075, .002, .17, this.iesire)); if (precis) this.osc('sine', hz(m + 12), t, .4, this.env(t, .15, .002, .32, this.iesire));
  }
  ping(m, v = .12, d = .12) { if (!this.c) return; const t = this.c.currentTime; this.osc('triangle', hz(m), t, d + .1, this.env(t, v, .003, d, this.iesire)); }
  lovit() { if (!this.c) return; const t = this.c.currentTime, o = this.osc('sawtooth', 190, t, .4, this.env(t, .3, .002, .32, this.iesire)); o.frequency.exponentialRampToValueAtTime(38, t + .3); this.suflu(t, .4, .22, 'lowpass', 900); this.baza.gain.cancelScheduledValues(t); this.baza.gain.setValueAtTime(.25, t); this.baza.gain.linearRampToValueAtTime(1, t + .7); }
  urale() { [57, 64, 69, 72, 76, 81].forEach((m, i) => setTimeout(() => this.ping(m + 12, .13, .5), i * 85)); }
  pauza(da) { if (this.c) da ? this.c.suspend() : this.c.resume(); }
  opreste() { this.grila = null; if (!this.c) return; const t = this.c.currentTime, b = this.baza; b.gain.cancelScheduledValues(t); b.gain.setTargetAtTime(0, t, .06); this.baza = this.c.createGain(); this.baza.connect(this.iesire); }
  gata() { if (this.c) { this.c.close().catch(() => {}); this.c = null; } }
}

/* =====================================================================
   IMAGINILE DIN JOC — desenate o singură dată, apoi doar copiate pe ecran
   ===================================================================== */
function foaie(w, h, k, f) { const c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const x = c.getContext('2d'); x.scale(k, k); f(x, w, h); return c; }
const lumina = (x, cx, cy, r, c, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, culoare(c, a)); g.addColorStop(.45, culoare(c, a * .34)); g.addColorStop(1, culoare(c, 0)); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); };
function chipNota(k) {
  return foaie(120, 120, k, x => {
    lumina(x, 60, 60, 60, '#ffb52e', .75); let g = x.createLinearGradient(0, 28, 0, 92); g.addColorStop(0, '#fff6cf'); g.addColorStop(.42, '#ffd257'); g.addColorStop(1, '#ef9412');
    x.fillStyle = '#7c3a00'; x.beginPath(); x.arc(60, 63, 31, 0, 7); x.fill(); x.fillStyle = g; x.beginPath(); x.arc(60, 59.500, 31, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 2; x.beginPath(); x.arc(60, 59.500, 27.500, 3.500, 5.900); x.stroke();
    x.fillStyle = '#5a1048'; x.strokeStyle = '#5a1048'; x.save(); x.translate(54, 70.500); x.rotate(-.35); x.beginPath(); x.ellipse(0, 0, 8.500, 6.300, 0, 0, 7); x.fill(); x.restore(); x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(60.500, 69); x.lineTo(60.500, 44); x.stroke(); x.beginPath(); x.moveTo(59, 42); x.quadraticCurveTo(62, 51, 72.500, 52); x.quadraticCurveTo(75, 57, 71.500, 62.500); x.quadraticCurveTo(70, 56.500, 59, 54.500); x.fill();
  });
}
function chipSatelit(k) {
  return foaie(150, 120, k, x => {
    lumina(x, 75, 60, 60, '#ff2446', .6); x.lineJoin = 'round';
    for (const d of [-1, 1]) { x.save(); x.translate(75 + d * 40, 60); x.fillStyle = '#1a2a63'; x.strokeStyle = '#ff5470'; x.lineWidth = 2.500; x.beginPath(); x.rect(-21, -15, 42, 30); x.fill(); x.stroke(); x.strokeStyle = 'rgba(140,180,255,.75)'; x.lineWidth = 1.300; x.beginPath(); for (const a of [-10.500, 0, 10.500]) { x.moveTo(a, -15); x.lineTo(a, 15); } x.moveTo(-21, 0); x.lineTo(21, 0); x.stroke(); x.restore(); }
    let g = x.createLinearGradient(58, 0, 92, 0); g.addColorStop(0, '#6d6489'); g.addColorStop(.4, '#f3effc'); g.addColorStop(1, '#8a80a8'); x.fillStyle = '#b7aecf'; x.fillRect(52, 57, 46, 6); x.fillStyle = g; x.strokeStyle = '#2b2142'; x.lineWidth = 2; x.beginPath(); x.roundRect(60, 38, 30, 44, 6); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(75, 38); x.lineTo(75, 25); x.strokeStyle = '#d8d0ea'; x.lineWidth = 2.500; x.stroke(); x.fillStyle = '#ff2446'; x.beginPath(); x.arc(75, 22, 5, 0, 7); x.fill(); x.fillStyle = '#ff2446'; x.beginPath(); x.arc(75, 60, 8.500, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2.600; x.lineCap = 'round'; x.beginPath(); x.moveTo(71.500, 56.500); x.lineTo(78.500, 63.500); x.moveTo(78.500, 56.500); x.lineTo(71.500, 63.500); x.stroke();
  });
}
function chipNava(k) {
  return foaie(120, 132, k, x => {
    x.translate(10, 8); x.lineJoin = 'round'; let g = x.createLinearGradient(15, 50, 85, 80); g.addColorStop(0, '#ff8fd0'); g.addColorStop(.5, '#ff2fa8'); g.addColorStop(1, '#8e0b52');
    x.strokeStyle = '#2a0a33'; x.lineWidth = 2.200; x.fillStyle = g; for (const d of ['M34 44Q8 60 6 94L37 78Z', 'M66 44Q92 60 94 94L63 78Z']) { const p = new Path2D(d); x.fill(p); x.stroke(p); }
    x.fillStyle = '#ffd36b'; for (const d of ['M11 78L7 93.500 14.500 89.500Z', 'M89 78L93 93.500 85.500 89.500Z']) x.fill(new Path2D(d));
    g = x.createLinearGradient(30, 0, 70, 0); g.addColorStop(0, '#9f8fc4'); g.addColorStop(.32, '#fff'); g.addColorStop(.62, '#e6def4'); g.addColorStop(1, '#7d6ba6'); x.fillStyle = g; let p = new Path2D('M50 2C70 22 73 54 65 84H35C27 54 30 22 50 2Z'); x.fill(p); x.stroke(p);
    g = x.createLinearGradient(34, 0, 66, 0); g.addColorStop(0, '#c8106f'); g.addColorStop(.35, '#ff7cc8'); g.addColorStop(1, '#b00a5f'); x.fillStyle = g; x.fill(new Path2D('M50 2C59 11 64.500 21 67.200 32Q50 26 32.800 32C35.500 21 41 11 50 2Z'));
    x.fillStyle = '#ff2fa8'; x.fill(new Path2D('M33 72Q50 78 67 72L66 78Q50 84 34 78Z')); x.fillStyle = '#3a2460'; x.fill(new Path2D('M36 84H64L60.500 92H39.500Z')); x.fillStyle = '#ffd36b'; x.fillRect(38, 84, 24, 2.200);
    x.fillStyle = '#f6f2ff'; x.beginPath(); x.arc(50, 51, 15, 0, 7); x.fill(); x.strokeStyle = '#ffd36b'; x.lineWidth = 2.600; x.stroke(); g = x.createRadialGradient(54, 46, 1, 50, 51, 12); g.addColorStop(0, '#ff8ad8'); g.addColorStop(.3, '#5b2b86'); g.addColorStop(1, '#0b0716'); x.fillStyle = g; x.beginPath(); x.ellipse(50, 51.500, 11.500, 9.300, 0, 0, 7); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 2; x.lineCap = 'round'; x.beginPath(); x.arc(50, 51.500, 8, 3.600, 4.500); x.stroke(); x.fillStyle = '#ff2fa8'; x.fillRect(33.500, 48, 3.500, 7); x.fillRect(63, 48, 3.500, 7);
  });
}
const chipLumina = (c, k = 1) => foaie(64, 64, k, x => lumina(x, 32, 32, 32, c, 1));
// planeta cu aura ei; fără fișier, o planetă desenată
const chipPlaneta = (img, r, k, umbra = 1) => foaie(r * 3, r * 3, k, x => {
  const m = r * 1.5, g = x.createRadialGradient(m, m, r * .9, m, m, r * 1.5); g.addColorStop(0, 'rgba(255,120,205,.62)'); g.addColorStop(.28, 'rgba(255,60,175,.26)'); g.addColorStop(1, 'rgba(255,47,168,0)'); x.fillStyle = g; x.fillRect(0, 0, r * 3, r * 3);
  x.save(); x.beginPath(); x.arc(m, m, r, 0, 7); x.clip(); if (img) x.drawImage(img, m - r, m - r, r * 2, r * 2); else { const f = x.createLinearGradient(m - r, m - r, m + r, m + r); f.addColorStop(0, '#ff8ad0'); f.addColorStop(.5, '#ff2fa8'); f.addColorStop(1, '#7a0f58'); x.fillStyle = f; x.fillRect(0, 0, r * 3, r * 3); }
  const u = x.createRadialGradient(m - r * .3, m - r * .45, r * .2, m, m, r * 1.02); u.addColorStop(0, 'rgba(255,255,255,.22)'); u.addColorStop(.5, 'rgba(60,0,70,0)'); u.addColorStop(1, `rgba(38,0,58,${.6 * umbra})`); x.fillStyle = u; x.fillRect(0, 0, r * 3, r * 3); x.restore();
});
// cerul unei piese, la un sfert din mărime: se întinde fin și nu costă nimic
function chipCer(c, W, H, yv) {
  return foaie(W, H, .25, x => {
    const y = yv / H, R = Math.max(W, 420); let g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#080212'); g.addColorStop(y * .7, c[2]); g.addColorStop(y + .1, c[2]); g.addColorStop(Math.min(.98, y + .5), '#0b0318'); g.addColorStop(1, '#07020f'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'lighter'; g = x.createLinearGradient(0, 0, 0, H); for (const [p, a] of [[0, 0], [y - .16, .06], [y - .05, .26], [y + .03, .46], [y + .1, .3], [y + .2, .13], [y + .34, .03], [y + .48, 0]]) g.addColorStop(tine(p, 0, 1), culoare(c[0], a)); x.fillStyle = g; x.fillRect(0, 0, W, H);
    lumina(x, W * .04, yv - 80, R * .62, c[0], .34); lumina(x, W * .98, yv - 140, R * .56, c[1], .2); lumina(x, W / 2, yv + 16, R * .62, c[1], .42); lumina(x, W * .05, H * .82, R * .6, c[0], .14); lumina(x, W * .98, H * .7, R * .56, c[0], .16);
  });
}

/* =====================================================================
   JOCUL
   ===================================================================== */
const ADANC = 4.600, CAUT = 1.12; // perspectiva și cât din drum se vede
class Zbor {
  constructor({ radacina, date, sunet, laFinal, laPauza }) {
    Object.assign(this, { date, sunet, laFinal, laPauza }); this.piese = date.piese; this.H = harta(date.piese); this.P = new Partida(this.H, date.partida.samanta, { semne: true }); this.apasari = []; this.fin = linistit();
    const el = this.el = document.createElement('div'); el.className = 'ab-joc';
    el.innerHTML = `<canvas aria-label="Zborul prin album. Atinge una dintre cele trei benzi."></canvas>
      <div class="ab-hud"><button class="ab-rotund" data-f="pauza" aria-label="Pauză"><svg class="ab-ic" viewBox="0 0 24 24"><path d="M8.500 6v12M15.500 6v12" stroke="currentColor" stroke-width="3.600" stroke-linecap="round"/></svg></button><div class="ab-scor"><b>0</b><span class="ab-ori" data-n="1"><i></i><em>×1</em></span></div><button class="ab-rotund" data-f="sunet" aria-label="Sunet">${ic(sunet.mut ? 'mut' : 'sunet')}</button>
      <div class="ab-mers">${this.H.piese.map((p, i) => `<span style="flex:${p.stop - p.start};--c:${this.piese[i].culori[0]}"><i></i></span>`).join('')}</div><div class="ab-scut" aria-label="Scuturi">${Array(SCUT).fill(ic('scut')).join('')}</div></div>
      <div class="ab-titlu" aria-live="polite"></div><div class="ab-cum"><p></p><div><span></span><span></span><span></span></div><em>${ic('deget')}</em></div><div class="ab-foaie" hidden></div>`;
    radacina.append(el); const q = s => el.querySelector(s);
    this.cv = q('canvas'); this.x = this.cv.getContext('2d', { alpha: false }); this.u = { scor: q('.ab-scor b'), ori: q('.ab-ori'), oriT: q('.ab-ori em'), oriI: q('.ab-ori i'), mers: [...el.querySelectorAll('.ab-mers i')], scut: [...el.querySelectorAll('.ab-scut svg')], titlu: q('.ab-titlu'), cum: q('.ab-cum'), cumT: q('.ab-cum p'), cumB: [...el.querySelectorAll('.ab-cum span')], cumD: q('.ab-cum em'), foaie: q('.ab-foaie') };
    this.nx = 1; this.incl = 0; this.zguduit = 0; this.rosu = 0; this.alb = 0; this.puls = 0; this.scorV = 0; this.cer = 0; this.cerVechi = 0; this.cerT = 1; this.stins = 0; this.texte = []; this.valuri = []; this.sc = []; for (let i = 0; i < 140; i++) this.sc.push({ v: 0 }); this.scI = 0;
    this.stele = Array.from({ length: 64 }, (_, i) => ({ u: i * 2.399963, r: .12 + (i * .6180339 % 1), v: .5 + (i * .381966 % 1) * .9 }));
    this.pauzaTotal = 0; this.stare = 'asteapta';  this.cadre = []; this.calitate = Math.min(2, devicePixelRatio || 1); this.desenJs = 0; this.nCadre = 0;
    this.cumGata = !!tinut.ia('stiu', 0); if (this.cumGata) this.u.cum.classList.add('stins'); // lecția se arată până o știi
    this.masoara = this.masoara.bind(this); this.cadru = this.cadru.bind(this); this.tasta = this.tasta.bind(this); this.ascuns = () => document.hidden && this.opreste(); addEventListener('resize', this.masoara); addEventListener('keydown', this.tasta); document.addEventListener('visibilitychange', this.ascuns);
    const c = this.cv; c.addEventListener('pointerdown', e => { e.preventDefault(); this.degetId = e.pointerId; try { c.setPointerCapture(e.pointerId); } catch (_) {} this.apasa(this.bandaDe(e.clientX), e.timeStamp, true); });
    c.addEventListener('pointermove', e => { if (e.pointerId !== this.degetId || !(e.buttons || e.pointerType === 'touch')) return; const b = this.bandaDe(e.clientX, this.P.banda); if (b !== this.P.banda) this.apasa(b, e.timeStamp); });
    const gata = e => { if (e.pointerId === this.degetId) this.degetId = null; }; c.addEventListener('pointerup', gata); c.addEventListener('pointercancel', gata);
    el.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; ({ pauza: () => this.opreste(), sunet: () => { sunet.taci(!sunet.mut); tinut.pune('mut', sunet.mut); b.innerHTML = ic(sunet.mut ? 'mut' : 'sunet'); }, continua: () => this.continua(), gata: () => this.renunta() })[b.dataset.f]?.(); });
    el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  }
  async pregateste() {
    const [p] = await Promise.all([poza(PLANETA), Promise.race([this.sunet.incarca(this.piese), new Promise(r => setTimeout(r, 5000))])]); const k = this.calitate;
    this.planeta = chipPlaneta(p, 170, Math.min(k, 1.500)); this.im = { nota: chipNota(k * .8), sat: chipSatelit(k * .8), nava: chipNava(k), aur: chipLumina('#ffcf4a', k), rosu: chipLumina('#ff2446', k), foc: chipLumina('#ff9a3d', k), alb: chipLumina('#ffffff', k) }; this.im.piesa = this.piese.map(q => chipLumina(q.culori[0], k)); this.masoara();
  }
  porneste() { this.t0 = performance.now() + PORNIRE; this.sunet.porneste(this.H, this.piese, this.t0); this.stare = 'zboara'; this.ultim = performance.now(); this.arataPiesa(0); this.raf = requestAnimationFrame(this.cadru); if (this.culcat) this.opreste(); }
  masoara() {
    const W = this.W = this.el.clientWidth || innerWidth, H = this.Hh = this.el.clientHeight || innerHeight; this.cv.width = Math.round(W * this.calitate); this.cv.height = Math.round(H * this.calitate); this.k = this.cv.width / W;
    this.cx = W / 2; this.yv = H * .262; this.yl = H * .735; this.LB = Math.min(W * .302, H * .165, 150); this.m = tine(this.LB / 117, .8, 1.3); this.el.style.setProperty('--lb', this.LB + 'px'); this.ceruri = this.piese.map(p => chipCer(p.culori, W, H, this.yv));
    const g = this.x.createLinearGradient(0, this.yv, 0, H); g.addColorStop(0, 'rgba(9,3,20,0)'); g.addColorStop(.12, 'rgba(9,3,20,.5)'); g.addColorStop(.6, 'rgba(9,3,20,.82)'); g.addColorStop(1, 'rgba(9,3,20,.9)'); this.gDrum = g;
    const j = this.x.createLinearGradient(0, H * .84, 0, H); j.addColorStop(0, 'rgba(5,2,11,0)'); j.addColorStop(1, 'rgba(5,2,11,.9)'); this.gJos = j;
    this.culcat = W > H && H < 520; if (this.culcat && this.stare === 'zboara') this.opreste(); else if (this.stare === 'pauza' && this.im) { const t = this.u.foaie.querySelector('h2'); if (t) t.innerHTML = this.titluPauza(); this.desen((this.pauzaLa - this.t0) / PAS_MS, 0); }
  }
  bandaDe(px, cur) { const d = (px - this.el.getBoundingClientRect().left - this.cx) / this.LB, h = cur === undefined ? 0 : .08; return d < -.5 - (cur === 0 ? -h : h) ? 0 : d > .5 + (cur === 2 ? -h : h) ? 2 : 1; }
  pasDe(ms) { return Math.floor((ms - this.t0) / PAS_MS); }
  apasa(b, stampila, atingere) {
    if (this.stare !== 'zboara') return; const acum = performance.now(), ms = stampila && Math.abs(stampila - acum) < 400 ? stampila : acum, p = Math.max(this.P.pas, this.pasDe(ms), 0);
    if (this.P.apasa(p, b)) this.apasari.push(pune(p, b)); if (atingere) this.valuri.push({ b, t: 0, c: 1 }); this.semnele();
  }
  tasta(e) {
    if (e.repeat || !this.el.isConnected) return; if (e.key === 'Escape') return this.stare === 'zboara' ? this.opreste() : undefined; const b = { ArrowLeft: Math.max(0, this.P.banda - 1), ArrowRight: Math.min(2, this.P.banda + 1), a: 0, s: 1, d: 2, 1: 0, 2: 1, 3: 2, ArrowUp: this.P.banda, ' ': this.P.banda }[e.key];
    if (b !== undefined && this.stare === 'zboara') { e.preventDefault(); this.apasa(b, e.timeStamp, true); }
  }

  /* ---------- pauza și ieșirea ---------- */
  partida() { return { id: this.date.partida.id, apasari: this.apasari, pas: Math.max(1, this.P.pas) }; }
  titluPauza() { return this.culcat ? 'Întoarce telefonul în picioare' : `Pauză la ${esc(this.piese[this.P.piesa].nume)}`; }
  opreste() {
    if (this.stare !== 'zboara') return; this.stare = 'pauza'; this.pauzaLa = performance.now(); this.sunet.pauza(true); cancelAnimationFrame(this.raf); this.laPauza?.(this.partida()); // dacă nu mai revine, scorul de până aici e deja la server
    this.foaie(`<h2>${this.titluPauza()}</h2><p>Mai poți sta <b data-sec>${Math.ceil(this.ramasPauza() / 1000)}</b> s. Apoi păstrăm scorul de până aici.</p><button class="ab-btn aur" data-f="continua">Continuă</button><button class="ab-btn sters" data-f="gata">Mă opresc aici</button>`);
    this.ceasP = setInterval(() => { const ram = this.ramasPauza(), sec = this.u.foaie.querySelector('[data-sec]'); if (sec) sec.textContent = Math.max(0, Math.ceil(ram / 1000)); if (ram <= 0) { this.expirata = true; this.renunta(); } }, 300);
  }
  ramasPauza() { return (this.date.partida.pauzaMaxMs || 20000) - PORNIRE - 3000 - this.pauzaTotal - (this.pauzaLa ? performance.now() - this.pauzaLa : 0); }
  foaie(h) { this.u.foaie.innerHTML = `<div>${h}</div>`; this.u.foaie.hidden = false; this.u.foaie.querySelector('button')?.focus({ preventScroll: true }); }
  async continua() {
    if (this.stare !== 'pauza' || this.culcat) return; clearInterval(this.ceasP); this.stare = 'revine'; this.sunet.trezeste();
    for (const n of [3, 2, 1]) { this.u.foaie.innerHTML = `<b class="ab-cifra">${n}</b>`; await new Promise(r => setTimeout(r, 430)); if (this.inchisa) return; }
    this.u.foaie.hidden = true; const d = performance.now() - this.pauzaLa; this.pauzaLa = 0; this.pauzaTotal += d; this.t0 += d; this.sunet.pauza(false); this.sunet.aliniaza(this.t0); this.stare = 'zboara'; this.ultim = performance.now(); this.raf = requestAnimationFrame(this.cadru); if (document.hidden || this.culcat) this.opreste();
  }
  renunta() { clearInterval(this.ceasP); this.stare = 'gata'; this.sunet.pauza(false); this.sunet.opreste(); this.trimite(); }
  trimite() { if (this.trimis) return; this.trimis = true; if (this.P.prinse >= 10 && this.P.nApasari >= 10) tinut.pune('stiu', 1); this.laFinal(this.partida(), this.P.rezultat(), this); }
  inchide() { this.inchisa = true; this.stare = 'gata'; cancelAnimationFrame(this.raf); clearInterval(this.ceasP); removeEventListener('resize', this.masoara); removeEventListener('keydown', this.tasta); document.removeEventListener('visibilitychange', this.ascuns); this.sunet.opreste(); this.el.remove(); }

  /* ---------- ce s-a întâmplat în simulare devine lumină și sunet ---------- */
  arataPiesa(i, curata, scut) {
    const p = this.piese[i], lung = p.nume.length; this.cerVechi = this.cer; this.cer = i; this.cerT = i ? 0 : 1;
    const t = this.u.titlu; t.innerHTML = `<div style="--c:${p.culori[0]};--d:${p.culori[1]};--f:${lung > 22 ? 30 : lung > 13 ? 38 : lung > 8 ? 48 : 58}px"><small>${i && i === this.piese.length - 1 ? 'Ultima piesă' : `Piesa ${i + 1} din ${this.piese.length}`}</small><b>${esc(p.nume)}</b>${curata ? `<em>Fără greșeală +${PUNCTE.curata}</em>` : ''}${scut ? '<em class="sc">Un scut înapoi</em>' : ''}</div>`;
  }
  text(s, x, y, c, m = 20, dy = -62) { if (this.texte.length > 9) this.texte.shift(); this.texte.push({ s, x, y, c, m: m * this.m, dy, t: 0 }); }
  scantei(x, y, n, c, v) { for (let i = 0; i < n; i++) { const s = this.sc[this.scI = (this.scI + 1) % this.sc.length], a = Math.random() * 6.283, q = v * (.35 + Math.random() * .75); s.x = x; s.y = y; s.vx = Math.cos(a) * q; s.vy = Math.sin(a) * q * .75 - v * .25; s.v = s.V = .35 + Math.random() * .35; s.c = c; s.m = 5 + Math.random() * 9; } }
  semnele() {
    const ev = this.P.ev; if (!ev.length) return;
    for (const { tip, o, n } of ev.splice(0)) {
      const px = o && this.cx + (o.b - 1) * this.LB, py = this.yl;
      if (tip === 'prins') { this.valuri.push({ b: o.b, t: 0, c: 2 }); this.scantei(px, py - 20, this.fin ? 4 : 11, 'aur', 230); this.text('+' + n, px + 30 * this.m, py - 60, '#ffe28a', 19); this.sunet.nota(o, false); const s = this.P.serie; if (PRAGURI.includes(s)) { this.text('×' + inmultitor(s), this.cx, py - 190, '#fff', 48, -36); this.alb = .25; this.sunet.ping(81, .12, .4); vibreaza(18); for (const b of [0, 1, 2]) this.valuri.push({ b, t: 0, c: 2 }); } }
      else if (tip === 'ritm') { if (n >= 4) { this.text(`${n === 5 ? 'Exact' : 'Pe ritm'} +${o.pct}`, px, py + 46, n === 5 ? '#ffe28a' : '#fff', n === 5 ? 16 : 13, 26); this.scantei(px, py - 20, this.fin ? 2 : n === 5 ? 9 : 5, 'alb', 320); this.sunet.ping(n === 5 ? 93 : 88, .05, .12); vibreaza(8); } }
      else if (tip === 'ratat') { if (n >= PRAGURI[0]) this.text('Seria s-a oprit', this.cx, py - 130, '#ffb3c4', 16); }
      else if (tip === 'lovit') { this.zguduit = 1; this.rosu = 1; this.scantei(px, py - 20, 26, 'rosu', 420); this.valuri.push({ b: o.b, t: 0, c: 3 }); this.text('−1 scut', px, py - 64, '#ff8a9d', 18); this.sunet.lovit(); vibreaza(60); }
      else if (tip === 'curata') this.eCurata = true; else if (tip === 'scut') this.eScut = true;
      else if (tip === 'piesa') { this.arataPiesa(n, this.eCurata, this.eScut); this.eCurata = this.eScut = false; this.alb = .5; vibreaza(14); this.sunet.ping(76, .06, .5); }
      else if (tip === 'sfarsit') { this.stare = 'coboara'; this.u.titlu.innerHTML = `<div style="--c:#ff2fa8;--d:#ffd1ec;--f:${n ? 40 : 34}px"><small>${n ? 'Tot albumul' : esc(this.piese[this.P.piesa].nume)}</small><b>${n ? 'Ai ajuns la Nibiru' : 'Ai rămas fără scuturi'}</b></div>`; this.el.classList.remove('ultimul'); this.gataLa = performance.now(); this.sunet.opreste(); if (n) { this.alb = 1; this.sunet.urale(); vibreaza([20, 60, 40]); } else vibreaza([60, 50, 90]); setTimeout(() => !this.inchisa && this.trimite(), n ? 1300 : 1100); }
    }
  }
  hud() {
    const P = this.P, u = this.u, ori = P.ori, s = P.serie; this.scorV += (P.scor - this.scorV) * .28; if (P.scor - this.scorV < 1) this.scorV = P.scor; const sc = fmt(this.scorV); if (u.scor._t !== sc) u.scor.textContent = u.scor._t = sc;
    if (u.ori._n !== ori) { u.ori.dataset.n = u.ori._n = ori; u.oriT.textContent = '×' + ori; } const jos = [0, ...PRAGURI][ori - 1], sus = PRAGURI[ori - 1], pl = sus ? (s - jos) / (sus - jos) : 1; if (u.ori._p !== pl) { u.ori._p = pl; u.oriI.style.transform = `scaleX(${pl})`; }
    if (u.scut._n !== P.scut) { u.scut._n = P.scut; u.scut.forEach((e, i) => e.classList.toggle('dus', i >= P.scut)); this.el.classList.toggle('ultimul', P.scut === 1); }
    const pas = P.pas; this.H.piese.forEach((p, i) => { const f = Math.round(tine((pas - p.start) / (p.stop - p.start), 0, 1) * 200) / 200; if (u.mers[i]._f !== f) { u.mers[i]._f = f; u.mers[i].style.transform = `scaleX(${f})`; } });
  }
  // lecția, în prima piesă: banda cu nota, satelitul, apoi momentul potrivit. După o partidă jucată nu mai apare
  cum(pas) {
    if (this.cumGata) return; const u = this.u, O = this.P.O, t = pas - INTRARE, nota = O.find(o => !o.stare && !o.tip && o.t - pas > -4), sat = O.find(o => !o.stare && o.tip);
    const ce = t > 1250 || !nota ? null : sat && t > 350 && sat.t - pas < 190 ? ['sat', 'Ferește-te de sateliți'] : t < 620 ? ['nota', 'Atinge banda cu nota'] : t > 690 ? ['ritm', 'Exact în cerc: mai multe puncte'] : 0;
    if (ce === null) { this.cumGata = true; u.cum.classList.add('stins'); return; } if (!ce) return;
    if (u.cum._t !== ce[0]) { u.cum._t = ce[0]; u.cumT.textContent = ce[1]; u.cum.classList.toggle('sat', ce[0] === 'sat'); } if (u.cum._b !== nota.b) { u.cum._b = nota.b; u.cumB.forEach((e, i) => e.classList.toggle('da', i === nota.b)); u.cumD.style.setProperty('--b', nota.b); }
  }

  /* ---------- un cadru ---------- */
  cadru(acum) {
    if (this.inchisa || this.stare === 'pauza') return; this.raf = requestAnimationFrame(this.cadru); const js = performance.now(); acum = js; const dt = Math.min(.05, (acum - this.ultim) / 1000), interval = acum - this.ultim; this.ultim = acum;
    if (this.stare === 'zboara') { this.P.pana(Math.max(0, this.pasDe(acum))); this.semnele(); this.sunet.mergi(acum); this.cum(this.P.pas); }
    this.hud(); this.desen((acum - this.t0) / PAS_MS, dt);
    const cost = performance.now() - js; this.desenJs += cost; this.nCadre++; this.costMax = Math.max(this.costMax || 0, this.nCadre > 20 ? cost : 0);
    // telefon încet: desenăm cu mai puține puncte, jocul rămâne la fel
    this.cadre.push(interval); if (this.cadre.length === 50) { const m = this.cadre.slice().sort((a, b) => a - b)[25], q = this.calitate; this.cadre.length = 0; if (this.lent && m > this.lent * .88) { this.calitate = this.calInainte; this.lent = 0; this.calFixa = true; this.masoara(); } else if (!this.calFixa && m > 21 && q > 1) { this.lent = m; this.calInainte = q; this.calitate = Math.max(1, q - .5); this.masoara(); } }
  }
  ad(z) { return 1 / (1 + ADANC * z); }
  bara(x, z, lat, c, gros) { const s = this.ad(z), y = this.yv + (this.yl - this.yv) * s, w = lat * this.LB * s; x.fillStyle = c; x.fillRect(this.cx - w, y - gros * s / 2, w * 2, gros * s); }
  desen(t, dt) {
    const { x, cx, yv, yl, LB, W, Hh: H, P, im, m } = this, total = this.H.total, i = this.cer, c = this.piese[i].culori, pz = this.H.piese[i], fin = this.fin, dy = yl - yv;
    const bataie = 6000 / pz.bpm, faza = ((t - pz.start) / bataie % 1 + 1) % 1, b = (1 - faza) ** 3, mers = tine(t / total, 0, 1); this.cerT = Math.min(1, this.cerT + dt * 1.6); this.zguduit = Math.max(0, this.zguduit - dt * 2.6); this.rosu = Math.max(0, this.rosu - dt * 2); this.alb = Math.max(0, this.alb - dt * 1.9); if (this.stare === 'coboara') this.stins = Math.min(1, this.stins + dt * (P.terminat ? .9 : 1.1));
    // cât de repede vin: fiecare piesă cu viteza ei, trecerea e lină
    const dorit = 195 - (this.piese[i].bpm - 92) * .9; this.vizibil = this.vizibil ? this.vizibil + (tine(dorit, 120, 200) - this.vizibil) * Math.min(1, dt * 2.4) : tine(dorit, 120, 200); const V = this.vizibil;
    const zg = fin ? 0 : this.zguduit ** 2; x.setTransform(this.k, 0, 0, this.k, 0, 0); x.globalAlpha = 1;
    if (this.cerT < 1) { x.drawImage(this.ceruri[this.cerVechi], 0, 0, W, H); x.globalAlpha = this.cerT; } x.drawImage(this.ceruri[i], 0, 0, W, H); x.globalAlpha = 1;
    if (zg) x.translate(Math.sin(t * 1.7) * 11 * zg, Math.cos(t * 2.3) * 8 * zg);

    // stele care fug spre margini
    x.fillStyle = '#fff'; const raza = Math.hypot(W, H) * .62, dst = fin ? .1 : .34 + b * .1; for (const s of this.stele) { s.r += dt * dst * s.v * (.25 + s.r); if (s.r > 1.15) s.r = .08 + (s.r * 7.13 % .1); const a = s.r * raza, co = Math.cos(s.u), si = Math.sin(s.u) * .9, q = .6 + s.r * 1.9; x.globalAlpha = tine(s.r * 1.5 - .1, 0, .85); x.fillRect(cx + co * a, yv + si * a, q, q + (fin ? 0 : s.r * 5 * Math.abs(si))); } x.globalAlpha = 1;

    // planeta crește pe măsură ce treci prin album
    const cresc = mers * mers * .55 + mers * .45, sosire = P.terminat ? this.stins * this.stins : 0, R = LB * (.5 + cresc * .88 + b * .018) * (1 + sosire * 3.6), yP = yv - R * .42 + sosire * H * .2; x.drawImage(this.planeta, cx - R * 1.5, yP - R * 1.5, R * 3, R * 3);

    // drumul
    const sus = this.ad(2.6), jos = (H - yv) / dy, l = 1.5 * LB; x.fillStyle = this.gDrum; x.beginPath(); x.moveTo(cx - l * sus, yv + dy * sus); x.lineTo(cx + l * sus, yv + dy * sus); x.lineTo(cx + l * jos, H); x.lineTo(cx - l * jos, H); x.fill();
    this.lumB = (this.lumB ?? 1) + (P.banda - (this.lumB ?? 1)) * Math.min(1, dt * 20); const lb = this.lumB - 1; x.globalAlpha = .17 + b * .1; x.fillStyle = c[0]; x.beginPath(); x.moveTo(cx + (lb - .5) * LB * sus, yv + dy * sus); x.lineTo(cx + (lb + .5) * LB * sus, yv + dy * sus); x.lineTo(cx + (lb + .5) * LB * jos, H); x.lineTo(cx + (lb - .5) * LB * jos, H); x.fill(); x.globalAlpha = 1;
    // barele de ritm vin odată cu muzica, iar coloanele de pe margini bat cu ele
    const prima = Math.ceil((t - V * .16 - pz.start) / bataie * 4), rosuL = this.rosu > .02;
    for (let k = prima + 26; k >= prima; k--) {
      const tb = pz.start + k * bataie / 4, z = (tb - t) / V; if (z > CAUT || z < -.15 || tb > total) continue; const a = Math.min(1, (CAUT - z) * 2.4), s = this.ad(z), y = yv + dy * s;
      if (k % 4 === 0) { x.globalAlpha = a * (k % 16 === 0 ? .5 : .2); this.bara(x, z, 1.5, k % 16 === 0 ? c[1] : c[0], k % 16 === 0 ? 4 : 2.500); }
      const n = ((k * 7 + 3) % 5 + 5) % 5 + (k % 4 === 0 ? 2 : 0), h = (18 + n * 14 + b * (20 + n * 13)) * m * s, lx = (l + 20 * m) * s, g = 11 * m * s; x.globalAlpha = a * (.3 + b * .4); x.fillStyle = k % 2 ? c[0] : c[1]; x.fillRect(cx - lx - g, y - h, g, h); x.fillRect(cx + lx, y - h, g, h); x.globalAlpha = a * .9; x.fillRect(cx - lx - g, y - h, g, 2.500 * s); x.fillRect(cx + lx, y - h, g, 2.500 * s);
    }
    // marginile și despărțiturile, cu lumină din linii suprapuse (umbrele ar costa prea mult)
    const aprins = Math.min(1, P.serie / PRAGURI[2]); for (const [gr, al, cu] of [[13, .1 + aprins * .12, c[0]], [5.500, .34 + b * .2, c[0]], [2, 1, rosuL ? '#ff5470' : '#fff']]) { x.globalAlpha = al; x.fillStyle = cu; for (const d of [-1, 1]) { const a = cx + d * l * sus, e = cx + d * l * jos, p = gr * m; x.beginPath(); x.moveTo(a - p * sus / 2, yv + dy * sus); x.lineTo(a + p * sus / 2, yv + dy * sus); x.lineTo(e + p * jos / 2, H); x.lineTo(e - p * jos / 2, H); x.fill(); } }
    x.globalAlpha = .3; x.fillStyle = c[1]; for (const d of [-.5, .5]) { const a = cx + d * LB * sus, e = cx + d * LB * jos; x.beginPath(); x.moveTo(a, yv + dy * sus); x.lineTo(a + .5, yv + dy * sus); x.lineTo(e + 1.200, H); x.lineTo(e - 1.200, H); x.fill(); }

    x.globalCompositeOperation = 'lighter'; x.globalAlpha = .5 + b * .15; x.drawImage(im.piesa[i], cx - LB * 1.1, yv + dy * sus - LB * .34, LB * 2.2, LB * .74); x.globalCompositeOperation = 'source-over';
    // porțile dintre piese
    for (let k = this.H.piese.length - 1; k >= 0; k--) { const z = (this.H.piese[k].start - t) / V; if (z > CAUT || z < -.19 || !k) continue; const s = this.ad(z), y = yv + dy * s, rx = l * 1.14 * s, ry = LB * 1.85 * s, cu = this.piese[k].culori, a = Math.min(1, (CAUT - z) * 2.4); for (const [gr, al, q] of [[26, .16, cu[0]], [13, .4, cu[0]], [4.500, 1, cu[1]]]) { x.globalAlpha = al * a; x.strokeStyle = q; x.lineWidth = gr * s * m; x.beginPath(); x.ellipse(cx, y, rx, ry, 0, Math.PI, 0); x.stroke(); } }
    x.globalAlpha = 1;

    // inelele: aici se prinde nota
    for (let k = 0; k < 3; k++) { const px = cx + (k - 1) * LB, r = LB * (.35 + b * .03), mea = k === P.banda; x.globalAlpha = mea ? .95 : .42; x.strokeStyle = mea ? '#fff' : c[1]; x.lineWidth = mea ? 3 : 2; x.beginPath(); x.ellipse(px, yl, r, r * .34, 0, 0, 6.284); x.stroke(); x.globalAlpha = mea ? .3 : .12; x.lineWidth = 9; x.strokeStyle = c[0]; x.beginPath(); x.ellipse(px, yl, r, r * .34, 0, 0, 6.284); x.stroke(); }
    for (const v of this.valuri) { v.t += dt * 2.8; if (v.t >= 1) continue; const px = cx + (v.b - 1) * LB, r = LB * (.35 + v.t * (v.c === 1 ? .22 : .5)); x.globalAlpha = (1 - v.t) * (v.c === 1 ? .5 : .95); x.strokeStyle = v.c === 2 ? '#ffd257' : v.c === 3 ? '#ff2446' : '#fff'; x.lineWidth = (1 - v.t) * 7 + 1; x.beginPath(); x.ellipse(px, yl, r, r * .34, 0, 0, 6.284); x.stroke(); } if (this.valuri.length && this.valuri[0].t >= 1) this.valuri.shift();

    // notele și sateliții, de la cei mai depărtați la cei mai apropiați
    const O = P.O; let ult = P.i; while (ult < O.length && (O[ult].t - t) / V < CAUT) ult++;
    const nava = () => this.deseneazaNava(x, t, dt, b); let pusa = false;
    for (let k = ult - 1; k >= Math.max(0, P.i - 6); k--) {
      const o = O[k], z = (o.t - t) / V; if (z < -.17 || o.stare === 1) continue; if (!pusa && z < -.012) { nava(); pusa = true; } const s = this.ad(z), y = yv + dy * s, px = cx + (o.b - 1) * LB * s, a = Math.min(1, (CAUT - z) * 3.4);
      if (!o.tip) { const d = 104 * m * s, sar = (20 + Math.sin(t * .05 + o.k) * 2) * m * s; x.globalAlpha = a * (o.stare === 2 ? .25 : .5); x.drawImage(im.aur, px - 40 * m * s, y - 13 * m * s, 80 * m * s, 26 * m * s); x.globalAlpha = a * (o.stare === 2 ? .35 : 1); x.drawImage(im.nota, px - d / 2, y - d / 2 - sar, d, d); }
      else { const d = 128 * m * s; x.globalAlpha = a * .75; x.drawImage(im.rosu, px - LB * .55 * s, y - 17 * m * s, LB * 1.1 * s, 34 * m * s); if (o.stare === 2) continue; x.globalAlpha = a; x.save(); x.translate(px, y - 25 * m * s); x.rotate(Math.sin(t * .022 + o.k) * .22); x.drawImage(im.sat, -d / 2, -d * .4, d, d * .8); x.restore(); }
    }
    x.globalAlpha = 1; if (!pusa) nava();

    // scântei, texte, lumini peste tot ecranul
    x.globalCompositeOperation = 'lighter'; for (const s of this.sc) { if (s.v <= 0) continue; s.v -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 480 * dt; const a = tine(s.v / s.V, 0, 1), d = s.m * m * (.5 + a) * 1.8; x.globalAlpha = a; x.drawImage(im[s.c], s.x - d / 2, s.y - d / 2, d, d); } x.globalCompositeOperation = 'source-over';
    x.textAlign = 'center'; x.textBaseline = 'middle'; for (const q of this.texte) { q.t += dt * 1.45; if (q.t >= 1) continue; const a = q.t < .12 ? q.t / .12 : q.t > .6 ? (1 - q.t) / .4 : 1, e = 1 - (1 - q.t) ** 3, sc = q.t < .12 ? .6 + q.t / .12 * .4 : 1; x.globalAlpha = a; x.font = `900 ${q.m * sc}px Unbounded, Arial Black, sans-serif`; x.lineWidth = q.m * .22; x.lineJoin = 'round'; x.strokeStyle = 'rgba(20,4,36,.85)'; x.strokeText(q.s, q.x, q.y + q.dy * e); x.fillStyle = q.c; x.fillText(q.s, q.x, q.y + q.dy * e); } while (this.texte.length && this.texte[0].t >= 1) this.texte.shift();
    x.globalAlpha = 1; x.fillStyle = this.gJos; x.fillRect(-20, H * .84, W + 40, H * .18);
    if (this.rosu > .01) { x.globalAlpha = this.rosu * .34; x.fillStyle = '#ff1238'; x.fillRect(-20, -20, W + 40, H + 40); } if (this.alb > .01) { x.globalAlpha = this.alb * .3; x.fillStyle = c[1]; x.fillRect(-20, -20, W + 40, H + 40); }
    if (this.stins) { x.globalAlpha = P.terminat ? tine(this.stins * 1.5 - .5, 0, 1) : this.stins * .9; x.fillStyle = P.terminat ? '#ffd3ee' : '#07020f'; x.fillRect(-20, -20, W + 40, H + 40); } x.globalAlpha = 1;
  }
  deseneazaNava(x, t, dt, b) {
    const { LB, m, P, im } = this, tinta = P.banda; const inainte = this.nx; this.nx += (tinta - this.nx) * Math.min(1, dt * 19); const v = (this.nx - inainte) / Math.max(dt, .001); this.incl += (tine(v * .075, -.5, .5) - this.incl) * Math.min(1, dt * 16);
    const cade = P.terminat || this.stare !== 'coboara' ? 0 : this.stins, pleaca = P.terminat ? this.stins : 0, px = this.cx + (this.nx - 1) * LB * (1 - pleaca * .9), vine = (1 - tine((t * PAS_MS + PORNIRE) / 900, 0, 1)) ** 3, py = this.yl - 30 * m + vine * (this.Hh - this.yl + 90 * m) + Math.sin(t * .045) * 3 - pleaca * (this.yl - this.yv) * .8 + cade * 190, d = 88 * m * (1 - pleaca * .75);
    x.save(); x.translate(px, py); x.rotate(this.incl + cade * 1.4); const f = (34 + Math.sin(t * .9) * 4 + b * 10) * m * (1 - pleaca * .7); x.globalCompositeOperation = 'lighter'; x.globalAlpha = cade ? 1 - cade : .95; x.drawImage(im.foc, -15 * m * (d / 88 / m), d * .34, 30 * m * (d / 88 / m), f * 1.9); x.drawImage(im.alb, -7 * m * (d / 88 / m), d * .36, 14 * m * (d / 88 / m), f); x.globalCompositeOperation = 'source-over';
    x.globalAlpha = P.pas < P.imun && P.lovituri && (t | 0) % 12 < 5 ? .35 : 1 - cade * .7; x.drawImage(im.nava, -d / 2, -d * .55, d, d * 1.1); x.restore(); x.globalAlpha = 1;
  }
}

/* =====================================================================
   COPERTA — desenată în cod. Când există fișierul adevărat (coperta, în album.json), se arată el.
   ===================================================================== */
export async function deseneazaCoperta(cv, a) {
  const S = cv.width = cv.height = 720, x = cv.getContext('2d'), [om, pl] = await Promise.all([poza(ASTRO), poza(PLANETA), document.fonts?.load('900 80px Unbounded', 'Ăș').catch(() => {}), document.fonts?.load('700 40px Antonio').catch(() => {})]);
  let g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#16052b'); g.addColorStop(.5, '#4a0f63'); g.addColorStop(1, '#a3126f'); x.fillStyle = g; x.fillRect(0, 0, S, S); lumina(x, S / 2, S * .66, S * .62, '#ff2fa8', .75); lumina(x, S * .05, 0, S * .5, '#8b4dff', .5);
  for (let i = 0; i < 90; i++) { x.globalAlpha = .2 + (i * .37 % .6); x.fillStyle = '#fff'; const q = 1 + (i * .61 % 1.800); x.fillRect((i * 271.7) % S, (i * 137.3) % (S * .8), q, q); } x.globalAlpha = 1;
  // șanțurile discului devin orbite, câte una pentru fiecare piesă
  const cx = S / 2, cy = S * .72, R = S * .31; for (let k = 0; k < 26; k++) { x.strokeStyle = k % 4 ? 'rgba(255,214,130,.13)' : 'rgba(255,214,130,.5)'; x.lineWidth = k % 4 ? 1.500 : 2; x.beginPath(); x.arc(cx, cy, R + 16 + k * 11, 0, 7); x.stroke(); }
  a.piese.forEach((p, i) => { const r = R + 16 + (i % 6) * 44, u = -2.750 + i * 2.360 / Math.max(1, a.piese.length - 1) * 1.000, px = cx + Math.cos(u) * r, py = cy + Math.sin(u) * r; lumina(x, px, py, 34, p.culori[0], .95); x.fillStyle = p.culori[1]; x.beginPath(); x.arc(px, py, 9.500, 0, 7); x.fill(); });
  const c = chipPlaneta(pl, R, 1, .35); x.drawImage(c, cx - R * 1.5, cy - R * 1.5);
  if (om) { const h = S * .74, w = h * om.width / om.height; x.save(); x.shadowColor = 'rgba(20,0,40,.75)'; x.shadowBlur = 40; x.drawImage(om, cx - w / 2, S * .335, w, h); x.restore(); }
  g = x.createLinearGradient(0, S * .72, 0, S); g.addColorStop(0, 'rgba(22,4,40,0)'); g.addColorStop(1, 'rgba(22,4,40,.85)'); x.fillStyle = g; x.fillRect(0, S * .7, S, S * .3);
  x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#ffe3a0'; x.font = '700 34px Antonio, sans-serif'; try { x.letterSpacing = '9px'; } catch (e) {} x.fillText(a.artist.toUpperCase(), cx + 4, 72); try { x.letterSpacing = '0px'; } catch (e) {}
  let m = 150; do { x.font = `900 ${m}px Unbounded, Arial Black, sans-serif`; m -= 4; } while (x.measureText(a.titlu).width > S * .9 && m > 30); x.shadowColor = 'rgba(20,0,40,.6)'; x.shadowBlur = 26; x.shadowOffsetY = 8; x.fillStyle = '#fff'; x.fillText(a.titlu, cx, 92 + m * .92); x.shadowColor = 'transparent';
}

/* =====================================================================
   ECRANUL ALBUMULUI ȘI FINALUL
   ===================================================================== */
function ramas(ms) { const m = Math.max(1, Math.ceil(ms / 6e4)), h = Math.floor(m / 60), z = Math.floor(h / 24); return z > 1 ? nr(z, 'zi', 'zile') : z ? (h % 24 ? `o zi și ${h % 24} h` : 'o zi') : h ? `${h} h ${m % 60} min` : `${m} min`; }
const candva = t => new Date(t).toLocaleString('ro-RO', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Bucharest' }).replace(/ la /, ', ora ').replace(/(\d{4}),?/, '$1');
const locuri = p => p.de === p.pana ? `Locul ${p.de}` : `Locurile ${p.de}–${p.pana}`;
const INCERC = e => e.ramase ? (e.ramase === e.total ? nr(e.total, 'încercare', 'încercări') + ' la clasament azi' : `Mai ai ${nr(e.ramase, 'încercare', 'încercări')} la clasament azi`) : 'Acum joci de antrenament. Mâine ai încercări noi la clasament.';

// drumul prin album: rânduri de câte trei, legate între ele
function drum(a, eu) {
  const n = a.piese.length, r = Math.ceil(n / 3), L = 340, RH = 104, loc = i => { const y = i / 3 | 0, c = i % 3; return [58 + (y % 2 ? 2 - c : c) * 112, 38 + y * RH]; }, ajuns = eu ? eu.piesa : -1; let d = '', da = '';
  for (let i = 0; i < n; i++) { const [x, y] = loc(i); if (!i) { d = `M${x} ${y}`; da = d; continue; } const [a0, b0] = loc(i - 1), q = b0 === y ? `C${(a0 + x) / 2} ${b0 - 16} ${(a0 + x) / 2} ${y + 16} ${x} ${y}` : `C${a0 + (a0 > 170 ? 66 : -66)} ${b0 + 14} ${x + (x > 170 ? 66 : -66)} ${y - 14} ${x} ${y}`; d += q; if (i <= ajuns) da += q; }
  return `<div class="ab-drum" style="height:${r * RH - 4}px"><svg viewBox="0 0 ${L} ${r * RH}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/><path class="da" d="${da}"/></svg>${a.piese.map((p, i) => { const [x, y] = loc(i), t = eu?.terminat || i < ajuns, aici = !eu?.terminat && i === ajuns; return `<div class="${t ? 'da' : aici ? 'aici' : ''}" style="left:${x / L * 100}%;top:${y / (r * RH) * 100}%;--c:${p.culori[0]};--d:${p.culori[1]}"><i>${t ? ic('bifa') : i + 1}</i><b>${esc(p.nume)}</b>${aici ? '<small>ai ajuns aici</small>' : ''}</div>`; }).join('')}</div>`;
}
function tabel(D) {
  const { album: a, eu } = D, rand = r => `<div class="ab-rand ${r.eu ? 'eu' : ''} ${r.porecla ? '' : 'liber'}"><i>${r.loc}</i><span>${r.porecla ? esc(r.porecla) : 'Loc liber'}${r.eu ? ' <em>tu</em>' : r.exemplu ? ' <small>exemplu</small>' : ''}</span><b>${r.scor ? fmt(r.scor) : '–'}</b></div>`;
  return (a.premii.length ? a.premii.map(p => `<div class="ab-grup g${p.de}"><h3>${ic(p.desen)}<span>${locuri(p)}</span><b>${esc(p.nume)}</b></h3>${D.primii.filter(r => r.loc >= p.de && r.loc <= p.pana).map(rand).join('')}</div>`).join('') : D.primii.filter((r, i) => r.porecla || i < 3).map(rand).join(''))
    + (eu?.loc > 10 ? `<div class="ab-rand eu afara"><i>${fmt(eu.loc)}</i><span>${esc(eu.porecla)} <em>tu</em></span><b>${fmt(eu.scor)}</b></div>` : '');
}
const etichete = a => `${a.reclama ? '<span class="ab-et ad">Reclamă</span>' : ''}${a.exemplu ? '<span class="ab-et ex">exemplu</span>' : ''}`;
const butonAsculta = a => `<${a.linkAlbum ? `a href="${esc(a.linkAlbum)}" target="_blank" rel="noopener"` : 'button'} class="ab-btn sters asc" data-a="asculta">${ic('casti')}<span>Ascultă albumul<small>fără puncte, fără stele</small></span></${a.linkAlbum ? 'a' : 'button'}>`;
// coperta: fișierul artistului sau desenul nostru, făcut o singură dată
let desenGata = null;
function puneCoperta(loc, a) {
  const desen = () => { const c = document.createElement('canvas'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Coperta albumului ${a.titlu}, desen`); loc.replaceChildren(c); if (desenGata?.k === a.artist + a.titlu) { c.width = c.height = desenGata.c.width; c.getContext('2d').drawImage(desenGata.c, 0, 0); } else deseneazaCoperta(c, a).then(() => (desenGata = { k: a.artist + a.titlu, c })); };
  if (!a.coperta) return desen(); const i = new Image(); i.alt = `Coperta albumului ${a.titlu}`; i.onerror = desen; i.src = a.coperta; loc.replaceChildren(i);
}
// ce ai de făcut ca să urci: locul de deasupra și, dacă e altul, locul cu premiul mai mare
function urmatorul(D) {
  const e = D.eu, P = D.primii; if (!e.loc) return null;
  if (e.loc === 1) return P[1].scor ? { text: [`Cu ${fmt(e.scor - P[1].scor)} în fața locului 2`], cat: 1 } : null;
  const sus = Math.min(10, e.loc - 1), gr = e.loc > 10 ? null : D.album.premii.filter(p => p.pana < e.loc).sort((x, y) => y.pana - x.pana)[0], pana = t => fmt(t.scor - e.scor + 1), t = P[sus - 1], g = gr && P[gr.pana - 1]; if (!t?.scor) return null;
  return !g || gr.pana === sus ? { text: [`Încă ${pana(t)} până la locul ${sus}${t.premiu && (g || e.loc > 10) ? ': ' + esc(mic(t.premiu)) : ''}`], cat: tine(e.scor / t.scor, 0, 1) } : { text: [`Locul ${sus}: încă ${pana(t)}`, `${esc(g.premiu)}: încă ${pana(g)}`], cat: tine(e.scor / g.scor, 0, 1) };
}
function locul(D, scurt) {
  const e = D.eu; if (!e?.poate || D.inchis) return ''; const al10 = D.primii[9].scor || 0;
  if (!e.loc) return scurt ? '' : `<p class="ab-mic ab-prag">${al10 ? `Îți trebuie ${fmt(al10 + 1)} ca să intri în primii 10` : 'E loc liber în primii 10'}</p>`;
  const pr = e.loc <= 10 ? D.primii[e.loc - 1] : null, u = urmatorul(D), sub = pr?.premiu ? `Dacă rămâi aici: ${esc(mic(pr.premiu))}` : e.premii ? '' : 'în clasamentul 14–17 ani';
  return `<div class="ab-loc ${pr ? 'sus' : ''}"><div><b>Locul ${fmt(e.loc)}</b>${sub ? `<span>${sub}</span>` : ''}</div>${pr?.desen ? ic(pr.desen) : ''}${u ? `<p class="ab-urm"><u><i style="transform:scaleX(${u.cat})"></i></u>${u.text.map(t => `<span>${t}</span>`).join('')}</p>` : ''}</div>${pr && e.minor ? '<p class="ab-mic">Premiul se ridică împreună cu un părinte.</p>' : ''}`;
}
const premiile = a => `<ul class="ab-prem">${a.premii.map(p => `<li>${ic(p.desen)}<b>${esc(p.nume)}</b><span>${mic(locuri(p))}</span></li>`).join('')}</ul>${a.exemplu ? '<p class="ab-mic ab-prag">Premii de exemplu. Pe cele adevărate le alege artistul.</p>' : ''}`;
const dinScor = p => p === 50 ? 'jumătate din scorul tău' : `${p} % din scorul tău`;
function regulile(D) {
  const a = D.album, e = D.eu, gr = (t, l) => `<h3>${t}</h3><ul>${l.filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  return gr('Punctele', [`O notă prinsă înseamnă ${PUNCTE.nota} puncte. Dacă atingi exact când ajunge în cerc, primești până la 5 în plus.`, `Prinzi note la rând și punctele cresc: de la ${PRAGURI[0]} ×2, de la ${PRAGURI[1]} ×3, de la ${PRAGURI[2]} ×4. O notă scăpată oprește seria, dar nu scade nimic.`, `O piesă fără greșeală aduce ${PUNCTE.curata}. Tot albumul, încă ${PUNCTE.final}.`, `Ai ${SCUT} scuturi, iar un satelit îți ia unul. Primești unul înapoi după o piesă fără lovituri.`])
    + gr('Clasamentul', ['Participarea e gratuită. Nimic nu se trage la sorți: contează doar scorul.', `Ai ${nr(e.incercari.total, 'încercare', 'încercări')} la clasament pe zi. Restul partidelor sunt antrenament.`, 'Toți primesc aceleași note, în același ritm. Doar benzile se schimbă.', 'La scor egal, locul e al celui care a făcut scorul primul.', D.inchideLa && `Clasamentul se închide ${candva(D.inchideLa)}. Partida pornită înainte contează.`, 'Nu cerem nume și nici telefon.'])
    + (e.premii ? gr('Premiile', [`${a.premii.map(p => `${locuri(p)}: ${mic(p.nume)}`).join('. ')}.`, `După închidere verificăm partidele. Apoi primii 10 primesc un cod în aplicație și ridică premiul ${a.unde}.`, a.probaLaStand && `Înainte de premiu joci la stand, de față cu noi. Ai două încercări să faci ${dinScor(a.probaLaStand)}. Așa știm că ai jucat tu, nu un program.`, 'O persoană, un singur premiu.', e.minor ? 'Sub 18 ani, premiul se ridică împreună cu un părinte.' : 'Premiile sunt de la 18 ani.']) : '');
}

export function deschide(opt = {}) {
  stil(); const api = opt.api || API(), el = document.createElement('div'), radacina = document.documentElement, deAsculta = { ...opt }; el.className = 'ab'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Jocul albumului');
  el.innerHTML = '<div class="ab-ecran"><div class="ab-asteapta"><i></i><p>Pornim motoarele…</p></div></div>'; document.body.append(el); const over = radacina.style.overflow; radacina.style.overflow = 'hidden';
  const ecran = el.firstChild, sunet = new Sunet(opt.mut ? opt.mut() : tinut.ia('mut', false)); let D = null, zbor = null, fin = null, ceas = null, viu = true, ocupat = false, gata = false; const $ = s => el.querySelector(s);
  const iesi = () => { if (!viu) return; viu = false; clearInterval(ceas); zbor?.inchide(); sunet.gata(); el.remove(); radacina.style.overflow = over; removeEventListener('keydown', esc27); };
  const pleaca = () => { iesi(); deAsculta.laIesire?.(); }, esc27 = e => { if (e.key === 'Escape' && !zbor) fin ? inapoi() : pleaca(); }; addEventListener('keydown', esc27);
  const toast = t => { let x = $('.ab-toast'); if (!x) { x = document.createElement('div'); x.className = 'ab-toast'; x.setAttribute('role', 'status'); el.append(x); } x.textContent = t; x.classList.remove('da'); void x.offsetWidth; x.classList.add('da'); };
  const pune = (s, h) => { const e = $(s); if (e && e._h !== h) { e._h = h; e.innerHTML = h; } }, mesaj = (t, p, b) => { gata = false; ecran.innerHTML = `<div class="ab-asteapta"><h2>${t}</h2><p>${p}</p>${b}</div>`; };

  async function incarca() {
    const r = await api.ecran(); if (!viu) return; if (!r.ok) { if (!D) mesaj(r.cod === 'retea' ? 'Nu avem semnal' : 'Albumul nu răspunde', esc(r.mesaj || 'Mai încearcă o dată.'), '<button class="ab-btn aur" data-a="reia">Încearcă din nou</button><button class="ab-btn sters" data-a="iesi">Înapoi</button>'); return; }
    D = r; D.dif = r.acum - Date.now(); if (!D.album) return mesaj(`De la ${D.eu.deLa} ani`, `Jocul albumului se joacă de la ${D.eu.deLa} ani. Te așteaptă celelalte jocuri din Nibiru.`, '<button class="ab-btn aur" data-a="iesi">Înapoi la jocuri</button>');
    if (!gata) schelet(); if (!fin && !zbor) umple();
  }
  function schelet() {
    const a = D.album; gata = true; ecran.innerHTML = `<header><button class="ab-rotund" data-a="iesi" aria-label="Înapoi">${ic('inapoi')}</button><span class="ab-ets">${etichete(a)}</span></header>
      <div class="ab-erou"><div class="ab-disc"><i></i></div><div class="ab-plic"></div></div>
      ${a.coperta ? `<div class="ab-nume"><p>${esc(a.artist)}</p><h1 style="font-size:${a.titlu.length > 22 ? 23 : a.titlu.length > 12 ? 27 : 32}px">${esc(a.titlu)}</h1></div>` : ''}
      <div class="ab-start"></div><section class="ab-sloc"></section>
      <section><h2>Drumul prin album</h2><div class="ab-card ab-sdrum"></div></section>
      <section><h2>${D.eu.premii ? 'Primii 10' : 'Clasamentul 14–17 ani'}</h2><p class="ab-sub"></p><div class="ab-card ab-tabel"></div></section>
      <section class="ab-centru">${butonAsculta(a)}</section>
      <section><details class="ab-card ab-reguli"><summary>Regulile, pe scurt</summary><div></div></details></section>`;
    puneCoperta($('.ab-plic'), a);
  }
  function umple() {
    const { album: a, eu } = D, acum = Date.now() + D.dif, b = eu.bon, j = (t, c = 'aur mare') => `<button class="ab-btn ${c}" data-a="joaca">${ic('joaca')}${t}</button>`; let h = '<h2 class="ab-e">Albumul e jocul</h2>';
    if (b) h += `<div class="ab-castig">${ic(D.primii[b.loc - 1]?.desen)}<b>Locul ${b.loc}</b><p>${esc(b.premiu)} de la artist. Arată codul ${esc(a.unde)}.${b.proba ? ` Joci întâi o partidă cu noi: ai nevoie de ${fmt(b.proba)}.` : ''}${b.minor ? ' Vino împreună cu un părinte.' : ''}</p><button class="ab-btn aur" data-a="bon">Vezi codul</button></div>${j('Joacă de plăcere', 'sters')}`;
    else if (D.inchis) h += `<p>${D.confirmat || !eu.premii ? 'Clasamentul s-a închis. Poți juca mai departe, de plăcere.' : `Clasamentul s-a închis. Verificăm partidele, apoi primii 10 primesc codul aici.${eu.loc ? ` Acum ești pe locul ${fmt(eu.loc)}.` : ''}`}</p>${j('Joacă albumul')}`;
    else h += `<p>${a.piese.length} piese, ${a.durataSecunde} de secunde. Prinzi notele, te ferești de sateliți.</p>${j('Joacă albumul')}<p class="ab-meta"><span>${INCERC(eu.incercari)}</span>${D.inchideLa ? `<span>${ic('ceas')}Se închide în ${ramas(D.inchideLa - acum)}</span>` : ''}</p>`;
    pune('.ab-start', h); pune('.ab-sloc', (!D.inchis && eu.premii && !eu.loc ? premiile(a) : '') + locul(D) + (eu.insigna ? `<div class="ab-insigna">${ic('bifa')}<span><b>${esc(a.insigna)}</b>insigna ta</span></div>` : '')); pune('.ab-sdrum', drum(a, eu)); pune('.ab-tabel', tabel(D));
    pune('.ab-sub', !eu.premii ? 'Aici nu sunt premii. Contează doar scorul.' : D.confirmat ? 'Câștigătorii au codul în aplicație.' : D.inchis ? 'Lista e provizorie: verificăm partidele.' : `Primesc produse de la artist, după ce se închide clasamentul.${eu.minor ? ' Premiul se ridică împreună cu un părinte.' : ''}`); pune('.ab-reguli div', regulile(D));
  }

  /* ---------- o partidă, de la buton la final ---------- */
  async function joaca() {
    if (ocupat) return; ocupat = true; sunet.trezeste(); vibreaza(12); $('.ab-erou')?.classList.add('pleaca'); fin?.classList.add('pleaca'); const r = await api.incepe(); ocupat = false; if (!viu) return;
    if (!r.ok) { $('.ab-erou')?.classList.remove('pleaca'); fin?.classList.remove('pleaca'); toast(r.mesaj || 'Nu am putut porni. Mai încearcă.'); if (r.cod === 'varsta') incarca(); return; }
    zbor = new Zbor({ radacina: el, date: r, sunet, laFinal: final, laPauza: p => api.pauza(p) }); deAsculta.laZbor?.(zbor); await zbor.pregateste(); if (!viu || zbor.inchisa) return; $('.ab-erou')?.classList.remove('pleaca'); fin?.remove(); fin = null; ecran.hidden = true; zbor.el.classList.add('da'); zbor.porneste();
  }
  function inapoi() { zbor?.inchide(); zbor = null; fin?.remove(); fin = null; ecran.hidden = false; ecran.scrollTop = 0; if (D?.album) umple(); incarca(); }
  async function final(partida, r, z) {
    const a = D.album, f = fin = document.createElement('div'), p = a.piese[r.piesa], rest = a.piese.length - 1 - r.piesa; f.className = 'ab-final ' + (r.terminat ? 'tot' : ''); for (const [k, v] of [['--c', p.culori[0]], ['--d', p.culori[1]], ['--f', culoare(p.culori[0], .5)]]) f.style.setProperty(k, v);
    f.innerHTML = `<header><button class="ab-rotund" data-a="inapoi" aria-label="Înapoi la album">${ic('inapoi')}</button></header>
      <div class="ab-scena"><div class="ab-erou"><div class="ab-disc"><i></i></div><div class="ab-plic"></div></div><p class="ab-cine"><span>${esc(a.artist)}</span><b>${esc(a.titlu)}</b>${etichete(a)}</p></div>
      <div class="ab-rez"><p class="ab-kick">${r.terminat ? 'Ai trecut prin tot albumul' : `Te-ai oprit la ${esc(p.nume)}`}</p><b class="ab-mare" aria-label="Scor ${r.scor}">0</b><div class="ab-pas">${a.piese.map((q, i) => `<i class="${i < r.piesa || r.terminat ? 'da' : i === r.piesa ? 'aici' : ''}" style="--c:${q.culori[0]}"></i>`).join('')}</div>${r.terminat ? '' : `<p class="ab-mic">${z.expirata ? 'Pauza s-a terminat. Am păstrat scorul de până aici.' : !rest ? 'Era ultima piesă.' : rest === 1 ? 'Mai era o piesă.' : `Mai erau ${rest} piese.`}</p>`}</div>
      <dl class="ab-cifre"><div><dt>note prinse</dt><dd>${r.prinse}<small> din ${r.note}</small></dd></div><div><dt>pe ritm</dt><dd>${r.peRitm}</dd></div><div><dt>la rând</dt><dd>${r.serieMax}</dd></div></dl>
      <div class="ab-verdict"><p class="ab-mic">Verificăm partida…</p></div>
      <div class="ab-butoane"><button class="ab-btn aur mare" data-a="joaca">${ic('joaca')}<span class="ab-iar">Mai încearcă</span></button><p class="ab-mic ab-inc"></p>${butonAsculta(a)}</div>`;
    puneCoperta(f.querySelector('.ab-plic'), a); el.append(f); z.inchide(); zbor = null; requestAnimationFrame(() => f.classList.add('da')); deAsculta.laFinal?.(partida, r);
    // scorul urcă
    const e = f.querySelector('.ab-mare'), t0 = performance.now(), D1 = linistit() ? 1 : tine(700 + r.scor / 4, 900, 2000); let ult = -1; (function urca(t) { if (!f.isConnected) return; const q = tine((t - t0) / D1, 0, 1), v = r.scor * (1 - (1 - q) ** 3); e.textContent = fmt(v); const k = Math.floor(q * 16); if (k !== ult && q < 1) { ult = k; sunet.ping(72 + k, .05, .06); } if (q < 1) requestAnimationFrame(urca); else { e.classList.add('gata'); sunet.ping(88, .12, .5); } })(t0);
    let s; for (let i = 0; i < 8; i++) { s = await api.termina(partida); if (s.ok || s.cod !== 'retea') break; await new Promise(x => setTimeout(x, 1500)); } if (!f.isConnected) return; const v = f.querySelector('.ab-verdict');
    if (!s.ok) { const t = s.cod === 'folosita' ? await api.ecran() : null; if (!f.isConnected) return; if (t?.ok && t.album) { D = { ...t, dif: t.acum - Date.now() }; v.innerHTML = '<p class="ab-mic">Scorul de până aici era deja salvat.</p>' + locul(D, true); } else v.innerHTML = `<div class="ab-loc"><div><b>Partida nu a intrat</b><span>${esc(s.mesaj)}</span></div></div>`; return; }
    D = { ...D, ...s.clasament, dif: s.clasament.acum - Date.now() }; const x = D.eu; deAsculta.laStele?.(s.stele, s); if (s.rezultat.scor !== r.scor) { r.scor = s.rezultat.scor; e.textContent = fmt(r.scor); }
    const linie = s.record ? `<p class="ab-record">${s.recordInainte ? `Record nou. Înainte aveai ${fmt(s.recordInainte)}.` : 'Primul tău scor în clasament.'}</p>` : `<p class="ab-mic">${s.neatinsa ? 'Partida jucată aproape fără atingeri nu intră în clasament.' : s.antrenament ? 'Partidă de antrenament, în afara clasamentului.' : x.scor > r.scor ? `Recordul tău rămâne ${fmt(x.scor)}. Ți-au lipsit ${fmt(x.scor - r.scor + 1)}.` : x.scor ? 'Exact cât recordul tău.' : 'Prinde o notă și intri în clasament.'}</p>`;
    v.innerHTML = linie + locul(D, true) + (s.insignaNoua ? `<div class="ab-insigna nou">${ic('bifa')}<span><b>Insignă nouă</b>${esc(a.insigna)}</span><em>+${s.stele}${STEA}</em></div>` : '');
    f.querySelector('.ab-inc').textContent = D.inchis ? 'Clasamentul s-a închis. Joci de plăcere.' : INCERC(x.incercari); if (!D.inchis && x.incercari.ramase && x.loc <= 10 && x.loc) f.querySelector('.ab-iar').textContent = x.loc > 1 ? 'Urcă mai sus' : 'Încă o partidă'; if (s.insignaNoua || s.record && x.loc <= 10) { sunet.urale(); vibreaza([15, 40, 15]); }
  }
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return; const ce = b.dataset.a;
    if (ce === 'iesi') pleaca(); else if (ce === 'joaca') joaca(); else if (ce === 'inapoi') inapoi(); else if (ce === 'reia') incarca(); else if (ce === 'bon') deAsculta.laBon?.(D.eu.bon);
    else if (ce === 'asculta') { api.asculta(); if (!D.album.linkAlbum) toast('Linkul apare aici când se lansează albumul.'); }
  });
  ceas = setInterval(() => { if (!zbor && !fin && !document.hidden) incarca(); }, 12000); incarca();
  return { el, inchide: iesi, reincarca: incarca, get date() { return D; }, get zbor() { return zbor; }, joaca };
}

/* ecranul mare: primii 10, împrospătați la 5 secunde. Doar porecle, fără nimic despre jucători. */
export function scena(el, { cale = '/api/album/clasament' } = {}) {
  stil(); let viu = true, semn = '', pus = false; el.classList.add('ab-mare-ecran');
  async function trage() {
    if (!viu) return; try { const D = await (await fetch(cale, { cache: 'no-store' })).json(); if (D.ok) { const a = D.album; if (!pus) { pus = true; el.innerHTML = `<div><div class="cp"></div><h1>Albumul e jocul</h1>${a.coperta ? `<p class="n">${esc([a.artist, a.titlu].filter(Boolean).join(', '))}</p>` : ''}<p class="t"></p><p class="e">${etichete(a)}</p></div><ol></ol>`; puneCoperta(el.querySelector('.cp'), a); }
      el.querySelector('.t').textContent = D.confirmat ? 'Aceștia sunt câștigătorii. Felicitări!' : D.inchis ? 'Clasamentul s-a închis. Verificăm partidele.' : D.inchideLa ? `Se închide în ${ramas(D.inchideLa - D.acum)}` : 'Primii 10 primesc produse de la artist'; const s = JSON.stringify(D.primii); if (s !== semn) { semn = s; el.querySelector('ol').innerHTML = D.primii.map(r => `<li class="${r.porecla ? '' : 'liber'}"><i>${r.loc}</i><span>${r.porecla ? esc(r.porecla) : 'Loc liber'}${r.exemplu ? '<small>exemplu</small>' : ''}</span><b>${r.scor ? fmt(r.scor) : ''}</b><em>${esc(r.premiu)}</em></li>`).join(''); } } } catch (e) {}
    setTimeout(trage, 5000);
  }
  trage(); return () => { viu = false; el.classList.remove('ab-mare-ecran'); el.innerHTML = ''; };
}

/* pagina organizatorului: închizi clasamentul, te uiți la partide, scoți ce nu e în regulă, confirmi câștigătorii */
export function panou(el, { baza = '/api/org/album/' } = {}) {
  stil(); el.classList.add('ab-panou'); let sigur = '', semn = '', cSigur = null, nu = '', n = 0;
  const cere = async (ce, corp) => { try { return await (await fetch(baza + ce, corp ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corp) } : { cache: 'no-store' })).json(); } catch (e) { return { ok: false }; } };
  const buton = (f, t, i = '') => `<button class="btn${i && sigur !== f + i ? ' ghost' : ''}" data-f="${f}" data-i="${esc(i)}">${sigur === f + i ? 'Sigur?' : t}</button>`;
  async function trage() {
    const r = await cere('raport'); if (!r.ok) return; const d = r.raport, h = `<h2>${esc(d.album.titlu)}, jocul albumului <small>${d.oameni} au jucat · ${d.auTerminatAlbumul} l-au terminat</small></h2>
      <div class="sir"><p>${d.confirmat ? 'Câștigătorii au codul în aplicație. La stand: întâi partida de probă, pe telefonul nostru, apoi scanezi codul.' : d.inchis ? 'Lista e provizorie. Uită-te la partidele marcate, apoi confirmă.' : `Clasamentul e deschis${d.inchideLa ? `. Se închide în ${ramas(d.inchideLa - d.generatLa)}` : ''}.`}</p>${d.confirmat ? '' : d.inchis ? buton('confirma', 'Confirmă câștigătorii') : buton('inchide', 'Închide clasamentul')}</div>${nu ? `<p class="nu" role="alert">${esc(nu)}</p>` : ''}
      <ol>${d.primii.map(o => `<li${o.loc > 10 ? ' class="afara"' : ''}><i>${o.loc}</i><b>${esc(o.porecla)}</b><span>${fmt(o.scor)} puncte, ${o.dinMaxim} % din maxim · ${o.prinse} din ${o.note} note · bate la ${o.abatereMs} ms de mijloc</span>${o.deVerificat ? '<em>de verificat</em>' : ''}<span class="pr">${o.premiu ? esc(o.premiu) + (o.proba ? `, probă ${fmt(o.proba)}` : '') : ''}</span>${d.confirmat ? '' : buton('scoate', 'Scoate', o.id)}</li>`).join('') || '<li class="gol">Încă nu a jucat nimeni la clasament.</li>'}</ol>`;
    if (h !== semn) { semn = h; el.innerHTML = h; }
  }
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-f]'); if (!b) return; const { f, i } = b.dataset; clearTimeout(cSigur);
    if (sigur !== f + i) { sigur = f + i; cSigur = setTimeout(() => { sigur = ''; trage(); }, 4000); return trage(); } // a doua apăsare hotărăște
    sigur = ''; const r = await cere(f, f === 'scoate' ? { id: i } : {}); nu = r.ok ? '' : r.mesaj || 'Nu a mers. Verifică legătura și mai încearcă.'; trage();
  });
  const c = setInterval(() => el.offsetParent && n++ % 5 === 0 && trage(), 1000); return { trage, inchide: () => clearInterval(c) };
}
