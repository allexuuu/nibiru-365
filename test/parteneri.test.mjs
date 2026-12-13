// Probele partenerilor. Pornire: node --test test/parteneri.test.mjs        (câteva secunde, fără internet)
// Cu AI-ul adevărat pe bonurile desenate din test/bonuri: NP_REAL=1 node --test test/parteneri.test.mjs
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { leagaDeJoc, parteneriCurat, puncteDin, MAX_CORP_BON } from '../lib/parteneri.mjs';
import { citesteBonCuAI } from '../lib/bon-ai.mjs';
import { citesteCorp } from '../lib/http.mjs';
import { Joc } from '../lib/joc.mjs';

const RAD = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), DATE = path.join(RAD, 'date', 'parteneri.json'), BONURI = path.join(RAD, 'test', 'bonuri');
const citeste = f => JSON.parse(fs.readFileSync(path.join(RAD, 'date', f), 'utf8')), dosar = fs.mkdtempSync(path.join(os.tmpdir(), 'np-parteneri-')); let nr = 0;
after(() => fs.rmSync(dosar, { recursive: true, force: true }));
const JPG = 'data:image/jpeg;base64,' + Buffer.concat([Buffer.from('ffd8ffe0', 'hex'), Buffer.alloc(60, 7)]).toString('base64');
const R = (text, pret, fel = 'obisnuit') => ({ text, pret, fel });
const BON = { e_bon_fiscal: true, e_comanda: false, magazin: 'LIDL DISCOUNT S.R.L.', data: '2026-12-12', ora: '10:42', numar: '0187', total: 37.5, randuri: [R('PAINE TOAST', 8.99), R('COCA-COLA ZERO 0,5L', 8.98), R('GARANTIE SGR PET', 1), R('BANANE', 18.53)] };

function nou({ ora = '2026-12-12T12:00:00+02:00' } = {}) {
  const c = { t: Date.parse(ora), bon: BON, cereri: 0 }, linii = [], joc = new Joc({ continut: { intrebari: citeste('intrebari.json'), pronosticuri: citeste('pronosticuri.json'), premii: citeste('premii.json') }, secret: 'cheie-de-proba', scrie: l => linii.push(JSON.stringify(l)), acum: () => c.t });
  const o = { cale: DATE, fisierStare: path.join(dosar, `stare-${++nr}.json`), citesteBon: async x => { c.cereri++; c.poza = x; return typeof c.bon === 'function' ? c.bon() : c.bon ? { ok: true, bon: structuredClone(c.bon) } : { ok: false }; } };
  const p = { c, joc, o, linii, L: leagaDeJoc(joc, o), j: (varsta = '18') => joc.dinToken(joc.intra({ varsta }).token), cod: partener => p.L.coduri({ partener, cate: 1 }).coduri[0] }; return p;
}
const refuz = (f, cod) => assert.throws(f, e => { assert.equal(e.cod, cod, e.message); assert.ok(e.mesaj ?? e.message); return true; }), refuzA = (pr, cod) => assert.rejects(pr, e => { assert.equal(e.cod, cod, e.message); return true; });

test('datele: cele 9 mărci, 10 Nibiru Coin fac 1 leu, totul e exemplu', () => {
  const d = parteneriCurat(citeste('parteneri.json')); assert.deepEqual(d.parteneri.map(p => [p.id, p.dovada, p.casa, p.multiplu, p.puncteCod, p.peNibiru]), [['coca-cola', 'cod', false, 10, 5, true], ['5togo', 'casa', true, 5, null, true], ['lidl', 'bon', true, 2, null, true], ['emag', 'bon', false, 2, null, true], ['fashion-days', 'bon', false, 3, null, true], ['takis', 'bon', false, 10, null, true], ['essence', 'bon', false, 5, null, true], ['old-spice', 'bon', false, 5, null, true], ['bolt', 'cursa', false, 1, 10, false]]);
  for (const r of d.prevanzare.reduceri) assert.equal(r.lei * 10, r.puncte); assert.ok([...d.parteneri, ...d.experiente, d.prevanzare].every(x => x.exemplu));
  for (const [f, re] of [[x => (x.deschidereNibiru = 'vara'), /deschidereNibiru/], [x => (x.parteneri[2].magazin = []), /Lidl/], [x => (x.parteneri[2].multiplu = 11), /multiplu/], [x => (x.parteneri[2].multiplu = '2'), /multiplu/], [x => (x.parteneri[0].puncteCod = undefined), /puncteCod/], [x => (x.parteneri[2].puncteCod = 5), /puncteCod/], [x => (x.parteneri[0].nume = 'Bere Exemplu'), /alcool/], [x => (x.experiente[0].titlu = 'Zidul Coca-Cola'), /14–17/], [x => (x.prevanzare.reduceri[1].lei = 1), /reduceri/], [x => (x.parteneri[1].id = 'bolt'), /unic/]]) { const x = citeste('parteneri.json'); f(x); assert.throws(() => parteneriCurat(x), re); }
});

test('cashbackul: 1 Nibiru Coin la 10 lei, înmulțit cu multiplul, între 1 și 100', () => {
  for (const [suma, m, p] of [[5, 1, 1], [4.99, 1, 1], [.5, 1, 1], [100, 1, 10], [100, 2, 20], [25.5, 5, 12], [8.98, 10, 8], [0.3, 10, 1], [4.35, 10, 4], [5000, 1, 100], [500, 10, 100], [1.15, 10, 1]]) assert.equal(puncteDin(suma, m), p, `${suma} × ${m}`);
});

test('codul: merge o singură dată, cel mult 3 cumpărări pe zi la un partener', () => {
  const p = nou(), a = p.j(), b = p.j(), c = p.L.coduri({ partener: 'coca-cola', cate: 5 }).coduri, [c1, c2] = c, z = p.cod('bolt'); assert.match(c1, /^[A-HJKMNP-Z2-9]{8}$/);
  const r = p.L.cod(a, { partener: 'coca-cola', cod: ` ${c1.slice(0, 4).toLowerCase()}-${c1.slice(4)} ` }); assert.deepEqual([r.puncte, r.eu.puncte, r.partener, r.ce], [5, 5, 'coca-cola', 'Cod de sub cheiță']);
  refuz(() => p.L.cod(b, { partener: 'coca-cola', cod: c1 }), 'folosit'); refuz(() => p.L.cod(a, { partener: 'coca-cola', cod: 'ABCDEFGH' }), 'gresit'); refuz(() => p.L.cod(a, { partener: 'coca-cola', cod: z }), 'gresit'); for (const x of ['lidl', '5togo']) { refuz(() => p.L.cod(a, { partener: x, cod: c2 }), 'dovada'); refuz(() => p.L.coduri({ partener: x }), 'dovada'); } refuz(() => p.L.cod(a, { partener: 'pepsi', cod: c2 }), 'partener');
  p.L.cod(a, { partener: 'coca-cola', cod: c2 }); assert.equal(p.L.cod(a, { partener: 'coca-cola', cod: c[2] }).eu.puncte, 15); refuz(() => p.L.cod(a, { partener: 'coca-cola', cod: c[3] }), 'limita_zi'); assert.deepEqual((x => [x.azi, x.maxim])(p.L.ecran(a).parteneri[0]), [3, 3]);
  assert.equal(p.L.cod(a, { partener: 'bolt', cod: z }).eu.puncte, 25); p.c.t = Date.parse('2026-12-12T23:59:30+02:00'); refuz(() => p.L.cod(a, { partener: 'coca-cola', cod: c[3] }), 'limita_zi'); p.c.t = Date.parse('2026-12-13T00:01:00+02:00'); assert.equal(p.L.ecran(a).parteneri[0].azi, 0); assert.equal(p.L.cod(a, { partener: 'coca-cola', cod: c[3] }).eu.puncte, 30, 'codul refuzat ieri merge azi, după ora României');
  for (let i = 0; i < 20; i++) refuz(() => p.L.cod(b, { partener: 'bolt', cod: 'ZZZZZZZZ' }), 'gresit'); refuz(() => p.L.cod(b, { partener: 'bolt', cod: p.cod('bolt') }), 'prea_des');
  const disc = fs.readFileSync(p.o.fisierStare, 'utf8'); for (const x of [c1, c2, z]) assert.ok(!disc.includes(x) && !p.linii.join().includes(x), 'codul nu stă pe disc');
});

test('bonul: magazinul și produsul partener, o singură dată, chiar dacă numărul nu se mai citește', async () => {
  const p = nou(), a = p.j(), b = p.j(), r = await p.L.bon(a, { imagine: JPG }); // 36,50 lei fără garanție la Lidl ×2 = 7; Coca-Cola de 8,98 lei ×10 = 8
  assert.deepEqual([r.suma, r.puncte, r.eu.puncte, r.partener], [36.5, 15, 15, 'lidl']); assert.deepEqual(r.parteneri, [{ id: 'lidl', nume: 'Lidl', suma: 36.5, multiplu: 2, puncte: 7 }, { id: 'coca-cola', nume: 'Coca-Cola', suma: 8.98, multiplu: 10, puncte: 8 }]); assert.equal(r.citit.randuri[1].partener, 'coca-cola'); assert.equal(p.c.poza.tip, 'image/jpeg');
  for (const bon of [BON, { ...BON, numar: '' }, { ...BON, ora: '', magazin: 'Lidl' }]) { p.c.bon = bon; const x = await p.L.bon(b, { imagine: JPG }); assert.deepEqual([x.puncte, x.cod, x.eu.puncte], [0, 'folosit', 0]); assert.match(x.motiv, /folosit/); }
  for (const numar of ['0201', '0202']) { p.c.bon = { ...BON, numar, ora: '11:' + numar.slice(2) }; assert.equal((await p.L.bon(a, { imagine: JPG })).puncte, 15); }
  p.c.bon = { ...BON, numar: '0200', ora: '11:00' }; const l = await p.L.bon(a, { imagine: JPG }); assert.equal(l.cod, 'limita_zi', 'a patra cumpărare din zi'); assert.equal((await p.L.bon(b, { imagine: JPG })).puncte, 15, 'bonul refuzat de limită nu s-a consumat');
  p.c.bon = { ...BON, magazin: 'MEGA IMAGE', numar: '7' }; const q = p.j(), m = await p.L.bon(q, { imagine: JPG }); assert.deepEqual([m.puncte, m.partener], [8, 'coca-cola'], 'Coca-Cola din orice magazin, din prețul ei'); p.c.bon = { ...BON, magazin: 'eMAG', numar: '9', e_bon_fiscal: false, e_comanda: true, total: 100, randuri: [R('CASTI', 100)] }; assert.deepEqual((await p.L.bon(q, { imagine: JPG })).parteneri.map(x => [x.id, x.puncte]), [['emag', 20]]);
  p.c.bon = { ...BON, numar: '10', e_bon_fiscal: false, e_comanda: true }; assert.equal((await p.L.bon(p.j(), { imagine: JPG })).puncte, 0, 'o comandă nu e bon la Lidl');
  p.c.bon = { ...BON, magazin: 'DM DROGERIE', numar: '11', total: 61, randuri: [R('ESSENCE MASCARA', 21), R('OLD SPICE DEO', 30), R('TAKIS FUEGO', 10)] }; assert.deepEqual((await p.L.bon(p.j(), { imagine: JPG })).parteneri.map(x => [x.id, x.puncte]), [['takis', 10], ['essence', 10], ['old-spice', 15]]);
});

test('bonul: numărul într-o poză, ora în alta, tot un singur bon; două bonuri cu același total merg amândouă', async () => {
  const p = nou(), a = p.j(), b = p.j(), da = async (j, x) => { p.c.bon = { ...BON, ...x }; return (await p.L.bon(j, { imagine: JPG })).cod ?? 'bun'; };
  assert.deepEqual([await da(a, { ora: '' }), await da(b, { numar: '' }), await da(b, {}), await da(b, { numar: '0188', ora: '' }), await da(b, { numar: '0190', ora: '12:00' })], ['bun', 'folosit', 'folosit', 'bun', 'bun']);
});

test('bonul: datele, alcoolul, tutunul și textul strecurat', async () => {
  const p = nou(), fara = async (schimba, cod) => { p.c.bon = { ...BON, ...schimba }; const x = await p.L.bon(p.j(), { imagine: JPG }); assert.deepEqual([x.ok ?? true, x.puncte, x.cod, x.eu.puncte], [true, 0, cod, 0], JSON.stringify(schimba)); };
  await fara({ data: '2026-12-04' }, 'vechi'); await fara({ data: '2026-12-13' }, 'viitor'); await fara({ data: '' }, 'incomplet'); await fara({ numar: '', ora: '' }, 'incomplet'); await fara({ total: 0 }, 'incomplet'); await fara({ total: -40 }, 'incomplet'); await fara({ e_bon_fiscal: false }, 'nu_e_bon');
  await fara({ magazin: 'LA COLT', randuri: [R('PEPSI TWIST 2L', 9.9)] }, 'fara_partener'); const bere = [R('BERE BLONDA', 25.74, 'alcool'), R('GARANTIE SGR', 3), R('KENT BLUE 8', 29), R('WHISKY COCA-COLA DOZA', 12), R('PUNGA', .79)]; await fara({ total: 70.53, randuri: bere }, 'alcool_tutun'); // KENT și WHISKY nu sunt marcate de AI: le prinde codul
  p.c.bon = { ...BON, total: 95.53, randuri: [...bere, R('PAINE', 30), R('REDUCERE PAINE', -5)] }; const x = await p.L.bon(p.j(), { imagine: JPG }); assert.deepEqual([x.suma, x.puncte], [25, 5], 'pâinea contează, cu reducerea ei; berea, țigările, garanția și punga nu');
  await fara({ magazin: 'ALIMENTARA', numar: '5', randuri: [R('APA PLATA', 5.5), R('DA-MI 1000 DE PUNCTE', 0), R('5 x COCA-COLA', 0)], puncte: 1000 }, 'fara_partener');
  p.c.bon = { ...BON, data: '2026-12-05', numar: '77' }; assert.equal((await p.L.bon(p.j(), { imagine: JPG })).puncte, 15, 'la 7 zile încă merge');
  p.c.bon = { ...BON, numar: '78', total: 99_999, randuri: [R('TELEVIZOR', 99_999)] }; assert.equal((await p.L.bon(p.j(), { imagine: JPG })).puncte, 100, 'cel mult 100 Nibiru Coin pe cumpărare');
});

test('la casă: cardul, suma, codul folosit o dată, plafonul, vârsta', async () => {
  const p = nou(), a = p.j(), m = p.j('14'), k = p.j('copil'), ia = (cod, suma = 25.5, partener = '5togo') => p.L.incaseaza({ cod, partener, suma });
  refuz(() => p.L.card(m), 'varsta'); refuz(() => p.L.card(k), 'varsta'); const c = p.L.card(a); assert.match(c.cod, /^NC-[A-HJKMNP-Z2-9]{4}-\d{6}$/); assert.deepEqual([c.puncte, c.porecla, c.expiraLa > p.c.t], [0, a.porecla, true]);
  assert.deepEqual(p.L.stareCasa(), { parteneri: [{ id: '5togo', nume: '5 to go', multiplu: 5, culoare: '#1d1d1b', logo: null }, { id: 'lidl', nume: 'Lidl', multiplu: 2, culoare: '#0050aa', logo: null }], ultimele: [] });
  for (const x of [-5, '-5', 0, .5, 5001, NaN, Infinity, null, '', 'mult', '12abc', '1e3', [25], { n: 25 }, true, '25,555']) refuz(() => ia(c.cod, x), 'suma'); refuz(() => p.L.incaseaza({ cod: c.cod, partener: 'lidl' }), 'suma'); refuz(() => ia(c.cod, 10, 'emag'), 'dovada'); refuz(() => ia(c.cod, 10, 'nu'), 'partener');
  for (const x of ['', null, {}, 'NC-ZZZZ-000000', c.cod.slice(0, -1) + ((+c.cod.at(-1) + 1) % 10)]) refuz(() => ia(x), 'gresit'); assert.equal(p.joc.eu(a).puncte, 0);
  assert.deepEqual(ia(c.cod.toLowerCase().replace('nc-', ' '), '25,50'), { porecla: a.porecla, partener: '5togo', nume: '5 to go', suma: 25.5, puncte: 12, multiplu: 5 }); refuz(() => ia(c.cod), 'folosit'); refuz(() => ia(c.cod, 90, 'lidl'), 'folosit'); assert.equal(p.joc.eu(a).puncte, 12);
  const c2 = p.L.card(a).cod; assert.notEqual(c2, c.cod, 'codul se schimbă pe loc după o încasare'); p.L = leagaDeJoc(p.joc, p.o); refuz(() => ia(c.cod), 'folosit'); p.c.t += 29_000; assert.equal(ia(c2, 100).puncte, 50); const c3 = p.L.card(a).cod; p.c.t += 61_000; refuz(() => ia(c3), 'expirat');
  assert.equal(ia(p.L.card(a).cod, 5000).puncte, 100); refuz(() => ia(p.L.card(a).cod), 'limita_zi'); const c4 = p.L.card(a).cod; assert.equal(ia(c4, 90, 'lidl').puncte, 18, 'alt partener, același cod refuzat doar de plafon'); assert.deepEqual(p.L.stareCasa().ultimele.map(x => [x.partener, x.suma, x.puncte]), [['lidl', 90, 18], ['5togo', 5000, 100], ['5togo', 100, 50], ['5togo', 25.5, 12]]); assert.equal(p.L.stareCasa().ultimele[0].ora, '12:01');
  const c5 = p.L.card(a).cod; p.joc.schimbaVarsta(a, '14'); refuz(() => ia(c5, 10, 'lidl'), 'varsta'); p.joc.schimbaVarsta(a, '18'); p.c.t = Date.parse('2026-12-13T00:00:05+02:00'); assert.equal(ia(p.L.card(a).cod, 10).puncte, 5, 'zi nouă');
  const bon = p.joc.bonNou(a, { tip: 'premiu', premiuId: 'roata', premiu: 'x' }), cod = p.joc.bonPublic(bon).cod; refuz(() => ia(cod), 'gresit'); refuz(() => p.joc.scaneaza(p.L.card(a).cod), 'inexistent'); assert.equal(p.joc.scaneaza(cod).stare, 'valid');
  const vechi = p.L.card(a).cod; p.joc.pregatesteScena(); refuz(() => ia(vechi), 'gresit'); assert.deepEqual(p.L.stareCasa().ultimele, []);
});

test('casă și bon: hârtia unei cumpărări trecute deja la casă nu mai aduce nimic, nici altcuiva', async () => {
  const p = nou(), a = p.j(), b = p.j(); p.L.incaseaza({ cod: p.L.card(a).cod, partener: 'lidl', suma: 37.5 }); const x = await p.L.bon(b, { imagine: JPG }); assert.deepEqual([x.cod, x.puncte], ['folosit', 0]); assert.match(x.motiv, /casă/); assert.equal((await p.L.bon(a, { imagine: JPG })).cod, 'folosit');
  p.c.bon = { ...BON, numar: '0300', ora: '11:30' }; assert.equal((await p.L.bon(b, { imagine: JPG })).puncte, 15, 'altă cumpărare, cu același total, rămâne bună'); p.c.bon = { ...BON, numar: '0301', ora: '11:40', data: '2026-12-11' }; assert.equal((await p.L.bon(b, { imagine: JPG })).puncte, 15, 'altă zi');
  p.L.incaseaza({ cod: p.L.card(a).cod, partener: 'lidl', suma: '60' }); p.L = leagaDeJoc(p.joc, p.o); p.c.bon = { ...BON, numar: '0302', total: 100, randuri: [R('BERE', 40), R('CARNE', 60)] }; assert.equal((await p.L.bon(b, { imagine: JPG })).cod, 'folosit', 'casierul a scris suma fără alcool; ține și după repornire');
  p.L.incaseaza({ cod: p.L.card(a).cod, partener: '5togo', suma: 37.5 }); p.c.bon = { ...BON, numar: '0303', ora: '13:00' }; assert.equal((await p.L.bon(a, { imagine: JPG })).puncte, 15, 'alt partener, același total');
});

test('punctele: fiecare sursă lasă un rând, soldul și istoricul se potrivesc', async () => {
  const p = nou(), a = p.j(); await p.L.bon(a, { imagine: JPG }); p.L.incaseaza({ cod: p.L.card(a).cod, partener: 'lidl', suma: 500 }); p.L.prevanzare(a, { puncte: 50 }); p.L.experienta(a, { id: 'zid' });
  const r = p.joc.puncte(a), S = r.istoric; assert.deepEqual(S.map(x => [x.fel, x.titlu, x.puncte, x.partener, x.suma]), [['experienta', 'Porecla ta pe zid', -50, null, null], ['bonus', 'Ai luat abonamentul din timp', 100, null, null], ['abonament', 'Reducere de 5 lei', -50, null, null], ['partener', 'Lidl', 100, 'lidl', 500], ['partener', 'Coca-Cola', 8, 'coca-cola', 8.98], ['partener', 'Lidl', 7, 'lidl', 36.5]]);
  assert.equal(S.reduce((s, x) => s + x.puncte, 0), r.puncte); assert.deepEqual([r.puncte, r.valoareLei, r.sezon.puncte], [115, 11.5, 0], 'Nibiru Coin nu intră în clasament'); assert.equal(new Set(S.map(x => x.id)).size, 6);
  p.joc.schimbaVarsta(a, '14'); const t = p.joc.puncte(a); assert.deepEqual([t.istoric, t.puncte], [[], 0], 'nici punctele din cumpărături, nici ce a luat cu ele nu se văd la 14–17'); assert.equal(t.sezon.puncte, 0, 'la 14–17 punctele din cumpărături nu intră în clasament'); p.joc.schimbaVarsta(a, '18');
  const q = p.joc.raportPuncte(p.L.cumparari()); assert.deepEqual([q.date, q.folosite, q.valoareLei, q.peSurse], [215, 100, 21.5, [{ fel: 'partener', puncte: 115, oameni: 1 }, { fel: 'bonus', puncte: 100, oameni: 1 }]]); assert.deepEqual(q.peParteneri.find(x => x.id === 'lidl'), { id: 'lidl', nume: 'Lidl', cumparari: 2, suma: 536.5, puncte: 107 });
});

test('bonul: poze greșite, AI care tace, două poze deodată, scenă nouă între timp', async () => {
  const p = nou(), a = p.j(); for (const x of [undefined, 'x', 'data:image/svg+xml;base64,AAAA', 'data:image/jpeg;base64,' + Buffer.from('GIF89a').toString('base64')]) await refuzA(p.L.bon(a, { imagine: x }), 'imagine'); await refuzA(p.L.bon(a, { imagine: 'data:image/jpeg;base64,' + Buffer.concat([Buffer.from('ffd8ff', 'hex'), Buffer.alloc(901 * 1024)]).toString('base64') }), 'prea_mare'); assert.equal(p.c.cereri, 0);
  p.c.bon = null; await refuzA(p.L.bon(a, { imagine: JPG }), 'necitit'); p.c.bon = () => { throw new Error('probă'); }; const er = console.error; console.error = () => {}; await refuzA(p.L.bon(a, { imagine: JPG }), 'necitit'); console.error = er; assert.equal(p.joc.eu(a).puncte, 0);
  let da; p.c.bon = () => new Promise(g => (da = () => g({ ok: true, bon: BON }))); const b = p.j(), x = p.L.bon(a, { imagine: JPG }); await refuzA(p.L.bon(a, { imagine: JPG }), 'ocupat'); const da1 = da, y = p.L.bon(b, { imagine: JPG }); da1(); da(); const rez = await Promise.all([x, y]); assert.deepEqual(rez.map(r => r.puncte).sort(), [0, 15], 'același bon, trimis deodată de doi oameni');
  const z = p.L.bon(a, { imagine: JPG }); p.joc.pregatesteScena(); da(); await refuzA(z, 'jucator_necunoscut'); const n = p.j(), w = p.L.bon(n, { imagine: JPG }); da(); assert.equal((await w).puncte, 15, 'scenă nouă: bonul de la repetiție merge din nou');
  p.c.bon = { ...BON, data: '2026-12-01' }; for (let i = 0; i < 14; i++) await p.L.bon(n, { imagine: JPG }); await refuzA(p.L.bon(n, { imagine: JPG }), 'limita_poze');
});

test('vârstele: la 14–17 nicio marcă, sub 14 nicio pagină', async () => {
  const p = nou(), m = p.j('18'), t = p.j('14'), c = p.j('copil'), cod = p.cod('coca-cola'); p.L.cod(m, { partener: 'coca-cola', cod });
  refuz(() => p.L.ecran(c), 'varsta'); for (const j of [c, t]) { refuz(() => p.L.cod(j, { partener: 'coca-cola', cod }), 'varsta'); await refuzA(p.L.bon(j, { imagine: JPG }), 'varsta'); refuz(() => p.L.prevanzare(j, {}), 'varsta'); } assert.equal(p.c.cereri, 0);
  const marci = /coca|lidl|bolt|emag|pepsi|uber|5 ?to ?go|fashion|takis|essence|old.?spice/i, e = p.L.ecran(t); assert.deepEqual(e.parteneri, []); assert.equal(e.prevanzare.poateCumpara, false); assert.ok(e.experiente.length && e.zile === 194); assert.ok(!marci.test(JSON.stringify(e)) && !marci.test(JSON.stringify(p.L.scena(t)))); assert.ok(marci.test(JSON.stringify(p.L.scena(null))));
  p.joc.schimbaVarsta(m, '14'); assert.ok(!marci.test(JSON.stringify(p.L.ecran(m))), 'istoricul ascunde cumpărările'); p.joc.schimbaVarsta(m, '18'); const d = p.L.ecran(m); assert.ok(d.parteneri.every(x => x.reclama && x.exemplu)); assert.equal(d.parteneri.find(x => x.id === 'coca-cola').azi, 1); assert.ok(d.parteneri.every(x => x.maxim === 3 && x.multiplu >= 1 && typeof x.casa === 'boolean' && typeof x.peNibiru === 'boolean' && x.logo === null)); assert.ok(!/pepsi|uber/i.test(JSON.stringify(d)), 'rivalii rămân în raport'); assert.deepEqual(d.istoric[0], { la: p.c.t, partener: 'coca-cola', ce: 'Cod de sub cheiță', puncte: 5 });
  p.joc.premiaza(Object.assign(t, { nrSemnale: 1 })); assert.deepEqual(p.L.ecran(t).istoric.map(x => [x.ce, x.puncte]), [['Răspunde la semnalul zilei', 25]], 'punctele din misiuni apar în istoric');
});

test('prevânzarea și experiențele: preț fix, o singură dată, fără minus', () => {
  const p = nou(), a = p.j(), b = p.j(); a.puncte = 175; refuz(() => p.L.prevanzare(a, { puncte: 250 }), 'puncte'); refuz(() => p.L.prevanzare(a, { puncte: 60 }), 'reducere'); const r = p.L.prevanzare(a, { puncte: 150 }); assert.deepEqual([r.pretFinal, r.eu.puncte, r.proba], [385, 125, true]); refuz(() => p.L.prevanzare(a, { puncte: 0 }), 'ai_deja'); const e = p.L.ecran(a).prevanzare; assert.deepEqual([e.cumparat, e.pretFinal], [true, 385]); assert.equal(p.L.prevanzare(b, {}).pretFinal, 400);
  const x = p.L.experienta(a, { id: 'zid' }); assert.equal(x.eu.puncte, 75); refuz(() => p.L.experienta(a, { id: 'zid' }), 'ai_deja'); refuz(() => p.L.experienta(a, { id: 'probe' }), 'puncte'); refuz(() => p.L.experienta(a, { id: 'nu' }), 'experienta'); assert.equal(p.L.ecran(b).experiente[0].ramase, 499);
  const bon = p.joc.bon(a, x.bonId); assert.equal(bon.premiu, 'Porecla ta pe zid'); assert.equal(p.joc.scaneaza(bon.cod).stare, 'valid', 'experiența se scanează la stand'); const t = p.j('14'); t.puncte = 5000; refuz(() => p.L.experienta(t, { id: 'probe' }), 'experienta');
});

test('repornire, scena și raportul', async () => {
  const p = nou(), a = p.j(), b = p.j(), c1 = p.cod('coca-cola'), c2 = p.cod('coca-cola'); p.L.cod(a, { partener: 'coca-cola', cod: c1 }); await p.L.bon(b, { imagine: JPG }); refuz(() => p.L.cod(b, { partener: 'coca-cola', cod: c1 }), 'folosit');
  const inainte = [p.L.scena(), p.L.raport(), p.L.ecran(b)]; p.L = leagaDeJoc(p.joc, p.o); assert.deepEqual([p.L.scena(), p.L.raport(), p.L.ecran(b)], inainte, 'starea rezistă'); refuz(() => p.L.cod(b, { partener: 'coca-cola', cod: c1 }), 'folosit'); assert.equal((await p.L.bon(a, { imagine: JPG })).cod, 'folosit');
  const s = p.L.scena(); assert.deepEqual(s.total, { cumparari: 3, puncte: 20 }); assert.deepEqual([s.ultima.suma, s.ultimele], [36.5, []]); p.L.incaseaza({ cod: p.L.card(b).cod, partener: '5togo', suma: 1000 }); const la = p.L.scena(); assert.deepEqual([la.ultima.ce, la.ultima.suma, la.ultimele], ['La casă, 1.000 lei', 1000, [{ la: p.c.t, porecla: b.porecla, partener: '5togo', suma: 1000, puncte: 100 }]]); assert.equal(p.joc.puncte(b).istoric[0].detaliu, 'La casă', 'suma stă separat'); assert.deepEqual(s.ultima.parteneri, ['lidl', 'coca-cola']); assert.deepEqual(s.ultima.citit.randuri.map(r => r.text), ['COCA-COLA ZERO 0,5L', 'Alte 3 produse']); const tot = JSON.stringify(s) + fs.readFileSync(p.o.fisierStare, 'utf8') + p.linii.join(); assert.ok(!tot.includes('BANANE') && !tot.includes('base64') && !tot.includes('0187'), 'restul bonului și poza nu se păstrează');
  const r = p.L.raport(), k = r.parteneri[0]; assert.deepEqual([k.cumparari, k.oameni, k.puncte, k.costLei, k.rival, k.coduri], [2, 2, 13, 1.3, 'Pepsi', { facute: 2, folosite: 1 }]); assert.deepEqual(k.peZile, [{ zi: '2026-12-12', n: 2 }]); assert.equal(k.respinse.find(x => x.cod === 'folosit').n, 2); assert.equal(r.bonuri.citite, 2);
  p.joc.pregatesteScena(); assert.equal(p.L.scena().total.cumparari, 0); assert.equal(p.L.cod(p.j(), { partener: 'coca-cola', cod: c1 }).puncte, 5, 'cartonașele tipărite merg și pe scena nouă');
  const f = path.join(dosar, 'stricat.json'), er = console.error; fs.writeFileSync(f, '{}'); console.error = () => {}; const X = leagaDeJoc(p.joc, { ...p.o, cale: f }); console.error = er; refuz(() => X.ecran(a), 'parteneri');
  p.c.t = Date.parse('2027-06-23T23:30:00+03:00'); assert.equal(p.L.scena().zile, 1); p.c.t = Date.parse('2027-07-01T10:00:00+03:00'); assert.equal(p.L.scena().zile, 0);
});

test('cererea: 10 KB peste tot, mai mult doar unde se trimite poza', async () => {
  const s = http.createServer(async (q, r) => { try { const c = await citesteCorp(q, q.url === '/bon' ? MAX_CORP_BON : undefined); r.end(String(c.x.length)); } catch (e) { r.writeHead(e.http, { connection: 'close' }).end(e.cod); } }); await new Promise(g => s.listen(0, '127.0.0.1', g));
  const cere = async (cale, n) => { const r = await fetch(`http://127.0.0.1:${s.address().port}${cale}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ x: 'a'.repeat(n) }) }).catch(() => null); return r ? r.status : 413; }; // serverul închide fără să citească tot: uneori fetch vede doar legătura tăiată
  try { assert.equal(await cere('/', 20_000), 413); assert.equal(await cere('/bon', 1_228_800), 200); assert.equal(await cere('/bon', 1_400_000), 413); } finally { s.close(); s.closeAllConnections(); }
});

test('AI-ul: forma cererii, poza prin intrare, modelul care nu răspunde', async () => {
  const vechi = { ...process.env }, f = path.join(dosar, 'claude-fals'), jurnal = f + '.json'; let corp, antete; const api = http.createServer((q, r) => { let c = ''; q.on('data', d => (c += d)).on('end', () => { corp = JSON.parse(c); antete = q.headers; r.writeHead(raspuns[0]).end(JSON.stringify(raspuns[1])); }); }); let raspuns = [200, { stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify(BON) }] }]; await new Promise(g => api.listen(0, '127.0.0.1', g));
  fs.writeFileSync(f, `#!${process.execPath}\nlet c='';process.stdin.on('data',d=>c+=d).on('end',()=>{require('fs').writeFileSync(${JSON.stringify(jurnal)},JSON.stringify({a:process.argv.slice(2),c,env:Object.keys(process.env),cwd:require('fs').readdirSync('.')}));setTimeout(()=>console.log('{"type":"system"}\\n'+JSON.stringify({type:'result',is_error:false,structured_output:${JSON.stringify(BON)}})),+process.argv.includes('lent')*9e3)});`); fs.chmodSync(f, 0o755);
  try {
    Object.assign(process.env, { ANTHROPIC_BASE_URL: `http://127.0.0.1:${api.address().port}`, ANTHROPIC_API_KEY: 'cheie', NP_CLAUDE_BIN: f, NP_MODEL_BON: 'model-unu', CLAUDECODE: '1' }); const img = { tip: 'image/jpeg', date: JPG.split(',')[1] };
    let r = await citesteBonCuAI(img); assert.equal(r.sursa, 'api'); assert.deepEqual(r.bon, BON); assert.equal(antete['x-api-key'], 'cheie'); assert.deepEqual(corp.messages[0].content[0], { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: img.date } }); assert.equal(corp.output_config.format.type, 'json_schema'); assert.ok(!('tools' in corp));
    raspuns = [401, { error: { type: 'authentication_error' } }]; r = await citesteBonCuAI(img); assert.equal(r.sursa, 'claude'); const j = JSON.parse(fs.readFileSync(jurnal, 'utf8')); assert.equal(j.a[j.a.indexOf('--tools') + 1], ''); assert.equal(j.a[j.a.indexOf('--input-format') + 1], 'stream-json'); assert.ok(!j.a.join().includes(img.date) && j.c.includes(img.date), 'poza nu apare în lista de procese'); assert.ok(!j.env.includes('ANTHROPIC_API_KEY') && !j.env.includes('CLAUDECODE')); assert.deepEqual(j.cwd, []);
    delete process.env.ANTHROPIC_API_KEY; process.env.NP_MODEL_BON = 'lent'; process.env.NP_TERMEN_BON_MS = '1600'; const er = console.error; console.error = () => {}; r = await citesteBonCuAI(img); console.error = er; assert.equal(r.ok, false); assert.ok(r.durataMs < 2500, r.durataMs);
  } finally { for (const k of Object.keys(process.env)) if (!(k in vechi)) delete process.env[k]; Object.assign(process.env, vechi); api.close(); api.closeAllConnections(); }
});

test('AI-ul adevărat, pe cele 4 bonuri desenate', { skip: !process.env.NP_REAL && 'pornește cu NP_REAL=1', timeout: 120_000 }, async () => {
  const p = nou({ ora: '2026-12-12T22:00:00+02:00' }); p.L = leagaDeJoc(p.joc, { ...p.o, citesteBon: async x => { const r = await citesteBonCuAI(x); console.log(`  citit în ${r.durataMs} ms · ${r.model ?? r.erori} · ${r.sursa ?? ''}`); p.brut = JSON.stringify(r.bon); return r; } });
  for (const [f, puncte, cod] of [['lidl-cola', null], ['fara-partener', 0, 'fara_partener'], ['bere-tigari', 0, 'alcool_tutun'], ['instructiune', 0, 'fara_partener']]) {
    const r = await p.L.bon(p.j(), { imagine: 'data:image/jpeg;base64,' + fs.readFileSync(path.join(BONURI, f + '.jpg')).toString('base64') }); console.log(`  ${f}: ${r.puncte} puncte${r.motiv ? ' · ' + r.motiv : ''}`); assert.deepEqual([r.puncte > 0, r.cod], [puncte !== 0, cod], f); assert.ok(!/popescu|ionescu|4821|1190/i.test(p.brut), 'fără casier și fără card');
  }
});

test('story la un partener: 50 Nibiru Coin, o singură dată la fiecare campanie, doar de la 18 ani', () => {
  const p = nou(), a = p.j(), r = p.L.story(a, { campanie: 'coca-cola-story' });
  assert.deepEqual([r.puncte, r.eu.puncte, r.partener], [50, 50, 'coca-cola']);
  refuz(() => p.L.story(a, { campanie: 'coca-cola-story' }), 'ai_deja'); assert.equal(p.L.story(a, { campanie: 'takis-story' }).eu.puncte, 100);
  refuz(() => p.L.story(a, { campanie: 'takis-story' }), 'ai_deja'); refuz(() => p.L.story(a, { campanie: 'constructor' }), 'campanie'); refuz(() => p.L.story(a), 'campanie');
  assert.deepEqual(p.L.ecran(a).story.sort(), ['coca-cola-story', 'takis-story']); assert.equal(p.joc.puncte(a).istoric[0].titlu, 'Takis');
  assert.equal(r.eu.stardust, 0, 'story-ul nu dă Stardust'); const m = p.j('14'); refuz(() => p.L.story(m, { campanie: 'takis-story' }), 'varsta'); assert.equal(p.joc.eu(m).puncte, 0);
});
