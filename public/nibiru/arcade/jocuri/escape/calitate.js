/* Cât detaliu încape pe telefonul sau calculatorul acesta și câți pixeli se desenează. Se coboară singur când cadrele vin greu. */
import { eTelefon } from '../../nucleu/aparat.js';
export function aparat(grafica, usorPastrat) {
  const telefon = eTelefon(900), usor = grafica === 'usoara' || usorPastrat, inalt = grafica === 'inalta' && !usor, mic = telefon || usor, dpr = devicePixelRatio || 1;
  return { telefon, usor, mic, d: (mare, putin) => mic ? putin : mare, probe: usor ? 0 : telefon && !inalt ? 2 : 4, umbra: usor ? 768 : mic ? 1024 : 2048, umbraRara: mic, puncte: usor ? Math.min(dpr, 1) : telefon ? Math.min(dpr, inalt ? 1.5 : 1.3) : Math.min(2, Math.max(inalt ? 1.35 : 1, dpr)) };
}
/* Măsoară câte 60 de cadre. Dacă mai puțini pixeli nu ajută, vina e a procesorului și claritatea se întoarce. */
export class Pixeli {
  constructor(A, schimba) { this.A = A; this.schimba = schimba; this.k = 1; this.jos = A.mic ? .62 : .5; this.cadre = []; this.proba = null; this.gata = false; this.usureaza = null; }
  get puncte() { return this.A.puncte * this.k; }
  #pune(k) { this.k = k; this.schimba(this.puncte); }
  cadru(ms) {
    if (this.gata || ms <= 0 || ms > 100) return; this.cadre.push(ms); if (this.cadre.length < 60) return; const media = this.cadre.sort((a, b) => a - b).slice(6, 54).reduce((a, b) => a + b) / 48; this.cadre = [];
    if (this.proba) { const { media: veche, k } = this.proba; this.proba = null; if (media > veche * .94) { this.#pune(k); this.usureaza?.(); this.gata = true; return; } }
    if (media > 20.5 && this.k > this.jos) { this.proba = { media, k: this.k }; this.#pune(Math.max(this.jos, this.k * .84)); }
  }
}
