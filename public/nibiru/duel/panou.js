// „A doua piesă” în /organizator: pornești duelul din sală și vezi ce piesă urmează după hit. Cifrele le numără serverul (GET /api/org/duel/raport)
// Butoanele stau pe loc, cu id: b-duel, b-duel-opreste, b-duel-scena, b-duel-sterge. Se redesenează doar textele și tabelul.
const fmt = n => Number(n || 0).toLocaleString('ro-RO'), de = (n, unu, multe) => `${fmt(n)} ${n === 1 ? unu : (n >= 20 && (n % 100 === 0 || n % 100 >= 20) ? 'de ' : '') + multe}`;
const el = (t, x = '', k = '') => { const e = document.createElement(t); e.textContent = x; if (k) e.className = k; return e; };
const STIL = `.du-v{font-size:22px;line-height:1.35;margin:10px 0 4px}.du-v b{display:block;font-size:30px;line-height:1.2}.du-b{margin:14px 0 8px;align-items:flex-end}.du-b label.c{width:230px;font-size:14px}.du-b select{min-height:44px}.du-s{min-height:24px;font-weight:700}.du-s.nu{color:#ffb3c0}
.du-t{width:100%;border-collapse:collapse;font-size:17px;margin-top:6px}.du-t th,.du-t td{padding:10px 0 10px 14px;text-align:right;border-top:1px solid rgba(255,255,255,.12);font-variant-numeric:tabular-nums}.du-t th{font-size:15px;font-weight:700;color:var(--muted);border:0}.du-t th:first-child,.du-t td:first-child{text-align:left;padding-left:0}.du-t tbody tr:first-child td{font-weight:800}
@media(max-width:700px){#duel h2{flex-wrap:wrap}#duel h2 small{margin-left:0;white-space:normal;text-align:left}.du-b label.c,.du-b .btn{width:100%}.du-t{font-size:16px}.du-t th{font-size:14px}.du-t th,.du-t td{padding-left:8px}}`;

// verdictul, în cuvinte: [ce scrie mare, ce scrie dedesubt]
export function verdict({ verdict: v, grupuri, dueluri }) {
  if (!dueluri) return ['Niciun vot încă.', 'Primele voturi vin din aplicație, de la „Albumul”.'];
  if (v.stare === 'putine' && v.piesa) return [`Încă nu știm: ${v.piesa} s-a auzit de ${v.cati} ori din ${v.minim}.`, 'Fiecare piesă trebuie să se audă destul. Mai jos e ordinea de până acum.'];
  if (v.stare === 'putine') return [`Prea puține răspunsuri: ${v.cati} din ${v.minim}.`, 'Mai jos e ordinea de până acum, nu un rezultat.'];
  if (v.stare === 'egal') return [`Încă la egalitate: ${v.piese[0]} și ${v.piese[1]}.`, 'Mai trebuie oameni ca să fie clar.'];
  return [`Următoarea piesă de împins: ${v.piesa}.`, `${v.procent} % din dueluri${grupuri[v.grup] ? ` la ${grupuri[v.grup]}` : ', de la toți'}.`];
}

export function panou(loc) {
  document.head.append(el('style', STIL));
  loc.innerHTML = `<h2>A doua piesă <small data-cati></small></h2><p class="du-v"><b data-v></b><span data-v2></span></p>
    <div class="sir du-b"><label class="c">Piesele din sală<select id="s-duel"></select></label><button class="btn tare" id="b-duel">Pornește duelul în sală</button><button class="btn" id="b-duel-opreste" disabled>Oprește</button><button class="btn" id="b-duel-scena">Arată clasamentul pe scenă</button><button class="btn spatiu" id="b-duel-sterge">Șterge voturile</button></div>
    <p class="du-s" role="status"></p><table class="du-t"></table>`;
  const q = s => loc.querySelector(s), b = { start: q('#b-duel'), stop: q('#b-duel-opreste'), scena: q('#b-duel-scena'), sterge: q('#b-duel-sterge') }, stare = q('.du-s'); let n = 0, sigur = 0, gresit = 0;
  const cere = async (cale, corp) => { try { return await (await fetch('/api/' + cale, corp ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corp) } : { cache: 'no-store' })).json(); } catch (e) { return { ok: false, mesaj: 'Nu avem legătură cu serverul.' }; } };
  const spune = t => { gresit = Date.now() + 6000; stare.className = 'du-s nu'; stare.textContent = t; };

  async function raport() {
    const r = await cere('org/duel/raport'); if (!r.ok) return r.cod !== 'pin' && spune(r.mesaj); const d = r.raport, g = d.grupuri, [mare, mic] = verdict(d);
    q('[data-cati]').textContent = `${de(d.oameni.toti, 'om', 'oameni')} · ${de(d.dueluri, 'duel', 'dueluri')}${d.album.exemplu ? ' · album de exemplu' : ''}`; q('[data-v]').textContent = mare; q('[data-v2]').textContent = mic;
    const P = [...d.piese].sort((a, b) => a.nr - b.nr), s = q('#s-duel'), per = P.flatMap((a, i) => P.slice(i + 1).map(b => [`${a.nr}-${b.nr}`, `${a.nume} și ${b.nume}`])), semn = JSON.stringify(per);
    if (s.dataset.s !== semn) { s.dataset.s = semn; s.textContent = ''; for (const [v, t] of [['', 'Cele mai puțin votate'], ...per]) { const o = el('option', t); o.value = v; s.append(o); } s.value = d.sala ? d.sala.join('-') : ''; }
    const t = q('.du-t'), cap = el('tr'), corp = el('tbody'); for (const x of ['Piesa', g.nuScurt, g.daScurt, 'Toți']) cap.append(el('th', x));
    for (const p of d.piese) { const tr = el('tr'); tr.append(el('td', p.nume)); for (const k of ['nu', 'da', 'toti']) tr.append(el('td', p[k].dueluri ? `${p[k].procent} %` : '–')); corp.append(tr); }
    const h = el('thead'); h.append(cap); t.replaceChildren(h, corp); t.hidden = !d.dueluri;
  }
  async function sala() {
    const r = await cere('duel/sala'); if (!r.ok) return; const x = r.runda, sec = x ? Math.max(0, Math.ceil((x.seTerminaLa - r.acum) / 1000)) : 0, curge = !!x && x.faza !== 'rezultat'; b.start.disabled = curge; b.stop.disabled = !x; if (Date.now() < gresit) return;
    stare.className = 'du-s'; stare.textContent = !x ? '' : x.faza === 'a' ? `Se aude piesa A, ${sec} s.` : x.faza === 'rezultat' ? `${x.rezultat.a.nume}: ${x.rezultat.a.voturi}. ${x.rezultat.b.nume}: ${x.rezultat.b.voturi}. Rezultatul e pe ecran.` : `${x.faza === 'b' ? 'Se aude piesa B' : 'Sala alege'}, ${sec} s. Au ales ${fmt(x.voturi)}.`;
  }
  const tot = () => Promise.all([raport(), sala()]), pe = (buton, f) => buton.addEventListener('click', async () => { gresit = 0; await f(); tot(); });
  pe(b.start, async () => { b.start.disabled = true; if (!q('#s-duel').dataset.s) await raport(); const [x, y] = q('#s-duel').value.split('-').map(Number), r = await cere('org/duel/porneste', y === undefined ? {} : { a: x, b: y }); if (r.ok) document.getElementById('e-duel')?.click(); else spune(r.mesaj); }); // și scena de pe același calculator trece la duel
  pe(b.stop, async () => { const r = await cere('org/duel/opreste', {}); if (!r.ok) spune(r.mesaj); });
  pe(b.scena, () => document.getElementById('e-duel')?.click());
  const renunta = () => { clearTimeout(sigur); sigur = 0; b.sterge.textContent = 'Șterge voturile'; };
  pe(b.sterge, async () => { if (!sigur) { b.sterge.textContent = 'Sigur?'; sigur = setTimeout(renunta, 4000); return; } renunta(); const r = await cere('org/duel/reset', {}); if (!r.ok) spune(r.mesaj); });
  setInterval(() => { if (!loc.offsetParent || document.hidden) return; sala(); if (n++ % 4 === 0) raport(); }, 1000);
}
