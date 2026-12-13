/* Playerul oficial YouTube, în varianta fără cookie-uri. Nu încarcă niciun program din afară: pagina lui stă închisă în cadrul ei
   și primește comenzi prin mesaje. Rămâne vizibil cât cântă, cum cer regulile YouTube. Se încarcă doar când e ales. */
export const PIESE = [['6ONRf7h3Mdk', 'SICKO MODE', 155], ['B9synWjqBn8', 'FE!N', 148], ['Dst9gZkq1a8', 'goosebumps', 130], ['2a8PgqWrc_4', 'STARGAZING', 150], ['tfSS1e3kYeo', 'HIGHEST IN THE ROOM', 153], ['_EyZUTDAH0U', 'BUTTERFLY EFFECT', 141], ['KnZ8h3MRuYg', 'Antidote', 131], ['BuNBLjJzRoo', '90210', 120]].map(([cod, nume, bpm]) => ({ cod, nume, bpm }));
const CASA = 'https://www.youtube-nocookie.com', RABDARE = 12000, CANTA = 1, GATA = 0;

export class Videoclip {
  /* F: { gata(), sfarsit(), piesaStricata(), cazut() } */
  constructor(loc, F) {
    Object.assign(this, { F, pregatit: false, stare: -1, secunde: 0, citit: 0, cod: PIESE[0].cod, volum: 70 }); const q = new URLSearchParams({ enablejsapi: 1, playsinline: 1, rel: 0, controls: 1, disablekb: 1, fs: 0, origin: location.origin });
    const c = this.cadru = document.createElement('iframe'); Object.assign(c, { src: `${CASA}/embed/${this.cod}?${q}`, title: 'Player YouTube', allow: 'autoplay; encrypted-media', referrerPolicy: 'strict-origin-when-cross-origin', tabIndex: -1 });
    this.aude = e => { if (e.origin === CASA && e.source === c.contentWindow) this.#mesaj(e.data); }; addEventListener('message', this.aude);
    c.onload = () => { clearInterval(this.striga); this.striga = setInterval(() => this.#trimite({ event: 'listening' }), 300); };
    this.ceas = setTimeout(() => { if (!this.pregatit) F.cazut(); }, RABDARE); loc.replaceChildren(c);
  }
  #trimite(m) { this.cadru.contentWindow?.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...m }), CASA); }
  #spune(func, ...args) { if (this.pregatit) this.#trimite({ event: 'command', func, args }); }
  #mesaj(text) {
    let m; try { m = JSON.parse(text); } catch { return; } if (!m || typeof m !== 'object') return;
    if (!this.pregatit && (m.event === 'onReady' || m.event === 'initialDelivery')) { this.pregatit = true; clearInterval(this.striga); clearTimeout(this.ceas); for (const e of ['onStateChange', 'onError']) this.#spune('addEventListener', e); this.tare(this.volum); this.F.gata(); }
    if (m.event === 'onError') this.F.piesaStricata();
    const i = m.info && typeof m.info === 'object' ? m.info : m.event === 'onStateChange' ? { playerState: m.info } : null; if (!i) return;
    if (Number.isFinite(i.currentTime)) { this.secunde = i.currentTime; this.citit = performance.now(); }
    if (Number.isInteger(i.playerState) && i.playerState !== this.stare) { this.stare = i.playerState; this.citit = performance.now(); if (this.stare === GATA) this.F.sfarsit(); }
  }
  canta(piesa) { if (this.cod === piesa.cod) this.#spune('playVideo'); else { this.cod = piesa.cod; this.secunde = 0; this.#spune('loadVideoById', piesa.cod); } }
  pauza() { this.#spune('pauseVideo'); }
  tare(v) { this.volum = v; this.#spune('setVolume', v); }
  /* A câta bătaie a piesei este acum; -1 cât nu cântă. */
  bataie(bpm) { return this.stare === CANTA ? Math.floor((this.secunde + (performance.now() - this.citit) / 1000) * bpm / 120) : -1; }
  opreste() { clearInterval(this.striga); clearTimeout(this.ceas); removeEventListener('message', this.aude); this.cadru.remove(); }
}
