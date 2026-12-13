/* „Planeta ta” și prietenii prin cod (contractul: CONTRACT-PLANETA.md).
   Rute: #/planeta · #/planeta/test · #/planeta/prieteni · #/planeta/cod · #/planeta/om-<id> · #/planeta/<COD> · #/planeta/zodiac
   Răspunsurile rămân pe telefon (nbr_planeta); spre server pleacă doar profilul rotunjit, când îți arăți codul sau apeși „Da”.
   Pentru celelalte ecrane: A.planeta = { gata(), rand(), randClan() } */
(function () {
  'use strict';
  const A = window.Arcade; if (!A?.ui || !A.arena) return;
  const R = A.screens, { esc, ic } = A.ui, { $, $$ } = A.U, { toast, vibreaza, linistit, copiaza } = A.arena.ajut, BAZA = '/nibiru/planeta/';
  A.views.push('planeta'); A.tabOf.planeta = 'home';
  $('main').insertAdjacentHTML('beforeend', '<section class="screen view" data-screen="planeta"><div class="wrap" id="v-planeta"></div></section>');
  A.icons.zodiac = '<path d="M5 18L9 7l7 4 3-7M9 7l3 11 7-2"/><circle cx="5" cy="18" r="1.6"/><circle cx="9" cy="7" r="1.6"/><circle cx="16" cy="11" r="1.6"/><circle cx="12" cy="18" r="1.6"/>';

  /* ---------- planetele: culorile din care sunt desenate, accentul, fraza spusă de tine (pentru cardul de trimis) ---------- */
  const pl = (a, c, fel, s, eu, inel = 0) => ({ a, c, fel, s, eu, inel });
  const PL = {
    'Zarva': pl('#ff2e9a', ['#FF2E9A', '#FF8A3D', '#3B0A45'], 'benzi', 2.3, 'Mă duc după apă și mă întorc cu patru oameni.'),
    'Busola': pl('#2ad4c8', ['#10223F', '#2AD4C8', '#FFC83D'], 'benzi', 7.1, 'Fără mine, grupul era încă în parcare.', 1),
    'Furtuna': pl('#7a3cff', ['#1B0B33', '#7A3CFF', '#F8FF3D'], 'valuri', 3.2, 'Am zis da. Abia apoi am întrebat la ce.'),
    'Hoinara': pl('#1fb5c9', ['#2EE6A8', '#1B6BFF', '#0A1B2E'], 'ocean', 4.4, 'M-am rătăcit și am găsit cel mai bun loc.'),
    'Vatra': pl('#ff6b2c', ['#FF6B2C', '#FFB36B', '#3A0F12'], 'lava', 5.5, 'La mine se termină toate serile bune.'),
    'Tihna': pl('#7d8bff', ['#A7C7FF', '#7D6BFF', '#141230'], 'cratere', 6.1, 'Vorbesc puțin. Țin minte tot.'),
    'Taina': pl('#a03cff', ['#5B2BFF', '#FF5FD2', '#FFE3F8'], 'vartej', 7.4, 'Văd tot. Spun jumătate.'),
    'Săgeata': pl('#57c7ff', ['#57C7FF', '#E8F4FF', '#1A1F3B'], 'cristal', 8.2, 'Știu ce vreau. Restul e zgomot.'),
    'Avalanșa': pl('#ff3b30', ['#FF3B30', '#E9D2D0', '#2A0A0E'], 'lava', 12.6, 'Am venit cu voce. Plec fără.'),
    'Neon': pl('#4d6bff', ['#8A2BFF', '#00F0FF', '#05060F'], 'puls', 2.2, 'Ultima piesă? Care ultimă piesă?'),
    'Bas': pl('#e8108c', ['#2A0F3A', '#E8108C', '#FFB800'], 'valuri', 9.3, 'Unde sunt eu, tremură podeaua.', 1),
    'Răsărit': pl('#ffa860', ['#FFB199', '#FFD86B', '#7A3A7C'], 'benzi', 11.7, 'Cel mai bun moment a fost când s-a făcut liniște.'),
    'Refren': pl('#ff7ad9', ['#FF7AD9', '#FFE45C', '#4A1270'], 'cratere', 3.9, 'Știu toate versurile. Acum le știe și vecinul.'),
    'Cometa': pl('#4d9cff', ['#4D7CFF', '#7CFFCB', '#E9FFF6'], 'vartej', 1.3, 'Îl știam când la scenă eram patruzeci.')
  };
  const img = n => `${BAZA}img/${n.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()}.webp`;
  const glob = (n, cls = '', viu = false) => `<span class="pl-g ${cls}" ${viu ? `data-pviu="${esc(n)}"` : ''}>${PL[n] ? `<img src="${img(n)}" alt="" draggable="false">` : ''}</span>`;
  const leg = t => esc(t).replace(/\p{L}+-\p{L}+/gu, '<nobr>$&</nobr>');   // „m-a” nu se rupe la capăt de rând
  const tinta = n => `--a:${PL[n]?.a || '#a03cff'}`;

  /* ---------- ce ține telefonul ---------- */
  const D = Object.assign({ r: Array(10).fill(null), pas: 0, int: [], mici: {} }, A.store.get('planeta', {}));
  const tine = () => A.store.set('planeta', D);
  const S = { sir: null, k: 0, alese: [], dez: 0, fata: 'zi', sr: { cerere: null, prieteni: [] }, srLa: 0, cod: null, codE: '', sc: null, scE: '', scCod: '', astept: null, vechiCod: A.store.get('planeta_cod', null), nou: '', intrebat: '', eroare: '', lucrez: null, sigur: '' };
  let M = null, T = null, Z = null;                                                   // motorul și textele vin ca module, aceleași ca pe server
  const module = Promise.all(['motor', 'date', 'texte', 'zodiac'].map(m => import(`${BAZA}${m}.mjs`))).then(([a, b, c, z]) => { M = { ...a, ...b }; T = c; Z = z; antet(); R[A.screen] && ['planeta', 'home', 'profile'].includes(A.screen) && R[A.screen](A.params || {}); });
  module.catch(e => { console.error('[planeta]', e); S.eroare = 'retea'; });
  const copil = () => A.np.copil, gata = () => D.gata || null, textul = n => T.PLANETE[n] || T.FESTIVAL[n] || {};
  const raspunse = () => D.r.filter(x => x != null).length, lipsa = () => D.r.flatMap((x, i) => x == null ? [i] : []);
  const profilul = () => { const p = M.rotunjit(M.profil(D.r, D.int, D.mici)); return { ...p, ...D.gata, n: p.n, raspunse: p.n }; };   // planeta rămâne cea descoperită la test; întrebările zilei mișcă doar cifrele
  const cere = (m, c, corp) => A.arena.cere(m, '/api/planeta' + c, corp);

  /* ---------- desenul paginii ---------- */
  const v = $('#v-planeta');
  function scrie(zona, html) { if (v._z === zona && v._h === html) return false; const alta = v._z !== zona; v._z = zona; v._h = html; v.dataset.z = zona; v.innerHTML = html; if (alta) scrollTo(0, 0); viata(); return true; }
  const plin = da => document.body.classList.toggle('pl-plin', !!da);
  const cap = (t, go = 'planeta') => `<div class="vhead ac-cap"><button class="iconbtn" data-go="${go}" aria-label="Înapoi">${ic('back')}</button><h1>${t}</h1></div>`;

  // planeta se rotește pe placa video; dacă telefonul nu ține pasul, rămâne imaginea
  let vie = null;
  function stinge() { if (!vie) return; vie.mort = true; vie.c.remove(); vie.x?.opreste(); vie.loc.classList.remove('vie'); vie = null; }
  async function viata() {
    const loc = $('[data-pviu]', v); if (vie && (vie.loc !== loc || !loc)) stinge(); if (!loc || vie || linistit() || S.faraViu) return;
    const eu = vie = { loc, c: document.createElement('canvas') };
    try {
      const { viu } = await import(BAZA + 'viu.mjs'); if (eu.mort) return; const p = PL[loc.dataset.pviu], im = $('img', loc); await im.decode().catch(() => {}); if (eu.mort) return;
      eu.x = viu(eu.c, p, Math.min(560, Math.round(loc.clientWidth * Math.min(2, devicePixelRatio || 1)))); if (!eu.x) { S.faraViu = true; return stinge(); }
      let n = 0, lente = 0, t0 = 0, rot = 0;
      const pas = t => {
        if (eu.mort) return; requestAnimationFrame(pas); if (document.hidden || ++n % 2) return;
        const dt = Math.min(100, t - (t0 || t)); t0 = t; if (n > 20 && n < 140 && dt > 75 && ++lente > 12) { S.faraViu = true; return stinge(); }
        rot += dt * .00022; if (!eu.x.deseneaza(rot)) return stinge(); if (n === 2) { loc.append(eu.c); loc.classList.add('vie'); }
      };
      requestAnimationFrame(pas);
    } catch (e) { stinge(); }
  }
  // luna se plimbă în jurul planetei, prin față și prin spate
  function luna() {
    const l = $('.pl-luna', v); if (!l || l._da || linistit()) return; l._da = 1; const w = l.parentElement.clientWidth, K = 36;
    l.animate(Array.from({ length: K + 1 }, (_, i) => { const u = i / K * Math.PI * 2 - .9, f = Math.sin(u); return { transform: `translate(${(Math.cos(u) * w * .46).toFixed(1)}px,${(f * w * .13 - Math.cos(u) * w * .13).toFixed(1)}px) scale(${(.86 + f * .2).toFixed(3)})`, zIndex: f > 0 ? 3 : 0, filter: `brightness(${(.82 + f * .2).toFixed(2)})` }; }), { duration: 30000, iterations: Infinity });
  }

  /* ================= PRIMA PAGINĂ ================= */
  const CER = [['Taina', 47, 6, 58], ['Zarva', 72, 45, 34], ['Busola', -10, 44, 46], ['Vatra', 8, 5, 22], ['Săgeata', 84, 10, 21], ['Refren', 40, 74, 18]];
  function inceput() {
    const are = raspunse() || D.pas;
    scrie('inceput', `${cap('', 'home')}<div class="pl-cer" aria-hidden="true">${CER.map(([n, x, y, l], i) => `<i style="left:${x}%;top:${y}%;width:${l}%;--i:${i}">${glob(n)}</i>`).join('')}</div>
      <section class="pl-jos"><h1 class="pl-mare">Ce planetă ești?</h1><p>10 întrebări, cam un minut. Primești două planete: una de zi cu zi și una de festival.</p>
      <button class="btn btn-primary btn-lg" data-go="planeta/test">${are ? `Continuă de la întrebarea ${Math.min(10, D.pas + 1)}` : 'Începe'}</button><p class="ac-nota">Răspunsurile rămân pe telefonul tău.</p></section>`);
  }

  /* ================= TESTUL ================= */
  function pornesteTest() {
    if (S.sir) return; const l = D.pas >= 10 ? lipsa() : null;
    S.sir = l?.length ? l : D.pas >= 10 ? null : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]; if (!S.sir) { refa(); S.sir = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]; } S.k = l?.length ? 0 : D.pas; S.alese = [];
    Object.keys(PL).forEach(n => { new Image().src = img(n); });                      // planeta ta e gata și dacă pică semnalul până la sfârșit
  }
  const refa = () => { D.r = Array(10).fill(null); D.pas = 0; tine(); };
  function test() {
    pornesteTest(); plin(true); const i = S.sir[S.k], q = M.Q[i], n = S.sir.length, ales = D.r[i], e = o => S.alese.includes(o) || (q.muz ? !S.alese.length && ales?.includes(o) : ales === o);
    if (v._z !== 'test') scrie('test', `<div class="pl-t"><header><button class="iconbtn" data-pl="inapoi" aria-label="Înapoi">${ic('back')}</button><div class="pl-bara" role="progressbar" aria-valuemin="0" aria-valuemax="${n}"><i></i></div><span class="pl-nr"></span></header><div class="pl-q" aria-live="polite"></div><button class="pl-sari" data-pl="sari"></button></div><div class="pl-zare" aria-hidden="true"><i></i></div>`);
    $('.pl-bara i', v).style.transform = `scaleX(${(S.k + 1) / n})`; $('.pl-bara', v).setAttribute('aria-valuenow', S.k + 1); $('.pl-nr', v).textContent = `${S.k + 1} din ${n}`;
    $('.pl-zare', v).style.setProperty('--p', (S.k + 1) / n); $('.pl-sari', v).textContent = ales == null || q.muz && S.alese.length ? 'Sari peste' : 'Mai departe';
    const loc = $('.pl-q', v), cheie = S.k + '|' + i; if (loc._k === cheie) return; loc._k = cheie;
    const [t, mic] = q.muz ? [q.t.replace(/ Alege două\.$/, ''), 'Alege două.'] : [q.t, ''];
    loc.innerHTML = `<h1><span>${leg(t)}</span></h1>${mic ? `<p class="pl-mic2">${mic}</p>` : ''}<div class="pl-r ${q.muz ? 'muz' : ''}">${q.v.map((x, o) => `<button data-pl="r" data-o="${o}" class="${e(o) ? 'da' : ''}" aria-pressed="${e(o)}" style="--i:${o}"><span>${leg(x.t)}</span></button>`).join('')}</div>`;
  }
  let blocat = 0;
  function raspunde(b) {
    if (Date.now() < blocat) return; const i = S.sir[S.k], q = M.Q[i], o = +b.dataset.o; vibreaza(10); A.sfx.coin?.(Math.min(3, S.k % 4));
    if (q.muz) {
      if (!S.alese.length && D.r[i]) $$('.pl-r button', v).forEach(x => x.classList.remove('da'));
      S.alese = S.alese.includes(o) ? S.alese.filter(x => x !== o) : [...S.alese, o]; const da = S.alese.includes(o); b.classList.toggle('da', da); b.setAttribute('aria-pressed', da);
      $('.pl-mic2', v).textContent = S.alese.length === 1 ? 'Încă una.' : 'Alege două.'; $('.pl-sari', v).textContent = 'Sari peste'; if (S.alese.length < 2) return; D.r[i] = S.alese.slice(0, 2);
    } else { $$('.pl-r button', v).forEach(x => { x.classList.toggle('da', x === b); x.setAttribute('aria-pressed', x === b); }); D.r[i] = o; }
    $('.pl-r', v).classList.add('ales'); blocat = Date.now() + 420; setTimeout(inainte, linistit() ? 120 : 340);
  }
  function inainte() {
    S.alese = []; S.k++; if (D.pas < 10) D.pas = Math.max(D.pas, S.k); tine(); if (A.screen !== 'planeta' || v._z !== 'test') return;
    if (S.k < S.sir.length) return test(); sfarsit();
  }
  function inapoi() { S.alese = []; if (S.k > 0) { S.k--; test(); } else { S.sir = null; A.nav('planeta'); } }
  function sfarsit() {
    S.sir = null; D.pas = 10; const n = raspunse(), era = D.gata;
    if (n < 5) { tine(); S.dez = 3; return R.planeta({ id: 'test' }); }
    const p = M.profil(D.r, D.int, D.mici); D.gata = { zi: p.zi, luna: p.luna, fest: p.fest }; D.la = Date.now(); tine(); antet();
    if (era && era.zi === p.zi && era.fest === p.fest) { toast('Planeta ta a rămas aceeași.'); return maiDeparte(); }
    S.fata = 'zi'; S.dez = 1; R.planeta({ id: 'test' });
  }
  const maiDeparte = () => { S.dez = 0; if (A.oameni?.asteapta()) return A.nav('oameni'); if (S.vechiCod && !copil()) { const c = S.vechiCod; tineCod(null); if (Date.now() - c.la < 3e5) return A.nav('planeta/' + c.cod); } A.nav('planeta'); };
  const tineCod = c => { S.vechiCod = c; A.store.set('planeta_cod', c); };

  /* ================= DEZVĂLUIREA ================= */
  function dezvaluie() {
    plin(true); const g = gata();
    if (S.dez === 3) return void scrie('formare', `<section class="pl-form"><span class="pl-stinsa"></span><h1 class="pl-mare">Planeta ta se formează</h1><p>Ai răspuns la ${raspunse() || 'nicio întrebare'}${raspunse() ? ' din 10' : ''}. De la 5 răspunsuri o vezi.</p><button class="btn btn-primary btn-lg" data-pl="completeaza">Răspunde și la restul</button><button class="pl-link" data-pl="gata">Mai târziu</button></section>`);
    if (S.dez === 4) return interese();
    const fe = S.dez === 2, n = fe ? g.fest : g.zi, t = textul(n), ora = fe && !copil() && t.ora;
    if (!scrie('dez' + S.dez, `<section class="pl-dez ${fe ? 'fe' : ''}" style="${tinta(n)}"><div class="pl-lumina"></div><canvas class="pl-stele"></canvas><div class="pl-scena"><i class="pl-unda"></i><i class="pl-unda b"></i>${glob(n, 'mare', true)}</div>
      <div class="pl-spus"><small>${fe ? 'La festival ești' : 'Ești'}</small><h1>${[...n].map((l, i) => `<b style="--i:${i}">${l}</b>`).join('')}</h1>${ora ? `<p class="pl-ora">Ora ta: ${ora}</p>` : ''}<p class="pl-fraza">${t.fraza}</p><div class="pl-tr">${t.trasaturi.map((x, i) => `<span style="--i:${i}">${x}</span>`).join('')}</div></div>
      <button class="btn btn-primary btn-lg pl-mai" data-pl="${fe ? 'spreint' : 'fest'}">${fe ? 'Mai departe' : 'Și la festival?'}</button></section>`)) return;
    if (linistit()) return;
    stele($('.pl-stele', v), PL[n].a, fe);
    setTimeout(() => { if (v._z !== 'dez' + (fe ? 2 : 1)) return; vibreaza(fe ? [20, 60, 20] : [30, 60, 90]); try { A.sfx.win(); } catch (e) {} }, fe ? 300 : 1500);
  }
  // zece răspunsuri, zece stele: se strâng într-un punct și din el iese planeta
  function stele(c, cul, scurt) {
    const w = c.clientWidth, h = c.clientHeight, d = Math.min(2, devicePixelRatio || 1), x = c.getContext('2d'); c.width = w * d; c.height = h * d; x.scale(d, d); x.lineCap = 'round';
    const b = $('.pl-scena', v).getBoundingClientRect(), z = c.getBoundingClientRect(), cx = b.left - z.left + b.width / 2, cy = b.top - z.top + b.height / 2, raza = Math.hypot(w, h) * .6, T1 = scurt ? 260 : 1450, TOT = T1 + 2600, t0 = performance.now();
    const P = Array.from({ length: scurt ? 90 : 260 }, (_, i) => ({ u: !scurt && i < 10 ? i * .628 + Math.random() * .3 : Math.random() * 6.283, r: !scurt && i < 10 ? Math.min(w, h) * (.3 + Math.random() * .16) : raza * (.2 + Math.random() * .9), m: !scurt && i < 10, s: .6 + Math.random() * 1.6, v: 60 + Math.random() * raza * .95, w: Math.random() * .25, alb: Math.random() < .6 }));
    const pas = acum => {
      const t = acum - t0; if (!c.isConnected || t > TOT) return void (c.isConnected && x.clearRect(0, 0, w, h)); requestAnimationFrame(pas); x.clearRect(0, 0, w, h);
      for (const p of P) {
        let r, r2, u, a; if (t < T1) { const k = Math.max(0, t / T1 - p.w * .3) / (1 - p.w * .3), e = k * k * k; u = p.u + e * 2.6; r = p.r * (1 - e) + 2; r2 = p.r * (1 - Math.max(0, k - .035) ** 3) + 2; a = Math.min(1, t / 260) * (p.m ? 1 : .75); }
        else { const k = (t - T1) / 2600, e = 1 - (1 - k) ** 3; u = p.u + 2.6 + e * .25; r = b.width * .12 + p.v * e; r2 = r - 26 * (1 - k) ** 3; a = (1 - k) ** 1.6; }
        x.globalAlpha = a; x.strokeStyle = x.fillStyle = p.m || p.alb ? '#fff' : cul; x.lineWidth = p.m ? 3.4 : p.s; x.beginPath(); x.moveTo(cx + Math.cos(u) * r2, cy + Math.sin(u) * r2); x.lineTo(cx + Math.cos(u) * r, cy + Math.sin(u) * r); x.stroke();
        if (p.m && t < T1) for (const [q, o] of [[15, .12], [8, .3], [3.6, 1]]) { x.globalAlpha = a * o; x.beginPath(); x.arc(cx + Math.cos(u) * r, cy + Math.sin(u) * r, q, 0, 7); x.fill(); }
      }
    };
    requestAnimationFrame(pas);
  }
  function interese() {
    const n = D.int.length;
    if (v._z !== 'interese') scrie('interese', `<section class="pl-int"><h1 class="pl-mare">Ce îți place?</h1><p>Alege cel mult cinci. Așa vezi ce aveți în comun.</p><div class="pl-chips">${M.INT.map((t, i) => `<button data-pl="int" data-o="${i}">${t}</button>`).join('')}</div><div class="pl-fund"><button class="btn btn-primary btn-lg" data-pl="gata"></button></div></section>`);
    $$('.pl-chips button', v).forEach((b, i) => { const da = D.int.includes(i); b.classList.toggle('da', da); b.setAttribute('aria-pressed', da); });
    const b = $('.pl-fund .btn', v); b.textContent = n ? `Gata, ${n} din 5` : 'Sari peste'; b.classList.toggle('btn-ghost', !n); b.classList.toggle('btn-primary', !!n);
  }

  /* ================= PLANETA TA ================= */
  function rezultat() {
    const g = gata(), fe = S.fata === 'fest', n = fe ? g.fest : g.zi, t = textul(n), ora = fe && !copil() && t.ora, pr = S.sr.prieteni.length;
    const zi = intrebareaZilei();
    scrie('planeta', `${cap('Planeta ta', 'home')}
      <section class="pl-eu" style="${tinta(n)}"><div class="seg pl-fete" role="tablist"><button role="tab" data-pl="fata" data-f="zi" class="${fe ? '' : 'on'}" aria-selected="${!fe}">Zi cu zi</button><button role="tab" data-pl="fata" data-f="fest" class="${fe ? 'on' : ''}" aria-selected="${fe}">Festival</button></div>
        <div class="pl-scena"><i class="pl-aura"></i>${glob(n, 'mare', true)}${fe ? '' : glob(g.luna, 'pl-luna')}</div>
        <h2>${n}${ora ? `<span>${ora}</span>` : ''}</h2><p class="pl-fraza">${t.fraza}</p><div class="pl-tr">${t.trasaturi.map(x => `<span>${x}</span>`).join('')}</div>
        ${copil() ? `<button class="btn btn-primary btn-lg" data-pl="card">Arată planeta ta</button>` : A.np.varsta === '18' && A.oameni ? `<button class="btn btn-primary btn-lg" data-go="oameni">Găsește oameni</button><button class="btn btn-ghost btn-lg" data-go="planeta/prieteni">Prin cod, față în față</button><button class="pl-link" data-pl="card">Trimite planeta ta</button>` : `<button class="btn btn-primary btn-lg" data-go="planeta/prieteni">${pr ? 'Prietenii tăi' : 'Vezi cu cine te potrivești'}</button><button class="btn btn-ghost btn-lg" data-pl="card">${ic('trimite')} Trimite planeta ta</button>`}</section>
      ${zi}
      <section class="pl-liste">${fe ? '' : `<div class="rand">${glob(g.luna, 'r-ic pl-ric')}<span class="r-t"><b>Luna ta e ${g.luna}</b><small>${textul(g.luna).fraza}</small></span></div>`}
        <button class="rand" data-pl="interese"><span class="r-ic">${ic('experiente')}</span><span class="r-t"><b>Ce îți place</b><small>${D.int.length ? D.int.map(i => M.INT[i]).join(', ') : 'Nimic ales încă.'}</small></span>${ic('chev')}</button>
        ${raspunse() < 10 ? `<button class="rand" data-pl="completeaza"><span class="r-ic">${ic('plus')}</span><span class="r-t"><b>${lipsa().length === 1 ? 'O întrebare sărită' : `${lipsa().length} întrebări sărite`}</b><small>Răspunde și planeta ta devine mai exactă.</small></span>${ic('chev')}</button>` : ''}
        <button class="rand" data-go="planeta/zodiac"><span class="r-ic">${ic('zodiac')}</span><span class="r-t"><b>Zodiac</b><small>Doar pentru distracție.</small></span>${ic('chev')}</button></section>
      <p class="pl-subsol"><button class="pl-link" data-pl="refa">${S.sigur === 'refa' ? 'Sigur? Apasă din nou' : 'Fă testul din nou'}</button><button class="pl-link" data-pl="sterge-tot">${S.sigur === 'sterge-tot' ? 'Sigur? Apasă din nou' : 'Șterge planeta mea'}</button></p>`);
    luna();
  }
  /* întrebarea zilei: una pe zi, o sari fără să pierzi nimic */
  const AZI = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; }, NRZI = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const SPRE = { L: ['oameni', 'liniștea ta'], P: ['plan', 'ce iese pe loc'], E: ['energie', 'odihnă'], N: ['necunoscut', 'ce știi deja'], G: ['ceilalți', 'tine'] };
  function intrebareaZilei() {
    const z = T.ZILNICE[NRZI() % T.ZILNICE.length], r = D.zilnic?.zi === AZI() ? D.zilnic : null; if (r?.o === -1) return '';
    const [ax, val] = r ? Object.entries(z.v[r.o].ax)[0] : [];
    return `<section class="pl-zi"><small>Întrebarea zilei</small><h2>${leg(z.t)}</h2>${r ? `<p class="pl-ok">${ic('check')}<span>„${z.v[r.o].t}” Planeta ta s-a mișcat puțin spre ${SPRE[ax][val > 0 ? 0 : 1]}.</span></p>` : `<div class="pl-r">${z.v.map((x, o) => `<button data-pl="zilnic" data-o="${o}"><span>${leg(x.t)}</span></button>`).join('')}</div><button class="pl-link" data-pl="zilnic" data-o="-1">Sari peste</button>`}</section>`;
  }
  function zilnic(o) {
    D.zilnic = { zi: AZI(), o }; if (o >= 0) { const [ax, val] = Object.entries(T.ZILNICE[NRZI() % T.ZILNICE.length].v[o].ax)[0]; D.mici[ax] = Math.max(-.5, Math.min(.5, +((D.mici[ax] || 0) + val).toFixed(1))); vibreaza(15); if (!linistit()) $('.pl-eu .pl-g.mare', v)?.animate([{ transform: 'none' }, { transform: 'scale(1.05) rotate(3deg)' }, { transform: 'none' }], 600); }
    tine(); deseneaza();
  }

  /* ---------- cardul de trimis: 1080×1920, fără nume, poză sau procent ---------- */
  async function cardul() {
    const g = gata(), fe = S.fata === 'fest', n = fe ? g.fest : g.zi, p = PL[n], c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1080; c.height = 1920;
    await Promise.race([Promise.all(['800 150px Manrope', '600 56px Manrope'].map(f => document.fonts.load(f, 'Sunt ăâîșț'))), new Promise(r => setTimeout(r, 1500))]);
    x.fillStyle = '#12071b'; x.fillRect(0, 0, 1080, 1920); const l = x.createRadialGradient(540, 660, 60, 540, 660, 1250); l.addColorStop(0, p.a + 'b0'); l.addColorStop(.45, p.a + '45'); l.addColorStop(1, p.a + '00'); x.fillStyle = l; x.fillRect(0, 0, 1080, 1920);
    let s = 7; const al = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { x.globalAlpha = .15 + al() * .7; x.fillStyle = '#fff'; x.beginPath(); x.arc(al() * 1080, al() * 1920, al() < .08 ? 4 : .8 + al() * 1.6, 0, 7); x.fill(); } x.globalAlpha = 1;
    let ok = false; try { const { viu } = await import(BAZA + 'viu.mjs'), k = document.createElement('canvas'), vv = viu(k, p, 1240); if (vv) { vv.deseneaza(0); x.drawImage(k, -80, 60, 1240, 1240); vv.opreste(); ok = true; } } catch (e) {}
    if (!ok) { const im = new Image(); im.src = img(n); await im.decode(); x.imageSmoothingQuality = 'high'; x.drawImage(im, -80, 60, 1240, 1240); }
    const scris = (t, y, f, cul = '#fff', pas = 70) => { x.font = f; x.fillStyle = cul; x.textAlign = 'center'; const r = []; let a = ''; for (const w of t.split(' ')) { if (x.measureText(a + ' ' + w).width > 900 && a) { r.push(a); a = w; } else a = a ? a + ' ' + w : w; } r.push(a); r.forEach((q, i) => x.fillText(q, 540, y + i * pas)); return y + r.length * pas; };
    x.letterSpacing = '-5px'; if (fe) scris('La festival sunt', 1262, '700 64px Manrope, sans-serif'); const y = scris(`${fe ? '' : 'Sunt '}${n}.`, fe ? 1400 : 1350, '800 150px Manrope, sans-serif', '#fff', 116); x.letterSpacing = '-1px'; scris(p.eu, y - 10, '600 54px Manrope, sans-serif', '#ffffffe6');
    x.fillStyle = '#fff'; x.beginPath(); x.roundRect(190, 1610, 700, 124, 62); x.fill(); x.letterSpacing = '-1px'; scris('Tu ce planetă ești?', 1690, '800 54px Manrope, sans-serif', '#150a1e'); x.letterSpacing = '0px'; scris('Nibiru 365', 1812, '700 38px Manrope, sans-serif', '#ffffffb3');
    return new Promise(r => c.toBlob(b => r(new File([b], `planeta-mea-${n.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()}.png`, { type: 'image/png' })), 'image/png'));
  }
  async function foaiaCardului() {
    A.sheet.open('<div class="slip pl-card"><h3>Cardul tău</h3><div class="pl-prev gol"></div><button class="btn btn-primary btn-lg" disabled>Se desenează…</button><p class="ac-nota">Fără numele, poza sau procentele tale.</p></div>');
    const f = await cardul().catch(e => (console.warn('[planeta] card', e), null)), b = $('.pl-card .btn'); if (!b) return; if (!f) { b.textContent = 'Nu a mers. Închide și mai încearcă.'; return; }
    const u = URL.createObjectURL(f), poate = navigator.canShare?.({ files: [f] }); $('.pl-prev').classList.remove('gol'); $('.pl-prev').innerHTML = `<img src="${u}" alt="Cardul cu planeta ta">`; b.disabled = false; b.innerHTML = poate ? `${ic('trimite')} Trimite` : 'Salvează imaginea';
    b.onclick = async () => { if (poate) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } } const a = document.createElement('a'); a.href = u; a.download = f.name; a.click(); toast('Imaginea e salvată.'); };
  }

  /* ================= SERVERUL ================= */
  const peCod = () => A.screen === 'planeta' && (v._z === 'cod' || S.astept) && !document.hidden;
  function citeste() {
    if (!window.NP || copil() || !A.np.varsta || !NP.jucator?.() || !gata() && !S.astept) return Promise.resolve(); if (S.lucrez) return S.lucrez; S.srLa = Date.now();
    return S.lucrez = cere('get', '').then(r => {
      if (!r?.ok) return; const era = new Set(S.sr.prieteni.map(p => p.id)), prima = !S.citit; S.citit = true; S.sr = { cerere: r.cerere || null, prieteni: r.prieteni || [] };
      const nou = S.astept ? S.sr.prieteni.find(p => !S.astept.stiuti.includes(p.id)) : !prima && v._z === 'cod' && S.sr.prieteni.find(p => !era.has(p.id)); if (nou) return amLegat(nou);
      if (S.sr.cerere && S.sr.cerere.id !== S.vazuta) { S.vazuta = S.sr.cerere.id; S.cod = null; if (v._z === 'cod') iaCod(); }   // codul ține o singură dată: pe ecran vine altul
      if (S.sr.cerere && S.sr.cerere.id !== S.intrebat) foaiaCererii(); else if (!S.sr.cerere && !S.trimit && $('#sheet.open .pl-cerere')) A.sheet.close(); deseneaza();
    }).finally(() => { S.lucrez = null; });
  }
  const astept = a => { S.astept = a; A.store.set('planeta_ast', a); };   // ține și peste o reîncărcare: codul e deja folosit
  function amLegat(p) { astept(null); S.sc = null; S.scCod = ''; S.cod = null; S.sr.prieteni = [p, ...S.sr.prieteni.filter(x => x.id !== p.id)]; S.nou = p.id; A.sheet.close(); A.nav('planeta/om-' + encodeURIComponent(p.id)); }
  async function iaCod(silit) {
    if (S.ceruCod || !silit && S.cod && S.cod.expiraLa > Date.now() + 3000) return; S.ceruCod = true; S.codE = ''; deseneaza();
    const r = await cere('post', '/cod', { profil: profilul() }); S.ceruCod = false; if (r?.ok) S.cod = r; else { S.cod = null; S.codE = r?.cod === 'retea' ? 'Fără semnal. Codul apare când revine.' : r?.mesaj || 'Codul nu a venit. Mai încearcă.'; } deseneaza();
  }
  async function vezi(cod) {
    if (S.scCod === cod) return; S.scCod = cod; S.sc = null; S.scE = ''; S.astept = null;
    const t = A.store.get('planeta_ast', null); if (t?.cod === cod && t.pana > Date.now()) { S.sc = S.astept = t; return; }
    const r = await cere('post', '/vezi', { cod }); if (S.scCod !== cod) return; if (r?.ok) S.sc = r; else S.varste = r?.cod === 'varste', S.scE = r?.cod === 'retea' ? 'Nu avem semnal. Mai încearcă.' : r?.mesaj || 'Codul a expirat. Cere-i altul.'; deseneaza();
  }
  async function spuneDa() {
    const om = S.sc, cod = S.scCod; if (!om || S.trimit) return; S.trimit = true; if (!S.citit) await citeste(); const r = await cere('post', '/cere', { cod, profil: profilul() }); S.trimit = false;
    if (r?.prieten) return amLegat(r.prieten); if (!r?.ok) { S.scE = r?.mesaj || 'Nu a mers. Mai încearcă.'; return deseneaza(); }
    astept({ ...om, cod, id: r.id, pana: r.expiraLa || Date.now() + 3e5, stiuti: S.sr.prieteni.map(p => p.id) }); vibreaza(15); deseneaza();
  }
  async function raspundeCererii(da) {
    const c = S.sr.cerere; if (!c || S.trimit) return; S.trimit = true; $$('.pl-cerere .btn').forEach(b => { b.disabled = true; });
    const r = await cere('post', '/raspunde', { id: c.id, da }); S.trimit = false; S.sr.cerere = null; A.sheet.close();
    if (da && r?.prieten) return amLegat(r.prieten); if (da && !r?.ok) toast(r?.mesaj || 'Cererea a expirat.'); if (!da) { S.cod = null; if (v._z === 'cod') iaCod(); } deseneaza();
  }
  function foaiaCererii() {
    const c = S.sr.cerere; if (!c || A.games[A.screen] || $('#sheet').classList.contains('open') || document.querySelector('#splash') || document.body.classList.contains('pl-plin')) return; S.intrebat = c.id; vibreaza([20, 60, 20]);
    A.sheet.open(`<div class="slip pl-cerere" style="${tinta(c.planeta)}"><div class="pl-doi">${glob(gata()?.zi || 'Taina')}${glob(c.planeta)}</div><h3>${esc(c.porecla)} vrea să vadă cât vă potriviți</h3><p>E ${esc(c.planeta)}, iar la festival, ${esc(c.festival)}. Dacă apeși „Da”, vedeți amândoi rezultatul și rămâneți prieteni aici.</p><button class="btn btn-primary btn-lg" data-pl="da">Da, hai să vedem</button><button class="btn btn-ghost btn-lg" data-pl="nu">Nu acum</button></div>`);
  }

  /* ================= PRIETENII ================= */
  const CATEG = { unda: 'Pe aceeași lungime de undă', contrarii: 'Contrariile se atrag', energie: 'Aceeași energie cosmică' }, categ = c => CATEG[c] || c || '';
  const faraTest = () => gata() ? raspunse() < 8 && { t: 'Mai e puțin', p: `Ca să ieșiți amândoi bine în cifre, răspunde la cel puțin 8 întrebări. Ai răspuns la ${raspunse()}.`, b: 'Răspunde și la restul', a: 'data-pl="completeaza"' } : { t: 'Întâi află ce planetă ești', p: '10 întrebări, cam un minut. Apoi vedeți cât vă potriviți.', b: D.pas ? 'Continuă' : 'Începe', a: 'data-go="planeta/test"' };
  const poarta = f => scrie('poarta', `${cap('', gata() ? 'planeta' : 'home')}<section class="pl-form"><div class="pl-doi mari">${glob(gata()?.zi || 'Taina')}${glob(gata() ? 'Busola' : 'Zarva')}</div><h1 class="pl-mare">${f.t}</h1><p>${f.p}</p><button class="btn btn-primary btn-lg" ${f.a}>${f.b}</button></section>`);
  const ceFace = p => { const d = (p.dueluri || []).filter(x => !x.gata), eu = d.find(x => x.eu == null); return eu ? `E rândul tău la ${numeJoc(eu.joc)}` : d.length ? `Așteptăm runda la ${numeJoc(d[0].joc)}` : categ(p.categorie); };
  const randOm = (p, go, sub) => `<${go ? `button data-go="${go}"` : 'div'} class="rand pl-om">${glob(p.planeta, 'r-ic pl-ric')}<span class="r-t"><b>${esc(p.porecla)}</b><small>${sub}</small></span><strong>${p.procent} %</strong></${go ? 'button' : 'div'}>`;
  // la 18+: ușa spre „Cu cine mergi?”; „Suflet pereche” rămâne încuiat
  const listaExemplu = () => A.np.varsta !== '18' ? '' : `<section class="pl-ex">${A.oameni ? `<button class="rand" data-go="oameni">${glob('Hoinara', 'r-ic pl-ric')}<span class="r-t"><b>Cu cine mergi?</b><small>Caută oameni din orașul tău.</small></span>${ic('chev')}</button>` : ''}
      <div class="rand pl-lacat"><span class="r-ic">${ic('lock')}</span><span class="r-t"><b>Suflet pereche</b><small>Se deschide când putem verifica vârsta.</small></span></div></section>`;
  const codScris = c => `${c.slice(0, 3)} ${c.slice(3)}`;
  const camp = () => `<form class="pl-camp" data-pl="camp"><label for="plCod">Am un cod</label><div><input id="plCod" class="ar-in" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="8" placeholder="K7Q M2X" enterkeyhint="go"><button class="btn btn-ghost" type="submit">Vezi</button></div></form>`;
  function codul() {
    const c = S.cod, bun = c && c.expiraLa > Date.now(); iaCodDacaTrebuie();
    if (document.activeElement?.id === 'plCod' && v._z === 'cod') { pune2('#plBilet', bilet(c, bun)); return; }
    if (v._z !== 'cod') scrie('cod', `${cap('Codul tău', S.sr.prieteni.length ? 'planeta/prieteni' : 'prieteni')}<section class="pl-bilet" id="plBilet"></section><p class="pl-nota">Celălalt îl scanează cu camera telefonului. Vedeți rezultatul doar dacă apăsați „Da” amândoi. Răspunsurile tale nu se văd.</p>${camp()}<div id="plEx"></div>`);
    pune2('#plBilet', bilet(c, bun)); pune2('#plEx', (S.sr.cerere ? `<button class="btn btn-ghost btn-lg" data-pl="cerere">${esc(S.sr.cerere.porecla)} așteaptă răspunsul tău</button>` : '') + (S.sr.prieteni.length ? '' : listaExemplu())); bate();
  }
  const pune2 = (s, h) => { const e = $(s, v); if (e && e._h !== h) { e._h = h; e.innerHTML = h; } };
  const iaCodDacaTrebuie = () => { if (!S.cod && !S.codE && !S.ceruCod) setTimeout(iaCod); };
  const qr = x => /^\s*(<\?xml|<svg)/.test(x) ? x : /^data:image\//.test(x) ? `<img src="${esc(x)}" alt="">` : '';
  const bilet = (c, bun) => bun ? `<p>Arată-l cuiva de lângă tine</p>${c.qr ? `<div class="pl-qr" role="img" aria-label="Codul tău, ca imagine de scanat">${qr(c.qr)}</div>` : ''}<b class="pl-cod">${codScris(esc(c.cod))}</b><small id="plCeas"></small>`
    : `<p>Arată-l cuiva de lângă tine</p><div class="pl-qr gol">${c || S.codE ? `<span>${esc(S.codE || 'Codul a expirat.')}</span><button class="btn btn-primary" data-pl="codnou">Cod nou</button>` : ''}</div><b class="pl-cod gol">··· ···</b><small>Ține 5 minute, pentru o singură persoană.</small>`;
  function bate() { const e = $('#plCeas'), c = S.cod; if (!e || !c) return; const s = Math.max(0, Math.round((c.expiraLa - Date.now()) / 1000)); if (!s) return codul(); const t = `Expiră în ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (e.textContent !== t) e.textContent = t; }
  function prieteni() {
    const l = S.sr.prieteni; if (!l.length) return codul();
    scrie('prieteni', `${cap('Prietenii tăi', 'prieteni')}<section class="pl-lista">${l.map(p => randOm(p, 'planeta/om-' + encodeURIComponent(p.id), esc(ceFace(p)))).join('')}</section>
      ${S.sr.cerere ? `<button class="btn btn-ghost btn-lg" data-pl="cerere">${esc(S.sr.cerere.porecla)} așteaptă răspunsul tău</button>` : ''}<button class="btn btn-primary btn-lg" data-go="planeta/cod">Arată codul tău</button>${listaExemplu()}`);
  }

  /* ---------- am scanat codul cuiva ---------- */
  function scanat(cod) {
    const f = faraTest(); if (f) { tineCod({ cod, la: S.vechiCod?.cod === cod ? S.vechiCod.la : Date.now() }); return poarta({ ...f, t: gata() ? f.t : 'Cineva vrea să vadă cât vă potriviți', p: gata() ? f.p : 'Întâi află ce planetă ești: 10 întrebări, cam un minut. Apoi vă întoarceți aici.' }); }
    vezi(cod); const o = S.sc, a = S.astept;
    if (S.scE) return void scrie('scanat', `${cap('', 'planeta/cod')}<section class="pl-form"><span class="pl-stinsa"></span><h1 class="pl-mare">Nu s-a legat</h1><p>${esc(S.scE)}</p>${S.varste ? '<button class="btn btn-primary btn-lg" data-go="planeta">Înapoi la planeta ta</button>' : `${camp()}<button class="btn btn-primary btn-lg" data-go="planeta/cod">Arată-i tu codul</button>`}</section>`);
    if (!o) return void scrie('scanat', `${cap('', 'planeta/cod')}<section class="pl-form"><div class="pl-doi mari">${glob(gata().zi)}<span class="pl-g pl-stinsa"></span></div><h1 class="pl-mare">Căutăm codul</h1><p>O clipă.</p></section>`);
    scrie('scanat', `${cap('', 'planeta/cod')}<section class="pl-form" style="${tinta(o.planeta)}"><div class="pl-doi mari ${a ? 'asteapta' : ''}">${glob(gata().zi)}${glob(o.planeta)}</div><h1 class="pl-mare">${a ? `Acum apasă „Da” și ${esc(o.porecla)}` : `${esc(o.porecla)} e ${esc(o.planeta)}`}</h1>
      <p>${a ? 'Întrebarea e deja pe celălalt telefon. Rezultatul apare aici singur.' : `La festival, ${esc(o.festival)}. Tu ești ${gata().zi}. Vreți să vedeți cât vă potriviți?`}</p>${a ? '<span class="pl-puncte" aria-hidden="true"><i></i><i></i><i></i></span>' : `<button class="btn btn-primary btn-lg" data-pl="spuneda">Da, vreau să văd</button>`}<button class="pl-link" data-pl="renunt">${a ? 'Renunț' : 'Nu acum'}</button></section>`);
  }

  /* ---------- rezultatul cu un prieten ---------- */
  const MAX = { fire: 40, muzică: 20, interese: 20, 'ce căutați': 20 }, dinCat = x => x.max || MAX[String(x.nume).toLowerCase()] || 20, numeJoc = id => esc(A.U.val(A.games[id]?.name) || 'un joc');
  function om(id) {
    const p = S.sr.prieteni.find(x => String(x.id) === id); if (!p) { if (S.citit) return A.nav('planeta/prieteni'); return void scrie('gol', `${cap('Prieten', 'planeta/prieteni')}<div class="ac-gol"><b>${A.np.online === false ? 'Fără semnal' : 'Se încarcă'}</b></div>`); }
    const nou = S.nou === p.id, d = p.dueluri || [], bar = x => `<div class="pl-b"><span>${esc(x.nume)}</span><b>${x.puncte} din ${dinCat(x)}</b><i><u style="--l:${Math.min(1, x.puncte / dinCat(x))}"></u></i></div>`, al = S.sigur;
    const duel = x => { const a = x.eu == null, b = x.el == null, j = numeJoc(x.joc), w = x.gata && !a && !b ? x.eu > x.el ? 'Ai câștigat' : x.eu < x.el ? `A câștigat ${esc(p.porecla)}` : 'Egalitate' : a ? 'E rândul tău' : `Așteptăm runda de la ${esc(p.porecla)}`; return `<div class="rand pl-duel"><span class="r-ic"><img src="${A.jocuri.coperta(esc(x.joc))}" alt="" onerror="this.remove()"></span><span class="r-t"><b>${j}</b><small>${w}${a ? '' : `: ${A.U.fmt(x.eu)}${x.gata && !b ? ` la ${A.U.fmt(x.el)}` : ''}`}</small></span>${a && A.games[x.joc] ? `<button class="btn btn-ghost btn-sm" data-go="${esc(x.joc)}">Joacă</button>` : ''}</div>`; };
    const eu = d.find(x => x.eu == null && !x.gata);
    const proaspat = scrie('om', `${cap('', 'planeta/prieteni')}<section class="pl-potr ${nou ? 'nou' : ''}" style="${tinta(p.planeta)};--b:${PL[gata()?.zi]?.a}"><div class="pl-doi mari"><span class="pl-nume">${glob(gata()?.zi || 'Taina')}<small>Tu</small></span><span class="pl-nume">${glob(p.planeta)}<small>${esc(p.porecla)}</small></span></div>
        <div class="pl-proc" data-n="${p.procent}">${p.procent}<sup>%</sup></div><h2>${esc(categ(p.categorie)) || 'Aveți ce descoperi'}</h2><p class="pl-expl">${esc(p.explicatie || '')}</p>
        ${eu && A.games[eu.joc] ? `<button class="btn btn-primary btn-lg" data-go="${esc(eu.joc)}">Joacă runda ta la ${numeJoc(eu.joc)}</button>` : `<button class="btn btn-primary btn-lg" data-pl="provoaca" data-id="${esc(p.id)}">Provoacă la un joc</button>`}</section>
      <section class="pl-bare">${(p.parti || []).map(bar).join('')}</section>
      ${p.comune?.length ? `<section><h2 class="pl-h2">Vă plac amândurora</h2><div class="pl-tr st">${p.comune.map(x => `<span>${esc(x)}</span>`).join('')}</div></section>` : ''}
      <section class="pl-bare"><div class="pl-b"><span>Prietenie</span><b>${p.prietenie || 0} din 100</b><i><u style="--l:${(p.prietenie || 0) / 100}"></u></i></div><p class="ac-nota">Crește cu 10 la fiecare duel terminat. Duelurile nu aduc puncte Nibiru.</p></section>
      ${d.length ? `<section><h2 class="pl-h2">Dueluri</h2>${d.map(duel).join('')}</section>` : ''}
      <p class="pl-subsol"><button class="pl-link" data-pl="sterge" data-id="${esc(p.id)}">${al === 'sterge' ? 'Sigur? Apasă din nou' : 'Șterge prietenia'}</button><button class="pl-link" data-pl="blocheaza" data-id="${esc(p.id)}">${al === 'blocheaza' ? 'Sigur? Apasă din nou' : 'Blochează'}</button></p>`);
    if (proaspat && nou) { S.nou = ''; v._h = v._h.replace('pl-potr nou', 'pl-potr '); spectacol(p.procent); }
  }
  function spectacol(n) { // procentul urcă în timp ce planetele se apropie
    const e = $('.pl-proc', v); if (!e || linistit()) return; const nod = e.firstChild, t0 = performance.now() + 700; nod.data = '0'; setTimeout(() => { if (!e.isConnected) return; vibreaza([20, 50, 90]); try { A.sfx.win(); } catch (x) {} const b = e.getBoundingClientRect(); A.fx?.burst(b.left + b.width / 2, b.top + b.height / 2, '#ff7cc8', 40, 9); }, 2100);
    const pas = t => { const k = Math.max(0, Math.min(1, (t - t0) / 1400)); nod.data = Math.round(n * (1 - (1 - k) ** 3)); if (k < 1 && e.isConnected) requestAnimationFrame(pas); }; requestAnimationFrame(pas); setTimeout(() => { nod.data = n; }, 2400);
  }
  function foaiaDuel(id) {
    const j = A.jocuri.categorii().flatMap(c => c.lista).filter(g => !A.jocuri.pariuri?.includes(g.id));
    A.sheet.open(`<div class="slip pl-alege"><h3>La ce joc?</h3><p>Jucați câte o rundă fiecare. Câștigă scorul mai mare.</p><div>${j.map(g => `<button data-pl="duel" data-id="${esc(id)}" data-j="${g.id}"><img src="${A.jocuri.coperta(g.id)}" alt="" loading="lazy" onerror="this.remove()"><b>${numeJoc(g.id)}</b></button>`).join('')}</div></div>`);
  }
  async function duel(id, joc) { const r = await cere('post', '/duel', { id, joc }); if (!r?.ok) return toast(r?.mesaj || 'Nu a mers. Mai încearcă.'); S.srLa = 0; A.sheet.close(); A.nav(joc); }
  async function scoate(fel, id) { const r = await cere('post', '/' + fel, { id }); if (!r?.ok) return toast(r?.mesaj || 'Nu a mers. Mai încearcă.'); S.sr.prieteni = S.sr.prieteni.filter(p => String(p.id) !== id); toast(fel === 'sterge' ? 'Prietenia e ștearsă.' : 'Gata. Nu vă mai puteți potrivi.'); A.nav('planeta/prieteni'); }

  /* ================= ZODIAC ================= */
  const semn = (s, cls = '') => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">${s.linii.map(l => `<path d="M${l.map(i => s.stele[i].join(' ')).join('L')}"/>`).join('')}${s.stele.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 2.4 : 3.6}"/>`).join('')}</svg>`;
  function zodiac() {
    const i = A.store.get('zodie', null), j = A.store.get('zodie2', null), lista = (act, al, scurt) => `<div class="pl-semne ${scurt ? 'mic' : ''}">${Z.SEMNE.map((s, k) => `<button data-pl="${act}" data-o="${k}" class="${al === k ? 'da' : ''}" aria-pressed="${al === k}">${semn(s)}<b>${s.nume}</b>${scurt ? '' : `<small>${s.perioada}</small>`}</button>`).join('')}</div>`;
    const nota = '<p class="pl-dist">Doar pentru distracție. Nu are legătură cu planeta ta.</p>';
    if (i == null) return void scrie('zodiac', `<div class="pl-zod">${cap('Zodiac', gata() ? 'planeta' : 'home')}<p class="pl-sub">Alege-ți zodia. Rămâne pe telefonul tău.</p>${lista('zodie', null)}${nota}</div>`);
    const s = Z.SEMNE[i], g = Z.gandul(i), k = j != null && Z.gluma(i, j);
    scrie('zodiac', `<div class="pl-zod">${cap('Zodiac', gata() ? 'planeta' : 'home')}<section class="pl-semn">${semn(s, 'mare')}<h2>${s.nume}</h2><p class="pl-gand">${g.text}</p><small>Culoarea zilei: ${g.culoare}</small><button class="pl-link" data-pl="altazodie">Altă zodie</button></section>
      <section class="pl-cuplu"><h2>${s.nume} cu cine?</h2>${lista('zodie2', j, true)}${k ? `<div class="pl-gluma"><b>${s.nume} și ${Z.SEMNE[j].nume}</b><p>${k.text}</p><small>${k.aduc}</small></div>` : ''}</section>${nota}</div>`);
  }

  /* ================= RUTELE ================= */
  function deseneaza() { if (A.screen === 'planeta') R.planeta(A.params || {}); }
  R.planeta = ({ id } = {}) => {
    if (!M) { plin(false); return void scrie('gol', `${cap('Planeta ta', 'home')}<div class="ac-gol"><b>${S.eroare ? 'Fără semnal' : 'Se încarcă'}</b>${S.eroare ? '<p>Testul pornește când revine semnalul.</p>' : ''}</div>`); }
    let r = id || ''; try { r = decodeURIComponent(r); } catch (e) { r = ''; }   // o adresă stricată duce la planeta ta
    document.body.classList.toggle('pl-noapte', r === 'zodiac');
    if (r === 'test' || S.dez) { if (S.dez && r !== 'test') S.dez = 0; else return S.dez ? dezvaluie() : test(); }
    plin(false); S.sir = null; if (r === 'zodiac') return zodiac();
    if (copil() || !r) return gata() ? rezultat() : inceput();
    const f = faraTest(); if (r.startsWith('om-')) return om(r.slice(3)); if (r === 'prieteni' || r === 'cod') return f ? poarta(f) : r === 'cod' ? codul() : prieteni();
    scanat(r.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8));
  };
  A.on('screen:enter', id => { S.sigur = ''; if (id === 'planeta') { if (A.params?.id !== 'test') S.dez = 0; if (Date.now() - S.srLa > 1200) citeste(); } });
  A.on('screen:leave', id => { if (id === 'planeta') { S.sir = null; plin(false); document.body.classList.remove('pl-noapte'); stinge(); v._z = v._h = null; v.innerHTML = ''; } });
  A.on('varsta:change', () => { S.sr = { cerere: null, prieteni: [] }; S.citit = false; S.cod = S.sc = null; astept(null); S.scCod = S.codE = ''; v._h = null; });
  let semnEu = ''; A.on('np:eu', eu => { antet(); const s = JSON.stringify([eu?.id, eu?.varsta, eu?.planeta]); if (s === semnEu) return; semnEu = s; if (eu?.planeta?.cerere || eu?.planeta?.duel || S.citit || A.screen === 'planeta') citeste(); });
  let nrVesti = null; A.on('np:stare', s => { if (s?.planeta == null || s.planeta === nrVesti) return; const prima = nrVesti === null; nrVesti = s.planeta; if (!prima && gata()) setTimeout(citeste, Math.random() * 500); });   // serverul spune tuturor doar că e o veste; a cui, aflăm de la el
  A.on('np:semnal', da => { if (da && A.screen === 'planeta') { if (S.codE) { S.codE = ''; } citeste(); deseneaza(); } });
  A.on('profile:change', () => antet());
  setInterval(() => { if (!peCod()) return; bate(); if (S.astept && Date.now() > S.astept.pana) { astept(null); S.scE = 'Codul a expirat. Cere-i altul.'; return deseneaza(); } if (Date.now() - S.srLa > 1900) citeste(); }, 500);
  // runda de duel s-a terminat: aflăm cum stăm
  A.on('*', e => { const j = /^(\w+):end$/.exec(e)?.[1]; if (!j || !S.sr.prieteni.some(p => p.dueluri?.some(d => d.joc === j && d.eu == null && !d.gata)) && S.srLa) return; if (copil() || !gata()) return; const era = S.sr; setTimeout(() => citeste().then(() => { const p = S.sr.prieteni.find(p => p.dueluri?.some(d => d.joc === j && d.eu != null && !era.prieteni.some(q => q.id === p.id && q.dueluri?.some(x => x.id === d.id && x.eu != null)))), d = p?.dueluri.filter(d => d.joc === j && d.eu != null).at(-1); if (d) toast(d.gata ? d.eu > d.el ? `Ai câștigat duelul cu ${p.porecla}!` : d.eu < d.el ? `${p.porecla} a câștigat duelul.` : `Egalitate cu ${p.porecla}.` : `Scorul tău e trimis. Urmează ${p.porecla}.`); else if (S.sr.prieteni.some(p => p.dueluri?.some(d => d.joc === j && d.eu == null && !d.gata))) toast('Runda a fost prea scurtă pentru duel. Mai joacă una.'); }), 1800); });

  const sigur = k => { if (S.sigur === k) { S.sigur = ''; return true; } S.sigur = k; deseneaza(); setTimeout(() => { if (S.sigur === k) { S.sigur = ''; deseneaza(); } }, 3500); return false; };
  const FACE = {
    r: raspunde, inapoi, sari: () => { if (Date.now() < blocat) return; const i = S.sir[S.k]; if (S.alese.length) D.r[i] = null; inainte(); },
    fest: () => { S.dez = 2; dezvaluie(); }, spreint: () => { S.dez = 4; dezvaluie(); }, gata: () => maiDeparte(),
    int: b => { const o = +b.dataset.o, l = D.int; if (l.includes(o)) D.int = l.filter(x => x !== o); else if (l.length < 5) D.int = [...l, o]; else { vibreaza([20, 40, 20]); b.animate?.([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 220); return; } vibreaza(8); tine(); interese(); },
    completeaza: () => { S.dez = 0; S.sir = null; A.params?.id === 'test' ? R.planeta({ id: 'test' }) : A.nav('planeta/test'); }, interese: () => { A.nav('planeta/test'); S.dez = 4; },
    fata: b => { if (S.fata === b.dataset.f) return; S.fata = b.dataset.f; rezultat(); if (!linistit()) $('.pl-eu .pl-g.mare', v).animate([{ opacity: 0, transform: `translateX(${S.fata === 'fest' ? 70 : -70}px) scale(.8) rotate(${S.fata === 'fest' ? 20 : -20}deg)` }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' }); },
    card: foaiaCardului, zilnic: b => zilnic(+b.dataset.o), refa: () => { if (sigur('refa')) { refa(); A.nav('planeta/test'); } },
    'sterge-tot': async () => { if (!sigur('sterge-tot')) return; if (!copil() && A.np.online) await cere('post', '/iesi', {}); Object.assign(D, { r: Array(10).fill(null), pas: 0, int: [], mici: {}, gata: null, zilnic: null }); tine(); S.sr = { cerere: null, prieteni: [] }; S.cod = null; antet(); A.emit('planeta:stearsa'); toast('Planeta ta e ștearsă.'); deseneaza(); },
    da: () => raspundeCererii(true), nu: () => raspundeCererii(false), cerere: () => { S.intrebat = ''; foaiaCererii(); }, codnou: () => iaCod(true), spuneda: spuneDa, renunt: () => { if (S.astept) cere('post', '/raspunde', { id: S.astept.id, da: false }); astept(null); S.scCod = ''; A.nav('planeta'); },
    provoaca: b => foaiaDuel(b.dataset.id), duel: b => duel(b.dataset.id, b.dataset.j), sterge: b => { if (sigur('sterge')) scoate('sterge', b.dataset.id); }, blocheaza: b => { if (sigur('blocheaza')) scoate('blocheaza', b.dataset.id); },
    zodie: b => { A.store.set('zodie', +b.dataset.o); vibreaza(10); zodiac(); scrollTo(0, 0); }, zodie2: b => { A.store.set('zodie2', +b.dataset.o); vibreaza(10); zodiac(); $('.pl-gluma', v)?.scrollIntoView({ block: 'nearest', behavior: linistit() ? 'auto' : 'smooth' }); }, altazodie: () => { A.store.set('zodie', null); zodiac(); }
  };
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-pl]'); if (b && b.tagName === 'BUTTON') FACE[b.dataset.pl]?.(b); });
  document.addEventListener('submit', e => { if (e.target.dataset?.pl !== 'camp') return; e.preventDefault(); const c = $('input', e.target).value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 4) return $('input', e.target).focus(); document.activeElement?.blur(); S.scCod = ''; A.nav('planeta/' + c); });

  /* ================= INTRĂRILE: antet, Profil, Acasă, Clan ================= */
  function antet() {
    const g = gata(), m = $('.me'), n = g?.zi; let i = $('.me-pl', m); m.classList.toggle('cu-pl', !!n); if (!n) return void i?.remove();
    if (!i) { i = document.createElement('img'); i.className = 'me-pl'; i.alt = ''; m.prepend(i); } if (i.dataset.n !== n) { i.dataset.n = n; i.src = img(n); }
  }
  const prof = R.profile; R.profile = p => {
    prof(p); const h = $('#v-profile .phero'), n = gata()?.zi; if (!h || h.dataset.pl === (n || '-')) return; h.dataset.pl = n || '-'; $('.ph-pl', h)?.remove(); $('#v-profile .pl-prof')?.remove();
    if (n) { h.classList.add('cu-pl'); $('.ph-av', h).insertAdjacentHTML('beforebegin', `<img class="ph-pl" src="${img(n)}" alt="">`); } else h.classList.remove('cu-pl');
    h.insertAdjacentHTML('afterend', `<button class="rand pl-prof" data-go="planeta">${glob(n || 'Taina', 'r-ic pl-ric')}<span class="r-t"><b>${n ? `Planeta ta e ${n}` : 'Ce planetă ești?'}</b><small>${n ? `La festival, ${gata().fest}` : '10 întrebări, cam un minut.'}</small></span>${ic('chev')}</button>`);
  };
  const viu = (n, t, s, b, go, roz) => `<article class="ac-viu ac-unul pl-acasa">${glob(n, 'pl-ric')}<div class="ac-vt"><b>${t}</b><span>${s}</span></div><button class="btn ${roz ? 'btn-primary' : 'btn-ghost'} btn-sm" data-go="${go}">${b}</button></article>`;
  A.planeta = {
    gata, citeste, prieteni: () => S.sr.prieteni, piese: { PL, glob, img, tinta, leg, profilul, raspunse, viu, plin: () => plin(false) },   // piesele, pentru „Cu cine mergi?”
    /* rândul de pe Acasă: până faci testul sau când ai un duel de jucat; altfel gol */
    rand(cuViu) {
      if (!gata()) return D.pas > 0 && D.pas < 10 ? viu('Taina', 'Ce planetă ești?', `Ai rămas la întrebarea ${D.pas + 1}.`, 'Continuă', 'planeta/test', !cuViu) : viu('Taina', 'Ce planetă ești?', '10 întrebări, cam un minut.', 'Află', 'planeta', !cuViu);
      const p = !copil() && A.np.eu?.planeta?.duel && S.sr.prieteni.find(p => p.dueluri?.some(d => d.eu == null && !d.gata)); return p ? viu(p.planeta, `Duel cu ${esc(p.porecla)}`, esc(ceFace(p)) + '.', 'Vezi', 'planeta/om-' + encodeURIComponent(p.id), !cuViu) : '';
    },
    randClan: () => copil() ? '' : A.np.varsta === '18' && A.oameni ? `<section><button class="rand pl-clan" data-go="oameni">${glob(gata()?.zi || 'Zarva', 'r-ic pl-ric')}<span class="r-t"><b>Nu ai cu cine?</b><small>Caută oameni care merg la festival.</small></span>${ic('chev')}</button></section>` : `<section><button class="rand pl-clan" data-go="planeta/prieteni">${glob(gata()?.zi || 'Zarva', 'r-ic pl-ric')}<span class="r-t"><b>Nu ai cu cine?</b><small>Vezi cu cine te potrivești.</small></span>${ic('chev')}</button></section>`
  };
  antet(); A.on('ready', antet);
})();
