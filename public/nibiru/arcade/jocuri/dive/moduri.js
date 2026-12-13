/* Meniul, foile lui și felurile de joc. Fiecare funcție e un fir care așteaptă alegerile jucătorului. */
import { h, numar } from '../../nucleu/dom.js';
import { v3, zar, unul, apropie, neted } from './unelte.js';
import { LOCURI, locul } from './epava.js';
import { CERE, TINUTE, EFECTE, RARITATI, PROVOCARI, aZilei, azi, comboNou, numeFigura } from './date.js';
import { ic, moneda, buton, rand, cipuri, nota, eticheta, tabel, comutator } from './ecrane.js';
import { Intrerupt } from './scenariu.js';
import { saritura } from './runda.js';
import { reluare } from './reluare.js';

const GESTURI = ['saluta', 'scutura', 'respira', 'intinde', 'bucurie'], FETE = [{ ras: .7 }, {}, { ras: .4, sprancene: .5 }];
const cerul = (J, i) => { const { cer } = J.P.p.reglaje; return cer === 'auto' ? CERE[i % 3] : cer; }, bani = x => [moneda(), numar(x)], FARA_BANI = 'Monedele se strâng doar din sărituri. Nu se cumpără și nu sunt puncte Nibiru.';

/* Selly stă pe marginea epavei, se întinde, salută și se uită la tine. */
function peMargine(J, foaie) {
  const { lume, regie } = J, { corp } = lume, i = regie.inalt, c = locul(5), p = v3(c.x, c.y + .02, c.z - .35), a = v3(), b = v3(); const larg = v3(-34, 13, 74), centru = v3(-6, 5, 0), vine = !J.aratata; J.aratata = true; let urmeaza = 3, t = 0, jos = foaie ? 1 : 0; J.foaie = foaie; J.ritm = 1; J.saritura = null; corp.ud(0); corp.joaca('respira', .3); lume.loc.copy(p); lume.monede.ascunde(); for (const m of lume.plut.mari) m.visible = false;
  J.viu = (dt, real) => { corp.pas(dt); corp.asaza(p, -.1); corp.priveste(regie.cam.position, dt); if ((urmeaza -= real) < 0) { urmeaza = zar(5, 8); corp.joaca(unul(GESTURI), .4); corp.expresie(unul(FETE)); } };
  regie.plan(dt => { t += dt; jos += ((J.foaie ? 1 : 0) - jos) * apropie(dt, 5); const l = .12 * Math.sin(.35 * t); if (i) { a.set(p.x - 2.1 + l, p.y + 1.35, p.z + 4.5); b.set(p.x + .1, p.y + 1.05 - .95 * jos, p.z); } else { a.set(p.x - 2.6 + l, p.y + 1.3, p.z + 4.6); b.set(p.x - .9 + 2 * jos, p.y + 1.1, p.z); }
    /* prima oară camera pornește de departe, ca să se vadă epava întreagă */
    if (vine && t < 4.2) { const k = neted((t - .7) / 3.5); a.lerpVectors(larg, a, k); b.lerpVectors(centru, b, k); } return [a, b]; }, { camp: i ? 50 : 40 }); J.ui.clipire();
}
const foaie = (J, titlu, copii, o) => { J.foaie = true; return J.ui.foaie(titlu, copii, { monede: J.P.p.monede, ...o }); };

export async function acasa(J) {
  const { ui, P } = J, { p } = P; ui.goleste(); await J.cer(cerul(J, J.rasarit)); await J.imbraca(p.tinuta); peMargine(J, false); J.sunet.canta(p.reglaje.muzica && J.gazda.setari.muzica !== false);
  const v = await ui.meniu({ nivel: P.nivel, monede: p.monede, deFacut: !aZilei(p).gata }); let mod = '';
  if (v === 'joaca') mod = await cumJoci(J); else if (v === 'provocari') mod = await foaie(J, 'Provocări', [rand({ v: 'zilnic', semn: ic('bifa'), titlu: 'Provocarea zilei', sub: aZilei(p).text }), rand({ v: 'provocare', semn: ic('tinta'), titlu: 'Toate provocările', sub: `${Object.keys(p.facute).length} din ${PROVOCARI.length} gata` })]); else return FOI[v](J);
  if (!mod) return; while (await JOCURI[mod](J) === 'iar'); J.rasarit = p.reglaje.cer === 'auto' ? (J.rasarit + 1) % 3 : 0;
}

/* --- foile --- */
async function cumJoci(J) {
  const { P } = J, { p } = P, feluri = [['clasic', 'joaca', 'Clasic', 'Trei sărituri. Cu cât cazi mai lat pe burtă, cu atât scorul e mai mare'], ['provocare', 'tinta', 'Provocări', 'Douăsprezece, de la ușor la greu'], ['zilnic', 'bifa', 'Provocarea zilei', 'Alta în fiecare zi'], ['liber', 'iar', 'Liber', 'Sari cât vrei, cum vrei'], ['papusa', 'haina', 'Păpușa', 'Aruncă-l pe Selly cât mai departe'], ['prieteni', 'podium', 'Cu prietenii', 'Doi până la patru, pe rând']];
  for (;;) {
    const { n } = P.nivel; if (n < LOCURI.find(l => l.h === p.loc).niv) p.loc = 5;
    const v = await foaie(J, 'Cum joci?', [eticheta('De unde sari'), cipuri(LOCURI.map(l => ['loc' + l.h, l.nume, p.loc === l.h, n < l.niv, n < l.niv ? 'nivel ' + l.niv : l.h + ' m'])), feluri.map(([v, semn, titlu, sub]) => rand({ v, semn: ic(semn), titlu, sub }))]); if (!v.startsWith('loc')) return v; p.loc = +v.slice(3); P.tine();
  }
}
async function tinute(J) {
  const { P, ui } = J, { p } = P; let aleasa = p.tinuta;
  for (;;) {
    const t = TINUTE.find(x => x.id === aleasa), are = p.tinute.includes(aleasa), jos = are ? p.tinuta === aleasa ? buton('', 'O porți', { stins: true }) : buton('pune', 'Poart-o', { mare: true }) : P.nivel.n < t.nivel ? buton('', 'De la nivelul ' + t.nivel, { stins: true, icoana: ic('lacat') }) : buton('ia', numar(t.pret), { mare: true, icoana: moneda(), stins: p.monede < t.pret });
    const v = await foaie(J, 'Ținute', [nota(FARA_BANI), h('div.dv-haine', TINUTE.map(x => h('button.dv-haina' + (x.id === aleasa ? '.ales' : ''), { 'data-v': 'id-' + x.id, stil: { '--a': x.a, '--b': x.b, '--r': RARITATI[x.rar][1] } }, h('i'), x.nume, h('small', p.tinute.includes(x.id) ? x.id === p.tinuta ? 'Pe tine' : 'A ta' : RARITATI[x.rar][0])))), jos]);
    if (!v) return; if (v === 'pune') p.tinuta = aleasa; else if (v === 'ia') { p.monede -= t.pret; p.tinute.push(aleasa); p.tinuta = aleasa; J.sunet.aplauze(.6); J.lume.corp.joaca('bucurie', .3); ui.striga(t.nume.toUpperCase() + '!', 'aur'); } else if (v !== 'id-' + aleasa) { aleasa = v.slice(3); await J.imbraca(aleasa); peMargine(J, true); } P.tine();
  }
}
async function magazin(J) {
  const { P } = J, { p } = P;
  for (;;) {
    const v = await foaie(J, 'Efecte', [nota('Schimbă cum arată săritura. ' + FARA_BANI), EFECTE.map(e => { const are = p.efecte.includes(e.id), activ = p.efect === e.id, sus = P.nivel.n < (e.nivel || 1); return rand({ v: e.id, fond: e.urma ? `linear-gradient(160deg,${[...e.urma, e.urma[0]].slice(0, 3).join(',')})` : e.ton, titlu: e.nume, sub: RARITATI[e.rar][0], ton: RARITATI[e.rar][1], ales: activ, gata: are, inchis: !are && (sus || p.monede < e.pret), pret: are ? activ ? 'Activ' : 'Alege' : sus ? 'Nivel ' + e.nivel : bani(e.pret) }); })]);
    if (!v) return; if (!p.efecte.includes(v)) { p.monede -= EFECTE.find(e => e.id === v).pret; p.efecte.push(v); J.sunet.aplauze(.5); } p.efect = v; P.tine();
  }
}
const clasament = J => foaie(J, 'Scorurile tale', [J.P.p.top.length ? tabel(J.P.p.top.map((x, i) => [i + 1, [x.mod, h('br'), h('small', x.zi.split('-').reverse().join('.'))], numar(x.p)])) : nota('Tabelul e gol. Joacă o dată la „Clasic” și îți vezi scorul.'), nota('Sunt doar scorurile făcute de tine, pe telefonul sau calculatorul acesta.')]);
async function reglaje(J) {
  const { P, gazda } = J, { p } = P;
  for (;;) {
    const r = p.reglaje, v = await foaie(J, 'Setări', [comutator('muzica', 'Muzică', r.muzica), comutator('sunet', 'Sunet', r.sunet), comutator('vibratii', 'Vibrații', r.vibratii), eticheta('Când sari'), cipuri([['auto', 'Automat'], ['zi', 'Ziua'], ['apus', 'Apus'], ['noapte', 'Noaptea']].map(([c, t]) => ['cer-' + c, t, r.cer === c])), nota('Nu încerca asta la epava adevărată, te poți răni grav. Locul din joc nu există.'), buton('sterge', 'Șterge progresul')]);
    if (!v) return; if (v === 'sterge') { if (await foaie(J, 'Ștergi tot?', [nota('Dispar recordurile, ținutele, efectele, nivelul și toate monedele.'), buton('da', 'Șterge progresul'), buton('', 'Păstrează', { mare: true })]) === 'da') { P.sterge(); await J.imbraca(p.tinuta); peMargine(J, true); } }
    else if (v.startsWith('cer-')) { r.cer = v.slice(4); await J.cer(cerul(J, J.rasarit)); } else { r[v] = !r[v]; J.sunet.canta(r.muzica && gazda.setari.muzica !== false); J.sunet.taci(!r.sunet || !gazda.setari.sunet); }
    P.tine();
  }
}
const FOI = { tinute, magazin, clasament, reglaje };

/* --- după o săritură --- */
async function rezultat(J, s, { gata = 'Continuă', sub = s.sfat || '' } = {}) {
  const { P, ui, fir, sunet } = J, { p } = P, inainte = P.nivel, castig = Math.round(s.puncte / 25) + 5 * s.monede; p.monede += castig; p.xp += 20 + Math.round(s.puncte / 5); const nivel = P.nivel, urcat = nivel.n > inainte.n, record = !s.aruncat && s.puncte > p.recordSaritura; if (record) p.recordSaritura = s.puncte; P.tine(); ui.hud({ monede: p.monede }); ui.indemn(''); ui.cadran(null);
  if (urcat) fir.peste(.5, () => { ui.striga(`NIVEL ${nivel.n}!`, 'mare aur jos'); sunet.aplauze(.8); }); else if (record && p.cifre.sarituri > 1) fir.peste(.5, () => { ui.striga('RECORD NOU!', 'mare aur jos'); sunet.aplauze(.9); });
  for (;;) { const v = await ui.rezultat({ titlu: numeFigura(s), sub, puncte: s.puncte, linii: s.linii, monede: castig, nivel, plinInainte: urcat ? 0 : inainte.plin, gata }); if (v === 'iesi') throw new Intrerupt(); if (v === 'gata') return; await reluare(J, s); }
}
async function podium(J, titlu, sub, { record, corp } = {}) {
  const { ui, lume, fir, sunet } = J, c = locul(5); ui.goleste(); peMargine(J, true); lume.corp.joaca('bucurie', .3); lume.corp.expresie({ ras: 1, sprancene: .5 }); if (record) { ui.striga('RECORD NOU!', 'mare aur jos'); sunet.aplauze(1); }
  for (let i = 0; i < 9; i++) fir.peste(.26 * i, () => lume.artificiu(c.x + zar(-45, 55), zar(22, 60), c.z - zar(60, 120), .9)); return ui.foaie(titlu, [sub && nota(sub), corp, buton('iar', 'Din nou', { mare: true }), buton('', 'Meniu')], { inapoi: false });
}

/* --- felurile de joc --- */
async function clasic(J) {
  const { P, gazda } = J; let total = 0, combo = 1; gazda.tura();
  for (let i = 1; i <= 3; i++) { const s = await saritura(J, { h: P.p.loc, cer: cerul(J, i - 1 + J.rasarit), eticheta: `Săritura ${i} din 3`, scor: total, combo }); total += s.puncte; combo = comboNou(combo, s); await rezultat(J, s, { gata: i < 3 ? 'Următoarea' : 'Rezultat' }); }
  const record = P.inTop(total, 'Clasic'), r = J.incheiat = gazda.incheie(total, { salturi: P.p.cifre.salturi }); return podium(J, 'Scor ' + numar(total), (r?.total ? `+${numar(r.total)} Stardust. ` : '') + (record ? 'E cel mai bun scor al tău.' : 'Recordul tău: ' + numar(P.p.record)), { record });
}
async function liber(J) { let total = 0, combo = 1; for (let i = 0; ; i++) { const s = await saritura(J, { h: J.P.p.loc, cer: cerul(J, (i >> 1) + J.rasarit), eticheta: 'Liber', scor: total, combo }); total += s.puncte; combo = comboNou(combo, s); await rezultat(J, s, { gata: 'Din nou' }); } }
async function papusa(J) { const { p } = J.P; for (let i = 0; ; i++) { const s = await saritura(J, { h: p.loc, cer: cerul(J, (i >> 1) + J.rasarit), eticheta: 'Păpușa', papusa: true }); p.recordPapusa = Math.max(p.recordPapusa, s.puncte); await rezultat(J, s, { gata: 'Din nou', sub: 'Cel mai bun: ' + numar(p.recordPapusa) }); } }
async function misiune(J, m, cer, premiaza) { for (;;) { const s = await saritura(J, { h: m.h, cer, eticheta: m.text }), da = m.reusit(s); if (da) premiaza(); J.P.tine(); await rezultat(J, s, { gata: da ? 'Gata' : 'Din nou', sub: da ? `Reușit: +${numar(m.premiu)} monede` : 'De făcut: ' + m.text }); if (da) return; } }
async function provocare(J) {
  const { p } = J.P, v = await foaie(J, 'Provocări', PROVOCARI.map((m, i) => { const gata = !!p.facute[i], inchis = i > 0 && !gata && !p.facute[i - 1]; return rand({ v: 'n' + i, semn: gata ? ic('bifa') : inchis ? ic('lacat') : h('b', i + 1), titlu: m.text, sub: `De la ${m.h} m`, gata, inchis, pret: gata ? 'Gata' : bani(m.premiu) }); })); if (!v) return;
  const i = +v.slice(1), m = PROVOCARI[i]; await misiune(J, m, cerul(J, i), () => { if (!p.facute[i]) { p.facute[i] = 1; p.monede += m.premiu; } });
}
async function zilnic(J) {
  const { p } = J.P, z = aZilei(p), v = await foaie(J, 'Provocarea zilei', [rand({ fix: true, semn: ic(z.gata ? 'bifa' : 'tinta'), titlu: z.text, sub: `De la ${z.h} m`, gata: z.gata, pret: z.gata ? 'Gata' : bani(z.premiu) }), nota(z.gata ? 'Gata, monedele sunt ale tale. Revino mâine pentru alta.' : 'Ai oricâte încercări.'), buton('da', 'Sari', { mare: true })]); if (v) await misiune(J, z, z.cer, () => { if (p.zilnic !== azi()) { p.zilnic = azi(); p.monede += z.premiu; } });
}
async function prieteni(J) {
  const cati = +(await foaie(J, 'Cu prietenii', [nota('Pe un singur telefon, pe rând, câte trei sărituri de om.'), cipuri([2, 3, 4].map(n => [n, n + ' jucători']))])); if (!cati) return; const toti = Array.from({ length: cati }, (_, i) => ({ nume: 'Jucătorul ' + (i + 1), scor: 0, combo: 1 }));
  for (let runda = 1; runda <= 3; runda++) for (const x of toti) { J.ui.goleste(); peMargine(J, true); await J.ui.foaie(x.nume + ', sari tu', [nota(`Runda ${runda} din 3. Scorul tău: ${numar(x.scor)}.`), buton('da', 'Sunt gata', { mare: true })], { inapoi: false }); const s = await saritura(J, { h: J.P.p.loc, cer: cerul(J, runda - 1 + J.rasarit), eticheta: `${x.nume}, runda ${runda}`, scor: x.scor, combo: x.combo }); x.scor += s.puncte; x.combo = comboNou(x.combo, s); await rezultat(J, s); }
  toti.sort((a, b) => b.scor - a.scor); return podium(J, toti[0].scor === toti[1].scor ? 'Egalitate' : 'Câștigă ' + toti[0].nume.toLowerCase(), '', { corp: tabel(toti.map((x, i) => [i + 1, x.nume, numar(x.scor)])) });
}
const JOCURI = { clasic, liber, papusa, provocare, zilnic, prieteni };
