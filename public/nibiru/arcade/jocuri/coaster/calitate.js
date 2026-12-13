/* Câți pixeli se desenează: coboară când cadrele vin greu, urcă înapoi o singură dată dacă telefonul și-a revenit. */
const CADRE = 70;
export function calitate(A, schimba) {
  const jos = A.mic ? .62 : .55, pas = A.mic ? .2 : .12; let k = 1, suma = 0, n = 0, dinainte = 0, kDinainte = 1, bune = 0, urcari = 1, gata = false;
  const pune = x => { k = x; schimba(A.puncte * k); };
  return {
    puncte: A.puncte, get k() { return k; },
    cadru(ms, stare) {
      if (gata || stare !== 'cursa' || document.hidden || ms > 95 || !(ms > 0)) return; suma += ms; if (++n < CADRE) return; const media = suma / n; suma = n = 0;
      /* mai puțini pixeli n-au ajutat: lentă e altă parte, deci claritatea se întoarce */
      if (dinainte) { const degeaba = media > dinainte * .93; dinainte = 0; if (degeaba) { gata = true; return pune(kDinainte); } }
      if (media > (A.mic ? 20 : 24) && k > jos) { dinainte = media; kDinainte = k; bune = 0; return pune(Math.max(jos, k - pas)); }
      if (k < 1 && media < 17.5 && ++bune > 7 && urcari-- > 0) { bune = 0; pune(Math.min(1, k + pas)); }
    },
  };
}
