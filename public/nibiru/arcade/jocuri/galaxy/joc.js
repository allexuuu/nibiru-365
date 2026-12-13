/* NIBIRU Galaxy: păcănele cu 5 role în spațiu, doar 18+. Se joacă pe fise de joacă, fără nicio valoare. */
import { h, icoana, numar, svg, limita } from '../../nucleu/dom.js';
import { incheieNivel } from '../../nucleu/economie.js';
import { butonSunet } from '../../nucleu/buton-sunet.js';
import { roteste, intinde, socoteste, tragePot, SIMBOLURI, POTURI, MAXIM } from './motor.js';
import { role } from './role.js';
import { castigMare, cer } from './efecte.js';
import { roata, jackpot, automate, castiguri } from './pagini.js';
import { sunete } from './sunete.js';
import { NOTA, fise, fisa } from '../racheta/fise.js';
const PARIURI = [10, 20, 50, 100, 200, 500, 1000], stai = ms => new Promise(r => setTimeout(r, ms));
const semn = (vb, ...d) => svg('svg', { viewBox: `0 0 ${vb} ${vb}` }, d.map(([x, gros, plin]) => svg('path', { d: x, fill: plin ? 'currentColor' : 'none', stroke: plin ? 'none' : 'currentColor', 'stroke-width': gros, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })));

export default async function (gazda) {
  const sal = gazda.salvat; sal.treapta = limita(Math.floor(+(sal.treapta ?? 1)) || 0, 0, PARIURI.length - 1); sal.turbo = !!sal.turbo;
  const S = sunete(gazda.baza + 'sunete/'); let ocupat = false, auto = 0, gratis = null, castigRunda = 0, numarator = null, oprit = false, id; const pariu = () => PARIURI[sal.treapta], peAuto = () => auto > 0;
  const poturi = POTURI.map(() => h('b', '0')), pz = h('canvas'), gN = h('b'), gX = h('em'), text = h('small', 'Alege pariul și apasă pe buton'), sumaN = h('span'), suma = h('b', { hidden: true }, fisa(), sumaN), mesaj = h('div.ga-mesaj', { 'aria-live': 'polite' }, text, suma), sold = h('span', '0'), par = h('span', '20'), anunt = h('div.ga-anunt', { role: 'status' }), jos = h('p.ga-un', NOTA);
  const minus = h('button', { 'aria-label': 'Pariu mai mic', onclick: () => treapta(-1) }, '−'), plus = h('button', { 'aria-label': 'Pariu mai mare', onclick: () => treapta(1) }, '+'), autoT = h('span', 'AUTO');
  const bAuto = h('button.ga-lat', { 'aria-label': 'Rotiri automate', onclick: () => { if (auto) return opresteAuto(); if (!gratis) pAuto.classList.add('da'); } }, semn(24, ['M4 12a8 8 0 0 1 13.7-5.6M20 12a8 8 0 0 1-13.7 5.6', 2.2], ['M18.5 2.8v4.4h-4.4M5.5 21.2v-4.4h4.4', 2.2]), autoT), bTurbo = h('button.ga-lat', { 'aria-label': 'Turbo', onclick: () => { sal.turbo = !sal.turbo; gazda.tine(); S.clic(); arata(); } }, semn(24, ['M13.5 2L5 13.5h6L9.5 22 19 10h-6.2z', 0, true]), h('span', 'TURBO'));
  const bInv = h('button.ga-invarte', { disabled: true, 'aria-label': 'Învârte', onclick: () => { if (auto) { opresteAuto(); return spune('Rotirile automate s-au oprit'); } if (ocupat) return Ro.grabeste(); runda(); } }, semn(48, ['M38 24a14 14 0 1 1-4.1-9.9', 5], ['M36.5 6.5v9h-9', 5]));
  const pRoata = roata(S, peAuto), pPot = jackpot(S, peAuto), pInfo = castiguri(), pAuto = automate(n => { auto = n; arata(); if (!ocupat) runda(); }), pzCer = h('canvas.ga-stele'), pzFx = h('canvas.ga-fx');
  const rad = h('div.ga', h('div.ga-cer'), pzCer, h('div.ga-app', h('header.ga-sus', h('a.ga-ic', { href: '#/jocuri', 'aria-label': 'Înapoi la jocuri' }, icoana('inapoi')), h('div.ga-nume', h('b', 'NIBIRU'), h('span', 'GALAXY')), butonSunet('ga-ic'), h('button.ga-ic', { 'aria-label': 'Câștiguri și reguli', onclick: () => pInfo.deschide(pariu()) }, h('b', 'i'))),
    h('section.ga-scena', h('div.ga-raze'), h('div.ga-poturi', POTURI.map((p, i) => h('div.n' + i, h('small', p.nume), poturi[i])).reverse()), h('img.ga-astro', { src: '/nibiru/arcade/comun/imagini/astro.webp', alt: '' }), h('div.ga-rama', h('div.ga-gratis', h('span', 'ROTIRI GRATUITE'), gN, gX), pz)), mesaj,
    h('section.ga-comenzi', h('div.ga-cutie.sold', h('small', 'SOLD'), h('b', fisa(), sold)), h('div.ga-cutie.pariu', minus, h('div', h('small', 'PARIU'), h('b', fisa(), par)), plus), bAuto, bInv, bTurbo), jos), pzFx, pAuto, pInfo.el, pRoata.el, pPot.el, anunt);
  gazda.scena.append(rad); const Ro = await role(pz, S), Mare = castigMare(pzFx, S), Cer = cer(pzCer, jos);
  const viu = async ms => { await stai(ms); if (oprit) throw new Error('inchis'); };
  function spune(t, ms = 2200) { anunt.textContent = t; anunt.classList.add('da'); clearTimeout(spune.t); spune.t = setTimeout(() => anunt.classList.remove('da'), ms); }
  function zi(t, bani) { text.textContent = t; suma.hidden = bani == null; sumaN.textContent = numar(Math.round(bani ?? 0)); mesaj.classList.toggle('bun', bani >= pariu()); }
  function treapta(d) { if (ocupat || gratis || auto) return; sal.treapta = limita(sal.treapta + d, 0, PARIURI.length - 1); gazda.tine(); S.clic(); arata(); }
  function fiseNoi() { const n = gazda.fiseNoi(); if (!n) return; if (auto) zi('Rotirile automate s-au oprit'); auto = 0; arata(); spune(`Ai primit ${fise(n)}, gratis`, 3500); }
  function opresteAuto() { auto = 0; arata(); }
  function arata() {
    sold.textContent = numar(gazda.sold); par.textContent = numar(pariu()); POTURI.forEach((p, i) => { poturi[i].textContent = numar(p.ori * pariu()); }); bInv.classList.toggle('merge', ocupat && !auto && !gratis); bInv.classList.toggle('stop', auto > 0); minus.disabled = plus.disabled = ocupat || !!gratis || auto > 0;
    autoT.textContent = auto || 'AUTO'; bAuto.classList.toggle('da', auto > 0); bTurbo.classList.toggle('da', sal.turbo); rad.classList.toggle('gratuit', !!gratis); if (gratis) { gN.textContent = `${gratis.n}/${gratis.n + gratis.raman}`; gX.textContent = '×' + gratis.x; }
  }
  const opresteNumarat = () => { clearInterval(numarator); numarator = null; };
  function numara(bani, ms, t) { opresteNumarat(); const t0 = performance.now(); return new Promise(gata => { numarator = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); zi(t, bani * (1 - (1 - k) ** 2)); if (k < 1) return S.moneda(); opresteNumarat(); gata(); }, 66); }); }
  async function oRotire(ori, lipite = []) {
    opresteNumarat(); for (const r of [...Ro.intinse.keys()]) if (!lipite.includes(r)) Ro.intinse.delete(r); const g = roteste(); S.porneste(); await Ro.porneste(g, sal.turbo); S.taci(); if (oprit) throw new Error('inchis');
    const x = intinde(g, lipite); for (const r of x.noi) { Ro.lipeste(r, g[r]); S.intinde(); gazda.vibreaza(15); await viu(sal.turbo ? 220 : 480); } if (x.noi.length) await viu(sal.turbo ? 100 : 250); return { e: socoteste(x.grila, pariu(), ori), x };
  }
  function plateste(n) { n = Math.round(limita(n, 0, MAXIM * pariu() - castigRunda)); castigRunda += n; gazda.intoarce(n); arata(); return n; }
  async function prezinta(e, t) { if (!e.total && !e.imprastiat) return; Ro.arata(e); if (!e.total) return; const x = e.total / pariu(); if (x < 1 && !gratis) { zi(`Înapoi, din pariul de ${numar(pariu())}`, e.total); return viu(450); } S.castig(x); gazda.vibreaza(20); if (x >= 15) { zi(t, e.total); await Mare.arata(e.total, x); } else await numara(e.total, x < 2 ? 450 : x < 6 ? 900 : 1500, t); if (oprit) throw new Error('inchis'); }
  async function runda() {
    if (ocupat || gratis || oprit) return; if (!gazda.ia(pariu())) { spune('Pariul e mai mare decât ce ai. Alege unul mai mic.'); return opresteAuto(); } ocupat = true; castigRunda = 0; arata(); zi('Mult noroc!');
    try {
      const { e } = await oRotire(1); e.total = plateste(e.total); if (!e.total && !e.imprastiat) zi(auto ? `Rotiri automate: mai sunt ${auto - 1}` : 'Niciun câștig'); const n = e.castiguri.length; await prezinta(e, n ? `Câștig pe ${n} ${n === 1 ? 'linie' : 'linii'}` : 'Câștig'); if (e.imprastiat) await rotiriGratuite(e.imprastiat);
      const j = tragePot(); if (j >= 0) { Ro.intinse.clear(); Ro.ascunde(); zi('JACKPOT NIBIRU!'); S.jackpot(); gazda.vibreaza(80); await viu(900); const bani = plateste(await pPot.joaca(j, pariu())), t = 'JACKPOT ' + POTURI[j].nume; if (bani) { await Mare.arata(bani, bani / pariu(), t); zi(t, bani); } }
      incheieNivel('galaxy', castigRunda, { miza: pariu(), castig: castigRunda });
    } catch (er) { if (oprit) return; throw er; } finally { ocupat = false; gratis = null; if (!oprit) { arata(); fiseNoi(); } }
    if (auto) { auto--; arata(); if (auto) { await stai(sal.turbo ? 250 : 650); if (auto) runda(); } else zi('Rotirile automate s-au terminat'); }
  }
  async function rotiriGratuite(b) {
    await viu(1400); const w = await pRoata.invarte(b); gratis = { raman: b.gratis + (w.plus | 0), n: 0, x: w.x }; let total = 0, lipite = []; Ro.intinse.clear(); arata(); await viu(500);
    while (gratis.raman > 0) {
      gratis.raman--; gratis.n++; arata(); zi(`Rotire gratuită ${gratis.n} · câștigurile ×${gratis.x}`); const { e, x } = await oRotire(gratis.x, lipite); if (x.noi.length) spune(x.noi.length > 1 ? `JOKER PE ${x.noi.length} ROLE, PÂNĂ LA FINAL` : 'JOKER LIPIT PÂNĂ LA FINAL', 1500); lipite = x.role;
      e.total = plateste(e.total); total += e.total; await prezinta(e, 'Rotire gratuită ' + gratis.n); if (e.imprastiat) { gratis.raman += 5; arata(); spune('+5 ROTIRI GRATUITE!'); S.fanfara(); await viu(900); } await viu(e.total ? (sal.turbo ? 500 : 900) : sal.turbo ? 200 : 450);
    }
    Ro.ascunde(); Ro.intinse.clear(); if (total) await Mare.arata(total, total / pariu(), 'TOTAL ROTIRI'); gratis = null; arata(); zi('Din rotirile gratuite', total);
  }
  const tasta = e => { if (e.code === 'Space' && !rad.querySelector('.ga-pagina.da') && e.target.tagName !== 'BUTTON') { e.preventDefault(); bInv.click(); } }; addEventListener('keydown', tasta); bInv.disabled = false; arata(); let t0 = 0, greu = 0, slab = false;
  id = requestAnimationFrame(function cadru(t) { if (oprit) return; id = requestAnimationFrame(cadru); const brut = (t - (t0 || t)) / 1000, dt = Math.min(.05, brut); t0 = t; Ro.cadru(dt, sal.turbo, w => { if (!ocupat && !numarator) zi(`Linia ${w.nr + 1} · ${w.n} × ${SIMBOLURI[w.s].nume}`, w.bani); }); Mare.cadru(dt); Cer.cadru(dt); if (!slab && brut < .5) { greu = brut > .025 ? greu + brut : Math.max(0, greu - brut / 2); if (greu > 2.5) { slab = true; Ro.scade(); } } });
  return { opreste() { oprit = true; auto = 0; cancelAnimationFrame(id); opresteNumarat(); removeEventListener('keydown', tasta); S.taci(); Ro.opreste(); Mare.opreste(); Cer.opreste(); gazda.tine(); } };
}
