/* Muzica: piesa „Mod Avion” (m/mod-avion.mp3, pusă de Sergiu), două ritmuri compuse de joc sau fișierele jucătorului. */
import { stare } from '../../nucleu/stare.js';
import { ton } from './sunete.js';
import { tine, unul, fisier } from './nuante.js';

/* INTRARE = secunda la care intră tobele: de acolo pornește piesa la decolare. */
const PIESA = 'mod-avion.mp3', INTRARE = 11.6, BATAI = 105;

/* b = bătăi pe minut, jos = nota de bază, trepte = basul fiecărei măsuri, acord = notele ei, toba = pașii loviți, A/B = melodia pe 64 de pași (punct = pauză). */
const note = t => t.trim().split(/\s+/).map(x => x === '.' ? null : +x);
const PIESE = [
  { b: 132, jos: 40, trepte: [0, 5, -3, -5], acord: [[0, 4, 7], [5, 9, 12], [-3, 0, 4], [-5, -1, 2]], toba: [0, 6, 10],
    A: note('12 . . . 16 . 19 . . . 16 . 12 . 14 .  17 . . . 21 . 24 . . . 21 . 17 . 19 .  9 . . . 12 . 16 . . . 21 . 19 . 16 .  14 . . . 19 . 23 . . . 19 . 14 . 11 .'),
    B: note('24 . 23 . 19 . 16 . 19 . . . 24 . 26 .  29 . 28 . 24 . 21 . 24 . . . 21 . 19 .  21 . 19 . 16 . 12 . 16 . . . 19 . 21 .  23 . 19 . 14 . 19 . 23 . 26 . 23 . 19 .') },
  { b: 144, jos: 38, trepte: [0, -2, -4, -5], acord: [[0, 3, 7], [-2, 2, 5], [-4, 0, 3], [-5, -1, 2]], toba: [0, 3, 8, 11],
    A: note('19 . . 15 . . 12 . 15 . 19 . 22 . 19 .  17 . . 14 . . 10 . 14 . 17 . 22 . 17 .  15 . . 12 . . 8 . 12 . 15 . 20 . 15 .  14 . . 11 . . 7 . 11 . 14 . 19 . 23 .'),
    B: note('24 . 24 . 22 . 19 . 15 . . 19 . . 22 .  22 . 22 . 19 . 17 . 14 . . 17 . . 19 .  20 . 20 . 19 . 15 . 12 . . 15 . . 20 .  19 . 23 . 26 . 23 . 19 . 14 . 11 . 7 .') },
];
const LUNG = 384;

export function facMuzica(T, salvare) {
  let nod = null, pas = 0, urm = 0, merge = false, inceata = 1, tarie = 0; const lovituri = [];
  /* fișierele jucătorului */
  let fisiere = [], rand = [], loc = 0, el = null, adresa = '', analiza = null, spectru = null, sursa = null, oprit = false;

  function leaga() {
    const c = T.c; if (!c || nod) return !!nod; const taie = T.filtru('lowpass', 19000, 1, T.bus), tot = c.createGain(), lead = c.createGain(), ecou = c.createGain(), sala = c.createConvolver(), n = c.sampleRate * 2.2 | 0, b = c.createBuffer(2, n, c.sampleRate);
    for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; } sala.buffer = b; tot.gain.value = .55; ecou.gain.value = .34; tot.connect(taie); lead.connect(tot); ecou.connect(T.filtru('highpass', 320, 1, sala)); sala.connect(tot);
    analiza = c.createAnalyser(); analiza.fftSize = 256; spectru = new Uint8Array(128); tot.connect(analiza); nod = { taie, tot, lead, ecou }; return true;
  }
  /* Piesa se ia o singură dată, în timp ce ești în meniu. Cât nu a venit sau dacă nu vine, cântă beatul jocului. */
  let piesa = null; const laPiesa = () => salvare.s.muzica === 'piesa', cuPiesa = () => laPiesa() && !!piesa && stare.setari.muzica;
  function iaPiesa() { if (piesa || iaPiesa.vine) return; iaPiesa.vine = true; fetch(fisier(PIESA)).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { if (oprit) return; piesa = b; if (laPiesa()) { incarca(); if (merge) { el.currentTime = INTRARE; pornesteFisier(); } M.laSchimbare?.(); } }).catch(() => { iaPiesa.vine = false; }); }
  const cuBeat = () => (salvare.s.muzica === 'beat' || laPiesa() && !piesa) && stare.setari.muzica, cuFisiere = () => cuPiesa() || salvare.s.muzica === 'fisiere' && fisiere.length > 0;

  function lead(t, f) {
    const { plic, unda } = T; T.clopot(t, f, .072, .9, nod.lead); T.clopot(t, f, .03, .7, nod.ecou); if (tarie <= .4) return;
    const x = T.filtru('lowpass', 6200, 2, nod.lead); x.connect(nod.ecou); T.aluneca(x.frequency, 6200, 900, t, .28); const g = plic(t, .005, .05, .26, x); for (const d of [-19, -8, 0, 9, 18]) unda('sawtooth', f, t, .32, g, d); unda('square', f / 2, t, .3, g, 4);
  }
  function acord(t, f, lung, g) { for (const x of f) { T.unda('sawtooth', x, t, lung, g, -11); T.unda('sawtooth', x, t, lung, g, 11); } }
  function toba(t, f, p) {
    const { c, curba } = T; T.aluneca(T.unda('sine', 170, t, .22, T.plic(t, .002, .85, .16, nod.tot)).frequency, 170, 42, t, .1); T.suflu(t, .008, 'highpass', 2500, .5, .25, nod.tot);
    const w = c.createWaveShaper(); w.curve = curba; w.connect(T.filtru('lowpass', 820, 1, nod.tot)); const o = T.unda('sine', f, t, .95, T.plic(t, .004, .55, p === 0 ? .7 : .32, w)); if (p === 10) o.frequency.exponentialRampToValueAtTime(f * 2, t + .25); else if (p === 11 || p === 13) o.frequency.exponentialRampToValueAtTime(f * .75, t + .3);
    lovituri.push(t); nod.lead.gain.setValueAtTime(.42, t); nod.lead.gain.linearRampToValueAtTime(1, t + .2);
  }
  /* Un pas = a șaisprezecea parte dintr-o măsură. Straturile intră pe rând, după cât de tare e cursa. */
  function canta(t) {
    const P = PIESE[(pas / LUNG | 0) % PIESE.length], s = 60 / P.b / 4 / inceata, i = pas % 64, m = i >> 4, p = i % 16, plin = (pas / 128 | 0) % 2 === 1, umplere = pas % 128 >= 120, jos = inceata < .95 ? 2 ** (-4 / 12) : 1, f = n => ton(n) * jos, S = (d, tip, fr, q, v, dupa = 0, unde = nod.tot) => T.suflu(t + dupa, d, tip, fr, q, v, unde), n = (plin ? P.B : P.A)[i];
    if (n !== null && n !== undefined) lead(t, f(P.jos + 24 + n));
    if (tarie > .12) {
      const voci = P.acord[m].map(a => f(P.jos + 12 + a));
      if (p === 0) { const x = T.filtru('lowpass', 900 + 900 * tarie, 1, nod.lead), g = T.c.createGain(), d = s * 16; x.connect(nod.ecou); g.connect(x); g.gain.setValueAtTime(1e-4, t); g.gain.linearRampToValueAtTime(.018 + .012 * tarie, t + .5); g.gain.linearRampToValueAtTime(1e-4, t + d + .2); acord(t, voci, d + .3, g); }
      if ([0, 3, 6, 10, 12].includes(p)) { const x = T.filtru('lowpass', 700 + 2600 * tarie, 5, nod.lead); T.aluneca(x.frequency, 700 + 2600 * tarie, 320, t, .2); acord(t, voci, .22, T.plic(t, .006, .028 + .02 * tarie, .17, x)); }
      if (!umplere && (P.toba.includes(p) || plin && p === 14)) toba(t, f(P.jos + P.trepte[m] - 1), p);
      if (p === 8 || umplere && p % 2 === 0) { S(.16, 'bandpass', 1900, .8, .42); S(.12, 'highpass', 3000, .5, .2, .012); S(.2, 'bandpass', 1500, .7, .16, 0, nod.ecou); }
      if (p % 2 === 0) S(.03, 'highpass', 8500, .5, p % 4 ? .13 : .09); if (p === 6 && plin) S(.22, 'highpass', 7000, .5, .07); if (tarie > .3 && (p === 11 || p === 15) && Math.random() < .6) for (let k = 0; k < 3; k++) S(.02, 'highpass', 9000, .5, .08, k * s / 3);
    } else if (p % 4 === 0) S(.03, 'highpass', 9000, .5, .03);
    pas++; return s;
  }

  /* --- fișiere --- */
  const depozit = (mod, f) => new Promise((da, nu) => { const r = indexedDB.open('mod-avion', 1); r.onupgradeneeded = () => r.result.createObjectStore('piese'); r.onerror = nu; r.onsuccess = () => { const b = r.result; try { const q = f(b.transaction('piese', mod).objectStore('piese')); q.onsuccess = () => { da(q.result); b.close(); }; q.onerror = nu; } catch (e) { b.close(); nu(e); } }; });
  function amestecaLista() { rand = fisiere.map((_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]); loc = 0; }
  function pornesteFisier() { if (!cuFisiere() || !merge || !T.viu() || !leaga()) return; if (!sursa) { sursa = T.c.createMediaElementSource(el); sursa.connect(nod.tot); } el.play().catch(() => {}); }
  function incarca() { if (adresa) URL.revokeObjectURL(adresa); adresa = URL.createObjectURL(laPiesa() ? piesa : fisiere[rand[loc % rand.length]]); el ??= facElement(); el.src = adresa; el.loop = !laPiesa() && fisiere.length === 1; pornesteFisier(); }
  function facElement() { const a = new Audio(); let rele = 0; a.addEventListener('ended', () => { if (laPiesa()) { a.currentTime = INTRARE; pornesteFisier(); } else M.urmatoarea(); }); a.addEventListener('error', () => { if (!oprit && !laPiesa() && fisiere.length > 1 && ++rele < fisiere.length) M.urmatoarea(); }); a.addEventListener('playing', () => { rele = 0; }); return a; }
  depozit('readonly', s => s.get('toate')).then(l => { if (!oprit && l?.length && !fisiere.length) { fisiere = l; amestecaLista(); if (salvare.s.muzica === 'fisiere') incarca(); M.laSchimbare?.(); } }).catch(() => {});

  const M = {
    laSchimbare: null, pregateste() { if (laPiesa()) iaPiesa(); }, get cate() { return fisiere.length; },
    get nume() { const m = salvare.s.muzica; return m === 'piesa' && stare.setari.muzica ? 'Mod Avion' : m === 'afara' ? 'din aplicație' : m === 'fisiere' && fisiere.length ? fisiere.length === 1 ? '1 piesă' : fisiere.length + ' piese' : stare.setari.muzica ? 'beat' : 'oprită'; },
    get secunda() { return el && !el.paused ? el.currentTime : -1; }, set tarie(x) { tarie = x; }, set ritm(x) { if (x === inceata) return; inceata = x; if (el) { el.playbackRate = Math.max(.5, x); el.preservesPitch = false; } if (nod) nod.taie.frequency.setTargetAtTime(x < .95 ? 2600 : 19000, T.c.currentTime, .2); },
    alege(m) { salvare.s.muzica = m; salvare.tine(); try { if (navigator.audioSession) navigator.audioSession.type = m === 'afara' ? 'ambient' : 'playback'; } catch { /* doar pe iPhone nou */ } if (m === 'fisiere' && fisiere.length || m === 'piesa' && piesa) incarca(); else el?.pause(); if (m === 'piesa') iaPiesa(); M.laSchimbare?.(); },
    pune(l) { const bune = [...l].filter(f => f.size && (/^audio\//.test(f.type) || /\.(mp3|m4a|aac|wav|ogg|flac)$/i.test(f.name))); if (!bune.length) return false; fisiere = bune.map(f => f.slice(0, f.size, f.type || 'audio/mpeg')); amestecaLista(); M.alege('fisiere'); depozit('readwrite', s => s.put(fisiere, 'toate')).catch(() => {}); return true; },
    urmatoarea() { if (laPiesa()) return; if (cuFisiere()) { if (++loc >= rand.length) amestecaLista(); incarca(); } else pas = (Math.floor(pas / LUNG) + 1) * LUNG; },
    porneste(deLaCapat) { merge = true; if (deLaCapat) { pas = unul([0, 1]) * LUNG; if (cuPiesa()) el.currentTime = INTRARE; } pornesteFisier(); }, pauza() { merge = false; el?.pause(); },
    /* Se cheamă la fiecare cadru: pune din timp notele care urmează. */
    pasCadru() { if (!merge || !T.viu() || !cuBeat() || !leaga()) return; const acum = T.c.currentTime; if (urm < acum) urm = acum + .05; while (urm < acum + .16) urm += canta(urm); },
    /* Pulsul care mișcă imaginea: tobele noastre, spectrul fișierului sau un ritm fix când muzica vine din altă parte. */
    puls() {
      if (!merge) return 0; if (!T.c || !T.viu()) return 0; const acum = T.c.currentTime; if (salvare.s.muzica === 'afara') return .7 * Math.exp(-(acum * 2.45 % 1) * 4); if (cuPiesa()) return .6 * Math.exp(-(Math.max(0, el.currentTime - INTRARE) * BATAI / 60 % 1) * 5); if (cuFisiere() && analiza) { analiza.getByteFrequencyData(spectru); return tine((spectru[1] + spectru[2] + spectru[3]) / 765 * 1.6 - .55); }
      while (lovituri.length > 1 && lovituri[1] <= acum) lovituri.shift(); return lovituri[0] <= acum ? Math.exp(-(acum - lovituri[0]) * 7) : 0;
    },
    opreste() { oprit = true; merge = false; if (el) { el.pause(); el.removeAttribute('src'); el.load(); } if (adresa) URL.revokeObjectURL(adresa); sursa?.disconnect(); for (const n of Object.values(nod ?? {})) n.disconnect(); nod = null; },
  };
  return M;
}
