/* „Cu cine mergi?”: căutarea de oameni, doar de la 18 ani (contractul: CONTRACT-OAMENI.md).
   Rute: #/oameni (fișa, apoi teancul) · #/oameni/fisa · #/oameni/mesaje · #/oameni/m-<id>. Filtrul e o foaie de jos.
   Serverul hotărăște cine se vede; aici doar arătăm. Textele oamenilor intră în pagină numai prin esc().
   Pentru celelalte ecrane: A.oameni = { rand(), asteapta() } */
(function () {
  'use strict';
  const A = window.Arcade, P = A?.planeta?.piese; if (!A?.ui || !A.arena || !P) return;
  const R = A.screens, { esc, ic } = A.ui, { $, $$ } = A.U, { toast, vibreaza, linistit } = A.arena.ajut, { PL, glob, tinta } = P, BAZA = '/nibiru/oameni/';
  A.views.push('oameni'); A.tabOf.oameni = 'home';
  $('main').insertAdjacentHTML('beforeend', '<section class="screen view" data-screen="oameni"><div class="wrap" id="v-oameni"></div><p class="oa-voce" id="oaVoce" aria-live="polite"></p></section>');
  Object.assign(A.icons, {
    mesaj: '<path d="M20.500 11.500a8.300 8.300 0 0 1-12 7.450L3.500 20.500l1.600-4.700a8.300 8.300 0 1 1 15.400-4.300z"/>', inapoi: '<path d="M9 14L4 9l5-5M4 9h10.500a5.500 5.500 0 0 1 0 11H10"/>', sageata: '<path d="M12 19.500V5M5.500 11.500L12 5l6.500 6.500"/>',
    puncte3: '<circle cx="5" cy="12" r="1.600" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.600" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.600" fill="currentColor" stroke="none"/>', cauta: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>'
  });

  /* ---------- starea ---------- */
  const S = { d: null, la: 0, lucrez: null, iar: false, e: '', F: A.store.get('oa_filtru', null), l: [], cheie: '', cauta: '', eC: '', mai: null, trecuti: [], capat: '', nou: null, vechi: new Set(A.store.get('oa_stiute', [])), vazute: A.store.get('oa_vazute', []), c: null, fi: null, salvez: false, intors: false, nrVesti: null };
  let O = null, L = null, eMod = '';                                                     // orașele și listele: aceleași module ca pe server
  const matur = () => A.np.varsta === '18', aici = () => A.screen === 'oameni', fisa = () => S.d?.fisa || null, calc = matchMedia('(hover:hover) and (pointer:fine)');
  const cere = (m, c, corp) => A.arena.cere(m, '/api/oameni' + c, corp), faraRetea = r => !r || r.cod === 'retea' || r.cod === 'server';
  const aduce = () => { eMod = ''; return Promise.all(['orase', 'liste'].map(m => import(`${BAZA}${m}.mjs`))).then(([o, l]) => { O = o; L = l; deseneaza(); }).catch(() => { eMod = 'retea'; deseneaza(); }); };
  const stiu = p => { if (S.vechi.has(p.id)) return; S.vechi.add(p.id); A.store.set('oa_stiute', [...S.vechi].slice(-200)); };
  const nestiute = () => (S.d?.perechi || []).filter(p => p.noua && !S.vechi.has(p.id) && !p.ultimul);
  const intreg = t => t.replace(/\p{L}+-\p{L}+/gu, '<nobr>$&</nobr>');                  // „s-a” nu se rupe la capăt de rând
  const spune = t => { const e = $('#oaVoce'); e.textContent = ''; setTimeout(() => { e.textContent = t; }, 60); };

  /* ---------- cum se scriu ---------- */
  const si = l => l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join(', ')} și ${l.at(-1)}`, nume = (lista, coduri) => (coduri || []).map(c => L.numeDin(lista, c)).filter(Boolean), mic = t => t[0].toLowerCase() + t.slice(1);
  const festivaluri = c => si(L.FESTIVALURI.filter(f => c?.includes(f.cod)).map(f => f.scurt)), caut = c => nume(L.CAUT, c).map(mic), unde = o => o ? O.undeSta(o) : '', loc = o => String(o.cod).endsWith('-alt') ? mic(o.nume) : o.nume;
  const totul = t => { const n = O.numeTara(t); return /[aă]$/.test(n) ? `toată ${n}` : n; }, sus = t => t[0].toUpperCase() + t.slice(1);
  const nrOameni = n => n === 1 ? 'un om' : String(n), exemplu = o => o.exemplu ? '<em class="oa-ex">Exemplu</em>' : '';
  const ora = ms => new Date(ms).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' }), ziua = ms => { const d = new Date(ms), a = new Date(), k = x => x.toDateString(); if (k(d) === k(a)) return 'Azi'; a.setDate(a.getDate() - 1); return k(d) === k(a) ? 'Ieri' : d.toLocaleDateString('ro-RO', { day: 'numeric', month: 'long' }); };

  /* ---------- desenul paginii ---------- */
  const v = $('#v-oameni');
  function scrie(zona, html) { if (v._z === zona && v._h === html) return false; const alta = v._z !== zona; if (alta) lasa(); v._z = zona; v._h = html; v.dataset.z = zona; v.innerHTML = html; if (alta) scrollTo(0, 0); return true; }
  const pune = (s, h) => { const e = typeof s === 'string' ? $(s, v) : s; if (e && e._h !== h) { e._h = h; e.innerHTML = h; return true; } };
  const plin = da => document.body.classList.toggle('oa-plin', da);
  const sus1 = (go, mijloc = '', dreapta = '') => `<header class="oa-sus"><button class="iconbtn" data-go="${go}" aria-label="Înapoi">${ic('back')}</button>${mijloc}<span class="oa-dr">${dreapta}</span></header>`;
  const deseneaza = () => { if (aici()) R.oameni(A.params || {}); };
  const stare = (zona, t, p, butoane = '', desen = '<span class="pl-stinsa"></span>', go = 'prieteni') => scrie(zona, `<div class="oa-ec">${sus1(go)}<section class="oa-stare">${desen}<h1>${intreg(t)}</h1>${p ? `<p>${intreg(p)}</p>` : ''}${butoane}</section></div>`);
  // planeta mea, singură pe orbită, cu locul celuilalt gol
  const POZA = o => `/nibiru/oameni/poze/${esc(o.poza)}.webp`, chip = (o, cls = '') => o.poza ? `<span class="oa-chip ${cls}" style="${tinta(o.planeta)}"><img src="${POZA(o)}" alt=""></span>` : glob(o.planeta, cls);   // doar exemplele au poză
  const singur = () => `<div class="oa-singur" aria-hidden="true"><svg viewBox="0 0 300 190"><ellipse cx="150" cy="95" rx="138" ry="52"/><circle cx="279" cy="76" r="15"/></svg>${glob(P_().zi)}</div>`;
  const P_ = () => A.planeta.gata() || { zi: 'Taina', fest: 'Cometa' };

  /* ---------- planetele vii: cel mult două canvasuri, mutate de la un cartonaș la altul, ca placa video să nu pornească de fiecare dată ---------- */
  const bazin = []; let cadru = 0, nrCadru = 0, tCadru = 0, lente = 0, roata = 0, faraViu = false, cerutViu = 0;
  async function inviaza(locuri) {
    const eu = ++cerutViu; if (linistit() || faraViu) return; let viu; try { ({ viu } = await import('/nibiru/planeta/viu.mjs')); } catch (e) { return; } if (eu !== cerutViu) return;
    await Promise.all(locuri.map(l => $('img', l)?.decode().catch(() => {}))); if (eu !== cerutViu) return; locuri = locuri.filter(l => l?.isConnected);
    for (const b of bazin) if (b.loc && !locuri.includes(b.loc)) desprinde(b);
    for (const l of locuri) {
      const p = PL[l.dataset.pviu]; if (!p || bazin.some(b => b.loc === l)) continue; let b = bazin.find(b => !b.loc);
      if (b) b.x.schimba(p); else { if (bazin.length > 1) continue; b = { c: document.createElement('canvas') }; b.x = viu(b.c, p, Math.min(600, Math.round(l.clientWidth * Math.min(2, devicePixelRatio || 1)))); if (!b.x) { faraViu = true; return; } bazin.push(b); }
      b.loc = l; b.rot = 0; b.da = false;
    }
    if (!cadru) { tCadru = 0; cadru = requestAnimationFrame(bate); }
  }
  const desprinde = b => { b.loc?.classList.remove('vie'); b.c.remove(); b.loc = null; };
  function stinge() { cerutViu++; bazin.splice(0).forEach(b => { desprinde(b); b.x.opreste(); }); cancelAnimationFrame(cadru); cadru = 0; }
  function bate(t) {
    if (!bazin.some(b => b.loc)) { cadru = 0; return; } cadru = requestAnimationFrame(bate); if (document.hidden || ++nrCadru % 2 && !roata) return;
    const dt = Math.min(100, t - (tCadru || t)); tCadru = t; if (dt > 75 && ++lente > 14) { faraViu = true; return stinge(); } if (dt < 40 && lente) lente -= .1;
    for (const b of bazin) { if (!b.loc) continue; b.rot += dt * .00024 + roata; if (!b.x.deseneaza(b.rot)) return stinge(); if (!b.da) { b.da = true; b.loc.append(b.c); b.loc.classList.add('vie'); } } roata = 0;
  }
  function lasa() { G = null; cancelAnimationFrame(orbita); cerutViu++; bazin.forEach(desprinde); }   // pleacă de pe o zonă
  let orbita = 0;

  /* ================= SERVERUL ================= */
  function citeste() {
    if (!window.NP || !matur() || !NP.jucator?.()) return Promise.resolve(); if (S.lucrez) { S.iar = true; return S.lucrez; } S.la = Date.now();
    return S.lucrez = cere('get', '').then(r => {
      if (!matur()) return; if (!r?.ok) { S.e = faraRetea(r) ? 'retea' : r.mesaj || 'Nu a mers. Mai încearcă.'; return deseneaza(); }
      const inainte = S.d, sal = inainte?.saluturi || 0; S.e = ''; S.d = { fisa: r.fisa || null, perechi: r.perechi || [], saluturi: r.saluturi | 0 }; A.store.set('oa_are', !!r.fisa);
      if (inainte && S.d.saluturi > sal && S.cheie) cauta(true);                         // cine tocmai te-a salutat intră imediat în teanc
      deseneaza(); if (A.screen === 'home') R.home(A.params || {});
    }).finally(() => { S.lucrez = null; if (S.iar) { S.iar = false; citeste(); } });
  }
  let coada = Promise.resolve(); const perand = f => coada = coada.then(f, f);          // salut, trecut, înapoi: în ordinea în care le-ai făcut

  /* ================= FIȘA: o propoziție cu locuri de completat ================= */
  const CAMPURI = ['nume', 'oras', 'festivaluri', 'caut', 'limbi'], gol = x => !x || !x.length;
  function ciorna() {
    if (S.fi) return S.fi; const f = fisa(), t = A.store.get('oa_fisa', null), lb = String(navigator.language || '').slice(0, 2).toLowerCase();
    return S.fi = f ? { nume: f.nume, oras: f.oras?.cod || '', festivaluri: [...f.festivaluri], caut: [...f.caut], limbi: [...f.limbi], semne: [...f.semne || []] } : t || { nume: '', oras: '', festivaluri: [], caut: [], limbi: L.LIMBI.some(l => l.cod === lb) ? [lb] : [], semne: [] };
  }
  const lipsa = () => CAMPURI.find(c => gol(ciorna()[c])), CAUT_P = { prieteni: 'prieteni', drum: 'companie la drum', grup: 'grup la concerte' };
  function fisaHtml() {
    const f = ciorna(), are = fisa(), o = O.oras(f.oras), b = (c, plin, golul) => `<a role="button" tabindex="0" data-oa="camp" data-c="${c}" class="${plin ? 'da' : ''}">${esc(plin || golul)}</a>`, fe = festivaluri(f.festivaluri), l = lipsa(), g = P_();
    scrie('fisa', `<div class="oa-ec oa-fisa" style="${tinta(g.zi)}">${sus1(are ? 'oameni' : 'prieteni')}<div class="oa-fp">${glob(g.zi, 'mare', true)}</div>
      <h1 class="oa-fraza">Sunt ${b('nume', f.nume, 'numele tău')}, din ${b('oras', o && loc(o), 'orașul tău')}. Merg la ${b('festivaluri', fe, 'ce festival')}${/!$/.test(fe) ? '' : '.'} Caut ${b('caut', si(f.caut.map(c => CAUT_P[c])), 'pe cine')}. Vorbesc ${b('limbi', si(nume(L.LIMBI, f.limbi)), 'ce limbi')}. ${b('semne', nume(L.SEMNE, f.semne).map((x, i) => i ? mic(x) : x).join(', '), 'Mai spui ceva?')}${f.semne.length ? '.' : ''}</h1>
      <div class="oa-fund"><button class="btn btn-primary btn-lg" data-oa="mai" ${S.salvez ? 'disabled' : ''}>${l ? f.nume || f.oras ? 'Continuă' : 'Completează' : are ? 'Salvează' : 'Găsește oameni'}</button>
      <p class="ac-nota">Alți oameni de peste 18 ani văd numele, orașul, planeta și ce ai ales aici. Niciodată vârsta, adresa sau răspunsurile tale. Te ascunzi oricând. Cât ai fișa, serverul ține cifrele planetei tale, ca să calculeze potrivirea.</p>
      ${are ? `<p class="pl-subsol"><button class="pl-link" data-oa="${are.pauza ? 'arata' : 'ascunde'}">${are.pauza ? 'Arată-mă din nou' : 'Ascunde-mă'}</button><button class="pl-link" data-oa="sterge">Șterge fișa</button></p>` : ''}</div></div>`);
    const p = $('.oa-fp .pl-g', v); if (p && !bazin.some(b => b.loc === p)) inviaza([p]);
  }
  const schimb = (c, x) => { ciorna()[c] = x; if (!fisa()) A.store.set('oa_fisa', S.fi); deseneaza(); };
  function campul(c) {
    const f = ciorna();
    if (c === 'nume') { foaie(`<form class="slip oa-f" data-oa="f-nume"><h3>Cum să-ți spună?</h3><input class="ar-in" name="nume" value="${esc(f.nume)}" maxlength="16" autocomplete="given-name" autocapitalize="words" spellcheck="false" enterkeyhint="done" aria-label="Numele tău" placeholder="Prenumele tău"><p class="slip-err" hidden>Scrie prenumele tău, doar litere, între 2 și 16.</p><button class="btn btn-primary btn-lg" type="submit">Gata</button></form>`, 'input'); return; }
    if (c === 'oras') { foaie(`<div class="slip oa-f oa-fo"><h3>Unde stai?</h3>${campOras('Scrie orașul')}<div class="oa-orase" data-unde="fisa"></div></div>`, 'input'); orase(''); return; }
    const M = { festivaluri: ['La ce festival mergi?', L.FESTIVALURI, 'mari', ''], caut: ['Ce cauți?', L.CAUT, 'mari', ''], limbi: ['Ce limbi vorbești?', L.LIMBI, '', ''], semne: ['Mai spui ceva?', L.SEMNE, '', `Cel mult ${L.MAX_SEMNE}. Poți sări peste.`] }[c];
    foaie(`<div class="slip oa-f"><h3>${M[0]}</h3>${M[3] ? `<p>${M[3]}</p>` : ''}<div class="oa-aleg ${M[2]}">${M[1].map(x => `<button data-oa="alege" data-c="${c}" data-v="${x.cod}" class="${f[c].includes(x.cod) ? 'da' : ''}" aria-pressed="${f[c].includes(x.cod)}">${c === 'limbi' ? sus(x.nume) : x.nume}${M[2] ? ic('check') : ''}</button>`).join('')}</div><button class="btn btn-primary btn-lg" data-oa="gata-camp" ${c !== 'semne' && gol(f[c]) ? 'disabled' : ''}>Gata</button></div>`);
  }
  const campOras = t => `<label class="oa-co">${ic('cauta')}<input class="ar-in" data-oa="oras" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="search" aria-label="${t}" placeholder="${t}"></label>`;
  const POPULARE = ['București', 'Cluj-Napoca', 'Paris', 'Londra', 'Milano', 'Madrid', 'Berlin'];
  function orase(text) {
    const z = $('#sheet .oa-orase'); if (!z) return; const q = text.trim(), l = q ? O.cautaOras(q, 8) : z.dataset.unde === 'fisa' ? POPULARE.flatMap(n => O.cautaOras(n, 1)) : [];
    z.innerHTML = l.map(o => `<button data-oa="ia-oras" data-v="${esc(o.cod)}"><b>${esc(o.nume)}</b>${o.alt ? '' : `<span>${esc(o.numeTara)}</span>`}</button>`).join('') || (q ? '<p>Nu găsim orașul. Scrie țara.</p>' : '');
  }
  function urmatorul() { const l = !fisa() && lipsa(); if (l) campul(l); else A.sheet.close(); }
  async function salveaza() {
    const l = lipsa(); if (l) return campul(l); if (S.salvez) return; S.salvez = true; fisaHtml();
    const r = await cere('post', '/fisa', { ...S.fi, profil: P.profilul() }); S.salvez = false;
    if (!r?.ok) { deseneaza(); return toast(r?.mesaj || 'Nu a mers. Mai încearcă.'); }
    const alt = fisa()?.oras?.cod !== r.fisa.oras.cod; S.d = { perechi: [], saluturi: 0, ...S.d, fisa: r.fisa }; S.fi = null; A.store.set('oa_fisa', null); S.cheie = ''; if (alt) filtru(null); vibreaza(15); A.nav('oameni'); deseneaza();
  }

  /* ================= FOAIA DE JOS ================= */
  let deLa = null;
  function foaie(html, focus) { if (!$('#sheet.open')) deLa = document.activeElement; A.sheet.open(html); const b = $('#sheet .sheet-body'), c = focus ? $(focus, b) : $('button:not([disabled])', b); $('#sheet .sheet-card').scrollTop = 0; c?.focus({ preventScroll: true }); if (c?.tagName === 'INPUT') c.setSelectionRange?.(c.value.length, c.value.length); }

  /* ================= FILTRUL ================= */
  const FI = () => S.F ||= { oras: fisa()?.oras?.cod || '', tara: '', festival: fisa()?.festivaluri?.[0] || '', caut: '', limba: '' };
  function filtru(f) { S.F = f; A.store.set('oa_filtru', f); S.cheie = ''; }
  const deUnde = f => f.oras ? loc(O.oras(f.oras) || { cod: '', nume: 'orașul tău' }) : f.tara ? totul(f.tara) : 'toată lumea', laCe = f => L.FESTIVALURI.find(x => x.cod === f.festival)?.scurt || 'orice festival';
  const propozitia = () => { const f = FI(), m = [f.caut && `caută ${mic(L.numeDin(L.CAUT, f.caut))}`, f.limba && `vorbește ${L.numeDin(L.LIMBI, f.limba)}`].filter(Boolean); return `<button data-oa="filtru" aria-label="Schimbă pe cine cauți"><span>Din <b>${esc(deUnde(f))}</b>, la <b>${laCe(f)}</b></span>${m.length ? `<small>${sus(m.join(', '))}</small>` : ''}</button>`; };
  let T = null;                                                                          // ce alegi în foaie, până apeși „Vezi oamenii”
  function foaiaFiltrului() {
    T = { ...FI() }; const a = fisa(), acasa = a.oras, alt = T.oras && T.oras !== acasa.cod ? O.oras(T.oras) : null, tara = alt?.tara || T.tara || acasa.tara;
    const ch = (k, val, t) => `<button data-oa="f" data-k="${k}" data-v="${val}">${t}</button>`, lb = [...new Set([...a.limbi, ...T.limba ? [T.limba] : []])];
    foaie(`<div class="slip oa-f oa-filtru"><h3>Pe cine cauți?</h3>
      <section><h4>De unde</h4><div class="oa-aleg">${[acasa, alt].filter(Boolean).map(o => ch('oras', o.cod, esc(sus(loc(o))))).join('')}${ch('tara', tara, esc(sus(totul(tara))))}${ch('tara', '', 'Toată lumea')}</div>${campOras('Alt oraș')}<div class="oa-orase" data-unde="filtru"></div></section>
      <section><h4>La ce festival</h4><div class="oa-aleg">${L.FESTIVALURI.map(f => ch('festival', f.cod, f.scurt)).join('')}${ch('festival', '', 'Oricare')}</div></section>
      <section><h4>Ce caută</h4><div class="oa-aleg">${ch('caut', '', 'Orice')}${L.CAUT.map(c => ch('caut', c.cod, c.nume)).join('')}</div></section>
      <section><h4>Ce limbă vorbește</h4><div class="oa-aleg" id="oaLimbi">${ch('limba', '', 'Oricare')}${L.LIMBI.map(l => `<button data-oa="f" data-k="limba" data-v="${l.cod}" ${lb.includes(l.cod) ? '' : 'hidden'}>${sus(l.nume)}</button>`).join('')}<button class="oa-mai" data-oa="alte-limbi">Altele</button></div></section>
      <div class="oa-lipit"><button class="btn btn-primary btn-lg" data-oa="aplica">Vezi oamenii</button></div></div>`);
    arataFiltrul();
  }
  const arataFiltrul = () => $$('#sheet [data-oa=f]').forEach(b => { const { k, v: x } = b.dataset, da = k === 'oras' ? T.oras === x : k === 'tara' ? !T.oras && T.tara === x : T[k] === x; b.classList.toggle('da', da); b.setAttribute('aria-pressed', da); });

  /* ================= TEANCUL ================= */
  const SCHELET = `<div class="oa-ec oa-cauta"><header class="oa-sus"><button class="iconbtn" data-go="prieteni" aria-label="Înapoi">${ic('back')}</button><span class="oa-dr" id="oaDr"></span></header><h1 class="oa-prop" id="oaProp"></h1>
    <div class="oa-teanc" id="oaTeanc" role="group" aria-label="Oameni care merg la festival. Săgeată dreapta salută, săgeată stânga trece mai departe."></div><section class="oa-stare" id="oaStare"></section>
    <div class="oa-but"><button class="oa-in" data-oa="inapoi" aria-label="Înapoi la ultimul">${ic('inapoi')}</button><button class="btn btn-ghost btn-lg" data-oa="treci"><kbd>←</kbd>Treci</button><button class="btn btn-primary btn-lg" data-oa="saluta">Salută<kbd>→</kbd></button></div></div>`;
  const corpul = () => { const f = FI(), c = {}; if (f.oras) c.oras = f.oras; else if (f.tara) c.tara = f.tara; for (const k of ['festival', 'caut', 'limba']) if (f[k]) c[k] = f[k]; return c; };
  async function cauta(inPlus) {
    const k = JSON.stringify(corpul()); if (S.cauta === k) return; S.cauta = k; if (!inPlus) { S.l = []; S.cheie = k; S.mai = null; S.eC = S.capat = ''; S.trecuti = []; }
    const r = await cere('post', '/cauta', corpul()); if (S.cauta === k) S.cauta = ''; if (S.cheie !== k) return;
    if (!r?.ok) { if (!S.l.length) S.eC = faraRetea(r) ? 'retea' : r.mesaj || 'Nu a mers. Mai încearcă.'; if (r?.cod === 'fara_fisa') citeste(); return deseneaza(); }
    for (const o of r.oameni || []) { const x = o.teASalutat && S.l.find(x => x.id === o.id); if (!x || x.teASalutat) continue; x.teASalutat = true; if (S.l.indexOf(x) > 1) S.l = [S.l[0], x, ...S.l.slice(1).filter(y => y !== x)]; const c = $$('.oa-card:not(.zboara)', v).find(c => c._om === x); if (c) $('.oa-cj', c).insertAdjacentHTML('afterbegin', TE_A); }   // era deja în teanc când te-a salutat
    const am = new Set([...S.l, ...S.trecuti].map(o => o.id)), noi = (r.oameni || []).filter(o => !am.has(o.id) && !S.plecati?.has(o.id)), sal = noi.filter(o => o.teASalutat); S.eC = ''; S.mai = r.maiLarg || null; S.plin = r.oameni.length >= 30;
    S.l = inPlus && S.l.length ? [S.l[0], ...sal, ...S.l.slice(1), ...noi.filter(o => !o.teASalutat)] : [...S.l, ...noi];
    if (S.l.length && !S.vazute.includes(k)) { S.vazute = [...S.vazute, k].slice(-60); A.store.set('oa_vazute', S.vazute); } if (!S.l.length) S.capat = k; deseneaza();
  }
  function teanc() {
    const f = fisa(); if (f.ascunsa) return void stare('verificata', 'Fișa ta e verificată.', 'Până se termină, nu apari în căutare. Mesajele tale rămân.', '<button class="btn btn-ghost btn-lg" data-go="oameni/mesaje">Vezi mesajele</button>');
    if (f.pauza) return void stare('ascuns', 'Fișa ta e ascunsă.', 'Nu apari în căutare și nu vezi pe nimeni. Mesajele rămân.', '<button class="btn btn-primary btn-lg" data-oa="arata">Arată-mă din nou</button><button class="pl-link" data-go="oameni/mesaje">Vezi mesajele</button>', singur());
    const k = JSON.stringify(corpul()); if (S.cheie !== k) cauta();
    scrie('cauta', SCHELET); pune('#oaProp', propozitia()); const n = S.d.perechi.reduce((s, p) => s + (p.necitite || 0), 0);
    pune('#oaDr', `<button class="iconbtn oa-eu" data-go="oameni/fisa" aria-label="Fișa ta">${glob(P_().zi)}</button><button class="iconbtn" data-go="oameni/mesaje" aria-label="Mesaje${n ? `, ${n} necitite` : ''}">${ic('mesaj')}${n ? `<i class="oa-nr">${n > 99 ? '99+' : n}</i>` : ''}</button>`);
    const ec = $('.oa-cauta', v), fel = S.l.length ? 'teanc' : S.eC ? 'cazut' : S.capat === k ? 'gol' : 'cauta'; ec.dataset.fel = fel; $('.oa-in', v).disabled = !S.trecuti.length;
    if (fel === 'teanc') return carti(); $('#oaTeanc', v).replaceChildren(...$$('.oa-card.zboara', v), ...fel === 'cauta' ? [schelet()] : []); if (fel === 'cauta') { if (!S.cauta && S.cheie === k) cauta(true); return; }
    ec.style.setProperty('--a', PL[P_().zi].a); if (fel === 'cazut') return void pune('#oaStare', `<span class="pl-stinsa"></span><h2>${S.eC === 'retea' ? 'Fără semnal' : esc(S.eC)}</h2>${S.eC === 'retea' ? '<p>Oamenii apar când revine semnalul.</p>' : ''}<button class="btn btn-primary btn-lg" data-oa="iar">Mai încearcă</button>`);
    capatul(k);
  }
  const schelet = () => { const e = document.createElement('div'); e.className = 'oa-card oa-schelet sus'; e.innerHTML = '<span class="pl-stinsa"></span><i></i><i></i><i></i>'; e.setAttribute('aria-label', 'Se caută'); return e; };
  function capatul(k) {
    const f = FI(), cum = [f.caut && `caută ${mic(L.numeDin(L.CAUT, f.caut))}`, f.limba && `vorbește ${L.numeDin(L.LIMBI, f.limba)}`].filter(Boolean).join(' și '), vaz = S.vazute.includes(k), de = esc(deUnde(f)), m = S.mai || {}, lume = m.lume?.cati ?? m.lume, vezi = (c, unde, act) => { const n = c?.oameni | 0, e = c?.exemple | 0; return n || e ? `<button class="btn" data-oa="larg" data-v="${act}">Vezi ${n ? nrOameni(n) : e === 1 ? 'un exemplu' : `${e}${e % 100 > 19 || e % 100 === 0 ? ' de' : ''} exemple`} din ${esc(unde)}</button>` : ''; };
    const t = f.oras && m.tara ? vezi(m.tara.cati, O.numeTara(m.tara.cod), 'tara') : '', l = f.oras || f.tara ? vezi(lume, 'toată lumea', 'lume') : '', acelasi = t && l && JSON.stringify(m.tara.cati) === JSON.stringify(lume), B = [acelasi ? '' : t, l].filter(Boolean), ex = [m.tara?.cati, lume].some(c => c?.exemple && c?.oameni);
    if (pune('#oaStare', `${singur()}<h2>${vaz ? `<nobr>I-ai</nobr> văzut pe toți din ${de}.` : cum ? `Nimeni din ${de} care ${cum}.` : `Nimeni din ${de} încă.`}</h2><p>${B.length ? cum ? 'Caută mai departe sau alege mai puține filtre.' : 'Caută puțin mai departe.' : 'Fișa ta se vede. Cine te salută apare aici.'}</p>
      ${B.map((b, i) => b.replace('class="btn"', `class="btn ${i ? 'btn-ghost' : 'btn-primary'} btn-lg"`)).join('') || '<button class="btn btn-primary btn-lg" data-oa="filtru">Schimbă pe cine cauți</button>'}${ex ? '<p class="ac-nota">Apar și oameni de exemplu, marcați.</p>' : ''}${S.trecuti.length ? '<button class="pl-link" data-oa="inapoi">Înapoi la ultimul</button>' : ''}`)) spune($('#oaStare h2', v).textContent);
  }

  /* ---------- un cartonaș ---------- */
  const randuri = o => [['Merge la', festivaluri(o.festivaluri)], ['Caută', caut(o.caut).join(', ')], ['Vorbește', nume(L.LIMBI, o.limbi).join(', ')]].filter(x => x[1]).map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('');
  const TE_A = '<em class="oa-te">Te-a salutat</em>';
  function carte(o) {
    const e = document.createElement('article'); e.className = `oa-card ${o.poza ? 'cu-poza' : ''}`; e._om = o; e.style.cssText = tinta(o.planeta); e.setAttribute('aria-roledescription', 'cartonaș'); e.setAttribute('aria-label', `${o.nume}, ${unde(o.oras)}. Vă potriviți ${o.procent} la sută.${o.exemplu ? ' Om de exemplu.' : ''}`);
    e.innerHTML = `${o.poza ? `<img class="oa-foto" src="${POZA(o)}" alt="" draggable="false"><div class="oa-cp"></div>` : `<div class="oa-cp">${glob(o.planeta, 'mare', true)}</div>`}<header><span>${o.poza ? glob(o.planeta) : ''}${esc(o.planeta)}</span><b>${o.procent | 0}<small>%</small><i>potrivire</i></b></header>
      <div class="oa-cj">${o.teASalutat ? TE_A : ''}<h2>${esc(o.nume)}${exemplu(o)}</h2><p class="oa-loc">${esc(unde(o.oras))}</p>${o.comune?.length ? `<p class="oa-com"><small>În comun</small>${o.comune.slice(0, 3).map(x => `<span>${esc(x)}</span>`).join('')}</p>` : ''}<dl>${randuri(o)}</dl>${o.semne?.length ? `<p class="oa-sem">„${esc(nume(L.SEMNE, o.semne).map((x, i) => i ? mic(x) : x).join(', '))}”</p>` : ''}</div>
      <button class="oa-i" data-oa="detalii" aria-label="Mai multe despre ${esc(o.nume)}">${ic('puncte3')}</button><b class="oa-st da" aria-hidden="true">Salută</b><b class="oa-st nu" aria-hidden="true">Treci</b>`;
    return e;
  }
  function carti() {
    const t = $('#oaTeanc', v), vreau = S.l.slice(0, 3), am = new Map($$('.oa-card:not(.zboara):not(.oa-schelet)', t).map(c => [c._om.id, c])); $('.oa-schelet', t)?.remove(); let noua = false;
    vreau.forEach((o, i) => { let c = am.get(o.id); if (!c) t.prepend(c = carte(o)); am.delete(o.id); if (i === 0 && !c.classList.contains('sus')) noua = true; c._i = i; c.style.zIndex = 5 - i; c.classList.toggle('sus', !i); c.inert = i > 0; c.ariaHidden = i > 0 ? 'true' : 'false'; if (!i) { c.tabIndex = -1; if (!G && !c._x) { c.style.transform = ''; c.style.opacity = ''; c.style.setProperty('--um', 0); } } });   // și la „Treci” din buton urcă la locul din față
    am.forEach(c => c.remove()); if (!G) aseaza(0); const c = $('.oa-card.sus', t); $('.oa-cauta', v).style.setProperty('--a', PL[vreau[0].planeta]?.a || '#a03cff');
    if (noua && !vreau[0].poza) { const l = $('.pl-g', c), z = $('.oa-card.zboara', t); setTimeout(() => { if (c.isConnected && c.classList.contains('sus')) inviaza([l]); }, z ? 360 : 0); }
    if (S.l.length < 5 && S.plin) { S.plin = false; cauta(true); }                          // serverul dă cel mult 30 odată
  }
  // cele de dedesubt urcă pe măsură ce îl tragi pe cel de sus
  function aseaza(k) { for (const c of $$('.oa-card:not(.zboara)', v)) if (c._i > 0) { const p = c._i - k; c.style.transform = `translate3d(0,${(p * 13).toFixed(1)}px,0) scale(${(1 - p * .05).toFixed(4)})`; c.style.setProperty('--um', Math.min(1, p) * .2); c.style.opacity = Math.max(0, Math.min(1, 2.02 - p)); } }

  /* ---------- glisarea: 1 la 1 sub deget, prag cu vibrație, arc înapoi, aruncare după viteză ---------- */
  let G = null, atins = 0;
  const prag = c => Math.min(130, c.offsetWidth * .3);
  function muta(c, x, y, sens = 1) {
    const w = c.offsetWidth, k = x / prag(c), p = Math.min(1, Math.abs(k)); c._x = x; c._y = y; c._s = sens; c.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${(x / w * 10 * sens).toFixed(2)}deg)`;
    c.style.setProperty('--da', Math.max(0, Math.min(1, k))); c.style.setProperty('--nu', Math.max(0, Math.min(1, -k))); c.classList.toggle('peste', p === 1); aseaza(p); const b = $('.oa-but', v); b?.style.setProperty('--da', Math.max(0, Math.min(1, k))); b?.style.setProperty('--nu', Math.max(0, Math.min(1, -k))); return p === 1;
  }
  const odihna = c => { c.style.transform = ''; c.style.removeProperty('--da'); c.style.removeProperty('--nu'); c.classList.remove('peste', 'trag'); c._x = c._y = 0; const b = $('.oa-but', v); b?.style.removeProperty('--da'); b?.style.removeProperty('--nu'); $('#oaTeanc', v)?.classList.remove('trag'); };
  function arc(c, vx = 0, vy = 0) {                                                      // resort, cu o mică trecere dincolo; îl poți prinde din nou din mers
    if (linistit()) { odihna(c); return aseaza(0); } const eu = c._arc = {}; let x = c._x || 0, y = c._y || 0, t0 = 0; vx *= 1000; vy *= 1000; c.classList.add('trag');
    const pas = t => { if (c._arc !== eu || !c.isConnected) return; let dt = Math.min(34, t - (t0 || t - 16)) / 1000; t0 = t; for (; dt > 0; dt -= .004) { vx += (-300 * x - 21 * vx) * .004; vy += (-300 * y - 21 * vy) * .004; x += vx * .004; y += vy * .004; } if (Math.hypot(x, y) < .4 && Math.hypot(vx, vy) < 8) { odihna(c); return aseaza(0); } muta(c, x, y, c._s); requestAnimationFrame(pas); };
    requestAnimationFrame(pas);
  }
  function arunca(c, s, vx = 0, vy = 0) {
    c._arc = null; c.classList.add('zboara'); c.classList.remove('sus'); c.inert = true; $('#oaTeanc', v)?.classList.remove('trag'); const b = $('.oa-but', v); b?.style.removeProperty('--da'); b?.style.removeProperty('--nu');
    if (linistit()) return void c.animate([{ opacity: 1 }, { opacity: 0 }], 140).finished.finally(() => c.remove());
    const x = c._x || 0, y = c._y || 0, w = c.offsetWidth, X = s * (innerWidth / 2 + w * .75), r = c._s || 1, deg = x => x / w * 10 * r, din = { transform: `translate3d(${x}px,${y}px,0) rotate(${deg(x)}deg)` }, rep = Math.abs(vx), D = x ? Math.max(170, Math.min(380, Math.abs(X - x) / Math.max(1.5, rep))) : 430;
    c.style.setProperty(s > 0 ? '--da' : '--nu', 1); c.classList.add('peste'); c.animate(x ? [din, { transform: `translate3d(${X}px,${y + vy * D * .7}px,0) rotate(${deg(X)}deg)` }] : [din, { transform: `translate3d(${s * w * .2}px,-6px,0) rotate(${s * 3}deg)`, offset: .42, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translate3d(${X}px,10px,0) rotate(${s * 13}deg)` }], { duration: D, easing: x ? 'cubic-bezier(.3,.5,.7,1)' : 'cubic-bezier(.3,0,.5,1)', fill: 'forwards' }).finished.catch(() => {}).finally(() => c.remove());
  }
  v.addEventListener('pointerdown', e => {
    const c = e.target.closest?.('.oa-card.sus:not(.oa-schelet)'); if (!c || G || e.button || e.target.closest('button')) return; c._arc = null;
    G = { c, id: e.pointerId, x0: e.clientX - (c._x || 0), y0: e.clientY - (c._y || 0), sx: e.clientX, sy: e.clientY, trag: !!c._x, sens: c._x ? c._s : e.clientY < c.getBoundingClientRect().top + c.offsetHeight * .6 ? 1 : -1, u: [[e.timeStamp, e.clientX, e.clientY]], peste: false, mouse: e.pointerType === 'mouse' };
    if (G.trag) apuca();
  });
  const apuca = () => { try { G.c.setPointerCapture(G.id); } catch (e) {} G.c.classList.add('trag'); $('#oaTeanc', v).classList.add('trag'); };
  v.addEventListener('pointermove', e => {
    if (!G || e.pointerId !== G.id) return; const dx = e.clientX - G.sx, dy = e.clientY - G.sy;
    if (!G.trag) { if (Math.hypot(dx, dy) < 7) return; if (!G.mouse && Math.abs(dy) > Math.abs(dx)) { G = null; return; } G.trag = true; apuca(); }   // pe verticală derulează pagina, nu cartonașul
    const u = G.u, x = e.clientX - G.x0; roata += (e.clientX - u.at(-1)[1]) * .0045; u.push([e.timeStamp, e.clientX, e.clientY]); while (u.length > 2 && e.timeStamp - u[0][0] > 90) u.shift();
    const p = muta(G.c, x, e.clientY - G.y0, G.sens); if (p && !G.peste) vibreaza(12); G.peste = p;
  });
  const ridica = (e, rupt) => {
    if (!G || e.pointerId !== G.id) return; const { c, trag, u } = G; G = null; if (!trag) return; atins = Date.now(); const a = u[0], z = u.at(-1), dt = Math.max(1, z[0] - a[0]), vechi = e.timeStamp - z[0] > 80, vx = vechi ? 0 : (z[1] - a[1]) / dt, vy = vechi ? 0 : (z[2] - a[2]) / dt, x = c._x || 0, s = Math.sign(x);
    if (!rupt && s && (Math.abs(x) >= prag(c) && vx * s > -.3 || vx * s > .55 && Math.abs(x) > 22)) return hotaraste(s, vx, vy); arc(c, vx, vy);
  };
  v.addEventListener('pointerup', e => ridica(e)); v.addEventListener('pointercancel', e => ridica(e, true));
  v.addEventListener('click', e => { if (Date.now() - atins < 260) { e.stopPropagation(); e.preventDefault(); return; } if (e.target.closest('.oa-card.sus:not(.oa-schelet)') && !e.target.closest('button')) detalii(); }, true);

  function hotaraste(s, vx, vy) {
    const o = S.l[0], c = $('.oa-card.sus', v); if (!o || c?._om !== o) return; const t = document.activeElement?.closest?.('.oa-card');
    S.l.shift(); (S.plecati ||= new Set()).add(o.id); arunca(c, s, vx, vy); vibreaza(s > 0 ? [14, 30, 20] : 8); A.sfx[s > 0 ? 'pop' : 'swap']?.(s > 0 ? 5 : 0); if (s < 0) S.trecuti = [...S.trecuti, o].slice(-20); if (!S.l.length) S.capat = ''; teanc();
    const n = S.l[0]; if (n) { if (t) $('.oa-card.sus', v)?.focus({ preventScroll: true }); spune(`${n.nume}, ${unde(n.oras)}, ${n.procent} la sută.`); }
    perand(async () => {
      const r = await cere('post', s > 0 ? '/saluta' : '/treci', { id: o.id }); if (!r?.ok) { if (r?.cod === 'om') return; S.trecuti = S.trecuti.filter(x => x !== o); intoarce(o, s); return toast(r?.mesaj || 'Nu a mers. Mai încearcă.'); }
      if (o.teASalutat && S.d) S.d.saluturi = Math.max(0, S.d.saluturi - 1);
      if (s > 0 && r.pereche) { S.d.perechi = [r.pereche, ...S.d.perechi.filter(p => p.id !== r.pereche.id)]; S.nou = r.pereche; if (aici() && v._z === 'cauta') setTimeout(deseneaza, linistit() ? 0 : 160); }
    });
  }
  function intoarce(o, s) { // cartonașul vine înapoi pe unde a plecat
    S.plecati?.delete(o.id); S.l = [o, ...S.l.filter(x => x.id !== o.id)]; if (!aici() || v._z !== 'cauta') return; teanc(); const c = $('.oa-card.sus', v); if (!c || c._om !== o || linistit()) return; muta(c, s * innerWidth * .95, 0, 1); c.style.setProperty('--da', 0); c.style.setProperty('--nu', 0); arc(c);
  }
  function inapoi() { const o = S.trecuti.at(-1); if (!o) return; S.trecuti = S.trecuti.slice(0, -1); vibreaza(8); A.sfx.swap?.(); intoarce(o, -1); spune(`${o.nume} e din nou în față.`); perand(async () => { const r = await cere('post', '/inapoi', {}); if (!r?.ok || r.om?.id !== o.id) { S.cheie = ''; deseneaza(); if (!r?.ok) toast(r?.mesaj || 'Nu a mers. Mai încearcă.'); } }); }
  function detalii() {
    const o = S.l[0]; if (!o) return; foaie(`<div class="slip oa-f oa-det" style="${tinta(o.planeta)}"><div class="oa-dc">${chip(o)}<span><h3>${esc(o.nume)}${exemplu(o)}</h3><small>${esc(unde(o.oras))}</small></span></div><p class="oa-expl">${esc(o.explicatie || '')}</p>
      <dl><dt>Potrivire</dt><dd>${o.procent | 0} %</dd><dt>Planeta</dt><dd>${esc(o.planeta)}, la festival ${esc(o.festival)}</dd>${randuri(o)}${o.comune?.length ? `<dt>În comun</dt><dd>${esc(o.comune.join(', '))}</dd>` : ''}${o.semne?.length ? `<dt>Spune</dt><dd>${esc(nume(L.SEMNE, o.semne).map((x, i) => i ? mic(x) : x).join(', '))}</dd>` : ''}</dl>
      ${o.exemplu ? `<p class="ac-nota">Omul acesta nu există. ${o.poza ? 'Poza e făcută cu AI' : 'E aici'}, ca să vezi cum merge.</p>` : ''}<button class="btn btn-primary btn-lg" data-oa="saluta">Salută</button><p class="pl-subsol"><button class="pl-link" data-oa="cere" data-f="blocheaza" data-id="${esc(o.id)}">Blochează</button><button class="pl-link" data-oa="cere" data-f="raporteaza" data-id="${esc(o.id)}">Raportează</button></p></div>`, '.btn-primary');
  }

  /* ================= V-AȚI SALUTAT AMÂNDOI: planetele se prind una pe orbita celeilalte ================= */
  function pereche() {
    const p = S.nou ||= nestiute()[0]; stiu(p); const eu = P_().zi;
    if (!scrie('pereche', `<section class="oa-per" style="${tinta(p.planeta)};--b:${PL[eu].a}"><div class="oa-orb" aria-hidden="true"><svg viewBox="-200 -120 400 240"><ellipse rx="128" ry="42" pathLength="1"/></svg>${glob(eu, 'mare', true)}${p.poza ? glob(p.planeta, 'mare', true).replace('</span>', `<img class="oa-fata" src="${POZA(p)}" alt=""></span>`) : glob(p.planeta, 'mare', true)}</div>
      <div class="oa-ps"><h1>Mergeți împreună?</h1><p>Și ${esc(p.nume)} te-a salutat. ${exemplu(p)}</p><p class="oa-pp"><b>${p.procent | 0} %</b> ${esc(p.comune?.length ? `potrivire. În comun: ${p.comune.slice(0, 2).join(', ')}.` : 'potrivire.')}</p><button class="btn btn-primary btn-lg" data-oa="scrie" data-id="${esc(p.id)}">Scrie-i</button><button class="btn btn-ghost btn-lg" data-oa="mai-caut">Caut mai departe</button></div></section>`)) return;
    const z = $('.oa-orb', v), [a, b] = $$('.pl-g', z); inviaza([a, b]); spune(`Mergeți împreună? Și ${p.nume} te-a salutat.`); roteste(z, a, b); $('.btn-primary', v).focus({ preventScroll: true });
  }
  function roteste(z, a, b) {
    const w = z.clientWidth, raza = Math.min(w * .27, z.clientHeight * .42, 160), calm = linistit(), t0 = performance.now(), T1 = 1500; let prins = false; const sv = $('svg', z), sc = 400 / sv.clientWidth, el = $('ellipse', sv); el.setAttribute('rx', raza * sc); el.setAttribute('ry', raza * .36 * sc);
    const pune2 = (e, u, r, k) => { const f = Math.sin(u), x = Math.cos(u) * r, y = f * r * .36; e.style.transform = `translate(-50%,-50%) translate3d(${(x * .985 + y * .174).toFixed(1)}px,${(y * .985 - x * .174).toFixed(1)}px,0) scale(${(k * (1 + f * .16)).toFixed(4)})`; e.style.zIndex = f > 0 ? 3 : 1; e.style.filter = `brightness(${(.86 + f * .16).toFixed(2)})`; };
    const pas = t => {
      if (!z.isConnected) return; const s = t - t0, k = calm ? 1 : Math.min(1, s / T1), e = 1 - (1 - k) ** 3, u = calm ? .12 : -.3 - (1 - e) * 3.4 + Math.max(0, s - T1 * .6) * .00034, r = raza * e + w * 1.15 * (1 - e) - Math.sin(Math.min(1, Math.max(0, (k - .55) / .45)) * Math.PI) * raza * .34;
      pune2(a, u + Math.PI, r, .5 + .5 * e); pune2(b, u, r, .5 + .5 * e);
      if (!prins && k > .74) { prins = true; z.classList.add('prins'); if (!calm) { vibreaza([24, 50, 24, 50, 90]); try { A.sfx.win(); } catch (x) {} const q = z.getBoundingClientRect(); A.fx?.burst(q.left + q.width / 2, q.top + q.height / 2, '#ffffff', 46, 10); } }
      if (!calm) orbita = requestAnimationFrame(pas);
    }; pas(t0);
  }

  /* ================= MESAJELE ================= */
  const ultimul = p => p.ultimul ? `${p.ultimul.alMeu ? 'Tu: ' : ''}${esc(p.ultimul.text)}` : 'Scrie primul mesaj.', cand = ms => ziua(ms) === 'Azi' ? ora(ms) : ziua(ms);
  function mesaje() {
    const l = [...S.d.perechi].sort((a, b) => (b.ultimul?.la || b.la) - (a.ultimul?.la || a.la)), n = S.d.saluturi;
    scrie('mesaje', `<div class="oa-ec oa-lista">${sus1('oameni', '<h1>Mesaje</h1>')}${n && !fisa().pauza ? `<button class="rand oa-sal" data-oa="saluturi"><span class="r-ic">${ic('crew')}</span><span class="r-t"><b>${n === 1 ? 'Te-a salutat cineva' : `Te-au salutat ${n}${n % 100 > 19 || n % 100 === 0 ? ' de' : ''} oameni`}</b><small>Vezi cine, în teanc.</small></span>${ic('chev')}</button>` : ''}
      ${l.map(p => `<button class="rand oa-r ${p.necitite ? 'nou' : ''}" data-go="oameni/m-${encodeURIComponent(p.id)}">${chip(p, 'r-ic pl-ric')}<span class="r-t"><b>${esc(p.nume)}${exemplu(p)}</b><small>${ultimul(p)}</small></span><span class="oa-cand"><small>${cand(p.ultimul?.la || p.la)}</small>${p.necitite ? `<i class="oa-nr">${p.necitite}</i>` : ''}</span></button>`).join('')}
      ${l.length ? '' : `<section class="oa-stare">${singur()}<h2>Niciun mesaj încă.</h2><p>Când vă salutați amândoi, vă puteți scrie aici.</p><button class="btn btn-primary btn-lg" data-go="oameni">Vezi oameni</button></section>`}</div>`);
  }

  /* ---------- o conversație ---------- */
  function conv(id) {
    const p = S.d.perechi.find(x => String(x.id) === id); if (S.c?.id !== id) { S.c = { id, p: p || null, m: null, coada: [], e: '', la: 0, vazute: null, scris: A.store.get('oa_ciorna_' + id, '') }; citesteConv(); } const c = S.c; if (p) { c.p = { ...c.p, ...p }; stiu(p); }
    if (c.e === 'rupta') return void stare('rupta', 'Conversația s-a încheiat.', 'Mesajele s-au șters. Poți căuta pe altcineva.', '<button class="btn btn-primary btn-lg" data-go="oameni">Vezi oameni</button>', undefined, 'oameni/mesaje');
    if (!c.p) return void stare('conv-gol', c.e === 'retea' ? 'Fără semnal' : 'Se încarcă', c.e === 'retea' ? 'Mesajele apar când revine semnalul.' : '', '', undefined, 'oameni/mesaje'); const q = c.p;
    if (scrie('conv', `<div class="oa-conv" style="${tinta(q.planeta)}" data-id="${esc(id)}">${sus1('oameni/mesaje', `<div class="oa-cine">${chip(q)}<span><b>${esc(q.nume)}${exemplu(q)}</b><small>${esc(unde(q.oras))}</small></span></div>`, `<button class="iconbtn" data-oa="meniu" aria-label="Rupe legătura, blochează, raportează">${ic('puncte3')}</button>`)}
      <div class="oa-log" id="oaLog" role="log" aria-label="Mesaje" tabindex="0"></div><button class="oa-jos" data-oa="jos" hidden>Mesaj nou</button><form class="oa-scrie" data-oa="f-scrie"><textarea id="oaText" rows="1" maxlength="${L.MAX_TEXT}" placeholder="Scrie un mesaj" aria-label="Mesajul tău" enterkeyhint="${calc.matches ? 'send' : 'enter'}"></textarea><button type="submit" aria-label="Trimite">${ic('sageata')}</button></form></div>`)) {
      const t = $('#oaText', v); t.value = c.scris; creste(t); if (calc.matches) t.focus({ preventScroll: true }); $('#oaLog', v).addEventListener('scroll', e => { if (laCapat(e.target)) $('.oa-jos', v).hidden = true; }, { passive: true }); tastatura();
    }
    jurnal();
  }
  const laCapat = z => z.scrollHeight - z.scrollTop - z.clientHeight < 70, jos = z => { z.scrollTop = z.scrollHeight; };
  function jurnal() {
    const c = S.c, z = $('#oaLog', v); if (!z || !c) return; const lipit = !z._h || laCapat(z), m = [...c.m || [], ...c.coada], nou = new Set(c.vazute ? m.filter(x => !c.vazute.has(x.id)).map(x => x.id) : []), primit = m.some(x => nou.has(x.id) && !x.alMeu); let zi = '';
    z.classList.toggle('gol', !!c.m && !m.length);
    const html = `<div class="oa-inc"><div class="pl-doi">${glob(P_().zi)}${glob(c.p.planeta)}</div><p>${c.p.exemplu ? `Omul acesta nu există. ${c.p.poza ? 'Poza e făcută cu AI' : 'E aici'}, ca să vezi cum merge.` : 'Prima întâlnire, într-un loc cu lume. Nu trimite bani nimănui.'}</p></div>${m.map((x, i) => {
      const u = m[i + 1], z2 = ziua(x.la), sep = z2 !== zi ? `<p class="oa-zi">${zi = z2}</p>` : '', ultim = !u || u.alMeu !== x.alMeu || u.la - x.la > 6e5 || u.stare !== x.stare, t = x.stare === 'cazut' ? `<button data-oa="iar-mesaj" data-v="${x.id}">Nu a plecat. Mai încearcă</button>` : x.stare ? 'Se trimite' : ora(x.la);
      return `${sep}<div class="oa-m ${x.alMeu ? 'eu' : ''} ${ultim ? 'ultim' : ''} ${nou.has(x.id) ? 'nou' : ''} ${x.stare || ''}"><p>${esc(x.text)}</p>${ultim || x.exemplu ? `<small>${x.exemplu ? 'Mesaj de exemplu · ' : ''}${t}</small>` : ''}</div>`; }).join('')}${c.m && !m.length ? `<p class="oa-prim"><nobr>V-ați</nobr> salutat amândoi. Scrie primul mesaj.</p>` : ''}`;
    const curat = html.replace(/ nou /g, ' '); if (z._h === curat) return; z._h = curat; z.innerHTML = html; if (c.m) c.vazute = new Set(m.map(x => x.id)); if (lipit || m.at(-1)?.stare) jos(z); else if (primit) $('.oa-jos', v).hidden = false;
    if (primit) { vibreaza(15); A.sfx.sel?.(); const x = m.filter(x => !x.alMeu).at(-1); spune(`${c.p.nume}: ${x.text}`); }
  }
  async function citesteConv() {
    const c = S.c; if (!c || c.lucrez) return; c.lucrez = true; c.la = Date.now(); const r = await cere('get', '/mesaje?id=' + encodeURIComponent(c.id)); c.lucrez = false; if (S.c !== c) return;
    if (!r?.ok) { if (faraRetea(r)) c.e = 'retea'; else if (r.cod === 'pereche') { c.e = 'rupta'; if (S.d) S.d.perechi = S.d.perechi.filter(p => p.id !== c.id); } return deseneaza(); }
    c.e = ''; c.p = r.pereche || c.p; c.m = r.mesaje || []; const p = S.d?.perechi.find(p => p.id === c.id); if (p) Object.assign(p, r.pereche, { necitite: 0 }); else if (S.d && r.pereche) S.d.perechi.unshift(r.pereche); deseneaza();
  }
  let nrT = 0;
  function trimite(text) { const c = S.c, t = text.replace(/\s+$/, '').replace(/^\s+/, ''); if (!c || !t) return false; const x = { id: 't' + ++nrT, text: t, alMeu: true, la: Date.now(), stare: 'pleaca' }; c.coada.push(x); jurnal(); duce(c, x); return true; }
  const duce = (c, x) => perand(async () => {
    const r = await cere('post', '/scrie', { id: c.id, text: x.text }); if (r?.ok) { c.coada = c.coada.filter(y => y !== x); if (r.mesaj) { c.vazute?.add(r.mesaj.id); if (!c.m?.some(m => m.id === r.mesaj.id)) c.m = [...c.m || [], r.mesaj]; } const p = S.d?.perechi.find(p => p.id === c.id); if (p && r.mesaj) p.ultimul = { text: r.mesaj.text, alMeu: true, la: r.mesaj.la }; if (r.raspuns) setTimeout(() => { if (!c.m.some(m => m.id === r.raspuns.id)) { c.m = [...c.m, r.raspuns]; if (S.c === c && v._z === 'conv') jurnal(); } }, 900); }
    else { x.stare = 'cazut'; if (!faraRetea(r)) toast(r.mesaj || 'Nu a plecat.'); if (r?.cod === 'pereche') citesteConv(); } if (S.c === c && v._z === 'conv') jurnal();
  });
  const creste = t => { t.style.height = 'auto'; t.style.height = Math.min(132, t.scrollHeight) + 'px'; t.closest('form').classList.toggle('are', !!t.value.trim()); };
  // câmpul stă deasupra tastaturii: ecranul conversației are exact partea care se vede
  const vv = window.visualViewport; let inaltime = 0;
  function tastatura() { if (!vv || vv.scale > 1.05) return; const r = document.documentElement.style, z = $('#oaLog', v), lipit = z && laCapat(z); r.setProperty('--vvh', vv.height + 'px'); r.setProperty('--vvt', vv.offsetTop + 'px'); r.setProperty('--kb', Math.max(0, innerHeight - vv.height - vv.offsetTop) + 'px'); if (z && (lipit || vv.height < inaltime)) jos(z); inaltime = vv.height; }
  vv?.addEventListener('resize', tastatura); vv?.addEventListener('scroll', tastatura); tastatura();

  /* ---------- rupe, blochează, raportează ---------- */
  function meniu() {
    const p = S.c?.p; if (!p) return; const r = (f, t, s) => `<button class="rand" data-oa="cere" data-f="${f}" data-id="${esc(p.id)}"><span class="r-t"><b>${t}</b><small>${s}</small></span>${ic('chev')}</button>`;
    foaie(`<div class="slip oa-f"><h3>${esc(p.nume)}</h3><div>${r('rupe', 'Rupe legătura', 'Conversația dispare la amândoi.')}${r('blocheaza', 'Blochează', 'Nu vă mai vedeți aici.')}${r('raporteaza', 'Raportează', 'Se uită organizatorul.')}</div></div>`);
  }
  function intreaba(f, id) {
    const p = [S.c?.p, ...S.d.perechi, ...S.l].find(x => x?.id === id), n = esc(p?.nume || '');
    if (f === 'raporteaza') return foaie(`<div class="slip oa-f"><h3>Ce s-a întâmplat?</h3><p>${S.d.perechi.some(x => x.id === id) ? 'Organizatorul primește raportarea și ultimele mesaje.' : 'Organizatorul primește raportarea.'} Nu vă mai vedeți aici. ${n} nu află.</p><div>${L.MOTIVE.map(m => `<button class="rand" data-oa="fa" data-f="raporteaza" data-id="${esc(id)}" data-m="${m.cod}"><span class="r-t"><b>${m.nume}</b></span>${ic('chev')}</button>`).join('')}</div></div>`);
    foaie(`<div class="slip oa-f"><h3>${f === 'rupe' ? `Rupi legătura cu ${n}?` : 'Blochezi omul acesta?'}</h3><p>${f === 'rupe' ? 'Conversația se șterge la amândoi. Nu se poate reface.' : `${S.d.perechi.some(x => x.id === id) ? 'Conversația se șterge și nu' : 'Nu'} vă mai vedeți în căutare. ${n} nu află.`}</p><button class="btn danger btn-lg" data-oa="fa" data-f="${f}" data-id="${esc(id)}">${f === 'rupe' ? 'Rupe legătura' : 'Blochează'}</button><button class="btn btn-ghost btn-lg" data-inchide>Nu acum</button></div>`, '.btn-ghost');
  }
  async function fa(f, id, motiv) {
    const r = await cere('post', '/' + f, motiv ? { id, motiv } : { id }); if (!r?.ok) return toast(r?.mesaj || 'Nu a mers. Mai încearcă.'); A.sheet.close(); (S.plecati ||= new Set()).add(id);
    S.d.perechi = S.d.perechi.filter(p => p.id !== id); S.l = S.l.filter(o => o.id !== id); if (!S.l.length) S.capat = ''; A.store.set('oa_ciorna_' + id, null); if (S.c?.id === id) S.c = null; if (S.nou?.id === id) S.nou = null; toast({ rupe: 'Legătura s-a rupt.', blocheaza: 'Gata. Nu vă mai vedeți aici.', raporteaza: 'Mulțumim. Organizatorul se uită.' }[f]); if (v._z === 'conv') A.nav('oameni/mesaje'); else deseneaza();
  }

  /* ================= RUTELE ================= */
  function plecat() { lasa(); stinge(); plin(false); v._z = v._h = null; v.innerHTML = ''; $('#oaVoce').textContent = ''; }
  R.oameni = ({ id } = {}) => {
    if (!matur()) { plecat(); if (A.np.varsta) location.replace(A.np.copil ? '#/home' : '#/planeta/prieteni'); return; }   // sub 18 ani nu se desenează nimic de aici
    P.plin(); plin(true); const g = A.planeta.gata();
    if (!g || P.raspunse() < 8) { S.intors = true; return void stare('poarta', g ? 'Mai e puțin.' : 'Întâi află-ți planeta.', g ? `Răspunde la cel puțin 8 întrebări, ca potrivirea să iasă bine. Ai răspuns la ${P.raspunse()}.` : '10 întrebări, cam un minut. Apoi vezi cine merge la festival.', `<button class="btn btn-primary btn-lg" ${g ? 'data-pl="completeaza"' : 'data-go="planeta/test"'}>${g ? 'Răspunde și la restul' : 'Începe'}</button>`, `<div class="pl-doi mari" aria-hidden="true">${glob(g?.zi || 'Furtuna')}${glob(g?.zi === 'Vatra' ? 'Hoinara' : 'Vatra')}</div>`); } S.intors = false;
    if (!O) { if (!eMod && !aduce.da) { aduce.da = true; aduce(); } return void stare('incarca', eMod ? 'Fără semnal' : 'Se încarcă', eMod ? 'Oamenii apar când revine semnalul.' : ''); }
    if (!S.d) { if (!S.lucrez && !S.e) citeste(); return void stare('incarca', S.e === 'retea' ? 'Fără semnal' : S.e ? esc(S.e) : 'Se încarcă', S.e === 'retea' ? 'Oamenii apar când revine semnalul.' : '', S.e ? '<button class="btn btn-primary btn-lg" data-oa="iar">Mai încearcă</button>' : ''); }
    let r = id || ''; try { r = decodeURIComponent(r); } catch (e) { r = ''; } const f = fisa(); if (!f || r === 'fisa') return fisaHtml(); S.fi = null; if (r === 'mesaje') return mesaje(); if (r.startsWith('m-')) return conv(r.slice(2));
    if (f.planeta !== g.zi || f.festival !== g.fest) innoieste(f, g); if (S.nou || nestiute().length) { if (G || $('#sheet.open')) return; return pereche(); } teanc();
  };
  // ai refăcut testul: fișa primește planeta nouă, fără să te întrebe
  let innoit = ''; function innoieste(f, g) { const k = g.zi + g.fest; if (innoit === k) return; innoit = k; cere('post', '/fisa', { nume: f.nume, oras: f.oras.cod, festivaluri: f.festivaluri, caut: f.caut, limbi: f.limbi, semne: f.semne || [], profil: P.profilul() }).then(r => { if (r?.ok) { S.d.fisa = r.fisa; S.cheie = ''; deseneaza(); } }); }
  async function pauza(da) { const r = await cere('post', '/pauza', { da }); if (!r?.ok) return toast(r?.mesaj || 'Nu a mers. Mai încearcă.'); S.d.fisa = r.fisa || { ...S.d.fisa, pauza: da }; S.cheie = ''; A.nav('oameni'); deseneaza(); }
  function uita() { S.d = null; S.l = []; S.cheie = S.cauta = S.capat = S.e = ''; S.trecuti = []; S.plecati = new Set(); S.c = S.fi = S.nou = S.F = null; S.vechi.clear(); S.vazute = []; S.la = 0; A.store.set('oa_are', false); Object.keys(localStorage).filter(k => k.startsWith('nbr_oa_ciorna_')).forEach(k => localStorage.removeItem(k)); ['oa_filtru', 'oa_stiute', 'oa_vazute', 'oa_fisa'].forEach(k => A.store.set(k, k === 'oa_stiute' || k === 'oa_vazute' ? [] : null)); }

  A.on('screen:enter', id => { if (id === 'oameni' && matur() && Date.now() - S.la > 1200) citeste(); });
  A.on('screen:leave', id => { if (id === 'oameni') { const z = v._z; if (z === 'conv' && !/^#\/oameni\/m-/.test(location.hash)) S.c = null; if (!/^#\/oameni/.test(location.hash)) { plecat(); S.eC = ''; } } });
  A.on('varsta:change', () => { uita(); plecat(); A.sheet.close(); });
  A.on('planeta:stearsa', () => { if (matur() && (fisa() || A.np.eu?.oameni)) cere('post', '/iesi', {}); uita(); });
  let semnEu = ''; A.on('np:eu', eu => { const s = JSON.stringify([eu?.id, eu?.varsta, eu?.oameni]); if (s === semnEu || !matur()) return; semnEu = s; const n = eu?.oameni; if (n && (n.mesaje || n.saluturi || n.perechi) || S.d) citeste(); });
  A.on('np:stare', s => { if (s?.oameni == null || s.oameni === S.nrVesti) return; const prima = S.nrVesti === null; S.nrVesti = s.oameni; if (prima || !matur() || !fisa()) return; if (v._z === 'conv' && aici()) citesteConv(); setTimeout(citeste, Math.random() * 400); });   // serverul spune tuturor doar că e o veste; a cui, aflăm de la el
  A.on('np:semnal', da => { if (!da || !aici()) return; if (eMod) aduce(); if (S.e) { S.e = ''; citeste(); } if (S.eC) { S.eC = S.cheie = ''; } if (S.c) { S.c.coada.filter(x => x.stare === 'cazut').forEach(x => { x.stare = 'pleaca'; duce(S.c, x); }); citesteConv(); } deseneaza(); });
  setInterval(() => { if (aici() && !document.hidden && v._z === 'conv' && S.c && Date.now() - S.c.la > 2000) citesteConv(); }, 400);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && aici() && fisa()) { citeste(); if (S.c) citesteConv(); } });

  /* ---------- atingeri, tastatură ---------- */
  const FACE = {
    camp: b => campul(b.dataset.c), mai: salveaza, 'gata-camp': urmatorul,
    alege: b => { const { c, v: x } = b.dataset, l = ciorna()[c], da = !l.includes(x); if (da && c === 'semne' && l.length >= L.MAX_SEMNE) { vibreaza([20, 40, 20]); return void b.animate?.([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 220); } vibreaza(8); b.classList.toggle('da', da); b.setAttribute('aria-pressed', da); schimb(c, da ? [...l, x] : l.filter(y => y !== x)); $('#sheet [data-oa=gata-camp]').disabled = c !== 'semne' && gol(ciorna()[c]); },
    'ia-oras': b => { const z = b.closest('.oa-orase'); vibreaza(8); if (z.dataset.unde === 'fisa') { schimb('oras', b.dataset.v); return urmatorul(); } T.oras = b.dataset.v; T.tara = ''; const o = O.oras(T.oras), r = $('#sheet .oa-aleg'), am = $(`[data-k=oras][data-v="${T.oras}"]`, r); z.innerHTML = ''; $('#sheet .oa-co input').value = ''; if (!am) $('[data-k=tara]', r).insertAdjacentHTML('beforebegin', `<button data-oa="f" data-k="oras" data-v="${esc(o.cod)}">${esc(sus(loc(o)))}</button>`); const t = $('[data-k=tara]', r); t.dataset.v = o.tara; t.textContent = sus(totul(o.tara)); arataFiltrul(); },
    filtru: foaiaFiltrului, f: b => { const { k, v: x } = b.dataset; vibreaza(8); if (k === 'tara') T.oras = ''; if (k === 'oras') T.tara = ''; T[k] = x; arataFiltrul(); }, 'alte-limbi': b => { $$('#oaLimbi [hidden]').forEach(x => { x.hidden = false; }); b.remove(); },
    aplica: () => { filtru(T); A.sheet.close(); if (A.params?.id) A.nav('oameni'); else deseneaza(); }, larg: b => { filtru({ ...FI(), oras: '', tara: b.dataset.v === 'tara' ? S.mai.tara.cod : '' }); deseneaza(); },
    saluta: () => { if ($('#sheet.open')) { A.sheet.close(); return void setTimeout(() => hotaraste(1), linistit() ? 0 : 220); } hotaraste(1); }, treci: () => hotaraste(-1), inapoi, detalii, iar: () => { S.e = S.eC = S.cheie = ''; if (eMod) aduce(); if (!S.d) citeste(); deseneaza(); },
    scrie: b => { S.nou = null; A.nav('oameni/m-' + encodeURIComponent(b.dataset.id)); }, 'mai-caut': () => { S.nou = null; deseneaza(); }, saluturi: () => { if (!S.l[0]?.teASalutat) S.cheie = ''; A.nav('oameni'); },
    meniu, cere: b => intreaba(b.dataset.f, b.dataset.id), fa: b => { $$('#sheet [data-oa=fa]').forEach(x => { x.disabled = true; }); fa(b.dataset.f, b.dataset.id, b.dataset.m).finally(() => $$('#sheet [data-oa=fa]').forEach(x => { x.disabled = false; })); }, jos: () => { jos($('#oaLog', v)); $('.oa-jos', v).hidden = true; },
    'iar-mesaj': b => { const x = S.c.coada.find(x => x.id === b.dataset.v); if (x) { x.stare = 'pleaca'; jurnal(); duce(S.c, x); } },
    ascunde: () => pauza(true), arata: () => pauza(false), sterge: () => foaie(`<div class="slip oa-f"><h3>Ștergi fișa?</h3><p>Pleacă tot: fișa, saluturile și toate mesajele, la tine și la ceilalți.</p><button class="btn danger btn-lg" data-oa="sterge-da">Șterge tot</button><button class="btn btn-ghost btn-lg" data-inchide>Nu acum</button></div>`, '.btn-ghost'),
    'sterge-da': async () => { const r = await cere('post', '/iesi', {}); if (!r?.ok) return toast(r?.mesaj || 'Nu a mers. Mai încearcă.'); A.sheet.close(); uita(); toast('Fișa ta e ștearsă.'); A.nav('home'); }
  };
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-oa]'); if (b && /^(BUTTON|A)$/.test(b.tagName) && !b.disabled && matur() && O) FACE[b.dataset.oa]?.(b); });
  document.addEventListener('submit', e => {
    const f = e.target.dataset?.oa; if (f === 'f-nume') { e.preventDefault(); const i = $('input', e.target), n = L.numeBun(i.value); $('.slip-err', e.target).hidden = !!n; if (!n) return i.focus(); schimb('nume', n); urmatorul(); }
    if (f === 'f-scrie') { e.preventDefault(); const t = $('textarea', e.target); if (trimite(t.value)) { t.value = ''; S.c.scris = ''; A.store.set('oa_ciorna_' + S.c.id, null); creste(t); } }
  });
  document.addEventListener('input', e => { const t = e.target; if (t.dataset?.oa === 'oras') orase(t.value); else if (t.id === 'oaText') { creste(t); if (S.c) { S.c.scris = t.value; A.store.set('oa_ciorna_' + S.c.id, t.value || null); } } });
  document.addEventListener('pointerdown', e => { if (e.target.closest?.('.oa-scrie button')) e.preventDefault(); });   // tastatura rămâne deschisă după „Trimite”
  document.addEventListener('keydown', e => {
    if (!aici() || e.altKey || e.ctrlKey || e.metaKey) return; const t = e.target;
    if (t.id === 'oaText') { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && calc.matches) { e.preventDefault(); t.form.requestSubmit(); } return; }
    if (t.matches?.('a[data-oa]') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return t.click(); }
    if (t.dataset?.oa === 'oras' && e.key === 'Enter') { e.preventDefault(); return $('#sheet .oa-orase button')?.click(); }
    if (v._z !== 'cauta' || $('#sheet.open') || /^(INPUT|TEXTAREA)$/.test(t.tagName)) return; const f = { ArrowRight: 'saluta', ArrowLeft: 'treci', ArrowUp: 'detalii', Backspace: 'inapoi' }[e.key]; if (f && !e.repeat) { e.preventDefault(); if (f === 'saluta' || f === 'treci') { if ($('.oa-card.sus', v)?._om) hotaraste(f === 'saluta' ? 1 : -1); } else FACE[f](); }
  });

  /* ---------- rândul de pe Acasă: întâi invitația, apoi doar veștile ---------- */
  A.oameni = {
    citeste, vesti: () => ({ mesaje: (S.d?.perechi || []).filter(p => p.necitite).length, saluturi: S.d?.fisa && !S.d.fisa.pauza && S.d.saluturi || 0 }),
    asteapta: () => matur() && S.intors && P.raspunse() >= 8,
    rand(cuViu) {
      if (!matur() || !A.planeta.gata()) return ''; const r = (n, t, s, b, go) => P.viu(n, t, s, b, go, !cuViu), z = P_().zi;
      if (!S.d && !S.la) citeste(); if (!S.d && A.store.get('oa_are', false)) return ''; if (!S.d?.fisa) return '';   // invitația e pe cardul „Prieteni”, aici vin doar veștile
      const m = S.d.perechi.filter(p => p.necitite).sort((a, b) => (b.ultimul?.la || 0) - (a.ultimul?.la || 0))[0]; if (m) return r(m.planeta, `${esc(m.nume)} ți-a scris`, `<span class="oa-taiat">${esc(m.ultimul?.text || '')}</span>`, 'Citește', 'oameni/m-' + encodeURIComponent(m.id));
      const p = nestiute()[0]; if (p) return r(p.planeta, `Și ${esc(p.nume)} te-a salutat`, 'Acum vă puteți scrie.', 'Vezi', 'oameni'); const s = S.d.saluturi; return s && !S.d.fisa.pauza ? r(z, s === 1 ? 'Te-a salutat cineva' : `Te-au salutat ${s}${s % 100 > 19 || s % 100 === 0 ? ' de' : ''} oameni`, 'Vezi cine, în teanc.', 'Vezi', 'oameni') : '';
    }
  };
})();
