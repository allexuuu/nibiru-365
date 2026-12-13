/* Racheta NIBIRU: pariezi înainte de lansare și încasezi înainte să plece racheta. Doar 18+, pe fise de joacă, fără nicio valoare. */
import { h, pune, icoana, numar } from '../../nucleu/dom.js';
import { stare } from '../../nucleu/stare.js';
import { incheieNivel } from '../../nucleu/economie.js';
import { butonSunet } from '../../nucleu/buton-sunet.js';
import { audio, nota, suflu } from '../../nucleu/sunet.js';
import { punctPlecare } from './sansa.js';
import { NOTA, fise, fisa } from './fise.js';
import { Pariu } from './pariu.js';
import { zbor, cifra } from './zbor.js';
import { motor } from './motor.js';
const ASTEPT = 6, PLECAT = 3.2, DECOLARE = 1.6, URCARE = .085, crestere = t => Math.exp(URCARE * Math.max(0, t - DECOLARE)), treapta = x => x < 2 ? 'ra-mica' : x < 10 ? 'ra-medie' : 'ra-mult', sec = () => performance.now() / 1000;
const S = { incaseaza() { nota(880, .12, { vol: .28 }); nota(1320, .25, { vol: .24, dupa: .09 }); nota(1760, .3, { tip: 'sine', vol: .12, dupa: .18 }); }, pleaca() { suflu(1.2, { vol: .6, frec: 3200, spre: 140, tip: 'lowpass' }); nota(420, .5, { tip: 'sawtooth', vol: .14, spre: 60 }); }, decoleaza() { suflu(1.4, { vol: .45, frec: 300, spre: 2400, tip: 'lowpass' }); nota(90, .8, { tip: 'sawtooth', vol: .12, spre: 160 }); } };

export default async function (gazda) {
  const sal = gazda.salvat; if (!Array.isArray(sal.zboruri)) sal.zboruri = []; if (!Array.isArray(sal.randuri)) sal.randuri = []; sal.p ??= [{ suma: 100 }, { suma: 50 }];
  let faza = 'astept', t0 = sec(), plecare = 2, m = 1, tic = 0, oprit = false, aratat = -1, runda = { miza: 0, castig: 0 }, id;
  const sold = h('b', '0'), chip = h('span.ra-chip', { 'aria-label': 'Fisele tale' }, fisa(), sold), istoric = h('div.ra-istoric', { 'aria-label': 'Ultimele zboruri' }), text = h('small'), bara = h('i'), numara = h('div.ra-numara', text, h('div', bara)), scena = h('section.ra-scena', numara), randuri = h('div.ra-randuri'), anunt = h('div.ra-anunt', { role: 'status' });
  const reia = (e, c) => { e.classList.remove(c); e.getBoundingClientRect(); e.classList.add(c); };
  function spune(t) { anunt.textContent = t; anunt.classList.add('da'); clearTimeout(spune.t); spune.t = setTimeout(() => anunt.classList.remove('da'), 2200); }
  function arataSold() { const v = gazda.sold; if (v === aratat) return; sold.textContent = numar(v); if (aratat >= 0) reia(chip, 'sare'); aratat = v; }
  function arataIstoric(nou) { pune(istoric, !sal.zboruri.length && h('small', 'Aici apare cât a ținut fiecare zbor'), sal.zboruri.slice(0, 30).map((x, i) => h(`span.${treapta(x)}${nou && !i ? '.ra-nou' : ''}`, cifra(x)))); }
  function arataRanduri() { pune(randuri, sal.randuri.length ? sal.randuri.map(r => h('div.ra-rand' + (r.w > 0 ? '.da' : ''), h('span', fise(r.s)), r.w > 0 ? h('b.' + treapta(r.x), { stil: { 'text-align': 'center' } }, cifra(r.x)) : h('span', 'a plecat la ' + cifra(r.x)), h('span', r.w > 0 ? '+' + numar(r.w) : '−' + numar(r.s)))) : h('p', 'Încă niciun pariu. Alegi suma și apeși PARIAZĂ cât racheta e jos.')); }
  const rand = r => { sal.randuri = [r, ...sal.randuri].slice(0, 40); gazda.tine(); arataRanduri(); };
  const J = {
    ia(n) { if (!gazda.ia(n)) return false; runda.miza += n; return true; }, da(n) { gazda.intoarce(n); runda.miza -= n; }, inAsteptare: () => faza === 'astept', inZbor: () => faza === 'zbor', multiplicator: () => m, tine: () => gazda.tine(), atins: () => stare.setari.sunet && audio(),
    refuzat(min) { const n = gazda.sold < min && gazda.fiseNoi(); spune(n ? `Ai primit ${fise(n)}, gratis` : 'Pariul e mai mare decât ce ai. Alege unul mai mic.'); },
    incasat(s, x, w) { gazda.intoarce(w); runda.castig += w; rand({ s, x, w }); const e = h('div.ra-bani', h('small', 'Ai încasat la ' + cifra(x)), h('b', '+' + fise(w))); scena.append(e); setTimeout(() => e.remove(), 2300); S.incaseaza(); gazda.vibreaza(40); },
  };
  const P = [0, 1].map(i => new Pariu(sal.p[i] ??= { suma: 50 }, J)), arata = () => P.forEach(p => p.arata()), sunetMotor = motor();
  const cum = h('div.ra-cum', { hidden: !!sal.vazut }, h('div.ra-carton', h('h2', 'Cum se joacă'), h('ol', h('li', h('b', 'Pui fise'), ' înainte de decolare, cât astronautul așteaptă pe rachetă.'), h('li', 'Racheta decolează spre planeta NIBIRU și ', h('b', 'numărul urcă'), ': 1,50x, 2x, 10x.'), h('li', h('b', 'Apasă ÎNCASEAZĂ'), ' înainte să plece racheta de tot. Primești pariul înmulțit cu numărul de pe planetă.'), h('li', 'Dacă racheta pleacă înainte să încasezi, pierzi pariul.')),
    h('p', 'Ai loc de două pariuri în același zbor. Cu încasarea automată alegi tu la ce număr se încasează singur.'), h('p.ra-mic', 'Telefonul tău trage la sorți fiecare zbor, separat de cele dinainte. Cam jumătate pleacă înainte de 2x, iar 4 din 100 chiar la pornire. În medie se întorc 97 din 100 de fise, oriunde ai încasa, deci cu cât joci mai mult, cu atât rămâi cu mai puține. Când nu mai ai, primești altele, gratis.'), h('button.ra-mare', { onclick: () => { cum.hidden = true; sal.vazut = true; gazda.tine(); } }, 'AM ÎNȚELES')));
  const rad = h('div.ra', h('div.ra-app', h('header.ra-sus', h('a.ra-ic', { href: '#/jocuri', 'aria-label': 'Înapoi la jocuri' }, icoana('inapoi')), h('h1', 'RACHETA', h('em', 'NIBIRU')), chip, butonSunet('ra-ic', da => sunetMotor.merge(da && faza === 'zbor')), h('button.ra-ic', { 'aria-label': 'Cum se joacă', onclick: () => { cum.hidden = false; } }, h('b', '?'))), istoric, scena, h('p.ra-un', NOTA), h('section.ra-pariuri', P.map(p => p.el)), h('section.ra-ale', h('h2', 'Pariurile tale'), randuri)), cum, anunt);
  gazda.scena.append(rad); const Z = await zbor(scena);
  function asteapta() { faza = 'astept'; t0 = sec(); m = 1; tic = 0; runda = { miza: 0, castig: 0 }; const n = gazda.fiseNoi(); if (n) { P.forEach(p => { p.repeta = false; }); spune(`Ai primit ${fise(n)}, gratis`); } P.forEach(p => p.rundaNoua()); }
  function decoleaza() { faza = 'zbor'; t0 = sec(); m = 1; plecare = punctPlecare(); for (const p of P) if (p.stare === 'pus') p.stare = 'zboara'; S.decoleaza(); sunetMotor.merge(true); arata(); }
  function pleaca() {
    faza = 'plecat'; t0 = sec(); m = plecare; Z.pleaca(); sunetMotor.merge(false); S.pleaca(); for (const p of P) if (p.stare === 'zboara') { rand({ s: p.miza, x: plecare, w: 0 }); p.elibereaza(); }
    sal.zboruri = [plecare, ...sal.zboruri].slice(0, 40); gazda.tine(); arataIstoric(true); if (runda.miza) incheieNivel('racheta', runda.castig, { x: plecare, miza: runda.miza, castig: runda.castig }); arata();
  }
  /* Timpul se citește din nou în fiecare fază, ca o fază nouă să pornească mereu de la zero. */
  function pas() {
    if (faza === 'astept') { const r = ASTEPT - (sec() - t0); if (r <= 0) decoleaza(); else { const s = Math.ceil(r); if (s <= 3 && s !== tic) { tic = s; nota(660, .08, { tip: 'square', vol: .07 }); } text.textContent = `DECOLARE ÎN ${r.toFixed(1).replace('.', ',')} s`; bara.style.transform = `scaleX(${(r / ASTEPT).toFixed(3)})`; } }
    if (faza === 'zbor') { const t = sec() - t0; m = Math.min(crestere(t), plecare); for (const p of P) if (p.stare === 'zboara' && p.s.auto && p.s.la <= m) { p.incaseaza(p.s.la); p.arata(); } if (t >= DECOLARE && m >= plecare) pleaca(); else { sunetMotor.ton(m); for (const p of P) if (p.stare === 'zboara') p.arata(); } }
    if (faza === 'plecat' && sec() - t0 >= PLECAT) asteapta(); numara.hidden = faza !== 'astept'; arataSold();
  }
  const tasta = e => { if (e.code === 'Space' && !/INPUT|BUTTON/.test(e.target.tagName)) { e.preventDefault(); P[0].apasa(); } }, ascuns = () => sunetMotor.merge(!document.hidden && faza === 'zbor'), inapoi = () => P.forEach(p => p.inapoi());
  addEventListener('keydown', tasta); addEventListener('pagehide', inapoi); document.addEventListener('visibilitychange', ascuns); arataIstoric(); arataRanduri(); arata(); t0 = sec();
  id = requestAnimationFrame(function cadru() { if (oprit) return; id = requestAnimationFrame(cadru); pas(); const t = sec(); Z.cadru(t, { faza, t: t - t0, m, ramas: ASTEPT - (t - t0) }); });
  return { opreste() { oprit = true; cancelAnimationFrame(id); sunetMotor.merge(false); inapoi(); Z.opreste(); removeEventListener('keydown', tasta); removeEventListener('pagehide', inapoi); document.removeEventListener('visibilitychange', ascuns); gazda.tine(); } };
}
