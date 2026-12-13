// „A doua piesă”: duelurile de pe telefon, duelul din sală, verdictul pentru casa de discuri. Rulare: npm test sau node --test test/duel.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pornesteServer } from '../server.mjs';
import { Joc } from '../lib/joc.mjs';
import { albumCurat, leagaDeJoc as leagaAlbum } from '../lib/album.mjs';
import { Duel, leagaDeJoc } from '../lib/duel.mjs';

const RAD = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), citeste = f => JSON.parse(fs.readFileSync(path.join(RAD, 'date', f), 'utf8')), CONTINUT = { intrebari: citeste('intrebari.json'), pronosticuri: citeste('pronosticuri.json'), premii: citeste('premii.json') };
const facute = [], dosar = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'np-duel-')); facute.push(d); return d; }; process.on('exit', () => facute.forEach(d => fs.rmSync(d, { recursive: true, force: true })));
const refuz = (f, http, cod) => { try { f(); } catch (e) { assert.deepEqual([e.http, e.cod], [http, cod], e.message); return; } assert.fail('trebuia refuzat: ' + cod); };
// albumul de probă are piesele lui, ca testele să nu depindă de ce e în date/album.json: hitul e „Hit”, la vot rămân Unu … Cinci
const NUME = ['Hit', 'Unu', 'Doi', 'Trei', 'Patru', 'Cinci'], PROBA = path.join(RAD, 'test', 'album-proba.json'), ALBUM = { ...JSON.parse(fs.readFileSync(PROBA, 'utf8')), id: 'proba' }; ALBUM.piese = ALBUM.piese.map((p, i) => ({ ...p, nume: NUME[i], hit: i === 0 })); ALBUM.duel = { ...ALBUM.duel, peZi: 3, puncte: 2, minim: 20, sala: null };

// motorul cu duelurile legate; leaga() = repornire, cu ce e pe disc
function motor(x = {}) {
  const D = dosar(), cale = path.join(D, 'album.json'), c = { t: Date.parse('2026-12-13T09:00:00+02:00') }, joc = new Joc({ continut: CONTINUT, secret: 's', acum: () => c.t }), m = { c, joc, D, stare: path.join(D, 'duel-stare.json') };
  m.leaga = (schimb = {}) => { fs.writeFileSync(cale, JSON.stringify({ ...ALBUM, ...x, ...schimb })); m.L = leagaDeJoc(joc, { album: leagaAlbum(joc, { cale, fisierStare: path.join(D, 'album-stare.json') }), fisierStare: m.stare }); return m.L; }; m.leaga();
  m.om = (varsta = '18', raspuns = 'nu') => { const j = joc.dinToken(joc.intra({ varsta }).token); if (raspuns) m.L.grup(j, { raspuns }); return j; };
  m.voteaza = (j, ales = 'a') => { const d = m.L.ecran(j).duel; c.t += 9000; return m.L.alege(j, { duel: d.id, ales }); };
  m.ziua = (j, ales) => { let r; while (m.L.ecran(j).duel) r = m.voteaza(j, ales); return r; };
  m.maine = () => (c.t += 24 * 3600e3); return m;
}
const perechea = (m, j) => (m.L.ecran(j), m.L.duel.S.oameni[j.id].deschis.id); // „1-3”; pe telefon pleacă doar un cod
const copii = m => fs.readdirSync(m.D).filter(f => /^duel-stare-.+\.json$/.test(f)).sort(), cititCopia = (m, f) => JSON.parse(fs.readFileSync(path.join(m.D, f), 'utf8'));
const totaluri = m => { const r = m.L.raport(); return [r.dueluri, r.oameni.toti]; };

test('duel: hitul nu intră la vot, iar o pereche nu se repetă la același om', () => {
  const m = motor(), j = m.om(), vazute = []; assert.equal(m.L.duel.perechi.length, 10);
  for (let z = 0; z < 5; z++) { for (; m.L.ecran(j).duel;) { const id = perechea(m, j); vazute.push(id); assert.ok(!id.split('-').includes('0'), 'hitul a ajuns la vot: ' + id); const r = m.voteaza(j, 'b'); assert.ok(r.ales !== 'Hit' && r.cealalta !== 'Hit' && r.ales !== r.cealalta); } m.maine(); }
  assert.equal(vazute.length, 10); assert.equal(new Set(vazute).size, 10); const e = m.L.ecran(j); assert.deepEqual([e.duel, e.tot, e.azi.gata], [null, { facute: 10, total: 10 }, true]);
  const r = m.L.raport(); assert.equal(r.hit, 'Hit'); assert.ok(!r.piese.some(p => p.nume === 'Hit')); refuz(() => m.L.porneste({ a: 0, b: 2 }), 400, 'pereche');
});
test('duel: 3 pe zi, apoi „gata pe azi”; a doua zi vin altele', () => {
  const m = motor(), j = m.om(), azi = () => m.L.ecran(j).azi; assert.deepEqual(azi(), { facute: 0, total: 3, puncte: 2, gata: false });
  const d1 = m.L.ecran(j).duel.id; m.voteaza(j); refuz(() => m.L.alege(j, { duel: d1, ales: 'b' }), 409, 'alt_duel'); m.voteaza(j); const r = m.voteaza(j); assert.deepEqual([r.duel, r.azi.gata, r.azi.facute], [null, true, 3]);
  m.c.t += 60_000; refuz(() => m.L.alege(j, { duel: d1, ales: 'a' }), 409, 'gata_azi'); assert.equal(totaluri(m)[0], 3); m.maine(); assert.deepEqual([azi().facute, !!m.L.ecran(j).duel], [0, true]);
});
test('duel: 2 puncte o singură dată pe zi, oricare ar fi alegerile, iar ziua intră în serie', () => {
  const m = motor(), j = m.om(), k = m.om(); assert.equal(m.joc.serie(j).zile, 0); const r1 = m.voteaza(j); assert.deepEqual([r1.puncte, r1.eu, j.puncte, m.joc.serie(j).azi], [0, undefined, 0, false], 'un singur duel nu ajunge'); const r = m.ziua(j, 'a');
  assert.deepEqual([r.puncte, r.eu.puncte, j.puncte, m.joc.serie(j).zile, m.joc.serie(j).azi], [2, 2, 2, 1, true]); assert.deepEqual(j.istoric.map(x => [x.fel, x.titlu, x.puncte]), [['album', 'A doua piesă', 2]]);
  m.ziua(j); m.L.ecran(j); m.leaga(); m.L.ecran(j); assert.equal(j.puncte, 2); m.ziua(k, 'b'); assert.equal(k.puncte, 2, 'aceleași puncte pentru alte alegeri');
  for (let z = 1; z < 7; z++) { m.maine(); m.ziua(j, 'b'); } assert.equal(j.puncte, 8, '4 zile: 3 + 3 + 3 + 1 dueluri, deci cel mult 8 puncte'); assert.equal(m.joc.serie(j).record, 4);
});
test('duel: titlul nu pleacă înainte de vot, iar reîncărcarea nu schimbă perechea', () => {
  const m = motor(), j = m.om('18', null); assert.deepEqual([m.L.ecran(j).duel, m.L.ecran(j).grup], [null, null], 'întâi întrebarea');
  const e = m.L.grup(j, { raspuns: 'da' }), text = JSON.stringify(e); assert.ok(e.duel); for (const n of NUME) assert.ok(!text.includes(n), 'a scăpat titlul ' + n); for (const x of ['a', 'b']) assert.deepEqual(Object.keys(e.duel[x]).sort(), ['bpm', 'ritm', 'stil', 'sunet', 'ton'], 'nici culoarea nu pleacă');
  for (let i = 0; i < 20; i++) assert.deepEqual(m.L.ecran(j).duel, e.duel); m.leaga(); assert.deepEqual(m.L.ecran(j).duel, e.duel, 'și după repornire');
  const p = m.L.duel.a.piese[m.L.duel.S.oameni[j.id].deschis.ordine[0]], r = m.voteaza(j, 'a'); assert.equal(r.ales, p.nume, 'A e piesa care s-a auzit ca A'); assert.equal(e.duel.a.bpm, p.bpm); assert.equal(r.piesaMea, p.nume); assert.ok(!JSON.stringify(r.duel).includes('nume'));
  m.L.porneste({ a: 2, b: 3 }); for (let i = 0; i < 2; i++) { assert.ok(!/Doi|Trei/.test(JSON.stringify([m.L.sala(j), m.L.scena().runda])), 'nici în sală'); m.c.t += 8000; }
});
test('duel: sub 8 secunde e refuzat', () => {
  const m = motor(), j = m.om(), id = m.L.ecran(j).duel.id; m.c.t += 7900; refuz(() => m.L.alege(j, { duel: id, ales: 'a' }), 422, 'prea_repede'); assert.deepEqual(totaluri(m), [0, 0]); m.L.ecran(j); m.c.t += 100; const r = m.L.alege(j, { duel: id, ales: 'a' }); refuz(() => m.L.alege(j, { duel: r.duel.id, ales: 'a' }), 422, 'prea_repede');
  m.c.t += 9000; for (const ales of [undefined, 'c', '__proto__', 1]) refuz(() => m.L.alege(j, { duel: r.duel.id, ales }), 400, 'alegere'); for (const duel of [undefined, '1-99', 'toString', null]) refuz(() => m.L.alege(j, { duel, ales: 'a' }), 409, 'alt_duel');
});
test('duel: contul de copil e refuzat peste tot; un album plătit rămâne la 18 ani', () => {
  const m = motor(), c = m.om('copil', null), t = m.om('14'); assert.ok(m.L.ecran(t).duel); m.L.porneste({ a: 2, b: 3 }); m.c.t += 8000; const runda = m.L.sala().runda.id;
  for (const f of [() => m.L.ecran(c), () => m.L.grup(c, { raspuns: 'da' }), () => m.L.alege(c, { duel: '1-2', ales: 'a' }), () => m.L.salaAlege(c, { runda, ales: 'a' })]) refuz(f, 403, 'varsta'); assert.deepEqual([m.L.sala(c).runda.poate, m.L.sala(t).runda.poate, m.L.sala().runda.poate], [false, true, false]);
  const p = motor({ reclama: true }), j = p.om('18'); refuz(() => p.L.ecran(p.om('14', null)), 403, 'varsta'); p.ziua(j); assert.equal(j.puncte18, 2, 'punctele din reclamă nu se văd la 14–17');
});
test('duel: întrebarea de la început nu se mai schimbă după primul vot', () => {
  const m = motor(), j = m.om('18', 'da'); refuz(() => m.L.grup(j, { raspuns: 'poate' }), 400, 'raspuns'); m.L.grup(j, { raspuns: 'nu' }); m.voteaza(j); refuz(() => m.L.grup(j, { raspuns: 'da' }), 409, 'deja'); assert.deepEqual(m.L.raport().oameni, { da: 0, nu: 1, x: 0, toti: 1 });
});
test('duel: perechea cea mai puțin jucată întâi, iar A și B se schimbă între ele', () => {
  const m = motor(), prima = []; for (let i = 0; i < 100; i++) { const j = m.om(); prima.push(m.L.duel.S.oameni[j.id].deschis.ordine); m.voteaza(j); }
  for (const id of m.L.duel.perechi) assert.equal(m.L.duel.voturi(id), 10, 'fiecare pereche de 10 ori: ' + id); const b = prima.filter(([a, b]) => a > b).length; assert.ok(b > 20 && b < 80, `ordinea a fost răsturnată de ${b} ori din 100`);
});
test('duel: „câți au ales la fel” numără doar voturile dinaintea ta', () => {
  const m = motor({ piese: ALBUM.piese.slice(0, 3).map((p, i) => ({ ...p, ritm: ALBUM.piese[i + 3].ritm.concat(ALBUM.piese[i + 3].ritm) })) }), V = m.L.duel.S.voturi; assert.deepEqual(m.L.duel.perechi, ['1-2']); const pe = nume => { const j = m.om(), a = m.L.duel.nume(m.L.duel.S.oameni[j.id].deschis.ordine[0]) === nume; const r = m.voteaza(j, a ? 'a' : 'b'); assert.equal(r.ales, nume); return [r.laFel, r.din]; };
  assert.deepEqual(['Unu', 'Unu', 'Doi', 'Unu', 'Doi'].map(pe), [[0, 0], [1, 1], [0, 2], [2, 3], [1, 4]]); assert.deepEqual(V['1-2'].nu, [3, 2]);
});
test('duel: voturile rămân după „Pregătește scena” și după repornire; alte piese pornesc de la zero, cu o copie', () => {
  const m = motor(), j = m.om(); m.ziua(j); m.om('18', 'da'); m.voteaza(m.om('14', 'da')); m.L.porneste(); const v = () => structuredClone([m.L.duel.S.voturi, m.L.duel.S.participanti]), inainte = v(); assert.deepEqual(totaluri(m), [4, 2]);
  m.leaga(); assert.deepEqual(v(), inainte, 'repornire'); assert.equal(m.L.ecran(j).azi.gata, true); assert.ok(m.L.sala().runda, 'și duelul din sală merge mai departe');
  m.joc.pregatesteScena(); assert.deepEqual([m.L.sala().runda, Object.keys(m.L.duel.S.oameni).length], [null, 0], 'jucători noi'); assert.deepEqual(v(), inainte, 'voturile nopții rămân'); m.leaga(); assert.deepEqual(v(), inainte); m.voteaza(m.om()); assert.deepEqual(totaluri(m), [5, 3]);
  const s = motor(); s.ziua(s.om()); s.joc.pregatesteScena(); s.leaga(); assert.deepEqual([totaluri(s), Object.keys(s.L.duel.S.oameni).length], [[3, 1], 0], 'scena pregătită, apoi repornire pe loc');
  const inainte2 = v(), alta = ALBUM.piese.map((p, i) => (i === 3 ? { ...p, nume: 'Alta' } : p)); m.leaga({ piese: alta }); assert.deepEqual(totaluri(m), [0, 0]); m.voteaza(m.om('18', 'da')); m.leaga(); assert.deepEqual(v(), inainte2, 'albumul pus la loc își regăsește voturile'); m.voteaza(m.om()); m.leaga({ piese: alta }); assert.deepEqual(totaluri(m), [1, 1], 'și celălalt'); m.leaga(); assert.deepEqual(totaluri(m), [6, 4]);
  const er = console.error; console.error = () => {}; try { m.leaga({ piese: [] }); refuz(() => m.L.raport(), 503, 'duel'); m.leaga(); assert.deepEqual(totaluri(m), [6, 4], 'după un album stricat, voturile sunt la locul lor'); fs.writeFileSync(m.stare, '{"v":1,'); m.leaga(); } finally { console.error = er; } assert.deepEqual(totaluri(m), [0, 0]); assert.equal(fs.readFileSync(m.stare.replace('.json', '-rupt.json'), 'utf8'), '{"v":1,', 'fișierul rupt nu se pierde');
});
test('duel: „Șterge voturile” șterge tot, dar lasă o copie; apăsat iar, copia rămâne, iar punctele zilei nu se mai dau', () => {
  const m = motor(), j = m.om(); m.ziua(j); assert.equal(j.puncte, 2); m.L.reset(); m.c.t += 2000; m.L.reset(); assert.deepEqual(totaluri(m), [0, 0]); m.leaga(); assert.deepEqual(totaluri(m), [0, 0]); assert.equal(m.L.ecran(j).grup, null);
  const C = copii(m); assert.equal(C.length, 1); assert.equal(Object.keys(cititCopia(m, C[0]).voturi).length, 3); m.L.grup(j, { raspuns: 'nu' }); const r = m.ziua(j); assert.deepEqual([r.puncte, r.eu, j.puncte, totaluri(m)], [0, undefined, 2, [3, 1]]); m.maine(); m.ziua(j); assert.equal(j.puncte, 4);
});
test('duel: pe telefon nu ajunge nimic din care se ghicește titlul: nici numărul piesei, nici numele fișierului, nici ritmul lângă titlu', () => {
  const m = motor({ piese: ALBUM.piese.map(p => ({ ...p, sunet: `/nibiru/duel/sunet/${p.nume}.mp3` })) }), j = m.om(), e = m.L.ecran(j), text = JSON.stringify(e.duel); assert.match(e.duel.id, /^[A-Z0-9]{8}$/); for (const n of NUME) assert.ok(!text.includes(n), n);
  assert.match(e.duel.a.sunet, /^\/nibiru\/duel\/s\/[0-9a-f]{16}\.mp3$/); assert.equal(m.L.fisier(e.duel.a.sunet), `/nibiru/duel/sunet/${NUME[m.L.duel.S.oameni[j.id].deschis.ordine[0]]}.mp3`); assert.equal(m.L.fisier('/nibiru/duel/s/altceva.mp3'), undefined); m.L.porneste({ a: 2, b: 3 }); assert.ok(!/Doi|Trei/.test(JSON.stringify(m.L.scena())));
  for (const p of m.L.duel.album.publicAlbum().piese) assert.deepEqual(Object.keys(p).sort(), ['culori', 'nume']);
});

/* ---------- verdictul ---------- */
// voturi puse direct: castiguri = câte dueluri câștigă fiecare din cele 5 piese, la n dueluri pe pereche
function cuVoturi(m, grup, oameni, n, castiguri) { const D = m.L.duel; D.S.participanti[grup] = oameni; for (const id of D.perechi) { const [a, b] = id.split('-').map(Number), x = n / 2 + (castiguri[a - 1] - castiguri[b - 1]) / 5; assert.ok(Number.isInteger(x) && x >= 0 && x <= n); (D.S.voturi[id] ??= { da: [0, 0], nu: [0, 0], x: [0, 0] })[grup] = [x, n - x]; } }
test('verdictul: sub 20 de oameni nu iese, la 20 iese; aproape înseamnă egalitate', () => {
  const m = motor(), V = () => m.L.raport().verdict; assert.deepEqual(V(), { stare: 'putine', grup: 'nu', cati: 0, minim: 20 });
  cuVoturi(m, 'nu', 19, 60, [130, 110, 155, 120, 85]); assert.deepEqual(V(), { stare: 'putine', grup: 'nu', cati: 19, minim: 20 }); m.L.duel.S.participanti.nu = 20; assert.deepEqual(V(), { stare: 'clar', grup: 'nu', piesa: 'Trei', procent: 65 });
  const r = m.L.raport(); assert.deepEqual(r.piese.map(p => [p.nume, p.nu.castigate, p.nu.dueluri]), [['Trei', 155, 240], ['Unu', 130, 240], ['Patru', 120, 240], ['Doi', 110, 240], ['Cinci', 85, 240]]); assert.equal(r.dueluri, 600);
  cuVoturi(m, 'nu', 60, 60, [130, 110, 135, 120, 105]); assert.deepEqual(V(), { stare: 'egal', grup: 'nu', piese: ['Trei', 'Unu'] }); cuVoturi(m, 'nu', 60, 60, [120, 120, 120, 120, 120]); assert.equal(V().stare, 'egal'); for (const id of m.L.duel.perechi) m.L.duel.S.voturi[id].nu = [5, 0]; assert.equal(V().stare, 'clar', '20 de dueluri pe piesă ajung');
});
test('verdictul: contează cei care ascultă rar; dacă sunt puțini, toți la un loc', () => {
  const m = motor(); cuVoturi(m, 'da', 40, 40, [100, 80, 60, 80, 80]); let r = m.L.raport(); assert.deepEqual(r.verdict, { stare: 'clar', grup: 'toti', piesa: 'Unu', procent: 63 }); assert.equal(r.fanii.piesa, 'Unu');
  cuVoturi(m, 'nu', 60, 60, [130, 110, 155, 120, 85]); r = m.L.raport(); assert.deepEqual([r.verdict.grup, r.verdict.piesa, r.fanii.piesa, r.piese[0].nume], ['nu', 'Trei', 'Unu', 'Trei']); assert.deepEqual([r.oameni, r.dueluri], [{ da: 40, nu: 60, x: 0, toti: 100 }, 1000]);
  for (const p of r.piese) assert.deepEqual([p.toti.castigate, p.toti.dueluri], [p.nu.castigate + p.da.castigate, 400]);
});
test('verdictul: doar cu duelul din sală, nicio piesă nu iese prima pe album', () => { const m = motor(), O = Array.from({ length: 30 }, () => m.om()); m.L.porneste({ a: 2, b: 3 }); m.c.t += 8000; const runda = m.L.sala().runda.id; O.forEach(j => m.L.salaAlege(j, { runda, ales: 'a' })); assert.deepEqual(m.L.raport().verdict, { stare: 'putine', grup: 'nu', cati: 0, minim: 20, piesa: 'Unu' }); });

test('verdictul: un singur duel votat de toată sala nu face o piesă prima pe album', () => {
  const m = motor(), D = m.L.duel, V = () => m.L.raport(); cuVoturi(m, 'nu', 40, 12, [24, 24, 24, 24, 24]); assert.equal(V().verdict.stare, 'egal'); D.S.participanti.nu = 240; D.S.voturi['2-3'].nu = [6 + 60, 6 + 140]; // 200 de oameni în sală, 140 pentru Trei
  const r = V(); assert.deepEqual([r.piese[0].nume, r.piese[0].nu], ['Trei', { castigate: 164, dueluri: 248, procent: 66 }], 'cifrele rămân cele votate'); assert.equal(r.verdict.stare, 'egal', 'Trei a bătut-o doar pe Doi');
  for (const id of ['1-3', '3-4', '3-5']) D.S.voturi[id].nu = id === '1-3' ? [1, 11] : [11, 1]; D.S.voturi['2-3'].nu = [111, 101]; const t = V(); assert.deepEqual(t.piese.slice(0, 2).map(p => [p.nume, p.nu.procent]), [['Trei', 54], ['Doi', 52]]); assert.equal(t.verdict.stare, 'egal', 'nici invers: la 54 % și 52 % din dueluri nu anunțăm nimic');
});

/* ---------- duelul din sală ---------- */
test('sala: fazele vin din ceas, votul e deschis cât se aude B și încă 6 secunde', () => {
  const m = motor(), [j, k, l] = [m.om(), m.om('14', 'da'), m.om()], faza = () => m.L.sala(j).runda?.faza ?? null; assert.equal(faza(), null); const { runda } = m.L.porneste({ a: 3, b: 2 }), id = runda.id; assert.equal(m.joc.S.scena, 'duel', 'un singur buton schimbă și ecranul mare'); assert.equal(runda.seTerminaLa, m.c.t + 7000); refuz(() => m.L.porneste(), 409, 'in_curs');
  assert.equal(faza(), 'a'); refuz(() => m.L.salaAlege(j, { runda: id, ales: 'a' }), 409, 'inchisa'); m.c.t += 7000; assert.equal(faza(), 'b'); refuz(() => m.L.salaAlege(j, { runda: 'ALTA', ales: 'a' }), 409, 'inchisa'); assert.deepEqual(m.L.salaAlege(j, { runda: id, ales: 'a' }), { ales: 'a' }); refuz(() => m.L.salaAlege(j, { runda: id, ales: 'b' }), 409, 'deja');
  m.c.t += 7000; assert.equal(faza(), 'alegi'); m.L.salaAlege(k, { runda: id, ales: 'a' }); const s = m.L.sala(j).runda; assert.deepEqual([s.ales, s.voturi, s.rezultat, s.grup, m.L.sala().runda.ales], ['a', 2, null, 'nu', null], 'împărțirea nu se vede încă'); assert.equal(m.L.scena().clasament, null, 'nici din clasament, care ar crește pe loc');
  m.c.t += 6000; assert.equal(faza(), 'rezultat'); refuz(() => m.L.salaAlege(l, { runda: id, ales: 'b' }), 409, 'inchisa'); assert.deepEqual(m.L.sala().runda.rezultat, { a: { nume: 'Trei', voturi: 2 }, b: { nume: 'Doi', voturi: 0 }, castiga: 'a' }); assert.equal(m.L.scena().runda.a.bpm, ALBUM.piese[3].bpm); assert.deepEqual([m.L.scena().clasament.dueluri, 'sala' in m.L.scena().clasament, 'nr' in m.L.scena().clasament.piese[0]], [2, false, false]); m.c.t += 30_000; assert.equal(faza(), null);
  assert.deepEqual(m.L.duel.S.voturi['2-3'], { da: [0, 1], nu: [0, 1], x: [0, 0] }); m.L.porneste(); assert.ok(m.L.duel.S.sala.pereche !== '2-3', 'fără alegere, perechea cea mai puțin votată'); m.L.opreste(); assert.equal(faza(), null);
});
test('sala: votul nu se numără de două ori, nu aduce puncte și nu ia din duelurile de azi', () => {
  const m = motor(), j = m.om(), [a, b] = perechea(m, j).split('-').map(Number); m.voteaza(j); assert.deepEqual(totaluri(m), [1, 1]);
  m.L.porneste({ a, b }); m.c.t += 8000; m.L.salaAlege(j, { runda: m.L.sala().runda.id, ales: 'b' }); assert.equal(m.L.sala().runda.voturi, 1, 'în sală se numără'); assert.deepEqual(totaluri(m), [1, 1], 'în totaluri nu'); m.L.opreste();
  const k = m.om(), d = m.L.ecran(k).duel.id, [x, y] = perechea(m, k).split('-').map(Number); m.L.porneste({ a: x, b: y }); m.c.t += 8000; m.L.salaAlege(k, { runda: m.L.sala().runda.id, ales: 'a' }); assert.deepEqual(totaluri(m), [2, 2]); const e = m.L.ecran(k); assert.ok(e.duel.id !== d, 'perechea votată în sală nu mai vine pe telefon'); refuz(() => m.L.alege(k, { duel: d, ales: 'a' }), 409, 'alt_duel');
  assert.deepEqual([e.azi.facute, e.tot.facute, k.puncte, m.joc.serie(k).zile], [0, 1, 0, 0]);
});
test('sala: dacă ultima pereche rămasă pe azi s-a votat în sală, duelurile făcute pe telefon se plătesc, o singură dată', () => {
  const m = motor(), j = m.om(), sala = () => { const [a, b] = m.L.duel.ramase(m.L.duel.S.oameni[j.id])[0].split('-').map(Number); m.L.porneste({ a, b }); m.c.t += 8000; m.L.salaAlege(j, { runda: m.L.sala().runda.id, ales: 'a' }); m.L.opreste(); };
  m.ziua(j); m.maine(); m.ziua(j); sala(); sala(); m.maine(); assert.deepEqual([j.puncte, m.L.ecran(j).azi.total], [4, 2]); m.voteaza(j); assert.equal(j.puncte, 4); sala(); assert.deepEqual([j.puncte, m.L.ecran(j).azi.gata, m.joc.serie(j).zile], [6, true, 3]);
  m.L.porneste({ a: 1, b: 2 }); m.c.t += 8000; m.L.salaAlege(j, { runda: m.L.sala().runda.id, ales: 'a' }); assert.equal(j.puncte, 6);
});
test('sala: cine votează înainte să răspundă la întrebare e mutat apoi în grupul lui', () => {
  const m = motor(), j = m.om('18', null); m.L.porneste({ a: 2, b: 3 }); m.c.t += 8000; m.L.salaAlege(j, { runda: m.L.sala().runda.id, ales: 'a' }); assert.deepEqual([m.L.raport().oameni, m.L.duel.S.voturi['2-3'].x], [{ da: 0, nu: 0, x: 1, toti: 1 }, [1, 0]]);
  m.L.grup(j, { raspuns: 'nu' }); assert.deepEqual([m.L.raport().oameni, m.L.duel.S.voturi['2-3']], [{ da: 0, nu: 1, x: 0, toti: 1 }, { da: [0, 0], nu: [1, 0], x: [0, 0] }]); refuz(() => m.L.grup(j, { raspuns: 'da' }), 409, 'deja');
});
test('sala: duelul nu pornește peste runda cu întrebarea', () => { const m = motor(); m.joc.porneste(); refuz(() => m.L.porneste(), 409, 'runda'); m.joc.opreste(); m.L.porneste(); assert.ok(m.L.sala().runda); m.joc.porneste(); assert.equal(m.L.sala().runda, null, 'iar runda pornită peste duel îl oprește'); });

test('clanul: se vede doar dacă au votat doi și una e clar înainte', () => {
  const m = motor(), [a, b, c, d] = [1, 2, 3, 4].map(() => m.om()), clan = m.joc.echipajNou(a, { nume: 'Orbita' }); for (const x of [b, c, d]) m.joc.echipajIntra(x, { invitatie: m.joc.S.echipaje[a.echipaj].invitatie }); assert.ok(clan); const alege = (j, p) => Object.assign(m.L.duel.S.oameni[j.id].alese, p), C = () => m.L.ecran(a).clan;
  assert.equal(C(), null); alege(a, { '1-2': 2 }); assert.equal(C(), null); alege(b, { '1-3': 3 }); assert.equal(C(), null, 'unu la unu nu spune nimic'); alege(c, { '1-2': 2 }); assert.deepEqual(C(), { piesa: 'Doi', cati: 2, din: 3 });
  alege(a, { '2-3': 3 }); assert.equal(m.L.ecran(a).piesaMea, 'Trei', 'la egalitate, cea mai recentă');
});

test('album.json: un singur hit, cel puțin două piese la vot', () => {
  assert.ok(albumCurat(citeste('album.json')).piese.filter(p => p.hit).length === 1 && albumCurat(citeste('album.json')).duel, 'fișierul adevărat e bun'); const cu = f => { const a = structuredClone(ALBUM); f(a); return () => albumCurat(a); };
  assert.throws(cu(a => (a.piese[1].hit = true)), /hit/); assert.throws(cu(a => (a.piese = a.piese.slice(0, 2).map(p => ({ ...p, ritm: [...p.ritm, ...p.ritm, ...p.ritm] })))), /2 piese/); assert.throws(cu(a => delete a.duel.intrebare), /intrebare/); assert.throws(cu(a => (a.duel.sala = [0, 2])), /sala/); cu(a => (a.duel.sala = [2, 3]))(); assert.equal(cu(a => delete a.duel)().duel, null);
  const er = console.error; console.error = () => {}; const m = motor({ piese: [] }); console.error = er; for (const f of Object.values(m.L)) refuz(() => f({}), 503, 'duel'); assert.ok(new Duel({ album: { a: albumCurat(ALBUM) } }).perechi.length === 10);
});

/* ---------- prin HTTP, cu serverul adevărat ---------- */
test('rutele: telefonul, sala, scena și organizatorul cu PIN', async t => {
  const ceas = { plus: 0 }, s = await pornesteServer({ port: 0, dosarStare: dosar(), caleAlbum: PROBA, acum: () => Date.now() + ceas.plus }); t.after(() => s.inchide()); let cookie = '';
  const c = async (met, cale, corp, token) => { const r = await fetch(`http://127.0.0.1:${s.port}/api/${cale}`, { method: met, headers: { ...(corp && { 'content-type': 'application/json' }), ...(token && { authorization: 'Bearer ' + token }), cookie }, body: corp && JSON.stringify(corp) }); cookie ||= r.headers.get('set-cookie')?.split(';')[0] ?? ''; return { http: r.status, ...(await r.json()) }; };
  const tk = (await c('POST', 'intra', { varsta: '18' })).token; assert.equal((await c('GET', 'duel')).http, 401); assert.equal((await c('GET', 'duel', undefined, tk)).duel, null); let r = await c('POST', 'duel/grup', { raspuns: 'nu' }, tk); assert.equal(r.ok, true); r = { ...r, ...(await c('POST', 'duel/alege', { duel: r.duel.id, ales: 'a' }, tk)) }; assert.deepEqual([r.http, r.cod], [422, 'prea_repede']); ceas.plus += 9000; r = await c('POST', 'duel/alege', { duel: r.duel.id, ales: 'a' }, tk); assert.deepEqual([r.http, r.azi.facute, r.din], [200, 1, 0]);
  for (const [met, cale] of [['GET', 'raport'], ['POST', 'porneste'], ['POST', 'opreste'], ['POST', 'reset']]) assert.equal((await c(met, 'org/duel/' + cale, met === 'POST' ? {} : undefined)).http, 401, cale); await c('POST', 'org/intra', { pin: s.chei.pinOrganizator });
  const p = await c('POST', 'org/duel/porneste', { a: 2, b: 3 }); assert.deepEqual([p.ok, p.runda.faza], [true, 'a']); assert.equal((await c('GET', 'stare')).scena, 'duel'); ceas.plus += 8000; assert.deepEqual([(await c('GET', 'duel/sala')).runda.poate, (await c('GET', 'duel/sala', undefined, tk)).runda.poate], [false, true]);
  assert.deepEqual(await c('POST', 'duel/sala/alege', { runda: p.runda.id, ales: 'b' }, tk), { http: 200, ok: true, ales: 'b' }); { const { cifre } = await c('GET', 'stare'); assert.deepEqual([cifre.auJucat, cifre.auRevenit, cifre.dueluri], [1, 0, 1], 'duelul din sală intră în raport ca o rundă'); } let sc = await c('GET', 'duel/scena'); assert.ok(sc.runda.a.ritm && sc.clasament === null); ceas.plus += 13_000; sc = await c('GET', 'duel/scena'); assert.ok(sc.runda.rezultat && sc.clasament.piese.length === 5); assert.ok(!JSON.stringify(sc).includes('Nava '), 'nimic despre un om'); assert.deepEqual((await c('GET', 'org/duel/raport')).raport.oameni.toti, 1); assert.equal((await c('POST', 'org/duel/opreste', {})).ok, true); assert.equal((await c('GET', 'duel/sala')).runda, null); await c('POST', 'org/duel/reset', {}); assert.equal((await c('GET', 'org/duel/raport')).raport.dueluri, 0);
});
