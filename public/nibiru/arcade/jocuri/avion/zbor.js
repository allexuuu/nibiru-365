/* Regulile zborului: mișcarea avionului, piedicile de ocolit, strânsul, avariile, combo-ul, modul avion, etapele și punctajul. */
import { tine, spre, lin, sansa, telefon, linistit } from './nuante.js';
import { SECTOARE, PAS_SECTOR, STRIGATE, BANCNOTA, cifra, lei } from './date.js';
import { facDrum, LAT, JOS, SUS } from './tipare.js';
import { PIEDICI } from './obiecte.js';

/* Cutiile de ciocnire ale avionului: fuselajul și aripile, puțin mai mici decât se văd. Piedicile sunt și ele cutii. cadru.avion = cât de mare e avionul pe ecranul ăsta. */
const FUSELAJ = [.42, .5, 2.6], ARIPI = [2.4, .18, .5], CENTRU = 1.15, PUNCT = [0, 0, 0];
const cadru = { kx: 1, kr: 1.1, avion: 1 };
const intre = (A, B, x, y, z) => Math.hypot(Math.max(0, Math.abs(x) - A[0] - B[0]), Math.max(0, Math.abs(y) - A[1] - B[1]), Math.max(0, Math.abs(z) - A[2] - B[2]));
const departe = (x, y, z, B = PUNCT) => { const k = cadru.avion, b = B.map(v => v / k); x /= k; y /= k; z /= k; return k * Math.min(intre(FUSELAJ, b, x, y, z), intre(ARIPI, b, x, y + .62, z + .85)); };
/* Pe telefon ținut în picioare drumul e mai strâmt, avionul mai mic și piedicile mai mari. */
function potriveste(j) { const inalt = j.inalt > j.lat; Object.assign(cadru, inalt ? { kx: .68, kr: 1.4, avion: .74 } : telefon ? { kx: 1, kr: 1.3, avion: 1 } : { kx: 1, kr: 1.15, avion: 1 }); }

export function facZbor({ U, salvare, obiecte, scantei, bancnote, fum, furtuna, cer, sunet, muzica, text, avion, vibreaza, laMoarte }) {
  const j = { x: 0, y: 2.6, vx: 0, vy: 0, tx: 0, ty: 2.6, drum: 0, viteza: 20, joaca: false, moare: false, inCursa: false, lat: 1, inalt: 1, strica: 0, scutura: 0, fulger: 0, fulgerCul: [0, 0, 0], infectie: 0, energie: 0, energieT: 0, tare: 0, scor: 0, bani: 0, combo: 0, comboMax: 0, mult: 1, comboT: 0, ferit: 0, timp: 0, incet: 1 };
  const lista = []; let kx = 0, ky = 0, mers = 0, curat = 0, sector = 0, strigat = 0, sirBani = 0, ultimulBan = -9; const D = facDrum(pune, cadru), margine = () => LAT * cadru.kx;

  function pune(fel, unde, x, y, o) {
    const e = { fel, unde, x, y, x0: x, y0: y, t: sansa(9), dus: false, r: 1, ...o }; lista.push(e); if (fel === 'ban') return;
    e.o = obiecte.ia(fel === 'piedica' ? e.ce ??= e.rosu || Math.random() < .4 ? 'smart' : Math.random() < .6 ? 'retro' : 'clapa' : fel); e.o.g.position.set(x, y, j.drum - unde); e.o.g.scale.setScalar(fel === 'piedica' ? 1 : cadru.kr); if (fel === 'piedica') { e.o.miez.scale.setScalar(e.r); const M = PIEDICI[e.ce]; e.cutie = M.cutie.map(v => v * e.r); e.sus = M.sus * e.r; e.rot = sansa(...M.rot); e.joc = M.joc; }
  }
  const scoate = e => { if (e.dus) return; e.dus = true; if (e.o) { obiecte.da(e.o); e.o = null; } };
  function goleste() { lista.forEach(scoate); lista.length = 0; obiecte.incepeBani(); obiecte.gataBani(); fum.goleste(); }
  const fulgera = (r, g, b, k) => { j.fulgerCul[0] = r; j.fulgerCul[1] = g; j.fulgerCul[2] = b; j.fulger = k; };
  const durataEnergie = () => 5.5 + salvare.nivel('energie') * 1.1, dublu = () => j.mult * (j.energieT > 0 ? 2 : 1);

  function misiune(fel, n, maxim) { const m = salvare.inainteaza(fel, n, maxim); if (!m) return; sunet.fa('misiune'); text.plutitor(`Misiune gata +${lei(m.premiu)}`, 'aur'); if (salvare.s.facute % 3 === 0) text.mare('×' + salvare.mereu, 'Multiplicatorul tău permanent a crescut'); }
  function combo() { j.combo++; j.comboT = 4; j.comboMax = Math.max(j.comboMax, j.combo); misiune('combo', j.combo, true); j.mult = salvare.mereu + Math.min(9, Math.floor(j.combo / 5)); for (; STRIGATE[strigat]?.[0] <= j.combo; strigat++) text.mare(STRIGATE[strigat][1], 'Combo ' + j.combo); }
  function faraCombo() { j.combo = 0; strigat = 0; j.mult = salvare.mereu; }

  function strange(e) {
    const k = dublu(); scoate(e);
    if (e.fel === 'ban') { const n = Math.round(BANCNOTA * (1 + salvare.nivel('portbagaj') * .35) * (sector % 5 === 4 ? 2 : 1)); j.bani += n; j.scor += 10 * k; misiune('bani', n); sirBani = j.timp - ultimulBan < .7 ? sirBani + 1 : 0; ultimulBan = j.timp; sunet.fa('ban', sirBani); scantei.arunca(e.x, e.y, 0, 2, '#cfd4ff', { iute: 4, mare: .5, tine: .35, spate: -6 }); return; }
    if (e.fel === 'doza') { j.scor += 100 * k; combo(); misiune('doze', 1); if (j.energieT > 0) j.energieT = Math.min(durataEnergie(), j.energieT + .5); else j.energie = Math.min(8, j.energie + 1); j.infectie = Math.max(0, j.infectie - .03); sunet.fa('doza', j.combo); scantei.arunca(e.x, e.y, 0, 14, '#ff9a2e', { iute: 9, mare: .6, tine: .6, spate: -8 }); text.plutitor('+' + cifra(100 * k), 'energie'); return; }
    const rosie = e.fel === 'red'; for (const a of lista) if (a.fel === (rosie ? 'blue' : 'red') && Math.abs(a.unde - e.unde) < 3) scoate(a);
    sunet.fa('pastila'); scantei.arunca(e.x, e.y, 0, 34, rosie ? '#ffc44d' : '#ffe96b', { iute: 13, mare: .8, tine: .9 });
    if (rosie) { j.tare = 8; text.mare('Căștile aurii', 'Treci prin orice 8 secunde'); } else { j.infectie = Math.max(0, j.infectie - .6); text.mare('Reparat', 'Vesta a salvat avionul'); }
  }
  const zboaraBani = (e, z, n, tare) => bancnote.arunca(p => { p.x = e.x + p.x * e.r * 1.4; p.y = e.y + e.r + p.y; p.z = z + p.z * .4; }, j.viteza * .3, telefon ? Math.ceil(n * .6) : n, tare);
  function sparge(e, z) { const p = 250 * j.mult; j.scor += p; combo(); misiune('spart', 1); sunet.fa('spart'); zboaraBani(e, z, e.mare ? 40 : 18, 4); fum.puf(e.x, e.y, z, '#ffffff', 6, e.r); j.scutura = Math.max(j.scutura, .35); text.plutitor('La o parte +' + cifra(p), 'aur'); j.bani += 2 * BANCNOTA; scoate(e); }
  function infecteaza(n) { j.infectie += n * (1 - salvare.nivel('blindaj') * .09); curat = 0; if (j.infectie >= 1) mori(); }
  function loveste(e, z) {
    sunet.fa('lovit'); vibreaza(120); j.ferit = 1.5; j.scutura = j.strica = 1; fulgera(1, .55, .4, .35); zboaraBani(e, z, 40, 5); fum.puf(e.x, e.y, z, '#f4f6f8', 10, 1.8);
    const cade = Math.round(j.bani * .06); j.bani -= cade; faraCombo(); j.vx += j.x > e.x ? 14 : -14; text.plutitor(cade ? '−' + lei(cade) : 'Lovit', 'rosu'); scoate(e); infecteaza((e.mare ? .34 : .26) * (.62 + .38 * tine(j.drum / 1800)));
  }
  function mori() {
    if (!j.joaca) return; j.infectie = 1; j.joaca = false; j.moare = true; j.deCand = 0; sunet.fa('moare'); muzica.ritm = .5; j.strica = j.scutura = 1.4; text.avertisment(''); const p = avion.g.position;
    fum.puf(p.x, p.y, 0, '#2a2a2e', 14, 2); bancnote.arunca(avion.dinAvion, j.viteza, bancnote.maxim, 4);
  }

  function misca(e, z, dt) {
    let inclina; e.t += dt;
    if (e.orbita !== undefined) { const a = e.orbita + j.timp * e.iute; e.x = e.x0 + Math.cos(a) * 4.6; e.y = e.y0 + Math.sin(a) * 4.6 * .82; inclina = Math.sin(j.timp * 3 + e.orbita) * .2; }
    else if (e.cade) { const k = lin(-125, -60, z); e.y = 34 + (e.cade - 34) * k * k; inclina = k < 1 ? Math.sin(e.t * 9) * .1 : .15; if (k >= 1 && !e.jos) { e.jos = true; sunet.fa('cade'); } }
    else if (e.leagan) { const k = Math.sin(j.timp * e.iute + (e.faza ?? e.unde)); e.x = e.x0 + k * e.leagan; inclina = k * .07 * Math.min(3, e.leagan); } else inclina = Math.sin(e.t * 2.2) * .08;
    e.o.g.position.set(e.x, e.y, z); e.inclina = inclina; e.o.miez.scale.setScalar(Math.max(.001, e.r * lin(7, 2.2, z))); /* ce a trecut de avion nu mai stă în fața camerei */ e.o.miez.rotation.set(Math.sin(e.t * 1.9) * .10, e.rot + Math.sin(e.t * .9 + e.rot * 5) * e.joc, inclina + (e.t % 1.5 < .75 ? Math.sin(e.t * 55) * .035 : 0)); /* sună: vibrează cu pauze */ obiecte.tasneste(e.x, e.y, z, e.r, e.sus, inclina, e.t, e.unde);
  }
  function intalniri(dt) {
    const cy = j.y + CENTRU, raza = 3.2 + salvare.nivel('magnet') * 1.5 + (j.tare > 0 ? 4 : 0) + (j.energieT > 0 ? 1.5 : 0), trage = tine(dt * 9); obiecte.incepeBani(); let morti = 0;
    for (let i = 0; i < lista.length; i++) {
      const e = lista[i]; if (e.dus) { morti++; continue; } const z = j.drum - e.unde; if (z > 13) { scoate(e); continue; }
      if (e.fel === 'piedica') {
        misca(e, z, dt); const d = departe(e.x - j.x, e.y - cy, z, e.cutie);
        if (d <= 0 && j.tare > 0) sparge(e, z); else if (d <= 0 && j.ferit <= 0) { loveste(e, z); if (!j.joaca) return; }
        else if (z > 2.8 && !e.trecut) { e.trecut = true; if (d < 1.3 && j.ferit <= 0) { j.scor += 75 * j.mult; combo(); misiune('razant', 1); sunet.fa('razant'); text.plutitor('La milimetru +' + cifra(75 * j.mult), 'cod'); } }
        continue;
      }
      e.t += dt; if (z > -12 && z < 4 && Math.hypot(j.x - e.x, cy - e.y) < raza) { e.x += (j.x - e.x) * trage; e.y += (cy - e.y) * trage; }
      if (departe(e.x - j.x, e.y - cy, z) < (e.fel === 'ban' ? .75 : 1)) { strange(e); continue; }
      if (e.fel === 'ban') { if (z > -230) obiecte.ban(e.x, e.y + Math.sin(j.timp * 3 + e.unde) * .12, z, e.unde * .4 + j.timp * 3); } else { e.o.g.position.set(e.x, e.y + Math.sin(e.t * 2.5) * .18, z); e.o.g.rotation.set(0, Math.sin(e.t * 1.6) * .7, Math.sin(e.t * 1.1) * .16); }
    }
    obiecte.gataBani(); if (morti > 60) { let k = 0; for (const e of lista) if (!e.dus) lista[k++] = e; lista.length = k; }
  }
  function inFurtuna(dt) {
    const k = furtuna.inauntru(j); if (!k || j.tare > 0) return; j.scutura = Math.max(j.scutura, .55); if (Math.random() < dt * 5) sunet.fa('tunet'); infecteaza(dt * (.2 + .3 * k));
  }
  j.scapatDeFurtuna = () => { misiune('fum', 1); j.scor += 150 * j.mult; text.plutitor('Furtună ocolită +' + cifra(150 * j.mult), 'cod'); };

  return {
    j, D, lista, pune, goleste, intalniri, inFurtuna, mori, loveste, misiune,
    incepe() {
      potriveste(j); avion.mareste(cadru.avion); salvare.turaNoua(); goleste(); bancnote.goleste(); Object.assign(j, { timp: 0, drum: 0, viteza: 34, scor: 0, bani: 0, infectie: 0, combo: 0, comboT: 0, comboMax: 0, mult: salvare.mereu, energie: 0, energieT: 0, tare: 0, ferit: 2, x: 0, y: 2.4, vx: 0, vy: 0, tx: 0, ty: 2.4, scutura: 0, strica: 0, incet: 1, joaca: true, moare: false, inCursa: true, reluari: 0, etapa: 0 });
      mers = curat = sector = strigat = sirBani = 0; ultimulBan = -9; D.dinNou(); furtuna.runda(); cer.trece(0); avion.g.visible = true; text.mare(SECTOARE[0].nume, 'Fugi de telefoane, adună butoanele portocalii');
    },
    reia() { Object.assign(j, { infectie: .15, ferit: 3, strica: .8, scutura: 0, joaca: true, moare: false, inCursa: true }); j.reluari++; avion.g.visible = true; fum.goleste(); for (const e of lista) if (e.fel === 'piedica' && e.unde < j.drum + 150) scoate(e); furtuna.linisteste(8); muzica.ritm = 1; text.mare('Înapoi în aer', 'Motoarele au pornit iar'); },
    odihna() { avion.mareste(1); Object.assign(j, { infectie: 0, energieT: 0, tare: 0, viteza: 24, joaca: false, moare: false, inCursa: false, etapa: 0 }); goleste(); furtuna.linisteste(9); cer.trece(0); avion.g.visible = true; },
    energie() { if (!j.joaca || j.energie < 8 || j.energieT > 0) return; j.energie = 0; j.energieT = durataEnergie(); sunet.fa('energie'); muzica.ritm = .74; text.mare('Mod avion', 'Timpul curge încet, punctele se dublează'); misiune('energie', 1); fulgera(.9, .5, .12, .25); },
    plinEnergie: () => j.energieT > 0 ? j.energieT / durataEnergie() * 8 : j.energie, pretReluare: () => 6000 * 2 ** j.reluari,
    trage(dx, dy) { const k = (j.inalt > j.lat ? 15 : 23) / Math.min(j.lat, j.inalt * 1.1); j.tx = tine(j.tx + dx * k, -margine(), margine()); j.ty = tine(j.ty - dy * k * .9, JOS, SUS); },

    /* real = timpul adevărat, dt = timpul jocului (încetinit de energie sau de moarte) */
    zboara(real, dt, ox, oy) {
      if (j.energieT > 0 && (j.energieT -= real) <= 0) { j.energieT = 0; muzica.ritm = 1; }
      mers += dt; j.viteza = spre(j.viteza, 36 + 58 * (1 - Math.exp(-mers / 150)) + Math.min(34, mers * .05) + (j.tare > 0 ? 14 : 0), 1.2, dt); j.scor += j.viteza * dt * .6 * dublu(); if ((j.comboT -= real) <= 0 && j.combo) faraCombo(); j.ferit -= dt; if ((curat += dt) > 5) j.infectie = Math.max(0, j.infectie - dt * .012); muzica.tarie = tine(.25 + mers / 60); misiune('drum', j.drum, true);
      const s = Math.floor(j.drum / PAS_SECTOR); if (s !== sector) { sector = s; const S = SECTOARE[s % 5]; j.etapa = s % 5; cer.trece(j.etapa); text.mare(S.nume, s >= 5 ? `Zborul ${Math.floor(s / 5) + 1}. ${S.text}` : S.text); sunet.fa('sector'); D.vineploaia(); }
      const k = real * (.55 + .45 * j.incet); kx = spre(kx, ox, 10, real); ky = spre(ky, oy, 10, real); j.tx = tine(j.tx + kx * 21 * k, -margine(), margine()); j.ty = tine(j.ty + ky * 15 * k, JOS, SUS);
      j.vx += ((j.tx - j.x) * 139.5 - j.vx * 21.75) * real; j.vy += ((j.ty - j.y) * 139.5 - j.vy * 21.75) * real; j.x = tine(j.x + j.vx * real, -margine() - .3, margine() + .3); j.y = tine(j.y + j.vy * real, JOS - .1, SUS + .3); D.umple(j.drum, j.viteza, j.x);
    },
    pluteste(real) { j.x = spre(j.x, 0, 3, real); j.y = spre(j.y, 2.2, 3, real); j.vx = spre(j.vx, 0, 4, real); j.vy = spre(j.vy, 0, 4, real); },
    cade(real) { j.deCand += real; j.viteza = spre(j.viteza, 30, 1, real); j.vy = spre(j.vy, -15, 1.1, real); j.y += j.vy * real; j.vx = spre(j.vx, 16, .8, real); j.x += j.vx * real * .12; for (const e of lista) if (e.o) e.o.g.position.z = j.drum - e.unde; if (j.deCand > 2.1) { j.moare = false; laMoarte(); } },
    stricat: () => linistit ? 0 : Math.min(1, j.strica) + (j.infectie > .75 && j.joaca && Math.random() < .05 ? .35 : 0),
  };
}
