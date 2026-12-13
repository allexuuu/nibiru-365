// Pornește serverul adevărat, cu date într-un folder temporar, și vorbește cu el prin HTTP. Rulare: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { pornesteServer } from '../server.mjs';
import { fisher, verdict, JOCURI } from '../lib/joc.mjs';
import { propuneCampanie } from '../lib/ai.mjs';
import { adresaReala } from '../lib/http.mjs';
import { orbitaCurat } from '../lib/orbita.mjs';

const RAD = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const facute = [], dosar = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'np-test-')); facute.push(d); return d; };
process.on('exit', () => facute.forEach(d => fs.rmSync(d, { recursive: true, force: true })));
const CAMPANIE = { titlu: 'Vineri pe Roată', slogan: 'Piesa urcă. Tu la fel.', artist: 'Minelli', piesa: 'Rampampam', sponsor: 'Coca-Cola', loc: 'Roata Panoramică', zi: 'vineri', ora: '17:00', misiune: 'Ghicește piesa, apoi vino.', premiu: 'O doză rece', stoc: 40, puncte: 50 };
const aiProba = async () => ({ ok: true, campanie: { ...CAMPANIE, varstaMin: 3, reclama: false }, schimbari: [], motiv: 'proba', sursa: 'api' });

function cerere(port, agent, metoda, cale, corp, h = {}) {
  return new Promise((da, nu) => {
    const b = corp === undefined ? null : Buffer.from(typeof corp === 'string' ? corp : JSON.stringify(corp));
    const r = http.request({ port, host: '127.0.0.1', method: metoda, path: cale, agent, headers: { ...(b ? { 'content-type': 'application/json', 'content-length': b.length } : {}), ...h } }, res => {
      const p = []; res.on('data', d => p.push(d)); res.on('end', () => { const t = Buffer.concat(p); let j = null; try { j = JSON.parse(t); } catch {} da({ http: res.statusCode, h: res.headers, corp: t, ...(j && typeof j === 'object' ? j : {}) }); });
    });
    r.on('error', nu); r.end(b);
  });
}
// o sală de probă: server nou, ceas pe care îl putem da înainte
async function sala(t, opt = {}) {
  const dir = opt.dosarStare ?? dosar(), ceas = { plus: opt.plus ?? 0 }, agent = new http.Agent({ keepAlive: true, maxSockets: 500 });
  const s = await pornesteServer({ port: 0, dosarStare: dir, acum: () => Date.now() + ceas.plus, ai: aiProba, ...opt });
  const c = (m, cale, corp, h) => cerere(s.port, agent, m, cale, corp, h);
  const X = {
    s, dir, ceas, c, inchide: async () => { agent.destroy(); await s.inchide(); },
    async intra(rol, pin) { const r = await c('POST', `/api/${rol}/intra`, { pin }); assert.equal(r.http, 200); return { cookie: r.h['set-cookie'][0].split(';')[0] }; },
    async jucator(varsta = '18', nava = 'sala') { const r = await c('POST', '/api/intra', { varsta, nava }); assert.equal(r.http, 200); const h = { authorization: 'Bearer ' + r.token }; return { id: r.eu.id, porecla: r.eu.porecla, get: cale => c('GET', cale, undefined, h), post: (cale, corp = {}) => c('POST', cale, corp, h) }; },
    org: (cale, corp = {}) => c('POST', '/api/org/' + cale, corp, X.hOrg), stand: cod => c('POST', '/api/stand/scaneaza', { cod }, X.hStand),
    corect: () => s.joc.S.runda.intrebare.corect, gresit: () => s.joc.S.runda.intrebare.variante.find(v => v.id !== s.joc.S.runda.intrebare.corect).id,
    async campanie() { const r = await X.org('campanie', { cerere: 'Coca-Cola plătește lansarea „Rampampam”, vineri la 17:00' }); assert.equal(r.http, 200); await X.org('campanie/aproba', { id: r.campanie.id }); return r.campanie; },
    // runda întreagă: alegeri = [[jucator, true|false]]; întoarce starea de la final
    async runda(alegeri, pronostic) {
      if (pronostic) await X.org('setari', { pronosticInSala: true });
      await X.org('runda/porneste'); const id = s.joc.S.runda.id;
      for (const [j, bine] of alegeri) assert.equal((await j.post('/api/raspuns', { runda: id, varianta: bine ? X.corect() : X.gresit() })).http, 200);
      ceas.plus += 20_100; await c('GET', '/api/stare');
      if (pronostic) for (const [j, v] of pronostic) assert.equal((await j.post('/api/pronostic', { runda: id, varianta: v })).http, 200);
      ceas.plus += 12_100; return c('GET', '/api/stare');
    }
  };
  X.hOrg = await X.intra('org', s.chei.pinOrganizator); X.hStand = await X.intra('stand', s.chei.pinStand);
  t?.after(X.inchide); return X;
}

test('drumul complet: cerere, aprobare, rundă, pronostic, bon, scanare, deja folosit, raport', async t => {
  const X = await sala(t);
  const p = await X.org('campanie', { cerere: 'Coca-Cola plătește lansarea' });
  assert.equal(p.campanie.stare, 'propusa'); assert.equal(p.campanie.reclama, true); assert.equal(p.campanie.varstaMin, 18); assert.equal(p.sursa, 'api');
  const j = await X.jucator('18', 'juriu'), k = await X.jucator('18', 'sala');
  assert.equal((await j.get('/api/bon')).cod, 'fara_bon');
  assert.equal((await X.org('campanie/aproba', { id: p.campanie.id })).campanie.stare, 'aprobata');

  await X.org('setari', { pronosticInSala: true }); await X.org('runda/porneste'); let s = await X.c('GET', '/api/stare');
  assert.equal(s.runda.faza, 'intrebare'); assert.equal(s.runda.rezultat, null); assert.equal(s.runda.intrebare.variante.length, 4);
  // răspunsul corect nu pleacă înainte de rezultat, nicăieri
  const fara = async loc => { for (const cale of ['/api/stare', '/api/eu', '/api/arena', '/api/premii']) assert.ok(!/"corect":("|true|false)/.test((await j.get(cale)).corp), `${cale} la ${loc}`); const o = (await X.c('GET', '/api/org/stare', undefined, X.hOrg)).corp.toString(); assert.ok(!/"corect":("|true|false)/.test(o) && !o.includes('sursa'), 'org la ' + loc); };
  await fara('întrebare');
  const r = await j.post('/api/raspuns', { runda: s.runda.id, varianta: X.corect() }); assert.equal(r.eu.raspuns.varianta, X.corect()); assert.equal(r.eu.stele, 0, 'stelele vin abia la rezultat');
  await k.post('/api/raspuns', { runda: s.runda.id, varianta: X.gresit() });
  X.ceas.plus += 20_100; s = await X.c('GET', '/api/stare'); assert.equal(s.runda.faza, 'pronostic'); assert.equal(s.runda.raspunsuri, 2); await fara('pronostic');
  assert.equal((await j.post('/api/pronostic', { runda: s.runda.id, varianta: 'mijloc' })).http, 200);
  X.ceas.plus += 12_100; s = await X.c('GET', '/api/stare');
  assert.deepEqual([s.runda.faza, s.runda.rezultat.procentCorect, s.runda.rezultat.pronosticCorect], ['rezultat', 50, 'mijloc']);
  let eu = (await j.get('/api/eu')).eu; assert.deepEqual(eu.ultimaRunda, { runda: s.runda.id, corect: true, pronosticCorect: true, stele: 110, multiplicator: 2 }); // (20 + 10 + 25) × 2
  assert.equal(eu.stele, 110 + 20, 'plus două misiuni a câte 10 stele'); assert.equal(eu.areBon, true);

  const bon = (await j.get('/api/bon')).bon; assert.match(bon.cod, /^[A-Z0-9]{4}-\d{6}$/); assert.match(bon.qr, /^<svg/); assert.equal(bon.tip, 'campanie'); assert.equal(bon.premiu, 'O doză rece');
  const v = await X.stand(bon.cod); assert.deepEqual([v.http, v.stare, v.porecla, v.steleInPlus, v.puncteInPlus], [200, 'valid', j.porecla, 55, 50]);
  const d = await X.stand(bon.cod); assert.equal(d.http, 409); assert.equal(d.cod, 'folosit'); assert.match(d.mesaj, /^Cod deja folosit la \d\d:\d\d\.$/); assert.ok(d.folositLa);
  eu = (await j.get('/api/eu')).eu; assert.equal(eu.ultimaRunda.multiplicator, 3); assert.equal(eu.ultimaRunda.stele, 165); assert.equal(eu.vizitat, true); assert.equal(eu.areBon, false);
  assert.ok((await j.get('/api/bon')).bon.folositLa);
  await j.post('/api/piesa/apasare'); await j.post('/api/piesa/apasare');
  s = await X.c('GET', '/api/stare?marca=1'); assert.deepEqual(s.cifre, { jucatori: 2, auJucat: 2, auRevenit: 0, vizite: 1, apasariPiesa: 1, respinse: 1 }); assert.equal(s.campanie.ramase, 39); assert.equal(s.ultimaVizita.porecla, j.porecla); assert.equal(s.nave[0].aterizata, true);
  const rap = await X.c('GET', '/api/org/raport', undefined, X.hOrg); assert.deepEqual(rap.pePiesa, { apasari: 1, dinCati: 2 }); assert.deepEqual(rap.peVizite.misiune, { oameni: 2, veniti: 1 }); assert.deepEqual(rap.peRunda.map(x => [x.nr, x.jucatori, x.reveniti]), [[1, 2, 0]]);
  assert.equal((await X.c('GET', '/api/stand/stare', undefined, X.hStand)).scanari.length, 2);
});

test('codul: bun și în fereastra dinainte, apoi expirat; inventat, inexistent', async t => {
  const X = await sala(t); await X.campanie(); const j = await X.jucator(); await X.runda([[j, true]]);
  const cod = (await j.get('/api/bon')).bon.cod;
  X.ceas.plus += 70_000; let r = await X.stand(cod); assert.deepEqual([r.http, r.cod], [410, 'expirat']);
  const alt = (await j.get('/api/bon')).bon.cod; assert.notEqual(alt, cod);
  r = await X.stand(alt.slice(0, 5) + String((+alt.slice(5) + 1) % 1e6).padStart(6, '0')); assert.equal(r.cod === 'inexistent' || r.cod === 'expirat', true);
  assert.equal((await X.stand('ZZZZ-123456')).cod, 'inexistent'); assert.equal((await X.stand('bună')).cod, 'inexistent'); assert.equal((await X.stand(undefined)).cod, 'inexistent');
  X.ceas.plus += 30_000; r = await X.stand(' ' + alt.toLowerCase().replace('-', ' ') + ' '); assert.equal(r.http, 200, 'codul de acum 30 de secunde, scris de mână');
  assert.equal((await X.c('GET', '/api/stare')).cifre.respinse, 5);
});

test('răspuns dublu, răspuns după termen, variantă inventată, scor fals', async t => {
  const X = await sala(t), j = await X.jucator(), k = await X.jucator(); await X.org('runda/porneste'); const runda = X.s.joc.S.runda.id;
  assert.equal((await j.post('/api/raspuns', { runda, varianta: 'z' })).http, 400);
  assert.equal((await j.post('/api/pronostic', { runda, varianta: 'multi' })).cod, 'termen');
  const r = await j.post('/api/raspuns', { runda, varianta: X.gresit(), corect: true, stele: 99999, scor: 99999, puncte: 99999, viteza: 10, eu: { stele: 5 }, __proto__: { stele: 5 } }); assert.equal(r.http, 200);
  const d = await j.post('/api/raspuns', { runda, varianta: X.corect() }); assert.deepEqual([d.http, d.cod], [409, 'deja']);
  X.ceas.plus += 20_100; const l = await k.post('/api/raspuns', { runda, varianta: 'a' }); assert.deepEqual([l.http, l.cod], [409, 'termen']);
  X.ceas.plus += 12_100; await X.c('GET', '/api/stare'); const eu = (await j.get('/api/eu')).eu;
  assert.equal(eu.ultimaRunda.stele, 0); assert.equal(eu.ultimaRunda.corect, false); assert.equal(eu.stele, 10, 'doar misiunea „joacă o rundă”'); assert.equal(eu.puncte, 25);
  assert.equal((await k.post('/api/raspuns', { runda: 'r99', varianta: 'a' })).cod, 'runda_veche');
});

test('1.000 de cumpărări simultane pe ultimul premiu: exact una reușește', async t => {
  const X = await sala(t), { joc } = X.s; joc.S.premii.roata = 1;
  const juc = Array.from({ length: 1000 }, () => { const { token, eu } = joc.intra({ varsta: '18' }); joc.S.jucatori[eu.id].puncte = 150; return { id: eu.id, h: { authorization: 'Bearer ' + token } }; });
  const r = await Promise.all(juc.map(x => X.c('POST', '/api/premii/cumpara', { id: 'roata' }, x.h)));
  const bune = r.filter(x => x.http === 200); assert.equal(bune.length, 1); assert.equal(r.filter(x => x.http === 409 && x.cod === 'stoc').length, 999);
  assert.equal(joc.S.premii.roata, 0); assert.equal(Object.values(joc.S.jucatori).filter(j => j.puncte === 0).length, 1); assert.equal(Object.values(joc.S.jucatori).filter(j => j.puncte === 150).length, 999); assert.equal(Object.keys(joc.S.bonuri).length, 1);
});

test('1.000 de scanări simultane ale aceluiași cod: exact una trece', async t => {
  const X = await sala(t); await X.campanie(); const j = await X.jucator(); await X.runda([[j, true]]); const cod = (await j.get('/api/bon')).bon.cod, inainte = (await j.get('/api/eu')).eu;
  const r = await Promise.all(Array.from({ length: 1000 }, () => X.stand(cod)));
  assert.equal(r.filter(x => x.http === 200).length, 1); assert.equal(r.filter(x => x.http === 409 && x.cod === 'folosit').length, 999);
  const s = await X.c('GET', '/api/stare?marca=1'); assert.equal(s.campanie.ramase, 39); assert.equal(s.cifre.vizite, 1); assert.equal((await j.get('/api/eu')).eu.puncte, inainte.puncte + 50);
});

test('stocul campaniei nu trece de zero', async t => {
  const X = await sala(t); const c = await X.campanie(); await X.org('campanie/editeaza', { id: c.id, campuri: { stoc: 1 } });
  const a = await X.jucator(), b = await X.jucator(); await X.runda([[a, true], [b, true]]);
  const ca = (await a.get('/api/bon')).bon.cod, cb = (await b.get('/api/bon')).bon.cod;
  assert.equal((await X.stand(ca)).http, 200); const r = await X.stand(cb); assert.deepEqual([r.http, r.cod], [409, 'stoc']); assert.equal((await b.get('/api/eu')).eu.areBon, false);
});

test('vârste: 14 și copil nu primesc bon de campanie și nu văd sponsorul', async t => {
  const X = await sala(t); await X.campanie(); const a = await X.jucator('14'), c = await X.jucator('copil'), m = await X.jucator('18');
  assert.equal((await X.c('POST', '/api/intra', { varsta: '99' })).http, 400); assert.equal((await X.c('POST', '/api/intra', {})).http, 400);
  await X.runda([[a, true], [c, true], [m, true]]);
  for (const j of [a, c]) { const eu = (await j.get('/api/eu')).eu, st = await j.get('/api/stare'); assert.equal(eu.vedeSponsor, false); assert.equal(eu.areBon, false); assert.equal((await j.get('/api/bon')).http, 404); assert.ok(!/Coca|doză/.test(st.corp.toString() + (await j.get('/api/arena')).corp)); assert.equal(st.campanie.reclama, false); assert.equal(st.campanie.piesa, 'Rampampam'); }
  assert.match((await m.get('/api/stare')).campanie.sponsor, /Coca-Cola/);
  const ar = await c.get('/api/arena'); assert.deepEqual([ar.pronosticuri, ar.liga, ar.misiuni.every(x => x.puncte === 0)], [[], null, true]); assert.deepEqual((await c.get('/api/premii')).premii, []);
  for (const [cale, corp] of [['/api/arena/pronostic', { id: 'bg27-gen', varianta: 'pop' }], ['/api/premii/cumpara', { id: 'reducere' }], ['/api/echipaj', { nume: 'Copiii' }], ['/api/pronostic', { runda: 'r1', varianta: 'multi' }]]) assert.deepEqual([cale, (await c.post(cale, corp)).http], [cale, 403]);
  X.s.joc.S.jucatori[a.id].puncte = 600; assert.equal((await a.post('/api/premii/cumpara', { id: 'jucarie' })).http, 403); assert.ok(!(await a.get('/api/premii')).premii.some(p => p.id === 'jucarie'));
  const pr = await a.post('/api/premii/cumpara', { id: 'roata' }); assert.equal(pr.puncte, 450); assert.equal((await a.get('/api/bon')).bon.tip, 'premiu');
  assert.equal((await a.post('/api/premii/cumpara', { id: 'roata' })).cod, 'ai_deja');
  // comutatorul: bonul de campanie dispare la 14 și codul lui nu mai trece la stand
  const cod = (await m.get('/api/bon')).bon.cod; assert.equal((await m.post('/api/varsta', { varsta: '14' })).eu.areBon, false); assert.equal((await X.stand(cod)).cod, 'inexistent');
  assert.equal((await m.post('/api/varsta', { varsta: '18' })).eu.areBon, true); assert.equal((await X.stand(cod)).http, 200);
});

test('greșeala nu scade nimic: nici stele, nici puncte', async t => {
  const X = await sala(t), j = await X.jucator(); await X.campanie(); let v = { stele: 0, puncte: 0 };
  const nuScade = async () => { const eu = (await j.get('/api/eu')).eu; assert.ok(eu.stele >= v.stele && eu.puncte >= v.puncte && eu.steleSaptamana >= 0, JSON.stringify([v, eu])); v = eu; };
  for (const bine of [true, false, false, true, false]) { await X.runda([[j, bine]], [[j, bine ? 'putini' : 'multi']]); await nuScade(); } // pronosticul e mereu greșit
  const s = (await j.get('/api/arena')).semnal, q = X.s.joc.semnalulZilei().q; assert.equal(s.corect, null);
  const r = await j.post('/api/arena/semnal', { varianta: q.variante.find(x => x.id !== q.corect).id }); assert.deepEqual([r.aiGhicit, r.stele, r.corect], [false, 0, q.corect]); await nuScade();
  assert.equal((await j.post('/api/arena/semnal', { varianta: q.corect })).cod, 'deja');
  await j.post('/api/arena/pronostic', { id: 'bg27-gen', varianta: 'pop' }); await X.org('piata', { id: 'bg27-gen', rezultat: 'house' }); await nuScade();
  await X.stand('AAAA-000000'); await nuScade();
  const fara = await X.jucator(); const c = await fara.post('/api/premii/cumpara', { id: 'roata' }); assert.deepEqual([c.http, c.cod], [409, 'puncte']);
});

test('multiplicatorul: ×2 la două treimi, ×3 la stand, niciodată împreună; echipajul bate nava', async t => {
  const X = await sala(t); await X.campanie(); const [a, b, c, d, e] = await Promise.all(Array.from({ length: 5 }, () => X.jucator()));
  await X.runda([[a, true], [b, true]]); let s = await X.c('GET', '/api/stare'); assert.equal((await a.get('/api/eu')).eu.ultimaRunda.multiplicator, 1); assert.equal(s.nave[1].multiplicator, 1);
  const ec = (await a.post('/api/echipaj', { nume: 'Doi <b>fani</b>' })).echipaj; assert.ok(!/[<>]/.test(ec.nume)); assert.equal((await b.post('/api/echipaj/intra', { invitatie: ec.invitatie.toLowerCase() })).echipaj.membri.length, 2);
  await X.runda([[a, true], [c, true]]); assert.equal((await a.get('/api/eu')).eu.ultimaRunda.multiplicator, 1, 'un membru din doi nu ajunge');
  await X.runda([[a, true], [b, true], [c, true]]); let eu = (await a.get('/api/eu')).eu; assert.deepEqual([eu.ultimaRunda.multiplicator, eu.ultimaRunda.stele], [2, 60]); assert.equal((await c.get('/api/eu')).eu.ultimaRunda.multiplicator, 1);
  const inainte = eu.stele; await X.stand((await a.get('/api/bon')).bon.cod); eu = (await a.get('/api/eu')).eu; assert.deepEqual([eu.ultimaRunda.multiplicator, eu.ultimaRunda.stele], [3, 90]); assert.ok(eu.stele >= inainte + 30);
  await X.runda([[a, true], [b, true], [c, true], [d, true]]); assert.equal((await c.get('/api/eu')).eu.ultimaRunda.multiplicator, 2, 'patru din cinci');
  assert.equal((await e.get('/api/eu')).eu.ultimaRunda, null);
});

test('clanul: 2–20 de membri, 14–17 doar cu 14–17', async t => {
  const X = await sala(t), a = await X.jucator('14'), m = await X.jucator('18'); const e = (await a.post('/api/echipaj', { nume: 'Zmeii' })).echipaj;
  assert.equal((await m.post('/api/echipaj/intra', { invitatie: e.invitatie })).http, 403); assert.equal((await a.post('/api/echipaj', { nume: 'Alt' })).cod, 'are_echipaj'); assert.equal((await m.post('/api/echipaj', { nume: ' ' })).http, 400); assert.equal((await m.post('/api/echipaj/intra', { invitatie: 'XXXXX' })).http, 404);
  for (let i = 0; i < 19; i++) assert.equal((await (await X.jucator('14')).post('/api/echipaj/intra', { invitatie: e.invitatie })).http, 200);
  const plin = await (await X.jucator('14')).post('/api/echipaj/intra', { invitatie: e.invitatie }); assert.equal(plin.cod, 'plin'); assert.match(plin.mesaj, /Clanul.*20/);
  await X.org('exemple', { pornit: true }); const l = (await a.get('/api/arena')).liga; assert.equal(l.echipe.filter(x => x.exemplu).length, 12); assert.equal(l.echipe.filter(x => x.eu).length, 1); assert.ok(l.seInchideLa > Date.now());
  await a.post('/api/varsta', { varsta: '18' }); assert.equal((await a.get('/api/eu')).eu.echipaj, null);
  await a.post('/api/varsta', { varsta: '14' }); assert.equal((await a.get('/api/eu')).eu.echipaj.nume, 'Zmeii', 'înapoi la 14 ani, își regăsește clanul');
});

test('cele 4 misiuni ajung pentru un premiu', async t => {
  const X = await sala(t); await X.campanie(); const j = await X.jucator(); await X.runda([[j, false]]); await j.post('/api/arena/semnal', { varianta: 'a' }); await j.post('/api/arena/pronostic', { id: 'bg27-gen', varianta: 'pop' });
  assert.equal((await j.get('/api/arena')).etape.facute, 3); await X.stand((await j.get('/api/bon')).bon.cod); const eu = (await j.get('/api/eu')).eu; assert.deepEqual([eu.puncte, eu.etape.facute], [175, 4]);
  const r = await j.post('/api/premii/cumpara', { id: 'roata' }); assert.equal(r.puncte, 25); const b = (await j.get('/api/bon?id=' + r.bon.id)).bon; assert.equal(b.premiu, 'Tură cu roata'); assert.equal((await X.stand(b.cod)).http, 200); assert.equal((await X.stand(b.cod)).cod, 'folosit');
});

test('pronosticuri: se schimbă până la închidere, se rezolvă o singură dată', async t => {
  const X = await sala(t), j = await X.jucator(), k = await X.jucator(), id = 'nibiru27-vizitatori'; await j.post('/api/arena/pronostic', { id, varianta: 'sub' }); await j.post('/api/arena/pronostic', { id, varianta: 'peste' }); await k.post('/api/arena/pronostic', { id, varianta: 'sub' });
  const a = (await j.get('/api/eu')).eu.stele, b = (await k.get('/api/eu')).eu.stele; assert.equal((await X.org('piata', { id, rezultat: 'peste' })).ghicit, 1); assert.equal((await X.org('piata', { id, rezultat: 'sub' })).http, 409);
  assert.equal((await j.get('/api/eu')).eu.stele, a + 25); assert.equal((await k.get('/api/eu')).eu.stele, b); assert.equal((await k.post('/api/arena/pronostic', { id, varianta: 'peste' })).cod, 'inchis');
  assert.equal((await k.post('/api/arena/pronostic', { id: 'nibiru26-vizitatori', varianta: 'sub' })).cod, 'inchis'); X.ceas.plus += 300 * 864e5; assert.equal((await k.post('/api/arena/pronostic', { id: 'bg27-gen', varianta: 'pop' })).cod, 'inchis');
});

test('repornire obișnuită: totul e la loc, și runda merge mai departe', async t => {
  const X = await sala(null); await X.campanie(); const j = await X.jucator('18', 'juriu'); await X.runda([[j, true]]); const cod = (await j.get('/api/bon')).bon.cod; await X.org('runda/porneste'); await j.post('/api/raspuns', { runda: 'r2', varianta: 'a' });
  const s1 = await X.c('GET', '/api/stare'), eu1 = (await j.get('/api/eu')).eu, plus = X.ceas.plus; await X.inchide();
  const Y = await sala(t, { dosarStare: X.dir, plus });
  const s2 = await Y.c('GET', '/api/stare'); for (const k of ['sesiune', 'campanie', 'runda', 'nave', 'cifre']) assert.deepEqual(s2[k], s1[k], k);
  assert.equal(Y.s.joc.S.jucatori[j.id].stele, eu1.stele); assert.equal((await Y.stand(cod)).http, 200, 'codul de dinainte de repornire');
});

test('oprire bruscă (kill -9): nu se pierde nimic și PIN-ul rămâne', async t => {
  const NP_DATE = dosar(), PORT = 8801 + Math.floor(Math.random() * 400) + 100, agent = new http.Agent();
  const porneste = () => new Promise((da, nu) => { const p = spawn(process.execPath, ['server.mjs'], { cwd: RAD, env: { ...process.env, NP_DATE, PORT } }); let o = ''; p.stdout.on('data', d => { if ((o += d).includes('Starea:')) da({ p, o }); }); p.stderr.on('data', d => (o += d)); p.on('exit', () => nu(new Error(o))); });
  const c = (m, cale, corp, h) => cerere(PORT, agent, m, cale, corp, h); let { p, o } = await porneste(); t.after(() => p.kill('SIGKILL'));
  const pin = /organizator\s+PIN (\d{6})/.exec(o)[1], h = { cookie: (await c('POST', '/api/org/intra', { pin })).h['set-cookie'][0].split(';')[0] };
  const j = await c('POST', '/api/intra', { varsta: '18', nava: 'juriu' }), hj = { authorization: 'Bearer ' + j.token }; await c('POST', '/api/org/runda/porneste', {}, h); await c('POST', '/api/raspuns', { runda: 'r1', varianta: 'b' }, hj);
  const mort = new Promise(g => p.once('exit', g)); p.kill('SIGKILL'); await mort;
  fs.appendFileSync(path.join(NP_DATE, 'registru.jsonl'), '{"n":999,"ta'); // rând tăiat la jumătate
  ({ p, o } = await porneste()); assert.equal(/organizator\s+PIN (\d{6})/.exec(o)[1], pin);
  const eu = await c('GET', '/api/eu', undefined, hj); assert.deepEqual(eu.eu.raspuns, { runda: 'r1', varianta: 'b' }); const s = await c('GET', '/api/stare'); assert.equal(s.runda.id, 'r1'); assert.equal(s.cifre.auJucat, 1);
  assert.equal((await c('GET', '/api/org/stare', undefined, h)).http, 200, 'organizatorul rămâne intrat'); agent.destroy();
});

test('scena nouă: jucători goi, campania rămâne doar la cerere, cifrele vechi se păstrează în raport', async t => {
  const X = await sala(t); await X.campanie(); const j = await X.jucator(); await X.runda([[j, true]]); const cod = (await j.get('/api/bon')).bon.cod, s1 = await X.c('GET', '/api/stare');
  await X.org('pregateste-scena', { pastreaza: true }); let s = await X.c('GET', '/api/stare?marca=1'); assert.notEqual(s.sesiune, s1.sesiune); assert.equal(s.cifre.jucatori, 0); assert.deepEqual([s.campanie.stare, s.campanie.ramase], ['aprobata', 40]);
  const e = await j.get('/api/eu'); assert.deepEqual([e.http, e.cod], [401, 'jucator_necunoscut']); assert.equal((await X.stand(cod)).cod, 'inexistent'); assert.equal((await X.c('GET', '/api/org/raport', undefined, X.hOrg)).anterioare[0].cifre.auJucat, 1);
  await X.org('pregateste-scena'); s = await X.c('GET', '/api/stare'); assert.equal(s.campanie, null);
  // testul cu două grupuri și echipele de exemplu nu ajung pe scenă; cifrele de dinainte rămân oricât de des apăsăm
  await X.org('setari', { experiment: true }); await X.org('exemple', { pornit: true }); for (let i = 0; i < 8; i++) await X.org('pregateste-scena');
  const r = await X.c('GET', '/api/org/raport', undefined, X.hOrg), st = await X.c('GET', '/api/org/stare', undefined, X.hOrg); assert.deepEqual([st.setari.experiment, st.setari.exemple], [false, false]); assert.equal(r.anterioare[0].cifre.auJucat, 1);
});

test('organizatorul: trece manual, oprește, o singură rundă odată; condiția păstrează campania aprobată activă', async t => {
  const X = await sala(t); await X.campanie(); await X.org('runda/porneste', { intrebareId: 'poem' }); assert.equal((await X.org('runda/porneste')).http, 409); assert.equal((await X.org('runda/porneste', { intrebareId: 'nu' })).http, 409);
  await X.org('runda/urmatoarea'); assert.equal(X.s.joc.S.runda.faza, 'intrebare', 'apăsarea dublă nu sare peste o fază'); X.ceas.plus += 1000; assert.equal((await X.org('runda/urmatoarea')).stare.runda.faza, 'rezultat'); await X.org('runda/opreste'); assert.equal((await X.c('GET', '/api/stare')).runda.faza, 'lobby');
  const j = await X.jucator(); await X.runda([[j, true]]); const r = await X.org('campanie', { conditie: 'acum plouă' }); assert.equal(r.campanie.id, 'c1'); assert.equal(r.campanie.stare, 'propusa'); assert.equal(r.inainte.stare, 'aprobata'); assert.equal((await j.get('/api/bon')).http, 200, 'bonul merge până aprobăm varianta nouă');
  await X.org('campanie/inchide', { id: 'c1' }); assert.equal((await j.get('/api/bon')).http, 404); assert.equal((await X.org('campanie/aproba', { id: 'c1' })).http, 409);
});

test('marca: fără vârstă nu pleacă de pe server; varianta aprobată rămâne valabilă cât se scrie alta', async t => {
  const X = await sala(t, { ai: async d => ({ ok: true, sursa: 'api', campanie: { ...CAMPANIE, ...(d.conditie && { loc: 'Muzeul Planetelor', ploaie: true }) }, schimbari: d.conditie ? ['Locul: Roata Panoramică → Muzeul Planetelor.'] : [], motiv: 'Acolo e acoperit.' }) });
  await X.campanie(); await X.org('campanie', { cerere: 'x', conditie: 'acum plouă', campanieId: 'c1' });
  const gol = await X.c('GET', '/api/stare'); assert.ok(!/Coca|doză|acoperit|Muzeul/.test(gol.corp.toString().replace(/"loc":"[^"]*"/g, ''))); assert.equal(gol.campanie.reclama, false); assert.deepEqual(gol.campanie.schimbari, []);
  const scena = await X.c('GET', '/api/stare?marca=1'); assert.equal(scena.campanie.stare, 'propusa'); assert.equal(scena.campanie.inainte.loc, 'Roata Panoramică'); assert.deepEqual([scena.campanie.motiv, scena.campanie.conditie, scena.campanie.schimbari.length], ['Acolo e acoperit.', 'acum plouă', 1]);
  assert.deepEqual([scena.aprobata.stare, scena.aprobata.loc, scena.campanie.loc], ['aprobata', 'Roata Panoramică', 'Muzeul Planetelor']);
  await X.org('campanie/aproba', { id: 'c1' }); const dupa = await X.c('GET', '/api/stare?marca=1'); assert.equal(dupa.aprobata.loc, 'Muzeul Planetelor'); assert.equal(dupa.campanie.inainte, undefined);
});

test('întrebarea următoare: alta de fiecare dată și niciodată cu răspunsul scris în campanie', async t => {
  const X = await sala(t), urm = async () => (await X.c('GET', '/api/org/stare', undefined, X.hOrg)).urmatoarea; assert.equal(await urm(), 'rampampam');
  await X.campanie(); assert.equal(await urm(), 'llamame', 'campania spune Minelli, deci „Cine cântă Rampampam?” ar fi prea ușoară');
  const vazute = new Set(); for (let i = 0; i < 10; i++) { const q = await urm(); assert.ok(!vazute.has(q)); vazute.add(q); await X.org('runda/porneste', { intrebareId: q }); await X.org('runda/opreste'); }
  assert.equal(vazute.size, 10); await X.org('runda/porneste'); assert.deepEqual(X.s.joc.S.folosite, ['llamame'], 'după toate zece, o luăm de la capăt');
});

test('AI: limitele le pune codul; fără AI sau cu AI stricat iese campania de rezervă; refuzul ajunge la om', async t => {
  let ai = async () => ({ ok: true, sursa: 'claude', campanie: { ...CAMPANIE, titlu: '<img src=x onerror=alert(1)>' + 'x'.repeat(200), stoc: 1e9, puncte: -5, ora: '99:99', reclama: false, varstaMin: 0, stare: 'aprobata', id: 'cX', linkPiesa: 'javascript:alert(1)' } });
  const X = await sala(t, { ai: x => ai(x) }); let r = await X.org('campanie', { cerere: 'x' }); const c = r.campanie; assert.ok(!/[<>]/.test(c.titlu) && c.titlu.length <= 60); assert.deepEqual([c.stoc, c.puncte, c.ora, c.reclama, c.varstaMin, c.stare, c.id, c.linkPiesa, c.rezerva], [500, 10, '17:00', true, 18, 'propusa', 'c1', '', false]);
  const e = await X.org('campanie/editeaza', { id: 'c1', campuri: { reclama: false, varstaMin: 3, titlu: 'Titlu nou', stare: 'aprobata', stoc: 12 } }); assert.deepEqual([e.campanie.reclama, e.campanie.varstaMin, e.campanie.titlu, e.campanie.stare, e.campanie.stoc, e.campanie.slogan], [true, 18, 'Titlu nou', 'propusa', 12, CAMPANIE.slogan]);
  ai = async () => { throw new Error('picat'); }; r = await X.org('campanie', { cerere: 'x' }); assert.deepEqual([r.http, r.sursa, r.campanie.rezerva, r.campanie.textAI], [200, 'rezerva', true, false]); r = await X.org('campanie', { conditie: 'acum plouă, am jumătate din buget' }); assert.deepEqual([r.campanie.loc, r.campanie.stoc, r.schimbari.length], ['Muzeul Planetelor', 20, 2]);
  ai = async () => ({ ok: false, cod: 'refuzat', mesaj: 'Nu facem campanii pentru alcool.' }); r = await X.org('campanie', { cerere: 'bere' }); assert.deepEqual([r.http, r.cod], [422, 'refuzat']); assert.equal((await X.org('campanie', {})).http, 400);
});

test('experiment: jumătate din oameni sunt martori, iar vizitele lor se numără la fel', async t => {
  const X = await sala(t); await X.campanie(); await X.org('setari', { experiment: true, linkPiesa: 'https://open.spotify.com/track/x', adresa: 'https://nibiru.exemplu.ro/' }); const l = await Promise.all(Array.from({ length: 60 }, () => X.jucator())), g = await Promise.all(l.map(async j => (await j.get('/api/eu')).eu.grup));
  const m = g.filter(x => x === 'martor').length; assert.ok(m > 10 && m < 50, 'martori: ' + m); const j = l[g.indexOf('martor')], k = l[g.indexOf('misiune')]; assert.ok(!(await j.get('/api/arena')).misiuni.some(x => x.id === 'vizita'));
  await X.runda([[j, true], [k, true]]); await X.stand((await j.get('/api/bon')).bon.cod); const r = await X.c('GET', '/api/org/raport', undefined, X.hOrg); assert.deepEqual(r.peVizite, { misiune: { oameni: 1, veniti: 0 }, martor: { oameni: 1, veniti: 1 } });
  assert.equal((await j.post('/api/piesa/apasare')).link, 'https://open.spotify.com/track/x'); assert.equal((await X.c('GET', '/api/stare')).adresa, 'https://nibiru.exemplu.ro');
});

test('siguranță: PIN, cookie, limite, antete, fișiere', async t => {
  const X = await sala(t), { c, s } = X; assert.notEqual(s.chei.pinOrganizator, s.chei.pinStand);
  for (const [m, cale] of [['GET', '/api/org/stare'], ['GET', '/api/org/raport'], ['POST', '/api/org/runda/porneste'], ['POST', '/api/stand/scaneaza'], ['GET', '/api/stand/stare']]) assert.equal((await c(m, cale, m === 'POST' ? {} : undefined)).http, 401, cale);
  assert.equal((await c('POST', '/api/org/runda/porneste', {}, X.hStand)).http, 401, 'standul nu e organizator'); assert.equal((await c('GET', '/api/org/stare', undefined, { cookie: 'np_org=99999999999.aaaa' })).http, 401);
  const k = (await c('POST', '/api/org/intra', { pin: s.chei.pinOrganizator }, { 'x-forwarded-proto': 'https' })).h['set-cookie'][0]; assert.match(k, /HttpOnly; SameSite=Lax/); assert.match(k, /Secure/);
  let ult; for (let i = 0; i < 14; i++) ult = await c('POST', '/api/org/intra', { pin: '00000' + i }); assert.equal(ult.http, 429); assert.equal((await c('POST', '/api/org/runda/porneste', {}, X.hOrg)).http, 200, 'cine e deja intrat nu e blocat');
  assert.equal((await c('POST', '/api/intra', 'x'.repeat(11_000))).http, 413); assert.equal((await c('POST', '/api/intra', undefined, { 'transfer-encoding': 'chunked' })).http, 400); assert.equal((await c('POST', '/api/intra', '{rau')).http, 400); assert.equal((await c('POST', '/api/intra', '[1]')).http, 400); assert.equal((await c('POST', '/api/intra', { varsta: '18' }, { 'content-type': 'text/plain' })).http, 415);
  const mare = await new Promise((da, nu) => { const r = http.request({ port: s.port, method: 'POST', path: '/api/intra', headers: { 'content-type': 'application/json', 'transfer-encoding': 'chunked' } }, x => { x.resume(); da(x.statusCode); }); r.on('error', nu); r.write('{"a":"' + 'x'.repeat(12_000)); r.end('"}'); }); assert.equal(mare, 413, 'fără content-length');
  assert.equal((await c('POST', '/api/intra', { varsta: '18' }, { 'sec-fetch-site': 'cross-site' })).http, 403); assert.equal((await c('GET', '/api/intra')).http, 405); assert.equal((await c('GET', '/api/nimic')).http, 404);
  const j = await X.jucator(), val = await Promise.all(Array.from({ length: 80 }, () => j.get('/api/eu'))); assert.ok(val.filter(x => x.http === 429).length >= 30, 'limita pe jucător'); assert.equal((await (await X.jucator()).get('/api/eu')).http, 200, 'vecinul nu e atins');
  for (const cale of ['/../server.mjs', '/ui/..%2f..%2fserver.mjs', '/%2e%2e/date/cheie.json', '/ui/%5c..%5c..%5cserver.mjs', '/date/cheie.json', '/ui/', '/audio/', '/.gitignore', '/ui%00.css', '/%zz']) { const r = await c('GET', cale); assert.ok([404, 400].includes(r.http), `${cale} ${r.http}`); assert.ok(!/secret/.test(r.corp.toString())); }
  const st = await c('GET', '/stand'); assert.match(st.h['permissions-policy'], /camera=\(self\)/); assert.match((await c('GET', '/ui/ui.css')).h['permissions-policy'], /camera=\(\)/); const n = await c('HEAD', '/nibiru/'); assert.match(n.h['content-security-policy'], /wasm-unsafe-eval/); assert.match(n.h['content-security-policy'], /frame-src 'self'/);
  const css = await c('GET', '/ui/ui.css', undefined, { 'accept-encoding': 'gzip' }); assert.deepEqual([css.h['content-encoding'], css.h['content-type'], css.h['x-content-type-options']], ['gzip', 'text/css; charset=utf-8', 'nosniff']); assert.equal((await c('GET', '/ui/ui.css', undefined, { 'accept-encoding': 'gzip', 'if-none-match': css.h.etag })).http, 304);
  const poza = await c('GET', '/nibiru/icon-180.png', undefined, { range: 'bytes=0-99' }); assert.deepEqual([poza.http, poza.corp.length, poza.h['content-type']], [206, 100, 'image/png']); assert.equal((await c('GET', '/')).h.location, '/nibiru/');
  assert.equal(adresaReala('::ffff:127.0.0.1', { 'cf-connecting-ip': '5.2.3.4' }), '5.2.3.4'); assert.equal(adresaReala('192.168.1.9', { 'cf-connecting-ip': '5.2.3.4' }), '192.168.1.9'); assert.equal(adresaReala('127.0.0.1', { 'cf-connecting-ip': 'fals' }), '127.0.0.1');
  const disc = fs.readFileSync(path.join(X.dir, 'registru.jsonl'), 'utf8'); const { token } = await c('POST', '/api/intra', { varsta: '18' }); assert.ok(token.length >= 32); assert.ok(!disc.includes(token) && !fs.readFileSync(path.join(X.dir, 'registru.jsonl'), 'utf8').includes(token), 'cheia jucătorului nu stă pe disc');
});

test('300 de telefoane pe flux: cel mult 4 trimiteri pe secundă, aceeași stare la toți', async t => {
  const X = await sala(t), primite = Array.from({ length: 300 }, () => []), cereri = [];
  await Promise.all(primite.map(l => new Promise((da, nu) => { const r = http.get({ port: X.s.port, path: '/api/flux', agent: false }, res => { assert.match(res.headers['content-type'], /event-stream/); let b = ''; res.setEncoding('utf8'); res.on('data', d => { b += d; let i; while ((i = b.indexOf('\n\n')) >= 0) { const m = b.slice(0, i); b = b.slice(i + 2); if (m.startsWith('data: ')) { l.push(JSON.parse(m.slice(6))); if (l.length === 1) da(); } } }); res.on('error', () => {}); }); r.on('error', e => (l.length ? 0 : nu(e))); cereri.push(r); })));
  assert.equal(primite[7][0].runda.faza, 'lobby'); await X.org('runda/porneste'); const juc = Array.from({ length: 300 }, () => X.s.joc.intra({ varsta: '18' })), id = X.s.joc.S.runda.id, t0 = Date.now(), n0 = X.s.flux.trimiteri;
  await Promise.all(juc.map(async (x, i) => { await new Promise(g => setTimeout(g, i * 6)); assert.equal((await X.c('POST', '/api/raspuns', { runda: id, varianta: 'a' }, { authorization: 'Bearer ' + x.token })).http, 200); }));
  await new Promise(g => setTimeout(g, 500)); const sec = (Date.now() - t0) / 1000, trimise = X.s.flux.trimiteri - n0; assert.ok(trimise <= Math.ceil(sec * 4) + 1, `${trimise} trimiteri în ${sec} s`); assert.ok(trimise >= 3);
  const ultime = primite.map(l => l.at(-1)); assert.ok(ultime.every(x => x.runda.raspunsuri === 300 && x.runda.rezultat === null), 'toți au ultima stare'); assert.ok(primite.every(l => l.every(x => x.acum > 0))); cereri.forEach(r => r.destroy());
  const tunel = await X.c('GET', '/api/flux', undefined, { host: 'proba.trycloudflare.com' }); assert.deepEqual([tunel.http, tunel.cod], [503, 'fara_flux'], 'tunelul rapid nu trece fluxul, deci telefonul întreabă singur');
});

test('sunet și ecran: numele fișierului nu spune răspunsul; organizatorul alege sunetul și ecranul', async t => {
  const pub = dosar(); fs.mkdirSync(path.join(pub, 'audio')); fs.writeFileSync(path.join(pub, 'audio/Minelli - Rampampam.mp3'), Buffer.alloc(5000, 7)); const X = await sala(t, { dosarPublic: pub }), fisier = '/audio/Minelli - Rampampam.mp3';
  assert.deepEqual((await X.c('GET', '/api/org/stare', undefined, X.hOrg)).audio, [fisier]); await X.org('runda/porneste', { intrebareId: 'rampampam', audio: fisier }); const a = (await X.c('GET', '/api/stare')).runda.intrebare.audio; assert.match(a, /^\/audio\/a-[0-9a-f]{14}\.mp3$/);
  const r = await X.c('GET', a, undefined, { range: 'bytes=0-1' }); assert.deepEqual([r.http, r.h['content-type'], r.h['content-range']], [206, 'audio/mpeg', 'bytes 0-1/5000']); assert.equal((await X.c('GET', a)).corp.length, 5000);
  await X.org('runda/opreste'); await X.org('runda/porneste', { audio: '/audio/../../server.mjs' }); assert.equal((await X.c('GET', '/api/stare')).runda.intrebare.audio, null);
  await X.org('scena', { ecran: 'raport' }); assert.equal((await X.c('GET', '/api/stare')).scena, 'raport'); assert.equal((await X.org('scena', { ecran: '<b>' })).http, 400);
});

test('conținutul: 10 întrebări de rundă, fiecare cu 4 variante și un răspuns; prețuri și cuvinte', async () => {
  const q = JSON.parse(fs.readFileSync(path.join(RAD, 'date/intrebari.json'))), p = JSON.parse(fs.readFileSync(path.join(RAD, 'date/pronosticuri.json'))), pr = JSON.parse(fs.readFileSync(path.join(RAD, 'date/premii.json')));
  assert.equal(q.filter(x => !x.semnal).length, 10); assert.ok(q.filter(x => x.semnal).length >= 1); for (const x of q) { assert.equal(x.variante.length, 4); assert.ok(x.variante.some(v => v.id === x.corect), x.id); assert.ok(x.text.length <= 70); assert.match(x.sursa, /^https/); }
  assert.ok(new Set(q.filter(x => !x.semnal).map(x => x.corect)).size === 4, 'răspunsul corect nu stă mereu pe aceeași literă');
  for (const x of p) assert.ok(x.variante.every(v => [10, 25, 60].includes(v.stele)), x.id); assert.deepEqual(Object.fromEntries(pr.map(x => [x.id, x.puncte])), { abtibilduri: 50, sacosa: 150, sticla: 250, sapca: 300, tricou: 400, hanorac: 1000, 'festival-15': 150, 'beach-50': 500, rapid: 500, golden: 750, vip: 1000, 'valiza-50': 250, 'valiza-100': 500, reducere: 50, roata: 150, muzeu: 150, promenada: 150, voucher: 150, jucarie: 300 });
  for (const x of pr) { assert.ok(x.exemplu && ['merch', 'bilete', 'upgrade', 'cazare', 'nibiru'].includes(x.grup), x.id); assert.equal(!!x.online, x.unde === 'online', x.id); if (x.reclama || /valiza\.ro|vip/i.test(JSON.stringify(x))) assert.deepEqual(x.varsta, ['18'], `${x.id}: reclamele și zona VIP, doar la 18+`); if (x.poza) assert.ok(fs.existsSync(path.join(RAD, `public/nibiru/parteneri/merch/${x.poza}.webp`)), x.poza); }
  assert.ok(!/pariu|miză|cotă|leaderboard|headliner|tragere la sorți/i.test(JSON.stringify([q, p, pr])));
});

test('premiile: mărimea la haine, codul pentru site, cazarea doar la 18+', async t => {
  const X = await sala(t), j = await X.jucator(), m = await X.jucator('14'), P = X.s.joc.S.jucatori; P[j.id].puncte = P[m.id].puncte = 5000;
  assert.equal((await j.post('/api/premii/cumpara', { id: 'tricou' })).cod, 'marime'); assert.equal((await j.post('/api/premii/cumpara', { id: 'tricou', marime: '<b>' })).cod, 'marime'); assert.equal(P[j.id].puncte, 5000, 'fără mărime nu se iau punctele');
  const a = await j.post('/api/premii/cumpara', { id: 'valiza-50' }); assert.equal(a.puncte, 4750); assert.match(a.bon.online.cod, /^NIBIRU-[A-Z0-9]{8}$/); assert.equal(a.bon.online.loc, 'VALIZA.RO');
  assert.equal((await j.get('/api/eu')).eu.areBon, false, 'codul de pe site nu e pentru stand'); assert.equal((await j.get('/api/bon')).cod, 'fara_bon'); assert.equal((await j.get('/api/bon?id=' + a.bon.id)).bon.online.cod, a.bon.online.cod, 'codul rămâne același');
  const b = await j.post('/api/premii/cumpara', { id: 'tricou', marime: 'M' }); assert.equal(b.bon.premiu, 'Tricou Nibiru, mărimea M'); assert.equal(b.bon.online, undefined); assert.equal((await j.get('/api/bon')).bon.id, b.bon.id);
  assert.throws(() => X.s.joc.scaneaza(a.bon.cod), { cod: 'online' }); assert.equal(X.s.joc.scaneaza((await j.get('/api/bon')).bon.cod).stare, 'valid');
  const L = (await m.get('/api/premii')).premii; assert.ok(L.some(p => p.id === 'tricou') && !/valiza|vip/i.test(JSON.stringify(L)), 'la 14–17 nu apar reclama și zona VIP'); assert.equal((await m.post('/api/premii/cumpara', { id: 'valiza-50' })).http, 403);
});

test('runda din sală: implicit fără pronostic, din întrebare direct la rezultat; Arena rămâne cu pronosticuri', async t => {
  const X = await sala(t), j = await X.jucator(); assert.equal((await X.c('GET', '/api/org/stare', undefined, X.hOrg)).setari.pronosticInSala, false);
  await X.org('runda/porneste'); const runda = X.s.joc.S.runda.id; await j.post('/api/raspuns', { runda, varianta: X.corect() }); X.ceas.plus += 20_100; const s = await X.c('GET', '/api/stare');
  assert.deepEqual([s.runda.faza, s.runda.rezultat.procentCorect, s.runda.rezultat.pronosticCorect], ['rezultat', 100, null]); assert.equal((await j.post('/api/pronostic', { runda, varianta: 'multi' })).cod, 'termen');
  const eu = (await j.get('/api/eu')).eu; assert.deepEqual([eu.ultimaRunda.stele, eu.ultimaRunda.pronosticCorect], [60, false]); assert.equal((await j.post('/api/arena/pronostic', { id: 'bg27-gen', varianta: 'pop' })).http, 200);
  await X.org('setari', { pronosticInSala: true }); await X.org('runda/porneste'); X.ceas.plus += 1000; assert.equal((await X.org('runda/urmatoarea')).stare.runda.faza, 'pronostic'); X.ceas.plus += 1000; assert.equal((await X.org('runda/urmatoarea')).stare.runda.rezultat.pronosticCorect, 'putini');
});

test('lecția din sală: cifrele le scrie codul, iese o singură schimbare, sub 5 răspunsuri nu cerem nimic', async t => {
  let cereri = [], ai = aiProba; const X = await sala(t, { ai: d => { cereri.push(d); return ai(d); } }), cere = () => X.org('campanie', { cerere: 'x', conditie: 'alte cifre: 999 din 999', lectie: true, campanieId: 'c1' }), lectia = async () => (await X.c('GET', '/api/org/stare', undefined, X.hOrg)).lectie;
  await X.campanie(); assert.equal(await lectia(), null); assert.equal((await cere()).cod, 'putine'); const l = await Promise.all(Array.from({ length: 9 }, () => X.jucator()));
  const runda = async bune => { await X.org('runda/porneste', { intrebareId: 'rampampam' }); const id = X.s.joc.S.runda.id; for (const [i, j] of l.slice(0, bune.length).entries()) await j.post('/api/raspuns', { runda: id, varianta: bune[i] }); X.ceas.plus += 20_100; await X.c('GET', '/api/stare'); };
  await runda(['b', 'b', 'a', 'a']); assert.deepEqual([(await lectia()).raspunsuri, (await lectia()).destule], [4, false]); cereri = []; const p = await cere(); assert.deepEqual([p.http, p.cod, cereri.length], [409, 'putine', 0]); assert.match(p.mesaj, /doar 4 oameni/);
  await runda(['b', 'b', 'b', 'b', 'b', 'a', 'a', 'a', 'c']); assert.deepEqual(X.s.joc.S.runde.at(-1).distributie, { a: 3, b: 5, c: 1, d: 0 });
  // AI-ul vrea trei schimbări: rămâne doar prima
  ai = async d => ({ ok: true, sursa: 'api', campanie: { ...d.campanieAnterioara, slogan: 'Ascultă vocea.', titlu: 'Alt titlu', stoc: 3 }, schimbari: ['Sloganul: „Ascultă vocea.”', 'Titlul: „Alt titlu”', 'Numărul de premii: 40 → 3.'], schimbariDetaliate: [{ camp: 'slogan' }, { camp: 'titlu' }, { camp: 'stoc' }], motiv: 'De probă.' });
  const r = await cere(); assert.equal(r.http, 200); assert.equal(cereri.at(-1).conditie, 'Întrebarea: Cine cântă „Rampampam”? 5 din 9 au știut că e Minelli, 3 au crezut că e INNA. Schimbă un singur lucru pentru mâine.'); assert.ok(cereri.at(-1).conditie.length < 300);
  assert.deepEqual([r.campanie.slogan, r.campanie.titlu, r.campanie.stoc, r.campanie.stare, r.schimbari.length], ['Ascultă vocea.', CAMPANIE.titlu, 40, 'propusa', 1]);
  const sc = await X.c('GET', '/api/stare?marca=1'), gol = await X.c('GET', '/api/stare'); assert.deepEqual(sc.campanie.lectie, { cifra: '3 din 9 au crezut că e INNA' }); assert.equal(gol.campanie.lectie, null); assert.equal(sc.aprobata.slogan, CAMPANIE.slogan, 'fără aprobare nu se schimbă nimic');
  await X.org('campanie/aproba', { id: 'c1' }); assert.equal((await X.c('GET', '/api/stare?marca=1')).aprobata.slogan, 'Ascultă vocea.');
  ai = async () => { throw new Error('picat'); }; const z = await cere(); assert.deepEqual([z.http, z.sursa, z.schimbari.length, z.campanie.slogan], [200, 'rezerva', 1, 'E Minelli, nu INNA. Ascultă vocea și vino.']);
});

test('lecția din sală, fără internet: lib/ai.mjs dă o schimbare cu sens, la orice întrebare', async t => {
  const vechi = { ...process.env }; process.env.NP_CLAUDE_BIN = '/nu/exista'; process.env.ANTHROPIC_BASE_URL = 'http://127.0.0.1:9'; delete process.env.ANTHROPIC_API_KEY; t.after(() => { for (const k of ['NP_CLAUDE_BIN', 'ANTHROPIC_BASE_URL', 'ANTHROPIC_API_KEY']) if (k in vechi) process.env[k] = vechi[k]; else delete process.env[k]; });
  const X = await sala(t), { joc } = X.s, q = JSON.parse(fs.readFileSync(path.join(RAD, 'date/intrebari.json'))).filter(x => !x.semnal);
  for (const [i, x] of q.entries()) for (const bune of i ? [3] : [0, 3, 9]) {
    const gresit = x.variante.find(v => v.id !== x.corect).id; joc.S.runde = [{ nr: 1, distributie: { [x.corect]: bune, [gresit]: 9 - bune }, intrebare: x }];
    const l = joc.lectie(), c = { ...CAMPANIE, ramase: 40 }, r = await propuneCampanie({ cerere: 'x', conditie: l.conditie, campanieAnterioara: c, lectie: { ...l, rezerva: joc.lectieDeMana(l, c) } });
    assert.deepEqual([r.ok, r.sursa, r.schimbari.length], [true, 'rezerva', 1], x.id); assert.ok(r.motiv && l.conditie.length < 300); const alt = ['titlu', 'slogan', 'misiune', 'loc', 'zi', 'ora', 'premiu', 'stoc', 'artist', 'piesa', 'sponsor', 'puncte'].filter(k => String(r.campanie[k]) !== String(c[k])); assert.equal(alt.length, 1, x.id + ': ' + alt); assert.match(r.schimbari[0], /din 9/, 'cifra din sală e în explicație');
  }
});

test('noaptea înghețată: verdict după testul Fisher; rămâne după „Pregătește scena” și după repornire', async t => {
  assert.ok(Math.abs(fisher(3, 4, 1, 4) - 17 / 70) < 1e-9, 'exemplul clasic, ceașca de ceai'); assert.equal(fisher(0, 30, 0, 30), 1);
  const v = (a, n, b, m) => verdict({ veniti: a, oameni: n }, { veniti: b, oameni: m }); assert.deepEqual([v(15, 30, 3, 30), v(6, 30, 5, 30), v(3, 30, 15, 30), v(19, 19, 0, 40), v(5, 50, 0, 0)], ['Da, chemarea aduce oameni.', 'Nu se vede diferența.', 'Nu se vede diferența.', 'Prea puțini oameni ca să știm.', 'Prea puțini oameni ca să știm.']);
  const X = await sala(null); assert.equal((await X.c('POST', '/api/org/noapte', {})).http, 401); assert.equal((await X.org('noapte')).cod, 'gol'); await X.campanie(); await X.org('setari', { experiment: true });
  const l = await Promise.all(Array.from({ length: 12 }, () => X.jucator())); await X.runda(l.map(j => [j, true])); await X.stand((await l[0].get('/api/bon')).bon.cod);
  const n = (await X.org('noapte')).noapte, pv = X.s.joc.raport().peVizite; assert.deepEqual([n.intrati, n.jucat, n.chemati, n.nechemati, n.verdict], [12, 12, pv.misiune, pv.martor, 'Prea puțini oameni ca să știm.']); assert.match(n.data + n.ora, /^\d{4}-\d\d-\d\d\d\d:\d\d$/);
  await X.org('pregateste-scena', { pastreaza: true }); const la = async Y => [(await Y.c('GET', '/api/stare?marca=1')).noapte, (await Y.c('GET', '/api/org/raport', undefined, Y.hOrg)).noapte]; assert.deepEqual(await la(X), [n, n]); assert.equal((await X.org('noapte')).cod, 'gol', 'o scenă goală nu șterge noaptea'); await X.jucator(); assert.deepEqual(await la(X), [n, n]);
  await X.inchide(); const Y = await sala(t, { dosarStare: X.dir, plus: X.ceas.plus }); assert.deepEqual(await la(Y), [n, n]);
});

/* ---------- punctele Nibiru, jocurile, cardul la casă, Orbita ---------- */
const laOra = (t, o) => Date.parse(t) - Date.now() + (o ?? 0);
test('punctele: un rând pentru fiecare schimbare, soldul, sezonul și valoarea în lei', async t => {
  const X = await sala(t); await X.campanie(); const j = await X.jucator(), k = await X.jucator('copil'); await X.runda([[j, false]]); await j.post('/api/arena/semnal', { varianta: 'a' }); await j.post('/api/arena/pronostic', { id: 'bg27-gen', varianta: 'pop' }); await X.stand((await j.get('/api/bon')).bon.cod); await j.post('/api/premii/cumpara', { id: 'reducere' });
  const p = await j.get('/api/puncte'); assert.deepEqual([p.puncte, p.valoareLei, p.sezon.puncte, p.sezon.loc, p.sezon.total, p.sezon.nume], [125, 12.5, 0, null, 1, 'Orbita 2027']); assert.deepEqual(p.istoric.map(x => [x.fel, x.puncte]), [['premiu', -50], ['bonus', 50], ['campanie', 50], ['misiune', 25], ['misiune', 25], ['misiune', 25]]);
  assert.equal(p.istoric.reduce((s, x) => s + x.puncte, 0), p.puncte); assert.deepEqual(Object.keys(p.istoric[0]).sort(), ['detaliu', 'fel', 'id', 'la', 'partener', 'puncte', 'suma', 'titlu']); assert.ok(p.istoric.every((x, i, L) => !i || x.la <= L[i - 1].la)); assert.deepEqual(p.reguli, { leiPePunct: 10, puncte: 10, lei: 1, stardustPeJoc: 1000 });
  for (const cale of ['/api/puncte', '/api/orbita', '/api/card']) assert.deepEqual([cale, (await k.get(cale)).http, (await k.get(cale)).cod], [cale, 404, 'varsta']); assert.equal((await X.c('GET', '/api/puncte')).http, 401);
  await j.post('/api/varsta', { varsta: '14' }); const m = await j.get('/api/puncte'); assert.ok(!/Coca|Roată|campanie/i.test(JSON.stringify(m.istoric)), 'campania sponsorului nu se vede la 14–17'); assert.equal(m.puncte, 125);
  const r = await X.c('GET', '/api/org/puncte/raport', undefined, X.hOrg); assert.deepEqual([r.date, r.folosite, r.valoareLei], [175, 50, 17.5]); assert.deepEqual(r.peSurse, [{ fel: 'misiune', puncte: 75, oameni: 1 }, { fel: 'campanie', puncte: 50, oameni: 1 }, { fel: 'bonus', puncte: 50, oameni: 1 }]); assert.equal((await X.c('GET', '/api/org/puncte/raport')).http, 401);
});
test('punctele: cel mult 60 de rânduri, soldul nu coboară sub zero, jucătorii vechi merg mai departe', async t => {
  const X = await sala(t), j = await X.jucator(), o = X.s.joc.S.jucatori[j.id], J = X.s.joc; for (let i = 0; i < 70; i++) J.misca(o, 1, { fel: 'bonus', titlu: 'probă ' + i }); let p = await j.get('/api/puncte'); assert.deepEqual([p.istoric.length, p.puncte, p.istoric[0].titlu, new Set(p.istoric.map(x => x.id)).size], [60, 70, 'probă 69', 60]);
  assert.equal(J.misca(o, -500, { fel: 'premiu' }), -70); assert.equal(J.misca(o, NaN), 0); assert.equal(J.misca(o, 'x'), 0); assert.deepEqual([o.puncte, o.sezon], [0, 70]);
  for (const k of ['sezon', 'sezon18', 'sezonLa', 'surse', 'istoric', 'nrMiscari', 'jocuri', 'curse']) delete o[k]; o.puncte = 120; J.noteaza('proba', {}); p = await j.get('/api/puncte'); assert.deepEqual([p.puncte, p.sezon.puncte, p.istoric, p.azi.jocuri.facute], [120, 0, [], 0]); assert.equal((await j.get('/api/orbita')).eu.puncte, 0, 'Nibiru Coin nu urcă în Orbita');
  const c = (await j.post('/api/joc/incepe', { joc: 'sky' })).cursa; X.ceas.plus += 16_000; assert.equal((await j.post('/api/joc/termina', { cursa: c, stardust: 90 })).eu.puncte, 120, 'jocurile nu dau Nibiru Coin'); assert.equal((await j.get('/api/puncte')).sezon.puncte, 90);
});
test('jocurile: Stardust din cel mai bun scor al zilei, plafonat, fără Nibiru Coin; o cursă merge o dată și doar la omul ei', async t => {
  const X = await sala(t, { plus: laOra('2026-12-14T23:50:00+02:00') }), a = await X.jucator('14'), b = await X.jucator(), k = await X.jucator('copil');
  const joaca = async (j, joc, ms = 16_000, stardust = 100, scor = 10) => { const c = await j.post('/api/joc/incepe', { joc }); assert.equal(c.http, 200, joc); X.ceas.plus += ms; const r = await j.post('/api/joc/termina', { cursa: c.cursa, scor, stardust }); return Object.assign(r, { cursa: c.cursa }); };
  let r = await joaca(a, 'sky', 9_000); assert.deepEqual([r.stardust, r.motiv, r.eu.stardust], [0, 'prea_scurt', 0]); assert.equal((await a.post('/api/joc/termina', { cursa: r.cursa })).cod, 'folosita', 'o cursă prea scurtă nu se mai trimite o dată');
  for (const v of ['<b>1e999', '900', null, -5, {}, [7]]) assert.equal((await joaca(b, 'sky', 16_000, v)).stardust, 0, 'Stardust e doar un număr'); r = await joaca(a, 'sky', 16_000, 100); assert.deepEqual([r.stardust, r.motiv, r.eu.stardust, r.eu.puncte, r.azi.jocuri], [100, null, 100, 0, { facute: 1, jucate: ['sky'], stardust: 100 }]); for (const cursa of [r.cursa, null, {}, 'x', '']) assert.equal((await a.post('/api/joc/termina', { cursa })).http, 409);
  for (let i = 0; i < 5; i++) assert.equal((await joaca(a, 'sky')).motiv, 'sub_record', 'același scor, jucat iar, nu mai adună'); r = await joaca(a, 'sky', 16_000, 130); assert.deepEqual([r.stardust, r.eu.stardust], [30, 130], 'se adaugă doar diferența'); r = await joaca(a, 'astro', 16_000, 1e12); assert.deepEqual([r.stardust, r.eu.stardust, r.eu.puncte], [1000, 1130, 0], 'plafonul pe joc');
  const c = (await a.post('/api/joc/incepe', { joc: 'fish' })).cursa; X.ceas.plus += 16_000; assert.deepEqual((x => [x.http, x.cod])(await b.post('/api/joc/termina', { cursa: c })), [403, 'straina']); X.ceas.plus += 10 * 60_000; r = await a.post('/api/joc/termina', { cursa: c, stardust: 50 }); assert.deepEqual([r.stardust, r.motiv, r.azi.jocuri.jucate], [50, null, ['fish']], 'după miezul nopții, ora României, începe altă zi');
  for (const joc of ['yeat', 'nu-exista', '__proto__', 'constructor', null, 5, ['sky']]) assert.deepEqual([joc, (await a.post('/api/joc/incepe', { joc })).http], [joc, 400]); assert.equal((await k.post('/api/joc/incepe', { joc: 'sky' })).http, 403);
  const d = (await b.post('/api/joc/incepe', { joc: 'sky' })).cursa; X.ceas.plus += 16_000; await b.post('/api/varsta', { varsta: 'copil' }); assert.equal((await b.post('/api/joc/termina', { cursa: d })).http, 403, 'a trecut pe contul de copil la mijlocul rundei'); X.s.joc.jocuri.sky.varste = ['18']; await b.post('/api/varsta', { varsta: '14' }); assert.equal((await b.post('/api/joc/termina', { cursa: d })).http, 400, 'jocul nu e pentru vârsta de acum');
  assert.deepEqual([(await a.get('/api/puncte')).istoric, (await a.get('/api/puncte')).puncte], [[], 0], 'niciun Nibiru Coin din jocuri');
  // lista serverului și cea din aplicație rămân la fel: un joc uitat nu ar mai da puncte
  const citeste = f => fs.readFileSync(path.join(RAD, 'public/nibiru', f), 'utf8'), js = citeste('jocuri.js'), arc = citeste('arcade.js');
  const dinPagina = [...js.matchAll(/id: '([\w-]+)', nume: '[^']+', jocuri: \[([^\]]+)\]/g)].map(m => [m[1], [...m[2].matchAll(/'([\w-]+)'/g)].map(x => x[1])]), noroc = dinPagina.find(c => c[0] === 'noroc')[1], cuPuncte = dinPagina.filter(c => c[0] !== 'noroc').flatMap(c => c[1]);
  const mari = [...js.matchAll(/(\w+): \{ nume: [^}]*varste: MARI/g), ...arc.matchAll(/(\w+): \{ nume: [^}]*varste: \['18'\]/g)].map(m => m[1]).filter(k => !noroc.includes(k)); assert.ok(cuPuncte.length > 10);
  assert.deepEqual(Object.keys(JOCURI).sort(), [...cuPuncte, ...[...js.match(/const SCOASE = \[([^\]]+)/)[1].matchAll(/'([\w-]+)'/g)].map(m => m[1])].sort(), 'jocurile scoase din listă rămân știute de server'); assert.deepEqual(Object.keys(JOCURI).filter(k => !JOCURI[k].varste.includes('14')).sort(), mari.sort());
  // jocurile cu pariuri: în pagină doar la 18, pe server deloc, deci nu aduc puncte la nicio vârstă
  assert.deepEqual([...arc.matchAll(/(\w+): \{ nume: [^}]*varste: \['18'\], pariu: true/g)].map(m => m[1]).sort(), noroc.sort()); const g = await X.jucator(); for (const joc of noroc) for (const j of [g, a]) assert.deepEqual([joc, (await j.post('/api/joc/incepe', { joc })).http], [joc, 400]);
});
test('Un altfel de răspuns: sub 18 ani, niciun partener printre răspunsuri', async () => {
  const { pentru } = await import('../public/nibiru/arcade/jocuri/gang/intrebari.js'), marci = JSON.parse(fs.readFileSync(path.join(RAD, 'date/parteneri.json'), 'utf8')).parteneri.map(p => p.nume.toLowerCase()); assert.ok(marci.includes('lidl') && marci.includes('emag'));
  for (const ani of [10, 14]) assert.deepEqual(pentru(ani).flatMap(i => i.raspunsuri).map(r => r.nume).filter(n => marci.includes(n.toLowerCase())), [], `${ani} ani`);
});
test('cardul și casa: PIN separat, puncte la casă, telefonul le vede, scena nouă golește tot', async t => {
  const X = await sala(t), j = await X.jucator(), m = await X.jucator('14'); assert.equal((await m.get('/api/card')).http, 403); const c = await j.get('/api/card'); assert.match(c.cod, /^NC-\w{4}-\d{6}$/); assert.match(c.qr, /^<svg/); assert.ok(c.expiraLa > 0 && c.porecla === j.porecla);
  const casa = (corp, h) => X.c('POST', '/api/casa/incaseaza', corp, h), bun = { cod: c.cod, partener: 'lidl', suma: 120 }; for (const h of [undefined, X.hStand, X.hOrg]) assert.equal((await casa(bun, h)).http, 401); assert.equal((await X.c('POST', '/api/casa/intra', { pin: '000' })).http, 401); const h = await X.intra('casa', X.s.chei.pinStand); assert.match(h.cookie, /^np_casa=/); assert.equal((await X.c('POST', '/api/stand/scaneaza', { cod: 'x' }, h)).http, 401, 'casa nu deschide standul');
  assert.equal((await casa({ ...bun, suma: '-3' }, h)).cod, 'suma'); const doua = await Promise.all([casa(bun, h), casa(bun, h)]); assert.deepEqual(doua.map(x => x.http).sort(), [200, 409], 'trimis de două ori'); const r = doua.find(x => x.http === 200); assert.deepEqual([r.porecla, r.partener, r.suma, r.puncte, r.multiplu], [j.porecla, 'lidl', 120, 24, 2]);
  const p = await j.get('/api/puncte'); assert.deepEqual([p.puncte, p.istoric[0].fel, p.istoric[0].partener, p.istoric[0].suma], [24, 'partener', 'lidl', 120]); const st = await X.c('GET', '/api/casa/stare', undefined, h); assert.deepEqual(st.parteneri.map(x => x.id), ['5togo', 'lidl']); assert.match(st.ultimele[0].ora, /^\d\d:\d\d$/); assert.equal(st.ultimele[0].puncte, 24);
  assert.equal((await X.stand((await j.get('/api/card')).cod)).cod, 'inexistent'); await X.org('pregateste-scena'); assert.deepEqual((await X.c('GET', '/api/casa/stare', undefined, h)).ultimele, []); assert.equal((await casa(bun, h)).cod, 'gresit'); assert.deepEqual((await X.c('GET', '/api/org/puncte/raport', undefined, X.hOrg)).date, 0); const n = await X.jucator(); assert.deepEqual((x => [x.puncte, x.istoric])(await n.get('/api/puncte')), [0, []]);
});
test('Orbita: locul din punctele de sezon, premiile pe vârste, clanul, exemplele', async t => {
  const X = await sala(t), J = X.s.joc, L = []; for (let i = 0; i < 12; i++) { const j = await X.jucator(); if (i) J.praf(J.S.jucatori[j.id], 1000 - i * 50); L.push(j); } J.noteaza('proba', {}); const [zero, unu, doi] = L, m = await X.jucator('14');
  let o = await unu.get('/api/orbita'); assert.deepEqual(o.eu, { loc: 1, puncte: 950, total: 12, premiu: 'scena', urmatorul: null }); assert.deepEqual([o.sezon.nume, o.sezon.finala, o.sezon.inceput, o.sezon.zile >= 0], ['Orbita 2027', '2027-06-24', '2026-09-01', true]); assert.deepEqual([o.clan, o.clanuri], [null, []]); assert.deepEqual(o.premii.map(x => x.id), ['scena', 'elicopter', 'abonament', 'intrare']); assert.deepEqual(Object.keys(o.premii[0]), ['id', 'dela', 'panala', 'titlu', 'detaliu']);
  assert.deepEqual((await L[4].get('/api/orbita')).eu, { loc: 4, puncte: 800, total: 12, premiu: 'abonament', urmatorul: { premiu: 'elicopter', loc: 3, lipsesc: 51 } }); o = await zero.get('/api/orbita'); assert.deepEqual(o.eu, { loc: null, puncte: 0, total: 12, premiu: null, urmatorul: { premiu: 'abonament', loc: 12, lipsesc: 1 } }, 'fără puncte nu ai nici loc, nici premiu'); assert.equal((await zero.get('/api/puncte')).sezon.loc, null); assert.deepEqual(o.clasament.map(x => x.loc), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]); assert.equal(o.clasament.at(-1).eu, true);
  J.misca(J.S.jucatori[L[5].id], 99_999, {}); J.praf(J.S.jucatori[doi.id], 50); J.noteaza('proba', {}); assert.deepEqual((x => [x.loc, x.puncte])((await unu.get('/api/orbita')).eu), [1, 950], 'Nibiru Coin nu urcă pe nimeni; la egalitate, primul ajuns'); assert.equal((await doi.get('/api/puncte')).sezon.loc, 2);
  const sc = await X.c('GET', '/api/orbita/scena'); assert.deepEqual([sc.primii.length, sc.primii[0], sc.clanuri, sc.sezon.finala], [5, { loc: 1, nume: unu.porecla, puncte: 950, exemplu: false }, [], '2027-06-24']);
  o = await m.get('/api/orbita'); assert.deepEqual([o.eu.total, o.premii[1].id], [1, 'culise'], 'vârstele au clasamente separate');
  const e = (await zero.post('/api/echipaj', { nume: 'Cometele' })).echipaj; await unu.post('/api/echipaj/intra', { invitatie: e.invitatie }); await L[5].post('/api/echipaj', { nume: 'Alții' }); o = await zero.get('/api/orbita'); assert.deepEqual([o.clan.nume, o.clan.invitatie, o.clan.loc, o.clan.total, o.clan.puncte, o.clan.premiu], ['Cometele', e.invitatie, 1, 2, 950, 'clan-scena']); assert.deepEqual(o.clan.membri, [{ porecla: unu.porecla, puncte: 950, eu: false }, { porecla: zero.porecla, puncte: 0, eu: true }]); assert.deepEqual(o.clanuri.map(x => [x.loc, x.nume, x.membri, x.eu, x.exemplu]), [[1, 'Cometele', 2, true, false], [2, 'Alții', 1, false, false]]);
  await X.org('exemple', { pornit: true }); o = await unu.get('/api/orbita'); assert.ok(o.clasament.some(x => x.exemplu) && o.clanuri.some(x => x.exemplu) && o.eu.total > 12 && o.clasament.length < o.eu.total && o.clasament.some(x => x.eu)); await X.org('exemple', { pornit: false }); assert.equal((await unu.get('/api/orbita')).eu.total, 12);
  await unu.post('/api/varsta', { varsta: '14' }); o = await unu.get('/api/orbita'); assert.deepEqual([o.eu.total, o.clan], [2, null]); assert.deepEqual((await zero.get('/api/orbita')).clan.membri.length, 1);
});
test('Orbita: un fișier greșit oprește doar Orbita', async t => {
  const D = dosar(), bun = path.join(RAD, 'date'); for (const f of ['intrebari', 'pronosticuri', 'premii', 'album', 'parteneri']) fs.copyFileSync(path.join(bun, f + '.json'), path.join(D, f + '.json')); const d = () => JSON.parse(fs.readFileSync(path.join(bun, 'orbita.json'), 'utf8')); assert.ok(orbitaCurat(d()));
  for (const [f, re] of [[x => (x.finala = 'vara'), /finala/], [x => (x.inceput = '2028-01-01'), /începe/], [x => (x.premii[1].dela = 1), /două premii/], [x => (x.premii[0].panala = 0), /locurile/], [x => (x.premii[1].id = 'scena'), /unic/], [x => delete x.premiiClan, /premiiClan/]]) { const x = d(); f(x); assert.throws(() => orbitaCurat(x), re); }
  assert.equal(d().finala, JSON.parse(fs.readFileSync(path.join(bun, 'parteneri.json'), 'utf8')).deschidereNibiru, 'finala e ziua deschiderii'); fs.writeFileSync(path.join(D, 'orbita.json'), '{'); const er = console.error; console.error = () => {}; const X = await sala(t, { dosarContinut: D }); console.error = er; const j = await X.jucator(); assert.deepEqual((x => [x.http, x.cod])(await j.get('/api/orbita')), [503, 'orbita']); assert.deepEqual((x => [x.http, x.puncte, x.sezon.puncte, x.sezon.loc])(await j.get('/api/puncte')), [200, 0, 0, null]); assert.equal((await j.get('/api/parteneri')).http, 200);
});
test('oprire bruscă: punctele, cursa pornită, codul folosit la casă și plafoanele rămân', async t => {
  const NP_DATE = dosar(), PORT = 9301 + Math.floor(Math.random() * 400), agent = new http.Agent(), c = (m, cale, corp, h) => cerere(PORT, agent, m, cale, corp, h);
  const porneste = () => new Promise((da, nu) => { const p = spawn(process.execPath, ['server.mjs'], { cwd: RAD, env: { ...process.env, NP_DATE, PORT } }); let o = ''; p.stdout.on('data', d => { if ((o += d).includes('Starea:')) da(p); }); p.stderr.on('data', d => (o += d)); p.on('exit', () => nu(new Error(o))); }); let p = await porneste(); t.after(() => { p.kill('SIGKILL'); agent.destroy(); });
  const pin = JSON.parse(fs.readFileSync(path.join(NP_DATE, 'cheie.json'), 'utf8')).pinStand, h = { cookie: (await c('POST', '/api/casa/intra', { pin })).h['set-cookie'][0].split(';')[0] }, hj = { authorization: 'Bearer ' + (await c('POST', '/api/intra', { varsta: '18' })).token };
  const card = (await c('GET', '/api/card', undefined, hj)).cod, ia = cod => c('POST', '/api/casa/incaseaza', { cod, partener: '5togo', suma: 40 }, h); assert.equal((await ia(card)).puncte, 20); for (let i = 0; i < 2; i++) assert.equal((await ia((await c('GET', '/api/card', undefined, hj)).cod)).http, 200); const { cursa } = await c('POST', '/api/joc/incepe', { joc: 'sky' }, hj), inainte = await c('GET', '/api/puncte', undefined, hj);
  const mort = new Promise(g => p.once('exit', g)); p.kill('SIGKILL'); await mort; p = await porneste();
  const dupa = await c('GET', '/api/puncte', undefined, hj); assert.deepEqual([dupa.puncte, dupa.istoric, dupa.sezon], [60, inainte.istoric, inainte.sezon]); assert.equal((await ia(card)).cod, 'folosit'); assert.equal((await ia((await c('GET', '/api/card', undefined, hj)).cod)).cod, 'limita_zi'); assert.equal((await c('GET', '/api/casa/stare', undefined, h)).ultimele.length, 3); assert.equal((await c('POST', '/api/joc/termina', { cursa }, hj)).motiv, 'prea_scurt', 'cursa pornită înainte de oprire e încă a lui');
});
