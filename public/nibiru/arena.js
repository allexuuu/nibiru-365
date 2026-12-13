/* Arena, runda din aplicație și Premiile („Folosește Nibiru Coin”). Clanul are pagina lui în orbita.js; aici stau doar drumul navei și formularele.
   Rute: #/bets · #/bets/runda · #/bets/cod · #/bets/ec · #/bets/e-<invitație> · #/premii · #/premii/<bon>
   Vorbește cu serverul doar prin NP (ui/api.js). Formatul răspunsurilor e în CONTRACT.md. */
(function () {
  'use strict';
  const A = window.Arcade, NP = window.NP; if (!A || !NP || !A.ui) return;
  const { $, $$ } = A.U, { esc, ic } = A.ui, R = A.screens;
  const ASTRO = '/nibiru/img/astronaut.webp', PLANETA = '/nibiru/sky/a/planet.webp';
  const STEA = '<svg class="ar-stea" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5 1.4-7.1-5.3-5 7.2-.9z"/></svg>';
  const UNDA = '<span class="ar-unde" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  const DURATE = { intrebare: 20000, pronostic: 12000 };
  const linistit = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

  Object.assign(A.icons, {
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    scut: '<path d="M12 3l7.5 3v5.5c0 4.6-3.1 8-7.5 9.5-4.4-1.5-7.5-4.9-7.5-9.500V6z"/><path d="M8.8 12l2.3 2.3 4.2-4.5"/>',
    trimite: '<path d="M12 15V4M8 7.500L12 3.500l4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7a1 1 0 0 0-1-1h-1"/>',
    zar: '<path d="M20 11a8 8 0 1 0-2.3 6.2"/><path d="M20 4.500V11h-6.5"/>',
    pauza: '<path d="M8.5 5.500v13M15.5 5.500v13" stroke-width="4"/>',
    nota: '<path d="M9 18V5.500l11-2V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
    bilet: '<path d="M3 7.500h18v3a1.8 1.8 0 0 0 0 3.500v3H3v-3a1.8 1.8 0 0 0 0-3.500z"/><path d="M14.5 8v1.500M14.5 11.500v1.500M14.5 15v1.5"/>',
    roata: '<circle cx="12" cy="10.5" r="7.5"/><path d="M12 3v15M4.5 10.500h15M6.7 5.200l10.6 10.600M17.3 5.200L6.7 15.800M9 21l3-10.500L15 21M7 21h10"/>',
    pahar: '<path d="M6.5 8h11l-1.3 12a1.2 1.2 0 0 1-1.2 1H9a1.2 1.2 0 0 1-1.2-1z"/><path d="M5.5 8h13M12 8l1.5-5.500H17"/>',
    tricou: '<path d="M8.5 3.500L3 6.500l2 4.5 2-.8V20.500h10V10.200l2 .8 2-4.5-5.5-3a3.5 3.5 0 0 1-7 0z"/>',
    globul: '<circle cx="12" cy="12" r="6"/><path d="M17 8.500c2.8-.4 4.7-.2 5 .7.5 1.5-3.8 4.2-9.6 6.100S1.5 17.5 1 16c-.3-1 1.4-2.6 4.3-4.2"/>',
    oras: '<path d="M4 21V9l6-3v15M10 21V4l10 4v13M2.5 21h19M13.5 10.500h3M13.5 14h3M13.5 17.500h3M6.5 12h1M6.5 15.500h1"/>',
    coduri: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.500v2.500H14zM18 18h2v2h-2zM18 14h2M14 19v1"/>',
    elice: '<path d="M4 5.500h14M11 5.500V9"/><path d="M4.500 14.500A5.500 5.500 0 0 1 10 9h3a4 4 0 0 1 4 4v.5a3 3 0 0 1-3 3H6.500a2 2 0 0 1-2-2z"/><path d="M17 12.500h4.500V10M6.500 20h9M8.500 16.500V20M13.500 16.500V20"/>',
    tinta: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>'
  });

  /* ---------- starea ecranelor ---------- */
  const S = { eu: null, arena: null, stare: null, premii: null, bon: null, dif: 0, eroare: null, faraVarsta: false, ov: null, trimit: false, vazut: {}, cand: {} };
  const acum = () => Date.now() + S.dif;
  const varsta = () => A.store.get('varsta', null);
  const runda = () => S.stare && S.stare.runda;
  const campanie = () => S.stare && S.eu && S.eu.vedeSponsor && S.stare.aprobata || null; // rămâne valabilă cât se scrie alta

  /* ---------- ajutoare ---------- */
  const fmt = n => Math.round(n || 0).toLocaleString('ro-RO');
  // „1 stea”, „19 stele”, „35 de stele”
  const nr = (n, unu, multe) => n === 1 ? (/^(stea|echipă)$/.test(unu) ? 'o ' : 'un ') + unu : fmt(n) + (n === 0 || (n % 100 > 0 && n % 100 < 20) ? ' ' : ' de ') + multe;
  const stele = (n, semn = '+') => `<span class="ar-val" aria-label="${nr(n, 'stea', 'stele')}">${semn}${fmt(n)}${STEA}</span>`;
  function durata(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60), h = Math.floor(m / 60), z = Math.floor(h / 24);
    if (z >= 2) return nr(z, 'zi', 'zile');
    if (z) return h % 24 ? `o zi și ${h % 24} h` : 'o zi';
    if (h >= 1) return `${h} h ${m % 60} min`;
    return m ? `${m}:${String(s % 60).padStart(2, '0')}` : `${s} s`;
  }
  const ora = t => new Date(t).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' });
  const pana = (t, inainte = '') => `<span class="ar-cronos">${ic('clock')}<span>${inainte}<b data-arpana="${+t}"></b></span></span>`;
  const vibreaza = t => { if (navigator.vibrate && A.store.get('haptics', true) && (navigator.userActivation || { hasBeenActive: true }).hasBeenActive) try { navigator.vibrate(t); } catch (e) {} };
  // schimbă ecranul doar unde s-a schimbat ceva, ca să nu repornească animațiile
  function pune(el, html) { if (!el || el._h === html) return false; el._h = html; el.innerHTML = html; return true; }
  // numerele care se schimbă des stau separat: dacă am reface butonul sub deget, apăsarea s-ar pierde
  const VIU = { jucatori: () => nr(S.stare.cifre ? S.stare.cifre.jucatori : 0, 'jucător', 'jucători'), raspunsuri: () => fmt(runda() && runda().raspunsuri), pronosticuri: () => fmt(runda() && runda().pronosticuri) };
  const viu = k => `<span data-viu="${k}"></span>`;
  const umpleVii = () => { if (S.stare) $$('[data-viu]').forEach(e => { const t = VIU[e.dataset.viu](); if (e.textContent !== t) e.textContent = t; }); };
  function toast(t) {
    let e = $('.ar-toast'); if (!e) { e = document.createElement('div'); e.className = 'ar-toast'; e.setAttribute('role', 'status'); document.body.append(e); }
    e.textContent = t; requestAnimationFrame(() => e.classList.add('sus')); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('sus'), 2600);
  }
  async function copiaza(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
    // pe http, în rețeaua locală, telefonul nu dă voie decât așa
    const x = document.createElement('textarea'); x.value = t; x.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(x); x.select(); x.setSelectionRange(0, 999);
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} x.remove(); return ok;
  }
  function numara(el, la, ms = 900) {
    if (!el) return; const de = +(el.dataset.n || 0); el.dataset.n = la; cancelAnimationFrame(el._r);
    if (de === la || linistit()) { el.textContent = fmt(la); return; }
    const t0 = performance.now(), pas = t => { const k = Math.min(1, (t - t0) / ms); el.textContent = fmt(de + (la - de) * (1 - Math.pow(1 - k, 3))); if (k < 1) el._r = requestAnimationFrame(pas); };
    el._r = requestAnimationFrame(pas);
  }
  // stelele pleacă din butonul apăsat și ajung la totalul din antet
  function zboara(din, n, gata) {
    const tinta = $(S.ov ? '.ov-sus .ar-cap' : '.topbar .ar-cap.cap-stele'), b = tinta && tinta.getBoundingClientRect(), a = din && din.getBoundingClientRect();
    if (!a || !b || !b.width || linistit()) { gata && gata(); return; }
    n = Math.max(6, Math.min(16, n)); const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + 20, y1 = b.top + b.height / 2; let prima = true;
    for (let i = 0; i < n; i++) {
      const e = document.createElement('i'), dx = (Math.random() - .5) * 190, dy = -30 - Math.random() * 110; e.className = 'ar-zbor'; e.innerHTML = STEA; document.body.append(e);
      e.animate([
        { transform: `translate(${x0}px,${y0}px) scale(.3)`, opacity: 0 },
        { offset: .32, transform: `translate(${x0 + dx}px,${y0 + dy}px) scale(1.25) rotate(${dx}deg)`, opacity: 1, easing: 'cubic-bezier(.6,0,.4,1)' },
        { transform: `translate(${x1}px,${y1}px) scale(.55) rotate(${dx * 2}deg)`, opacity: 1 }
      ], { duration: 850, delay: i * 45, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.4,1)' }).onfinish = () => {
        e.remove(); tinta.classList.remove('salt'); void tinta.offsetWidth; tinta.classList.add('salt'); A.sfx.coin(Math.min(i, 3));
        if (prima) { prima = false; vibreaza(15); gata && gata(); }
      };
    }
  }
  const scantei = (el, cul = '#ffd36b', n = 26) => { if (!el || linistit()) return; const r = el.getBoundingClientRect(); A.fx.burst(r.left + r.width / 2, r.top + r.height / 2, cul, n, 8); };

  /* ---------- serverul ---------- */
  async function intra(v) {
    const r = await NP.intra({ varsta: v });
    if (r.ok) { A.store.set('varsta', r.eu.varsta || v); S.faraVarsta = false; puneEu(r.eu); }
    return r;
  }
  // dacă scena a fost pregătită din nou, jucătorul vechi nu mai există: intrăm iar, cu aceeași vârstă
  async function cere(metoda, cale, corp) {
    let r = await NP[metoda](cale, corp);
    if (!r.ok && r.cod === 'jucator_necunoscut' && varsta()) { const i = await intra(varsta()); if (i.ok) r = await NP[metoda](cale, corp); }
    return r;
  }
  function puneEu(eu, tinut) {
    const inainte = S.eu; S.eu = eu; document.body.dataset.varsta = eu.varsta;
    if (!tinut) capsula();
    const x3 = e => e.ultimaRunda && e.ultimaRunda.multiplicator === 3 ? e.ultimaRunda.runda : '';
    if (inainte && inainte.id === eu.id && ((!inainte.vizitat && eu.vizitat) || (x3(eu) && x3(eu) !== x3(inainte)))) aterizat(inainte);
    // a mai fost scanat, dar are cod iar: e de la altă campanie sau de la un premiu?
    else if (eu.areBon && eu.vizitat && !S.bon) iaBon();
    if (tinut) S.deAnuntat = true; else A.emit('np:eu', eu);
  }
  async function iaEu(tinut) { S.cand.eu = Date.now(); const r = await cere('get', '/api/eu'); if (r.ok) puneEu(r.eu, tinut); return r.ok; }

  function incarca() {
    if (S.lucrez) return S.lucrez;
    S.cand.arena = Date.now();
    return S.lucrez = (async () => {
      if (!S.eu) {
        if (!NP.jucator() && !varsta()) { S.faraVarsta = true; return; }
        const r = NP.jucator() ? await cere('get', '/api/eu') : await intra(varsta());
        if (!r.ok) { if (r.cod === 'jucator_necunoscut') S.faraVarsta = true; else S.eroare = r; return; }
        S.faraVarsta = false; puneEu(r.eu);
      }
      if (S.eu.varsta === 'copil') return;
      const al = S.eu.varsta, r = await cere('get', '/api/arena');
      if (!S.eu || S.eu.varsta !== al) { S.arena = null; setTimeout(incarca); return; }
      if (r.ok) { S.arena = r; S.eroare = null; tineLocuri(); } else S.eroare = r;
    })().finally(() => { S.lucrez = null; deseneaza(); });
  }
  async function incarcaPremii() {
    S.cand.premii = Date.now(); const r = await cere('get', '/api/premii');
    if (r.ok) { S.premii = r; S.eroarePremii = null; } else S.eroarePremii = r;
    deseneaza();
  }
  async function iaBon() {
    if (S.iauBon) return; S.iauBon = true; const r = await cere('get', '/api/bon'); S.iauBon = false; S.cand.bon = Date.now();
    S.bon = r.ok && r.bon && r.bon.tip !== 'premiu' ? r.bon : S.bon && r.cod === 'retea' ? S.bon : { lipsa: true, mesaj: r.ok ? '' : r.mesaj };
    if (S.bon.folositLa && S.eu && !S.eu.vizitat) iaEu(true);
    deseneaza();
  }

  function laStare(s) {
    S.dif = s.acum - Date.now();
    const v = S.stare; S.stare = s;
    const r = s.runda, rv = v && v.runda, altaFaza = (r ? r.id + r.faza : '') !== (rv ? rv.id + rv.faza : '');
    if (v && v.sesiune !== s.sesiune) { S.bon = S.arena = S.premii = null; S.vazut = {}; iaEu(); incarca(); }
    else if (v && altaFaza) {
      if (r && r.faza === 'intrebare') vibreaza([30, 60, 30]);
      if (S.bon && (S.bon.lipsa || S.bon.folositLa) && S.ov !== 'cod') S.bon = null; // rundă nouă, poate și cod nou
      if (S.eu) iaEu(r && r.faza === 'rezultat').then(deseneaza);
      if (!r || r.faza === 'rezultat') setTimeout(incarca, 1500);
    }
    const u = s.ultimaVizita; // cineva a fost scanat la stand: eu?
    if (u && S.eu && u.porecla === S.eu.porecla && u.la !== S.vizitaLa) { S.vizitaLa = u.la; if (v || !S.eu.vizitat) iaEu(true); }
    deseneaza();
  }

  /* ---------- antetul: stele în Arena, puncte la Premii ---------- */
  function capsula() {
    if (!S.eu) return;
    if (S.deAnuntat) { S.deAnuntat = false; A.emit('np:eu', S.eu); }
    $$('.cap-stele b').forEach(b => numara(b, S.eu.stele));
    $$('.cap-puncte b').forEach(b => numara(b, S.premii ? S.premii.puncte : S.eu.puncte));
  }
  function monteaza() {
    const w = $('#wallet');
    if (w) w.insertAdjacentHTML('afterend', `<div class="wallet ar-cap cap-stele" title="Stelele dau locul în clasament">${STEA}<div class="wv"><b data-n="0">0</b><small>STELE</small></div></div>
      <div class="wallet ar-cap cap-puncte" title="Nibiru Coin se schimbă pe premii"><svg class="cap-n"><use href="#gem"/></svg><div class="wv"><b data-n="0">0</b><small>COIN</small></div></div>`);
    const m = $('main'); if (!$('#v-premii')) m.insertAdjacentHTML('beforeend', '<section class="screen view" data-screen="premii"><div class="wrap" id="v-premii"></div></section>');
    document.body.insertAdjacentHTML('beforeend', `<button class="ar-alerta" data-go="bets/runda"></button>
      <div class="ar-ov" id="arOv" role="dialog" aria-modal="true" aria-label="Runda"><div class="ov-cer"><img class="ov-pl" src="${PLANETA}" alt=""></div><div class="ov-sus"></div><div class="ov-corp"></div></div>`);
  }

  /* =====================================================================
     ECRANUL ARENA
     ===================================================================== */
  const schelet = h => `<div class="ar-schelet" aria-busy="true" aria-label="Se încarcă">${h.map(x => `<i style="height:${x}px"></i>`).join('')}</div>`;
  const gol = (t, p, buton = '') => `<div class="ar-card ar-gol"><img src="${ASTRO}" alt=""><h3>${t}</h3><p>${p}</p>${buton}</div>`;

  function arena() {
    const v = $('#v-bets'); if (!v) return;
    if (!$('#ar', v)) { v.innerHTML = '<div class="ar" id="ar"><div data-s="cap"></div><section class="ar-sec" data-s="runda" aria-label="Runda de acum"></section><section class="ar-sec" data-s="semnal"></section><section class="ar-sec" data-s="pron"></section><section class="ar-sec" data-s="ec"></section><section class="ar-sec" data-s="liga"></section></div>'; }
    const loc = k => $(`[data-s=${k}]`, v), goleste = (...k) => k.forEach(x => pune(loc(x), ''));
    if (S.faraVarsta) {
      pune(loc('cap'), gol('Câți ani ai?', 'Ca să îți arătăm doar ce ți se potrivește. Nu cerem nume, e-mail sau telefon.', `<div class="ar-varste">${[['copil', 'Sub 14 ani'], ['14', '14–17 ani'], ['18', '18 ani sau peste']].map(([k, t]) => `<button class="btn btn-ghost btn-lg" data-ar="varsta|${k}">${t}</button>`).join('')}</div>`));
      return goleste('runda', 'semnal', 'pron', 'ec', 'liga');
    }
    const a = S.arena;
    if (!a) {
      pune(loc('cap'), S.eroare ? capHtml() + faraSemnal(S.eroare) : capHtml() + schelet([190, 250, 170, 170]));
      pune(loc('runda'), S.eroare || !S.eu ? '' : rundaHtml()); return goleste('semnal', 'pron', 'ec', 'liga');
    }
    pune(loc('cap'), capHtml());
    [['runda', 'acum'], ['semnal', 'acum'], ['pron', 'pron'], ['ec', 'ec'], ['liga', 'liga']].forEach(([k, f]) => { loc(k).hidden = fila() !== f; });
    pune(loc('runda'), rundaHtml());
    pune(loc('semnal'), semnalHtml());
    pune(loc('pron'), pronHtml());
    if (!(document.activeElement && document.activeElement.closest('[data-s=ec] .ar-forma'))) pune(loc('ec'), echipajHtml());
    ligaPune(loc('liga'));
  }

  const faraSemnal = (e, iar = 'iar') => gol(e.cod === 'retea' || !e.cod ? 'Nu avem semnal' : 'Ceva n-a mers', e.cod === 'retea' || !e.mesaj ? 'Verifică internetul și mai încearcă.' : esc(e.mesaj), `<button class="btn btn-primary" data-ar="${iar}">Încearcă din nou</button>`);
  // o singură parte pe ecran, aleasă din filele de sus
  const FILE = [['acum', 'Azi'], ['pron', 'Pronosticuri'], ['ec', 'Clan'], ['liga', 'Clasament']], fila = () => S.fila || 'acum';
  function capHtml() {
    return `<div class="ar-cap-rand"><h1>Arena</h1></div><div class="ar-file" role="tablist">${FILE.map(([k, t]) => `<button role="tab" data-ar="fila|${k}" aria-selected="${fila() === k}">${t}</button>`).join('')}</div>`;
  }
  // mai am un cod nefolosit? (serverul spune „areBon” și pentru premiile cumpărate)
  const areCod = () => { const e = S.eu, b = S.bon; return !!e && e.areBon && e.varsta === '18' && (b ? !b.lipsa && !b.folositLa : !e.vizitat && !!(e.ultimaRunda || e.raspuns)); };
  const areStele = () => !!(S.eu && S.eu.ultimaRunda && S.eu.ultimaRunda.stele); // ×3 din zero e tot zero, deci atunci nu îl promitem
  const deschis = p => !p.rezultat && p.inchideLa > acum();
  function aziHtml() {
    const a = S.arena, pasi = []; if (a.semnal) pasi.push(!!a.semnal.raspunsulMeu);
    (a.pronosticuri || []).filter(deschis).forEach(p => pasi.push(!!p.alegereaMea));
    const n = pasi.filter(Boolean).length; if (!pasi.length) return '';
    if (n === pasi.length) return `<div class="ar-gata" style="margin-top:14px"><h2>Gata pe azi!</h2><p>Ai făcut tot. Mâine vine alt semnal.</p><img src="${A.media.astroSrc('cheer') || ASTRO}" alt=""></div>`;
    return `<div class="ar-azi" style="margin-top:14px" role="img" aria-label="Pe azi ai făcut ${n} din ${pasi.length}"><div class="seg-uri">${pasi.sort((x, y) => y - x).map(x => `<i class="${x ? 'da' : ''}"></i>`).join('')}</div><b>Azi: ${n} din ${pasi.length}</b></div>`;
  }

  /* ---------- runda de acum ---------- */
  const reclama = c => c && c.reclama && c.sponsor ? `<span class="ar-semn recl">Reclamă · ${esc(c.sponsor)}</span>` : '';
  function rundaHtml() {
    const r = runda(), eu = S.eu, c = campanie(); if (!eu) return '';
    const card = (cls, semn, titlu, text, jos) => `<div class="gframe ar-live ${cls}">${cls ? '' : '<span class="bulbs"></span>'}<div class="gin"><img class="pl" src="${PLANETA}" alt=""><img class="as" src="${ASTRO}" alt=""><div class="sus">${semn}</div><h2>${titlu}</h2><p>${text}</p><div class="jos">${jos}</div></div></div>`;
    const cuCod = areCod();
    if (!r || (r.faza === 'rezultat' && cuCod)) {
      if (cuCod) return card('cod', reclama(c), 'Codul tău e gata', areStele() ? 'Arată-l la stand și iei ×3.' : 'Arată-l la stand și iei premiul.', `<button class="btn btn-gold" data-go="bets/cod">Arată codul</button>`);
      if (!r) return '';
    }
    const acumS = `<span class="ar-semn"><i class="ar-punct"></i>Acum · runda ${r.nr}</span>`;
    const joaca = S.stare.cifre ? S.stare.cifre.jucatori : 0, sec = t => r.seTerminaLa ? `<div class="sec"><b data-arpana="${r.seTerminaLa}" data-scurt="1"></b><small>${t}</small></div>` : '';
    if (r.faza === 'lobby') return card('', '<span class="ar-semn"><i class="ar-punct"></i>Urmează</span>' + reclama(c), 'Runda se pregătește', joaca > 1 ? `În sală: ${viu('jucatori')}.` : 'Intră și așteaptă întrebarea.', `<button class="btn btn-primary btn-lg pulse-cta" data-go="bets/runda">Intră în rundă</button>`);
    if (r.faza === 'rezultat') { const u = eu.ultimaRunda, am = u && u.runda === r.id; return card('cod', `<span class="ar-semn">Runda ${r.nr}</span>`, 'Runda s-a terminat', am ? (u.stele ? `Ai luat ${nr(u.stele, 'stea', 'stele')}.` : 'De data asta n-ai luat stele. Nu ai pierdut nimic.') : 'Vezi ce a răspuns sala.', `<button class="btn btn-ghost" data-go="bets/runda">Vezi rezultatul</button>`); }
    const tip = r.faza === 'intrebare' ? 'raspuns' : 'pronostic', am = eu[tip] && eu[tip].runda === r.id;
    return card('', acumS + reclama(c), r.faza === 'intrebare' ? 'Runda a început' : 'Ce a ghicit sala?', am ? 'Ești în rundă. Răspunsul a plecat.' : `Au răspuns ${viu(r.faza === 'intrebare' ? 'raspunsuri' : 'pronosticuri')} până acum.`, `<button class="btn btn-primary btn-lg pulse-cta" data-go="bets/runda">${am ? 'Înapoi în rundă' : 'Intră în rundă'}</button>${sec('secunde')}`);
  }

  /* ---------- semnalul zilei ---------- */
  const sunetHtml = (src, t) => src ? `<button class="ar-sunet" data-ar="sunet|${esc(src)}"><span class="cerc">${ic('play')}</span><span>${t}</span>${UNDA}</button>` : '';
  const scurte = v => v.length % 2 === 0 && v.every(x => String(x.text).length <= 10);
  const corectSemnal = s => s.corect === true ? s.raspunsulMeu : s.corect;
  function semnalHtml() {
    const s = S.arena.semnal;
    if (!s) return gol('Azi nu e semnal', 'Revino mâine. Până atunci, ai pronosticurile de mai jos.');
    const al = s.raspunsulMeu, bun = corectSemnal(s), stiu = al && bun != null && s.corect !== false, nimerit = stiu && bun === al;
    const lista = s.variante.map((v, i) => ({ ...v, lit: 'ABCDEF'[i] })).filter(v => !stiu || S.semnalAcum || v.id === bun || v.id === al); // a doua oară, pe scurt
    return `<div class="ar-card ar-semnal"><h3>${esc(s.text)}</h3>${sunetHtml(s.audio, 'Ascultă semnalul')}
      <div class="ar-opts ${scurte(s.variante) ? 'doua' : ''}">${lista.map(v => {
        const st = !al ? '' : !stiu ? (v.id === al ? (S.trimitSemnal ? 'ales asteapta' : 'ales') : 'stins') : v.id === bun ? 'bun' : v.id === al ? 'alta' : 'stins';
        return `<button class="ar-opt ${st}" data-ar="semnal|${esc(v.id)}" ${al ? 'disabled' : ''}><span class="lit">${st === 'bun' ? ic('check') : st === 'alta' ? ic('x') : v.lit}</span><span class="tx">${esc(v.text)}</span></button>`;
      }).join('')}</div>
      ${stiu || (al && s.corect === false) ? `<div class="ar-verdict ${nimerit ? '' : 'nu'} ${S.verdictNou ? 'nou' : ''}"><span class="med">${nimerit ? STEA : ic('scut')}</span><div><b>${nimerit ? `Bravo! ${nr(s.stele, 'stea', 'stele')} la tine` : 'N-a fost asta'}</b><span>${nimerit ? 'Mâine vine alt semnal.' : 'Nu ai pierdut nimic. Mâine vine alt semnal.'}</span></div></div>` : ''}</div>`;
  }
  async function raspundeSemnal(v, buton) {
    const s = S.arena && S.arena.semnal; if (!s || s.raspunsulMeu || S.trimitSemnal) return;
    S.trimitSemnal = S.semnalAcum = true; s.raspunsulMeu = v; vibreaza(12); A.sfx.sel(); arena();
    const r = await cere('post', '/api/arena/semnal', { varianta: v }); S.trimitSemnal = false;
    if (!r.ok) { s.raspunsulMeu = null; toast(r.mesaj || 'Nu a plecat. Mai încearcă.'); arena(); return; }
    if (r.semnal) Object.assign(s, r.semnal); else if ('corect' in r) s.corect = r.corect;
    if (s.corect == null) { const a = await cere('get', '/api/arena'); if (a.ok) { S.arena = a; tineLocuri(); } }
    const x = S.arena.semnal, nimerit = corectSemnal(x) === v; S.verdictNou = true; arena(); S.verdictNou = false;
    const b = $('[data-s=semnal] .ar-opt.bun');
    if (nimerit) { vibreaza([20, 40, 60]); A.sfx.win(); scantei(b, '#5dffa0', 22); zboara(b, x.stele, () => iaEu()); } else { vibreaza(20); iaEu(); }
    setTimeout(incarca, 1400);
  }

  /* ---------- pronosticuri ---------- */
  function pronHtml() {
    const toate = S.arena.pronosticuri || [], des = toate.filter(deschis).sort((a, b) => a.inchideLa - b.inchideLa), inc = toate.filter(p => !deschis(p));
    const cap = '';
    if (!toate.length) return cap + `<div class="ar-card ar-gol"><p>Acum nu e niciun pronostic deschis. Revino mai târziu.</p></div>`;
    const arat = S.toatePron ? des.concat(inc) : des.slice(0, 3).concat(des.length ? [] : inc.slice(0, 2)), rest = toate.length - arat.length;
    return cap + `<p class="ar-fara">Alege ce crezi că se întâmplă. Dacă greșești, nu pierzi nimic.</p>` + arat.map(pronCard).join('') + (rest > 0 ? `<button class="ar-mai" data-ar="toate">${rest === 1 ? 'Încă unul' : `Încă ${fmt(rest)}`} ${ic('chev')}</button>` : '');
  }
  function pronCard(p) {
    const des = deschis(p), al = p.alegereaMea, lat = p.variante.length > 3 || p.variante.some(v => String(v.text).length > 24), alV = p.variante.find(v => v.id === al), ok = p.rezultat && p.rezultat === al;
    const jos = p.rezultat ? (ok ? `<b>Ai nimerit!</b> ${stele(alV.stele)}` : al ? 'N-a ieșit. Nu ai pierdut nimic.' : 'Pronosticul s-a încheiat.') : !des ? 'S-a închis. Afli rezultatul după eveniment.' : al ? `Dacă nimerești: ${stele(alV ? alV.stele : 0)}. Poți schimba până se închide.` : '';
    return `<article class="ar-card ar-pron"><div class="sus"><span class="ar-semn">${esc(p.eveniment)}</span>${des ? pana(p.inchideLa, 'se închide în ') : `<span class="ar-cronos">${ic('lock')} ${p.rezultat ? 'încheiat' : 'închis'}</span>`}</div>
      <h3>${esc(p.intrebare)}</h3>${p.nota ? `<p class="nota">${esc(p.nota)}</p>` : ''}
      <div class="ar-cote ${lat ? 'lat' : ''} ${al || !des ? 'cu' : ''}" style="--n:${p.variante.length}">${p.variante.map(v => `<button class="ar-pv ${v.stele > 40 ? 't3' : v.stele > 15 ? 't2' : ''} ${p.rezultat === v.id ? 'bun' : ''} ${v.id === al ? 'ales' : ''}" data-ar="pron|${esc(p.id)}|${esc(v.id)}" aria-pressed="${v.id === al}" ${des ? '' : 'disabled'}><span class="tx">${esc(v.text)}</span><span class="st" aria-label="plus ${nr(v.stele, 'stea', 'stele')}">+${fmt(v.stele)}${STEA}</span>${v.id === al ? `<span class="bifa">${ic('check')}</span>` : ''}</button>`).join('')}</div>
      ${jos ? `<div class="ar-bilet"><span>${jos}</span></div>` : ''}</article>`;
  }
  async function alegePron(id, v) {
    const p = S.arena.pronosticuri.find(x => x.id === id); if (!p || !deschis(p) || p.alegereaMea === v) return;
    const inainte = p.alegereaMea; p.alegereaMea = v; vibreaza(12); A.sfx.pop(2); arena();
    scantei($(`[data-ar="pron|${CSS.escape(id)}|${CSS.escape(v)}"] .st`) || $(`.ar-pv.ales .st`), '#ffd36b', 12);
    const r = await cere('post', '/api/arena/pronostic', { id, varianta: v });
    if (!r.ok) { if (p.alegereaMea === v) p.alegereaMea = inainte; toast(r.mesaj || 'Nu a plecat. Mai încearcă.'); }
    arena();
  }

  /* ---------- clanul: pe server încă se numește „echipaj” ---------- */
  // nava: cinci hublouri; când clanul e mai mare, ultimul spune câți mai sunt. Motorul pornește la ×2
  function navaSvg(m, aprins) {
    const loc = [0, 1, 2, 3, 4].map(i => {
      const x = 99 + i * 39, o = m[i]; if (i === 4 && m.length > 5) return `<circle cx="${x}" cy="64" r="17" fill="#8f87a6"/><circle cx="${x}" cy="64" r="14" fill="#2a0f48"/><text x="${x}" y="69" text-anchor="middle" fill="#fff" font-size="14" font-weight="800">+${m.length - 4}</text>`;
      return `<g><circle cx="${x}" cy="64" r="17" fill="${o ? (o.terminat ? '#ffd36b' : '#8f87a6') : '#6d6584'}"/><circle cx="${x}" cy="64" r="14" fill="${o ? '#2a0f48' : '#1a0d2b'}"/>${o ? `<clipPath id="arH${i}"><circle cx="${x}" cy="64" r="14"/></clipPath><image href="${ASTRO}" clip-path="url(#arH${i})" x="${x - 30}" y="52" width="60" height="94" ${o.terminat ? '' : 'opacity=".72"'}/>${o.terminat ? `<circle cx="${x + 12}" cy="50" r="8" fill="#23c46f" stroke="#fff" stroke-width="1.5"/><path d="M${x + 8.5} 50l2.6 2.6 4.6-5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>` : ''}` : `<path d="M${x - 5} 64h10M${x} 59v10" stroke="#a79bc0" stroke-width="2.2" stroke-linecap="round"/>`}</g>`;
    }).join('');
    return `<svg class="ar-nava" viewBox="-12 0 382 128" role="img" aria-label="Nava clanului, ${m.length} la bord"><defs><linearGradient id="arC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#e4e0ee"/><stop offset="1" stop-color="#9c94b2"/></linearGradient><linearGradient id="arR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7cc8"/><stop offset="1" stop-color="#c8106f"/></linearGradient><linearGradient id="arF" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff6cc"/><stop offset=".35" stop-color="#ffd34d"/><stop offset=".7" stop-color="#ff2fa8"/><stop offset="1" stop-color="#ff2fa8" stop-opacity="0"/></linearGradient></defs>
      <g class="corp"><g class="foc"><path d="${aprins ? 'M44 44Q8 46 -6 64Q8 82 44 84Z' : 'M44 56Q26 59 20 64Q26 69 44 72Z'}" fill="url(#arF)" opacity="${aprins ? 1 : .75}"/></g>
      <path d="M86 30L52 8h42l40 22zM86 98L52 120h42l40-22z" fill="url(#arR)"/><rect x="40" y="48" width="16" height="32" rx="4" fill="#4b4462"/><path d="M72 28H252c44 0 80 18 100 36-20 18-56 36-100 36H72C56 100 50 84 50 64s6-36 22-36z" fill="url(#arC)"/><path d="M296 37c24 6 43 16 56 27-13 11-32 21-56 27 9-18 9-36 0-54z" fill="url(#arR)"/><path d="M58 88h230c-12 7-24 12-36 12H72c-7 0-11-5-14-12z" fill="url(#arR)" opacity=".85"/>${loc}</g></svg>`;
  }
  // de pe laptop („localhost”) linkul ar merge doar pe laptop, deci luăm adresa pe care o știe serverul
  const linkInv = c => /^https?:/.test(c) ? c : `${/^(localhost|127\.)/.test(location.hostname) && S.stare && S.stare.adresa || location.origin}/nibiru/#/bets/e-${encodeURIComponent(c)}`;
  const MAX_CLAN = 20, codClan = e => String(e.invitatie).replace(/^.*e-/, '');
  const NUME = ['Racheta Roz', 'Cometa 7', 'Praf de stele', 'Orbita Mică', 'Luna Plină', 'Marte la Mare', 'Saturn și ai lui', 'Nava Mamă', 'Gravitație Zero'];
  // formularul „Fă un clan” / „Am un cod”, același aici și în Orbita
  function formaClan() {
    return S.cuCod ? `<form class="ar-forma" data-f="intra"><div class="ar-camp"><input class="ar-in" name="cod" autocomplete="off" autocapitalize="characters" placeholder="Codul clanului" aria-label="Codul clanului" maxlength="120" required></div><p class="ar-rau" hidden></p><button class="btn btn-primary btn-lg">Intră în clan</button><button type="button" class="btn btn-ghost btn-lg" data-ar="cucod">Fă un clan</button></form>`
      : `<form class="ar-forma" data-f="nou"><div class="ar-camp"><input class="ar-in" name="nume" autocomplete="off" value="${esc(S.numeEc = S.numeEc || A.U.pick(NUME))}" aria-label="Numele clanului" maxlength="24" required><button type="button" class="ar-zar" data-ar="zar" aria-label="Alt nume">${ic('zar')}</button></div><p class="ar-rau" hidden></p><button class="btn btn-primary btn-lg">Fă un clan</button><button type="button" class="btn btn-ghost btn-lg" data-ar="cucod">Am un cod</button></form>`;
  }
  const clanulMeu = () => S.arena && S.arena.echipaj || S.eu && S.eu.echipaj || null;
  function echipajHtml() {
    const e = clanulMeu();
    if (!e) return `<div class="ar-card ar-ec"><div class="cap"><div><h3>Nu zbura singur</h3><small>Până la ${MAX_CLAN} de prieteni într-un clan. Când răspund doi din trei, stelele se dublează.</small></div></div>${navaSvg([], false)}${formaClan()}</div>`;
    const m = e.membri || [], n = m.length, gata = m.filter(x => x.terminat).length, prag = Math.max(2, Math.ceil(n * 2 / 3)), lips = prag - gata;
    const parc = e.parcurse != null ? e.parcurse : Math.max(0, (e.etapa || 1) - 1), etapa = Math.min(4, parc + 1), sosit = parc >= 4, u = S.eu.ultimaRunda, da = n >= 2 && !!u && u.multiplicator === 2;
    const stare = sosit ? '<b>Nava a ajuns la Nibiru!</b>' : n < 2 ? 'Mai cheamă pe cineva. Nava pleacă de la doi.' : lips <= 0 ? 'Etapa e gata. Nava pornește!' : `Mai termină ${lips === 1 ? 'unul' : lips} și nava trece ${etapa < 4 ? `la etapa ${etapa + 1}` : 'la Nibiru'}.`;
    return `<div class="ar-card ar-ec"><div class="cap"><div><h3>${esc(e.nume)}</h3><small>${sosit ? 'Toate etapele sunt gata' : `Etapa ${etapa} din 4${n > 1 ? ` · gata: ${gata} din ${n}` : ''}`}</small></div></div>${navaSvg(m, da || sosit)}
      <p class="stare">${stare}</p>
      <button class="btn btn-primary btn-lg ar-vezi" data-go="orbita/clan">Vezi clanul</button></div>`;
  }
  async function trimiteForma(f) {
    const intraCod = f.dataset.f === 'intra', v = (f.elements.cod || f.elements.nume).value.trim(), rau = $('.ar-rau', f), b = $('.btn', f);
    if (v.length < 2) return; b.disabled = true; rau.hidden = true;
    const r = await (intraCod ? intraEchipaj(v) : cere('post', '/api/echipaj', { nume: v })); b.disabled = false;
    if (!r.ok) { rau.textContent = r.mesaj || 'Nu a mers. Mai încearcă.'; rau.hidden = false; vibreaza(20); return; }
    document.activeElement && document.activeElement.blur(); puneEchipaj(r, intraCod ? 'Ești în clan!' : 'Clanul e gata. Cheamă-ți prietenii.');
  }
  const intraEchipaj = v => cere('post', '/api/echipaj/intra', { invitatie: decodeURIComponent(v.replace(/^.*e-/, '')).trim() });
  function puneEchipaj(r, text) {
    if (r.echipaj) { S.arena && (S.arena.echipaj = r.echipaj); S.eu && (S.eu.echipaj = r.echipaj); }
    S.fila = 'ec'; S.cuCod = false; A.sfx.win(); vibreaza([20, 40, 40]); toast(text); arena(); A.emit('clan:change', r.echipaj); iaEu(); incarca(); A.nav('orbita/clan');
  }
  async function invita(doarCopiaza) {
    const e = clanulMeu(); if (!e) return; const url = linkInv(e.invitatie);
    if (!doarCopiaza && navigator.share) { try { await navigator.share({ title: 'Nibiru 365', text: `Hai în clanul „${e.nume}” pe Nibiru. Codul e ${codClan(e)}.`, url }); return; } catch (x) { if (x.name === 'AbortError') return; } }
    toast(await copiaza(url) ? 'Link copiat. Trimite-l prietenilor.' : `Spune-le codul: ${codClan(e)}`); A.sfx.sel(); vibreaza(12);
  }
  // linkul de invitație deschide direct întrebarea „intri în clan?”
  function cheama(cod) {
    if (S.eu.echipaj || (S.arena && S.arena.echipaj)) { toast('Ești deja într-un clan.'); A.nav('orbita/clan'); return; }
    A.sheet.open(`<div class="ar-foaie"><h3>Ai fost chemat <span style="white-space:nowrap">într-un</span> clan</h3><p>Stardust-ul vostru se adună, iar clanul are locul lui la finala din vară.</p><p class="ar-rau" hidden></p><button class="btn btn-primary btn-lg">Intră în clan</button></div>`, b => {
      $('.btn', b).onclick = async ev => { ev.currentTarget.disabled = true; const r = await intraEchipaj(cod); if (r.ok) { A.sheet.close(); puneEchipaj(r, 'Ești în clan!'); } else { const x = $('.ar-rau', b); x.textContent = r.mesaj; x.hidden = false; $('.btn', b).disabled = false; } };
    });
  }

  /* ---------- clasamentul ---------- */
  // săgețile compară cu locul de la prima deschidere de azi
  function tineLocuri() {
    const L = S.arena.liga; if (!L || !L.echipe) return; const azi = A.U.today(), v = A.store.get('liga', null), loc = {}; L.echipe.forEach(e => { loc[e.nume] = e.loc; });
    const ref = !v || v.nume !== L.nume ? loc : v.zi === azi ? v.ref : v.loc; A.store.set('liga', { nume: L.nume, zi: azi, ref, loc }); S.ref = ref;
  }
  const CULORI = [['#ff7cc8', '#8b0f4f'], ['#b98cff', '#3b1a9a'], ['#7df0ff', '#0a5a8e'], ['#ffd36b', '#b05a00'], ['#ff9a6b', '#8e1a3c']];
  const culoare = n => CULORI[[...String(n)].reduce((s, c) => (s * 33 + c.charCodeAt(0)) % 9973, 7) % CULORI.length];
  function tintaMea(e, L) {
    const pe = l => L.echipe.find(x => x.loc === l), la = [10, 3, 1].find(l => e.loc > l && pe(l)); if (!la) { const d = pe(2); return d ? `Pe primul loc, cu ${nr(Math.max(0, e.stele - d.stele), 'stea', 'stele')} în față` : 'Pe primul loc'; }
    return `încă ${fmt(pe(la).stele - e.stele + 1)}★ până la locul ${la}`;
  }
  function ligaPune(el) {
    const L = S.arena.liga; if (!L || !L.echipe) return pune(el, '');
    L.echipe.sort((a, b) => a.loc - b.loc); const eu = L.echipe.find(e => e.eu);
    const html = `<p class="ar-fara">${esc(L.nume)}, ${fmt(L.total || L.echipe.length)} în clasament. Se reia luni.</p>
      <div class="ar-lp">${L.echipe.map((e, i) => {
        const d = ((S.ref || {})[e.nume] || e.loc) - e.loc, [a, b] = culoare(e.nume);
        return `${i && e.loc > L.echipe[i - 1].loc + 1 ? '<div class="ar-salt" aria-hidden="true"></div>' : ''}<div class="ar-r l${e.loc} ${e.eu ? 'eu' : ''}" data-e="${esc(e.nume)}"><span class="loc">${e.loc}</span><span class="sag ${d > 0 ? 'sus' : d < 0 ? 'jos' : ''}" ${d ? `aria-label="${d > 0 ? 'a urcat' : 'a coborât'} ${Math.abs(d)}"` : ''}>${d ? `<svg viewBox="0 0 11 8"><path d="${d > 0 ? 'M5.5 0L11 8H0z' : 'M5.5 8L0 0h11z'}" fill="currentColor"/></svg>${Math.abs(d)}` : '–'}</span><i class="glob" style="--a:${a};--b:${b}"></i>
          <span class="num"><span>${esc(e.nume)}${e.eu ? ' · tu' : ''}</span>${e.eu ? `<small>${tintaMea(e, L)}</small>` : e.exemplu ? '<small>exemplu</small>' : ''}</span><span class="ste">${fmt(e.stele)}${STEA}</span></div>`;
      }).join('')}</div>
      ${eu ? '' : '<p class="ar-nota">Răspunde la semnal sau intră într-o rundă ca să apari aici.</p>'}<p class="ar-nota">Stelele dau doar locul în clasament. Nu cumpără nimic.${L.echipe.some(e => e.exemplu) ? ' Numele „exemplu” sunt de probă.' : ''}</p>`;
    if (el._h === html) return;
    // rândurile care își schimbă locul alunecă
    const sus = {}; $$('.ar-r', el).forEach(r => { sus[r.dataset.e] = r.offsetTop; }); pune(el, html);
    if (!linistit()) $$('.ar-r:not(.eu)', el).forEach(r => { const d = sus[r.dataset.e] - r.offsetTop; if (d) r.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.3,1,.4,1)' }); });
  }

  /* =====================================================================
     RUNDA, în foaie plină: întrebare → pronostic → rezultat → cod → aterizare
     ===================================================================== */
  const inel = cls => `<div class="ov-inel" data-inel="${cls}"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="44" pathLength="100"/></svg><b></b></div>`;
  const textAI = c => c && c.textAI ? '<p class="ar-nota">Text propus de AI, aprobat de organizator.</p>' : '';
  const reclRand = () => { const c = campanie(); return reclama(c) ? `<div class="ov-recl" style="justify-content:center">${reclama(c)}</div>` : ''; };
  function navaMea() {
    const ec = S.eu.echipaj; if (ec && (ec.membri || []).length >= 2) return { nume: ec.nume, membri: ec.membri.length, raspuns: null };
    const n = (S.stare.nave || []).find(x => x.id === S.eu.nava); return n && n.membri > 1 ? n : null;
  }
  function navaRand() {
    const n = navaMea(); if (!n) return '';
    const prag = Math.ceil(n.membri * 2 / 3);
    if (n.raspuns == null) return `<div class="ov-nava"><div class="r"><span>Clanul „${esc(n.nume)}”: dacă joacă ${prag} din ${n.membri}, stelele se dublează</span><em>×2</em></div></div>`;
    const da = n.multiplicator >= 2 || n.raspuns >= prag, l = prag - n.raspuns;
    return `<div class="ov-nava ${da ? 'da' : ''}"><div class="r"><span>${da ? `Nava „${esc(n.nume)}” are stele duble!` : `Nava „${esc(n.nume)}”: încă ${nr(l, 'răspuns', 'răspunsuri')}`}</span><em>×2</em></div><div class="ar-prag" style="--p:${Math.min(1, n.raspuns / n.membri)};--t:${prag / n.membri}"><i></i><u></u></div></div>`;
  }
  const inchisa = r => r.seTerminaLa && r.seTerminaLa <= acum();
  const plutire = stare => `<img src="${A.media.astroSrc(stare) || ASTRO}" alt="">`; // astronautul care umple golul
  const VEDERI = {
    gol: {
      schelet: () => `<div style="height:6vh"></div><div class="ov-titlu"><h2>Nu e nicio rundă acum</h2><p>Te anunțăm aici când începe următoarea.</p></div><div class="ov-pluta">${plutire('wave')}</div><button class="btn btn-primary btn-lg" data-ar="inchide">Înapoi în Arena</button>`
    },
    asteapta: { schelet: () => `<div class="ov-spatiu"></div>${schelet([90, 70, 62, 62, 62])}<div class="ov-spatiu"></div>` },
    lobby: {
      schelet: () => `${reclRand()}<div style="height:5vh"></div><div class="ov-titlu"><h2>Pregătește-te</h2><p>Întrebarea apare aici, în același timp pentru toți.</p></div><div data-o="n"></div><div class="ov-scena"><img class="as" src="${A.media.astroSrc('wave') || ASTRO}" alt=""></div>`,
      umple: c => { const j = S.stare.cifre ? S.stare.cifre.jucatori : 0; pune($('[data-o=n]', c), j ? `<p class="ov-sub"><b>${nr(j, 'jucător', 'jucători')}</b> ${j === 1 ? 'e gata' : 'sunt gata'}</p>` : ''); }
    },
    intrebare: {
      schelet: r => `${reclRand()}${inel('faza')}<h2 class="ov-q">${esc(r.intrebare.text)}</h2>${sunetHtml(r.intrebare.audio, 'Ascultă fragmentul')}<div class="ov-pluta">${plutire('think')}</div><div class="ar-opts ${scurte(r.intrebare.variante) ? 'doua' : ''}" data-o="op"></div><div data-o="nava"></div>`,
      umple: (c, r) => {
        const al = S.eu.raspuns && S.eu.raspuns.runda === r.id ? S.eu.raspuns.varianta : null, gata = inchisa(r);
        pune($('[data-o=op]', c), r.intrebare.variante.map((v, i) => `<button class="ar-opt ${al ? (v.id === al ? 'ales' : 'stins') : gata ? 'stins' : ''}" data-ar="r|${esc(v.id)}" ${al || gata ? 'disabled' : ''}><span class="lit">${v.id === al ? ic('check') : 'ABCDEF'[i]}</span><span class="tx">${esc(v.text)}</span></button>`).join(''));
        pune($('[data-o=nava]', c), `${navaRand()}<p class="ov-sub" style="margin-top:10px">${al ? `Răspunsul tău a plecat. Au răspuns ${viu('raspunsuri')}.` : gata ? 'Se numără răspunsurile…' : 'Răspunzi repede, iei mai multe stele.'}</p>`);
      }
    },
    pronostic: {
      schelet: r => `${reclRand()}${inel('faza')}<h2 class="ov-q">${esc(r.pronostic.text)}</h2><p class="ov-sub">Greșești? Nu pierzi nimic.</p><div style="height:3vh"></div><div class="ar-cote" style="--n:${r.pronostic.variante.length}" data-o="op"></div><div data-o="jos"></div><div class="ov-pluta">${plutire('wave')}</div>`,
      umple: (c, r) => {
        const al = S.eu.pronostic && S.eu.pronostic.runda === r.id ? S.eu.pronostic.varianta : null, gata = inchisa(r), o = $('[data-o=op]', c); o.classList.toggle('cu', !!al || !!gata);
        pune(o, r.pronostic.variante.map(v => `<button class="ar-pv ${v.stele > 40 ? 't3' : v.stele > 15 ? 't2' : ''} ${v.id === al ? 'ales' : ''}" data-ar="p|${esc(v.id)}" ${al || gata ? 'disabled' : ''}><span class="tx">${esc(v.text)}</span><span class="st">+${fmt(v.stele)}${STEA}</span>${v.id === al ? `<span class="bifa">${ic('check')}</span>` : ''}</button>`).join(''));
        pune($('[data-o=jos]', c), `<p class="ov-sub">${al ? `Gata. Au ales ${viu('pronosticuri')}. Urmează rezultatul.` : gata ? 'Vine rezultatul…' : 'Alege o variantă.'}</p>`);
      }
    },
    rezultat: {
      schelet: () => '<div data-o="titlu"></div><div data-o="dist"></div><div data-o="pr"></div><div class="ov-pluta" data-o="as"></div><div data-o="jos"></div>',
      umple: (c, r) => {
        const z = r.rezultat || { distributie: {} }, eu = S.eu, al = eu.raspuns && eu.raspuns.runda === r.id ? eu.raspuns.varianta : null, pr = eu.pronostic && eu.pronostic.runda === r.id ? eu.pronostic.varianta : null;
        let u = eu.ultimaRunda && eu.ultimaRunda.runda === r.id ? eu.ultimaRunda : null;
        if (!u && (al || pr)) { // serverul încă numără: mai întrebăm de câteva ori
          if (Date.now() - (S.cand.eu || 0) > 700 && (S.incerc = (S.incerc || 0) + 1) < 6) iaEu(true).then(desOv);
          u = { corect: al === z.corect, pronosticCorect: pr && pr === z.pronosticCorect, stele: null, multiplicator: 1 };
        }
        const bun = u && u.corect, n = u && u.stele;
        pune($('[data-o=titlu]', c), `<div class="ov-titlu ${bun ? 'bun' : ''}"><h2>${!u ? 'Rezultatul sălii' : bun ? 'Ai ghicit!' : u.pronosticCorect ? 'Ai prevăzut sala!' : al ? 'N-a fost asta' : 'Fără răspuns'}</h2><p>${!u ? 'Ai intrat mai târziu. Prinzi runda următoare.' : bun ? 'Stelele au plecat spre tine.' : u.pronosticCorect ? 'Răspunsul n-a fost bun, dar stelele vin.' : 'Nu ai pierdut nimic.'}</p></div>${n ? `<div class="ov-castig" style="margin-top:14px"><span class="n">+<span data-n="0">0</span>${STEA}</span>${u.multiplicator > 1 ? `<span class="x">×${u.multiplicator}</span>` : ''}</div>` : ''}`);
        const tot = Object.values(z.distributie || {}).reduce((a, b) => a + b, 0);
        if (pune($('[data-o=dist]', c), `<div class="ov-dist"><div class="h"><span>${esc(r.intrebare.text)}</span></div>${r.intrebare.variante.map(v => { const k = (z.distributie || {})[v.id] || 0; return `<div class="v ${v.id === z.corect ? 'bun' : ''}" style="--p:0" data-p="${tot ? k / tot : 0}"><i></i>${v.id === z.corect ? ic('check') : ''}<span>${esc(v.text)}</span>${v.id === al ? '<small>tu</small>' : ''}<b>${fmt(k)}</b></div>`; }).join('')}</div>`)) requestAnimationFrame(() => requestAnimationFrame(() => $$('.v', c).forEach(x => x.style.setProperty('--p', x.dataset.p))));
        pune($('[data-o=as]', c), plutire(bun ? 'cheer' : 'wave'));
        const pv = r.pronostic.variante.find(v => v.id === z.pronosticCorect);
        pune($('[data-o=pr]', c), z.procentCorect == null ? '' : `<div class="ov-pr ${u && u.pronosticCorect ? 'da' : ''}">${ic(u && u.pronosticCorect ? 'check' : 'tinta')}<span>Au ghicit <b>${fmt(z.procentCorect)}%</b> din sală.${u && u.pronosticCorect ? ' Ai prevăzut asta!' : ''}</span>${u && u.pronosticCorect && pv ? stele(pv.stele) : ''}</div>`);
        const cc = campanie();
        pune($('[data-o=jos]', c), `<div style="display:flex;flex-direction:column;gap:11px">${areCod() ? `<button class="btn btn-gold btn-lg pulse-cta" data-ar="cod">Ia codul tău</button>` : '<button class="btn btn-primary btn-lg" data-ar="inchide">Înapoi în Arena</button>'}${cc && /^https?:/.test(cc.linkPiesa || '') ? `<a class="ov-asc" href="${esc(cc.linkPiesa)}" target="_blank" rel="noopener" data-ar="piesa">${ic('nota')}<span>Ascultă piesa întreagă<br><small>fără puncte, fără stele</small></span></a>` : ''}</div>`);
        if (n != null && u && !S.vazut['r' + r.id]) { // o singură dată: sunet, stele care zboară, total nou
          S.vazut['r' + r.id] = 1; const nEl = $('.ov-castig .n span', c);
          if (n) { A.sfx.win(); vibreaza([25, 50, 80]); numara(nEl, n); scantei($('.ov-titlu', c), '#ffd36b', 46); setTimeout(() => zboara($('.ov-castig', c), n / 2, capsula), 750); } else { A.sfx.pop(0); capsula(); }
        } else { const e = $('.ov-castig .n span', c); if (e && e.textContent === '0' && n) { e.dataset.n = n; e.textContent = fmt(n); } }
      }
    },
    cod: {
      schelet: () => `${reclRand()}<div class="ov-titlu"><h2 data-o="t">Arată-l la stand</h2></div><div data-o="bilet"></div><div data-o="premiu"></div>`,
      umple: c => {
        const b = S.bon, cc = campanie();
        if (!b) { iaBon(); pune($('[data-o=bilet]', c), schelet([340])); return; }
        if (b.lipsa) { pune($('[data-o=t]', c), 'Încă puțin'); pune($('[data-o=bilet]', c), gol('Codul nu e gata', esc(b.mesaj || 'Joacă o rundă și îl primești aici.'), '<button class="btn btn-primary" data-ar="inchide">Înapoi în Arena</button>')); pune($('[data-o=premiu]', c), ''); return; }
        pune($('[data-o=t]', c), 'Arată-l la stand'); biletHtml($('[data-o=bilet]', c), b);
        pune($('[data-o=premiu]', c), `<div style="display:flex;flex-direction:column;gap:11px"><div class="ov-premiu"><span class="pi">${ic(pictograma(b.premiu))}</span><div><b>${esc(b.premiu)}</b><small>${[cc && cc.puncte && (fmt(cc.puncte) + ' Coin'), areStele() && 'stele ×3'].filter(Boolean).join(' și ').replace(/^(?=.)/, 'Plus ').replace(/(.)$/, '$1.')}${cc && cc.loc ? ' ' + esc(cc.loc) + '.' : ''}</small></div></div>${textAI(cc)}</div>`);
      }
    },
    bon: {
      schelet: () => '<div class="ov-titlu" data-o="t"></div><div data-o="bilet"></div><div data-o="premiu"></div>',
      umple: c => {
        const b = bonMeu(); if (!b) { if (!S.premii) incarcaPremii(); pune($('[data-o=bilet]', c), S.premii ? gol('Bonul nu mai e aici', 'Îl găsești la Premii, dacă e încă valabil.') : schelet([340])); return; }
        if (!b.folositLa && !b.qr && !b.online) { iaBonPremiu(); pune($('[data-o=t]', c), '<h2>Arată-l și ia premiul</h2>'); pune($('[data-o=bilet]', c), schelet([340])); return; }
        pune($('[data-o=t]', c), b.online ? '<h2>Codul tău e gata</h2>' : b.folositLa ? '<h2>Premiul e la tine</h2>' : '<h2>Arată-l și ia premiul</h2>'); biletHtml($('[data-o=bilet]', c), b);
        pune($('[data-o=premiu]', c), `<div class="ov-premiu"><span class="pi">${ic(pictograma(b.premiu))}</span><div><b>${esc(b.premiu)}</b><small>Premiul nu include drumul.</small></div></div>`);
      }
    },
    aterizat: {
      schelet: () => `<div class="ov-titlu bun" style="margin-top:8px"><h2>Ai aterizat!</h2></div>${areStele() ? '<div class="ov-x3" aria-label="Stele înmulțite cu trei">×3</div>' : `<div class="ov-x3 bifa">${ic('check')}</div>`}<div class="ov-scena"><div class="praf"></div><img class="as" src="${A.media.astroSrc('cheer') || ASTRO}" alt=""></div><div data-o="duo"></div><button class="btn btn-gold btn-lg" data-ar="premii">Vezi premiile</button>`,
      umple: c => {
        const u = S.eu.ultimaRunda, p = S.plusPuncte || 0;
        pune($('[data-o=duo]', c), `<div class="ov-duo">${u && u.stele ? `<div><b>+<span data-n="${S.inainte || 0}">${fmt(u.stele)}</span>${STEA}</b><span>stele în rundă</span></div>` : ''}${p ? `<div><b>+${fmt(p)}</b><span>Nibiru Coin pentru premii</span></div>` : ''}</div>`);
        if (S.sarbatoare) {
          S.sarbatoare = false; const e = $('.ov-duo [data-n]', c); if (e) e.textContent = fmt(S.inainte || 0);
          setTimeout(() => { A.sfx.nova(); vibreaza([40, 60, 120]); scantei($('.ov-x3', c), '#ffd36b', 70); if (u) numara(e, u.stele, 1100); }, linistit() ? 0 : 1300);
          setTimeout(() => areStele() ? zboara($('.ov-x3', c), 16, capsula) : capsula(), linistit() ? 0 : 1900);
        } else capsula();
      }
    }
  };
  const bonMeu = () => S.bonViu && S.bonViu.id === S.ov ? S.bonViu : S.premii && (S.premii.bonuri || []).find(b => b.id === S.ov);
  async function iaBonPremiu() { // codul QR al premiului cumpărat; aflăm tot de aici și când a fost scanat
    if (S.iauPremiu) return; S.iauPremiu = true; S.cand.bonViu = Date.now();
    const id = S.ov, r = await cere('get', '/api/bon?id=' + encodeURIComponent(id)); S.iauPremiu = false;
    if (!r.ok || !r.bon || S.ov !== id) return;
    const acumFolosit = r.bon.folositLa && S.bonViu && !S.bonViu.folositLa; S.bonViu = r.bon; desOv();
    if (acumFolosit) { A.sfx.win(); vibreaza([25, 50, 80]); scantei($('.ov-qr', $('#arOv')), '#ffd36b', 46); incarcaPremii(); }
  }
  function biletHtml(el, b) {
    const f = b.folositLa, o = b.online;
    if (o && !f) return void pune(el, `<div class="pm-cod"><small>${esc(o.loc)}</small><b>${esc(o.cod)}</b><p>${esc(o.cum)}</p><button class="btn btn-primary btn-lg" data-ar="copiazacod|${esc(o.cod)}">Copiază codul</button><p class="ar-nota">Cod de exemplu. Încă nu merge pe site.</p></div>`);
    pune(el, f ? `<div class="ov-bilet folosit"><div class="ov-qr"><img src="${PLANETA}" alt=""><span class="ov-folosit">Folosit la ${ora(f)}</span></div><div class="jos"><b>Gata</b><span>Codul merge o singură dată</span></div></div>`
      : `<div class="ov-bilet"><div class="ov-qr schimb"><svg class="rama" viewBox="0 0 100 100"><rect x="2" y="2" width="96" height="96" rx="11"/><rect x="2" y="2" width="96" height="96" rx="11" pathLength="100" data-rama/></svg><img src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(b.qr || '')}" alt="Cod QR"></div><div class="jos"><b>${esc(b.cod)}</b><span data-ramas></span></div></div>`);
    tic();
  }

  function vedere() {
    const r = runda();
    if (!S.eu || !S.stare) return ['asteapta', ''];
    if (S.ov === 'cod') return S.aterizat || (S.bon && S.bon.folositLa) ? ['aterizat', ''] : ['cod', ''];
    if (S.ov !== 'runda') return ['bon', S.ov];
    return r && VEDERI[r.faza] ? [r.faza, r.id] : ['gol', ''];
  }
  function desOv() {
    const o = $('#arOv'); if (!S.ov) return;
    const [v, k] = vedere(), c = $('.ov-corp', o), r = runda(), cheie = v + k, cod = v === 'cod' || v === 'bon';
    pune($('.ov-sus', o), `<button class="inch" data-ar="inchide" aria-label="Închide">${ic('x')}</button><div class="tt">${v === 'aterizat' ? 'Nibiru' : cod ? 'Codul tău' : r && r.faza !== 'lobby' ? `Runda ${r.nr}` : 'Runda'}<small>${cod ? 'Merge o singură dată' : S.eu ? esc(S.eu.porecla) : ''}</small></div><div class="ar-cap cap-stele">${STEA}<b data-n="${$('.topbar .cap-stele b').dataset.n}">${fmt(+$('.topbar .cap-stele b').dataset.n)}</b></div>`);
    if (o.dataset.c !== cheie) {
      const schimb = !!o.dataset.c; o.dataset.c = cheie; S.vedereLa = Date.now(); o.dataset.v = v === 'bon' ? 'cod' : v; opresteSunet();
      c.innerHTML = VEDERI[v].schelet(r); c.scrollTop = 0; c.classList.remove('vine'); void c.offsetWidth; c.classList.add('vine');
      if (v === 'intrebare' || v === 'pronostic') { S.incerc = 0; A.sfx.whoosh(); if (schimb) vibreaza(25); }
      treaz(cod);
    }
    VEDERI[v].umple && VEDERI[v].umple(c, r); tic();
  }
  function deschide(ce) {
    if (S.ov === ce) return desOv(); const o = $('#arOv');
    if (ce === 'cod' && S.bon && S.bon.lipsa) S.bon = null; S.bonViu = null;
    S.ov = ce; o.dataset.c = ''; S.scroll = scrollY; document.body.classList.add('ar-plin'); desOv(); o.classList.add('sus'); alerta();
    if (!S.eu) incarca(); if (ce === 'cod' && !S.aterizat) iaBon();
  }
  function inchideOv() {
    if (!S.ov) return; S.ov = null; S.aterizat = false; opresteSunet(); treaz(false); capsula();
    document.body.classList.remove('ar-plin'); $('#arOv').classList.remove('sus'); const y = S.scroll || 0; requestAnimationFrame(() => scrollTo({ top: y, behavior: 'instant' }));
  }
  // X face un pas înapoi în istoric, ca butonul „înapoi” al telefonului să meargă la fel
  function iesi() { if (S.dinApp) { S.dinApp = false; history.back(); } else A.nav(A.screen === 'premii' ? 'premii' : 'bets'); }
  function aterizat(inainte) {
    const u = S.eu.ultimaRunda, v = inainte.ultimaRunda; S.aterizat = S.sarbatoare = true; S.premii = null;
    S.inainte = u && v && u.runda === v.runda ? v.stele : 0; S.plusPuncte = S.eu.puncte - inainte.puncte;
    if (S.ov === 'cod') desOv(); else if (S.ov) location.replace('#/bets/cod'); else if (document.body.dataset.mode === 'app') A.nav('bets/cod');
  }
  // ecranul nu se stinge cât timp codul e arătat
  async function treaz(da) { try { if (da && !S.treaz && navigator.wakeLock) S.treaz = await navigator.wakeLock.request('screen'); else if (!da && S.treaz) { S.treaz.release(); S.treaz = null; } } catch (e) {} }
  async function raspunde(tip, v) {
    if (Date.now() - (S.vedereLa || 0) < 400) return; // ecranul abia s-a schimbat: apăsarea era pentru cel dinainte
    const r = runda(); if (!r || S.trimit || inchisa(r) || (S.eu[tip] && S.eu[tip].runda === r.id)) return;
    S.trimit = true; S.eu[tip] = { runda: r.id, varianta: v }; vibreaza(18); A.sfx.pop(3); desOv(); scantei($('#arOv .ales'), '#ff7cc8', 18);
    const d = await cere('post', '/api/' + tip, { runda: r.id, varianta: v }); S.trimit = false;
    if (!d.ok) { S.eu[tip] = null; toast(d.mesaj || 'Nu a plecat. Mai încearcă.'); } else if (d.eu) puneEu(d.eu, true);
    deseneaza();
  }

  /* ---------- sunet: un singur fragment odată ---------- */
  let sunet = null;
  function opresteSunet() { if (sunet) { sunet.pause(); sunet = null; } $$('.ar-sunet.canta').forEach(b => { b.classList.remove('canta'); $('.cerc', b).innerHTML = ic('play'); }); }
  function canta(src, b) {
    const iar = sunet && b.classList.contains('canta'); opresteSunet(); if (iar) return;
    const a = sunet = new Audio(src); b.classList.add('canta'); $('.cerc', b).innerHTML = ic('pauza'); a.onended = opresteSunet;
    const rau = () => { if (sunet === a) { opresteSunet(); toast('Sunetul nu pornește pe telefonul ăsta.'); } }; a.onerror = rau; a.play().catch(rau);
  }

  /* ---------- alerta pe celelalte ecrane ---------- */
  function alerta() {
    const el = $('.ar-alerta'), r = runda(); if (!el) return;
    const eu = S.eu, am = r && eu && eu.raspuns && eu.raspuns.runda === r.id;
    const da = r && eu && eu.varsta !== 'copil' && !S.ov && !am && r.faza === 'intrebare' && document.body.dataset.mode === 'app' && !$('#splash:not(.out)') && (A.screen !== 'bets' || scrollY > 330);
    if (da) pune(el, `<i class="ar-punct" style="background:#fff;box-shadow:none"></i><span class="t"><b>Runda a început</b><small>${r.faza === 'intrebare' && r.seTerminaLa ? `Mai ai <b style="display:inline;font-size:13px" data-arpana="${r.seTerminaLa}"></b>` : 'Intră acum'}</small></span><em>Intră</em>`);
    el.classList.toggle('sus', !!da); el.tabIndex = da ? 0 : -1;
  }

  /* =====================================================================
     PREMII
     ===================================================================== */
  const PICT = [[/roat/i, 'roata'], [/cola|suc|cafea|băut|baut|doz|pahar|limonad/i, 'pahar'], [/tricou|șap|sap|hanor/i, 'tricou'], [/muze|planet/i, 'globul'], [/culise|artist|întâln/i, 'nota'], [/bilet|intrare|vouch|reduc/i, 'bilet']];
  const pictograma = n => (PICT.find(([r]) => r.test(n || '')) || [0, 'gift'])[1];
  const RACHETA = '<svg class="rach" viewBox="0 0 44 40" aria-hidden="true"><path d="M12 20Q4 14 0 20q4 6 12 0z" fill="#ffd34d"/><path d="M10 12L4 4h12l8 8zM10 28L4 36h12l8-8z" fill="#ff2fa8"/><path d="M12 10h14c9 0 14 5 18 10-4 5-9 10-18 10H12c-3 0-4-4-4-10s1-10 4-10z" fill="#fff"/><circle cx="27" cy="20" r="5" fill="#3a0f58" stroke="#ff7cc8" stroke-width="2"/></svg>';
  function premii() {
    const v = $('#v-premii'); if (!v) return;
    if (!$('#pr', v)) v.innerHTML = '<div class="ar" id="pr"></div>';
    const el = $('#pr', v), cap = '<div class="ar-cap-rand"><h1>Folosește Nibiru Coin</h1></div>', P = S.premii;
    if (S.faraVarsta) return A.nav('bets');
    if (!P) return void pune(el, cap + (S.eroarePremii || S.eroare ? faraSemnal(S.eroarePremii || S.eroare, 'iarpremii') : schelet([210, 60, 150, 150])));
    const ale = (P.premii || []).filter(p => !p.varsta || p.varsta.includes(S.eu.varsta)).sort((a, b) => a.puncte - b.puncte), disp = ale.filter(p => p.stoc > 0), urm = disp.find(p => p.puncte > P.puncte), pot = disp.filter(p => p.puncte <= P.puncte);
    const bonuri = P.bonuri || [], bune = bonuri.filter(b => !b.folositLa), duse = bonuri.filter(b => b.folositLa);
    const text = pot.length ? `Ai destul pentru ${pot.length === 1 ? `„${esc(pot[0].nume)}”` : nr(pot.length, 'premiu', 'premii')}.` : urm ? `Încă ${(fmt(urm.puncte - P.puncte) + ' Coin')} până la „${esc(urm.nume)}”.` : 'Premiile noi vin în curând.';
    const bon = b => `<button class="pr-b ${b.folositLa ? 'folosit' : ''}" data-go="${b.tip === 'campanie' ? 'bets/cod' : 'premii/' + esc(b.id)}"><span class="q">${ic('coduri')}</span><span class="m"><b>${esc(b.premiu)}</b><small>${b.folositLa ? `Folosit la ${ora(b.folositLa)}` : b.online ? `Cod pentru ${esc(b.online.loc)}` : 'Apasă și arată codul'}</small></span>${ic('chev')}</button>`;
    const usa = (cale, icon, t, d) => `<button class="pr-usa" data-go="${cale}">${ic(icon)}<b>${t}</b><small>${d}</small></button>`;
    pune(el, cap + `<div class="pr-sus"><div class="tot"><span>${fmt(P.puncte)}</span><small>Nibiru Coin</small></div><p class="txt">${text}</p></div>
      <div class="pr-usi">${usa('abonament', 'bilet', 'Abonament mai ieftin', '10 Coin = 1&nbsp;leu')}${usa('experiente', 'elice', 'Experiențe', 'La deschiderea din vară')}</div>
      ${bune.length ? `<div class="ar-tit"><h2>Bonurile tale</h2></div><div class="pr-l">${bune.map(bon).join('')}</div>` : ''}
      ${ale.length ? grupuri(ale, P.puncte, p => bune.find(b => b.premiuId === p.id || b.premiu === p.nume)) : gol('Încă nu sunt premii', 'Strânge Nibiru Coin. Premiile apar aici.')}
      ${duse.length ? `<div class="ar-tit"><h2>Bonuri folosite</h2></div><div class="pr-l">${duse.map(bon).join('')}</div>` : ''}
      <button class="ar-mai" data-go="castiga">Câștigă Nibiru Coin ${ic('chev')}</button>
      <p class="ar-nota">Nibiru Coin nu se cumpără și nu se scoate în bani. Premiul nu include drumul.${ale.some(p => p.exemplu) ? ' Premiile și stocurile sunt exemple.' : ''}</p>`);
  }
  // pe ce se duc punctele: produsele cu poze, biletele, cazarea (reclamă, doar la 18+, vine așa de la server), apoi ce e la Nibiru și în oraș
  const MERCH = n => `/nibiru/parteneri/merch/${n}.webp`, GRUP = [['merch', 'Haine și lucruri Nibiru'], ['bilete', 'Bilete mai ieftine'], ['upgrade', 'Locuri mai bune'], ['cazare', 'Unde dormi la mare'], ['nibiru', 'La Nibiru și în oraș']], PICT2 = { bilete: 'bilet', upgrade: 'treapta' };
  if (A.icons) A.icons.treapta ||= '<path d="M4 20h5v-5h5v-5h5M14 4h6v6M20 4l-8 7"/>';
  const pret = (p, am, bon) => bon ? '<em class="al">Al tău</em>' : p.stoc <= 0 ? '<em>S-au terminat</em>' : `<em class="${p.puncte <= am ? 'pot' : ''}">${fmt(p.puncte)} <small>Coin</small></em>`;
  const pmGo = (p, bon) => bon ? `data-go="premii/${esc(bon.id)}"` : `data-ar="ia|${esc(p.id)}"`;
  function grupuri(ale, am, bonul) {
    return GRUP.map(([g, titlu]) => {
      const L = ale.filter(p => (p.grup || 'nibiru') === g); if (!L.length) return '';
      if (g === 'merch') return `<div class="ar-tit"><h2>${titlu}</h2></div><div class="pm-sir">${L.map(p => `<button class="pm-c ${p.stoc <= 0 ? 'fara' : ''}" ${pmGo(p, bonul(p))}><span class="pm-p"><img src="${MERCH(esc(p.poza))}" alt="" loading="lazy"></span><b>${esc(p.nume.replace(/ Nibiru$/, ''))}</b>${pret(p, am, bonul(p))}</button>`).join('')}</div>`;
      if (g === 'cazare') return `<div class="ar-tit"><h2>${titlu}</h2></div><section class="pm-caz"><img src="${MERCH('valiza')}" alt=""><div><small>Reclamă · VALIZA.RO</small><h3>Nibiru Coin valorează dublu la cazare</h3></div><div class="pm-doua">${L.map(p => `<button ${pmGo(p, bonul(p))}><b>${esc(p.nume.replace(/ la cazare$/, ''))}</b>${pret(p, am, bonul(p))}</button>`).join('')}</div></section>`;
      return `<div class="ar-tit"><h2>${titlu}</h2></div><div class="pr-l">${L.map(p => `<button class="pr-t pm-r ${p.stoc <= 0 ? 'fara' : ''}" ${pmGo(p, bonul(p))}><span class="st">${ic(PICT2[g] || pictograma(p.nume))}</span><span class="tr"><h3>${esc(p.nume)}</h3><p class="d">${esc(p.descriere || (p.unde === 'oras' ? 'În oraș' : 'La Nibiru'))}</p></span>${pret(p, am, bonul(p))}</button>`).join('')}</div>`;
    }).join('');
  }
  const DEUNDE = { oras: 'din oraș', nibiru: 'de la Nibiru', online: 'cu un cod, pe site' };
  function iaPremiul(id) {
    const p = S.premii.premii.find(x => x.id === id); if (!p) return; const am = S.premii.puncte, lipsa = p.puncte - am, gata = p.stoc <= 0; let marime = null;
    A.sheet.open(`<div class="ar-foaie pm-f">${p.poza || p.grup === 'cazare' ? `<span class="pm-p mare"><img src="${MERCH(esc(p.poza || 'valiza'))}" alt=""></span>` : ''}<h3>${esc(p.nume)}</h3><p>${esc(p.descriere || '')}</p>
      ${p.marimi && !gata && lipsa <= 0 ? `<div class="pm-m" role="radiogroup" aria-label="Mărimea">${p.marimi.map(m => `<button role="radio" aria-checked="false" data-m="${esc(m)}">${esc(m)}</button>`).join('')}</div>` : ''}
      <div class="soc"><div><span>Costă</span><b>${(fmt(p.puncte) + ' Coin')}</b></div>${lipsa > 0 ? `<div><span>Ai acum</span><b>${(fmt(am) + ' Coin')}</b></div>` : `<div><span>Îți rămân</span><b>${(fmt(-lipsa) + ' Coin')}</b></div>`}<div><span>De unde</span><b>${DEUNDE[p.unde] || DEUNDE.nibiru}</b></div>${p.stoc <= 10 ? `<div><span>Au rămas</span><b>${p.stoc}</b></div>` : ''}</div>
      ${lipsa > 0 && !gata ? `<div class="pm-bara" aria-hidden="true"><i style="width:${Math.max(2, Math.round(100 * am / p.puncte))}%"></i></div>` : ''}<p class="ar-rau" hidden></p>
      ${gata ? '' : lipsa > 0 ? `<button class="btn btn-primary btn-lg" data-mai>Câștigă încă ${(fmt(lipsa) + ' Coin')}</button>` : `<button class="btn btn-primary btn-lg" data-ia ${p.marimi ? 'disabled' : ''}>${p.marimi ? 'Alege mărimea' : `Ia cu ${(fmt(p.puncte) + ' Coin')}`}</button>`}</div>`, b => {
      const bt = $('[data-ia]', b), mai = $('[data-mai]', b); if (mai) mai.onclick = () => { A.sheet.close(); A.nav('castiga'); };
      $$('.pm-m button', b).forEach(x => { x.onclick = () => { marime = x.dataset.m; $$('.pm-m button', b).forEach(y => y.setAttribute('aria-checked', y === x)); bt.disabled = false; bt.textContent = `Ia mărimea ${marime} cu ${(fmt(p.puncte) + ' Coin')}`; vibreaza(10); }; });
      if (bt) bt.onclick = async () => {
        bt.disabled = true; const r = await cere('post', '/api/premii/cumpara', { id, marime });
        if (!r.ok) { const x = $('.ar-rau', b); x.textContent = r.mesaj || 'Nu a mers. Mai încearcă.'; x.hidden = false; bt.disabled = false; vibreaza(20); incarcaPremii(); return; }
        A.sheet.close(); A.sfx.win(); vibreaza([25, 50, 80]); A.fx.burst(innerWidth / 2, innerHeight / 2, '#ffd36b', 60, 10);
        await incarcaPremii(); await iaEu(); const nou = r.bon || (S.premii && S.premii.bonuri || []).find(x => !x.folositLa && x.premiuId === id); if (nou) A.nav('premii/' + nou.id);
      };
    });
  }

  /* =====================================================================
     Rute, apăsări, ceas
     ===================================================================== */
  function deseneaza() {
    if (S.eu && S.eu.varsta !== 'copil' && !A.games[A.screen]) { if (A.screen === 'bets') arena(); if (A.screen === 'premii') premii(); }
    else if (A.screen === 'bets') { if (S.eu) { A.nav('home'); return; } arena(); } else if (A.screen === 'premii') { if (S.eu) { A.nav('home'); return; } premii(); }
    desOv(); alerta(); tic();
  }
  if (!A.views.includes('premii')) A.views.push('premii');
  if (!A.np) A.tabOf.premii = 'bets'; // aplicația nouă are filă proprie pentru Premii
  R.bets = (p = {}) => {
    const id = p.id; if (FILE.some(([k]) => k === id)) S.fila = id; if (id === 'clan') S.fila = 'ec'; if (id === 'runda' || id === 'cod') { S.dinApp = S.pornit; deschide(id); }
    else { inchideOv(); if (id && id.startsWith('e-')) { S.chemat = id.slice(2); A.params = {}; history.replaceState(null, '', '#/bets'); } }
    deseneaza(); if (Date.now() - (S.cand.arena || 0) > 3000) incarca().then(chemare); else chemare();
  };
  R.premii = (p = {}) => {
    if (p.id) { S.dinApp = S.pornit; deschide(p.id); } else inchideOv();
    deseneaza(); if (Date.now() - (S.cand.premii || 0) > 3000 || !S.premii) (S.eu && S.arena ? Promise.resolve() : incarca()).then(() => S.eu && S.eu.varsta !== 'copil' && incarcaPremii());
  };
  function chemare() { if (S.chemat && S.eu && S.arena && A.screen === 'bets' && !$('#splash:not(.out), #sheet.open')) { const c = S.chemat; S.chemat = null; S.fila = 'ec'; arena(); cheama(c); } }

  const FA = {
    varsta: async v => { const r = await intra(v); if (!r.ok) return toast(r.mesaj || 'Nu a mers. Mai încearcă.'); if (v === 'copil') return A.nav('home'); incarca().then(chemare); deseneaza(); },
    fila: k => { S.fila = k; arena(); scrollTo(0, 0); A.sfx.sel(); },
    laliga: () => { const l = $('#ar [data-s=liga]'); if (l) scrollTo({ top: l.getBoundingClientRect().top + scrollY - 84, behavior: linistit() ? 'instant' : 'smooth' }); },
    iar: () => { S.eroare = null; deseneaza(); incarca(); }, iarpremii: () => { S.eroarePremii = S.eroare = null; premii(); incarca().then(incarcaPremii); },
    semnal: (v, _, b) => raspundeSemnal(v, b), pron: (id, v) => alegePron(id, v), toate: () => { S.toatePron = true; arena(); },
    cucod: () => { S.cuCod = !S.cuCod; document.activeElement.blur(); if (A.screen === 'bets') arena(); A.emit('clan:forma'); }, zar: (_, __, b) => { let n; do n = A.U.pick(NUME); while (n === S.numeEc); S.numeEc = n; const i = $('.ar-in[name=nume]', b.closest('form')); if (i) i.value = n; A.sfx.sel(); },
    invita: () => invita(false), copiaza: () => invita(true), copiazacod: async c => { toast(await copiaza(c) ? 'Codul e copiat.' : 'Ține apăsat pe cod și copiază-l.'); vibreaza(12); }, sunet: (src, _, b) => canta(src, b),
    r: v => raspunde('raspuns', v), p: v => raspunde('pronostic', v), cod: () => location.replace('#/bets/cod'), premii: () => location.replace('#/premii'), inchide: iesi,
    piesa: () => { NP.post('/api/piesa/apasare'); }, ia: id => iaPremiul(id)
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ar]'); if (!b || b.disabled) return; A.emit('user:gesture');
    const [f, x, y] = b.dataset.ar.split('|'); if (FA[f]) { if (b.tagName !== 'A') e.preventDefault(); FA[f](x, y, b); }
  });
  document.addEventListener('submit', e => { const f = e.target.closest('.ar-forma'); if (f) { e.preventDefault(); trimiteForma(f); } });
  document.addEventListener('input', e => { if (e.target.matches('.ar-in[name=nume]')) S.numeEc = e.target.value; });
  addEventListener('keydown', e => { if (e.key === 'Escape' && S.ov) iesi(); });

  let ultimaSec = null;
  function tic() {
    umpleVii();
    $$('[data-arpana]').forEach(b => { const ms = b.dataset.arpana - acum(), t = b.dataset.scurt ? String(Math.max(0, Math.ceil(ms / 1000))) : durata(ms); if (b.textContent !== t) b.textContent = t; const c = b.closest('.ar-cronos'); if (c) c.classList.toggle('grabit', ms < 3600e3); });
    if (!S.ov) return; const r = runda(), o = $('#arOv'), i = $('[data-inel]', o);
    if (i && r && r.seTerminaLa) {
      const ms = Math.max(0, r.seTerminaLa - acum()), s = Math.ceil(ms / 1000), tot = Math.max(DURATE[r.faza] || 20000, i._t || 0, ms); i._t = tot;
      $('b', i).textContent = s; $('circle+circle', i).style.strokeDashoffset = 100 * (1 - ms / tot); i.classList.toggle('grabit', s <= 5);
      if (s !== ultimaSec) { const prima = ultimaSec == null; ultimaSec = s; if (s <= 5 && s > 0 && !prima) A.sfx.tick(); if (s === 0) desOv(); }
    }
    const b = S.ov === 'cod' ? S.bon : bonMeu(), q = $('.ov-qr', o);
    if (b && q && b.expiraLa && !b.folositLa) {
      const ms = b.expiraLa - acum(), s = Math.max(0, Math.ceil(ms / 1000)), rama = $('[data-rama]', q), t = $('[data-ramas]', o);
      if (rama) rama.style.strokeDashoffset = 100 * (1 - Math.max(0, Math.min(1, ms / 30000))); if (t) t.textContent = s ? `se schimbă în ${s} s` : 'se schimbă acum'; q.classList.toggle('grabit', s <= 5);
      if (ms <= 0 && Date.now() - (S.cand.cod || 0) > 1000) { S.cand.cod = Date.now(); S.ov === 'cod' ? iaBon() : iaBonPremiu(); }
      if (S.ov !== 'cod' && Date.now() - (S.cand.bonViu || 0) > 3500) iaBonPremiu();
    }
    // plasă de siguranță: dacă fluxul live cade, tot aflăm că am fost scanați
    if (S.ov === 'cod' && S.eu && !S.aterizat && S.bon && !S.bon.folositLa && !S.bon.lipsa && Date.now() - (S.cand.eu || 0) > 4000) iaEu(true);
  }

  monteaza();
  A.on('ready', () => {
    S.pornit = true; setInterval(tic, 250);
    setInterval(() => { if (!document.hidden) { deseneaza(); chemare(); } }, 2000);
    setInterval(() => { if (document.hidden || S.ov) return; if (A.screen === 'bets' && S.arena) incarca(); if (A.screen === 'premii' && S.premii) incarcaPremii(); }, 20000);
    addEventListener('scroll', () => { clearTimeout(S.sc); S.sc = setTimeout(alerta, 120); }, { passive: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && S.eu) { iaEu().then(deseneaza); if (A.screen === 'bets') incarca(); } });
    if (!S.eu && (NP.jucator() || varsta())) incarca();
    if (A.np) { A.on('np:stare', laStare); if (A.np.stare) laStare(A.np.stare); } else NP.asculta(laStare);
  });
  A.on('varsta:change', () => { S.faraVarsta = false; S.eroare = S.eroarePremii = null; inchideOv(); deseneaza(); }); // vârsta se alege la intrare sau din „Vezi ca”
  A.on('screen:leave', id => { if (id === 'bets') S.semnalAcum = false; });
  A.on('screen:enter', id => { if (id !== 'bets' && id !== 'premii') inchideOv(); alerta(); });
  A.on('splash:done', () => setTimeout(() => { alerta(); chemare(); }, 900));

  // pentru celelalte ecrane: A.arena.stare() dă tot ce știm; A.on('np:eu', eu => …) anunță schimbările
  A.arena = { stare: () => S, eu: () => S.eu, reincarca: incarca, intra, deseneaza, cere, clan: { forma: formaClan, invita, max: MAX_CLAN }, ajut: { fmt, nr, toast, copiaza, vibreaza, linistit, faraSemnal, schelet } };
})();
