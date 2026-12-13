/* Ce poate telefonul sau calculatorul și treptele de calitate: jocul coboară singur o treaptă când cadrele vin greu. */
import { eTelefon } from '../../nucleu/aparat.js';
const TELEFON = [
  { puncte: 1, oglinda: 512, oglindaLa: 2, umbraLa: 3, oameniLa: 2, colturi: 1 },
  { puncte: .85, oglinda: 448, oglindaLa: 2, umbraLa: 4, oameniLa: 2, colturi: 1 },
  { puncte: .74, oglinda: 384, oglindaLa: 3, umbraLa: 6, oameniLa: 3, colturi: 0 },
  { puncte: .62, oglinda: 256, oglindaLa: 4, umbraLa: 12, oameniLa: 4, colturi: 0 },
  { puncte: .5, oglinda: 192, oglindaLa: 6, umbraLa: 20, oameniLa: 6, colturi: 0 },
];
const CALCULATOR = [
  { puncte: 1, oglinda: 1024, oglindaLa: 1, umbraLa: 1, oameniLa: 1, colturi: 1 },
  { puncte: .85, oglinda: 768, oglindaLa: 2, umbraLa: 2, oameniLa: 1, colturi: 1 },
  { puncte: .7, oglinda: 512, oglindaLa: 2, umbraLa: 3, oameniLa: 2, colturi: 1 },
  { puncte: .55, oglinda: 384, oglindaLa: 3, umbraLa: 6, oameniLa: 3, colturi: 0 },
];
const FEREASTRA = 60;

export function aparat(grafica, usorPastrat) {
  const telefon = eTelefon(900);
  const usor = grafica === 'usoara' || usorPastrat, mic = telefon || usor, ecran = devicePixelRatio || 1;
  return {
    telefon, usor, mic, dosar: mic ? 'telefon/' : 'pc/', d: (mare, putin) => mic ? putin : mare,
    probe: usor ? 0 : mic ? 2 : 4, umbra: mic ? 1536 : 3072, lupa: mic ? 768 : 2048, stropi: mic ? .85 : 1,
    puncte: usor ? Math.min(1, ecran) : telefon ? Math.min(ecran, 1.5) : Math.min(2, grafica === 'inalta' ? Math.max(1.5, ecran) : Math.max(1.25, ecran)),
    trepte: mic ? TELEFON : CALCULATOR, inceput: usor ? 2 : 0,
  };
}

/* Urmărește timpul dintre cadre și alege treapta. Dacă o treaptă mai joasă n-a ajutat deloc, se întoarce la cea dinainte și nu mai încearcă. */
export function regulator(A, laSchimbare) {
  let i = A.inceput, n = 0, suma = 0, inainte = 0, bune = 0, urcari = 1, gata = false;
  const pune = k => { i = k; n = suma = 0; laSchimbare(A.trepte[i]); };
  return {
    get treapta() { return A.trepte[i]; }, get nr() { return i; }, pune,
    cadru(ms) {
      if (gata || document.hidden || ms <= 0 || ms > 250) return; suma += ms; if (++n < FEREASTRA) return;
      const media = suma / n; n = suma = 0;
      if (inainte) { const degeaba = media > inainte * .95; inainte = 0; if (degeaba && media < 30) { gata = true; return pune(i - 1); } }
      if (media > 20.5 && i < A.trepte.length - 1) { inainte = media; bune = 0; return pune(i + (media > 40 && i < A.trepte.length - 2 ? 2 : 1)); }
      if (i > A.inceput && media < 17.4 && ++bune > 8 && urcari-- > 0) { bune = 0; pune(i - 1); }
    },
  };
}
