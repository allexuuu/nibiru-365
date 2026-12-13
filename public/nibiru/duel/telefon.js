/* A doua piesă (#/piesa): două piese fără titlu, una o mai vrei o dată. Titlurile vin de la server abia după alegere.
   Datele: GET /api/duel, POST /api/duel/grup, POST /api/duel/alege. Pentru Acasă: A.duel = { date, incarca(), taci() }. */
(function () {
  'use strict';
  const A = window.Arcade, NP = window.NP; if (!A || !NP || !A.ui || !A.arena) return;
  const R = A.screens, { esc, ic } = A.ui, { $, $$ } = A.U, { fmt, nr, toast, vibreaza, linistit, schelet } = A.arena.ajut;
  const MINIM = 5000, LITERE = ['a', 'b'];   // cât trebuie ascultat din fiecare
  const S = { d: null, eroare: null, lucrez: null, la: 0, rez: null, auzit: { a: 0, b: 0 }, canta: null, pornit: 0, ocupat: false, muzica: null, ceas: 0 };
  const pune = (el, html) => { if (!el || el._h === html) return false; el._h = html; el.innerHTML = html; return true; };
  const peEcran = () => A.screen === 'piesa', varsta = () => A.np.varsta || '18', alta = l => l === 'a' ? 'b' : 'a';

  /* ---------- datele ---------- */
  function incarca() {
    if (S.lucrez) return S.lucrez; const v = varsta(); if (v === 'copil' || !NP.jucator()) return Promise.resolve();   // fără jucător încă: revenim la np:eu
    S.la = Date.now();
    return S.lucrez = A.arena.cere('get', '/api/duel').then(r => {
      if (v !== varsta()) return; if (r.ok) primeste(r); else { S.eroare = r; if (r.cod !== 'retea' && r.cod !== 'server') S.d = null; }
    }).finally(() => { S.lucrez = null; arata(); });
  }
  function primeste(r) { if (r.duel?.id !== S.d?.duel?.id) { taci(); S.auzit = { a: 0, b: 0 }; } S.d = { ...S.d, ...r }; S.eroare = null; }
  const arata = () => { deseneaza(); if (A.screen === 'home') R.home?.(A.params || {}); };
  async function trimite(cale, corp) { if (S.ocupat) return null; S.ocupat = true; try { return await A.arena.cere('post', cale, corp); } finally { S.ocupat = false; } }

  /* ---------- sunetul: o singură piesă odată ---------- */
  // modulul se aduce dinainte: pe iPhone sunetul pornește doar dacă îl cerem chiar în clipa atingerii
  const pregateste = () => import('/nibiru/duel/sunet.js').then(m => { S.muzica ||= new m.Muzica({ laStop: taci }); }).catch(() => {});
  async function canta(l) {
    if (S.ocupat || !S.d?.duel) return; if (S.canta === l) return taci(); taci(); S.canta = l; S.pornit = 0; marcheaza(); vibreaza(10);
    if (!S.muzica) await pregateste(); if (S.canta !== l) return;
    const da = S.muzica && await S.muzica.canta(S.d.duel[l]); if (S.canta !== l) return;
    if (!da || !peEcran() || document.hidden) { taci(); return da || toast('Piesa nu a pornit. Mai atinge o dată.'); }
    S.pornit = performance.now(); S.ceas = setInterval(masoara, 60); marcheaza();
  }
  function taci() { if (S.pornit) masoara(); clearInterval(S.ceas); S.canta = null; S.pornit = 0; S.muzica?.opreste(); marcheaza(); }
  function masoara() { const l = S.canta, acum = performance.now(); if (!l || !S.pornit) return; const era = S.auzit[l] >= MINIM; S.auzit[l] += acum - S.pornit; S.pornit = acum; if (!era && S.auzit[l] >= MINIM) { vibreaza(14); marcheaza(); } else inelul(l); }
  const inelul = l => { const c = $(`#du .du-disc[data-l=${l}] .du-in`); if (c) c.style.strokeDashoffset = 101 - Math.min(1, S.auzit[l] / MINIM) * 101; };
  // butoanele rămân aceleași în pagină; se schimbă doar cine cântă și ce scrie dedesubt
  function marcheaza() {
    const r = $('#du .du-ring.viu'); if (!r || !S.d?.duel) return;   // după schimbarea vârstei, duelul vechi e gol
    LITERE.forEach(l => { const b = $(`[data-l=${l}]`, r), da = S.canta === l; b.classList.toggle('canta', da); b.classList.toggle('tace', !!S.canta && !da); b.style.setProperty('--bt', 120 / (S.d.duel[l].bpm || 100) + 's'); b.setAttribute('aria-pressed', da); b.setAttribute('aria-label', `${da ? 'Oprește' : 'Ascultă'} piesa ${l.toUpperCase()}`); pune($('.du-buton', b), da ? PAUZA : ic('play')); inelul(l); });
    r.classList.toggle('inceput', !!(S.canta || S.auzit.a || S.auzit.b));
    const lipsa = LITERE.filter(l => S.auzit[l] < MINIM);
    r.classList.toggle('auzite', !lipsa.length); LITERE.forEach(l => $(`[data-l=${l}]`, r).classList.toggle('urmeaza', lipsa.length === 1 && lipsa[0] === l && S.canta !== l));
    pune($('#du .du-jos'), lipsa.length ? `<p>${lipsa.length === 2 ? 'Ascultă măcar 5 secunde din fiecare.' : `Acum ascultă piesa ${lipsa[0].toUpperCase()}.`}</p>` : `<div class="du-doua">${LITERE.map(l => `<button class="btn du-${l}" data-du="alege" data-v="${l}">Aleg ${l.toUpperCase()}</button>`).join('')}</div>`);
  }

  /* ---------- ce se vede ---------- */
  const PAUZA = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.500 5.500v13M15.500 5.500v13" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';
  const INEL = '<svg class="du-inel" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="95"/><circle class="du-in" cx="100" cy="100" r="95" pathLength="100"/></svg>';
  // după alegere, în locul literei apare coperta albumului
  const titlu = s => esc(s).replace(/[^\s]+-[^\s]+/g, m => `<span style="white-space:nowrap">${m}</span>`);   // „ne-am” nu se rupe la cratimă
  const coperta = () => S.d?.album?.coperta ? `<img class="du-cop" src="${esc(S.d.album.coperta)}" alt="">` : '';
  const disc = (l, buton, cop = '') => `<${buton ? 'button data-du="canta"' : 'div aria-hidden="true"'} class="du-disc du-${l}" data-l="${l}"><span class="du-vin"></span>${cop}${INEL}<b>${cop ? '' : l.toUpperCase()}</b>${buton ? '<span class="du-buton"></span></button>' : '</div>'}`;
  const cap = `<div class="vhead"><button class="iconbtn" data-go="home" aria-label="Înapoi">${ic('back')}</button><h1>A doua piesă</h1></div>`;
  const nota = () => { const a = S.d?.album || {}, t = [a.reclama && 'Reclamă.', a.exemplu ? 'Album de exemplu.' : [a.artist, a.titlu].filter(Boolean).map(esc).join(', ')].filter(Boolean).join(' '); return t ? `<p class="du-nota">${t}</p>` : ''; };
  const mesaj = (t, p, b = '') => `<section class="du-gol"><h2>${t}</h2><p>${p}</p>${b}</section>`;

  const intrare = d => `<p class="du-intro">Hitul îl știe toată lumea. Tu alegi ce piesă urmează.</p><div class="du-ring gand" aria-hidden="true">${disc('a')}${disc('b')}</div>
    <h2 class="du-q">${esc(d.intrebare)}</h2><div class="du-doua"><button class="btn btn-ghost" data-du="grup" data-v="da">Da</button><button class="btn btn-ghost" data-du="grup" data-v="nu">Nu</button></div>${nota()}`;
  const duel = d => `<p class="du-nota">Duelul ${fmt(d.azi.facute + 1)} din ${fmt(d.azi.total)}${d.album?.reclama ? ' · Reclamă' : ''}</p><h2 class="du-q">Pe care ai <span style="white-space:nowrap">asculta-o</span> încă o dată?</h2><div class="du-ring viu">${disc('a', 1)}${disc('b', 1)}</div><div class="du-jos" aria-live="polite"></div>`;
  function rezultat({ l, r }) {
    const la = !r.din ? 'E primul vot la duelul acesta.' : !r.laFel ? (r.din === 1 ? 'Omul dinaintea ta a ales-o pe cealaltă.' : `Ceilalți ${fmt(r.din)} au ales-o pe cealaltă.`) : `${fmt(r.laFel)} din ${fmt(r.din)} ${r.laFel === 1 ? 'a' : 'au'} ales la fel.`;
    return `<section class="du-rez"><div class="du-ring unu">${disc(l, 0, coperta())}</div><h2>Ai ales „${titlu(r.ales)}”</h2><p>Cealaltă era „${titlu(r.cealalta)}”.</p><p class="al">${la}</p></section><button class="btn btn-primary btn-lg" data-du="mai">${r.duel ? 'Următorul duel' : 'Mai departe'}</button>${nota()}`;
  }
  function gata(d) {
    const a = d.album || {}, t = d.tot, rest = t.total - t.facute, c = d.clan;
    return `<section class="du-rez gata"><div class="du-drum" role="img" aria-label="Ai făcut ${t.facute} din ${t.total} dueluri"><svg class="du-inel" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92"/><circle class="du-in" cx="100" cy="100" r="92" pathLength="100" style="stroke-dashoffset:${101 - t.facute / Math.max(1, t.total) * 101}"/></svg><b>${fmt(t.facute)}</b><span>din ${fmt(t.total)} dueluri</span></div>
      <h2>${rest > 0 ? `Gata pe azi. +${nr(d.azi.puncte, 'punct', 'puncte').replace(/^un /, '1 ')}` : 'Ai trecut prin tot albumul. Mulțumim!'}</h2>
      ${rest > 0 ? `<p>Mâine ai ${nr(Math.min(d.azi.total || rest, rest), 'duel nou', 'dueluri noi')}.</p>` : ''}
      ${d.piesaMea ? `<p class="al">${rest > 0 ? 'Până acum ții' : 'Ții'} cu <b>„${titlu(d.piesaMea)}”</b>.</p>` : ''}${c ? `<p>Clanul tău ține cu „${esc(c.piesa)}”: ${fmt(c.cati)} din ${fmt(c.din)}.</p>` : ''}</section>
      <div class="du-leg"><${a.linkAlbum ? `a href="${esc(a.linkAlbum)}" target="_blank" rel="noopener"` : 'button'} class="btn btn-ghost btn-lg" data-du="asculta">Ascultă albumul · fără puncte</${a.linkAlbum ? 'a' : 'button'}><button class="du-link" data-go="album">Jocul albumului${ic('chev')}</button></div>
      ${d.promisiune ? `<p class="du-nota">${esc(d.promisiune)}${a.exemplu ? ' Exemplu, până confirmă artistul.' : ''}</p>` : nota()}`;
  }
  function deseneaza() {
    if (!peEcran()) return; const v = $('#v-piesa'), d = S.d; if (!v) return;
    if (!$('#du', v)) v.innerHTML = `${cap}<div class="du" id="du"></div>`;
    const viu = !S.rez && d?.grup && d.duel, html = S.rez ? rezultat(S.rez) : viu ? duel(d) : d && !d.grup && d.tot.facute < d.tot.total ? intrare(d) : d ? gata(d)
      : S.eroare ? (S.eroare.cod === 'retea' ? mesaj('Fără semnal', 'Duelurile revin când revine rețeaua.') : mesaj('Încă nu', esc(S.eroare.mesaj || 'Mai încearcă puțin mai târziu.'), '<button class="btn btn-ghost" data-du="iar">Încearcă din nou</button>')) : schelet([60, 300, 56]);
    if (viu && !S.muzica) pregateste();
    v.classList.toggle('du-plin', !!viu || !S.rez && !!d && !d.grup);
    if (pune($('#du', v), html + (viu ? `<i hidden data-id="${esc(d.duel.id)}"></i>` : ''))) { aseaza(); scrollTo(0, 0); }
    marcheaza();
  }
  // cele mai mari două discuri care încap pe diagonală fără să se atingă
  function aseaza() { const r = $('#du .du-ring:not(.unu)'); if (!r) return; const w = r.clientWidth, h = r.clientHeight; if (w && h) r.style.setProperty('--d', Math.floor(Math.min(w * .7, h, w + h - Math.sqrt(2 * w * h)) - 6) + 'px'); }
  addEventListener('resize', aseaza);

  /* ---------- apăsările ---------- */
  async function alege(l) {
    const r = $('#du .du-ring'), id = S.d?.duel?.id; if (S.ocupat || !id) return; taci(); vibreaza([12, 30, 24]); r.classList.add('ales', 'ales-' + l); $$('#du .du-jos .btn').forEach(b => { b.disabled = true; });
    const [x] = await Promise.all([trimite('/api/duel/alege', { duel: id, ales: l }), new Promise(g => setTimeout(g, linistit() ? 0 : 520))]);
    if (!x || !x.ok) { r.classList.remove('ales', 'ales-' + l); $$('#du .du-jos .btn').forEach(b => { b.disabled = false; }); if (x) toast(x.cod === 'retea' ? 'Nu avem semnal. Mai încearcă.' : x.mesaj || 'Alegerea nu a ajuns. Mai încearcă.'); if (['alt_duel', 'gata_azi'].includes(x?.cod)) incarca(); return; }
    const { eu, ok, ales, cealalta, laFel, din, puncte, ...rest } = x; S.rez = { l, r: x }; primeste({ ...rest, duel: x.duel || null }); deseneaza(); if (eu) A.emit('np:eu', eu);
    const inel = $('#du .du-in'); if (inel && din) requestAnimationFrame(() => requestAnimationFrame(() => { inel.style.strokeDashoffset = 101 - laFel / din * 101; }));
  }
  async function grup(v) { const x = await trimite('/api/duel/grup', { raspuns: v }); if (!x) return; if (x.ok) { primeste(x); deseneaza(); } else { toast(x.cod === 'retea' ? 'Nu avem semnal. Mai încearcă.' : x.mesaj); if (x.cod === 'deja') incarca(); } }
  document.addEventListener('click', e => {
    const b = e.target.closest?.('#du [data-du]'); if (!b || b.disabled) return; const ce = b.dataset.du;
    if (ce === 'canta') canta(b.dataset.l); else if (ce === 'alege') alege(b.dataset.v); else if (ce === 'grup') grup(b.dataset.v); else if (ce === 'mai') { S.rez = null; deseneaza(); } else if (ce === 'iar') { S.eroare = null; deseneaza(); incarca(); }
    else if (ce === 'asculta') { NP.post('/api/album/asculta'); if (!S.d?.album?.linkAlbum) toast('Legătura apare aici când se lansează albumul.'); }
  });

  R.piesa = deseneaza;
  const start = () => NP.jucator() ? incarca() : A.np.citeste().then(incarca);
  A.on('screen:enter', id => { if (id === 'piesa' || id === 'home' && Date.now() - S.la > 15000 && !A.np.copil && A.np.varsta && NP.jucator()) start(); });
  A.on('screen:leave', id => { if (id === 'piesa') { taci(); S.rez = null; } });
  A.on('np:eu', eu => { if (!S.la && eu?.varsta !== 'copil') incarca(); });
  A.on('np:semnal', da => { if (da && (S.eroare || !S.d)) incarca(); });
  A.on('varsta:change', () => { taci(); S.d = S.eroare = S.rez = null; S.la = 0; if (peEcran()) start(); });
  // ecranul blocat sau altă aplicație: piesa se oprește pe loc
  document.addEventListener('visibilitychange', () => { if (document.hidden) taci(); else if (peEcran() && !S.rez && Date.now() - S.la > 60000) incarca(); }); addEventListener('pagehide', taci);

  setInterval(() => { if (peEcran() && !document.hidden && ['retea', 'server'].includes(S.eroare?.cod) && Date.now() - S.la > 4000) incarca(); }, 1000);

  A.duel = { date: () => S.d, incarca, taci };
})();
