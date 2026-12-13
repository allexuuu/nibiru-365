/* Tot ce se ține minte pe telefon. O singură cheie, verificată la citire: date stricate sau umblate nu dărâmă aplicația. */
import { curataNume, limita } from './dom.js';

const CHEIE = 'nibiru.1';
const intreg = (v, implicit, min = 0, max = 1e12) => Number.isFinite(v) ? Math.floor(limita(v, min, max)) : implicit;
const pozaBuna = (v, max) => typeof v === 'string' && v.length < max && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : '';
const harta = (v, f) => Object.fromEntries(Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {})
  .filter(([k]) => /^[\w:-]{1,60}$/.test(k) && k !== '__proto__').slice(0, 400).map(([k, x]) => [k, f(x)]));
const lista = (v, f, max) => (Array.isArray(v) ? v : []).slice(-max).map(f).filter(Boolean);

function verifica(b = {}) {
  const p = b.profil ?? {};
  return {
    profil: {
      nume: curataNume(p.nume) || 'Explorator ' + Math.floor(1000 + Math.random() * 9000),
      an: intreg(p.an, 0, 0, 2100), gen: ['fata', 'baiat'].includes(p.gen) ? p.gen : '', cap: /^(poza|astro|pc-[a-z0-9-]{1,16})$/.test(p.cap) ? p.cap : 'astro',
      poza: pozaBuna(p.poza, 2e5), pozaMare: pozaBuna(p.pozaMare, 8e5),
      gata: p.gata === true,
    },
    stardust: intreg(b.stardust, 1500), castigat: intreg(b.castigat, 1500), runde: intreg(b.runde, 0),
    recorduri: harta(b.recorduri, v => intreg(v, 0)),
    misiuni: harta(b.misiuni, v => intreg(v, 0)), luate: harta(b.luate, v => v === true || (typeof v === 'string' ? v.slice(0, 40) : false)),
    zi: { data: String(b.zi?.data ?? '').slice(0, 10), progres: harta(b.zi?.progres, v => intreg(v, 0)), luate: harta(b.zi?.luate, v => v === true), roata: intreg(b.zi?.roata, 0) },
    pariuri: lista(b.pariuri, x => x && { piata: String(x.piata).slice(0, 40), alegere: String(x.alegere).slice(0, 20), miza: intreg(x.miza, 0, 0, 1000), cota: limita(+x.cota || 1, 1, 20), stare: ['activ', 'castigat', 'pierdut'].includes(x.stare) ? x.stare : 'activ' }, 100),
    insigne: lista(b.insigne, x => typeof x === 'string' && x.slice(0, 40), 60),
    premii: lista(b.premii, x => x && { nume: String(x.nume).slice(0, 80), cod: String(x.cod ?? '').slice(0, 30), data: String(x.data).slice(0, 10) }, 100),
    abtibilduri: harta(b.abtibilduri, v => intreg(v, 0)),
    bilete: intreg(b.bilete, 0), saptamana: { id: String(b.saptamana?.id ?? '').slice(0, 8), scoruri: harta(b.saptamana?.scoruri, v => intreg(v, 0)), loc: harta(b.saptamana?.loc, v => intreg(v, 9, 1, 9)) }, jocuri: b.jocuri && typeof b.jocuri === 'object' ? b.jocuri : {},
    setari: { sunet: b.setari?.sunet !== false, muzica: b.setari?.muzica !== false, vibratii: b.setari?.vibratii !== false, alerte: b.setari?.alerte !== false, lume: b.setari?.lume === 'beach' ? 'beach' : 'nibiru', grafica: ['auto', 'usoara', 'inalta'].includes(b.setari?.grafica) ? b.setari.grafica : 'auto' },
  };
}

function citeste() { try { return verifica(JSON.parse(localStorage.getItem(CHEIE)) ?? {}); } catch { return verifica(); } }

export const stare = citeste();
let ceas = 0;
const ascultatori = new Set();
export function salveaza() {
  for (const f of ascultatori) f(stare);
  if (!ceas) ceas = setTimeout(scrieAcum, 250);
}
function scrieAcum() {
  clearTimeout(ceas); ceas = 0;
  try { localStorage.setItem(CHEIE, JSON.stringify(stare)); } catch { /* memoria paginii e plină sau blocată: jocul merge mai departe */ }
}
addEventListener('pagehide', scrieAcum);
addEventListener('visibilitychange', () => document.hidden && scrieAcum());
export const laSchimbare = f => (ascultatori.add(f), () => ascultatori.delete(f));
export function sterge() { try { localStorage.removeItem(CHEIE); } catch { /* nimic de șters */ } Object.assign(stare, verifica()); salveaza(); }
export const azi = () => new Date().toLocaleDateString('sv-SE');
export const varsta = () => stare.profil.an ? new Date().getFullYear() - stare.profil.an : 0;
/* Știm doar anul, deci la limită alegem varianta precaută. */
export const eCopil = () => varsta() > 0 && varsta() <= 14;
export const eMajor = () => varsta() > 18;
