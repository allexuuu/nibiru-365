// Probele jocului de album. Pornire: node --test test/album.test.mjs
// Alt album, încercat fără să atingi datele: ALBUM=/cale/album-nou.json înaintea comenzii de mai jos.
// Serverul de probă singur, fără restul aplicației: PROBA=1 PORT=8820 node test/album.test.mjs → http://localhost:8820/nibiru/album/proba.html
// Pagina de probă are un robot care joacă singur, deci stă aici, nu în public/: în aplicația adevărată adresa ei nu există.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { Album, citesteAlbum, albumCurat, leagaDeJoc } from '../lib/album.mjs';
import { harta, maximul, Partida, rejoaca, pune, zarul, MAX_APASARI } from '../public/nibiru/album/sim.js';
import { Fisiere, antete, citesteCorp, json } from '../lib/http.mjs';
import { codBon } from '../lib/unelte.mjs';
import { Joc } from '../lib/joc.mjs';

const RAD = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), F_ALBUM = path.join(RAD, 'test', 'album-proba.json');

/* ---------- pagina de probă ---------- */
const PAGINA = String.raw`<!doctype html>
<html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#07020f">
<link rel="icon" href="/nibiru/icon-180.png"><title>Proba jocului de album</title><link rel="stylesheet" href="/ui/ui.css"><link rel="stylesheet" href="/nibiru/album/joc.css">
<style>main{max-width:460px;margin:0 auto;padding:26px 18px 40px;display:grid;gap:14px}h1{font-size:26px}.r{display:grid;grid-template-columns:1fr 1fr;gap:12px}.btn{font-size:16px;padding:12px}#lat{max-width:1100px;margin:0 auto;padding:18px}label{display:flex;align-items:center;gap:10px;min-height:44px}select,input{font:inherit;font-size:17px}select{min-height:48px;border-radius:12px;background:#2a0a40;color:#fff;border:1px solid var(--line);padding:0 12px}.sir{display:flex;align-items:center;flex-wrap:wrap}</style></head>
<body><main><h1>Proba jocului de album</h1><p id="cine">…</p><button class="btn gold" id="deschide">Deschide albumul</button>
<div class="r"><select id="varsta" aria-label="Vârsta"><option value="18">18 ani sau peste</option><option value="14">14–17 ani</option><option value="copil">sub 14 ani</option></select><button class="btn ghost" id="nou">Jucător nou</button><button class="btn ghost" id="umple">12 jucători de probă</button><button class="btn ghost" id="reset">De la zero</button></div>
<label><input type="checkbox" id="robot"> Joacă robotul în locul meu</label></main><div id="lat"></div>
<script src="/ui/api.js"></script>
<script type="module">
import { deschide, scena, panou } from '/nibiru/album/joc.js';
const $ = id => document.getElementById(id), q = new URLSearchParams(location.search); window.proba = { zbor: null, ultima: null };
// robotul apasă pe ecran exact ca un om: aceeași cale, cu abateri de ritm și note scăpate
function robot(z, nota) {
  const facut = new Set(), zar = n => Math.random() * n, abatere = nota === 'slab' ? 9 : 5, scapa = nota === 'slab' ? .22 : nota === 'perfect' ? 0 : .05;
  (function pas() { if (z.inchisa) return; requestAnimationFrame(pas); if (z.stare !== 'zboara' || nota === 'nimic') return; const p = (performance.now() - z.t0) / 10, apasa = b => { const r = z.cv.getBoundingClientRect(), o = { pointerId: 7, pointerType: 'touch', clientX: r.left + z.cx + (b - 1) * z.LB, clientY: r.height * .9, bubbles: true, cancelable: true, buttons: 1 }; z.cv.dispatchEvent(new PointerEvent('pointerdown', o)); z.cv.dispatchEvent(new PointerEvent('pointerup', o)); };
    for (const o of z.P.O) { if (o.stare || facut.has(o) || o.t - p > 20) continue; o.lui ??= o.t + (o.tip ? -14 : 1 + zar(abatere * 2) - abatere); if (p < o.lui) continue; facut.add(o); if (!o.tip) { if (Math.random() > scapa) apasa(o.b); } else if (z.P.banda === o.b) { const rele = z.P.O.filter(x => x.tip && Math.abs(x.t - o.t) < 12).map(x => x.b), l = [0, 1, 2].find(b => !rele.includes(b)); if (l !== undefined && Math.random() > scapa) apasa(l); } } })();
}
async function cine() { const r = await NP.get('/api/eu'); $('cine').textContent = r.ok ? r.eu.porecla + ' · stele: ' + r.eu.stele : r.mesaj; if (r.ok) $('varsta').value = r.eu.varsta; }
function porneste() {
  let local; const api = { ecran: () => NP.get('/api/album'), incepe: () => NP.post('/api/album/incepe'), pauza: p => NP.post('/api/album/pauza', p), asculta: () => NP.post('/api/album/asculta'), termina: async p => { const s = await NP.post('/api/album/termina', p); window.proba.ultima = { partida: p, local, server: s }; if (q.has('jurnal')) { const z = window.proba.zbor; NP.post('/api/proba/jurnal', { navigator: navigator.userAgent.slice(0, 90), ecran: innerWidth + 'x' + innerHeight + '@' + devicePixelRatio, cadrePeSecunda: +(z.nCadre / ((performance.now() - z.t0 - 1300) / 1000)).toFixed(1), msPeCadru: +(z.desenJs / z.nCadre).toFixed(2), calitate: z.calitate, local: local.scor, server: s.rezultat?.scor, egal: JSON.stringify({ ...local, preaPrecis: 0 }) === JSON.stringify({ ...s.rezultat, preaPrecis: 0 }), sunet: z.sunet.c?.state, rau: s.mesaj }); } return s; } };
  return window.proba.joc = deschide({ api, laZbor: z => { window.proba.zbor = z; if ($('robot').checked) robot(z, q.get('robot')); }, laFinal: (p, r) => (local = { ...r }), laIesire: cine, laStele: cine, laBon: async b => { const r = await NP.get('/api/proba/bon'); alert(b.premiu + ', locul ' + b.loc + '. Codul: ' + r.cod); } });
}
$('deschide').onclick = porneste; $('nou').onclick = async () => { NP.uita(); await NP.intra({ varsta: $('varsta').value }); cine(); }; $('varsta').onchange = async () => { await NP.post('/api/varsta', { varsta: $('varsta').value }); cine(); };
$('umple').onclick = () => NP.post('/api/proba/umple'); $('reset').onclick = () => NP.post('/api/org/album/reset');
if (q.has('scena')) { document.querySelector('main').remove(); const d = document.createElement('div'); document.body.append(d); scena(d); }
else { if (q.has('panou')) document.querySelector('main').remove(); else { if (q.has('robot')) $('robot').checked = true; await NP.intra({ varsta: q.get('varsta') || '18' }); if (q.get('varsta')) await NP.post('/api/varsta', { varsta: q.get('varsta') }); await cine(); }
  if (q.has('deschide')) { const j = porneste(); if (q.has('joaca')) { const t = setInterval(() => { if (j.date) { clearInterval(t); j.joaca(); } }, 100); } } else { const p = document.createElement('section'); p.className = 'card'; $('lat').append(p); panou(p); } }
</script></body></html>`;

/* ---------- serverul de probă: un singur proces, jucători fără nume, aceleași adrese ca în aplicație ---------- */
export async function serverProba({ port = 0, fisierStare = null, album = citesteAlbum(process.env.ALBUM || F_ALBUM) } = {}) {
  let vechi = null; try { vechi = JSON.parse(fs.readFileSync(fisierStare, 'utf8')); } catch {}
  const J = new Map(vechi?.jucatori ?? []), secret = vechi?.secret ?? 'proba-' + crypto.randomUUID(), A = new Album({ album, stare: vechi?.album, laInchidere: b => b.forEach((x, i) => (x.bonId = 'b' + (i + 1))) }), F = new Fisiere(path.join(RAD, 'public'));
  const salveaza = () => fisierStare && fs.writeFileSync(fisierStare, JSON.stringify({ jucatori: [...J], secret, album: A.stareDeSalvat() }));
  const eu = j => ({ id: j.id, porecla: j.porecla, varsta: j.varsta, stele: j.stele }), scurt = b => b.bonId.toUpperCase().padStart(4, 'X');
  const CAI = {
    'POST /api/intra': (_, c) => { const t = crypto.randomBytes(12).toString('hex'), n = J.size + 1, j = { id: 'j' + n, porecla: 'Nava ' + n, varsta: String(c.varsta ?? '18'), stele: 0 }; J.set(t, j); return { token: t, eu: eu(j) }; },
    'GET /api/eu': j => ({ eu: eu(j) }), 'POST /api/varsta': (j, c) => { j.varsta = String(c.varsta); return { eu: eu(j) }; },
    'GET /api/album': j => A.clasament(j), 'POST /api/album/incepe': j => A.incepe(j), 'POST /api/album/termina': (j, c) => { const r = A.termina(j, c); j.stele += r.stele; return r; }, 'POST /api/album/pauza': (j, c) => A.pauza(j, c), 'POST /api/album/asculta': j => A.asculta(j),
    'GET /api/album/clasament': () => A.clasament(), 'GET /api/proba/bon': j => { const b = A.S.inchis?.bonuri.find(x => x.jucator === j.id); return { cod: b ? codBon(secret, scurt(b), Date.now()) : '', premiu: b?.premiu ?? '' }; },
    'POST /api/org/album/inchide': () => A.inchide(), 'POST /api/org/album/confirma': () => A.confirma(), 'POST /api/org/album/scoate': (_, c) => A.scoate(c), 'POST /api/org/album/reset': () => (A.reset(), {}), 'GET /api/org/album/raport': () => ({ raport: A.raport() }), 'POST /api/proba/jurnal': (_, c) => { console.log('jurnal', JSON.stringify(c)); return {}; },
    // 12 jucători de probă, ca să se vadă clasamentul plin și închiderea
    'POST /api/proba/umple': () => { for (let i = 1; i <= 12; i++) { const j = { id: 'p' + i, porecla: 'Proba ' + i, varsta: i % 3 ? '18' : '14' }, o = A.om(j); o.partide++; o.scor = 5200 - i * 370; o.la = Date.now() - i; o.nr = ++A.S.n; o.record = { prinse: 146 - i * 5, lovituri: i % 4, atingeri: 170 - i * 3, abatereMs: i === 2 ? 6 : 24 + i * 2, preaPrecis: i === 2 }; } A.versiune++; return {}; }
  }, FARA = /clasament$|^\/api\/(intra|org\/|proba\/(umple|jurnal))/;
  const srv = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://n'), c = u.pathname;
    try {
      if (!c.startsWith('/api/')) { if (c === '/') return void res.writeHead(302, { location: '/nibiru/album/proba.html' }).end(); if (c === '/nibiru/album/proba.html') return void res.writeHead(200, { ...antete(c), 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(PAGINA); if (!(await F.trimite(req, res, c))) { res.writeHead(404, antete(c)); res.end(); } return; }
      const f = CAI[`${req.method} ${c}`], j = J.get(/^Bearer (\S+)$/.exec(req.headers.authorization ?? '')?.[1]); if (!f) return json(res, 404, { ok: false, cod: 'adresa', mesaj: 'Adresa nu există.' });
      if (!j && !FARA.test(c)) return json(res, 401, { ok: false, cod: 'jucator_necunoscut', mesaj: 'Intră din nou în joc.' }); const corp = req.method === 'POST' ? await citesteCorp(req) : {}; json(res, 200, { ok: true, ...f(j, corp) }); salveaza();
    } catch (e) { if (!e.http) console.error(e); json(res, e.http ?? 500, { ok: false, cod: e.cod ?? 'server', mesaj: e.http ? e.message : 'Ceva n-a mers.' }); }
  });
  await new Promise((da, nu) => { srv.once('error', nu); srv.listen(port, da); }); return { A, J, port: srv.address().port, inchide: () => { srv.closeAllConnections(); return new Promise(r => srv.close(r)); } };
}

if (process.env.PROBA) {
  const port = +process.env.PORT || 8820, s = await serverProba({ port, fisierStare: process.env.NP_DATE ? path.join(process.env.NP_DATE, 'album-proba.json') : null }); console.log(`Proba albumului: http://localhost:${s.port}/nibiru/album/proba.html`);
} else await probele();

/* ---------- un jucător de probă: bate fiecare notă, se ferește de sateliți ---------- */
function joacaBine(H, samanta, { sare = 0, abatere = 0, pana = H.total } = {}) {
  const O = new Partida(H, samanta).O, zar = zarul(samanta ^ 77), ap = []; let cur = 1; const la = new Map(); for (const o of O) if (!o.tip && !(sare && zar(100) < sare)) la.set(o.t + 2 + (abatere ? zar(2 * abatere + 1) - abatere : 0), o.b);
  for (let t = 0; t < pana; t++) { if (la.has(t)) ap.push(pune(t, (cur = la.get(t)))); const S = O.filter(o => o.tip && Math.abs(o.t - t - 9) < 3); if (S.some(o => o.b === cur && o.t - t === 9)) { const l = [0, 1, 2].find(b => !S.some(o => o.b === b)); if (l !== undefined) ap.push(pune(t, (cur = l))); } } return ap;
}

async function probele() {
  const { test } = await import('node:test'), album = citesteAlbum(F_ALBUM), H = harta(album.piese), TOT = H.total * 10;
  const nou = (x = {}) => { const c = { t: Date.parse('2026-12-13T09:00:00+02:00') }; const A = new Album({ album: { ...album, clasamentExemplu: [], ...x }, acum: () => c.t }); return { A, c, j: (n, varsta = '18') => ({ id: 'j' + n, porecla: 'Nava ' + n, varsta }) }; };
  // o partidă întreagă, cu ceasul dus înainte exact cât ține jocul
  const joaca = ({ A, c }, j, o = {}) => { const r = A.incepe(j), ap = o.apasari?.(r) ?? joacaBine(H, r.partida.samanta, o), pas = o.pas ?? H.total; c.t += (o.trecut ?? pas * 10 + 1800); return A.termina(j, { id: r.partida.id, apasari: ap, pas }); };
  const refuz = (f, cod) => { try { f(); } catch (e) { assert.equal(e.cod, cod, `am primit ${e.cod}: ${e.message}`); assert.ok(e.http >= 400 && e.message); return e; } assert.fail('trebuia refuzat: ' + cod); };

  test('scorul maxim socotit e un plafon: nicio partidă nu îl trece, iar robotul ajunge la sub 2 % de el', () => { let m = 0; for (let s = 1; s < 1500; s++) { const r = rejoaca(H, s, joacaBine(H, s), H.total); assert.ok(r.scor <= maximul(H)); m = Math.max(m, r.scor); } assert.ok(m > maximul(H) * .98, `${m} din ${maximul(H)}`); });
  test('durata e între 60 și 75 de secunde, iar orice sămânță se poate juca perfect', () => {
    assert.ok(TOT >= 60_000 && TOT <= 75_000, TOT + ' ms'); let min = 1e9, max = 0;
    for (let s = 0; s < 1500; s++) { const r = rejoaca(H, s * 2654435761, joacaBine(H, (s * 2654435761) >>> 0), H.total); assert.equal(r.ratate + r.lovituri, 0); assert.equal(r.prinse, H.note); assert.ok(r.terminat); min = Math.min(min, r.scor); max = Math.max(max, r.scor); }
    assert.ok(max - min < max * .03, `maximul diferă prea mult: ${min}–${max}`);
  });
  test('simularea dă același rezultat oricum ar fi împărțită în cadre', () => {
    for (let s = 1; s < 60; s++) { const ap = joacaBine(H, s, { sare: 15, abatere: 11 }), P = new Partida(H, s, { semne: true }), zar = zarul(s); let i = 0, t = 0; while (t < H.total) { const n = Math.min(H.total, t + 1 + zar(6)); while (i < ap.length && Math.floor(ap[i] / 3) < n) { P.apasa(Math.floor(ap[i] / 3), ap[i] % 3); i++; } P.pana(n); t = n; } assert.deepEqual(P.rezultat(), rejoaca(H, s, ap, H.total)); }
  });
  test('o greșeală oprește seria, dar nu scade scorul', () => { const P = new Partida(H, 5, { semne: true }); let ult = 0; for (const a of joacaBine(H, 5, { sare: 30 })) { P.apasa(Math.floor(a / 3), a % 3); assert.ok(P.scor >= ult); ult = P.scor; } P.pana(H.total); assert.ok(P.ratate > 5 && P.serieMax < H.note && P.scor >= ult); });

  test('scorul trimis direct e refuzat', () => { const p = nou(), j = p.j(1), r = p.A.incepe(j); p.c.t += TOT + 1800; refuz(() => p.A.termina(j, { id: r.partida.id, scor: 999999 }), 'fara_partida'); const ap = joacaBine(H, r.partida.samanta), x = p.A.termina(j, { id: r.partida.id, apasari: ap, pas: H.total, scor: 999999 }); assert.equal(x.rezultat.scor, rejoaca(H, r.partida.samanta, ap, H.total).scor, 'scorul e cel recalculat'); assert.notEqual(x.rezultat.scor, 999999); assert.equal(p.A.clasament(j).eu.scor, x.rezultat.scor); });
  test('o sămânță se folosește o singură dată și doar de cine a primit-o', () => { const p = nou(), a = p.j(1), b = p.j(2), r = p.A.incepe(a); p.c.t += TOT + 1800; const d = { id: r.partida.id, apasari: joacaBine(H, r.partida.samanta), pas: H.total }; refuz(() => p.A.termina(b, d), 'straina'); p.A.termina(a, d); refuz(() => p.A.termina(a, d), 'folosita'); refuz(() => p.A.termina(a, { ...d, id: 'INVENTATA' }), 'partida'); const s = new Set(Array.from({ length: 300 }, () => p.A.incepe(p.j(3)).partida.samanta)); assert.ok(s.size > 298); });
  test('partida pornită din nou o anulează pe cea veche', () => { const p = nou(), j = p.j(1), r = p.A.incepe(j); p.A.incepe(j); p.c.t += TOT + 1800; refuz(() => p.A.termina(j, { id: r.partida.id, apasari: [], pas: H.total }), 'folosita'); });
  test('durata reală trebuie să se potrivească', () => { const p = nou(), j = p.j(1); refuz(() => joaca(p, j, { trecut: 3000 }), 'prea_scurta'); refuz(() => joaca(p, j, { trecut: TOT - 2000 }), 'prea_scurta'); refuz(() => joaca(p, j, { trecut: TOT + 60_000 }), 'prea_lunga'); assert.equal(p.A.clasament(j).eu.scor, 0); assert.ok(joaca(p, j).rezultat.terminat); assert.equal(p.A.S.respinse, 3); });
  test('apăsări care nu se pot citi sunt refuzate', () => { const p = nou({ incercariPeZi: 50 }), j = p.j(1); for (const ap of [['x'], [-1], [1.5], [300, 3], [H.total * 3 + 9], Array(MAX_APASARI + 1).fill(3), [null]]) refuz(() => joaca(p, j, { apasari: () => ap }), 'apasari'); refuz(() => joaca(p, j, { pas: H.total + 5, apasari: () => [] }), 'apasari'); });
  test('cine se oprește la jumătate rămâne cu scorul strâns', () => { const p = nou(), j = p.j(1), pas = H.piese[2].start + 300, r = joaca(p, j, { pas, apasari: x => joacaBine(H, x.partida.samanta, { pana: pas }) }); assert.equal(r.rezultat.piesa, 2); assert.equal(r.rezultat.terminat, false); assert.ok(r.record && r.rezultat.scor > 500); assert.equal(p.A.raport().pePiese[2].opriti, 1); });

  test('telefonul lăsat pe masă nu primește insignă, loc sau bon', () => {
    const p = nou(); let gata = 0; for (let i = 1; i <= 1500; i++) if (rejoaca(H, (i * 2654435761) >>> 0, [], H.total).terminat) gata++; assert.ok(gata <= 30, `fără atingeri ajung la capăt ${gata} din 1500`);
    let s = 1; while (!rejoaca(H, s, [], H.total).terminat) s++; const j = p.j(1), r = p.A.incepe(j); p.A.S.deschise[r.partida.id].samanta = s; p.c.t += TOT + 1800; const x = p.A.termina(j, { id: r.partida.id, apasari: [], pas: H.total }); // chiar și sămânța norocoasă
    assert.ok(x.rezultat.terminat && x.rezultat.scor > 0); assert.deepEqual([x.record, x.insignaNoua, x.stele, x.neatinsa, x.clasament.eu.loc], [false, false, 0, true, null]); p.A.inchide(); assert.equal(p.A.confirma().bonuri.length, 0);
  });
  test('prima notă nu vine niciodată pe banda pe care ești', () => { for (let s = 0; s < 2000; s++) assert.notEqual(new Partida(H, s).O.find(o => !o.tip).b, 1); });
  test('scutul revine doar după o piesă fără lovituri', () => { let vazute = 0; for (let s = 1; s < 400; s++) { const P = new Partida(H, s, { semne: true }); P.pana(H.total); let lovit = false, scut = 4; for (const e of P.ev) { if (e.tip === 'lovit') { lovit = true; scut--; } if (e.tip === 'scut') { assert.equal(lovit, false); scut++; vazute++; } if (e.tip === 'piesa') lovit = false; } assert.equal(P.scut, scut); } assert.ok(vazute > 5); });
  test('insigna cere tot albumul și jumătate din note', () => { const p = nou(); let s = 1, ap; for (; ; s++) { ap = joacaBine(H, s, { sare: 72 }); const r = rejoaca(H, s, ap, H.total); if (r.terminat && r.prinse * 2 < r.note) break; } const j = p.j(1), r = p.A.incepe(j); p.A.S.deschise[r.partida.id].samanta = s; p.c.t += TOT + 1800; const x = p.A.termina(j, { id: r.partida.id, apasari: ap, pas: H.total }); assert.ok(x.record && x.rezultat.terminat && !x.insignaNoua); });

  test('pauza păstrează scorul, chiar dacă omul nu se mai întoarce', () => {
    const pas = H.piese[3].start + 100, pe = (p, j) => { const r = p.A.incepe(j), d = { id: r.partida.id, apasari: joacaBine(H, r.partida.samanta, { pana: pas }), pas }; p.c.t += pas * 10 + 1500; p.A.pauza(j, d); return { d, scor: rejoaca(H, r.partida.samanta, d.apasari, pas).scor }; };
    const a = nou(), ja = a.j(1), A1 = pe(a, ja); a.c.t += 5 * 60_000; const x = a.A.termina(ja, A1.d); assert.equal(x.rezultat.scor, A1.scor, 'trimisă după cinci minute'); assert.ok(x.record);
    const b = nou(), jb = b.j(1), B1 = pe(b, jb); b.c.t += 60_000; b.A.incepe(jb); assert.equal(b.A.clasament(jb).eu.scor, B1.scor, 'aplicația închisă, apoi altă partidă');
    const c = nou(), jc = c.j(1), C1 = pe(c, jc); c.c.t += 31 * 60_000; assert.equal(c.A.clasament(jc).eu.scor, C1.scor, 'după jumătate de oră se socotește singură'); refuz(() => c.A.termina(jc, C1.d), 'folosita');
    const d = nou(), jd = d.j(1), D1 = pe(d, jd); d.A.inchide(); assert.equal(d.A.confirma().bonuri[0].scor, D1.scor, 'și la confirmare');
    const e = nou(), je = e.j(1), E1 = pe(e, je); e.c.t += 5 * 60_000; refuz(() => e.A.termina(je, { ...E1.d, pas: pas + 400 }), 'prea_lunga'); // cine a jucat mai departe are doar timpul obișnuit
    const f = nou(), jf = f.j(1), r = f.A.incepe(jf); f.c.t += 1000; refuz(() => f.A.pauza(jf, { id: r.partida.id, apasari: [], pas: 4000 }), 'pauza'); refuz(() => f.A.pauza(f.j(2), { id: r.partida.id, apasari: [], pas: 1 }), 'straina');
  });

  test('la scor egal, locul e al celui care a făcut scorul primul', () => {
    const p = nou(), [a, b, c] = [1, 2, 3].map(n => p.j(n)); p.A.incepe(a).partida; const fix = 4242, la = j => { const r = p.A.incepe(j); p.A.S.deschise[r.partida.id].samanta = fix; p.c.t += TOT + 1800; return p.A.termina(j, { id: r.partida.id, apasari: joacaBine(H, fix), pas: H.total }); };
    const r1 = la(b), r2 = la(a), r3 = la(c); assert.equal(r1.rezultat.scor, r3.rezultat.scor); assert.deepEqual(p.A.clasament().primii.slice(0, 3).map(x => x.porecla), ['Nava 2', 'Nava 1', 'Nava 3']); la(b); assert.equal(p.A.clasament(b).eu.loc, 1, 'același scor, făcut încă o dată, nu schimbă ora'); assert.equal(r2.clasament.eu.loc, 2);
  });
  test('a șasea încercare merge ca antrenament, iar a doua zi pornesc altele', () => { const p = nou(), j = p.j(1); for (let i = 0; i < 5; i++) { assert.equal(p.A.incepe(j).partida.antrenament, false); } assert.equal(p.A.clasament(j).eu.incercari.ramase, 0); const r = joaca(p, j); assert.equal(r.antrenament, true); assert.equal(r.record, false); assert.ok(r.rezultat.scor > 5000); assert.equal(p.A.clasament(j).eu.scor, 0); assert.equal(p.A.clasament(j).eu.loc, null); p.c.t += 24 * 3600e3; assert.equal(p.A.clasament(j).eu.incercari.ramase, 5); assert.ok(joaca(p, j).record); });
  test('insigna și stelele vin o singură dată, și la antrenament', () => { const p = nou({ incercariPeZi: 1 }), j = p.j(1); assert.deepEqual([joaca(p, j, { pas: 900, apasari: () => [] }).stele, joaca(p, j).stele, joaca(p, j).stele], [0, 10, 0]); assert.ok(p.A.clasament(j).eu.insigna); });
  test('vârstele: sub 14 nu se joacă, la 14–17 fără premii, albumul plătit doar de la 18', () => {
    const p = nou(), c = p.j(1, 'copil'), t = p.j(2, '14'); refuz(() => p.A.incepe(c), 'varsta'); refuz(() => p.A.asculta(c), 'varsta'); const v = p.A.clasament(c); assert.equal(v.album, null); assert.deepEqual([v.eu.poate, v.primii.length], [false, 0]);
    const x = joaca(p, t); joaca(p, p.j(3), { sare: 10 }); assert.equal(x.clasament.eu.loc, 1); assert.deepEqual(p.A.clasament(t).primii.slice(0, 2).map(r => r.porecla), ['Nava 2', null], 'are clasamentul lui'); assert.ok(!/Vinil|Tricou|Hanorac/.test(JSON.stringify(p.A.clasament(t))), 'premiile nu pleacă de pe server'); assert.equal(p.A.clasament().primii[0].porecla, 'Nava 3', 'ecranul mare');
    const d = nou({ varstaPremii: 14 }); assert.equal(joaca(d, d.j(1, '14')).clasament.eu.minor, true); d.A.inchide(); assert.equal(d.A.confirma().bonuri[0].minor, true); const pl = nou({ reclama: true, varstaPremii: 14 }); refuz(() => pl.A.incepe(pl.j(1, '14')), 'varsta'); assert.equal(pl.A.clasament(pl.j(1, '14')).eu.deLa, 18); assert.ok(!JSON.stringify(pl.A.clasament(pl.j(1, '14'))).includes(album.titlu)); });

  test('„încă N până la locul 10” e exact cât trebuie', () => { const p = nou(); for (let i = 1; i <= 10; i++) { const o = p.A.om(p.j(i)); o.scor = 1000 + i * 10; o.la = i; } const o = p.A.om(p.j(11)); o.scor = 671; o.la = 50; assert.equal(p.A.clasament(p.j(11)).eu.panaLa10, 340); assert.equal(p.A.clasament(p.j(11)).eu.loc, 11); o.scor += 339; assert.equal(p.A.clasament(p.j(11)).eu.loc, 11, 'la egalitate rămâne cel dinainte'); o.scor += 1; assert.equal(p.A.clasament(p.j(11)).eu.loc, 10); });
  test('închiderea dă exact 10 bonuri, o singură dată, fără exemple', () => {
    const luate = [], c = { t: Date.parse('2026-12-13T09:00:00+02:00') }, A = new Album({ album, acum: () => c.t, laInchidere: b => luate.push(...b) }), p = { A, c, j: (n, v = '18') => ({ id: 'j' + n, porecla: 'Nava ' + n, varsta: v }) };
    for (let i = 1; i <= 14; i++) joaca(p, p.j(i, i === 4 ? '14' : '18'), { sare: i * 4, abatere: 8 }); A.scoate({ porecla: 'Nava 1', motiv: 'Partida nu a trecut de verificare.' }); assert.ok(A.clasament().primii.some(x => x.exemplu)); refuz(() => A.confirma(), 'deschis'); A.inchide(); assert.equal(luate.length, 0, 'la închidere nu pleacă niciun cod'); assert.equal(A.clasament(p.j(2)).eu.bon, null); const prim = A.clasament().primii[0].porecla; A.scoate({ porecla: prim }); assert.notEqual(A.clasament().primii[0].porecla, prim, 'până la confirmare, următorul urcă'); const r = A.confirma(); refuz(() => A.scoate({ porecla: 'Nava 5' }), 'confirmat'); assert.equal(r.bonuri.length, 10); assert.equal(new Set(r.bonuri.map(b => b.jucator)).size, 10); assert.ok(!r.bonuri.some(b => b.jucator === 'j1')); assert.deepEqual(r.bonuri.map(b => b.loc), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); assert.deepEqual([...r.bonuri].sort((a, b) => b.scor - a.scor), r.bonuri);
    assert.equal(r.bonuri[0].premiu, 'Vinil semnat'); assert.equal(r.bonuri[2].premiu, 'Hanorac'); assert.equal(r.bonuri[9].premiu, 'Tricou'); assert.ok(!r.bonuri.some(b => b.jucator === 'j4'), 'la 14–17 ani nu sunt premii'); assert.equal(r.bonuri[0].proba, Math.floor(r.bonuri[0].scor / 2)); assert.equal(A.inchide().deja, true); assert.equal(A.confirma().deja, true); assert.equal(luate.length, 10); assert.ok(!A.clasament().primii.some(x => x.exemplu)); const dupa = joaca(p, p.j(1)); assert.equal(dupa.antrenament, true); const al = r.bonuri[4]; assert.equal(A.clasament({ id: al.jucator, porecla: al.porecla, varsta: '18' }).eu.bon.loc, al.loc);
  });
  test('cu mai puțin de 10 jucători, bonurile sunt câți jucători', () => { const p = nou(); joaca(p, p.j(1)); joaca(p, p.j(2), { sare: 20 }); p.A.incepe(p.j(3)); p.A.inchide(); assert.equal(p.A.confirma().bonuri.length, 2); });
  test('partida pornită înainte de închidere contează, cea de după nu', () => { const p = nou(), j = p.j(1), r = p.A.incepe(j); p.c.t += 1000; p.A.inchide(); p.c.t += TOT + 1800; assert.ok(p.A.termina(j, { id: r.partida.id, apasari: joacaBine(H, r.partida.samanta), pas: H.total }).record); assert.equal(joaca(p, p.j(2)).antrenament, true); assert.equal(p.A.confirma().bonuri.length, 1); });
  test('se închide singur la termen', () => { const p = nou(); joaca(p, p.j(1)); p.c.t = album.inchideLa - 1; assert.equal(p.A.clasament().inchis, null); p.c.t += 1; assert.ok(p.A.clasament().inchis); assert.equal(p.A.clasament().confirmat, null, 'codurile așteaptă un om'); assert.equal(p.A.clasament(p.j(1)).eu.bon, null); assert.equal(p.A.incepe(p.j(1)).partida.antrenament, true); });
  test('starea se salvează și se încarcă, inclusiv partida în curs', () => { const p = nou(), j = p.j(1), r = p.A.incepe(j), s = JSON.parse(JSON.stringify(p.A.stareDeSalvat())), B = new Album({ album: { ...album, clasamentExemplu: [] }, stare: s, acum: () => p.c.t }); p.c.t += TOT + 1800; assert.ok(B.termina(j, { id: r.partida.id, apasari: joacaBine(H, r.partida.samanta), pas: H.total }).record); B.reset(); assert.equal(B.clasament(j).eu.scor, 0); assert.equal(B.raport().partide, 0); });
  test('„Ascultă albumul” fără legătură nu se numără: nu a ascultat nimeni', () => { const p = nou({ linkAlbum: '' }); for (let i = 0; i < 3; i++) assert.deepEqual(p.A.asculta(p.j(1)), { link: '' }); assert.deepEqual(p.A.raport().asculta, { oameni: 0, apasari: 0 }); refuz(() => p.A.asculta(p.j(2, 'copil')), 'varsta'); });
  test('raportul numără doar ce s-a întâmplat', () => { const p = nou({ linkAlbum: 'https://exemplu.ro/album' }); joaca(p, p.j(1)); joaca(p, p.j(2, '14'), { pas: H.piese[3].start + 50, apasari: () => [pune(0, 1)] }); p.A.incepe(p.j(3)); p.A.incepe(p.j(3)); p.A.asculta(p.j(1)); p.A.asculta(p.j(1)); p.A.asculta(p.j(2, '14')); const r = p.A.raport(); assert.equal(r.oameni, 3); assert.equal(r.partide, 4); assert.equal(r.abandonate, 1); assert.equal(r.auTerminatAlbumul, 1); assert.deepEqual(r.asculta, { oameni: 2, apasari: 3 }); assert.ok(r.ceiMaiMultiSeOpresc.nr <= 4); assert.equal(r.deVerificat.length, 1, 'robotul fără nicio abatere e semnalat'); assert.ok(r.primii[0].deVerificat && r.primii[0].dinMaxim > 95 && r.primii[0].abatereMs < 8 && r.primii[0].prinse === H.note); const t0 = p.A.S.oameni.j1.record.partida; assert.equal(rejoaca(H, t0.samanta, t0.apasari, t0.pas).scor, r.primii[0].scor, 'partida se poate rejuca'); assert.equal(joacaOm(), 0, 'cine mai scapă o notă nu e semnalat');
    function joacaOm() { const q = nou(); for (let i = 1; i < 30; i++) joaca(q, q.j(i), { sare: 4, abatere: 8 }); return q.A.raport().deVerificat.length; } });
  test('un album scris greșit spune ce e greșit', () => { const bun = JSON.parse(fs.readFileSync(F_ALBUM, 'utf8')); albumCurat(bun); for (const [f, re] of [[a => (a.piese[1].ritm[0] = 'x..'), /piesa 2.*16 semne/], [a => (a.piese[0].bpm = 300), /bpm/], [a => a.premii.pop(), /locul 4/], [a => (a.inchideLa = 'mâine'), /inchideLa/], [a => (a.piese = a.piese.slice(0, 1)), /piese/], [a => (a.piese[0].culori = ['roz']), /culori/]]) { const a = structuredClone(bun); f(a); assert.throws(() => albumCurat(a), re); } });
  test('legat de motorul sălii: stele o singură dată, bonuri obișnuite, stare pe disc', () => {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'np-album-')), c = { t: Date.parse('2026-12-13T09:00:00+02:00') }, citeste = f => JSON.parse(fs.readFileSync(path.join(RAD, 'date', f), 'utf8')), joc = new Joc({ continut: { intrebari: citeste('intrebari.json'), pronosticuri: citeste('pronosticuri.json'), premii: citeste('premii.json') }, secret: 's', acum: () => c.t }), o = { cale: F_ALBUM, fisierStare: path.join(d, 'album-stare.json') };
    let L = leagaDeJoc(joc, o); const j = joc.dinToken(joc.intra({ varsta: '18' }).token), st = joc.eu(j).stele, una = () => { const r = L.incepe(j); c.t += TOT + 1800; return L.termina(j, { id: r.partida.id, apasari: joacaBine(H, r.partida.samanta, { abatere: 6 }), pas: H.total }); };
    assert.equal(una().stele, 10); una(); assert.equal(joc.eu(j).stele, st + 10); const inainte = L.ecran(j).eu; assert.ok(inainte.scor > 0); L = leagaDeJoc(joc, o); assert.deepEqual(L.ecran(j).eu, inainte, 'după repornire'); L.inchide(); assert.equal(Object.keys(joc.S.bonuri).length, 0); const b = L.confirma().bonuri; assert.equal(b.length, 1); const x = joc.S.bonuri[b[0].bonId]; assert.equal(x.premiu, `Vinil semnat · locul 1 · probă ${b[0].proba.toLocaleString('ro-RO')}`); assert.deepEqual(x.varste, ['18']); assert.equal(x.album, true); joc.pregatesteScena(); const k = joc.dinToken(joc.intra({ varsta: '18' }).token); assert.equal(k.id, j.id, 'sesiunea nouă refolosește numerele'); assert.equal(L.ecran(k).eu.scor, 0, 'dar nu și scorurile');
    const f = path.join(d, 'stricat.json'), er = console.error; fs.writeFileSync(f, '{"piese":[]}'); console.error = () => {}; const X = leagaDeJoc(joc, { ...o, cale: f }); console.error = er; refuz(() => X.ecran(k), 'album'); fs.rmSync(d, { recursive: true });
  });

  /* ---------- proba mare: o partidă întreagă, jucată cu atingeri adevărate în Chrome ---------- */
  let chromium = null; if (!process.env.FARA_CHROME) try { ({ chromium } = createRequire(import.meta.url)('/Users/alexandrubalasoiu/upscale-demogen/node_modules/playwright-core')); } catch {}
  test('aceeași partidă dă același scor în Chrome și în Node', { skip: !chromium && 'fără Chrome pe acest calculator', timeout: 150_000 }, async () => {
    const s = await serverProba(), b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
    try {
      const pag = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(), erori = []; pag.on('pageerror', e => erori.push(e.message)); pag.on('console', m => m.type() === 'error' && erori.push(m.text())); let trimis = null; pag.on('request', r => { if (r.url().endsWith('/termina')) trimis = r.postDataJSON(); });
      await pag.goto(`http://localhost:${s.port}/nibiru/album/proba.html?deschide=1&varsta=18`); await pag.tap('.ab [data-a=joaca]'); await pag.waitForFunction(() => window.proba?.zbor?.t0);
      const z = await pag.evaluate(() => { const z = window.proba.zbor, r = z.el.getBoundingClientRect(); return { t0: performance.timeOrigin + z.t0, O: z.P.O.map(o => ({ t: o.t, b: o.b, tip: o.tip })), cx: z.cx, LB: z.LB, sam: z.date.partida.samanta, y: r.height * .9 }; }), zar = zarul(z.sam), ev = [];
      for (const o of z.O) if (!o.tip && zar(100) > 12) ev.push([o.t * 10 + zar(90) - 45, o.b]); for (const o of z.O) if (o.tip) { const l = [0, 1, 2].filter(b => !z.O.some(q => q.tip && q.b === b && Math.abs(q.t - o.t) < 10)); ev.push([o.t * 10 - 120, l[0] ?? 1]); } ev.sort((a, b) => a[0] - b[0]);
      for (const [ms, b] of ev) { const d = z.t0 + ms - Date.now(); if (d > 0) await new Promise(r => setTimeout(r, d)); if (trimis) break; await pag.touchscreen.tap(z.cx + (b - 1) * z.LB, z.y); }
      await pag.waitForFunction(() => window.proba.ultima?.server, null, { timeout: 20_000 }); const r = await pag.evaluate(() => window.proba.ultima), node = rejoaca(H, z.sam, trimis.apasari, trimis.pas), { preaPrecis, ...n } = node, { preaPrecis: _, ...local } = r.local;
      assert.deepEqual(local, n, 'Chrome și Node'); assert.deepEqual(r.server.rezultat, n, 'serverul'); assert.ok(n.prinse > 60, 'a prins ' + n.prinse); assert.ok(trimis.apasari.length > 80); assert.equal(trimis.scor, undefined); assert.deepEqual(erori, []);
      const ob = await (await fetch(`http://localhost:${s.port}/api/album/clasament`)).json(); assert.equal(ob.primii.find(x => x.porecla === 'Nava 1')?.scor, n.scor); console.log(`Chrome ${local.scor} = Node ${n.scor} = server ${r.server.rezultat.scor} · ${trimis.apasari.length} apăsări · ${JSON.stringify(trimis).length} octeți trimiși`);
    } finally { await b.close(); await s.inchide(); }
  });
}
