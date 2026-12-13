// Seria de zile și încercările de a fura puncte. Rulare: npm test sau node --test test/puncte.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Joc } from '../lib/joc.mjs';
import { Disc } from '../lib/disc.mjs';
import { orbitaCurat } from '../lib/orbita.mjs';
import { leagaDeJoc as leagaParteneri } from '../lib/parteneri.mjs';
import { pornesteServer } from '../server.mjs';
import { zi, ziPlus, inceputZi } from '../lib/unelte.mjs';

const RAD = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), citeste = f => JSON.parse(fs.readFileSync(path.join(RAD, 'date', f), 'utf8'));
const facute = [], dosar = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'np-puncte-')); facute.push(d); return d; }; process.on('exit', () => facute.forEach(d => fs.rmSync(d, { recursive: true, force: true })));
const CONTINUT = { intrebari: citeste('intrebari.json'), pronosticuri: citeste('pronosticuri.json'), premii: citeste('premii.json') }, PRAGURI = orbitaCurat(citeste('orbita.json')).serie;

/* ---------- seria de zile, cu ceas fals ---------- */
// zilele sunt numărate de la luni, 14 decembrie 2026; la(0, '23:59') = luni seara, ora României
function motor({ stare = null, scrie = () => {} } = {}) {
  const c = { t: 0 }, joc = new Joc({ continut: CONTINUT, stare, secret: 'cheie-de-proba', scrie, acum: () => c.t }); joc.praguri = PRAGURI;
  const la = (n, ora = '12:00') => { const [h, m] = ora.split(':').map(Number); c.t = inceputZi(ziPlus('2026-12-14', n)) + (h * 60 + m) * 60_000; return c.t; }; la(0);
  return { c, joc, la, om: (varsta = '18') => joc.dinToken(joc.intra({ varsta }).token), semnal: j => joc.semnal(j, { varianta: joc.semnalulZilei().q.variante[0].id }), serie: j => joc.puncte(j).serie, premii: j => (j.stardust ?? 0) };
}
test('seria: zile la rând, o zi liberă, ruptură, recordul rămâne', () => {
  const m = motor(), j = m.om('14'); assert.deepEqual(m.serie(j), { zile: 0, azi: false, record: 0, ziua: 0, saptamana: Array(7).fill('viitor'), urmatorul: { zile: 7, puncte: 500, raman: 7 } });
  m.semnal(j); assert.deepEqual([m.serie(j).zile, m.serie(j).azi, m.serie(j).saptamana[0]], [1, true, 'da']); m.la(1); assert.deepEqual([m.serie(j).zile, m.serie(j).azi, m.serie(j).saptamana[1]], [1, false, 'viitor'], 'azi mai ai timp'); m.semnal(j); assert.equal(m.serie(j).zile, 2);
  m.la(3); assert.deepEqual([m.serie(j).zile, m.serie(j).saptamana], [2, ['da', 'da', 'liber', 'viitor', 'viitor', 'viitor', 'viitor']], 'o zi ratată nu rupe seria'); m.semnal(j); assert.deepEqual([m.serie(j).zile, m.serie(j).saptamana], [3, ['da', 'da', 'liber', 'da', 'viitor', 'viitor', 'viitor']], 'ziua liberă nu se numără');
  m.la(5); assert.deepEqual([m.serie(j).zile, m.serie(j).record, m.serie(j).saptamana], [0, 3, ['da', 'da', 'liber', 'da', 'nu', 'viitor', 'viitor']], 'a doua zi ratată în aceeași săptămână rupe seria'); m.semnal(j); assert.deepEqual([m.serie(j).zile, m.serie(j).record], [1, 3]);
  // zi liberă a doua oară abia după 7 zile: liber în ziua 8, apoi în ziua 15
  const k = m.om('18'); for (const n of [7, 9, 10, 11, 12, 13, 14, 16]) { m.la(n); m.semnal(k); } assert.equal(m.serie(k).zile, 8); m.la(18); m.semnal(k); assert.equal(m.serie(k).zile, 1, 'libere la două zile distanță nu merg');
  const g = m.om(); for (const n of [21, 23, 24, 25, 26, 27]) { m.la(n); m.semnal(g); } m.la(29); assert.equal(m.serie(g).zile, 0, 'libere în ziua 22 și în ziua 28: două în aceleași 7 zile');
  const d = m.om(); m.la(20); m.semnal(d); m.la(23); assert.equal(m.serie(d).zile, 0, 'două zile la rând ratate rup seria');
});
test('seria: pragurile aduc puncte o singură dată pe serie, iar seria nouă le ia de la capăt', () => {
  const m = motor(), j = m.om('14'), n0 = j.puncte; for (let n = 0; n < 6; n++) { m.la(n); m.semnal(j); } assert.equal(m.premii(j), 0); assert.deepEqual(m.serie(j).urmatorul, { zile: 7, puncte: 500, raman: 1 }); const inainte = j.puncte; m.la(6); m.semnal(j); assert.equal(j.puncte - inainte, 0, 'seria dă Stardust, niciodată Nibiru Coin'); assert.equal(m.premii(j), 500); assert.ok(!j.istoric.some(x => x.titlu.startsWith('Serie'))); assert.equal(n0, 0);
  m.joc.alegePiata(j, { id: CONTINUT.pronosticuri[0].id, varianta: CONTINUT.pronosticuri[0].variante[0].id }); assert.equal(m.premii(j), 500, 'a doua faptă din aceeași zi nu mai aduce nimic'); m.la(7); m.semnal(j); assert.equal(m.premii(j), 500);
  for (let n = 8; n < 365; n++) { m.la(n); m.semnal(j); } assert.deepEqual([m.serie(j).zile, m.serie(j).urmatorul, m.serie(j).record], [365, null, 365]); assert.equal(m.premii(j), 500 + 2500 + 10000 + 50000, 'fiecare prag o singură dată');
  for (let n = 370; n < 377; n++) { m.la(n); m.semnal(j); } assert.deepEqual([m.serie(j).zile, m.serie(j).record, m.premii(j)], [7, 365, 63500], 'o serie nouă, un premiu nou');
});
test('seria: miezul nopții e la ora României, și iarna, și când se schimbă ora', () => {
  const m = motor(), j = m.om(); m.la(0, '23:59'); m.semnal(j); m.c.t += 2 * 60_000; assert.deepEqual([zi(m.c.t), m.serie(j).azi, m.serie(j).ziua], ['2026-12-15', false, 1]); m.semnal(j); assert.equal(m.serie(j).zile, 2, 'două minute, dar două zile');
  m.la(1, '23:58'); assert.throws(() => m.semnal(j), { cod: 'deja' }); assert.equal(m.serie(j).zile, 2); // 28 martie 2027, ora de vară: ziua are 23 de ore
  const k = m.om(); for (const n of [103, 104, 105]) { m.la(n, '00:30'); m.semnal(k); } assert.deepEqual([zi(m.c.t), m.serie(k).zile], ['2027-03-29', 3]); for (const n of [103, 104, 105]) assert.ok(k.serie.facute.includes(ziPlus('2026-12-14', n)));
  m.la(90); const x = { ...m.serie(k) }; m.semnal(k); assert.equal(k.serie.zile, 3, 'un ceas dat înapoi nu adaugă zile'); assert.ok(x);
});
test('seria: contează doar faptele adevărate', async () => {
  const m = motor(), P = leagaParteneri(m.joc, { cale: path.join(RAD, 'date/parteneri.json'), fisierStare: path.join(dosar(), 'p.json'), citesteBon: async () => ({ ok: false }) }), zile = j => m.serie(j).zile;
  const a = m.om(); m.joc.eu(a); m.joc.arena(a); m.joc.puncte(a); m.joc.card(a); m.joc.apasa(a); m.joc.echipajNou(a, { nume: 'Singur' }); assert.equal(zile(a), 0, 'deschisul aplicației nu ajunge');
  let c = m.joc.incepeJoc(a, { joc: 'sky' }).cursa; assert.equal(zile(a), 0); m.c.t += 9000; m.joc.terminaJoc(a, { cursa: c }); assert.equal(zile(a), 0, 'o rundă prea scurtă nu e rundă'); c = m.joc.incepeJoc(a, { joc: 'sky' }).cursa; m.c.t += 16_000; m.joc.terminaJoc(a, { cursa: c }); assert.equal(zile(a), 1, 'joc terminat');
  const b = m.om(), p = CONTINUT.pronosticuri[0]; m.joc.alegePiata(b, { id: p.id, varianta: p.variante[0].id }); assert.equal(zile(b), 1, 'pronostic'); m.la(1); m.joc.alegePiata(b, { id: p.id, varianta: p.variante[1].id }); assert.equal(m.serie(b).azi, false, 'același pronostic, apăsat din nou, nu mai face o zi');
  const d = m.om(); P.incaseaza({ cod: P.card(d).cod, partener: 'lidl', suma: 20 }); assert.equal(zile(d), 1, 'cumpărare la casă'); const e = m.om(); P.cod(e, { partener: 'coca-cola', cod: P.coduri({ partener: 'coca-cola', cate: 1 }).coduri[0] }); assert.equal(zile(e), 1, 'cod de sub cheiță'); await assert.rejects(P.bon(m.om(), { imagine: 'data:image/jpeg;base64,/9j/4AAA' }), { cod: 'necitit' });
  const f = m.om(); m.joc.setari({ pronosticInSala: true }); m.joc.porneste(); const r = m.joc.S.runda; m.joc.raspunde(f, { runda: r.id, varianta: r.intrebare.variante[0].id }); assert.equal(zile(f), 1, 'rundă în sală'); const g = m.om(); m.c.t += 20_100; m.joc.tic(); m.joc.prezice(g, { runda: r.id, varianta: 'multi' }); assert.equal(zile(g), 1, 'pronostic în sală');
  const k = m.om('copil'); m.semnal(k); assert.equal(k.serie, undefined); assert.throws(() => m.joc.puncte(k), { cod: 'varsta' }); // în contul de copil seria nu există
  m.joc.schimbaVarsta(d, 'copil'); m.la(2); m.semnal(d); m.joc.schimbaVarsta(d, '18'); assert.deepEqual([m.serie(d).zile, m.serie(d).azi], [1, false], 'ce face copilul nu intră în seria părintelui');
});
test('seria: după repornire merge mai departe; jucătorii vechi pornesc de la zero; praguri greșite', () => {
  const D = dosar(), disc = new Disc(D); disc.incarca(); let m = motor({ scrie: l => disc.scrie(l) }); disc.scrie({ n: ++m.joc.S.n, la: m.c.t, tip: 'inceput', det: {}, m: { tot: m.joc.S } }); const id = m.om('14').id; for (const n of [0, 1, 3, 4, 5, 6]) { m.la(n); m.semnal(m.joc.S.jucatori[id]); } const inainte = m.serie(m.joc.S.jucatori[id]); // fără disc.salveaza: ca la o oprire bruscă, rămâne doar registrul
  const d2 = new Disc(D); m = motor({ stare: d2.incarca() }); m.la(6); const j = m.joc.S.jucatori[id]; assert.deepEqual(m.serie(j), inainte); assert.equal(inainte.zile, 6); m.la(7); m.semnal(j); assert.equal(m.premii(j), 500); m.la(8); m.semnal(j); assert.equal(m.premii(j), 500);
  const v = m.om(); delete v.serie; assert.equal(m.serie(v).zile, 0); m.semnal(v); assert.equal(m.serie(v).zile, 1);
  const o = citeste('orbita.json'); assert.deepEqual(PRAGURI, [{ zile: 7, puncte: 500 }, { zile: 30, puncte: 2500 }, { zile: 100, puncte: 10000 }, { zile: 365, puncte: 50000 }]); for (const serie of [[{ zile: 7, puncte: 0 }], [{ zile: 7, puncte: 10 }, { zile: 7, puncte: 20 }], [{ zile: 1.5, puncte: 10 }], [null]]) assert.throws(() => orbitaCurat({ ...o, serie }), /serie/); assert.deepEqual(orbitaCurat({ ...o, serie: undefined }).serie, []);
});

/* ---------- încercări de furt: cod din consolă, casier necinstit ---------- */
const JPG = 'data:image/jpeg;base64,' + Buffer.concat([Buffer.from('ffd8ffe0', 'hex'), Buffer.alloc(60, 7)]).toString('base64'), R = (text, pret, fel = 'obisnuit') => ({ text, pret, fel });
const BON = { e_bon_fiscal: true, e_comanda: false, magazin: 'LIDL DISCOUNT S.R.L.', data: '2026-12-14', ora: '10:42', numar: '0187', total: 37.5, randuri: [R('PAINE TOAST', 8.99), R('COCA-COLA ZERO 0,5L', 8.98), R('GARANTIE SGR PET', 1), R('BANANE', 18.53)] };
// motorul cu parteneri; bonul pe care îl „citește” AI-ul se pune în m.bon
function cuParteneri(opt = {}) {
  const m = motor(opt), fisierStare = opt.fisierStare ?? path.join(dosar(), 'parteneri-stare.json'); m.leaga = () => (m.P = leagaParteneri(m.joc, { cale: path.join(RAD, 'date/parteneri.json'), fisierStare, citesteBon: async () => ({ ok: true, bon: structuredClone(m.bon) }) })); m.leaga(); m.bon = BON;
  m.poza = (j, x = {}) => { m.bon = { ...BON, ...x }; return m.P.bon(j, { imagine: JPG }); }; m.casa = (j, suma, partener = 'lidl') => m.P.incaseaza({ cod: m.P.card(j).cod, partener, suma }); return m;
}
// soldul trebuie să fie exact suma mișcărilor, iar sezonul suma plusurilor, la orice vârstă
function socoteala(joc, j) {
  const S = Object.values(j.surse ?? {}), plus = S.reduce((s, x) => s + x.plus, 0), minus = S.reduce((s, x) => s + x.minus, 0); assert.equal(j.puncte, plus - minus, `${j.id}: soldul și sursele`); assert.equal(j.sezon, plus, `${j.id}: sezonul și plusurile`); assert.ok(j.puncte >= 0);
  if (j.varsta !== 'copil' && j.istoric.length < 60) { const p = joc.puncte(j); assert.equal(p.istoric.reduce((s, x) => s + x.puncte, 0), p.puncte, `${j.id}, ${j.varsta}: istoricul de pe ecran și soldul`); }
}
test('furt: trei curse pornite deodată nu fac trei jocuri; timpul unei runde se numără o singură dată', () => {
  const m = motor(), j = m.om('14'), C = ['sky', 'astro', 'rain'].map(joc => m.joc.incepeJoc(j, { joc }).cursa); m.c.t += 16_000; const r = C.map(cursa => m.joc.terminaJoc(j, { cursa, stardust: 300 }));
  assert.deepEqual(r.map(x => [x.stardust, x.motiv]), [[300, null], [0, 'prea_scurt'], [0, 'prea_scurt']]); assert.deepEqual([j.stardust, j.puncte], [300, 0], 'jocurile nu dau Nibiru Coin');
  const a = m.joc.incepeJoc(j, { joc: 'fish' }).cursa; m.c.t += 16_000; assert.equal(m.joc.terminaJoc(j, { cursa: a, stardust: 200 }).stardust, 200, 'runda jucată după aceea merge'); const b = m.joc.incepeJoc(j, { joc: 'rain' }).cursa; m.c.t -= 3_600_000; assert.equal(m.joc.terminaJoc(j, { cursa: b }).motiv, 'prea_scurt', 'ceasul dat înapoi nu ajută'); socoteala(m.joc, j);
});
test('furt: hârtia trimisă întâi, apoi aceeași cumpărare trecută la casă', async () => {
  const m = cuParteneri(), a = m.om(), b = m.om(); assert.equal((await m.poza(a)).puncte, 15); for (const suma of [37.5, 36.5, '37,50', 37, 38]) assert.throws(() => m.casa(a, suma), { cod: 'bon_folosit' }, 'totalul, suma fără garanție sau rotunjit de casier'); assert.throws(() => m.casa(a, 37.5), { cod: 'bon_folosit' }, 'nici a doua oară');
  m.leaga(); assert.throws(() => m.casa(a, 37.5), { cod: 'bon_folosit' }, 'ține și după repornire'); assert.equal(m.casa(a, 40).puncte, 8, 'altă cumpărare merge'); assert.equal(m.casa(b, 37.5).puncte, 7, 'alt client cu același total nu plătește pentru el'); assert.equal(m.casa(a, 37.5, '5togo').puncte, 18, 'alt magazin'); m.la(1); assert.equal(m.casa(a, 37.5).puncte, 7, 'a doua zi'); socoteala(m.joc, a);
});
test('furt: casierul rotunjește suma, apoi clientul trimite și hârtia; la fel la miezul nopții', async () => {
  const m = cuParteneri(), a = m.om(), b = m.om(); m.casa(a, 38); assert.equal((await m.poza(b)).puncte, 15, 'rotunjirea îl oprește doar pe el'); m.casa(b, 50); assert.equal((await m.poza(a, { numar: '0200', ora: '11:00' })).cod, 'folosit'); assert.equal((await m.poza(a, { numar: '0201', ora: '11:05' })).puncte, 15, 'o cumpărare oprește o singură hârtie');
  const c = m.om(); m.la(1, '00:02'); m.casa(c, 37.5); assert.equal((await m.poza(c, { numar: '0300', ora: '23:58' })).cod, 'folosit', 'cumpărat la 23:58, trecut la casă după miezul nopții'); assert.equal((await m.poza(b, { numar: '0301', ora: '23:50', total: 80, randuri: [R('PAINE', 80)] })).puncte, 16); assert.throws(() => m.casa(b, 80), { cod: 'bon_folosit' }); socoteala(m.joc, a); socoteala(m.joc, b);
});
test('furt: același bon cu antetul îndoit, cu numele magazinului citit altfel, cu numărul scris altfel', async () => {
  const m = cuParteneri(), a = m.om(), b = m.om(), c = m.om(), da = async (j, x) => { const r = await m.poza(j, x); return r.cod ?? r.puncte; };
  assert.equal(await da(a, { magazin: '' }), 'incomplet', 'fără numele magazinului nu e dovadă'); assert.equal(await da(a, { magazin: 'PENNY' }), 8); assert.equal(await da(b, { magazin: 'REWE ROMANIA SRL' }), 'folosit', 'același număr, aceeași dată, același total'); assert.equal(await da(b, { magazin: 'REWE ROMANIA SRL', numar: 'BF 187', ora: '' }), 'folosit');
  assert.equal(await da(c, { magazin: 'AUCHAN', numar: '', ora: '12:12' }), 8); assert.equal(await da(c, { magazin: 'SC ALT NUME', numar: '', ora: '12:12' }), 'folosit', 'același om, același total, același minut'); assert.equal(await da(b, { magazin: 'PROFI', numar: '', ora: '12:12' }), 8, 'alt om, alt magazin, același minut: e alt bon');
  m.casa(a, 37.5); assert.equal(await da(b, { magazin: '', numar: '9', ora: '13:13' }), 'incomplet', 'cumpărare trecută la casă, apoi hârtia fără antet');
});
test('furt: vârsta schimbată 14 ↔ 18 nu mută puncte din cumpărături și nici mărci', () => {
  const m = cuParteneri(), j = m.om('18'), J = m.joc, P = m.P; J.misca(j, 30, { fel: 'misiune', titlu: 'probă' }); m.casa(j, 5000); J.schimbaVarsta(j, '14');
  assert.deepEqual([J.eu(j).puncte, J.puncte(j).puncte, J.puncte(j).sezon.puncte, J.premii(j).puncte, P.ecran(j).puncte], [30, 30, 0, 30, 30], 'la 14–17 se văd doar punctele fără cumpărături'); assert.throws(() => J.cumpara(j, { id: 'reducere' }), { cod: 'puncte' }); assert.throws(() => P.experienta(j, { id: 'zid' }), { cod: 'puncte' }); assert.ok(!/lidl|casă|5000/i.test(JSON.stringify([J.puncte(j), P.ecran(j), J.eu(j), J.premii(j)]))); socoteala(J, j);
  J.schimbaVarsta(j, '18'); assert.equal(J.eu(j).puncte, 130, 'întors la 18, totul e la loc'); J.cumpara(j, { id: 'reducere' }); socoteala(J, j); J.schimbaVarsta(j, '14'); assert.equal(J.eu(j).puncte, 30, 'la 18 se cheltuiesc întâi punctele din cumpărături'); socoteala(J, j);
  J.schimbaVarsta(j, '18'); J.misca(j, -60, { fel: 'premiu', titlu: 'probă mixtă' }); J.schimbaVarsta(j, '14'); assert.equal(J.eu(j).puncte, 20); assert.equal(J.puncte(j).istoric[0].puncte, -10, 'doar partea plătită din punctele de la 14–17'); socoteala(J, j);
  const v = m.om('18'); v.puncte = 90; v.sezon = v.sezon18 = 90; delete v.puncte18; J.schimbaVarsta(v, '14'); assert.equal(J.eu(v).puncte, 0, 'jucătorii dinainte: se ia după totalul de sezon');
});
test('furt: experiența de la 18 ani nu trece la 14–17; a cincea misiune nu mai aduce puncte; clanul se regăsește la vârsta lui', () => {
  const m = cuParteneri(), J = m.joc, P = m.P, j = m.om('18'), k = m.om('14'); J.misca(j, 1100, {}); const { bonId } = P.experienta(j, { id: 'probe' }), zid = P.experienta(j, { id: 'zid' }).bonId, cod = J.bon(j, bonId).cod; J.schimbaVarsta(j, '14'); assert.throws(() => J.bon(j, bonId), { cod: 'fara_bon' }); assert.throws(() => J.scaneaza(cod), { cod: 'inexistent' }); assert.deepEqual(J.premii(j).bonuri.map(b => b.id), [zid]); socoteala(J, j);
  const a = m.om('14'), A = J.echipajNou(a, { nume: 'Tinerii' }); J.echipajIntra(k, { invitatie: A.invitatie }); assert.equal(a.puncte, 25, 'clanul e misiunea a patra la 14–17'); J.schimbaVarsta(a, '18'); a.grup = 'martor'; a.runde = 2; a.nrSemnale = 1; a.aPronosticat = true; J.premiaza(a); assert.equal(a.puncte, 25 + 75 + 50, 'patru misiuni și bonusul, orice vârstă ai alege'); J.schimbaVarsta(a, '14'); J.premiaza(a); assert.equal(a.puncte, 150); socoteala(J, a);
  J.schimbaVarsta(a, '18'); const B = J.echipajNou(a, { nume: 'Marii' }); J.schimbaVarsta(a, '14'); assert.equal(J.eu(a).echipaj.id, A.id); J.schimbaVarsta(a, '18'); assert.equal(J.eu(a).echipaj.id, B.id); J.schimbaVarsta(a, '14'); assert.deepEqual([J.S.echipaje[A.id].membri.length, J.S.echipaje[B.id].membri.length], [2, 0]);
});
test('oprire bruscă între dovadă și puncte: la pornire punctele ajung, o singură dată', () => {
  const D = dosar(), fisierStare = path.join(D, 'parteneri-stare.json'), disc = new Disc(D); disc.incarca(); let taie = false; const scrie = l => { if (taie) throw new Error('oprit'); disc.scrie(l); };
  let m = cuParteneri({ scrie, fisierStare }); disc.scrie({ n: ++m.joc.S.n, la: m.c.t, tip: 'inceput', det: {}, m: { tot: m.joc.S } }); const id = m.om().id; m.casa(m.joc.S.jucatori[id], 1000); m.joc.misca(m.joc.S.jucatori[id], 1000, {}); m.joc.noteaza('proba', {}, { jucatori: [m.joc.S.jucatori[id]] });
  const porneste = () => { taie = false; m = cuParteneri({ scrie, fisierStare, stare: new Disc(D).incarca() }); return m.joc.S.jucatori[id]; }, moare = f => { taie = true; assert.throws(f, /oprit/); return porneste(); };
  let j = porneste(); assert.equal(j.puncte, 1100); const cod = m.P.card(j).cod; j = moare(() => m.P.incaseaza({ cod, partener: '5togo', suma: 40 })); assert.equal(j.puncte, 1120, 'dovada era pe disc, deci și punctele ajung'); assert.throws(() => m.P.incaseaza({ cod, partener: '5togo', suma: 40 }), { cod: 'folosit' }); assert.equal(m.joc.puncte(j).serie.zile, 1); j = porneste(); assert.equal(j.puncte, 1120, 'a doua pornire nu le mai dă o dată');
  j = moare(() => m.P.prevanzare(j, { puncte: 150 })); assert.equal(j.puncte, 1070); j = moare(() => m.P.experienta(j, { id: 'zid' })); assert.equal(j.puncte, 1020); assert.deepEqual(m.joc.premii(j).bonuri.map(b => b.premiu), ['Porecla ta pe zid'], 'bonul experienței nu se pierde'); j = porneste(); assert.equal(m.joc.premii(j).bonuri.length, 1); socoteala(m.joc, j);
});

/* ---------- prin HTTP, pe serverul adevărat ---------- */
async function sala(t, opt = {}) {
  const ceas = { plus: 0 }, agent = new http.Agent({ keepAlive: true, maxSockets: 300 }), s = await pornesteServer({ port: 0, dosarStare: dosar(), acum: () => Date.now() + ceas.plus, ai: async () => ({ ok: false }), ...opt });
  const c = (m, cale, corp, h = {}) => new Promise((da, nu) => { const b = corp === undefined ? null : Buffer.from(typeof corp === 'string' ? corp : JSON.stringify(corp)), r = http.request({ port: s.port, host: '127.0.0.1', method: m, path: cale, agent, headers: { ...(b && { 'content-type': 'application/json', 'content-length': b.length }), ...h } }, res => { const p = []; res.on('data', d => p.push(d)); res.on('end', () => { const text = Buffer.concat(p).toString(); let j = {}; try { j = JSON.parse(text); } catch {} da({ http: res.statusCode, h: res.headers, text, ...j }); }); }); r.on('error', nu); r.end(b); });
  const pin = async (rol, p) => ({ cookie: (await c('POST', `/api/${rol}/intra`, { pin: p })).h['set-cookie'][0].split(';')[0] }), hCasa = await pin('casa', s.chei.pinStand), hOrg = await pin('org', s.chei.pinOrganizator), J = s.joc;
  const om = async (varsta = '18', puncte = 0) => { const r = await c('POST', '/api/intra', { varsta }), h = { authorization: 'Bearer ' + r.token }, j = J.S.jucatori[r.eu.id]; if (puncte) J.misca(j, puncte, { fel: 'bonus', titlu: 'probă' }); return { id: r.eu.id, j, h, get: x => c('GET', x, undefined, h), post: (x, b = {}) => c('POST', x, b, h) }; };
  t.after(async () => { agent.destroy(); await s.inchide(); }); return { s, J, c, om, ceas, hCasa, hOrg, casa: (cod, suma, partener = 'lidl') => c('POST', '/api/casa/incaseaza', { cod, partener, suma }, hCasa), card: async o => (await o.get('/api/card')).cod };
}
test('furt prin HTTP: corpuri ciudate pe toate adresele; nicio eroare de server, niciun punct', async t => {
  const X = await sala(t), er = console.error, erori = []; console.error = (...x) => erori.push(x.join(' ')); t.after(() => { console.error = er; });
  const CIUDATE = [null, -1, 0, 1e308, '1e309', 'NaN', '-5', '2,5', '', ' ', [], {}, [1], { $gt: 0 }, true, '__proto__', 'constructor', 'toString', '\u0000', 'ă'.repeat(3000), '<script>'], cai = { '/api/joc/incepe': ['joc'], '/api/joc/termina': ['cursa', 'scor'], '/api/premii/cumpara': ['id'], '/api/parteneri/cod': ['partener', 'cod'], '/api/parteneri/bon': ['imagine'], '/api/parteneri/prevanzare': ['puncte'], '/api/parteneri/experienta': ['id'], '/api/arena/semnal': ['varianta'], '/api/arena/pronostic': ['id', 'varianta'], '/api/raspuns': ['runda', 'varianta'], '/api/pronostic': ['runda', 'varianta'], '/api/echipaj/intra': ['invitatie'], '/api/varsta': ['varsta'] };
  for (const [cale, campuri] of Object.entries(cai)) for (const varsta of ['18', '14', 'copil']) { const o = await X.om(varsta); for (const v of CIUDATE) { const corp = Object.fromEntries(campuri.map(k => [k, v])), r = await o.post(cale, corp); assert.ok(r.http < 500, `${cale} ${JSON.stringify(v)?.slice(0, 30)}: ${r.text}`); if (r.http === 200) assert.ok(cale === '/api/parteneri/prevanzare' && varsta === '18' && Number(v) === 0, `${cale} ${JSON.stringify(v)?.slice(0, 30)} a trecut: ${r.text.slice(0, 200)}`); } if (o.j.puncte) assert.deepEqual([o.j.puncte, o.j.surse.bonus.plus], [100, 100]); }
  const o = await X.om(), cod = await X.card(o); for (const v of CIUDATE) for (const corp of [{ cod, partener: 'lidl', suma: v }, { cod: v, partener: 'lidl', suma: 10 }, { cod, partener: v, suma: 10 }]) { const r = await X.c('POST', '/api/casa/incaseaza', corp, X.hCasa); assert.ok(r.http >= 400 && r.http < 500 || (v === '2,5' && corp.suma === v), `casa ${JSON.stringify(corp).slice(0, 80)}: ${r.http} ${r.text}`); if (r.http === 200) assert.equal(r.puncte, 1); }
  for (const corp of ['{', '[]', '"x"', 'null', '{"__proto__":{"varsta":"18","puncte":999}}', '{"suma":NaN}']) assert.ok((await o.post('/api/parteneri/prevanzare', corp)).http < 500); for (const suma of ['1e3', '0x10', '25.555', '٢٥', '5000.01', 5000.01, 0.99, -0.01]) assert.equal((await X.casa(await X.card(o), suma)).cod, 'suma', String(suma)); assert.deepEqual(erori, []);
  const n = await X.om('14'); for (const corp of [{ varsta: '18', puncte: 9999 }, { varsta: '14', eu: { puncte: 5 }, sezon: 5 }]) await n.post('/api/varsta', corp); assert.equal((await n.get('/api/puncte')).puncte, 0); assert.equal({}.puncte, undefined);
});
test('furt prin HTTP: copilul și cine are 14–17 cheamă direct adresele celor mari', async t => {
  const X = await sala(t), k = await X.om('copil'), m = await X.om('14'), marci = /coca|lidl|bolt|emag|5 ?to ?go|fashion|takis|essence|old.?spice/i, cod = (await X.c('POST', '/api/org/parteneri/coduri', { partener: 'coca-cola', cate: 1 }, X.hOrg)).coduri[0];
  const G = ['/api/puncte', '/api/card', '/api/orbita', '/api/parteneri', '/api/parteneri/scena', '/api/premii', '/api/arena', '/api/eu', '/api/casa/stare', '/api/org/puncte/raport', '/api/org/parteneri/raport'], P = { '/api/joc/incepe': { joc: 'sky' }, '/api/parteneri/cod': { partener: 'coca-cola', cod }, '/api/parteneri/bon': { imagine: JPG }, '/api/parteneri/prevanzare': { puncte: 0 }, '/api/parteneri/experienta': { id: 'zid' }, '/api/premii/cumpara': { id: 'reducere' }, '/api/echipaj': { nume: 'Clan' }, '/api/arena/pronostic': { id: 'bg27-gen', varianta: 'pop' } };
  const stari = async o => Object.fromEntries([...await Promise.all(G.map(async x => [x, await o.get(x)])), ...await Promise.all(Object.entries(P).map(async ([x, b]) => [x, await o.post(x, b)]))].map(([x, r]) => { assert.ok(!marci.test(r.text), `${x}: marcă sub 18 ani`); return [x.slice(5), r.http]; }));
  assert.deepEqual(await stari(k), { puncte: 404, card: 404, orbita: 404, parteneri: 404, 'parteneri/scena': 200, premii: 200, arena: 200, eu: 200, 'casa/stare': 401, 'org/puncte/raport': 401, 'org/parteneri/raport': 401, 'joc/incepe': 403, 'parteneri/cod': 404, 'parteneri/bon': 404, 'parteneri/prevanzare': 404, 'parteneri/experienta': 404, 'premii/cumpara': 403, echipaj: 403, 'arena/pronostic': 403 });
  assert.deepEqual(await stari(m), { puncte: 200, card: 403, orbita: 200, parteneri: 200, 'parteneri/scena': 200, premii: 200, arena: 200, eu: 200, 'casa/stare': 401, 'org/puncte/raport': 401, 'org/parteneri/raport': 401, 'joc/incepe': 200, 'parteneri/cod': 403, 'parteneri/bon': 403, 'parteneri/prevanzare': 403, 'parteneri/experienta': 409, 'premii/cumpara': 409, echipaj: 200, 'arena/pronostic': 200 });
  assert.equal(k.j.puncte, 0); assert.ok(!('serie' in k.j)); assert.equal((await (await X.om()).post('/api/parteneri/cod', { partener: 'coca-cola', cod })).puncte, 5, 'codul refuzat la ei nu s-a consumat');
  const a = await X.om('18'), c = await X.card(a); assert.equal((await X.casa(c, 90)).http, 200); const c2 = await X.card(a); await a.post('/api/varsta', { varsta: '14' }); assert.equal((await X.casa(c2, 90)).cod, 'varsta', 'cardul luat la 18, folosit după schimbarea vârstei'); for (const x of G.slice(0, 8)) assert.ok(!marci.test((await a.get(x)).text), x); assert.equal((await a.get('/api/puncte')).puncte, 0);
});
test('furt prin HTTP: cereri simultane; soldul nu coboară sub zero, clanul nu trece de 20, un card merge o dată', async t => {
  const X = await sala(t), deodata = (n, f) => Promise.all(Array.from({ length: n }, (_, i) => f(i))), bune = L => L.filter(r => r.http === 200).length;
  const a = await X.om('18', 50), L = await deodata(30, i => (i % 3 ? i % 3 === 1 ? a.post('/api/parteneri/prevanzare', { puncte: 50 }) : a.post('/api/parteneri/experienta', { id: 'zid' }) : a.post('/api/premii/cumpara', { id: 'reducere' }))); assert.ok(L.every(r => [200, 409].includes(r.http))); assert.ok(a.j.puncte >= 0); socoteala(X.J, a.j);
  const b = await X.om('18', 75); assert.equal(bune(await deodata(30, i => b.post(i % 2 ? '/api/premii/cumpara' : '/api/parteneri/experienta', { id: i % 2 ? 'reducere' : 'zid' }))), 1, '75 ajung pentru un singur lucru de 50'); assert.equal(b.j.puncte, 25); socoteala(X.J, b.j);
  const c = await X.om(), cod = await X.card(c); assert.equal(bune(await deodata(40, i => X.casa(cod, 100 + i, i % 2 ? 'lidl' : '5togo'))), 1); const d = await X.om(); for (let i = 0; i < 5; i++) await X.casa(await X.card(d), 5000); assert.equal(d.j.puncte, 300, 'casierul cu un prieten: cel mult 3 × 100 pe zi la un partener'); socoteala(X.J, c.j); socoteala(X.J, d.j);
  const e = await X.om('14'), cursa = (await e.post('/api/joc/incepe', { joc: 'sky' })).cursa; X.ceas.plus += 16_000; const r = await deodata(20, () => e.post('/api/joc/termina', { cursa, scor: 1e9, stardust: 1e9 })); assert.deepEqual([bune(r), r.filter(x => x.cod === 'folosita').length, e.j.stardust, e.j.puncte], [1, 19, 1000, 0]);
  const sef = await X.om('14'), inv = (await sef.post('/api/echipaj', { nume: 'Plin' })).echipaj.invitatie, M = await deodata(35, () => X.om('14')), R = await Promise.all(M.map(o => o.post('/api/echipaj/intra', { invitatie: inv }))); assert.deepEqual([bune(R), R.filter(x => x.cod === 'plin').length], [19, 16]); const E = Object.values(X.J.S.echipaje)[0]; assert.equal(new Set(E.membri).size, 20);
  const unul = M[R.findIndex(x => x.http === 200)], afara = M[R.findIndex(x => x.cod === 'plin')]; await unul.post('/api/varsta', { varsta: '18' }); assert.equal((await afara.post('/api/echipaj/intra', { invitatie: inv })).http, 200); await unul.post('/api/varsta', { varsta: '14' }); assert.deepEqual([E.membri.length, (await unul.get('/api/eu')).eu.echipaj], [20, null], 'întors la vârsta lui, nu intră al 21-lea'); for (const o of [...M, sef]) socoteala(X.J, o.j);
});
test('„Pregătește scena” la mijlocul unei cumpărări: nimic din sala veche nu ajunge în cea nouă', async t => {
  let da; const X = await sala(t, { citesteBon: () => new Promise(g => (da = () => g({ ok: true, bon: { ...BON, data: zi(Date.now()) } }))) }), a = await X.om('18', 500), cod = await X.card(a), cursa = (await a.post('/api/joc/incepe', { joc: 'sky' })).cursa, poza = a.post('/api/parteneri/bon', { imagine: JPG }); while (!da) await new Promise(g => setTimeout(g, 5));
  assert.equal((await X.casa(cod, 50)).http, 200); const cod2 = await X.card(a); const [p, v] = await Promise.all([X.c('POST', '/api/org/pregateste-scena', {}, X.hOrg), X.casa(cod2, 60)]); assert.equal(p.http, 200); da(); assert.equal((await poza).http, 401); assert.ok([200, 404].includes(v.http));
  assert.deepEqual([(await X.casa(cod2, 70)).cod, (await a.get('/api/puncte')).http, (await a.post('/api/joc/termina', { cursa })).http], ['gresit', 401, 401]); const n = await X.om(); assert.equal(n.id, a.id, 'numerele pornesc de la capăt, dar omul e altul'); assert.deepEqual([(await n.get('/api/puncte')).puncte, (await n.get('/api/parteneri')).istoric, (await n.post('/api/joc/termina', { cursa })).http], [0, [], 409]);
  assert.deepEqual((({ date, folosite, sold }) => ({ date, folosite, sold }))(await X.c('GET', '/api/org/puncte/raport', undefined, X.hOrg)), { date: 0, folosite: 0, sold: 0 }); assert.equal((await X.casa(await X.card(n), 50)).puncte, 10);
});
