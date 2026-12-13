/* Recunoaște răspunsul scris de jucător: fără diacritice, cu greșeli mici, cu articol sau la plural. Tot aici se alege setul zilei. */
import { INTREBARI } from './intrebari.js';

export const curat = t => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 60);
const GOALE = new Set('un o unu una niste al a ai ale lui la in cu de pe si cea cel mai e este sunt sa se imi isi ca din pentru mea meu ta tau sau ar as'.split(' '));
/* Câte litere trebuie schimbate, adăugate sau scoase; se oprește după „max”. */
function distanta(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let rand = Array.from({ length: b.length + 1 }, (_, i) => i), inainte = null;
  for (let i = 1; i <= a.length; i++) {
    const nou = [i]; for (let k = 1; k <= b.length; k++) {
      nou[k] = Math.min(rand[k] + 1, nou[k - 1] + 1, rand[k - 1] + (a[i - 1] !== b[k - 1]));
      if (i > 1 && k > 1 && a[i - 1] === b[k - 2] && a[i - 2] === b[k - 1]) nou[k] = Math.min(nou[k], inainte[k - 2] + 1);
    }
    inainte = rand; rand = nou;
  }
  return rand[b.length];
}
const ingaduit = n => n < 5 ? 0 : n < 9 ? 1 : 2;
const pregatit = new Map();
const forme = q => { if (!pregatit.has(q)) pregatit.set(q, q.raspunsuri.map(r => ({ r, feluri: r.feluri.map(f => ({ tot: f.trim().endsWith('*'), text: curat(f) })) }))); return pregatit.get(q); };

/* Întoarce răspunsul din listă ({ nume, treapta }) sau null. Câștigă potrivirea cea mai exactă, apoi cea mai lungă. */
export function cauta(q, scris) {
  const s = curat(scris); if (!s) return null;
  const vorbe = s.split(' ').filter(v => !GOALE.has(v)); let bun = null, nota = 0;
  const propune = (r, n) => { if (n > nota) { nota = n; bun = r; } };
  for (const { r, feluri } of forme(q)) for (const { tot, text } of feluri) {
    if (s === text) propune(r, 1000 + text.length);
    else if (text.includes(' ')) { const unde = ` ${s}`.indexOf(' ' + text); if (unde >= 0) propune(r, 800 - unde + text.length); else if (distanta(s, text, ingaduit(text.length)) <= ingaduit(text.length)) propune(r, 200 + text.length); }
    else if (text.length > 2 && vorbe.some(v => v === text || tot && v.startsWith(text))) propune(r, 600 - 30 * vorbe.findIndex(v => v === text || tot && v.startsWith(text)) + text.length + (vorbe.includes(text) ? 5 : 0)); // primul cuvânt spus contează
    else {
      const max = ingaduit(text.length); if (!max) continue;
      const d = Math.min(distanta(s, text, max), ...vorbe.map(v => distanta(tot ? v.slice(0, text.length) : v, text, max)));
      if (d <= max) propune(r, 200 + text.length - d * 20);
    }
  }
  return bun;
}

export const ziua = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);
/* Amestecă lista la fel pentru toată lumea, după un număr. */
function amestec(lista, samanta) {
  const l = [...lista]; let s = samanta >>> 0 || 1;
  for (let i = l.length - 1; i > 0; i--) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; const k = (s >>> 0) % (i + 1); [l[i], l[k]] = [l[k], l[i]]; }
  return l;
}
/* Cele 7 întrebări ale zilei: la fel pentru toți cei de aceeași vârstă, fără repetare până se termină toată lista. */
export const SAPTE = 7;
export function setulZilei(z, lista = INTREBARI) { const n = Math.floor(lista.length / SAPTE), runda = Math.floor(z / n), loc = z % n; return amestec(lista, runda * 7919 + 13).slice(loc * SAPTE, loc * SAPTE + SAPTE); }
export const setLiber = (lista = INTREBARI) => amestec(lista, Math.floor(Math.random() * 2 ** 31)).slice(0, SAPTE);
