/* Pozele care pot fi înlocuite din Setări → Imagini reale. Cele încărcate rămân doar pe telefon, în IndexedDB. */
import { anunta } from './evenimente.js';
import { panzaGoala } from './pete2d.js';
const I = '/nibiru/arcade/comun/imagini/', artist = (id, nume) => ({ id, nume, sfat: 'Foto oficială', cale: I + `artisti/${id}.webp` });
export const LOCURI = [{ id: 'astro', nume: 'Astronautul NIBIRU', sfat: 'PNG fără fundal, ideal', cale: I + 'astronaut.webp' }, artist('selly', 'Selly')];
const mele = new Map();
export const pozaLa = id => mele.get(id)?.url ?? LOCURI.find(l => l.id === id)?.cale;
export const eAMea = id => mele.has(id);
let baza;
const deschide = () => baza ??= new Promise((da, nu) => { const c = indexedDB.open('nibiru-poze', 1); c.onupgradeneeded = () => c.result.createObjectStore('p'); c.onsuccess = () => da(c.result); c.onerror = () => nu(c.error); });
const cu = async (mod, f) => { const b = await deschide(); return new Promise((da, nu) => { const t = b.transaction('p', mod), r = f(t.objectStore('p')); t.oncomplete = () => da(r.result); t.onerror = () => nu(t.error); }); };
const tine = (id, blob) => { URL.revokeObjectURL(mele.get(id)?.url); mele.set(id, { url: URL.createObjectURL(blob) }); };
/* Redesenează poza la cel mult „max” pixeli: scade mărimea și îi scoate datele ascunse (loc, telefon). */
export async function micsoreaza(fisier, max = 900, tip = 'image/webp') {
  if (!fisier?.type.startsWith('image/') || fisier.size > 25e6) throw new Error('Alege o poză mai mică de 25 MB.');
  let im; try { im = await createImageBitmap(fisier, { imageOrientation: 'from-image' }); } catch { throw new Error('Fișierul ăsta nu e o poză.'); }
  const micsorare = Math.max(1, im.width / max, im.height / max), c = panzaGoala(im.width / micsorare, im.height / micsorare);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); im.close();
  return new Promise(da => c.toBlob(da, tip, .86));
}
export async function puneMea(id, fisier) { const b = await micsoreaza(fisier); tine(id, b); try { await cu('readwrite', s => s.put(b, id)); } catch { /* rămâne doar până se închide pagina */ } anunta('poze'); }
export async function scoateMea(id) { URL.revokeObjectURL(mele.get(id)?.url); mele.delete(id); try { await cu('readwrite', s => s.delete(id)); } catch { /* nu era salvată */ } anunta('poze'); }
export async function incarcaPoze() { try { const b = await deschide(); await new Promise((da, nu) => { const t = b.transaction('p'), c = t.objectStore('p').openCursor(); c.onsuccess = () => { const r = c.result; if (r) { if (r.value instanceof Blob && LOCURI.some(l => l.id === r.key)) tine(r.key, r.value); r.continue(); } }; t.oncomplete = da; t.onerror = nu; }); } catch { /* fără IndexedDB rămân pozele incluse */ } }
export const stergePoze = () => { mele.clear(); try { baza?.then(b => b.close()); indexedDB.deleteDatabase('nibiru-poze'); baza = null; } catch { /* nimic */ } };
