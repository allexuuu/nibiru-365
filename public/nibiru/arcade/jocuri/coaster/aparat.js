/* Ce poate telefonul sau calculatorul: cât detaliu se construiește și cu câți pixeli se desenează. */
export function aparat(grafica, usorPastrat) {
  const telefon = matchMedia('(pointer:coarse)').matches || (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 900);
  const usor = grafica === 'usoara' || usorPastrat, mic = telefon || usor;
  return {
    telefon, usor, mic,
    /* a doua valoare e pentru telefon */
    d: (mare, putin) => mic ? putin : mare,
    umbre: !mic, probe: usor ? 0 : mic ? 2 : 4, vedere: usor ? 420 : 560,
    puncte: Math.min(devicePixelRatio || 1, usor ? 1 : telefon ? grafica === 'inalta' ? 1.5 : 1.35 : grafica === 'inalta' ? 2 : 1.6),
    dosar: mic ? 'telefon/' : 'pc/',
  };
}
