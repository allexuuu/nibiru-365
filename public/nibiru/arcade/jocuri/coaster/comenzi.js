/* Degete și taste. Glisezi lateral ca să schimbi linia, în sus ca să sari, două atingeri rapide pornesc turbo. Întoarce funcția care le scoate. */
export function comenzi(ui, panza, F) {
  let d = null, ultima = 0; const jos = e => { d = { x: e.clientX, y: e.clientY }; const t = performance.now(); if (t - ultima < 260) F.turbo(); ultima = t; };
  const misca = e => { if (!d) return; const x = e.clientX - d.x, y = e.clientY - d.y; if (Math.abs(x) > 34 && Math.abs(x) > Math.abs(y)) { F.linie(Math.sign(x)); d = null; } else if (y < -40) { F.sare(); d = null; } }, sus = () => { d = null; };
  const TASTE = { ArrowLeft: () => F.linie(-1), KeyA: () => F.linie(-1), ArrowRight: () => F.linie(1), KeyD: () => F.linie(1), ArrowUp: F.sare, KeyW: F.sare, Space: F.turbo, KeyC: F.camera, KeyN: F.urmatoarea, KeyP: F.pauza, Escape: F.pauza };
  const tasta = e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const st = F.stare(); if (st === 'final' || st === 'incarca') return; if (ui.panou) { if (e.code === 'Escape') ui.deschide(''); return; }
    const pe = e.target.closest?.('button,a,input'); if (e.code === 'Enter') { if (st === 'meniu' && !pe) F.start(); return; } if (e.code === 'Space' && (st === 'meniu' || pe)) return;
    const f = TASTE[e.code]; if (!f) return; f(); if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  };
  const ascuns = () => document.hidden && F.ascuns(), plecat = () => { try { sessionStorage.removeItem('coaster-viu'); } catch { /* fără memorie de sesiune */ } };
  panza.addEventListener('pointerdown', jos); panza.addEventListener('pointermove', misca); addEventListener('pointerup', sus); addEventListener('pointercancel', sus); addEventListener('keydown', tasta); document.addEventListener('visibilitychange', ascuns); addEventListener('pagehide', plecat);
  return () => { removeEventListener('pointerup', sus); removeEventListener('pointercancel', sus); removeEventListener('keydown', tasta); document.removeEventListener('visibilitychange', ascuns); removeEventListener('pagehide', plecat); };
}
