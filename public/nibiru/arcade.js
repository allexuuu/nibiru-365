/* Jocurile din Nibiru Arcade (13 dec): fiecare stă în /nibiru/arcade/joc.html?joc=<id>, într-o ramă pe tot ecranul.
   Punctele merg pe drumul tuturor jocurilor: evenimentul „<id>:end” → jocuri.js → /api/joc/termina. Cele cu pariuri nu anunță nimic, deci nu aduc puncte. */
(function () {
  'use strict';
  const CU_PARIURI = false;   // false ascunde de peste tot ce ține de noroc: Nibiru Galaxy, Racheta Nibiru, Păcănelele din Planetuțe și campania cu Roata Premiilor
  const A = Arcade, root = document.documentElement, TEL = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 900;
  const JOCURI = {
    dive: { nume: 'Nibiru Dive', titlu: 'Selly: <b>Nibiru Dive</b>', greu: true }, gang: { nume: 'Un altfel de răspuns', titlu: '5GANG: <b>Un altfel de răspuns</b>' },
    avion: { nume: 'Mod Avion', titlu: '5GANG: <b>Mod Avion</b>', greu: true },
    escape: { nume: 'Escape', varste: ['18'], greu: true }, planete: { nume: 'Planetuțe', text: 'Pui trei planete la fel una lângă alta și aduni stele.' },
    galaxy: { nume: 'Nibiru Galaxy', varste: ['18'], pariu: true }, racheta: { nume: 'Racheta Nibiru', varste: ['18'], pariu: true }
  };
  /* Versiunile noi ale jocurilor vechi, cu același id: rămân recordul, vârsta, coperta și punctele. Scoți un id din listă și revine versiunea de dinainte. */
  const NOI = ['sky', 'scene', 'coaster', 'yeat'];
  NOI.forEach(id => { const vechi = A.games[id]; if (vechi) JOCURI[id] = { nume: A.U.val(vechi.name), greu: true, vechi }; });
  if (!CU_PARIURI) for (const id in JOCURI) if (JOCURI[id].pariu) delete JOCURI[id];
  let fr = null, acum = null, reluat = null;
  const mem = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) {} return null; };
  function inchide() { fr?.remove(); fr = acum = null; root.style.overflow = ''; root.classList.remove('coaster-on'); }
  function deschide(id) {
    if (fr) return; const j = JOCURI[id];
    if (j.greu && TEL && window.FestivalDuo && A.np.online && reluat !== id) { mem('nb_nosplash', '1'); reluat = id; location.reload(); return; }   // două jocuri 3D deodată nu încap în memoria telefonului
    acum = id; fr = document.createElement('iframe'); fr.className = 'coaster-fr'; fr.title = j.nume; fr.allow = 'autoplay; fullscreen'; root.classList.add('coaster-on'); root.style.overflow = 'hidden';
    const src = `/nibiru/arcade/joc.html?joc=${id}${CU_PARIURI ? '&noroc=1' : ''}${j.vechi ? '&rec=' + A.store.get('best_' + id, 0) : ''}${A.audio.muted ? '&mut=1' : ''}`;
    fetch(src, { cache: 'no-store' }).then(r => { if (!r.ok) throw 0; }).catch(() => { if (acum === id) { A.nav('games'); A.host.say('Jocul acesta are nevoie de semnal. Încearcă Astro Jump.', 'oops'); } });
    fr.onload = () => { try { fr.contentWindow.focus(); } catch (e) {} }; fr.src = src; document.body.append(fr);
  }
  addEventListener('message', e => {
    if (e.origin !== location.origin || !fr || e.source !== fr.contentWindow || !e.data?.arcade) return; const d = e.data, id = acum, j = JOCURI[id];
    if (d.arcade === 'iesi') A.nav('games'); else if (d.arcade === 'alt') A.nav(A.games[d.alt] && A.jocPotrivit(d.alt) ? d.alt : 'games');
    else if (d.arcade === 'final' && !j.pariu) { const s = Math.max(0, Math.round(+d.scor || 0)); const stars = Math.max(0, Math.min(3, d.stele | 0)), E = A.economy.rewards[id]; if (s > A.store.get('best_' + id, 0)) A.store.set('best_' + id, s); A.emit(id + ':end', { score: s, stars, ...(j.vechi ? {} : { xp: Math.max(0, d.xp | 0) }) }); A.wallet.add(j.vechi ? Math.round(s / E.divisor) + stars * E.perStar : Math.max(0, Math.min(2500, d.xp | 0))); }
  });
  Object.entries(JOCURI).forEach(([id, j], i) => {
    let activ = false; A.data.tributes[id] ||= { who: '', badge: '', line: '' }; A.economy.rewards[id] ||= { divisor: 40, perStar: 100 };
    const intra = () => { if (activ && A.np.varsta && A.jocPotrivit(id)) deschide(id); }; A.on('varsta:change', () => { if (activ) inchide(); intra(); });   // jocul își citește vârsta doar la pornire, deci pornește din nou
    const g = { id, order: 40 + i, maxWidth: 900, varste: j.varste || ['14', '18'], name: j.nume, title: () => j.titlu || `<b>${j.nume}</b>`, card: { blurb: j.text, art: () => `<img src="${A.jocuri.coperta(id)}" alt="" loading="lazy">` },
      mount(slot) { slot.innerHTML = ''; }, enter() { activ = true; intra(); }, leave() { activ = false; inchide(); } };
    A.registerGame(j.vechi ? { ...j.vechi, maxWidth: 900, mount: g.mount, enter: g.enter, leave: g.leave } : g);
  });
  A.jocuri.pariuri = Object.keys(JOCURI).filter(id => JOCURI[id].pariu); A.jocuri.cuNoroc = CU_PARIURI;
})();
