/* Degetul, mouse-ul și tastele. Tragi ca să te muți, atingi scurt pentru BOOST; pe calculator astronautul merge după mouse. */
import { limita } from '../../nucleu/dom.js';

const STANGA = new Set(['ArrowLeft', 'KeyA']), DREAPTA = new Set(['ArrowRight', 'KeyD']), SUS = new Set(['Space', 'ArrowUp', 'KeyW', 'Enter']);

export function faComenzile(panza, loc, j) {
  const { z, m } = j, s = { stanga: false, dreapta: false, deget: null, x: 0, drum: 0, t: 0 };
  /* Când jocul e întors pe lat în CSS, lungul ecranului real devine latul jocului. */
  const peLat = e => { const r = loc.getBoundingClientRect(); return j.intors() ? e.clientY - r.top : e.clientX - r.left; }, misca = () => z.faza === 'zbor' || z.faza === 'decolare', tinta = x => { z.tinta = limita(x, -m.jumatate, m.jumatate); }, lume = pixeli => pixeli / m.L * m.inalt * m.aspect;
  const deget = {
    pointerdown(e) {
      if (!misca()) return; e.preventDefault(); if (e.pointerType === 'mouse' || s.deget !== null) { j.zbor.boost(); return; }
      Object.assign(s, { deget: e.pointerId, x: peLat(e), drum: 0, t: performance.now() }); z.tinta ??= z.x; try { panza.setPointerCapture(e.pointerId); } catch { /* degetul s-a ridicat deja */ }
    },
    pointermove(e) {
      if (!misca()) return; if (e.pointerType === 'mouse') { tinta(lume(peLat(e) - m.L / 2) + z.camX); return; } if (e.pointerId !== s.deget) return;
      const x = peLat(e), d = x - s.x; s.x = x; s.drum += Math.abs(d); tinta((z.tinta ?? z.x) + lume(d) * 1.55); j.ecrane.aTras();
    },
    pointerup(e) { if (e.pointerId !== s.deget) return; s.deget = null; if (s.drum < 12 && performance.now() - s.t < 260) j.zbor.boost(); },
    pointercancel(e) { if (e.pointerId === s.deget) s.deget = null; },
  };
  const geam = {
    keydown(e) {
      const c = e.code; if (STANGA.has(c)) { s.stanga = true; z.tinta = null; return; } if (DREAPTA.has(c)) { s.dreapta = true; z.tinta = null; return; } if (e.repeat) return;
      if (SUS.has(c)) { if (c === 'Enter' && e.target.closest?.('button, a')) return; e.preventDefault(); j.inainte(c === 'Enter'); } else if (c === 'KeyP' || c === 'Escape') j.pauza(); else if (c === 'KeyM') j.sunetul();
    },
    keyup(e) { if (STANGA.has(e.code)) s.stanga = false; if (DREAPTA.has(e.code)) s.dreapta = false; },
    blur() { s.stanga = s.dreapta = false; },
  };
  const meniu = e => e.preventDefault(); for (const k in deget) panza.addEventListener(k, deget[k]); for (const k in geam) addEventListener(k, geam[k]); loc.addEventListener('contextmenu', meniu);
  return { directie: () => (s.dreapta ? 1 : 0) - (s.stanga ? 1 : 0), uita() { s.deget = null; }, opreste() { for (const k in geam) removeEventListener(k, geam[k]); } };
}
