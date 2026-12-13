/* Jocurile pe categorii.
   · Catalogul: toate jocurile, cu vârsta și categoria fiecăruia
   · Jocurile din /nibiru/jocuri/*.js se încarcă abia când intri în ele (sau pe tăcute, după pornire, ca să meargă și fără semnal)
   · Punctele: POST /api/joc/incepe la intrare, POST /api/joc/termina la sfârșitul rundei; hotărăște serverul
   · Pagina: #/games și #/games/<categorie>; sub 14 ani rămâne pagina din index.html
   Pentru celelalte ecrane: A.jocuri = { categorii(), placa(joc), coperta(id), ziua(), azi() } */
(function () {
  'use strict';
  const A = Arcade, R = A.screens, { $, val, fmt } = A.U, { esc, ic, pune } = A.ui;
  const BAZA = '/nibiru/jocuri/', ART = '/nibiru/img/artisti/';
  const TOTI = ['14', '18'], MARI = ['18'];

  /* ---------------- CATALOG ---------------- */
  const CATEGORII = [
    { id: 'noi', nume: 'Noi', jocuri: ['avion', 'gang', 'dive', 'planete', 'escape'] },
    { id: 'lumi-3d', nume: 'Lumi 3D', jocuri: ['sky', 'yeat', 'coaster', 'oneshot'] },
    { id: 'muzica', nume: 'Muzică', jocuri: ['album', 'verzuz', 'morenita', 'frunte'] },
    { id: 'virale', nume: 'Virale', jocuri: ['stummy', 'seaworld', 'tracy', 'buzunar'] },
    { id: 'noroc', nume: 'Pe fise de joacă', jocuri: ['galaxy', 'racheta'] }              // doar 18+, fără puncte Nibiru
  ];
  const SCOASE = ['scene', 'astro', 'fish', 'rain'];                                   // scoase din listă la cererea lui Alexandru; Astro Jump rămâne doar pentru când nu e semnal
  const DIN_RETEA = ['scene', 'sky', 'coaster', 'oneshot', 'yeat', 'album', 'gang', 'avion', 'dive', 'planete', 'escape', 'galaxy', 'racheta'];      // prea mari ca să stea pe telefon
  const PESTE_TOT = ['sky', 'avion', 'gang', 'dive', 'planete', 'verzuz', 'stummy', 'frunte', 'morenita', 'album', 'coaster'];   // din ele se alege jocul zilei

  // jocurile readuse: nume, vârstă, lățime. Corpul lor stă în /nibiru/jocuri/<id>.js
  const READUSE = {
    rain: { nume: 'Make It Rain', varste: TOTI }, stummy: { nume: 'My Stummy Hurt', varste: TOTI }, seaworld: { nume: 'SeaWorld', varste: TOTI }, tracy: { nume: 'Nu Sunt Tracy', varste: TOTI },
    frunte: { nume: 'Bani pe Frunte', varste: TOTI }, morenita: { nume: 'Corre, Morenita', varste: TOTI },
    buzunar: { nume: 'Buzunarul', varste: MARI },                                    // un copil scoate bani din buzunarul cuiva: nu pentru minori
    oneshot: { nume: 'One Shot', titlu: 'Colentina Tei: <b>One Shot</b>', varste: MARI, rama: true },   // fugă de poliție
    yeat: { nume: 'YËAT 2093', titlu: 'YËAT <b>2093</b>', varste: MARI, rama: true }                    // zbor printr-un oraș făcut din cod
  };

  /* datele de care au nevoie: artiști, bancnote, XP, credite */
  Object.assign(A.data.tributes, {
    rain: { who: 'Selly', badge: 'TRIBUT SELLY', line: 'De la bancnota de 1 leu, cu Selly la 11 ani, până la cea de 500.' },
    stummy: { who: 'Playboi Carti', badge: 'MEME-UL CARTI', line: 'Plouă cu bani, dar burtica îl doare. Prinde banii, nu mâncarea.' },
    seaworld: { who: 'Fat Joe', badge: 'MEME-UL FAT JOE', line: 'Cântă Lean Back și publicul nu se mișcă. Trezește tribuna.' },
    tracy: { who: 'Busta Rhymes', badge: 'MEME-UL BUSTA RHYMES', line: 'Cineva îi zice „Tracy Morgan”. Fanii trec, pe ceilalți îi oprești.' },
    buzunar: { who: 'Adrian Minune', badge: 'CLIPUL VIRAL', line: 'Copilul care scoate bani din buzunar cât timp se cântă.' },
    frunte: { who: 'Vali Vijelie', badge: 'CA LA PETRECERE', line: 'Lipește bancnota când fruntea ajunge deasupra mâinii.' },
    morenita: { who: 'Hugel', badge: 'TRIBUT HUGEL', line: '„Morenita” a fost respinsă, apoi a strâns 100 de milioane de ascultări.' },
    oneshot: { who: '', badge: '', line: '' }, yeat: { who: '', badge: '', line: '' }, album: { who: '', badge: '', line: '' }
  });
  ['Selly', 'Playboi Carti', 'Fat Joe', 'Busta Rhymes', 'Adrian Minune', 'Vali Vijelie', 'Hugel'].forEach(n => { A.data.media['artist:' + n] = ART + n.toLowerCase().replace(/ /g, '-') + '.webp'; });
  [1, 5, 10, 50, 100, 200, 500].forEach(v => { A.data.media['bill:' + v] = ART + 'leu-' + v + '.webp'; });
  A.data.media['rain:bg'] = ART + 'scena-bani.webp';
  Object.assign(A.economy.rewards, {
    rain: { divisor: 2500, perStar: 100 }, stummy: { divisor: 35, perStar: 100 }, seaworld: { divisor: 35, perStar: 100 }, tracy: { divisor: 40, perStar: 100 }, buzunar: { divisor: 35, perStar: 100 },
    frunte: { divisor: 45, perStar: 100 }, morenita: { divisor: 5, perStar: 100 }, oneshot: { divisor: 40, perStar: 100 }, yeat: { divisor: 400, perStar: 100 }
  });
  A.data.credits.push(
    { who: 'Playboi Carti', author: 'Wikimedia Commons', license: 'licență Creative Commons, vezi sursa', src: 'https://commons.wikimedia.org/wiki/File:Playboi_Carti,_Clout_Festival_2024_05_(cropped).jpg' },
    { who: 'Fat Joe', author: 'Eva Rinaldi', license: 'CC BY-SA 2.0', src: 'https://commons.wikimedia.org/wiki/File:FatJoeApr2011.jpg' },
    { who: 'Selly, Hugel, Busta Rhymes', author: 'g4media.ro, YouTube, Beatportal, Rolling Stone', license: 'fără licență, doar pentru prototip', src: '' },
    { who: 'Adrian Minune, Vali Vijelie', author: 'materiale Nibiru', license: 'folosite ca demonstrație', src: '' },
    { who: 'One Shot și YËAT 2093', author: 'jocuri de fan, neoficiale', license: 'creditele complete sunt în meniul jocului', src: '' });

  /* ---------------- COPERTE ---------------- */
  const LATE = { scene: '/nibiru/duo/card.webp', coaster: '/nibiru/coaster/card.webp', sky: '/nibiru/sky/card.webp', album: '/nibiru/album/card.webp', oneshot: '/nibiru/oneshot/card.webp', yeat: '/nibiru/yeat/card.webp' };
  const coperta = id => BAZA + 'coperti/' + id + '.webp', lata = id => LATE[id] || BAZA + 'coperti/' + id + '-lat.webp';
  const numele = g => esc(val(g.name));

  /* ---------------- ÎNCĂRCAREA JOCURILOR READUSE ---------------- */
  const PIESE = {}, cerute = {};
  const aduce = id => cerute[id] ||= new Promise((ok, nu) => {
    if (PIESE[id]) return ok(); const s = document.createElement('script'); s.src = BAZA + id + '.js'; s.onload = () => PIESE[id] ? ok() : nu();
    s.onerror = () => { cerute[id] = null; s.remove(); nu(); }; document.head.append(s);
  });
  A.jocuri = { pune: (id, parti) => { PIESE[id] = parti; } };

  Object.entries(READUSE).forEach(([id, j], i) => {
    let loc, activ = false, intrat = false, montat = false;
    const intra = () => aduce(id).then(() => {
      const p = PIESE[id]; if (!montat) { montat = true; loc.innerHTML = ''; p.mount(loc); }
      if (activ && !intrat) { intrat = true; p.enter(); }
    }).catch(e => {
      if (e) console.error('[jocuri]', id, e); if (!activ) return;
      loc.innerHTML = '<div class="jc-gol"><b>Jocul acesta are nevoie de semnal.</b><button class="btn btn-primary">Încearcă din nou</button><button class="btn btn-ghost" data-go="games">Alt joc</button></div>'; $('button', loc).onclick = intra;
    });
    A.on('varsta:change', () => { if (activ && !intrat && potrivit(id)) intra(); });
    A.registerGame({
      id, order: 20 + i, maxWidth: j.rama ? 900 : 620, varste: j.varste, name: j.nume, title: () => j.titlu || `<b>${j.nume}</b>`,
      card: { art: () => `<img src="${coperta(id)}" alt="" loading="lazy">` },
      mount(slot) { loc = slot; slot.innerHTML = '<div class="jc-gol"><b>Se încarcă…</b></div>'; },
      enter() { activ = true; if (A.np.varsta) intra(); },                          // prima deschidere, direct la adresa jocului: întâi se alege vârsta
      leave() { activ = false; if (intrat) { intrat = false; PIESE[id].leave(); } }
    });
  });
  ['scene', 'sky', 'coaster', 'album', 'verzuz', 'astro', 'fish'].forEach(id => { if (A.games[id]) A.games[id].varste = TOTI; });

  // jocurile mici vin pe tăcute, ca să meargă și când cade semnalul
  A.on('splash:done', () => setTimeout(() => { if (A.np.copil || navigator.connection?.saveData) return; Object.keys(READUSE).filter(id => !READUSE[id].rama && potrivit(id)).reduce((p, id) => p.then(() => aduce(id)).then(() => { const f = A.data.tributes[id].who; if (f) new Image().src = A.data.media['artist:' + f]; }).catch(() => {}), Promise.resolve()); }, 5000));

  /* „Berăria” e o scenă din festival: și la 14–17 ani se numește Promenada */
  { const s = A.games.scene, m = s?.mount; if (m) s.mount = slot => { m.call(s, slot); A.np.texte(slot, t => A.np.varsta === '18' ? t : t.replace('Berăria', 'Promenada')); }; }

  /* ai ieșit chiar când se termina runda: fereastra de final nu mai apare peste alt ecran */
  { const gata = A.kit.finish; A.kit.finish = (id, o) => { if (A.screen === id) gata.call(A.kit, id, o); }; }

  /* albumul nu anunța sfârșitul jocului; aici îl anunță, ca toate celelalte */
  if (A.games.album) {
    let a = null;
    A.games.album.enter = () => import('/nibiru/album/joc.js').then(m => {
      if (A.screen === 'album' && !a) a = m.deschide({
        mut: () => A.audio.muted, laIesire: () => A.nav('games'), laBon: b => A.nav('premii/' + b.bonId), laStele: (n, r) => r.eu && A.emit('np:eu', r.eu),
        laFinal(p, r) { if (r.scor > A.store.get('best_album', 0)) A.store.set('best_album', r.scor); A.emit('album:end', { score: r.scor, stars: r.stele || 0 }); }
      });
    }).catch(() => { if (A.screen !== 'album') return; A.nav('games'); A.host.say('Jocul acesta are nevoie de semnal. Încearcă Astro Jump.', 'oops'); });
    A.games.album.leave = () => { a?.inchide(); a = null; };
  }

  /* ---------------- PUNCTE ---------------- */
  const SCURT = 15500;                                  // serverul cere cel puțin 15 secunde de joc
  let cursa = null, zi = null;                                                        // zi = { facute, maxim, puncte, jucate } de la server
  const potrivit = id => A.jocPotrivit(id), cuPuncte = id => A.games[id] && !A.jocuri.pariuri?.includes(id) && !A.np.copil && A.np.varsta && window.NP && potrivit(id);
  const tineZi = x => { const z = x?.jocuri || x; if (z && z.facute != null) zi = z; };
  const refuzate = new Set(); let cere = null;                                        // jocurile pe care serverul nu le știe; jocul pentru care se cere acum o rundă
  async function incepe(id) {
    if (cere === id || refuzate.has(id) || !cuPuncte(id)) return; cere = id; const r = await NP.post('/api/joc/incepe', { joc: id }); if (cere === id) cere = null;
    if (r?.cod === 'joc') refuzate.add(id); if (r?.ok && A.screen === id) cursa = { id, cod: r.cursa, de: Date.now() };
  }
  A.on('np:eu', () => { if (A.screen === 'games' && !zi) citesteZiua(); if (!cursa && A.games[A.screen]) incepe(A.screen); });         // a intrat în joc înainte să fie în evidență, sau a revenit semnalul
  // Stardust-ul rundei, din scor și stele; serverul îl plafonează și păstrează cel mai bun al zilei
  const praful = (id, d) => { const E = A.economy.rewards[id] || { divisor: 40, perStar: 100 }; return Math.max(0, Math.min(1000, Math.round(d?.xp ?? (d?.score || 0) / E.divisor + (d?.stars || 0) * E.perStar) || 0)); };
  async function termina(id, scor, stardust) {
    const c = cursa; if (!c || c.id !== id) return;
    // o rundă foarte scurtă nu se trimite: cursa rămâne deschisă și se adună cu runda următoare
    if (Date.now() - c.de < SCURT && A.screen === id) return void Promise.resolve().then(() => arata({ stardust: 0, motiv: 'prea_scurt' }));
    cursa = null;
    const r = await NP.post('/api/joc/termina', { cursa: c.cod, scor: Math.max(0, Math.round(scor || 0)), stardust });
    if (r?.ok) { tineZi(r.azi); arata(r); if (r.eu) A.emit('np:eu', r.eu); A.puncte?.incarca?.(); }
    if (A.screen === id) incepe(id);                                                  // runda următoare
  }
  function arata({ stardust: n, record, motiv }) {
    const text = n > 0 ? `+${fmt(n)} Stardust în clasament` : { sub_record: record ? `Contează cel mai bun scor de azi: ${fmt(record)} Stardust.` : '', prea_scurt: 'Joacă cel puțin 15 secunde ca să conteze în clasament.' }[motiv];
    if (!text) return; const m = $('#modal.open');
    if (m) { $('.jc-plus', m)?.remove(); $('.m-reward', m).insertAdjacentHTML('afterend', `<p class="jc-plus ${n > 0 ? 'da' : ''}" role="status">${text}</p>`); return; }
    if (!(n > 0)) return;                                                             // în jocurile 3D spunem doar vestea bună
    $('.jc-vest')?.remove(); const v = document.createElement('div'); v.className = 'jc-vest'; v.setAttribute('role', 'status'); v.textContent = text; document.body.append(v); setTimeout(() => v.remove(), 3400);
  }
  // la joc atingi des: primele clipe ale ferestrei de final nu primesc atingeri, ca să nu apeși fără să vrei
  A.on('modal:show', () => { const m = $('#modal'); $('.jc-plus', m)?.remove(); m.scrollTop = 0; m.classList.add('jc-cald'); setTimeout(() => m.classList.remove('jc-cald'), 700); });
  A.on('*', (evt, d) => { const id = /^(\w+):end$/.exec(evt)?.[1]; if (id && A.games[id]) termina(id, d?.score, praful(id, d)); });

  // la întoarcerea dintr-un joc, lista rămâne unde ai lăsat-o (în sessionStorage, fiindcă jocurile 3D reîncarcă pagina pe telefon)
  let dinJoc = false;
  A.on('screen:leave', id => { dinJoc = !!A.games[id]; if (id === 'games') try { sessionStorage.setItem('nb_jocuri_y', $('#v-games').dataset.pag + '|' + Math.round(scrollY)); } catch (e) {} });
  A.on('screen:enter', id => { if (id !== 'games' || !dinJoc) return; let l = ''; try { l = sessionStorage.getItem('nb_jocuri_y') || ''; } catch (e) {} const [pag, y] = l.split('|'); if (pag === $('#v-games').dataset.pag) scrollTo({ top: +y, behavior: 'instant' }); });

  let ceruta = 0;
  async function citesteZiua(silit) {
    if (A.np.copil || !A.np.varsta || !window.NP || !NP.jucator?.() || !silit && Date.now() - ceruta < 8000) return; ceruta = Date.now();
    const r = await NP.get('/api/puncte'); if (r?.ok) { tineZi(r.azi); if (A.screen === 'games') R.games(A.params || {}); }
  }
  A.on('screen:enter', id => {
    cursa = cere = null; if (A.games[id]) { if (!A.jocuri.pariuri?.includes(id)) A.store.set('ultimul_joc', id); incepe(id); } else if (id === 'games') citesteZiua();
  });
  // cine deschide prima dată un joc dintr-o adresă își alege vârsta cu jocul deja în spate: dacă nu i se potrivește, ajunge pe Acasă
  A.on('varsta:change', () => { zi = null; ceruta = 0; if (A.games[A.screen] && !potrivit(A.screen)) A.nav('home'); });

  /* ---------------- PAGINA ---------------- */
  const faraSemnal = id => A.np.online === false && DIN_RETEA.includes(id);
  const ale = c => c.jocuri.map(id => A.games[id]).filter(g => g && !g.disabled && potrivit(g.id)).sort((a, b) => faraSemnal(a.id) - faraSemnal(b.id));
  const categorii = () => {
    const puse = new Set([...SCOASE, ...CATEGORII.flatMap(c => c.jocuri)]), rest = A.sorted(A.games).filter(g => !puse.has(g.id)).map(g => g.id);   // un joc nou nu se pierde
    return [...CATEGORII, ...(rest.length ? [{ id: 'altele', nume: 'Altele', jocuri: rest }] : [])].map(c => ({ ...c, lista: ale(c) })).filter(c => c.lista.length);
  };
  const ziua = () => { const l = PESTE_TOT.filter(id => A.games[id] && potrivit(id) && !faraSemnal(id)), d = new Date(); return A.games[l[Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % l.length]]; };
  const placa = g => `<button class="jc-placa ${faraSemnal(g.id) ? 'stins' : ''}" data-go="${g.id}"><span class="jc-c"><img src="${coperta(g.id)}" alt="" loading="lazy" decoding="async" onerror="this.remove()"></span><b>${numele(g)}</b>${faraSemnal(g.id) ? '<small>Are nevoie de semnal</small>' : ''}</button>`;
  function mare() {
    const u = A.games[A.store.get('ultimul_joc', '')], cont = u && !SCOASE.includes(u.id) && potrivit(u.id) && !faraSemnal(u.id), g = cont ? u : ziua(); if (!g) return '';
    return `<button class="jc-mare" data-go="${g.id}"><img src="${lata(g.id)}" alt="" onerror="this.onerror=()=>this.remove();this.src='${coperta(g.id)}'"><span class="jc-t"><span><small>${cont ? 'Continuă' : 'Jocul zilei'}</small><b>${numele(g)}</b></span><i>${ic('play')}</i></span></button>`;
  }
  const regula = () => A.puncte?.stardust?.(true) || '';

  const vechea = R.games;                                                             // sub 14 ani: pagina din index.html
  R.games = ({ id } = {}) => {
    const v = $('#v-games'); v.dataset.pag = id || ''; if (A.np.copil) return vechea({ id });
    const toate = categorii(), c = toate.find(x => x.id === id);
    v.classList.toggle('jc', true);
    if (c) return pune(v, `<div class="vhead jc-cap"><button class="iconbtn" data-go="games" aria-label="Înapoi la toate jocurile">${ic('back')}</button><h1>${c.nume}</h1></div><div class="jc-grila">${c.lista.map(placa).join('')}</div>`);
    pune(v, `<div class="vhead"><h1>Jocuri</h1></div>${regula()}${mare()}
      ${toate.map(c => `<section class="jc-cat" aria-label="${c.nume}"><div class="sh"><h2>${c.nume}</h2>${c.lista.length > 2 ? `<button class="sh-link" data-go="games/${c.id}" aria-label="Vezi toate: ${c.nume}">Vezi tot${ic('chev')}</button>` : ''}</div><div class="hscroll jc-rand">${c.lista.map(placa).join('')}</div></section>`).join('')}
      <button class="rand" data-go="campaigns"><span class="r-ic">${ic('pin')}</span><span class="r-t"><b>Campanii din stațiune</b><small>Misiuni din jocuri, cu insigne</small></span>${ic('chev')}</button>`);
  };

  Object.assign(A.jocuri, { categorii, placa, coperta, lata, ziua, azi: () => zi });
  A.ui.gameTile = placa;                                                              // aceleași coperte și pe celelalte ecrane
})();
