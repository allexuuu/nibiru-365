/* =====================================================================
   YËAT 2093 — zbori cu o mașină prin orașul din cod. Joc de fan, neoficial.
   Jocul 3D stă în /nibiru/yeat/. Evenimente: yeat:end{score,stars,dist,cash,combo}
   ===================================================================== */
(function () {
  const A = Arcade, SRC = '/nibiru/yeat/', TH = [15000, 60000, 150000];
  let fr = null;
  const root = document.documentElement, TEL = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 900;
  const mem = (k, v, s = 'sessionStorage') => { try { if (v === undefined) return window[s].getItem(k); v === null ? window[s].removeItem(k) : window[s].setItem(k, v); } catch (e) {} return null; };
  // dacă Safari a închis pagina în timpul jocului, data viitoare pornește varianta ușoară
  if (mem('nb_yeat') && TEL) mem('nb_yeat_usor', '1', 'localStorage'); mem('nb_yeat', null);
  addEventListener('pagehide', () => mem('nb_yeat', null));
  const worth = score => Math.min(1500, Math.round(score / A.economy.rewards.yeat.divisor)) + A.kit.stars(score, TH) * A.economy.rewards.yeat.perStar;
  // tura terminată se trimite abia la „Încă o tură”, la meniu sau la ieșire, fiindcă după cădere o mai poți continua
  const close = () => { mem('nb_yeat', null); try { fr?.contentWindow.YeatGame?.commit(); } catch (e) {} fr?.remove(); fr = null; root.style.overflow = ''; root.classList.remove('coaster-on'); };
  function open() {
    if (fr) return;
    if (TEL && window.FestivalDuo && A.np.online) { mem('nb_nosplash', '1'); location.reload(); return; }   // două jocuri 3D deodată nu încap în memorie
    if (TEL) { mem('nb_yeat', '1'); root.classList.add('coaster-on'); }
    fr = document.createElement('iframe'); fr.className = 'coaster-fr'; fr.title = 'YËAT 2093'; fr.allow = 'autoplay; fullscreen'; A.np.joc3D(fr, SRC + (TEL && mem('nb_yeat_usor', undefined, 'localStorage') ? '?usor=1' : ''));
    fr.addEventListener('load', () => { try { A.np.texte(fr.contentDocument.body, t => t.replace('Stardust în Nibiru', 'XP').replace('Stardust', 'XP')); } catch (e) {} });
    root.style.overflow = 'hidden'; document.body.append(fr);
  }
  window.YeatHost = {
    exit: () => A.nav('games'), muted: () => A.audio.muted, worth,
    end(r) {
      const stars = A.kit.stars(r.score, TH);
      A.store.set('th_yeat', TH); if (r.score > A.store.get('best_yeat', 0)) A.store.set('best_yeat', r.score);
      A.emit('yeat:end', Object.assign({ stars }, r)); A.wallet.add(worth(r.score)); return false;
    }
  };
  A.jocuri.pune('yeat', { mount(slot) { slot.innerHTML = ''; }, enter: open, leave: close });
})();
