/* Comenzile: tastatura (astronautul din săgeți, festivalierul din A, D, W) și butoanele de pe ecran, care îl mișcă pe cel ales. */
import { GATA_ATINGEREA } from '../../nucleu/aparat.js';
const TASTE = { ArrowLeft: [0, 'stanga'], ArrowRight: [0, 'dreapta'], ArrowUp: [0, 'sus'], KeyA: [1, 'stanga'], KeyD: [1, 'dreapta'], KeyW: [1, 'sus'], ArrowDown: null, KeyS: null };
const gol = () => ({ stanga: false, dreapta: false, sus: false });
export class Comenzi {
  #taste = [gol(), gol()]; #degete = gol(); #iese = [gol(), gol()]; cine = 0;
  constructor({ activ, reia, inchide }) {
    this.asculta = [
      ['keydown', e => { if (e.target.closest?.('input, textarea, dialog')) return; const t = TASTE[e.code]; if (t !== undefined) { if (activ()) e.preventDefault(); if (t) this.#taste[t[0]][t[1]] = true; } if (e.code === 'KeyR' && activ() && !e.repeat && !e.ctrlKey && !e.metaKey) reia(); if (e.code === 'Escape') inchide(); }],
      ['keyup', e => { const t = TASTE[e.code]; if (t) this.#taste[t[0]][t[1]] = false; }], ['blur', () => this.elibereaza()],
    ]; for (const [n, f] of this.asculta) addEventListener(n, f);
  }
  /* Leagă un buton de pe ecran de o comandă. Degetul rămâne „lipit” de buton până îl ridici. */
  leaga(buton, ce, laApasare) {
    buton.addEventListener('pointerdown', e => { e.preventDefault(); laApasare(); this.#degete[ce] = true; try { buton.setPointerCapture(e.pointerId); } catch { /* degetul s-a ridicat deja */ } });
    for (const n of GATA_ATINGEREA) buton.addEventListener(n, () => { this.#degete[ce] = false; }); buton.addEventListener('contextmenu', e => e.preventDefault());
  }
  schimba() { this.cine ^= 1; this.#degete = gol(); }
  elibereaza() { this.#taste = [gol(), gol()]; this.#degete = gol(); }
  citeste() { for (const i of [0, 1]) for (const k in this.#degete) this.#iese[i][k] = this.#taste[i][k] || (i === this.cine && this.#degete[k]); return this.#iese; }
  opreste() { for (const [n, f] of this.asculta) removeEventListener(n, f); }
}
