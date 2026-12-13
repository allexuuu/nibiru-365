/* Ce ține minte jocul între ture: bani, garaj, vopsele, misiuni. Tot ce se citește e verificat. */
import { GARAJ, VOPSELE, MISIUNI } from './date.js';
import { unul } from './nuante.js';

const intreg = (v, min, max, altfel = min) => Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : altfel;
export function facSalvare(gazda) {
  const s = gazda.salvat, niv = s.garaj && typeof s.garaj === 'object' ? s.garaj : {};
  s.bani = intreg(s.bani, 0, 1e9); s.record = Math.max(intreg(s.record, 0, 1e9), gazda.record); s.facute = intreg(s.facute, 0, 1e6); s.garaj = Object.fromEntries(GARAJ.map(g => [g.id, intreg(niv[g.id], 0, g.pret.length)]));
  s.vopsele = [...new Set([0, ...(Array.isArray(s.vopsele) ? s.vopsele : []).filter(i => Number.isInteger(i) && VOPSELE[i])])]; s.vopsea = s.vopsele.includes(s.vopsea) ? s.vopsea : 0; s.muzica = ['piesa', 'beat', 'fisiere', 'afara'].includes(s.muzica) ? s.muzica : 'piesa';
  const buna = m => m && Object.hasOwn(MISIUNI, m.fel) && m.tinta > 0 ? { fel: m.fel, tinta: intreg(m.tinta, 1, 1e6), acum: intreg(m.acum, 0, 1e6), premiu: intreg(m.premiu, 0, 40000), gata: m.gata === true } : null;
  s.misiuni = (Array.isArray(s.misiuni) ? s.misiuni : []).slice(0, 3).map(buna);

  function alta(i) { const nivel = Math.min(12, Math.floor(s.facute / 4) + (Math.random() * 2 | 0)), folosite = s.misiuni.map(m => m?.fel), fel = unul(Object.keys(MISIUNI).filter(f => !folosite.includes(f))); s.misiuni[i] = { fel, tinta: MISIUNI[fel].tinta(nivel), acum: 0, premiu: 2000 + nivel * 1500, gata: false }; }
  for (let i = 0; i < 3; i++) if (!s.misiuni[i]) alta(i);
  return {
    s, tine: () => gazda.tine(), nivel: id => s.garaj[id],
    /* multiplicatorul câștigat pentru totdeauna: +1 la fiecare trei misiuni */
    get mereu() { return 1 + Math.floor(s.facute / 3); },
    cheltuie(n) { if (s.bani < n) return false; s.bani -= n; gazda.tine(); return true; },
    turaNoua() { s.misiuni.forEach((m, i) => m.gata ? alta(i) : MISIUNI[m.fel].tura && (m.acum = 0)); gazda.tine(); },
    /* Întoarce misiunea dacă tocmai s-a terminat. maxim = se ține cea mai bună valoare, nu suma. */
    inainteaza(fel, cat, maxim) {
      for (const m of s.misiuni) if (m.fel === fel && !m.gata) { m.acum = maxim ? Math.max(m.acum, cat) : m.acum + cat; if (m.acum >= m.tinta) { m.acum = m.tinta; m.gata = true; s.bani += m.premiu; s.facute++; gazda.tine(); return m; } }
      return null;
    },
  };
}
