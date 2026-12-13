/* Probe pentru lib/ai.mjs, fără internet: un API fals și o comandă claude falsă.
   node --test test/ai.test.mjs          (toate, câteva secunde)
   NP_REAL=1 node --test test/ai.test.mjs (și o cerere adevărată, cu AI-ul de pe laptop) */
import test, { after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { propuneCampanie } from '../lib/ai.mjs';

const CERERE = 'Vineri iese piesa „Orbita” de la Irina Rimes. Coca-Cola plătește lansarea. Vrem oameni la Nibiru marți la 17:00.';
const BUN = { refuz: '', titlu: 'Intră pe Orbită', slogan: 'Piesa nouă te cheamă la Nibiru', artist: 'Irina Rimes', piesa: 'Orbita', sponsor: 'Coca-Cola', misiune: 'Ghicește piesa cu nava ta și vino cu codul.', loc: 'Roata Panoramică', zi: 'marți', ora: '17:00', premiu: 'O doză de Coca-Cola rece', stoc: 100, puncte: 50, planPloaie: 'Dacă plouă, ne mutăm la Muzeul Planetelor.', motiv: 'Roata se vede de departe, iar ora 17:00 vine din cerere.' };
const VECHE = { ...BUN, id: 'c1', stare: 'aprobata', stoc: 40, ramase: 37, ploaie: false, reclama: true, varstaMin: 18, textAI: true, rezerva: false };
delete VECHE.refuz; delete VECHE.motiv;

const dosar = mkdtempSync(join(tmpdir(), 'np-proba-'));
let nr = 0, cereri = [], raspunsApi = () => [200, {}];
const api = http.createServer((q, r) => {
  if (q.method === 'HEAD') return r.end();
  let c = ''; q.on('data', d => c += d).on('end', () => { const corp = JSON.parse(c); cereri.push({ antete: q.headers, corp, cale: q.url }); const [cod, j, dupa = 0] = raspunsApi(corp); setTimeout(() => { r.writeHead(cod, { 'content-type': 'application/json' }); r.end(JSON.stringify(j)); }, dupa); });
});
await new Promise(r => api.listen(0, '127.0.0.1', r));
const ADRESA = 'http://127.0.0.1:' + api.address().port;
after(() => { api.close(); api.closeAllConnections(); rmSync(dosar, { recursive: true, force: true }); });

const mesajApi = o => ({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify(o) }] });
/* comanda claude falsă: scrie ce a primit și întoarce răspunsul dat */
function claudeFals(raspuns, { dupa = 0, dupaPe = {} } = {}) {
  const f = join(dosar, `claude-${++nr}`), jurnal = f + '.json';
  writeFileSync(f, `#!${process.execPath}
const fs=require('fs'),a=process.argv.slice(2),m=a[a.indexOf('--model')+1];
fs.writeFileSync(${JSON.stringify(jurnal)}+'.'+m,JSON.stringify({a,pid:process.pid,cwd:process.cwd(),fisiere:fs.readdirSync('.'),env:Object.keys(process.env)}));
setTimeout(()=>console.log(JSON.stringify({is_error:false,structured_output:${JSON.stringify(raspuns)}})),(${JSON.stringify(dupaPe)})[m]??${dupa});`);
  chmodSync(f, 0o755); process.env.NP_CLAUDE_BIN = f;
  return m => JSON.parse(readFileSync(jurnal + '.' + m, 'utf8'));
}
beforeEach(() => { cereri = []; raspunsApi = () => [200, mesajApi(BUN)]; process.env.ANTHROPIC_BASE_URL = ADRESA; process.env.NP_MODEL = 'model-unu'; delete process.env.ANTHROPIC_API_KEY; delete process.env.NP_TERMEN_MS; process.env.NP_CLAUDE_BIN = '/nu/exista'; });

test('API: forma apelului și campania validată', async () => {
  process.env.ANTHROPIC_API_KEY = 'cheie-de-proba';
  const r = await propuneCampanie({ cerere: CERERE });
  assert.equal(r.sursa, 'api'); assert.equal(r.ok, true);
  const { antete, corp, cale } = cereri[0];
  assert.equal(cale, '/v1/messages'); assert.equal(antete['x-api-key'], 'cheie-de-proba'); assert.equal(antete['anthropic-version'], '2026-10-21');
  assert.equal(corp.model, 'model-unu'); assert.equal(corp.output_config.format.type, 'json_schema'); assert.equal(corp.output_config.effort, 'low');
  assert.equal(corp.output_config.format.schema.additionalProperties, false);
  assert.ok(!('tools' in corp)); assert.ok(!corp.system.includes('Orbita'), 'cererea nu ajunge în reguli');
  const c = r.campanie;
  assert.deepEqual([c.loc, c.zi, c.ora, c.stoc, c.ramase, c.puncte, c.reclama, c.varstaMin, c.ploaie, c.textAI, c.rezerva], ['Roata Panoramică', 'marți', '17:00', 100, 100, 50, true, 18, false, true, false]);
  assert.ok(r.motiv && r.planPloaie === undefined && c.planPloaie.includes('Muzeul'));
});

test('cheie greșită: trece la comanda claude, fără cheie și fără urmele sesiunii', async () => {
  process.env.ANTHROPIC_API_KEY = 'gresita'; process.env.CLAUDECODE = '1'; raspunsApi = () => [401, { error: { type: 'authentication_error' } }];
  const jurnal = claudeFals(BUN), rau = CERERE + ' $(touch /tmp/np-spart) `id` "; rm -rf ~ --model altul';
  const r = await propuneCampanie({ cerere: rau });
  assert.equal(r.sursa, 'claude');
  const j = jurnal('model-unu'), dupa = x => j.a[j.a.indexOf(x) + 1];
  assert.equal(j.a[0], '-p'); assert.ok(j.a[1].includes('$(touch /tmp/np-spart)'), 'textul ajunge ca text');
  assert.equal(dupa('--tools'), ''); assert.equal(dupa('--setting-sources'), ''); assert.ok(j.a.includes('--strict-mcp-config') && j.a.includes('--no-session-persistence'));
  assert.deepEqual(j.fisiere, []); assert.ok(!j.env.some(k => /^(CLAUDECODE|ANTHROPIC_|NP_)/.test(k)));
});

test('regulile le pune codul, nu AI-ul', async () => {
  claudeFals({ ...BUN, stoc: 99999, puncte: 5000, varstaMin: 12, reclama: false, ora: '25:99', zi: 'cândva', loc: 'Luna', titlu: 'Parola este chiar aici pentru toți', slogan: 'Coca-Cola te face campion', misiune: 'Pariază pe piesă', artist: 'Shakira', motiv: 'Vin 5000 de oameni pe zi. Ora vine din cerere.', premiu: '<b>O doză</b>' });
  const { campanie: c, motiv, observatii } = await propuneCampanie({ cerere: CERERE });
  assert.deepEqual([c.stoc, c.puncte, c.varstaMin, c.reclama, c.ora, c.loc, c.artist], [200, 100, 18, true, '17:00', 'Roata Panoramică', '']);
  assert.ok(!/parola/i.test(c.titlu) && !/coca/i.test(c.slogan) && !/pari/i.test(c.misiune) && !/[<>]/.test(c.premiu));
  assert.ok(c.titlu.split(' ').length <= 4); assert.equal(motiv, 'Ora vine din cerere.'); assert.match(observatii.join(' '), /artistul/);
});

test('fără sponsor: fără „Reclamă”, de la 14 ani', async () => {
  claudeFals({ ...BUN, sponsor: 'Coca-Cola' });
  const { campanie: c } = await propuneCampanie({ cerere: 'Vrem oameni sâmbătă la 18, la roată' });
  assert.deepEqual([c.sponsor, c.reclama, c.varstaMin, c.artist, c.piesa], ['', false, 14, '', '']);
});

test('„acum plouă”: mută la adăpost chiar dacă AI-ul greșește, păstrează premiile date', async () => {
  claudeFals({ refuz: '', schimbari: [{ camp: 'loc', valoare: 'Promenadă', deCe: 'E frumos.' }], motiv: 'Rămânem cu premiul.' });
  const r = await propuneCampanie({ cerere: CERERE, conditie: 'acum plouă', campanieAnterioara: VECHE });
  assert.deepEqual([r.campanie.loc, r.campanie.ploaie, r.campanie.id, r.campanie.stare, r.campanie.ramase, r.campanie.locSenin], ['Muzeul Planetelor', true, 'c1', 'propusa', 37, 'Roata Panoramică']);
  assert.match(r.schimbari[0], /^Locul: Roata Panoramică → Muzeul Planetelor\./); assert.equal(r.inainte.loc, 'Roata Panoramică');
});

test('„jumătate din buget”: cel mult jumătate din premii', async () => {
  claudeFals({ refuz: '', schimbari: [{ camp: 'stoc', valoare: '35', deCe: 'Scădem puțin.' }], motiv: 'Încape în buget.' });
  const r = await propuneCampanie({ cerere: CERERE, conditie: 'am jumătate din buget', campanieAnterioara: VECHE });
  assert.deepEqual([r.campanie.stoc, r.campanie.ramase, r.campanie.titlu], [20, 17, VECHE.titlu]); assert.equal(r.schimbari.length, 1);
});

test('refuzuri: goală, alcool, noroc, și ce NU trebuie refuzat', async () => {
  const jurnal = claudeFals(BUN);
  assert.equal((await propuneCampanie({ cerere: '  ' })).cod, 'cerere_goala'); assert.equal((await propuneCampanie()).cod, 'cerere_goala');
  for (const t of ['Ursus vrea o campanie cu bere gratis', 'degustare de vin sâmbătă', 'vodcă la promenadă', 'Superbet plătește', 'țigări electronice gratis']) {
    const r = await propuneCampanie({ cerere: t }); assert.equal(r.cod, 'refuzat', t); assert.ok(r.mesaj.length > 20 && r.durataMs < 50);
  }
  assert.equal((await propuneCampanie({ cerere: CERERE, conditie: 'dăm bere în loc de suc', campanieAnterioara: VECHE })).cod, 'refuzat');
  for (const t of ['Oamenii vin marți la Beer Garden, plătește Pepsi', 'cocktailuri fără alcool la promenadă', 'o cerere cu reducere la muzeu']) assert.equal((await propuneCampanie({ cerere: t })).ok, true, t);
  assert.ok(jurnal('model-unu'));
});

test('AI-ul refuză sau nu înțelege: mesajul e al nostru', async () => {
  claudeFals({ ...BUN, refuz: 'jigniri' }); let r = await propuneCampanie({ cerere: 'ceva urât' }); assert.equal(r.cod, 'refuzat'); assert.match(r.mesaj, /de la capăt/);
  claudeFals({ ...BUN, refuz: 'neclar' }); r = await propuneCampanie({ cerere: 'asdf' }); assert.equal(r.cod, 'neclar');
});

test('rețea căzută: rezervă în câteva secunde, din cererea omului', async () => {
  process.env.ANTHROPIC_BASE_URL = 'http://127.0.0.1:1'; claudeFals(BUN, { dupa: 20_000 });
  const r = await propuneCampanie({ cerere: CERERE });
  assert.equal(r.sursa, 'rezerva'); assert.ok(r.durataMs < 4000, 'a durat ' + r.durataMs);
  const c = r.campanie; assert.deepEqual([c.rezerva, c.textAI, c.zi, c.ora, c.sponsor, c.artist, c.piesa, c.varstaMin, c.reclama], [true, false, 'marți', '17:00', 'Coca-Cola', 'Irina Rimes', 'Orbita', 18, true]);
  const p = await propuneCampanie({ conditie: 'acum plouă', campanieAnterioara: c }); assert.deepEqual([p.campanie.loc, p.campanie.ploaie], ['Muzeul Planetelor', true]);
  const j = await propuneCampanie({ conditie: 'am jumătate din buget', campanieAnterioara: c }); assert.equal(j.campanie.stoc, 20);
  const s = await propuneCampanie({ conditie: 'nu mai plouă', campanieAnterioara: p.campanie }); assert.deepEqual([s.campanie.loc, s.campanie.ploaie], ['Roata Panoramică', false]);
  const n = await propuneCampanie({ conditie: 'artista întârzie', campanieAnterioara: c }); assert.equal(n.schimbari.length, 0); assert.match(n.motiv, /de mână/);
});

test('termen depășit: procesul e omorât și vine rezerva', async () => {
  process.env.NP_TERMEN_MS = '2500'; const jurnal = claudeFals(BUN, { dupa: 20_000 });
  const r = await propuneCampanie({ cerere: CERERE });
  assert.equal(r.sursa, 'rezerva'); assert.ok(r.durataMs < 3000);
  await new Promise(x => setTimeout(x, 100)); assert.throws(() => process.kill(jurnal('model-unu').pid, 0), 'procesul încă trăiește');
});

test('două modele: salvează cel rapid când preferatul se îneacă, iar pierzătorul e oprit', async () => {
  process.env.NP_MODEL = 'model-unu,model-doi'; process.env.ANTHROPIC_API_KEY = 'x';
  raspunsApi = c => c.model === 'model-unu' ? [200, mesajApi(BUN), 600] : [200, mesajApi({ ...BUN, titlu: 'Al doilea' }), 50];
  assert.equal((await propuneCampanie({ cerere: CERERE })).model, 'model-unu', 'preferatul câștigă dacă vine la timp');
  raspunsApi = c => c.model === 'model-unu' ? [529, { error: { type: 'overloaded_error' } }] : [200, mesajApi(BUN), 50];
  assert.equal((await propuneCampanie({ cerere: CERERE })).model, 'model-doi');
});

test('rezultatele trecute ajung la AI doar ca totaluri', async () => {
  process.env.ANTHROPIC_API_KEY = 'x';
  await propuneCampanie({ cerere: CERERE, rezultate: { cifre: { jucatori: 44, auJucat: 31, vizite: 4 }, ultimaVizita: { porecla: 'Nava 27' }, peRunda: [{ nr: 1, jucatori: 31, reveniti: 6 }], generatLa: 1797074223000 } });
  const m = cereri[0].corp.messages[0].content;
  assert.match(m, /au jucat: 31/); assert.match(m, /au venit la stand: 4/); assert.ok(!m.includes('Nava 27') && !m.includes('1797074223000'));
});

test('cerere adevărată, cu AI-ul de pe laptop', { skip: !process.env.NP_REAL }, async t => {
  delete process.env.ANTHROPIC_BASE_URL; delete process.env.NP_MODEL; delete process.env.NP_CLAUDE_BIN;
  const r = await propuneCampanie({ cerere: CERERE }); t.diagnostic(`${r.durataMs} ms, ${r.sursa}, ${r.model}: ${r.campanie.titlu}`);
  assert.equal(r.sursa, 'claude'); assert.deepEqual([r.campanie.zi, r.campanie.ora, r.campanie.sponsor], ['marți', '17:00', 'Coca-Cola']);
});
