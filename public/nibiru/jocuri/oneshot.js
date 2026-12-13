/* =====================================================================
   COLENTINA TEI, ONE SHOT — fugă prin 8 cartiere din București, pe muzica lui Petre Ștefan. Joc de fan, neoficial.
   Jocul 3D stă în /nibiru/oneshot/. Evenimente: oneshot:end{score,stars,cash,dist,tricks,mult}
   ===================================================================== */
(function () {
  const A = Arcade, SRC = '/nibiru/oneshot/', TH = [1500, 4000, 9000], root = document.documentElement;
  let fr = null;
  const TEL = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 900;
  const mem = (k, v, s = 'sessionStorage') => { try { if (v === undefined) return window[s].getItem(k); v === null ? window[s].removeItem(k) : window[s].setItem(k, v); } catch (e) {} return null; };
  // dacă Safari a închis pagina în timpul jocului, data viitoare pornește varianta cea mai ușoară
  if (mem('nb_oneshot') && TEL) mem('nb_oneshot_usor', '1', 'localStorage'); mem('nb_oneshot', null);
  addEventListener('pagehide', () => mem('nb_oneshot', null));
  const close = () => { mem('nb_oneshot', null); fr?.remove(); fr = null; root.style.overflow = ''; root.classList.remove('coaster-on'); };
  // scriptul Spotify folosește eval, iar pagina nu-l lasă să pornească (banda de jos ar rămâne neagră, cu o eroare în consolă):
  // îl oprim înainte să se încarce și punem direct playerul oficial
  function player(d) {
    const sp = d.querySelector('#sp'); if (!sp || sp.querySelector('iframe')) return;
    const i = d.createElement('iframe'); i.src = 'https://open.spotify.com/embed/album/3bmGBxeSrhKP0YH8vYFopk?theme=0'; i.title = 'Spotify'; i.width = '100%'; i.height = 80; i.allow = 'autoplay; encrypted-media'; i.style.border = 0; sp.append(i);
  }
  function spotify(f) {
    const t = setInterval(() => {
      if (f !== fr) return clearInterval(t); let d; try { d = f.contentDocument; if (!d.head || !f.contentWindow.location.pathname.startsWith(SRC)) return; } catch (e) { return; }
      clearInterval(t); const pune = d.head.append; d.head.append = function (...x) { const r = x.filter(s => !/open\.spotify\.com/.test(s?.src || '')); if (r.length < x.length) player(d); if (r.length) pune.apply(d.head, r); };
    }, 8);
  }
  function open() {
    if (fr) return;
    if (TEL && window.FestivalDuo && A.np.online) { mem('nb_nosplash', '1'); location.reload(); return; }   // două jocuri 3D deodată nu încap în memorie
    if (TEL) { mem('nb_oneshot', '1'); root.classList.add('coaster-on'); }
    fr = document.createElement('iframe'); fr.className = 'coaster-fr'; fr.title = 'Colentina Tei: One Shot'; fr.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture; web-share';
    A.np.joc3D(fr, SRC + (TEL && mem('nb_oneshot_usor', undefined, 'localStorage') ? '?usor=1' : ''));
    fr.addEventListener('load', () => { try { A.np.texte(fr.contentDocument.body, t => t); } catch (e) {} });
    root.style.overflow = 'hidden'; document.body.append(fr); spotify(fr);
  }
  window.OneShotHost = {
    exit: () => A.nav('games'), muted: () => A.audio.muted,
    end(r) {
      if (!fr) return 0;
      const stars = A.kit.stars(r.score, TH), E = A.economy.rewards.oneshot, reward = Math.round(r.score / E.divisor) + stars * E.perStar;
      A.store.set('th_oneshot', TH); if (r.score > A.store.get('best_oneshot', 0)) A.store.set('best_oneshot', r.score);
      A.emit('oneshot:end', Object.assign({ stars }, r)); A.wallet.add(reward); return reward;
    }
  };
  A.jocuri.pune('oneshot', { mount(slot) { slot.innerHTML = ''; }, enter: open, leave: close });
})();
