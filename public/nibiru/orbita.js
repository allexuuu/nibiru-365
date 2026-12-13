/* Orbita: sezonul regulat, din septembrie până la finala din iunie. Două părți: „Eu” (#/orbita) și „Clanul meu” (#/orbita/clan).
   Datele vin întregi din GET /api/orbita; formularele de clan și invitația sunt ale lui arena.js (A.arena.clan). */
(function () {
  'use strict';
  const A = window.Arcade, NP = window.NP; if (!A || !NP || !A.ui || !A.arena) return;
  const R = A.screens, { esc, ic } = A.ui, { $ } = A.U, { fmt, nr, toast, copiaza, vibreaza, linistit, faraSemnal, schelet } = A.arena.ajut;
  const PLANETA = '/nibiru/sky/a/planet.webp', ZI = 864e5;
  const S = { d: null, eroare: null, lucrez: null, la: 0, parte: 'eu', desc: false, zburat: false, semn: '' };
  const pune = (el, html) => { if (!el || el._h === html) return false; el._h = html; el.innerHTML = html; return true; };
  const varsta = () => A.np && A.np.varsta || '18', mic = t => t ? t[0].toLowerCase() + t.slice(1) : '';
  const puncte = n => fmt(n) + ' Stardust';

  /* ---------- datele ---------- */
  function incarca() {
    if (S.lucrez) return S.lucrez; const al = varsta(); if (al === 'copil') return Promise.resolve();
    S.la = Date.now();
    return S.lucrez = A.arena.cere('get', '/api/orbita').then(r => {
      if (al !== varsta()) { S.d = null; setTimeout(incarca); return; }
      if (r.ok) { S.d = r; S.eroare = null; } else S.eroare = r;
    }).finally(() => { S.lucrez = null; deseneaza(); });
  }

  /* ---------- orbita desenată: un arc de elipsă care se îngroașă spre planetă, cu nava la ziua de azi ---------- */
  const L = 390, H = 300, E = { x: 187, y: 240, a: 167, b: 204, rot: -.13, de: Math.PI * 1.03, pana: Math.PI * 1.93 };
  const loc = t => { const u = E.de + (E.pana - E.de) * t, x = E.a * Math.cos(u), y = E.b * Math.sin(u), c = Math.cos(E.rot), s = Math.sin(E.rot); return [E.x + x * c - y * s, E.y + x * s + y * c]; };
  const gros = t => 1 + 5 * t * t;
  const unghi = t => { const [a, b] = loc(Math.max(0, t - .004)), [c, d] = loc(Math.min(1, t + .004)); return Math.atan2(d - b, c - a); };
  function fasie(de, la) { // banda dintre două momente, ca formă plină
    const n = Math.max(2, Math.ceil((la - de) * 70)), sus = [], jos = [];
    for (let i = 0; i <= n; i++) { const t = de + (la - de) * i / n, [x, y] = loc(t), u = unghi(t) + Math.PI / 2, g = gros(t) / 2, dx = Math.cos(u) * g, dy = Math.sin(u) * g; sus.push(`${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`); jos.unshift(`${(x - dx).toFixed(1)} ${(y - dy).toFixed(1)}`); }
    return `M${sus.join('L')}L${jos.join('L')}Z`;
  }
  const navaLa = t => { const [x, y] = loc(t); return `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(unghi(t) * 180 / Math.PI).toFixed(1)})`; };
  const NAVA = '<g transform="translate(-25 -20)"><path class="ob-foc" d="M13 14Q0 15-7 20q7 5 20 6z"/><path d="M12 12L5 3h13l9 9zM12 28L5 37h13l9-9z" fill="#ff2fa8"/><path d="M14 10h15c10 0 16 5 20 10-4 5-10 10-20 10H14c-3 0-4-4-4-10s1-10 4-10z" fill="#fff"/><path d="M11 24h33c-4 3-9 6-15 6H14c-2 0-3-2-3-6z" fill="#cfc6dd"/><circle cx="31" cy="19" r="5.500" fill="#3a0f58" stroke="#ff7cc8" stroke-width="2"/></g>';
  const STELE = [[24, 70], [58, 28], [92, 150], [150, 96], [206, 8], [262, 96], [318, 44], [366, 104], [226, 178], [40, 190], [300, 14], [120, 236]];
  const mersul = s => { const tot = Math.max(1, Math.round((Date.parse(s.finala) - Date.parse(s.inceput)) / ZI)); return Math.max(0, Math.min(1, 1 - s.zile / tot)); };
  const lunile = s => { const v = [], a = Date.parse(s.inceput), b = Date.parse(s.finala), d = new Date(a); for (d.setUTCDate(1), d.setUTCMonth(d.getUTCMonth() + 1); d < b; d.setUTCMonth(d.getUTCMonth() + 1)) v.push((d - a) / (b - a)); return v; };
  const ziua = t => new Date(t + 'T12:00:00').toLocaleDateString('ro-RO', { day: 'numeric', month: 'long' });
  function cerHtml(s) {
    const t = mersul(s), [px, py] = loc(1), [sx, sy] = loc(0), zile = Math.max(0, s.zile);
    return `<div class="ob-cer"><svg viewBox="0 0 ${L} ${H}" role="img" aria-label="Orbita: nava ta a trecut de ${Math.round(t * 100)}% din drumul spre Nibiru. Au mai rămas ${nr(zile, 'zi', 'zile')} până la finală.">
      <defs><radialGradient id="obH"><stop offset=".5" stop-color="#ff2fa8" stop-opacity=".4"/><stop offset="1" stop-color="#ff2fa8" stop-opacity="0"/></radialGradient><linearGradient id="obJ" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#150a1e" stop-opacity="0"/><stop offset="1" stop-color="#150a1e"/></linearGradient></defs>
      ${STELE.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? .9 : 1.5}" fill="#fff" opacity="${i % 2 ? .35 : .6}"/>`).join('')}
      <path d="${fasie(0, 1)}" fill="#fff" opacity=".2"/>
      <circle cx="${px}" cy="${py + 44}" r="122" fill="url(#obH)"/><rect x="180" y="${H - 80}" width="210" height="80" fill="url(#obJ)"/><image href="${PLANETA}" x="${px - 74}" y="${py - 30}" width="148" height="148"/>
      <path data-ob="mers" d="${fasie(0, Math.max(.004, t))}" fill="#fff"/>
      ${lunile(s).map(x => { const [a, b] = loc(x); return `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="${(gros(x) / 2 + 2).toFixed(1)}" class="ob-luna ${x <= t ? 'da' : ''}" data-t="${x.toFixed(4)}"/>`; }).join('')}
      <circle cx="${sx}" cy="${sy}" r="4" fill="#fff"/><text x="17" y="${sy + 27}" class="ob-et">${ziua(s.inceput)}</text>
      <text x="${px}" y="${py + 50}" text-anchor="middle" class="ob-et pl">${ziua(s.finala)}</text>
      <g data-ob="nava" transform="${navaLa(t)}">${NAVA}</g></svg>
      <p class="ob-zile">${zile ? `<b>${fmt(zile)}</b><span>${zile === 1 ? 'zi' : (zile % 100 > 0 && zile % 100 < 20 ? '' : 'de ') + 'zile'} până la finală</span>` : '<b>Finala</b><span>e acum, la Nibiru</span>'}</p></div>`;
  }
  // prima dată nava face drumul din septembrie până azi
  function zboara(cer, t) {
    if (S.zburat || linistit() || t < .03) return; S.zburat = true;
    const nava = $('[data-ob=nava]', cer), mers = $('[data-ob=mers]', cer), luni = [...cer.querySelectorAll('.ob-luna')], t0 = performance.now() + 120, D = 1500;
    const pas = acum => {
      const k = Math.max(0, Math.min(1, (acum - t0) / D)), x = Math.max(.004, t * (1 - Math.pow(1 - k, 3)));
      nava.setAttribute('transform', navaLa(x)); mers.setAttribute('d', fasie(0, x)); luni.forEach(l => l.classList.toggle('da', +l.dataset.t <= x));
      if (k < 1 && nava.isConnected) requestAnimationFrame(pas);
    };
    pas(t0);
  }

  /* ---------- „Eu” ---------- */
  // „până la …” cere forma articulată; ce nu recunoaștem rămâne cu numele lui, între ghilimele
  const PANA = [[/elicopter/i, 'zborul cu elicopterul'], [/scen/i, 'locul de pe scenă'], [/culise/i, 'turul culiselor'], [/abonament/i, 'abonamentul îmbunătățit'], [/mas[aă] rezervat/i, 'masa rezervată'], [/primul|primii/i, 'intrarea printre primii']];
  const panaLa = p => (PANA.find(([r]) => r.test(p.titlu)) || [0, `„${esc(p.titlu)}”`])[1];
  const locuri = p => p.dela === p.panala ? String(p.dela) : `${p.dela}–${p.panala}`;
  const trepte = (lista, al) => `<ol class="ob-trepte">${lista.map(p => `<li class="${p.id === al ? 'eu' : ''}" ${p.id === al ? 'aria-current="true"' : ''}><span class="n">${locuri(p)}</span><span class="t"><b>${esc(p.titlu)}</b>${p.detaliu ? `<small>${esc(p.detaliu)}</small>` : ''}</span></li>`).join('')}</ol>`;
  const rand = (x, sub) => `<li class="${x.eu ? 'eu' : ''}"><span class="n">${fmt(x.loc)}</span><span class="t"><b>${esc(x.nume)}</b>${sub ? `<small>${sub}</small>` : ''}</span><span class="p">${fmt(x.puncte)}</span></li>`;
  const clasament = (lista, sub = () => '') => `<ol class="ob-clas">${lista.map((x, i) => (i && x.loc > lista[i - 1].loc + 1 ? '<li class="gol" aria-hidden="true"></li>' : '') + rand(x, sub(x))).join('')}</ol>`;
  const cuPuncte = l => (l || []).filter(x => x.puncte > 0); // fără niciun punct nu ai încă loc, deci nici rând
  const tit = t => `<h2 class="ob-tit">${t}</h2>`;
  const cumMerge = (...p) => `<details class="pliu ob-cum" ${S.desc ? 'open' : ''}><summary>Cum merge${ic('chev')}</summary><div>${p.filter(Boolean).map(x => `<p>${x}</p>`).join('')}</div></details>`;

  function euHtml(d) {
    const { eu } = d, lista = cuPuncte(d.clasament), premii = d.premii || [], al = premii.find(p => p.id === eu.premiu), urm = eu.urmatorul && premii.find(p => p.id === eu.urmatorul.premiu);
    const areLoc = eu.loc && eu.puncte > 0;
    return `<section class="ob-loc"><h2>${areLoc ? `Locul ${fmt(eu.loc)}` : 'Încă fără loc'}<small>${areLoc ? `din ${fmt(eu.total)}` : ''}</small></h2>
        <p class="al">${!areLoc ? 'Joacă o rundă și intri în clasament.' : al ? `La vară: ${esc(mic(al.titlu))}.` : `Premiile încep de la locul ${fmt(Math.max(...premii.map(p => p.panala), 0))}.`}</p>
        ${urm && areLoc ? `<p>Încă ${puncte(eu.urmatorul.lipsesc)} până la ${panaLa(urm)}.</p>` : areLoc && eu.loc === 1 ? '<p>Mai sus de atât nu se poate. Ține-l până în iunie.</p>' : ''}
        <button class="btn btn-primary btn-lg" data-go="games">Joacă</button></section>
      <section>${tit('Locul îți decide vara')}${trepte(premii, al && areLoc ? al.id : '')}</section>
      ${lista.length ? `<section>${tit('Clasament, în Stardust')}${clasament(lista.map(x => x.eu ? { ...x, nume: x.nume + ' (tu)' } : x))}</section>` : ''}
      ${cumMerge(`Sezonul ține din septembrie până în iunie. Locul vine doar din Stardust, adică din jocuri și din seria de zile.`, 'Din fiecare joc contează cel mai bun scor al zilei, cel mult 1.000 Stardust. Același joc, jucat toată ziua, nu te urcă la nesfârșit.', 'Stardust nu se schimbă în bani. Nibiru Coin e separat și nu contează aici.', '14–17 ani și 18+ au clasamente separate.')}
      <p class="ar-nota">Premiile${lista.some(x => x.exemplu) ? ' și o parte dintre nume' : ''} sunt un exemplu.</p>`;
  }

  /* ---------- „Clanul meu” ---------- */
  function clanHtml(d) {
    const c = d.clan, lista = cuPuncte(d.clanuri), premii = d.premiiClan || [], MAX = A.arena.clan.max;
    const jos = `${premii.length ? `<section>${tit('Ce ia clanul la finală')}${trepte(premii, c && c.premiu)}</section>` : ''}
      ${lista.length ? `<section>${tit('Clanurile, în Stardust')}${clasament(lista.map(x => x.eu ? { ...x, nume: x.nume + ' (al tău)' } : x), x => nr(x.membri, 'om', 'oameni'))}</section>` : ''}
      ${cumMerge(`Stardust-ul tuturor membrilor se adună. Un clan are cel mult ${MAX} de oameni.`, 'Un clan e fie de 14–17 ani, fie de 18+.')}
      <p class="ar-nota">Premiile${lista.some(x => x.exemplu) ? ' și o parte dintre clanuri' : ''} sunt un exemplu.</p>`;
    if (!c) return `<section class="ob-loc singur"><h2>Intră cu ai tăi</h2><p>Până la ${MAX} de prieteni. Stardust-ul vostru se adună, iar clanul are și el un loc la finală.</p>${A.arena.clan.forma()}</section>${A.planeta?.randClan() || ''}${jos}`;
    const al = premii.find(p => p.id === c.premiu), sus = premii.filter(p => p.panala < c.loc).sort((a, b) => b.panala - a.panala)[0], prag = sus && lista.find(x => x.loc === sus.panala);
    const m = (c.membri || []).slice().sort((a, b) => b.puncte - a.puncte), cod = String(c.invitatie).replace(/^.*e-/, ''), incap = MAX - m.length;
    return `<section class="ob-loc"><h2 class="nume">${esc(c.nume)}</h2>
        <p class="al">${c.loc && c.puncte ? `Locul ${fmt(c.loc)} din ${fmt(c.total)}, cu ${puncte(c.puncte)}.` : 'Jucați câte o rundă și clanul intră în clasament.'}</p>
        ${!c.puncte ? '' : sus ? `<p>${prag ? `Încă ${puncte(Math.max(1, prag.puncte - c.puncte + 1))} până la ${panaLa(sus)}.` : `De la locul ${sus.panala} în sus: ${esc(mic(sus.titlu))}.`}</p>` : al ? `<p>La vară: ${esc(mic(al.titlu))}.</p>` : ''}</section>
      ${incap > 0 ? `<section class="ob-inv"><p>Codul de invitație</p><b class="cod">${esc(cod)}</b><div class="but"><button class="btn btn-primary" data-ob="trimite">${ic('trimite')} Trimite</button><button class="btn btn-ghost" data-ob="copiaza" data-cod="${esc(cod)}">${ic('copy')} Copiază</button></div></section>` : ''}
      <section>${tit(`${nr(m.length, 'om', 'oameni')} în clan`.replace(/^un om/, 'Un om'))}<ol class="ob-clas oameni">${m.map(x => `<li class="${x.eu ? 'eu' : ''}"><span class="t"><b>${esc(x.porecla)}${x.eu ? ' (tu)' : ''}</b></span><span class="p">${fmt(x.puncte)}</span></li>`).join('')}</ol></section>
      ${jos}`;
  }

  /* ---------- pagina ---------- */
  function deseneaza() {
    if (A.screen !== 'orbita') return; const v = $('#v-orbita'); if (!v) return;
    if (!$('#ob', v)) v.innerHTML = '<div class="ar ob" id="ob"><div data-o="cap"></div><div data-o="cer"></div><div class="ob-corp" data-o="corp"></div></div>';
    const loc = k => $(`[data-o=${k}]`, v), clan = S.parte === 'clan', d = S.d;
    pune(loc('cap'), `<div class="vhead ac-cap"><button class="iconbtn" data-go="home" aria-label="Înapoi">${ic('back')}</button><h1>Orbita</h1></div>
      <div class="ar-file ob-file" role="tablist"><button role="tab" data-go="orbita" aria-selected="${!clan}">Eu</button><button role="tab" data-go="orbita/clan" aria-selected="${clan}">Clanul meu</button></div>`);
    loc('cer').hidden = clan || !d; if (!clan && d && pune(loc('cer'), cerHtml(d.sezon))) zboara(loc('cer'), mersul(d.sezon));
    const a = document.activeElement; if (a && a.closest && a.closest('#ob .ar-forma') && clan) return; // nu-i luăm formularul de sub degete
    pune(loc('corp'), d ? (clan ? clanHtml(d) : euHtml(d)) : S.eroare ? faraSemnal(S.eroare, 'iarorbita') : schelet(clan ? [120, 130, 220] : [300, 130, 220]));
  }

  R.orbita = ({ id } = {}) => { const p = id === 'clan' ? 'clan' : 'eu'; if (p !== S.parte) { S.parte = p; if (document.activeElement) document.activeElement.blur(); } deseneaza(); };
  const peEcran = () => A.screen === 'orbita' && !document.hidden;
  A.on('screen:enter', id => { if (id === 'orbita' && Date.now() - S.la > 1200) incarca(); });
  // punctele sau clanul s-au schimbat: cerem din nou clasamentul
  A.on('np:eu', eu => { const s = eu ? [eu.id, eu.varsta, eu.stardust, eu.echipaj && eu.echipaj.id, eu.echipaj && (eu.echipaj.membri || []).length].join() : ''; if (s === S.semn) return; S.semn = s; if (A.screen === 'orbita') incarca(); });
  A.on('clan:change', () => { S.la = 0; (S.lucrez || Promise.resolve()).then(incarca); });
  A.on('clan:forma', () => deseneaza());
  A.on('varsta:change', () => { S.d = null; S.eroare = null; S.la = 0; if (A.screen === 'orbita') incarca(); });
  A.on('ready', () => setInterval(() => { if (peEcran() && Date.now() - S.la > 4500) incarca(); }, 1000));
  document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('ob-cum')) { S.desc = e.target.open; } }, true);
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-ob],[data-ar=iarorbita]'); if (!b) return;
    if (b.dataset.ar) { S.eroare = null; deseneaza(); incarca(); }
    else if (b.dataset.ob === 'trimite') A.arena.clan.invita(false);
    else if (b.dataset.ob === 'copiaza') { vibreaza(12); toast(await copiaza(b.dataset.cod) ? 'Cod copiat.' : `Codul e ${b.dataset.cod}`); }
  });

  // pentru celelalte ecrane: cât e anul pe orbită și locul meu, fără altă cerere
  A.orbita = { date: () => S.d, incarca };
})();
