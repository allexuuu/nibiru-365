/* Taste și degete: glisezi ca să schimbi banda, să sari, să aluneci sau să iei virajul. */
const TASTE = { ArrowLeft: 'st', KeyA: 'st', ArrowRight: 'dr', KeyD: 'dr', ArrowUp: 'sus', KeyW: 'sus', Space: 'sus', ArrowDown: 'jos', KeyS: 'jos' }, GLISARE = 28;
export function comenzi(rad, F) {
  const opriri = new AbortController(), pe = (el, ev, f, o = {}) => el.addEventListener(ev, f, { signal: opriri.signal, ...o }); let deget = null;
  pe(window, 'keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const c = TASTE[e.code], st = F.stare(); if (st === 'intro' && (c || e.code === 'Enter')) { e.preventDefault(); F.sari(); } else if (e.code === 'KeyP' || e.code === 'Escape') F.pauza(); else if (e.code === 'KeyM') F.sunet(); else if (c && st === 'fuga') { e.preventDefault(); F.comanda(c); } });
  pe(rad, 'pointerdown', e => { if (e.target.closest('button,a')) return; if (F.stare() === 'pauza') return F.pauza(); if (F.stare() === 'intro') F.sari(); deget = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  pe(rad, 'pointermove', e => { if (deget?.id !== e.pointerId) return; const x = e.clientX - deget.x, y = e.clientY - deget.y; if (Math.hypot(x, y) < GLISARE) return; deget = null; F.comanda(Math.abs(x) > Math.abs(y) ? x > 0 ? 'dr' : 'st' : y > 0 ? 'jos' : 'sus'); });
  for (const ev of ['pointerup', 'pointercancel']) pe(window, ev, () => { deget = null; }); pe(document, 'visibilitychange', () => F.ascuns(document.hidden)); pe(window, 'pagehide', F.plecat); return () => opriri.abort();
}
