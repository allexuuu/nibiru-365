/* Campaniile-exemplu aduse din Nibiru Arcade (13 dec), în haina aplicației.
   · Lista #/campaigns: o copertă mare, apoi două secțiuni cu poze
   · Primele două, „Story cu Coca-Cola” și „Story cu Takis” (doar 18+): pui story, încarci captura, primești Nibiru Coin. Coin îi dă serverul, o singură dată la fiecare campanie
   · „Doza cu sticker” (#/campaign/coca-cola-sticker, doar 18+): poză la doză → Roata Premiilor. Poza nu pleacă de pe telefon; nimic de aici nu dă puncte Nibiru
   · Abțibildurile din Profil: o medalie la un joc nou aduce un abțibild
   Misiunile merg pe motorul din index.html (A.campaigns): evenimentul jocului → progres → XP și insignă. Toate se pot termina din jocurile noastre. */
(function () {
  'use strict';
  const A = Arcade, R = A.screens, { $, fmt, today } = A.U, { esc, ic, pune, sectionHead, missionRow } = A.ui;
  const POZE = '/nibiru/img/campanii/', una = () => 1, TOTI = ['14', '18'], MARI = ['18'], DOZA = 'coca-cola-sticker';
  const runde = (id, label, joc, goal = 1, reward = 200) => ({ id, label, event: joc + ':end', mode: 'add', value: una, goal, reward, go: joc });
  const medalii = (id, label, joc, n, reward = 250) => ({ id, label, event: joc + ':end', mode: 'add', value: d => (d.stars >= n ? 1 : 0), goal: 1, reward, go: joc });
  const pronostic = { id: 'pron', label: 'Fă un pronostic în Arena', event: 'camp:pronostic', mode: 'max', value: una, goal: 1, reward: 200, go: 'bets/pron' };

  /* ---------------- CAMPANIILE ---------------- */
  const STORY = {
    'coca-cola-story': { coin: 50, marca: 'Coca-Cola', logo: 'coca-cola', cu: 'o Coca-Cola', pasi: ['Fă o poză cu o Coca-Cola la Nibiru: pe plajă, la concert, unde vrei.', 'Pune poza story pe Instagram și etichetează Nibiru și Coca-Cola.', 'Încarcă aici captura cu story-ul.'] },
    'takis-story': { coin: 50, marca: 'Takis', logo: 'takis', cu: 'Takis', pasi: ['Mănâncă un Takis și prinde-ți fața în poză sau în clip.', 'Pune-o story pe Instagram și etichetează Nibiru și Takis.', 'Încarcă aici captura cu story-ul.'] }
  };
  const poveste = (id, title, tagline, color, badge) => ({ id, varste: MARI, sponsor: { name: STORY[id].marca, color }, title, tagline, period: 'Tot sezonul', colors: [color, '#12061c', '#ff9fd6'], reward: { xp: 0, badge }, missions: [{ id: 'story', label: 'Pune story-ul', event: 'story:' + id, mode: 'max', value: una, goal: 1, reward: 0, go: 'campaign/' + id }] });
  const NOI = [
    poveste('coca-cola-story', 'Story cu Coca-Cola', 'Pui story, primești 50 Nibiru Coin', '#e41e2b', 'Story cu gheață'),
    poveste('takis-story', 'Story cu Takis', 'Pui story, primești 50 Nibiru Coin', '#4b2a8c', 'Story iute'),
    { id: DOZA, varste: MARI, sponsor: { name: 'Coca-Cola', color: '#e41e2b' }, title: 'Doza cu sticker', tagline: 'Faci o poză, învârți roata', period: 'Iunie – august', colors: ['#e41e2b', '#3a0608', '#ff6b6b'], reward: { xp: 500, badge: 'Vânător de stickere' },
      missions: [{ id: 'up1', label: 'Pune prima poză cu stickerul', event: 'sticker:poza', mode: 'add', value: una, goal: 1, reward: 100, go: 'campaign/' + DOZA }, { id: 'spin', label: 'Învârte Roata Premiilor', event: 'sticker:roata', mode: 'add', value: una, goal: 1, reward: 100, go: 'campaign/' + DOZA }, { id: 'up3', label: 'Pune 3 poze diferite', event: 'sticker:poza', mode: 'add', value: una, goal: 3, reward: 300, go: 'campaign/' + DOZA }] },
    { id: 'sunset-sessions', varste: TOTI, title: 'Apus la epavă', tagline: 'Sari cu Selly de pe epavă, în joc', period: 'Iulie', colors: ['#ff5a7a', '#5a1d4a', '#ffab6b'], about: 'Pe epava adevărată din Costinești nu se urcă. În joc, sari de pe ea cât vrei, apoi fugi pe plajă.',
      reward: { xp: 1200, badge: 'Ora de aur', promo: 'O poză cu fotograf, pe faleză, la apus' }, missions: [runde('salt', 'Termină o rundă în Nibiru Dive', 'dive'), medalii('med', 'Ia 2 medalii într-o rundă de Nibiru Dive', 'dive', 2), runde('plaja', 'Fugi pe plajă în Corre, Morenita', 'morenita')] },
    { id: 'road-to-bp', varste: TOTI, title: 'Drumul spre Beach, Please!', tagline: 'Trei jocuri până la vară', period: '7–11 iulie 2027', colors: ['#ff7a45', '#3a1050', '#ffd45a'], about: 'Până vine festivalul, îți faci mâna: întrebările zilei cu 5GANG, bani pe frunte și un pronostic despre ediția din 2027.',
      reward: { xp: 1500, badge: 'Primul rând', promo: 'Bilet Beach, Please! la precomandă' }, missions: [runde('gang', 'Răspunde la întrebările zilei în Un altfel de răspuns', 'gang', 1, 250), runde('rain', 'Joacă o rundă de Bani pe Frunte', 'frunte'), pronostic] },
    { id: 'galaxia-summer', varste: TOTI, title: 'O vară în galaxie', tagline: 'Din planetă în planetă, până pe scenă', period: 'Tot sezonul', colors: ['#ff2fa8', '#3a0a3a', '#8b4dff'], about: 'Potrivești planete, zbori printre ele și te dai în Astro Coaster. Așa arată o zi la Nibiru, pe telefon.',
      reward: { xp: 1500, badge: 'Explorator', promo: 'Reducere la hainele Nibiru' }, missions: [runde('pl', 'Joacă 3 runde de Planetuțe', 'planete', 3, 250), runde('sky', 'Zboară o dată în Astro Sky', 'sky'), runde('sc', 'Fă 2 ture în Astro Coaster', 'coaster', 2, 250)] },
    { id: 'astral-night', varste: TOTI, title: 'Astral Night', tagline: 'Noaptea în care cerul coboară pe scenă', period: 'August', colors: ['#2a5bb0', '#05081e', '#c3a6ff'], about: 'O noapte cu lasere și muzică house. Te pregătești cu trei jocuri de ritm.',
      reward: { xp: 1200, badge: 'Astral', promo: 'Brățară care luminează' }, missions: [{ id: 'ver', label: 'Ajunge la runda 5 în Verzuz', event: 'verzuz:end', mode: 'max', value: d => d.round, goal: 5, reward: 250, go: 'verzuz' }, runde('alb', 'Zboară printr-o piesă în Jocul albumului', 'album'), runde('mor', 'Joacă o rundă de Corre, Morenita', 'morenita')] },
    { id: 'beer-garden-nights', varste: MARI, title: 'Serile la Beer Garden', tagline: 'Petrecere cu bani pe frunte', period: 'Iulie – august', colors: ['#3b2a8f', '#120a36', '#ff2fa8'], about: 'Manele, mese lungi și bani aruncați în aer. Aici toți banii sunt din joc.',
      reward: { xp: 1000, badge: 'Om de petrecere', promo: 'Intrare fără coadă la Beer Garden' }, missions: [runde('fr', 'Joacă o rundă de Bani pe Frunte', 'frunte'), runde('bz', 'Joacă o rundă de Buzunarul', 'buzunar'), runde('rn', 'Joacă o rundă de Corre, Morenita', 'morenita')] },
    { id: 'emag-lifetime', varste: MARI, sponsor: { name: 'eMAG', color: '#1d6fe0' }, title: 'Bilet pe viață', tagline: 'Un singur bilet, toate verile', period: 'Tot sezonul', colors: ['#1d6fe0', '#06112e', '#ff2fa8'], about: 'Alegi ce jocuri vrei și termini misiunile. La o campanie adevărată, numele tău ar intra la tragerea la sorți.',
      reward: { xp: 2000, badge: 'Pe viață', promo: 'Bilet pe viață la Nibiru, prin tragere la sorți' }, missions: [{ ...runde('cinci', 'Joacă 5 runde, din orice joc', 'game', 5, 250), go: 'games' }, pronostic] },
    { id: 'lidl-kit', varste: MARI, sponsor: { name: 'Lidl', color: '#0050aa' }, title: 'Rucsacul de festival', tagline: 'Gata făcut, pentru o zi la Nibiru', period: 'Tot sezonul', colors: ['#0050aa', '#05102a', '#ffe600'], about: 'Pătură, apă și ceva de ronțăit. Termini misiunile și rucsacul te-ar aștepta la standul Lidl.',
      reward: { xp: 1000, badge: 'Pregătit', promo: 'Rucsac cu pătură, apă și gustări' }, missions: [runde('st', 'Joacă o rundă de My Stummy Hurt', 'stummy'), runde('pl', 'Joacă 2 runde de Planetuțe', 'planete', 2)] },
    { id: 'essence-glow', varste: MARI, sponsor: { name: 'essence', color: '#b3148f' }, title: 'Sclipici de festival', tagline: 'Un machiaj care ține până dimineața', period: 'Tot sezonul', colors: ['#e7458f', '#2a0618', '#ffd1ec'], about: 'Două jocuri scurte și ai avea locul tău la standul de machiaj.',
      reward: { xp: 1000, badge: 'Sclipici', promo: 'Machiaj gratis la standul essence' }, missions: [medalii('pl', 'Ia 2 medalii într-o rundă de Planetuțe', 'planete', 2), runde('sea', 'Trezește tribuna în SeaWorld', 'seaworld')] }
  ];
  if (!A.jocuri.cuNoroc) NOI.splice(NOI.findIndex(c => c.id === DOZA), 1);              // roata e noroc: ascultă de CU_PARIURI din arcade.js
  NOI.forEach(c => { c.brand = 'nibiru'; A.data.media['camp:' + c.id] = POZE + c.id + '.webp'; });
  A.data.campaigns.push(...NOI);
  A.data.credits.push({ who: 'Pozele campaniilor', author: 'imagini din clipuri YouTube', license: 'fără licență, doar pentru prototip', src: '' }, { who: 'Doza Coca-Cola', author: 'coca-cola.com', license: 'fără licență, doar pentru prototip', src: '' });
  A.on('np:arena', a => { if (a?.pronosticuri?.some(p => p.alegereaMea)) A.emit('camp:pronostic'); });   // Arena nu anunță pronosticul; se vede în starea ei
  document.addEventListener('click', e => { if (e.target.closest?.('[data-ar^="pron|"]')) setTimeout(() => A.np.citeste(), 1500); });

  /* ---------------- LISTA ---------------- */
  const progresul = c => { const p = A.campaigns.progress(c); return p.rewarded ? 'Terminată' : p.complete ? 'Insigna te așteaptă' : `${p.done} din ${p.total} misiuni`; };
  const poza = c => esc(A.media.get('camp:' + c.id) || '');
  const placa = c => `<button class="cn-placa" data-go="campaign/${c.id}"><span><img src="${poza(c)}" alt="" loading="lazy" decoding="async"></span><b>${esc(c.title)}</b><small>${c.sponsor ? `cu ${esc(c.sponsor.name)} · ${progresul(c).replace(' misiuni', '')}` : progresul(c)}</small></button>`;
  /* cardul arată ca un story: liniile de sus, marca, poza și ce primești */
  const linii = '<span class="st-linii"><i></i><i></i><i></i></span>', cap = s => `<span class="st-cap"><img src="/nibiru/parteneri/logo/${s.logo}.png" alt=""><b>${s.marca}</b><small>Reclamă</small></span>`;
  const facut = id => !!A.store.get('story', {})[id];
  const cardStory = c => { const s = STORY[c.id]; return `<button class="st-card" data-go="campaign/${c.id}" aria-label="${esc(c.title)}: pui story și primești ${s.coin} Nibiru Coin"><img class="st-poza" src="${poza(c)}" alt="">${linii}${cap(s)}<span class="st-jos"><b>${esc(c.title)}</b><em>${facut(c.id) ? `Ai primit ${s.coin} Coin` : `+${s.coin} Nibiru Coin`}</em></span></button>`; };
  R.campaigns = () => {
    const toate = A.campaigns.list(), sT = toate.filter(c => STORY[c.id]), l = toate.filter(c => !STORY[c.id]), gata = c => A.campaigns.progress(c).rewarded, m = sT.length ? null : l.find(c => c.id === DOZA) || l.find(c => c.id === 'sunset-sessions' && !gata(c)) || l.find(c => !gata(c)) || l[0], rest = l.filter(c => c !== m);
    const sectiune = (t, x, nota = '') => x.length ? `<section class="cn-sec">${sectionHead(t)}${nota}<div class="cn-grila">${x.map(placa).join('')}</div></section>` : '';
    pune($('#v-campaigns'), `<div class="vhead"><button class="iconbtn" data-go="home" aria-label="Înapoi">${ic('back')}</button><h1>Campanii</h1></div>
      <p class="cn-sus">${sT.length ? 'Campanii de exemplu. Din story-uri iei Nibiru Coin, din jocuri iei Stardust și insigne.' : 'Campanii de exemplu. Joci, iei Stardust și insigne.'}</p>
      ${sT.length ? `<section class="cn-sec">${sectionHead('Pui story, iei Nibiru Coin')}<div class="st-doua">${sT.map(cardStory).join('')}</div></section>` : ''}
      ${m ? `<button class="jc-mare" data-go="campaign/${m.id}"><img src="${poza(m)}" alt=""><span class="jc-t"><span><small>${m.sponsor ? `Reclamă · cu ${esc(m.sponsor.name)}` : esc(m.tagline)}</small><b>${esc(m.title)}</b></span><i>${ic('chev')}</i></span></button>` : ''}
      ${sectiune('La Nibiru', rest.filter(c => !c.sponsor))}${sectiune('Cu parteneri', rest.filter(c => c.sponsor), '<p class="cn-nota">Reclamă</p>')}
      <p class="fine">Campania adevărată apare pe Acasă, după ce o aprobă organizatorul.</p>`);
  };

  /* ---------------- STORY LA UN PARTENER ----------------
     captura nu pleacă de pe telefon: serverul află doar că ai trimis-o și dă Nibiru Coin o singură dată la fiecare campanie */
  const paginaGenerala = R.campaign; let capturaS = null, trimite = false;
  const aiciS = id => A.screen === 'campaign' && A.params?.id === id, tineStory = id => A.store.set('story', { ...A.store.get('story', {}), [id]: 1 });
  const alege = (id, text, clasa = 'btn-primary') => `<label class="btn ${clasa} btn-lg ph-pick">${A.photo.cam} ${text}<input class="vh" type="file" accept="image/*" data-story="${id}"></label>`;
  const leiDin = n => `${n / 10} lei`;
  function paginaStory(id) {
    const s = STORY[id], c = A.campaigns.list().find(x => x.id === id); if (!c) return A.nav('campaigns'); const gata = facut(id);
    pune($('#v-campaign'), `<div class="vhead"><button class="iconbtn" data-go="campaigns" aria-label="Înapoi la campanii">${ic('back')}</button><p class="dz-et"><b>Campanie de exemplu</b>Reclamă · ${s.marca}</p></div>
      <div class="st-mare"><img class="st-poza" src="${poza(c)}" alt="Exemplu de story cu ${s.cu}">${linii}${cap(s)}<span class="st-lipit"><img src="/nibiru/arcade/comun/imagini/planete/nibiru.webp" alt="">Nibiru</span><span class="st-jos"><b>${esc(c.title)}</b><em>+${s.coin} Nibiru Coin</em></span></div>
      <p class="st-pret">Primești <b>${s.coin} Nibiru Coin</b>, adică ${leiDin(s.coin)}. Îi plătește ${s.marca}.</p>
      <ol class="st-pasi">${s.pasi.map((t, i) => `<li><i>${i + 1}</i><span>${t}</span></li>`).join('')}</ol>
      <div class="dz-fapta">${gata ? `<p class="dz-gata">Ai primit ${s.coin} Nibiru Coin.</p><button class="btn btn-primary btn-lg" data-go="premii">Vezi ce iei cu ei</button>` : alege(id, 'Încarcă captura') + '<p class="cn-nota">Merge orice poză, e doar o demonstrație. Nu pleacă de pe telefon.</p>'}</div>
      <section>${[['De câte ori pot lua Nibiru Coin?', 'O singură dată la fiecare campanie.'], ['Cine verifică story-ul?', 'Aici, nimeni. La o campanie adevărată, postarea se verifică înainte să primești Nibiru Coin.'], ['Cine plătește?', `Partenerul plătește fiecare story verificat. Tu primești Nibiru Coin, ${s.marca} primește o recomandare adevărată.`]].map(([q, t]) => `<details class="pliu"><summary>${q}${ic('chev')}</summary><div><p>${t}</p></div></details>`).join('')}</section>`);
  }
  R.campaign = p => STORY[p?.id] ? paginaStory(p.id) : paginaGenerala(p);
  async function trimiteStory(id, f) {
    const s = STORY[id], c = A.campaigns.get(id), foaieS = (titlu, corp, jos) => A.sheet.open(`<div class="slip dz-foaie"><h3>${titlu}</h3>${corp}${jos}</div>`), rau = (titlu, t) => foaieS(titlu, `<p class="ck-p">${t}</p>`, alege(id, 'Altă captură'));
    if (trimite) return; if (!f.type.startsWith('image/')) return rau('Captura nu merge', 'Fișierul ales nu e o poză.'); if (f.size > 25e6) return rau('Captura nu merge', 'Alege o poză mai mică de 25 MB.');
    trimite = true; if (capturaS) URL.revokeObjectURL(capturaS); capturaS = URL.createObjectURL(f);
    try {
      const im = new Image(), bun = await new Promise(ok => { im.onload = () => ok(true); im.onerror = () => ok(false); im.src = capturaS; }); if (!bun) return rau('Captura nu merge', 'Fișierul acesta nu e o poză.'); if (!aiciS(id)) return;
      foaieS('Ne uităm la story…', `<div class="dz-poza cauta"><img src="${capturaS}" alt="Captura ta"><i></i></div><p class="ck-p">Demonstrație: merge orice poză.</p>`, '');
      const [r] = await Promise.all([window.NP.post('/api/parteneri/story', { campanie: id }), new Promise(g => setTimeout(g, 1500))]);
      if (!r.ok && r.cod !== 'ai_deja') return aiciS(id) && rau('Nu a mers', r.cod === 'retea' ? 'Nu avem semnal. Mai încearcă o dată.' : esc(r.mesaj || 'Mai încearcă o dată.'));
      tineStory(id); if (r.ok) { A.emit('story:' + id); A.profile.award(c.reward.badge); } await A.np.citeste(); if (!aiciS(id)) return; R.campaign(A.params);
      if (r.ok) { A.sfx.win(); A.fx.coins(innerWidth / 2, innerHeight / 2, 16); }
      foaieS(r.ok ? `+${s.coin} Nibiru Coin` : 'Ai luat deja Nibiru Coin', `<div class="dz-poza"><img src="${capturaS}" alt="Captura ta"></div><p class="ck-p">${r.ok ? `De la ${s.marca}, pentru story. Acum ai ${fmt(r.eu?.puncte ?? A.np.eu?.puncte ?? s.coin)} Nibiru Coin.` : 'O singură dată la fiecare campanie.'}</p>`, '<button class="btn btn-primary btn-lg" data-inchide>Gata</button>');
    } finally { trimite = false; }
  }
  document.addEventListener('change', e => { const x = e.target.matches?.('[data-story]') && e.target, f = x && x.files[0]; if (f) { x.value = ''; trimiteStory(x.dataset.story, f); } });

  /* ---------------- DOZA CU STICKER ---------------- */
  const PE_ZI = 3, ROSU = '#e41e2b';
  const PREMII = [   // șansele adună 100; sunt scrise și pe pagină
    { t: '+100 Stardust', s: '+100 Stardust', sansa: 30, xp: 100 }, { t: 'O doză Coca-Cola gratis', s: 'Doză gratis', sansa: 16 }, { t: '+250 Stardust', s: '+250 Stardust', sansa: 18, xp: 250 }, { t: 'Tricou Coca-Cola × Nibiru', s: 'Tricou', sansa: 10 }, { t: 'Bilet Nibiru pentru o zi', s: 'Bilet Nibiru', sansa: 8 },
    { t: 'Roata Panoramică fără coadă, pentru doi', s: 'Roata, în doi', sansa: 8 }, { t: '+500 Stardust', s: '+500 Stardust', sansa: 3, xp: 500 }, { t: 'Bilet Beach, Please! pentru o zi', s: 'Bilet Beach', sansa: 4 }, { t: 'Loc VIP la un concert Nibiru', s: 'Loc VIP', sansa: 2 }, { t: 'O seară în culise', s: 'Culise', sansa: 1 }
  ];
  const PAS = 360 / PREMII.length;
  let unghi = 0, invart = false, mica = null;                                         // mica = poza de acum, ținută doar cât e deschisă foaia
  const datele = () => { const s = { rotiri: 0, urcate: 0, urme: [], premii: [], ...A.store.get('sticker', {}) }; if (s.zi !== today()) { s.zi = today(); s.azi = 0; } return s; }, tine = s => A.store.set('sticker', s);
  const aici = () => A.screen === 'campaign' && A.params?.id === DOZA;
  const rotiri = n => n === 1 ? 'o rotire' : `${n} rotiri`;
  const fisier = (text, clasa) => `<label class="btn ${clasa} ph-pick">${A.photo.cam} ${text}<input class="vh" type="file" accept="image/*" data-doza></label>`;
  const punct = (r, a) => [150 + Math.cos(a) * r, 150 + Math.sin(a) * r].map(v => v.toFixed(1)).join(' ');
  const discul = () => `<svg viewBox="0 0 300 300" role="img" aria-label="Roata Premiilor"><circle cx="150" cy="150" r="149" fill="#fff"/><g id="dzDisc" style="transform:rotate(${unghi}deg)">${PREMII.map((p, i) => { const a = (i * PAS - 90 - PAS / 2) * Math.PI / 180, b = a + PAS * Math.PI / 180, alb = i % 2;
    return `<path d="M150 150L${punct(142, a)}A142 142 0 0 1 ${punct(142, b)}Z" fill="${alb ? '#fff' : ROSU}"/><text transform="rotate(${i * PAS} 150 150) translate(150 29) rotate(90)" dy=".35em" fill="${alb ? '#8c0c17' : '#fff'}">${p.s}</text>`; }).join('')}</g><circle cx="150" cy="150" r="25" fill="#fff"/><circle cx="150" cy="150" r="19" fill="${ROSU}"/></svg><svg class="dz-ac" viewBox="-1 -11 32 47" aria-hidden="true"><path d="M15 35L2 10A14 14 0 1 1 28 10Z" fill="#150a1e" stroke="#fff" stroke-width="2.500"/></svg>`;
  const elicopter = `<svg class="dz-eli" viewBox="0 0 320 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="dzApus" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a0f44"/><stop offset=".6" stop-color="#ff6b6b"/><stop offset="1" stop-color="#ffb86b"/></linearGradient></defs><rect width="320" height="170" fill="url(#dzApus)"/><circle cx="240" cy="128" r="30" fill="#ffd36b" opacity=".9"/><rect y="136" width="320" height="34" fill="#1b3a6b"/><path d="M190 142h90v2h-90zM210 150h60v2h-60z" fill="#ffd36b" opacity=".5"/><g transform="translate(96 40)"><g class="corp"><rect class="elice" x="-40" y="-2" width="190" height="4" rx="2" fill="#111"/><path d="M52 0h6v12h-6z" fill="#111"/><path d="M10 30Q10 8 34 8h56q30 0 30 24 0 20-24 20H34Q10 52 10 30Z" fill="#0d0d14"/><path d="M78 14q32 0 34 17H80Z" fill="#7fd0ff" opacity=".85"/><path d="M10 26-60 22v8l70 6ZM-66 10h8v26h-8z" fill="#0d0d14"/><path d="M30 52l-6 12M94 52l6 12M14 66h98" fill="none" stroke="#0d0d14" stroke-width="4" stroke-linecap="round"/></g></g></svg>`;
  const INTREBARI = [['Unde ajunge poza?', 'Nicăieri. Rămâne pe telefonul tău și dispare când închizi pagina.'], ['Câte poze pot pune?', `Cel mult ${PE_ZI} pe zi. Aceeași poză nu merge de două ori.`], ['Cine verifică stickerul?', 'Aici, nimeni: merge orice poză. La o campanie adevărată, fiecare sticker ar avea codul lui, bun o singură dată.'], ['Unde e regulamentul?', 'Campania e un exemplu. Una adevărată ar avea aici regulamentul oficial, autentificat, și acordul Coca-Cola.']];

  const unaCuna = R.campaign;                                                         // celelalte campanii: pagina din index.html
  R.campaign = p => {
    if (p?.id !== DOZA) return unaCuna(p); if (invart) return; const c = A.campaigns.list().find(x => x.id === DOZA); if (!c) return A.nav('campaigns');
    const s = datele(), ramase = Math.max(0, PE_ZI - s.azi), pr = A.campaigns.progress(c), r = c.reward;
    pune($('#v-campaign'), `<div class="vhead"><button class="iconbtn" data-go="campaigns" aria-label="Înapoi la campanii">${ic('back')}</button><p class="dz-et"><b>Campanie de exemplu</b>Reclamă · Coca-Cola</p></div>
      <section class="dz-erou"><div><h1>Doza cu sticker Nibiru</h1><p>Fă o poză la sticker și învârte de două ori Roata Premiilor.</p></div><div class="dz-doza"><img src="${POZE}doza.webp" alt="Doză Coca-Cola"><span><img src="/nibiru/arcade/comun/imagini/planete/nibiru.webp" alt=""><b>NIBIRU</b></span></div></section>
      <div class="dz-fapta">${ramase ? fisier(s.urcate ? 'Încă o poză' : 'Fă poza', (s.rotiri ? 'btn-ghost' : 'btn-primary') + ' btn-lg') : '<p class="dz-gata">Ai pus cele 3 poze de azi. Revino mâine.</p>'}<p class="cn-nota">Merge orice poză, e doar o demonstrație. Nu pleacă de pe telefon.</p></div>
      <section class="cn-sec" id="dzRoata">${sectionHead('Roata Premiilor')}<div class="dz-roata">${discul()}</div><button class="btn ${s.rotiri ? 'btn-primary' : 'btn-ghost'} btn-lg" data-dz="invarte" ${s.rotiri ? '' : 'disabled'}>${s.rotiri ? 'Învârte roata' : 'Întâi o poză, apoi roata'}</button>${s.rotiri ? `<p class="cn-nota dz-mij">Ai ${rotiri(s.rotiri)}.</p>` : ''}</section>
      ${s.premii.length ? `<section class="cn-sec">${sectionHead('Premiile tale')}<p class="cn-nota">Coduri de exemplu. Nu se ridică nimic cu ele.</p><ul class="dz-lista">${s.premii.map(x => `<li><span>${esc(x.t)}</span><b>${esc(x.cod)}</b></li>`).join('')}</ul></section>` : ''}
      <section class="dz-mare">${elicopter}<div><small>Premiul mare, de exemplu</small><h2>Tur cu elicopterul</h2><p>Zbori deasupra mării, la apus, cu încă cineva. Se trage la sorți la finalul verii, iar fiecare poză e o intrare.</p><p><b>${s.urcate ? `Ai ${s.urcate === 1 ? 'o intrare' : s.urcate + ' intrări'}.` : 'Prima poză îți aduce prima intrare.'}</b></p></div></section>
      <section class="cn-sec">${sectionHead('Ce e pe roată')}<p class="cn-nota">Șansa la fiecare rotire. Stardust nu se schimbă în bani.</p><ul class="dz-lista">${[...PREMII].sort((a, b) => b.sansa - a.sansa).map(x => `<li><span>${esc(x.t)}</span><b>${x.sansa}%</b></li>`).join('')}</ul></section>
      <section class="cn-sec">${sectionHead('Misiuni')}<div class="card list">${c.missions.map(m => missionRow(c, m).replace(/<button[^>]*data-go=[^>]*>Joacă<\/button>/, '')).join('')}</div>
        <div class="dz-final"><span><b>Insigna „${esc(r.badge)}” și ${fmt(r.xp)} Stardust</b><small>${pr.rewarded ? 'Le ai deja.' : `La final · ${pr.done} din ${pr.total}`}</small></span>${pr.rewarded ? `<span class="m-done">${ic('check')}</span>` : pr.complete ? `<button class="btn btn-gold btn-sm" data-claim-c="${DOZA}">Ia insigna</button>` : ''}</div></section>
      <section>${INTREBARI.map(([q, t]) => `<details class="pliu"><summary>${q}${ic('chev')}</summary><div><p>${t}</p></div></details>`).join('')}</section>`);
  };

  /* poza → două rotiri și o intrare. Fișierul se citește doar aici; se ține minte numai o amprentă scurtă, ca să nu meargă de două ori */
  const amprenta = async f => { try { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer()))].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { return `${f.size}-${f.lastModified}`; } };
  const foaie = (titlu, corp, butoane) => A.sheet.open(`<div class="slip dz-foaie"><h3>${titlu}</h3>${corp}${butoane}</div>`);
  async function urca(f) {
    const rau = t => foaie('Poza nu merge', `<p class="ck-p">${t}</p>`, datele().azi < PE_ZI ? fisier('Altă poză', 'btn-primary btn-lg') : '<button class="btn btn-ghost btn-lg" data-inchide>Gata</button>');
    if (datele().azi >= PE_ZI) return rau('Ai pus cele 3 poze de azi. Revino mâine.');
    if (!f.type.startsWith('image/')) return rau('Fișierul ales nu e o poză.');
    if (f.size > 25e6) return rau('Alege o poză mai mică de 25 MB.');
    if (mica) URL.revokeObjectURL(mica); mica = URL.createObjectURL(f);
    const im = new Image(), bun = await new Promise(ok => { im.onload = () => ok(true); im.onerror = () => ok(false); im.src = mica; }), urma = await amprenta(f);
    if (!bun) return rau('Fișierul acesta nu e o poză.'); if (datele().urme.includes(urma)) return rau('Poza asta ai pus-o deja. Fă una nouă, cu alt sticker.'); if (!aici()) return;
    foaie('Ne uităm după sticker…', `<div class="dz-poza cauta"><img src="${mica}" alt="Poza ta"><i></i></div><p class="ck-p">Demonstrație: merge orice poză.</p>`, '');
    setTimeout(() => {
      const s = datele(); if (s.azi >= PE_ZI || s.urme.includes(urma)) return; s.urme = [...s.urme, urma].slice(-60); s.azi++; s.urcate++; s.rotiri += 2; tine(s);
      A.wallet.add(100); A.emit('sticker:poza'); if (!aici()) return; R.campaign(A.params);
      if ($('.dz-foaie')?.isConnected && $('#sheet').classList.contains('open')) { A.sfx.win(); foaie('Poza e bună', `<div class="dz-poza"><img src="${mica}" alt="Poza ta"></div><p class="ck-p">Ai primit două rotiri, o intrare la premiul mare și 100 Stardust.</p>`, '<button class="btn btn-primary btn-lg" data-dz="spre">Învârte roata</button>'); }
    }, 1900);
  }

  /* premiul se trage și se ține minte înainte să se oprească roata: dacă închizi pagina, nu se pierde */
  const trage = () => { let r = crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32 * 100; return Math.max(0, PREMII.findIndex(p => (r -= p.sansa) < 0)); };
  const codNou = () => 'DEMO-' + [...crypto.getRandomValues(new Uint8Array(6))].map(x => '23456789ABCDEFGHJKMNPQRSTVWXYZ'[x % 30]).join('');
  function invarte() {
    const s = datele(), disc = $('#dzDisc'), b = $('[data-dz=invarte]'); if (invart || s.rotiri < 1 || !disc) return;
    const i = trage(), p = PREMII[i], cod = p.xp ? '' : codNou(); s.rotiri--; if (cod) s.premii = [{ t: p.t, cod }, ...s.premii].slice(0, 30); tine(s);
    invart = true; b.disabled = true; b.textContent = 'Se învârte…'; if (p.xp) A.wallet.add(p.xp); A.emit('sticker:roata');
    const de = unghi, scurt = matchMedia('(prefers-reduced-motion:reduce)').matches, spre = de - de % 360 + 360 * (scurt ? 1 : 6) + 360 - i * PAS + (Math.random() - .5) * PAS * .7, durata = scurt ? 900 : 5200, t0 = performance.now(); let tic = Math.floor(de / PAS + .5);
    const stop = () => {
      unghi = spre % 360; invart = false; if (!aici()) return; R.campaign(A.params); const loc = $('.dz-roata').getBoundingClientRect(), n = datele().rotiri; A.sfx.win(); if (!scurt) A.fx.burst(loc.left + loc.width / 2, loc.top + loc.height / 2, '#fff', 46, 9);
      foaie(p.t, p.xp ? '<p class="ck-p">Stardust-ul a intrat în nivelul tău.</p>' : `<div class="dz-cod"><small>Cod de exemplu</small><b>${cod}</b></div><p class="ck-p">La o campanie adevărată, cu un astfel de cod ai ridica premiul.</p>`, n ? `<button class="btn btn-primary btn-lg" data-dz="spre">Învârte din nou</button>` : '<button class="btn btn-primary btn-lg" data-inchide>Gata</button>');
    };
    const pas = t => { const q = Math.min(1, Math.max(0, t - t0) / durata), u = de + (spre - de) * (1 - (1 - q) ** 4); disc.style.transform = `rotate(${u}deg)`; const k = Math.floor(u / PAS + .5); if (k !== tic) { tic = k; A.sfx.tick(); } q < 1 && disc.isConnected ? requestAnimationFrame(pas) : stop(); };
    requestAnimationFrame(pas);
  }
  document.addEventListener('change', e => { const f = e.target.matches?.('[data-doza]') && e.target.files[0]; if (f) { e.target.value = ''; urca(f); } });
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-dz]'); if (!b || b.disabled) return; if (b.dataset.dz === 'invarte') return invarte();
    A.sheet.close(); $('#dzRoata')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => aici() && invarte(), 550);
  });

  /* ---------------- ABȚIBILDURI: o medalie la un joc nou aduce unul ---------------- */
  const ABT = [['nibiru', 'Nibiru'], ['pamant', 'Pământ'], ['luna', 'Luna'], ['marte', 'Marte'], ['jupiter', 'Jupiter'], ['saturn', 'Saturn'], ['asteroid', 'Asteroid'], ['hubble', 'Hubble'], ['cassini', 'Cassini'], ['gemini', 'Gemini'], ['modul', 'Modulul lunar'], ['nibi', 'Nibi']];
  const desen = id => `/nibiru/arcade/comun/imagini/${id === 'nibi' ? 'wild' : 'planete/' + id}.webp`, luate = () => A.store.get('abtibilduri', []);
  A.on('*', (evt, d) => {
    const id = /^(\w+):end$/.exec(evt)?.[1], l = luate(); if (!id || !A.games[id] || A.np.copil || !(d?.stars > 0) || l.length >= ABT.length || l.includes(id)) return;
    A.store.set('abtibilduri', [...l, id]); const [a, nume] = ABT[l.length];           // al câtelea joc, al câtelea abțibild
    setTimeout(() => { $('.abt-vest')?.remove(); const v = document.createElement('div'); v.className = 'jc-vest abt-vest'; v.setAttribute('role', 'status'); v.innerHTML = `<img src="${desen(a)}" alt="">Abțibild nou: ${nume}`; document.body.append(v); setTimeout(() => v.remove(), 3400); }, 3600);   // după vestea cu punctele
  });
  const profilul = R.profile;
  R.profile = p => {
    profilul(p); const v = $('#v-profile'), b = $('.badges', v); if (A.np.copil || !b) return; let s = $('#abt', v); if (!s) { s = document.createElement('section'); s.id = 'abt'; s.className = 'cn-sec'; b.after(s); }
    const n = Math.min(luate().length, ABT.length);
    pune(s, `<div class="sh"><h2>Abțibilduri</h2><span class="abt-nr">${n} din ${ABT.length}</span></div><p class="cn-nota">${n < ABT.length ? 'O medalie la un joc nou îți aduce un abțibild.' : 'Le ai pe toate. Respect!'}</p><div class="badges abt-rand">${ABT.map(([id, nume], i) => `<div class="abt ${i < n ? 'da' : ''}"><img src="${desen(id)}" alt="" loading="lazy"><small>${i < n ? nume : '?'}</small></div>`).join('')}</div>`);
  };
})();
