/* Parteneri, Abonament, Experiențe: #/parteneri, #/parteneri/<id>, #/parteneri/bon, #/abonament, #/experiente.
   Un singur GET /api/parteneri le ține pe toate; datele stau în D și se desenează din nou doar când se schimbă.
   Mărcile vin de la server numai la 18 ani. Poza bonului și racheta sunt în ecran.js, încărcat când e nevoie. */
(function () {
  const A = Arcade, R = A.screens, { $ } = A.U, { esc, ic, pune } = A.ui, NP = () => window.NP;
  const ALE_MELE = ['parteneri', 'abonament', 'experiente'];

  /* ---------- numere și cuvinte ---------- */
  const fmt = n => Math.round(+n || 0).toLocaleString('ro-RO'), de = n => n === 0 || (Math.abs(n) % 100 > 0 && Math.abs(n) % 100 < 20) ? '' : 'de ';
  const nr = (n, unu, multe, o = 'un') => n === 1 ? `${o} ${unu}` : `${fmt(n)} ${de(n)}${multe}`, puncte = n => (fmt(n) + ' Coin');
  const lei = n => n === 1 ? 'un leu' : Number.isInteger(+n) ? `${fmt(n)} ${de(n)}lei` : `${(+n).toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} lei`;
  const dinSuma = (suma, m) => Math.min(100, Math.max(1, Math.floor(suma / 10 * m)));   // aceeași formulă ca pe server; aici doar pentru exemplu
  const cand = t => { const d = new Date(t), o = { timeZone: 'Europe/Bucharest' }, zi = x => new Date(x).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', ...o }), ora = d.toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', ...o }); return zi(d) === zi(Date.now()) ? `azi, ${ora}` : zi(d) === zi(Date.now() - 864e5) ? `ieri, ${ora}` : zi(d); };
  const semn = d => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const S = {
    card: semn('<rect x="2.5" y="5" width="19" height="14" rx="2.500"/><path d="M2.500 10h19M6.500 15h4"/>'), bon: semn('<path d="M5 3l2.300 1.600L9.700 3 12 4.600 14.300 3l2.400 1.600L19 3v18l-2.300-1.600L14.300 21 12 19.400 9.700 21l-2.400-1.600L5 21z"/><path d="M8.500 9h7M8.500 13h7"/>'),
    cod: semn('<path d="M4 8V5.500A1.500 1.500 0 0 1 5.500 4H8M16 4h2.500A1.500 1.500 0 0 1 20 5.500V8M20 16v2.500a1.500 1.500 0 0 1-1.500 1.500H16M8 20H5.500A1.500 1.500 0 0 1 4 18.500V16M8 9v6M12 9v6M16 9v6"/>'),
    zid: semn('<path d="M4 20l4-1L19.500 7.500a2.100 2.100 0 0 0-3-3L5 16zM14.500 6.500l3 3"/>'), roata: semn('<circle cx="12" cy="10.500" r="7.500"/><circle cx="12" cy="10.500" r="1.500"/><path d="M12 3v6M12 12v6M4.500 10.500h6M13.500 10.500h6M9 17.500L6.500 21.500h11L15 17.500"/>'),
    microfon: semn('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3M8.500 21h7"/>'), stea: semn('<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>')
  };

  /* ---------- discul partenerului: logoul, iar dacă lipsește sau nu se încarcă, prima literă pe culoarea mărcii ---------- */
  const culoare = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#38254a', deschisa = c => { const n = parseInt(culoare(c).slice(1), 16); return (n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114 > 170; };
  const disc = A.discPartener = (p, cls = '') => `<i class="prt-d${cls && ' ' + cls}${deschisa(p?.culoare) ? ' clar' : ''}" style="--c:${culoare(p?.culoare)}" aria-hidden="true">${esc(String(p?.nume || '?').charAt(0))}${p?.logo ? `<img src="${esc(p.logo)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</i>`;

  /* ---------- datele ---------- */
  let D = null, cere = null, gresit = null, ales = null, cerut = 0, modul = null, bon = null, ant = '';
  const ecran = () => ALE_MELE.includes(A.screen), gaseste = id => D?.parteneri.find(p => p.id === id) || null;
  const redeseneaza = () => { if (ecran()) R[A.screen](A.params || {}); };
  function incarca() {
    if (cere || !NP()?.jucator() || A.np.copil) return cere; const v = A.np.varsta;
    return cere = NP().get('/api/parteneri').then(r => {
      cere = null; if (v !== A.np.varsta) return incarca();
      if (!r.ok) { gresit = r; return redeseneaza(); }
      gresit = null; r.parteneri = (r.parteneri || []).map(p => ({ ...p, azi: p.azi === true ? 1 : p.azi | 0, maxim: p.maxim || 1, puncteCod: p.puncteCod ?? (p.multiplu || p.dovada === 'bon' ? null : p.puncte) })); r.experiente ||= []; r.istoric ||= [];
      D = { ...r, varsta: v }; redeseneaza();
      if (A.np.eu && A.np.eu.puncte !== D.puncte) NP().get('/api/eu').then(x => x.ok && x.eu && A.emit('np:eu', x.eu));   // o cumpărare trecută la casă între timp: soldul de sus ține pasul
    });
  }
  function primit(eu) { if (D && eu) D.puncte = eu.puncte; if (eu) A.emit('np:eu', eu); A.puncte?.incarca?.(); return incarca(); }
  const incarcaModul = () => modul ||= import('/nibiru/parteneri/ecran.js').catch(e => { modul = null; throw e; });

  A.on('screen:leave', id => { if (id && !A.games[id] && !ALE_MELE.includes(id)) ant = id; if (id === 'parteneri') inchideBon(); });
  A.on('screen:enter', id => { if (ALE_MELE.includes(id) && A.np.eu?.varsta === A.np.varsta) incarca(); });
  A.on('np:eu', eu => { if (eu && ecran() && (!D || D.varsta !== eu.varsta || D.puncte !== eu.puncte)) incarca(); });
  A.on('varsta:change', () => { D = gresit = ales = null; cerut = 0; inchideBon(); ALE_MELE.forEach(v => pune($('#v-' + v), '')); });   // sub 18 ani nu rămâne nicio marcă în pagină

  /* ---------- piese ---------- */
  const inapoi = (unde, titlu = '') => `<div class="vhead"><button class="iconbtn" data-go="${unde}" aria-label="Înapoi">${ic('back')}</button>${titlu ? `<h1>${titlu}</h1>` : ''}</div>`;
  const dinapoi = () => ['home', 'premii', 'castiga', 'orbita', 'istoric'].includes(ant) ? ant : 'premii';
  const nota = t => `<p class="prt-nota">${t}</p>`;
  const asteapta = cap => cap + (gresit || A.np.online === false ? `<div class="prt-gol"><b>${gresit && gresit.cod !== 'retea' ? 'Pagina nu răspunde' : 'Nu avem semnal'}</b><p>Jocurile merg în continuare.</p><button class="btn btn-ghost" data-pa="reia">Încearcă din nou</button></div>` : `<div class="prt-schelet" aria-label="Se încarcă">${'<i></i>'.repeat(5)}</div>`);
  // fiecare bucată se schimbă singură, ca să nu dispară ce scrie omul în câmp
  const bucati = (g, cheie, nume) => { pune(g, nume.map(n => `<div data-b="${n}"></div>`).join('') + `<!--${cheie}-->`); return (n, html) => { const e = g.querySelector(`[data-b="${n}"]`); pune(e, html); e.hidden = !html; return e; }; };

  /* ---------- cât primești ---------- */
  const rata = m => { const p = m >= 10 && m % 10 === 0 ? [m / 10, 1] : [m, 10]; return `${p[0] === 1 ? '1 Coin' : puncte(p[0])} la ${p[1] === 1 ? '1 leu' : '10 lei'}`; };
  const peCod = p => p.dovada === 'cod' || p.dovada === 'cursa', cat = p => p.puncteCod ? `${puncte(p.puncteCod)} la fiecare ${p.dovada === 'cursa' ? 'cursă' : 'cod'}` : p.multiplu ? rata(p.multiplu) : `${puncte(p.puncte)} la o cumpărare`;
  const EXEMPLU = { lidl: 90, emag: 250, bolt: 35, '5togo': 25, 'fashion-days': 180, takis: 12, essence: 60, 'old-spice': 30 };

  /* ---------- #/parteneri ---------- */
  function lista(g) {
    pune(g, `<div class="vhead"><h1>Parteneri</h1></div><p class="prt-sub">Cumperi de la ei și primești Nibiru Coin. 10 Coin înseamnă 1 leu.</p>
      <div class="prt-doua"><button class="btn btn-primary" data-go="card">${S.card}<span>Arată cardul</span></button><button class="btn btn-ghost" data-go="parteneri/bon">${S.bon}<span>Scanează bonul</span></button></div>
      <div class="prt-lista">${D.parteneri.map(p => `<button class="prt-r" data-go="parteneri/${esc(p.id)}">${disc(p)}<span><b>${esc(p.nume)}</b><small>${cat(p)}</small></span>${p.azi >= p.maxim ? '<em class="st">gata azi</em>' : ic('chev')}</button>`).join('')}</div>
      ${nota('Reclamă. Parteneri și rate de exemplu.')}`);
  }

  /* ---------- #/parteneri/<id> ---------- */
  function partener(g, p) {
    const b = bucati(g, 'p-' + p.id, ['cap', 'cum', 'actiune', 'azi', 'ist', 'nota']), gata = p.azi >= p.maxim, cod = peCod(p) && !!p.puncteCod, cuBon = p.dovada === 'bon' || p.dovada === 'cod' && p.multiplu > 0, suma = EXEMPLU[p.id] || 45, raman = Math.max(0, p.maxim - p.azi);
    b('cap', inapoi('parteneri') + `<div class="prt-cap">${disc(p, 'mare')}<h1>${esc(p.nume)}</h1><p class="prt-cat">${cat(p)}</p>${p.multiplu && !p.puncteCod ? `<p class="prt-sub">La ${lei(suma)} primești ${puncte(dinSuma(suma, p.multiplu))}.</p>` : cod && cuBon ? `<p class="prt-sub">Cu bonul: ${rata(p.multiplu)}.</p>` : ''}</div>`);
    b('cum', `<h2>Cum iei Nibiru Coin</h2><div class="prt-cum">${cod ? `<div>${S.cod}<span><b>Cu codul</b><small>${p.dovada === 'cursa' ? 'E în aplicația lor, după cursă.' : 'E sub cheiță sau sub capac.'}</small></span></div>` : ''}${p.casa ? `<div>${S.card}<span><b>Cu cardul tău din aplicație</b><small>Îl arăți la casă când plătești.</small></span></div>` : ''}${cuBon ? `<div>${S.bon}<span><b>Cu bonul</b><small>${!p.casa && !cod && p.ceFaci ? esc(p.ceFaci) : 'Îi faci o poză, în cel mult 7 zile.'}</small></span></div>` : ''}</div>`);
    b('actiune', gata ? '' : `${cod ? `<form class="prt-cod" data-cod="${esc(p.id)}"><label for="paCod">${p.dovada === 'cursa' ? 'Codul cursei' : 'Codul de pe produs'}</label><input id="paCod" name="cod" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24" placeholder="8 semne" enterkeyhint="send"><button class="btn btn-primary btn-lg">Trimite codul</button><p class="prt-rasp" role="status"></p></form>` : ''}${p.casa ? `<button class="btn ${cod ? 'btn-ghost' : 'btn-primary'} btn-lg" data-go="card">Arată cardul</button>` : ''}${cuBon ? `<button class="btn ${p.casa || cod ? 'btn-ghost' : 'btn-primary'} btn-lg" data-go="parteneri/bon">Scanează bonul</button>` : ''}`);
    b('azi', `<p class="prt-azi">${gata ? `Gata pe azi la ${esc(p.nume)}. Revii mâine.` : raman === 1 ? 'Azi mai poți lua Coin o dată.' : `Azi mai poți lua Coin de ${nr(raman, 'dată', 'ori')}.`}</p>`);
    const h = D.istoric.filter(x => x.partener === p.id && x.puncte > 0).slice(0, 4);
    b('ist', h.length ? `<h2>Ultimele cumpărări</h2><div class="prt-ist">${h.map(x => `<div><span><b>${esc(x.ce || x.titlu || 'Cumpărare')}</b><small>${cand(x.la)}</small></span><em>+${fmt(x.puncte)}</em></div>`).join('')}</div>` : '');
    b('nota', nota('Reclamă. Partener și rate de exemplu.'));
  }
  async function trimiteCod(f) {
    const i = f.elements.cod, b = f.querySelector('button'), x = f.querySelector('.prt-rasp'), cod = i.value.trim().toUpperCase(), p = gaseste(f.dataset.cod); if (b.disabled || !p) return; if (!cod) { i.focus(); return; }
    b.disabled = true; x.className = 'prt-rasp'; x.textContent = 'Verificăm codul…'; const r = await NP().post('/api/parteneri/cod', { partener: p.id, cod }); b.disabled = false;
    if (!r.ok) { x.className = 'prt-rasp nu'; x.textContent = r.mesaj || 'Codul nu e bun. Uită-te încă o dată la el.'; return; }
    i.value = ''; i.blur(); x.className = 'prt-rasp da'; x.textContent = `Cod bun: +${puncte(r.puncte)}.`; A.sfx?.win?.(); primit(r.eu);
  }

  /* ---------- #/parteneri/bon ---------- */
  const inchideBon = () => { bon?.inchide(); bon = null; const g = $('#v-parteneri'); if (g?.querySelector('[data-bon]')) { g._html = null; } };
  function paginaBon(g) {
    pune(g, inapoi('parteneri', 'Scanează bonul') + '<div data-bon></div>'); if (bon) return; const loc = g.querySelector('[data-bon]'), al = bon = { inchide() { this.gata = true; } };
    incarcaModul().then(m => { if (al.gata || !loc.isConnected) return; bon = m.bonul(loc, { partener: id => gaseste(id), mut: () => A.audio?.muted, laPuncte: eu => primit(eu), laGata: () => A.nav('parteneri') }); },
      () => { if (al.gata) return; bon = null; loc.innerHTML = '<div class="prt-gol"><b>Nu avem semnal</b><button class="btn btn-ghost" data-pa="reia">Încearcă din nou</button></div>'; });
  }

  R.parteneri = ({ id } = {}) => {
    const g = $('#v-parteneri'); if (A.np.varsta !== '18') return pune(g, ''); if (id === 'bon') return paginaBon(g);
    if (!D?.reclama) return pune(g, asteapta(id ? inapoi('parteneri') : '<div class="vhead"><h1>Parteneri</h1></div>'));
    const p = id && gaseste(id); p ? partener(g, p) : lista(g);
  };

  /* ---------- #/abonament: prețul scade cu fiecare treaptă de puncte ---------- */
  const trepte = v => [{ puncte: 0, lei: 0 }, ...[...(v.reduceri || [])].sort((a, b) => a.puncte - b.puncte)];
  R.abonament = () => {
    const g = $('#v-abonament'); if (A.np.copil) return pune(g, ''); const cap = inapoi(dinapoi()), v = D?.prevanzare; if (!v) return pune(g, asteapta(cap));
    const b = bucati(g, 'ab-' + D.varsta, ['cap', 'drum', 'plan', 'nota']), t = trepte(v), bune = t.filter(x => x.puncte <= D.puncte), maxim = bune.at(-1), matur = A.np.varsta === '18'; b('cap', cap);
    const dr = b('drum', '<div class="prt-drum"></div>').firstElementChild; if (dr._z !== D.zile) { dr._z = D.zile; incarcaModul().then(m => m.drumul(dr, D.zile), () => { dr._z = null; dr.innerHTML = `<h2><b>${fmt(D.zile)}</b> ${D.zile === 1 ? 'zi' : de(D.zile) + 'zile'}<br>până la Nibiru</h2>`; }); }
    const pret = (p, redus) => `<p class="prt-pret" aria-live="polite">${redus ? `<s>${fmt(v.pret)} lei</s>` : ''}<b>${fmt(p)}</b> lei</p>`, urm = t.find(x => x.puncte > D.puncte);
    if (v.cumparat) b('plan', `<h1>${esc(v.titlu)}</h1>${pret(v.pretFinal ?? v.pret, v.pretFinal != null && v.pretFinal < v.pret)}<p class="prt-sub alb">E al tău. A fost o probă: nu ai plătit nimic.</p>`);
    else if (!matur) b('plan', `<h1>${esc(v.titlu)}</h1>${pret(v.pret - maxim.lei, maxim.lei)}<p class="prt-sub alb">${maxim.lei ? `Ai strâns o reducere de ${lei(maxim.lei)}.` : 'Strânge Nibiru Coin din campanii: prețul scade.'}${urm ? ` Încă ${puncte(urm.puncte - D.puncte)} și scade cu ${lei(urm.lei)}.` : ''}</p><p class="prt-sub">Abonamentul îl cumpără un părinte. Nibiru Coin rămân la tine până atunci.</p>`);
    else {
      if (ales === null || !bune.some(x => x.puncte === ales)) ales = maxim.puncte; const a = t.find(x => x.puncte === ales);
      b('plan', `<h1>${esc(v.titlu)}</h1>${pret(v.pret - a.lei, a.lei)}
        <p class="prt-intreb" id="paTr">Câți Nibiru Coin folosești?</p><div class="prt-trepte" role="radiogroup" aria-labelledby="paTr" style="--n:${t.length}">${t.map(x => `<button role="radio" aria-checked="${x.puncte === ales}" data-treapta="${x.puncte}"${x.puncte > D.puncte ? ' class="nu"' : ''}><b>${fmt(x.puncte)}</b><small>${x.lei ? `−${fmt(x.lei)} lei` : '0 lei'}</small></button>`).join('')}</div>
        <p class="prt-sub" role="status">${cerut > D.puncte ? `Pentru −${fmt(t.find(x => x.puncte === cerut).lei)} lei îți mai trebuie ${puncte(cerut - D.puncte)}.` : a.lei ? `Îți rămân ${puncte(D.puncte - a.puncte)}.` : urm && !maxim.lei ? `Încă ${puncte(urm.puncte - D.puncte)} și prețul scade cu ${lei(urm.lei)}.` : 'Îi păstrezi pe toți.'}${v.bonusPuncte && !(cerut > D.puncte) ? ` Primești ${puncte(v.bonusPuncte)} dacă îl iei acum.` : ''}</p>
        <button class="btn btn-primary btn-lg" data-pa="abonament">Ia-l cu ${lei(v.pret - a.lei)}</button><p class="prt-sub mic">E o probă: nu plătești nimic.</p>`);
    }
    b('nota', nota('Preț și reduceri de exemplu.'));
  };

  /* ---------- #/experiente ---------- */
  const SEMN = [[/pozn|poreclă|porecla|zid|nume/i, 'zid'], [/roat|tur/i, 'roata'], [/sunet|concert|scen|repeti/i, 'microfon']], semnul = x => S[(SEMN.find(([r]) => r.test(x.titlu)) || [])[1] || 'stea'];
  R.experiente = () => {
    const g = $('#v-experiente'); if (A.np.copil) return pune(g, ''); const cap = inapoi(dinapoi(), 'Experiențe'); if (!D) return pune(g, asteapta(cap));
    pune(g, cap + `<p class="prt-sub">Ai ${puncte(D.puncte)}. Prețul e fix.</p><div class="prt-exp">${D.experiente.map(x => { const lips = x.puncte - D.puncte; return `<article>${semnul(x)}<div><h2>${esc(x.titlu)}</h2><p>${esc(x.detaliu)}</p><p class="loc">${x.luata ? 'E a ta. Codul e la Premii.' : x.ramase > 0 ? nr(x.ramase, 'loc rămas', 'locuri rămase') : 'Locurile s-au dat'}</p>
      ${x.luata ? '<button class="btn btn-ghost" data-go="premii">Vezi codul</button>' : x.ramase <= 0 ? '' : lips > 0 ? `<div class="prt-lips"><u style="--p:${Math.max(0, Math.min(1, D.puncte / x.puncte))}"></u><span>Costă ${puncte(x.puncte)}. Îți mai trebuie ${fmt(lips)}.</span></div>` : `<button class="btn btn-ghost" data-exp="${esc(x.id)}">Ia cu ${puncte(x.puncte)}</button>`}</div></article>`; }).join('')}</div>${D.experiente.length ? nota('Experiențe de exemplu.') : ''}`);
  };

  /* ---------- ultima întrebare înainte să se ducă punctele ---------- */
  function intreaba(titlu, randuri, buton, trimite, laBun) {
    A.sheet.open(`<div class="slip prt-foaie"><h3>${esc(titlu)}</h3><dl>${randuri.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p class="prt-rasp nu" role="alert" hidden></p><button class="btn btn-primary btn-lg">${buton}</button></div>`, f => {
      const bt = f.querySelector('.btn'), x = f.querySelector('.prt-rasp'); bt.onclick = async () => { bt.disabled = true; const r = await trimite(); if (!r.ok) { x.textContent = r.mesaj || 'Nu a mers. Mai încearcă.'; x.hidden = false; bt.disabled = false; return void incarca(); } A.sheet.close(); A.sfx?.win?.(); ales = null; await primit(r.eu); laBun?.(r); };
    });
  }
  document.addEventListener('submit', e => { if (e.target.matches('.prt-cod')) { e.preventDefault(); trimiteCod(e.target); } });
  document.addEventListener('click', e => {
    const la = s => e.target.closest(s);
    if (la('[data-pa="reia"]')) { gresit = null; redeseneaza(); return void incarca(); }
    const tr = la('[data-treapta]'); if (tr) { const n = +tr.dataset.treapta; if (n > D.puncte) cerut = n; else { ales = n; cerut = 0; } R.abonament(); return $(`#v-abonament [data-treapta="${n}"]`)?.focus({ preventScroll: true }); }
    if (la('[data-pa="abonament"]')) { const v = D.prevanzare, a = trepte(v).find(x => x.puncte === ales), p = v.pret - a.lei; return intreaba(v.titlu, [['Preț', lei(p)], ['Folosești', puncte(a.puncte)], ...(v.bonusPuncte ? [['Primești', puncte(v.bonusPuncte)]] : []), ['Plătești acum', 'nimic, e o probă']], 'Da, îl iau', () => NP().post('/api/parteneri/prevanzare', { puncte: a.puncte }), () => scrollTo({ top: 0, behavior: 'instant' })); }
    const ex = la('[data-exp]'); if (ex) { const x = D.experiente.find(y => y.id === ex.dataset.exp); if (x) intreaba(x.titlu, [['Costă', puncte(x.puncte)], ['Îți rămân', puncte(D.puncte - x.puncte)]], 'Da, o iau', () => NP().post('/api/parteneri/experienta', { id: x.id }), r => r.bonId && A.nav('premii/' + r.bonId)); }
  });
})();
