/* Acasă, Câștigă puncte, Istoric, Card.
   Comun pentru toate paginile: A.puncte = { date, parteneri, incarca(), la(fn), sold(), format, lei, nr, logo }.
   Serverul hotărăște punctele; aici doar le arătăm. Fără semnal rămâne ultimul răspuns din memorie. */
(function () {
  const A = Arcade, R = A.screens, { $, $$, fmt } = A.U, { esc, ic, pune } = A.ui;
  const matur = () => A.np.varsta === '18', liniste = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- ICOANE (aceeași linie ca restul aplicației) ---------------- */
  const noi = {
    castiga: '<path d="M12 5v14M5 12h14"/>',
    foloseste: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M7 15h4"/>',
    istoric: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    clan: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.500 0 0 1 0 6.4M18 14a6.5 6.500 0 0 1 3.500 6"/>',
    orbita: '<circle cx="12" cy="12" r="5"/><path d="M16.600 9.500c3 .2 5 .9 5.200 2 .3 1.700-3.900 3.900-9.300 4.900s-10 .4-10.300-1.300c-.2-1.100 1.500-2.500 4.200-3.700"/>',
    abonament: '<path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4zM14.500 6v2.500M14.500 11v2M14.500 15.500V18"/>',
    experiente: '<path d="M12 3l2.600 5.700 6.200.700-4.600 4.200 1.300 6.100L12 16.600l-5.500 3.100 1.300-6.100L3.200 9.400l6.200-.700z"/>',
    album: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.500"/><path d="M12 6.500a5.500 5.500 0 0 1 5.500 5.500"/>',
    campanii: '<path d="M4 10v4a1 1 0 0 0 1 1h3l8 4V5L8 9H5a1 1 0 0 0-1 1zM19.500 9.500a4 4 0 0 1 0 5M8 15v4h3v-2.500"/>',
    bon: '<path d="M5 3v18l2.300-1.500L9.600 21l2.400-1.500 2.400 1.500 2.300-1.500L19 21V3zM9 8h6M9 12h6"/>',
    cheita: '<path d="M8 3h8M7 6l1-3M17 6l-1-3M7 6h10v13a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2zM10.500 12h3"/>',
    misiune: '<path d="M6 21V4M6 4h11l-2 4 2 4H6"/>',
    minus: '<path d="M5 12h14"/>',
    serie: '<path d="M12 12c2-2.960 0-7-1-8 0 3.038-1.773 4.741-3 6-1.226 1.260-2 3.240-2 5a6 6 0 1 0 12 0c0-1.532-1.056-3.940-2-5-1.786 3-2.791 3-4 2z"/>'
  };
  for (const k in noi) A.icons[k] ??= noi[k];
  const FEL = { partener: 'parteneri', joc: 'games', campanie: 'campanii', misiune: 'misiune', arena: 'bets', album: 'album', premiu: 'premii', abonament: 'abonament', experienta: 'experiente', bonus: 'castiga' };

  /* ---------------- CUM SE SCRIU NUMERELE ---------------- */
  // 1 punct, 19 puncte, 20 de puncte
  const nr = (n, unu, multe) => { const a = Math.abs(n); return a === 1 ? `${n < 0 ? '-' : ''}1 ${unu}` : `${fmt(n)} ${a % 100 === 0 && a || a % 100 > 19 ? 'de ' : ''}${multe}`; };
  const lei = v => { const n = Number(v) || 0; return n === 1 ? '1 leu' : `${n < 10 && n % 1 ? n.toFixed(2).replace('.', ',') : fmt(Math.floor(n))} lei`; };
  const suma = v => { const n = Number(v) || 0; return n === 1 ? '1 leu' : `${n % 1 ? n.toFixed(2).replace('.', ',') : fmt(n)} lei`; };
  const semn = n => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n));

  /* ---------------- DATELE: o singură cerere pentru toate paginile ---------------- */
  const cheia = () => 'puncte_' + A.np.varsta, ascultatori = new Set(), nrAcasa = { vazut: null, cadru: 0 };
  let curs = null, ultima = 0, cursP = null, ultimaP = 0;
  const P = A.puncte = {
    date: null, parteneri: A.store.get('parteneri', null), format: fmt, lei, nr, semn,
    la(fn) { ascultatori.add(fn); return () => ascultatori.delete(fn); },
    sold() { return A.np.copil || !A.np.varsta ? null : P.date?.puncte ?? A.np.eu?.puncte ?? null; },
    /* cere soldul și istoricul; mai multe pagini odată primesc același răspuns */
    incarca() {
      if (!window.NP || A.np.copil || !A.np.varsta || !NP.jucator()) return Promise.resolve(P.date);
      if (curs) return curs;
      const v = A.np.varsta;
      return curs = NP.get('/api/puncte').then(r => {
        if (r?.ok && v === A.np.varsta) { ultima = Date.now(); P.date = r; A.store.set(cheia(), r); anunta(); }
        return P.date;
      }).catch(() => P.date).finally(() => { curs = null; });
    },
    incarcaParteneri(proaspat) {
      if (!window.NP || !matur() || !NP.jucator()) return Promise.resolve(P.parteneri);
      if (cursP) return cursP; if (!proaspat && P.parteneri && Date.now() - ultimaP < 60000) return Promise.resolve(P.parteneri);
      return cursP = NP.get('/api/parteneri').then(r => {
        if (r?.ok && Array.isArray(r.parteneri)) { ultimaP = Date.now(); P.parteneri = r.parteneri; A.store.set('parteneri', r.parteneri); anunta(); }
        return P.parteneri;
      }).catch(() => P.parteneri).finally(() => { cursP = null; });
    },
    /* cardul Stardust: pe Acasă, la Jocuri și la Câștigă. Separat de Nibiru Coin: nu are valoare în lei, dă doar locul în Orbita */
    stardust(azi) {
      const s = P.date?.sezon, n = s?.puncte || 0, z = P.date?.azi?.jocuri?.stardust || 0;
      return `<button class="ac-star" data-go="orbita"><span class="st-i" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 1.500c1 6.400 4.100 9.500 10.500 10.500C16.100 13 13 16.100 12 22.500 11 16.100 7.900 13 1.500 12 7.900 11 11 7.900 12 1.500z"/></svg></span><span class="st-t"><b>${fmt(n)} Stardust</b><small>${azi ? (z ? `Azi: +${fmt(z)}. ` : '') + 'Te urcă în clasament, pentru premii. Nu se schimbă în bani.' : s?.loc && n ? `Locul ${fmt(s.loc)} în clasament. Primii iau premii.` : 'Vin din jocuri. Primii din clasament iau premii.'}</small></span>${ic('chev')}</button>`;
    },
    partener: id => matur() && P.parteneri?.find(p => p.id === id) || null,
    /* disc rotund: logoul, iar dacă lipsește, prima literă pe culoarea mărcii */
    logo: p => `<span class="ac-logo" style="--c:${/^#[0-9a-f]{6}$/i.test(p.culoare) ? p.culoare : '#38254a'}" aria-hidden="true">${esc(String(p.nume || '?')[0])}${p.logo ? `<img src="${esc(p.logo)}" alt="">` : ''}</span>`
  };
  function anunta() { A.ui.header(); redeseneaza(); ascultatori.forEach(f => { try { f(P.date); } catch (e) { console.warn('[puncte]', e); } }); }
  const redeseneaza = () => { if (['home', 'castiga', 'istoric', 'card'].includes(A.screen)) R[A.screen]?.(A.params || {}); };

  document.addEventListener('error', e => { if (e.target.matches?.('.ac-logo img')) e.target.remove(); }, true);

  // ultimul răspuns din memorie, ca ecranul să nu fie niciodată gol
  const dinMemorie = () => { const d = A.np.varsta && !A.np.copil ? A.store.get(cheia(), null) : null; P.date = d && typeof d.puncte === 'number' ? d : null; };
  dinMemorie();
  A.on('varsta:change', () => {   // altă vârstă, alte date; sub 18 ani nu rămâne nicio marcă în pagină
    curs = null; ultima = 0; nrAcasa.vazut = null; dinMemorie();
    ['castiga', 'istoric', 'card'].forEach(v => { const e = $('#v-' + v); e._zone = e._html = null; e.innerHTML = ''; }); redeseneaza();
  });
  A.on('np:eu', eu => {
    if (!eu || A.np.copil || eu.varsta !== A.np.varsta) return;
    const altele = P.date && typeof eu.puncte === 'number' && eu.puncte !== P.date.puncte;
    if (altele) { P.date = { ...P.date, puncte: eu.puncte }; anunta(); }
    if (altele || Date.now() - ultima > 3000) P.incarca(); P.incarcaParteneri();
  });
  A.on('np:semnal', da => { if (da) { P.incarca(); P.incarcaParteneri(); } });
  A.on('screen:enter', id => { if (['home', 'castiga', 'istoric', 'card'].includes(id) && A.np.eu?.varsta === A.np.varsta && Date.now() - ultima > 3000) { P.incarca(); P.incarcaParteneri(); } });

  /* ---------------- PIESE ---------------- */
  const cap = (titlu, inapoi = 'home') => `<div class="vhead ac-cap"><button class="iconbtn" data-go="${inapoi}" aria-label="Înapoi">${ic('back')}</button><h1>${titlu}</h1></div>`;
  const ora = ms => new Date(ms).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' });
  const ziua = ms => { const d = new Date(ms), a = new Date(), k = x => x.toDateString(); if (k(d) === k(a)) return 'Azi'; a.setDate(a.getDate() - 1); return k(d) === k(a) ? 'Ieri' : d.toLocaleDateString('ro-RO', { day: 'numeric', month: 'long' }); };
  const semnRand = r => { const p = r.partener && P.partener(r.partener); return p ? P.logo(p) : `<span class="ac-ic">${ic(FEL[r.fel] || 'castiga')}</span>`; };
  const detaliu = r => { const t = r.suma ? String(r.detaliu || '').replace(/[\s,·]*[\d.]+(,\d+)? (de )?lei$/, '') : r.detaliu; return t && t !== r.titlu ? t : ''; };   // suma stă deja în dreapta
  const miscari = () => (P.date?.istoric || []).filter(r => matur() || !r.partener && r.fel !== 'partener');
  const rand = (r, cuZi) => `<div class="ac-r">${semnRand(r)}<span class="ac-t"><b>${esc(r.titlu)}</b><small>${[cuZi ? `${ziua(r.la)}, ${ora(r.la)}` : '', cuZi ? '' : esc(detaliu(r)) || ora(r.la)].filter(Boolean).join(' · ')}</small></span><span class="ac-p ${r.puncte > 0 ? 'plus' : ''}"><b>${semn(r.puncte)}</b>${r.suma ? `<small>${suma(r.suma)}</small>` : ''}</span></div>`;

  /* ================= ACASĂ (14–17 și 18+) ================= */
  const familie = R.home;
  R.home = p => {
    const v = $('#v-home');
    if (A.np.copil) { v.classList.remove('ac'); return familie(p); }
    if (v._zone !== 'ac') {
      v._zone = 'ac'; v.classList.add('ac'); nrAcasa.vazut = null;
      v.innerHTML = `<section class="ac-sus">
          <div class="ac-sold"><b class="ac-nr" id="acNr" aria-live="polite">0</b><span class="ac-plus" id="acPlus" aria-hidden="true"></span></div>
          <div id="acSub"></div><div class="ac-oriz"><img src="/nibiru/sky/a/planet.webp" alt=""><nav class="ac-but" id="acBut" aria-label="Puncte"></nav></div></section>
        <div id="acStar"></div><div id="acViu" hidden></div><div id="acPiesa" hidden></div><nav class="ac-module" aria-label="Aplicația"><button class="gr-pr" id="acPrieteni" data-go="prieteni"></button>${MODULE.map(([go, t, poze, cls = '']) => `<button class="gr gr-${go.split('/').at(-1)} ${cls}" data-go="${go}">${poze.map(p => `<img src="${p}" alt="" loading="lazy" draggable="false">`).join('')}<b>${t}</b></button>`).join('')}</nav>
        <section id="acParteneri" hidden></section><section id="acActivitate" hidden></section>`;
      if (!$('#splash')) rasare();
    }
    const d = P.date, sold = P.sold();
    numara(sold);
    pune($('#acSub'), `<p class="ac-lei">Nibiru Coin${d && sold ? `, adică ${lei(d.valoareLei)}` : ''}</p><p class="ac-reg">10 Coin = 1 leu. Vin din ${matur() ? 'cumpărături și campanii' : 'campanii'}.</p>
      <div class="ac-pastile">${serieHtml()}</div>`);
    pune($('#acStar'), P.stardust());
    pune($('#acBut'), [['castiga', 'Câștigă', 'castiga'], ['foloseste', 'Folosește', 'premii'], matur() ? ['card', 'Card', 'card'] : ['clan', 'Clan', 'orbita/clan'], ['istoric', 'Istoric', 'istoric']].map(([i, t, go]) => `<button data-go="${go}"><span>${ic(i)}</span>${t}</button>`).join(''));
    const v1 = viu(); arata('#acViu', v1); arata('#acPiesa', piesaHtml(!!v1));
    if (A.prieteni) pune($('#acPrieteni'), A.prieteni.card());
    arata('#acParteneri', parteneriHtml());
    const l = miscari().slice(0, stareViu().c ? 1 : 3);   // cu o campanie pe ecran rămâne doar ultima mișcare, ca pagina să nu se lungească
    arata('#acActivitate', l.length ? A.ui.sectionHead('Activitate', 'istoric') + `<div class="ac-lista">${l.map(r => rand(r, true)).join('')}</div>` : '');
  };
  /* seria de zile: serverul numără zilele în care ai făcut ceva adevărat */
  const serieHtml = () => { const s = P.date?.serie; return s ? `<button class="ac-orb ac-serie${s.azi ? ' azi' : ''}" data-ac="serie" aria-label="Seria ta de zile">${ic('serie')}${s.zile ? nr(s.zile, 'zi', 'zile') : 'Începe o serie'}</button>` : ''; };
  function foaiaSeriei() {
    const s = P.date?.serie; if (!s) return; const azi = (new Date().getDay() + 6) % 7, u = s.urmatorul;
    A.sheet.open(`<div class="slip se"><div class="se-nr">${fmt(s.zile)}</div><h3>${s.zile === 1 ? 'zi la rând' : 'zile la rând'}</h3>
      <div class="se-zile">${['L', 'Ma', 'Mi', 'J', 'V', 'S', 'D'].map((z, i) => `<span class="${s.saptamana?.[i] === 'da' ? 'da' : ''}${i === azi ? ' azi' : ''}"><i>${s.saptamana?.[i] === 'da' ? ic('check') : s.saptamana?.[i] === 'liber' ? ic('minus') : ''}</i>${z}</span>`).join('')}</div>
      <p>${u ? `Încă <b>${nr(u.raman, 'zi', 'zile')}</b> până la <b>+${fmt(u.puncte)} Stardust</b>.` : 'Ai trecut de toate pragurile. Respect!'}</p>
      ${s.azi ? `<button class="btn btn-ghost btn-lg" data-inchide>Azi e bifat</button>` : `<button class="btn btn-primary btn-lg" data-go="castiga" data-inchide>Bifează ziua de azi</button>`}
      <p class="ac-nota">Contează un joc terminat, un răspuns în Arena sau o cumpărare. O zi ratată pe săptămână nu îți rupe seria.</p></div>`);
  }
  // planeta răsare o singură dată, la deschiderea aplicației
  let rasarit = false;
  function rasare() { const e = $('.ac-sus'); if (!e || rasarit) return; rasarit = true; e.classList.add('rasare'); setTimeout(() => e.classList.remove('rasare'), 1300); }
  A.on('splash:done', rasare);
  const arata = (s, html) => { const el = $(s); el.hidden = !html; pune(el, html); };
  // grila: [ruta, numele, pozele, mărimea]; „Prieteni” e cardul mare de deasupra (prieteni.js)
  const C_ = '/nibiru/img/campanii/', MODULE = [['games', 'Jocuri', ['/nibiru/jocuri/coperti/sky.webp'], 'inalt'], ['bets', 'Arena', [C_ + 'road-to-bp.webp']], ['orbita', 'Orbita', ['/nibiru/sky/a/planet.webp']], ['experiente', 'Experiențe', [C_ + 'sunset-sessions.webp']], ['campaigns', 'Campanii', [C_ + 'galaxia-summer.webp']],
    ['orbita/clan', 'Clan', Array(3).fill('/nibiru/img/astronaut.webp'), 'mic'], ['piesa', 'Albumul', ['/nibiru/album/aproape.jpg'], 'mic'], ['abonament', 'Abonament', ['/nibiru/img/costum.jpg'], 'mic']];

  // numărul urcă de la ce ai văzut data trecută la ce ai acum
  function numara(tinta) {
    const el = $('#acNr'); if (!el || tinta == null) return;
    const scrie = n => { el.textContent = fmt(n); el.classList.toggle('lung', fmt(n).length > 5); };
    if (nrAcasa.vazut === tinta) return;
    const k = 'puncte_vazut_' + A.np.varsta, dela = nrAcasa.vazut ?? A.store.get(k, tinta), dif = tinta - dela; nrAcasa.vazut = tinta; A.store.set(k, tinta);
    cancelAnimationFrame(nrAcasa.cadru);
    if (dif <= 0 || liniste() || document.hidden || document.querySelector('#splash')) return scrie(tinta);
    const plus = $('#acPlus'); plus.textContent = semn(dif); plus.classList.remove('zboara'); void plus.offsetWidth; plus.classList.add('zboara');
    const t0 = performance.now(), durata = 900, pas = t => { const x = Math.min(1, (t - t0) / durata); scrie(dela + dif * (1 - (1 - x) ** 4)); if (x < 1) nrAcasa.cadru = requestAnimationFrame(pas); };
    nrAcasa.cadru = requestAnimationFrame(pas); setTimeout(() => nrAcasa.vazut === tinta && scrie(tinta), durata + 150);
  }

  /* rândul viu: apare doar când se întâmplă ceva. Ordinea: campania aprobată, runda din sală, bonul de arătat, fără semnal */
  function stareViu() {
    const { campanie: c, runda: r, eu, online } = A.np, joaca = r && ['intrebare', 'pronostic'].includes(r.faza);
    const raspuns = r && (r.faza === 'intrebare' ? eu?.raspuns : eu?.pronostic)?.runda === r.id, bon = matur() && eu?.areBon;
    const laRunda = r ? 'bets/runda' : 'bets', rezultat = r?.faza === 'rezultat' && eu?.ultimaRunda?.runda === r.id;
    return { c: c && A.np.vedeSponsor && matur() ? c : null, r, eu, online, joaca, bon, rezultat,
      ceas: joaca ? `Runda a început · <b data-pana="${r.seTerminaLa}"></b>` : '',
      scurt: bon && !joaca ? 'Arată codul' : joaca && !raspuns ? 'Joacă acum' : joaca ? 'Vezi runda' : rezultat ? 'Rezultatul' : 'Intră',
      buton: bon && !joaca ? 'Arată codul la stand' : joaca && !raspuns ? 'Joacă acum' : joaca ? 'Vezi runda' : rezultat ? 'Vezi rezultatul' : 'Intră în Arena',
      go: bon && !joaca ? 'bets/cod' : laRunda };
  }
  const faptele = c => ({ piesa: [c.artist, c.piesa].filter(Boolean).join(' · '), unde: [c.loc, [c.zi, c.ora].filter(Boolean).join(', ')].filter(Boolean).join(' · '),
    premiu: c.premiu ? `${c.premiu} · ${c.ramase > 0 ? `${fmt(c.ramase)} din ${fmt(c.stoc)} rămase` : 'stoc terminat'}` : '' });
  const notaCamp = c => [c.textAI && !c.rezerva ? 'Text propus de AI, aprobat de organizator.' : '', c.linkPiesa ? `<a href="${esc(c.linkPiesa)}" target="_blank" rel="noopener" data-piesa>Ascultă piesa întreagă: fără puncte, fără stele</a>` : ''].filter(Boolean);
  const etCamp = c => [c.reclama ? 'Reclamă' : '', c.sponsor ? `${esc(c.sponsor)} prezintă` : ''].filter(Boolean).join(' · ');
  function viu() {
    const s = stareViu(), { c, r } = s;
    if (c) {
      const f = faptele(c);
      return `<article class="ac-viu"><div class="ac-vr">
        <button class="ac-vt" data-ac="campania" aria-label="${esc(c.titlu)}: toată campania"><small>${etCamp(c)}</small><b>${esc(c.titlu)}</b><span>${s.ceas || `${esc(c.premiu || f.piesa || c.slogan)}${c.puncte ? ` · +${fmt(c.puncte)} Coin` : ''}`}</span></button>
        <button class="btn btn-primary btn-sm" data-go="${s.go}">${s.scurt}</button></div>
        ${notaCamp(c).length ? `<p class="ac-nota">${notaCamp(c).join(' ')}</p>` : ''}</article>`;
    }
    const unul = (icoana, titlu, text, buton, go) => `<article class="ac-viu ac-unul"><span class="ac-ic">${ic(icoana)}</span><div class="ac-vt"><b>${titlu}</b><span>${text}</span></div><button class="btn btn-primary btn-sm" data-go="${go}">${buton}</button></article>`;
    if (s.joaca) return unul('semnal', 'Runda a început', `Mai ai <b data-pana="${r.seTerminaLa}"></b>`, s.scurt, s.go);
    if (s.bon) return unul('premii', 'Codul tău e gata', 'Arată-l la stand.', 'Arată codul', 'bets/cod');
    if (r && s.rezultat) return unul('semnal', 'Runda s-a terminat', 'Vezi cine a ghicit.', 'Rezultatul', s.go);
    if (r?.faza === 'lobby' && A.np.campanie) return unul('semnal', 'Urmează o rundă', 'Joacă toată sala.', 'Intră', s.go);
    if (s.online === false) return unul('games', 'Astro Jump', 'Merge și fără semnal.', 'Joacă', 'astro');
    return '';
  }
  // „A doua piesă”: doar cât mai sunt dueluri azi; rozul rămâne al rândului viu, dacă e unul
  function piesaHtml(cuViu) {
    const pl = A.planeta?.rand(cuViu) || A.oameni?.rand(cuViu); if (pl) return pl;   // „Ce planetă ești?”, până faci testul; apoi „Cu cine mergi?” și veștile de acolo
    const d = A.duel?.date(); if (!d || d.azi.gata || d.azi.facute >= d.azi.total || d.tot.facute >= d.tot.total || A.np.online === false) return '';
    return `<article class="ac-viu ac-unul"><span class="ac-ic">${ic('album')}</span><div class="ac-vt"><b>A doua piesă</b><span>${d.azi.facute ? `Dueluri azi: ${fmt(d.azi.facute)} din ${fmt(d.azi.total)}` : 'Asculți două, alegi\u00a0una.'}${d.album?.reclama ? ' · Reclamă' : ''}</span></div><button class="btn ${cuViu ? 'btn-ghost' : 'btn-primary'} btn-sm" data-go="piesa">Alege</button></article>`;
  }
  // toată campania, la o atingere: slogan, loc, oră, misiune, premiu
  function foaiaCampaniei() {
    const s = stareViu(), c = s.c; if (!c) return; const f = faptele(c);
    A.sheet.open(`<div class="slip ac-foaie"><small>${etCamp(c)}</small><h3>${esc(c.titlu)}</h3>${c.slogan ? `<p>${esc(c.slogan)}</p>` : ''}
      <ul>${[['nota', f.piesa], ['pin', f.unde], ['premii', f.premiu + (c.puncte ? ` · +${fmt(c.puncte)} Coin` : '')]].filter(x => x[1]).map(([i, t]) => `<li>${ic(i)}<span>${esc(t)}</span></li>`).join('')}</ul>
      <button class="btn btn-primary btn-lg" data-go="${s.go}" data-inchide>${s.buton}</button>${notaCamp(c).map(n => `<p class="ac-nota">${n}</p>`).join('')}</div>`);
  }

  const multiplu = p => p.puncteCod ? `+${fmt(p.puncteCod)}` : `×${String(p.multiplu ?? 1).replace('.', ',')}`;
  function parteneriHtml() {
    if (!matur() || !P.parteneri?.length) return '';
    const l = [...P.parteneri].sort((a, b) => !!b.logo - !!a.logo).slice(0, 6);
    return A.ui.sectionHead('Parteneri', 'parteneri') + `<div class="ac-marci">${l.map(p => `<button data-go="parteneri/${esc(p.id)}" aria-label="${esc(p.nume)}, ${p.puncteCod ? `${p.puncteCod} Nibiru Coin la un cod` : `Nibiru Coin de ${p.multiplu ?? 1} ori`}">${P.logo(p)}<b>${multiplu(p)}</b></button>`).join('')}</div><p class="ac-nota">Reclamă. Parteneri și rate de exemplu.</p>`;
  }

  /* ================= CÂȘTIGĂ ================= */
  const UNDE = { vizita: 'bets/cod', semnal: 'bets/acum', pronostic: 'bets/pron', echipaj: 'orbita/clan' };
  const ICM = { vizita: 'pin', semnal: 'semnal', pronostic: 'bets', echipaj: 'clan', runda: 'nota', doua: 'nota', trei: 'nota' };
  const randC = ({ icoana, titlu, text, cat = '', go, gata }) => `<button class="ac-r ac-link${gata ? ' gata' : ''}" data-go="${go}"><span class="ac-ic">${ic(icoana)}</span><span class="ac-t"><b>${titlu}</b><small>${text}</small></span>${gata ? `<span class="ac-bifa" aria-label="Făcut">${ic('check')}</span>` : cat ? `<span class="ac-cat">${cat}</span>` : ''}${ic('chev')}</button>`;
  const sectiune = (titlu, randuri, nota = '') => `<section class="ac-sec"><h2>${titlu}</h2><div class="ac-lista">${randuri.join('')}</div>${nota ? `<p class="ac-nota">${nota}</p>` : ''}</section>`;
  R.castiga = () => {
    if (A.np.copil) return; const d = P.date, j = d?.azi?.jocuri, reg = d?.reguli || { leiPePunct: 10 }, arena = A.np.arena, mis = arena?.misiuni || [], s = arena?.semnal, out = [cap('Câștigă'), `<section class="ac-sec"><h2>Stardust, din jocuri</h2>${P.stardust(true)}<p class="ac-nota">Din fiecare joc contează cel mai bun scor al zilei. Stardust nu se schimbă în bani.</p><button class="btn btn-primary btn-lg st-joc" data-go="games">Joacă</button></section>`];
    const se = d?.serie; if (se) out.push(`<section class="ac-sec"><div class="ac-lista"><button class="ac-r ac-link" data-ac="serie"><span class="ac-ic">${ic('serie')}</span><span class="ac-t"><b>${se.zile ? nr(se.zile, 'zi', 'zile') + ' la rând' : 'Seria de zile'}</b><small>${se.urmatorul ? `Încă ${nr(se.urmatorul.raman, 'zi', 'zile')} până la premiu` : 'Toate pragurile trecute'}</small></span>${se.urmatorul ? `<span class="ac-cat">+${fmt(se.urmatorul.puncte)} Stardust</span>` : ''}${ic('chev')}</button></div></section>`);
    if (matur()) {
      const cod = P.parteneri?.find(p => p.puncteCod), max = Math.max(1, ...(P.parteneri || []).map(p => p.multiplu || 1)), rata = `1 la ${reg.leiPePunct} lei`;
      out.push(sectiune('Cumpărături, în Nibiru Coin', [
        randC({ icoana: 'card', titlu: 'Cardul la casă', text: 'Arăți codul când plătești.', cat: rata, go: 'card' }),
        randC({ icoana: 'bon', titlu: 'Poza bonului', text: 'Dacă ai uitat de card.', cat: rata, go: 'parteneri/bon' }),
        cod && randC({ icoana: 'cheita', titlu: 'Codul de sub cheiță', text: `${esc(cod.nume)}: îl scrii în aplicație.`, cat: `+${fmt(cod.puncteCod)}`, go: 'parteneri/' + esc(cod.id) })
      ].filter(Boolean), `${max > 1 ? `La unii parteneri iei de până la ${String(max).replace('.', ',')} ori mai mult. ` : ''}Reclamă. Parteneri și rate de exemplu.`));
    }
    const mS = mis.find(m => m.id === 'semnal'), raspunsS = s && s.raspunsulMeu != null;
    out.push(sectiune('Arena, în Nibiru Coin', [
      s && randC({ icoana: 'semnal', titlu: 'Semnalul zilei', text: raspunsS ? 'Ai răspuns. Mâine vine altul.' : mS && !mS.facuta ? 'Prima dată când răspunzi.' : 'O întrebare de muzică pe zi.', cat: mS && !mS.facuta ? `+${fmt(mS.puncte)}` : s.stele ? nr(s.stele, 'stea', 'stele') : '', go: 'bets/acum', gata: raspunsS }),
      ...mis.filter(m => !['semnal', 'echipaj'].includes(m.id) && !m.facuta).map(m => randC({ icoana: ICM[m.id] || 'misiune', titlu: esc(m.titlu), text: m.tinta > 1 ? `${m.progres} din ${m.tinta}` : 'O singură dată', cat: m.puncte ? `+${fmt(m.puncte)}` : '', go: UNDE[m.id] || (A.np.runda ? 'bets/runda' : 'bets/acum') }))
    ].filter(Boolean)));
    const v = stareViu(), c = v.c;
    out.push(sectiune('Campanii, în Nibiru Coin', [
      c ? randC({ icoana: 'campanii', titlu: esc(c.titlu), text: etCamp(c), cat: c.puncte ? `+${fmt(c.puncte)}` : '', go: v.go }) : randC({ icoana: 'campanii', titlu: matur() ? 'Story la parteneri' : 'Campanii din stațiune', text: matur() ? 'Pui story cu Coca-Cola sau Takis.' : 'Misiuni cu insigne și Stardust.', cat: matur() ? '+50' : '', go: 'campaigns' })
    ], c && c.textAI && !c.rezerva ? 'Text propus de AI, aprobat de organizator.' : ''));
    const e = A.np.eu?.echipaj || arena?.echipaj, mE = mis.find(m => m.id === 'echipaj' && !m.facuta);
    out.push(sectiune('Clan', [randC({ icoana: 'clan', titlu: e ? esc(e.nume) : 'Fă un clan', text: e ? `${nr(e.membri.length, 'om', 'oameni')}. Mai cheamă un prieten.` : 'Urcați împreună în Orbita.', cat: mE ? `+${fmt(mE.puncte)}` : '', go: 'orbita/clan' })]));
    pune($('#v-castiga'), out.join(''));
  };

  /* ================= ISTORIC ================= */
  R.istoric = () => {
    if (A.np.copil) return; const l = miscari(), zile = []; let z = null;
    l.forEach(r => { const t = ziua(r.la); if (t !== z?.t) zile.push(z = { t, r: [] }); z.r.push(r); });
    const s = P.date?.sezon;
    pune($('#v-istoric'), cap('Istoric') + (l.length ? zile.map(z => `<section class="ac-sec"><h2>${z.t}</h2><div class="ac-lista">${z.r.map(r => rand(r)).join('')}</div></section>`).join('') + (matur() && l.some(r => r.partener) ? '<p class="ac-nota">Reclamă. Parteneri și rate de exemplu.</p>' : '')
      : P.date ? `<div class="ac-gol"><b>Încă nimic aici</b><p>${matur() ? 'Primii Nibiru Coin vin de la un partener sau dintr-o campanie.' : 'Primii Nibiru Coin vin din Arena sau dintr-o campanie.'}</p><button class="btn btn-primary" data-go="castiga">Vezi cum îi câștigi</button></div>`
        : `<div class="ac-gol"><b>${A.np.online === false ? 'Fără semnal' : 'Se încarcă'}</b><p>${A.np.online === false ? 'Istoricul apare când revine semnalul.' : 'O clipă.'}</p></div>`));
  };

  /* ================= CARDUL (18+) ================= */
  const C = { date: null, cerut: 0, stiute: null, ceas: 0, intreb: 0, mare: null, eroare: '', dif: 0 };
  const acum = () => Date.now() + C.dif; A.on('np:stare', s => { if (s?.acum) C.dif = s.acum - Date.now(); });
  async function iaCodul() {
    if (Date.now() - C.cerut < 1500) return; C.cerut = Date.now();
    const r = await NP.get('/api/card'); if (A.screen !== 'card') return;
    if (r?.ok) { C.date = r; C.eroare = ''; } else C.eroare = r?.cod === 'retea' ? 'Fără semnal. Codul apare când revine.' : r?.mesaj || 'Codul nu a venit. Mai încercăm.';
    R.card();
  }
  const qr = x => /^\s*(<\?xml|<svg)/.test(x) ? x : `<img src="${esc(x)}" alt="">`;
  R.card = () => {
    if (!matur()) return; const v = $('#v-card'), d = C.date, bun = d && d.expiraLa > acum() - 4000;
    if (v._zone !== 'card') { v._zone = 'card'; v.innerHTML = `${cap('Card')}<section class="ac-card" id="acCard"></section><p class="ac-total" id="acTotal"></p><p class="ac-nota" id="acUnde"></p><div class="ac-mare" id="acMare" role="status" hidden></div>`; }
    pune($('#acCard'), bun ? `<p class="ac-arata">Arată-l la casă</p><div class="ac-qr" role="img" aria-label="Codul tău, ca imagine de scanat">${qr(d.qr)}</div><b class="ac-cod">${esc(d.cod)}</b><div class="ac-timp"><i id="acTimp"></i></div><small id="acRamas">se schimbă la 30 de secunde</small>`
      : `<p class="ac-arata">Arată-l la casă</p><div class="ac-qr gol"></div><small>${esc(C.eroare || 'Se pregătește codul.')}</small>`);
    const s = P.sold(); pune($('#acTotal'), s == null ? '' : `Ai <b>${(fmt(s) + ' Coin')}</b>${P.date && s ? `, adică ${lei(P.date.valoareLei)}` : ''}`);
    const la = (P.parteneri || []).filter(p => p.casa).map(p => esc(p.nume)); pune($('#acUnde'), `${la.length ? `Merge la ${la.length > 1 ? la.slice(0, -1).join(', ') + ' și ' + la.at(-1) : la[0]}. ` : ''}Reclamă. Parteneri și rate de exemplu.`);
    bate();
  };
  function bate() {
    const t = $('#acTimp'), x = $('#acRamas'), d = C.date; if (A.screen !== 'card' || !d) return;
    const ms = d.expiraLa - acum(), s = Math.max(0, Math.ceil(ms / 1000));
    if (t) { t.style.transform = `scaleX(${Math.max(0, Math.min(1, ms / 30000))})`; x.textContent = s ? `se schimbă în ${s} s` : 'se schimbă acum'; }
    if (ms <= 150) iaCodul();
  }
  async function intreaba() {
    if (A.screen !== 'card' || document.hidden) return; await P.incarca(); if (A.screen !== 'card') return;
    const l = P.date?.istoric || []; if (!P.date) return;
    if (!C.stiute) { C.stiute = new Set(l.map(r => r.id)); return; }
    const noua = l.filter(r => !C.stiute.has(r.id) && r.puncte > 0); l.forEach(r => C.stiute.add(r.id));
    const r = noua.find(r => r.fel === 'partener' || r.partener) || noua[0]; if (r) aVenit(r);
  }
  function aVenit(r) {
    const p = r.partener && P.partener(r.partener), m = $('#acMare'); if (!m) return;
    m.innerHTML = `${p ? P.logo(p) : ''}<b>+${fmt(r.puncte)}</b><span>Nibiru Coin</span><p>${p ? `la ${esc(p.nume)}` : esc(r.titlu)}${r.suma ? `, ${suma(r.suma)}` : ''}</p><button class="btn btn-primary" data-ac="gata">Gata</button>`;
    m.hidden = false; try { navigator.vibrate?.([30, 50, 90]); } catch (e) {} try { A.sfx.win(); } catch (e) {}
    if (!liniste()) { const b = m.getBoundingClientRect(); A.fx?.burst(b.left + b.width / 2, b.top + b.height * .36, '#ff7cc8', 46, 9); }
    clearTimeout(C.mare); C.mare = setTimeout(inchideMare, 6000); C.cerut = 0; iaCodul(); A.np.citeste();   // codul folosit nu mai e bun, iar soldul din antet se schimbă și el
  }
  const inchideMare = () => { clearTimeout(C.mare); const m = $('#acMare'); if (m) m.hidden = true; };
  const opreste = () => { clearInterval(C.ceas); clearInterval(C.intreb); C.ceas = C.intreb = 0; };
  A.on('screen:enter', id => {
    if (id !== 'card' || !matur()) return; opreste(); C.stiute = null; C.cerut = 0; C.date = C.date && C.date.expiraLa > acum() + 1000 ? C.date : null;
    const start = () => { iaCodul(); intreaba(); }; NP.jucator() ? start() : A.np.citeste().then(start);
    C.ceas = setInterval(() => document.hidden || (C.date ? bate() : Date.now() - C.cerut > 2500 && iaCodul()), 250); C.intreb = setInterval(intreaba, 2000);
  });
  A.on('screen:leave', id => { if (id === 'card') { opreste(); inchideMare(); } });

  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-ac]'); if (!b) return;
    if (b.dataset.ac === 'campania') foaiaCampaniei(); if (b.dataset.ac === 'serie') foaiaSeriei(); if (b.dataset.ac === 'gata') inchideMare();
  });
})();
