// Drumul complet, cu navigatoare adevărate: organizator, două ecrane mari, 3 telefoane „juriu”, 8 „sala”, stand, casa unui partener.
// Pornește singur serverul real pe 8875 (nu pe 8790, unde rulează seara adevărată), cu date într-un folder temporar.
// Rulare: node test/drum.cjs      Capturi: $DRUM_CAPTURI sau un folder temporar.      AI: cel adevărat, de pe laptop.
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { spawn } = require('child_process');
const { chromium } = require(process.env.PLAYWRIGHT || '/Users/alexandrubalasoiu/upscale-demogen/node_modules/playwright-core');

const RAD = path.join(__dirname, '..'), PORT = +process.env.PORT || 8875, LOCAL = `http://localhost:${PORT}`;
const DATE = fs.mkdtempSync(path.join(os.tmpdir(), 'np-drum-')), CAPT = process.env.DRUM_CAPTURI || path.join(DATE, 'capturi');
const CERERE = process.env.DRUM_CERERE || 'Vineri iese piesa „Rampampam” de la Minelli, Coca-Cola plătește, vrem oameni marți la 17:00.';
const MARCI = /Coca|Cola|Reclamă|Pepsi|Samsung|\bLidl\b|\bBolt\b|eMAG/i, pauza = ms => new Promise(g => setTimeout(g, ms)), t0 = Date.now();
let server, browser, nr = 0; const erori = [], note = [];
const spune = t => console.log(`  ${((Date.now() - t0) / 1000).toFixed(1).padStart(6)} s  ${t}`), nota = t => { note.push(t); spune('! ' + t); };

async function pornesteServer() {
  server = spawn(process.execPath, ['server.mjs'], { cwd: RAD, env: { ...process.env, PORT, NP_DATE: DATE, ADRESA: '' }, stdio: ['ignore', 'pipe', 'pipe'] });
  let iesire = ''; server.stdout.on('data', d => iesire += d); server.stderr.on('data', d => { iesire += d; erori.push('server: ' + String(d).trim()); });
  for (let i = 0; i < 100 && !/a pornit/.test(iesire); i++) { if (server.exitCode !== null) throw Error('Serverul nu pornește:\n' + iesire); await pauza(50); }
  return JSON.parse(fs.readFileSync(path.join(DATE, 'cheie.json'), 'utf8'));
}
/* un telefon = un profil separat de navigator */
async function telefon(nume, { mare = true, cale }) {
  const c = await browser.newContext({ viewport: mare ? { width: 390, height: 844 } : { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ro-RO', timezoneId: 'Europe/Bucharest', userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' });
  return pagina(c, nume, cale);
}
async function pagina(c, nume, adresa) {
  const p = await c.newPage(); p.nume = nume; p.setDefaultTimeout(15000);
  p.on('pageerror', e => erori.push(`${nume}: ${e.message}`)); p.on('console', m => m.type() === 'error' && !/status of (401|403|404|409|410)/.test(m.text()) && erori.push(`${nume}, consolă: ${m.text()}`));
  await p.goto(adresa); return p;
}
const poza = async (p, nume) => { const f = path.join(CAPT, `drum-${String(++nr).padStart(2, '0')}-${nume}.jpg`); await p.screenshot({ path: f, type: 'jpeg', quality: 82 }); return f; };
// butoanele aplicației pulsează, deci nu așteptăm să stea pe loc; le aducem întâi la mijloc, ca degetul omului
const apasa = async (p, ce) => { const b = p.locator(ce).first(); await b.waitFor(); await b.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await pauza(120); await b.click({ force: true }); };
const text = p => p.evaluate(() => document.body.innerText);
const cand = (p, f, arg, ms = 20000) => p.waitForFunction(f, arg, { timeout: ms, polling: 60 });
const ecranScena = (s, e, ms) => cand(s, e => document.querySelector('#e-' + e)?.classList.contains('on'), e, ms);
const stare = async () => (await fetch(LOCAL + '/api/stare?marca=1')).json();
async function fazaE(f, ms = 25000) { for (const p = Date.now(); Date.now() - p < ms; await pauza(80)) { const s = await stare(); if (s.runda.faza === f) return s; } throw Error('Nu a venit faza ' + f); }
async function faraDerulare(p) { const d = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (d > 1) nota(`${p.nume}: pagina iese în lateral cu ${d}px`); }
async function faraMarca(p, unde) { const t = await text(p), m = t.match(MARCI); assert.ok(!m, `${p.nume}, ${unde}: un telefon sub 18 ani vede „${m && m[0]}”`); }

async function drum() {
  fs.mkdirSync(CAPT, { recursive: true });
  const chei = await pornesteServer(), intrebari = JSON.parse(fs.readFileSync(path.join(RAD, 'date/intrebari.json'), 'utf8'));
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const RETEA = (await stare()).adresa; spune(`server pornit, telefoanele intră pe ${RETEA}`);
  const laCorect = q => intrebari.find(x => x.text === q.text).corect;

  /* ---------- 1. comanda, ecranele mari, standul ---------- */
  const laptop = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'ro-RO', timezoneId: 'Europe/Bucharest' });
  const org = await pagina(laptop, 'organizator', LOCAL + '/organizator');
  await org.fill('#pin', '000000'); await org.click('#f-pin button'); await cand(org, () => /greșit/i.test(document.querySelector('#pin-err').textContent)); await poza(org, 'organizator-pin-gresit');
  await org.fill('#pin', chei.pinOrganizator); await org.click('#f-pin button'); await org.waitForSelector('#tot:not([hidden])');
  const scena = await pagina(laptop, 'scena', LOCAL + '/scena'); await scena.setViewportSize({ width: 1920, height: 1080 });
  const alt = await browser.newContext({ viewport: { width: 1920, height: 1080 }, locale: 'ro-RO', timezoneId: 'Europe/Bucharest' }), scena2 = await pagina(alt, 'scena de pe alt calculator', RETEA + '/scena');
  const stand = await telefon('stand', { cale: RETEA + '/stand' }); await stand.fill('#pinCamp', chei.pinStand); await stand.click('#pin button'); await stand.waitForSelector('#lucru:not([hidden])');
  assert.equal(await scena.textContent('#adresa'), RETEA.replace('http://', '') + '/live'); await pauza(900); await poza(scena, 'scena-asteptare-goala'); await poza(stand, 'stand-gata');

  /* ---------- 2. intrarea: 3 juriu, 7 sala prin /live, unul din aplicație ---------- */
  const j = [], s = [];
  for (let i = 0; i < 3; i++) j.push(await telefon('juriu' + (i + 1), { mare: i !== 1, cale: RETEA + '/live?nava=juriu' }));
  for (let i = 0; i < 7; i++) s.push(await telefon('sala' + (i + 1), { mare: i % 2 === 0, cale: RETEA + '/live' }));
  await poza(j[0], 'live-varsta');
  const minori = [s[5], s[6]];
  await Promise.all([...j, ...s].map(async p => { await p.click(`[data-f=varsta][data-v="${minori.includes(p) ? 14 : 18}"]`); await p.waitForSelector('#lobby'); }));
  const app = await telefon('aplicatie', { cale: RETEA + '/nibiru/' });
  await app.waitForSelector('#splashVarsta:not([hidden])'); await app.waitForTimeout(700); await poza(app, 'aplicatie-varsta'); await apasa(app, '#splashVarsta [data-varsta="18"]'); await app.waitForSelector('#splash', { state: 'detached' });
  await cand(org, () => /Juriul 3 · Sala 8/.test(document.querySelector('#t-nave').textContent));
  await cand(scena, () => document.querySelector('#w-juriu').textContent === '3' && document.querySelector('#w-sala').textContent === '8'); await pauza(1800);
  await poza(scena, 'scena-11-la-bord'); await poza(j[0], 'live-asteptare'); await poza(app, 'aplicatie-acasa'); await poza(org, 'organizator-inceput');
  spune('11 jucători la bord: Juriul 3, Sala 8');

  /* ---------- 3. cererea, AI-ul, ploaia, aprobarea ---------- */
  const auriu = id => cand(org, id => document.querySelector('.urm')?.id === id && !document.querySelector('.urm').disabled, id), spatiu = async id => { await auriu(id); await pauza(1600); await org.bringToFront(); await org.keyboard.press('Space'); };
  await spatiu('b-start'); await spatiu('e-orbita'); await ecranScena(scena2, 'orbita'); await pauza(900); await poza(scena2, 'scena-orbita'); await spatiu('e-parteneri'); await ecranScena(scena2, 'parteneri'); await pauza(900); await poza(scena2, 'scena-parteneri');
  // linkul piesei, pus de organizator: raportul numără apăsările pe el
  await org.evaluate(() => document.querySelector('#i-piesa').closest('details')?.setAttribute('open', '')); await org.fill('#i-piesa', LOCAL + '/api/stare'); await org.click('#b-setari'); await cand(org, () => !document.querySelector('#b-setari').disabled);
  await auriu('b-scrie'); await org.fill('#cerere', CERERE); await org.press('#cerere', 'Enter');
  await cand(scena2, () => document.querySelector('#c-lucru').classList.contains('on') && document.querySelector('#e-campanie').classList.contains('on')); await pauza(1300); await poza(scena2, 'scena-ai-scrie');
  await cand(org, () => document.querySelector('#t-camp').textContent === 'așteaptă aprobarea', null, 35000); let st = await stare(); spune(`campania: „${st.campanie.titlu}”, ${st.campanie.loc}, ${st.campanie.zi} ${st.campanie.ora}; ${await org.textContent('#t-ai')}`);
  assert.equal(st.campanie.reclama, true); assert.equal(st.campanie.varstaMin, 18); assert.equal(st.aprobata, null); await pauza(4200); await poza(scena, 'scena-campanie'); await poza(org, 'organizator-campanie');
  assert.ok(st.urmatoarea === undefined); await auriu('b-aproba');
  for (const p of minori) await faraMarca(p, 'cât scrie AI-ul');
  const locVechi = st.campanie.loc; await org.click('#b-ploua'); await cand(scena2, () => /plou/i.test(document.querySelector('#l-text').textContent)); await pauza(700); await poza(scena2, 'scena-acum-ploua-ai');
  await cand(scena2, () => document.querySelector('#c-doua').classList.contains('on'), null, 35000); st = await stare(); spune(`ploaie: ${locVechi} → ${st.campanie.loc}; ${await org.textContent('#t-ai')}`);
  assert.equal(st.campanie.ploaie, true); assert.equal(st.campanie.loc, 'Muzeul Planetelor'); assert.ok(st.campanie.schimbari.length && st.campanie.motiv, 'scena de pe alt calculator are nevoie de „ce” și „de ce”');
  await pauza(3500); for (const x of [scena, scena2]) assert.ok((await x.textContent('#d-motiv')).length > 5, x.nume + ': lipsește „De ce”'); await poza(scena, 'scena-ploua'); await poza(scena2, 'scena-ploua-alt-calculator');
  await spatiu('b-aproba'); await cand(scena2, () => document.querySelector('#stampila').classList.contains('on') && document.querySelector('#c-una').classList.contains('on')); await pauza(1200); await poza(scena2, 'scena-aprobat');
  st = await stare(); assert.equal(st.aprobata.loc, 'Muzeul Planetelor'); await poza(app, 'aplicatie-dupa-aprobare'); for (const p of minori) await faraMarca(p, 'după aprobare'); spune('campania e aprobată');

  /* ---------- 4. prima rundă ---------- */
  const raspunde = async (p, v) => { if (p === app) { await apasa(app, `#arOv [data-ar="r|${v}"]`); } else await p.click(`[data-f=raspuns][data-v="${v}"]`); };
  await apasa(app, '.tabbar >> text=Jocuri'); await auriu('b-runda'); await spatiu('b-runda'); st = await fazaE('intrebare'); const q1 = st.runda.intrebare, bun = laCorect(q1), rau = q1.variante.find(v => v.id !== bun).id;
  assert.ok(!new RegExp(q1.variante.find(v => v.id === bun).text, 'i').test([st.campanie.titlu, st.campanie.slogan, st.campanie.artist, st.campanie.piesa, st.campanie.misiune].join(' ')), 'răspunsul e scris în campanie');
  await Promise.all([...j, ...s].map(p => p.waitForSelector('#variante'))); await ecranScena(scena2, 'intrebare'); spune(`runda 1: ${q1.text}`);
  await app.waitForSelector('.ar-alerta.sus'); await poza(app, 'aplicatie-runda-a-inceput'); await apasa(app, '.ar-alerta'); await app.waitForSelector('#arOv [data-ar^="r|"]'); await pauza(450);
  await poza(j[1], 'live-intrebare-360'); await poza(scena, 'scena-intrebare'); await poza(app, 'aplicatie-intrebare');
  await Promise.all([raspunde(j[0], bun), raspunde(j[1], bun), raspunde(j[2], rau), raspunde(s[0], bun), raspunde(s[1], rau), raspunde(s[2], bun), raspunde(s[5], bun), raspunde(s[6], rau), raspunde(app, bun)]); // s4 și s5 nu răspund: 6 din 8
  await cand(scena2, () => document.querySelector('#po-juriu').classList.contains('on') && document.querySelector('#po-sala').classList.contains('on')); await pauza(700); await poza(scena2, 'scena-au-raspuns'); await poza(j[0], 'live-raspuns-blocat');
  st = await stare(); assert.deepEqual(st.nave.map(n => [n.membri, n.raspuns]), [[3, 3], [8, 6]]);
  st = await fazaE('rezultat'); assert.equal(st.runda.rezultat.procentCorect, 67); assert.equal(st.runda.rezultat.pronosticCorect, null, 'runda din sală nu are pronostic'); assert.deepEqual(st.nave.map(n => n.multiplicator), [2, 2]);
  await ecranScena(scena2, 'rezultat'); await pauza(5200); await poza(scena2, 'scena-rezultat'); await poza(j[0], 'live-rezultat'); await poza(j[2], 'live-rezultat-gresit'); await poza(s[5], 'live-rezultat-14'); await poza(app, 'aplicatie-rezultat'); await poza(org, 'organizator-rezultat');
  for (const p of minori) { await faraMarca(p, 'la rezultat'); assert.equal(await p.locator('.qr').count(), 0); } for (const p of [...j, ...s, app]) await faraDerulare(p);
  spune(`rezultat: 67% au ghicit, stele: ${st.nave.map(n => n.nume + ' ' + n.stele).join(', ')}`);

  /* ---------- 5. codul: valid, deja folosit ---------- */
  const codDe = async p => { await p.waitForSelector('.bon .cod'); await cand(p, () => /^[A-Z0-9]{4}-\d{6}$/.test(document.querySelector('.bon .cod').textContent)); return p.textContent('.bon .cod'); };
  const scaneaza = async (cod, ms = 4000) => { await stand.waitForSelector('#verdict', { state: 'hidden' }); await stand.fill('#cod', cod.toLowerCase()); await stand.click('#mana .btn'); await stand.waitForSelector('#verdict:not([hidden])'); return stand.innerText('#verdict'); };
  await j[0].locator('.bon').scrollIntoViewIfNeeded(); await poza(j[0], 'live-cod'); const cod1 = await codDe(j[0]), inainte = await j[0].evaluate(() => NP.get('/api/eu'));
  const v1 = await scaneaza(cod1); await poza(stand, 'stand-valid'); assert.match(v1, /Valid/i); assert.match(v1, /\+\d+( de)? stele/);
  await ecranScena(scena2, 'aterizare', 5000); await j[0].waitForSelector('.peste.ater', { timeout: 8000 }); await pauza(2400); await poza(scena2, 'scena-aterizare'); await poza(j[0], 'live-ai-aterizat');
  const dupa = await j[0].evaluate(() => NP.get('/api/eu')); assert.equal(dupa.eu.ultimaRunda.multiplicator, 3); assert.equal(dupa.eu.ultimaRunda.stele * 2, inainte.eu.ultimaRunda.stele * 3); st = await stare(); assert.equal(st.cifre.vizite, 1); assert.equal(st.aprobata.ramase, st.aprobata.stoc - 1);
  const v2 = await scaneaza(cod1); await poza(stand, 'stand-deja-folosit'); assert.match(v2, /deja folosit/i); assert.match(v2, /la \d{1,2}:\d\d/); await cand(scena2, () => document.querySelector('#a-resp').classList.contains('on')); await pauza(600); await poza(scena2, 'scena-cod-respins');
  st = await stare(); assert.deepEqual([st.cifre.vizite, st.cifre.respinse], [1, 1]); spune('cod valid o dată, a doua oară „deja folosit”; vizite 1, respinse 1');
  assert.match(await scaneaza('ZZZZ-123456'), /necunoscut/i); // cod inventat
  await apasa(app, '#arOv [data-ar=cod]'); await app.waitForSelector('#arOv .ov-bilet .jos b'); await pauza(500); await poza(app, 'aplicatie-cod'); const codApp = await app.textContent('#arOv .ov-bilet .jos b'); assert.match(await scaneaza(codApp), /Valid/i); await app.waitForSelector('#arOv .ov-x3', { timeout: 8000 }); await pauza(3600); await poza(app, 'aplicatie-a-aterizat');
  for (const p of minori) await faraMarca(p, 'după scanare');

  /* ---------- 6. runda a doua: altă întrebare, oameni care revin ---------- */
  await org.waitForTimeout(500); await org.click('#b-runda'); st = await fazaE('intrebare'); assert.notEqual(st.runda.intrebare.text, q1.text, 'a doua rundă are altă întrebare'); assert.equal(st.runda.nr, 2); const bun2 = laCorect(st.runda.intrebare);
  await Promise.all([j[1], s[3]].map(async p => { await p.waitForSelector('[data-f=raspuns]'); await raspunde(p, bun2); })); spune(`runda 2: ${st.runda.intrebare.text}`);
  await pauza(4200); await org.click('#b-runda'); st = await fazaE('rezultat', 3000); assert.deepEqual([st.cifre.auJucat, st.cifre.auRevenit], [10, 1]); assert.deepEqual(st.nave.map(n => n.multiplicator), [1, 1]);

  /* ---------- 7. aplicația: semnal, pronostic, clan, premiu ---------- */
  await app.goto(RETEA + '/nibiru/#/bets'); await app.reload(); await app.waitForSelector('[data-s=semnal] [data-ar^=semnal]'); await app.waitForSelector('#splash', { state: 'detached' }); await app.waitForTimeout(700); await poza(app, 'arena-sus');
  const semnale = intrebari.filter(q => q.semnal), textSemnal = await app.textContent('[data-s=semnal] h3'), sem = semnale.find(q => q.text === textSemnal); await apasa(app, `[data-ar="semnal|${sem.corect}"]`); await app.waitForSelector('.ar-verdict'); await pauza(1500); await app.locator('[data-s=semnal]').scrollIntoViewIfNeeded(); await poza(app, 'arena-semnal');
  await apasa(app, '[data-ar="fila|pron"]'); const pv = app.locator('[data-s=pron] [data-ar^=pron]').first(); await pv.scrollIntoViewIfNeeded(); await pv.click(); await app.waitForSelector('.ar-pv.ales'); await pauza(700); await poza(app, 'arena-pronostic');
  await app.evaluate(() => scrollTo(0, 0)); await apasa(app, '[data-ar="fila|ec"]'); await pauza(400); await poza(app, 'arena-clan'); await app.fill('[data-s=ec] input[name=nume]', 'Cometa de probă'); await apasa(app, '[data-s=ec] .ar-forma .btn');
  await app.waitForSelector('#ob .ob-inv .cod'); assert.equal(await app.evaluate(() => location.hash), '#/orbita/clan', 'clanul nou deschide pagina lui'); const inv = (await app.textContent('#ob .ob-inv .cod')).trim(); assert.match(inv, /^[A-Z0-9]{4,8}$/);
  const inClan = (p, n) => cand(p, n => /Cometa de probă/.test(document.querySelector('#ob')?.innerText || '') && document.querySelectorAll('#ob .oameni li').length === n, n);
  const prieten = s[2]; await prieten.goto(`${RETEA}/nibiru/#/bets/e-${inv}`); await prieten.waitForSelector('#sheet.open .ar-foaie .btn', { timeout: 20000 }); await pauza(600); await poza(prieten, 'clan-invitatie'); await apasa(prieten, '#sheet .ar-foaie .btn'); await inClan(prieten, 2);
  await inClan(app, 2); await pauza(700); await poza(app, 'clan-doi'); await faraDerulare(app); // fără reîncărcare: omul nou apare singur
  await app.evaluate(() => { location.hash = '#/bets/ec'; }); await app.waitForSelector('[data-s=ec] .ar-nava'); await pauza(700); assert.match(await app.innerText('[data-s=ec]'), /Etapa \d din 4/); await poza(app, 'arena-clan-nava'); spune(`clan de doi, cu codul ${inv}`);
  const minor = minori[0]; await minor.goto(`${RETEA}/nibiru/#/bets/e-${inv}`); await minor.waitForSelector('#sheet.open .ar-foaie .btn', { timeout: 20000 }); await pauza(800); await apasa(minor, '#sheet .ar-foaie .btn'); await cand(minor, () => /18 ani/.test(document.querySelector('#sheet .ar-rau')?.textContent || '')); await pauza(400); await poza(minor, 'clan-refuzat-14'); await faraMarca(minor, 'în aplicație');
  await app.goto(RETEA + '/nibiru/#/premii'); await app.waitForSelector('.pr-t'); await pauza(900); await poza(app, 'premii'); assert.deepEqual(await app.locator('.pr-usa').evaluateAll(l => l.map(b => b.dataset.go)), ['abonament', 'experiente']); const puncte = (await app.evaluate(() => NP.get('/api/premii'))).puncte; assert.ok(puncte >= 150, `4 misiuni trebuie să dea cel puțin 150 Nibiru Coin, are ${puncte}`);
  await apasa(app, '[data-ar="ia|reducere"]'); await app.waitForSelector('#sheet.open .btn-primary'); await pauza(500); await poza(app, 'premiu-confirmare'); await apasa(app, '#sheet .btn-primary'); await app.waitForSelector('#arOv .ov-bilet .jos b'); await pauza(900); await poza(app, 'premiu-bon'); const codPremiu = await app.textContent('#arOv .ov-bilet .jos b');
  assert.equal((await app.evaluate(() => NP.get('/api/premii'))).puncte, puncte - 50); const v3 = await scaneaza(codPremiu); assert.match(v3, /Valid[\s\S]*Reducere 5 lei/i); await cand(app, () => /Folosit la/.test(document.querySelector('#arOv')?.innerText || ''), null, 9000); await poza(app, 'premiu-folosit'); spune(`premiu cumpărat cu 50 Nibiru Coin (avea ${puncte}) și ridicat`);

  /* ---------- 8. punctele: cardul la casă, o rundă de joc, Orbita ---------- */
  const cer = (p, cale) => p.evaluate(c => NP.get(c), cale), soldul = async () => (await cer(app, '/api/puncte')).puncte, laRuta = (p, r) => p.evaluate(r => { location.hash = '#/' + r; }, r);
  await laRuta(app, 'home'); await app.waitForSelector('.ac-module'); await pauza(900); await poza(app, 'acasa-module'); assert.equal(await app.locator('.screen.active .gtile:visible').count(), 0, 'Acasă e pe module, nu plină de jocuri');
  const casa = await telefon('casa', { cale: RETEA + '/casa' }); await casa.fill('#pinCamp', '000000'); await casa.click('#pin button'); await cand(casa, () => document.querySelector('#pinGres').textContent.length > 3); await casa.fill('#pinCamp', chei.pinStand); await casa.click('#pin button'); await casa.waitForSelector('#lista-p [data-p]'); await poza(casa, 'casa-parteneri');
  const part = (await casa.evaluate(() => fetch('/api/casa/stare').then(r => r.json()))).parteneri[0], SUMA = 120, astept = Math.min(100, Math.max(1, Math.floor(SUMA / 10 * part.multiplu))), codCard = async p => { await cand(p, () => /\d{4}/.test(document.querySelector('#acCard .ac-cod')?.textContent || '')); return (await p.textContent('#acCard .ac-cod')).trim(); };
  const incaseaza = async (cod, lei) => {
    if (await casa.isVisible('#verdict')) await casa.click('#verdict button'); if (await casa.isVisible('#inapoi')) await casa.click('#inapoi'); for (let i = 0; i < 7; i++) await casa.click('#taste [data-t="<"]');
    for (const c of String(lei)) await casa.click(`#taste [data-t="${c}"]`); await casa.click('#spre'); if (await casa.isVisible('#altCard')) await casa.click('#altCard'); await casa.fill('#cod', cod.toLowerCase()); await casa.press('#cod', 'Enter'); await casa.click('#da'); await casa.waitForSelector('#verdict:not([hidden])'); return casa.innerText('#verdict');
  };
  await casa.click(`#lista-p [data-p="${part.id}"]`); await casa.waitForSelector('#taste'); await poza(casa, 'casa-suma'); await laRuta(app, 'card'); let card = await codCard(app); await pauza(500); await poza(app, 'card'); const s0 = await soldul();
  const v4 = await incaseaza(card, SUMA), laCasa = Date.now(); assert.match(v4, new RegExp(`\\+${astept} Coin`), `casa: ${v4}`);
  await cand(app, n => document.querySelector('#acMare:not([hidden])')?.innerText.includes('+' + n), astept, 6000); const intarziere = Date.now() - laCasa; await pauza(450); await poza(casa, 'casa-puncte-date'); await poza(app, 'card-cashback'); if (intarziere > 3000) nota(`cashback-ul a apărut pe telefon după ${intarziere} ms`);
  assert.equal(await soldul(), s0 + astept); assert.match(await incaseaza(card, SUMA), /deja folosit/i); await poza(casa, 'casa-cod-folosit'); assert.equal(await soldul(), s0 + astept, 'același cod nu dă puncte de două ori');
  await laRuta(app, 'istoric'); await cand(app, n => document.querySelector('#v-istoric').innerText.includes('+' + n), astept); await pauza(400); await poza(app, 'istoric'); spune(`card la casă: ${SUMA} lei la ${part.nume} ×${part.multiplu} = +${astept} puncte, pe telefon în ${intarziere} ms; același cod, refuzat`);
  // o rundă întreagă de pescuit (50 de secunde), jucată cu degetul
  await laRuta(app, 'games'); await pauza(900); await poza(app, 'jocuri-categorii'); await laRuta(app, 'play/fish'); await app.bringToFront(); await apasa(app, '.screen.active .gi-copy .btn'); const s1 = await soldul();
  for (let i = 0; i < 24 && !(await app.locator('#modal.open').count()); i++) { await app.touchscreen.tap(90 + i * 37 % 220, 420 + i * 53 % 200); await pauza(2500); if (i === 4) await poza(app, 'joc'); }
  await app.waitForSelector('#modal.open .jc-plus', { timeout: 20000 }); await pauza(700); await poza(app, 'joc-puncte'); assert.match(await app.innerText('#modal .jc-plus'), /\+[\d.]+ Stardust în clasament/); assert.equal(await soldul(), s1, 'jocurile nu dau Nibiru Coin'); spune('o rundă de joc: ' + await app.innerText('#modal .jc-plus'));
  await laRuta(app, 'orbita'); await app.waitForSelector('#ob .ob-loc'); const orb = await cer(app, '/api/orbita'), pct = await cer(app, '/api/puncte'); assert.equal(orb.eu.puncte, pct.sezon.puncte); assert.ok(orb.eu.puncte > 0);
  await cand(app, l => document.querySelector('#ob .ob-loc h2').innerText.includes('Locul ' + l), orb.eu.loc); assert.equal((await app.textContent('#ob .ob-zile b')).trim(), String(orb.sezon.zile)); await pauza(1900); await poza(app, 'orbita'); await faraDerulare(app); assert.ok(orb.clan && orb.clan.membri.length === 2);
  spune(`Orbita: locul ${orb.eu.loc} din ${orb.eu.total}, ${orb.eu.puncte} Stardust, ${orb.sezon.zile} zile până la finală; clanul pe locul ${orb.clan.loc}`);

  /* ---------- 9. comutatorul de vârstă ---------- */
  await app.goto(RETEA + '/nibiru/#/profile'); await app.waitForSelector('#veziCa [data-varsta="14"]'); await app.waitForTimeout(900); await app.evaluate(() => scrollTo(0, 0)); await poza(app, 'varsta-18');
  const cuVarsta = async (v, nume) => { await app.goto(RETEA + '/nibiru/#/profile'); await pauza(400); await apasa(app, `#veziCa [data-varsta="${v}"]`); await cand(app, v => document.body.dataset.varsta === v, v); await app.goto(RETEA + '/nibiru/#/home'); await pauza(1800); await app.evaluate(() => scrollTo(0, 0)); await poza(app, nume); return (await app.evaluate(() => NP.get('/api/eu'))).eu; };
  let eu = await cuVarsta('14', 'varsta-14'); assert.deepEqual([eu.varsta, eu.vedeSponsor, eu.areBon], ['14', false, false]); await faraMarca(app, 'acasă la 14'); await app.goto(RETEA + '/nibiru/#/premii'); await pauza(900); await faraMarca(app, 'premii la 14'); assert.ok(!/Jucăria astronaut/.test(await text(app)));
  for (const r of ['istoric', 'castiga', 'orbita', 'orbita/clan', 'abonament', 'experiente', 'games', 'card', 'parteneri']) { await laRuta(app, r); await pauza(900); await faraMarca(app, r + ' la 14'); } await laRuta(app, 'orbita'); await pauza(900); await poza(app, 'orbita-14');
  const o14 = await cer(app, '/api/orbita'); assert.ok(o14.ok && o14.clan === null && !o14.premii.some(p => /elicopter/i.test(p.titlu)), '14–17 au premiile și clasamentul lor'); assert.equal((await cer(app, '/api/card')).ok, false, 'fără card sub 18'); assert.ok(!(await cer(app, '/api/puncte')).istoric.some(x => x.partener));
  await app.goto(RETEA + '/nibiru/#/home'); await pauza(500); eu = await cuVarsta('copil', 'varsta-copil'); assert.equal(eu.varsta, 'copil'); assert.equal(eu.puncte, 0); for (const c of ['/api/puncte', '/api/orbita', '/api/card']) assert.equal((await cer(app, c)).ok, false, 'copil: ' + c); await faraMarca(app, 'acasă la copil'); await app.goto(RETEA + '/nibiru/#/bets'); await pauza(900); assert.equal(await app.locator('[data-s=pron] .ar-pron:visible').count(), 0, 'copilul nu vede pronosticuri');
  await app.goto(RETEA + '/nibiru/#/home'); await pauza(500); eu = await cuVarsta('18', 'varsta-inapoi-18'); assert.equal(eu.vedeSponsor, true); assert.equal(eu.echipaj?.nume, 'Cometa de probă', 'întors la 18 ani, își regăsește clanul'); await cand(app, () => Arcade.np.campanie?.sponsor, null, 8000); spune('vârsta: 18 → 14 → sub 14 → 18, fără nicio marcă sub 18 ani');

  /* ---------- 10. raportul, cererea, finalul, scena nouă ---------- */
  await j[1].bringToFront(); await apasa(j[1], '[data-f=piesa]'); await pauza(600); await org.bringToFront();
  await spatiu('b-raport'); await ecranScena(scena2, 'raport'); await pauza(1600); await poza(scena2, 'scena-raport'); const rap = await org.evaluate(() => fetch('/api/org/raport').then(r => r.json())); st = await stare();
  assert.deepEqual([rap.cifre.jucatori, rap.cifre.auJucat, rap.cifre.auRevenit, rap.cifre.vizite, rap.cifre.respinse], [11, 10, 1, 3, 2]); assert.equal(rap.cifre.apasariPiesa, 1); assert.deepEqual(rap.peRunda.map(r => r.jucatori), [9, 2]);
  for (const [id, n] of [['f-jucat', 10], ['f-revenit', 1], ['f-vizite', 3], ['f-respinse', 2], ['f-premii', st.aprobata.ramase]]) assert.equal(await scena2.textContent('#' + id), String(n), 'raportul de pe scenă: ' + id);
  spune(`raport: ${JSON.stringify(rap.cifre)}`); const rp = await org.evaluate(() => fetch('/api/org/puncte/raport').then(r => r.json())); assert.ok(rp.ok && rp.date >= astept && rp.peParteneri.some(p => p.id === part.id && p.suma === SUMA && p.puncte === astept)); spune(`puncte date ${rp.date}, folosite ${rp.folosite}`);
  await spatiu('e-construit'); await ecranScena(scena2, 'construit'); await pauza(900); await poza(scena2, 'scena-ce-aveam');
  await spatiu('b-cerem'); await ecranScena(scena2, 'cerem'); await pauza(1200); await poza(scena2, 'scena-cerem'); await spatiu('b-final'); await ecranScena(scena2, 'final'); await pauza(3200); await poza(scena2, 'scena-final'); await poza(org, 'organizator-final');
  await spatiu('b-pregateste'); await org.waitForSelector('#sigur:not([hidden])'); await org.waitForTimeout(500); await poza(org, 'organizator-pregateste'); await org.click('#b-da'); await ecranScena(scena2, 'asteptare'); await pauza(3500);
  const nou = await stare(); assert.notEqual(nou.sesiune, st.sesiune); assert.equal(nou.aprobata.ramase, nou.aprobata.stoc); assert.equal(nou.runda.nr, 0); await poza(scena2, 'scena-pregatita'); await poza(j[0], 'live-dupa-pregatire');
  const r2 = await org.evaluate(() => fetch('/api/org/raport').then(r => r.json())); assert.equal(r2.anterioare.at(-1).cifre.vizite, 3); spune(`scena nouă: ${nou.cifre.jucatori} telefoane s-au întors singure; cifrele vechi sunt păstrate`); if (nou.cifre.jucatori !== 11) nota(`după „Pregătește scena” serverul vede ${nou.cifre.jucatori} jucători în loc de 11: un telefon a intrat de două ori`);

  /* ---------- 11. server oprit brusc și repornit ---------- */
  await app.evaluate(() => NP.get('/api/arena').then(a => NP.post('/api/arena/semnal', { varianta: a.semnal.variante[0].id }))); const p2 = await cer(app, '/api/puncte'); assert.ok(p2.puncte >= 25 && p2.istoric.length); // scena nouă pornește de la zero
  server.kill('SIGKILL'); await cand(j[0], () => !document.querySelector('#semnal').hidden, null, 30000); await poza(j[0], 'live-fara-semnal'); await pornesteServer(); await cand(j[0], () => document.querySelector('#semnal').hidden, null, 30000);
  const iar = await stare(); assert.equal(iar.sesiune, nou.sesiune); assert.ok(iar.cifre.jucatori >= nou.cifre.jucatori); const p3 = await cer(app, '/api/puncte'); assert.deepEqual([p3.puncte, p3.sezon.puncte, p3.istoric.map(x => x.id)], [p2.puncte, p2.sezon.puncte, p2.istoric.map(x => x.id)], 'punctele și istoricul trec de oprirea bruscă'); spune('server oprit brusc și repornit: aceeași sesiune, telefoanele revin');
}

(async () => {
  let rau = null; try { await drum(); } catch (e) { rau = e; try { for (const c of browser.contexts()) for (const p of c.pages()) await p.screenshot({ path: path.join(CAPT, `drum-EROARE-${p.nume}.jpg`), type: 'jpeg', quality: 70 }).catch(() => {}); } catch {} }
  await browser?.close().catch(() => {}); if (server && server.exitCode === null) { server.kill('SIGTERM'); await new Promise(g => { server.once('exit', g); setTimeout(g, 3000); }); }
  const altele = erori.filter(e => !/ERR_CONNECTION_REFUSED|ERR_INCOMPLETE|Failed to load resource/.test(e));
  console.log(`\nCapturi: ${CAPT}\nErori în pagini sau pe server: ${altele.length}`); [...new Set(altele)].forEach(e => console.log('  - ' + e)); note.forEach(n => console.log('  ! ' + n));
  if (!process.env.DRUM_CAPTURI) console.log(`Date de probă: ${DATE}`); else fs.rmSync(DATE, { recursive: true, force: true });
  console.log(rau ? '\nDRUMUL S-A OPRIT: ' + (rau.stack || rau) : '\nDRUMUL COMPLET: a trecut.'); process.exit(rau || altele.length ? 1 : 0);
})();
