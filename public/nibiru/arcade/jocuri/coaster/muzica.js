/* Muzica: piesele oficiale din playerul YouTube, beat-ul făcut de joc, melodiile alese din telefon sau liniște (ca să cânte aplicația ta de muzică).
   Dă și „bataia” (0–1) după care pulsează luminile. */
import { Videoclip, PIESE } from './videoclip.js';
const PAS = 60 / 140 / 4, BAS = [38, 38, 34, 36], ARPEGIU = [0, 7, 12, 15, 12, 7, 19, 14], nota = n => 440 * 2 ** ((n - 69) / 12), NUME = { beat: 'Beat original', liniste: 'Muzica din telefon' };
/* Melodiile alese rămân pe aparat, într-o bază de date a browserului. */
const raft = treaba => new Promise((da, nu) => { const c = indexedDB.open('coaster-muzica', 1); c.onupgradeneeded = () => c.result.createObjectStore('raft'); c.onerror = () => nu(c.error); c.onsuccess = () => { const q = treaba(c.result.transaction('raft', 'readwrite').objectStore('raft')); q.onsuccess = () => { da(q.result); c.result.close(); }; q.onerror = () => { nu(q.error); c.result.close(); }; }; });

export class Muzica {
  /* oficiale: 'singure' = pornesc fără să fie alese, 'alese' = doar la cerere, '' = nu se poate · ecran = locul playerului */
  constructor(S, sal, laSchimbare, { oficiale = '', ecran } = {}) { Object.assign(this, { S, sal, laSchimbare, oficiale, ecran, fel: 'beat', greseli: 0, lista: [], nr: 0, vrea: false, bataia: 0, pas: 0, urm: 0, ceas: 0, lovituri: [] }); }
  async incepe() {
    const ales = this.sal.muzica; if (ales === 'liniste') this.fel = 'liniste'; if (ales === 'oficial' ? this.oficiale : !ales && this.oficiale === 'singure') this.#player();
    if (this.sal.muzica === 'melodii') try { const l = await raft(r => r.get('lista')); if (Array.isArray(l) && l.length && !this.oprita) { this.lista = l.filter(x => x?.f instanceof Blob).map(x => ({ nume: String(x.nume), url: URL.createObjectURL(x.f) })); if (this.lista.length) this.fel = 'melodii'; } } catch { /* fără melodii salvate rămâne beat-ul */ }
    this.sesiune(); this.laSchimbare(this.titlu);
  }
  /* Pe iPhone: cu „liniște” muzica din altă aplicație nu se oprește. */
  sesiune() { try { navigator.audioSession.type = this.fel === 'liniste' ? 'ambient' : 'playback'; } catch { /* doar Safari nou are asta */ } }
  get titlu() { return this.fel === 'oficial' ? PIESE[this.nr].nume : this.fel === 'melodii' ? this.lista[this.nr % this.lista.length]?.nume ?? '' : NUME[this.fel]; }
  get multe() { return this.fel === 'oficial' || this.fel === 'melodii' && this.lista.length > 1; }
  alege(fel) { this.taci(); this.nr = 0; this.sal.muzica = fel; if (fel === 'oficial') this.#player(); else { this.fel = fel; this.#faraPlayer(); } this.sesiune(); if (this.vrea) this.porneste(); this.laSchimbare(this.titlu); }
  adauga(fisiere) {
    const f = [...fisiere].filter(x => x.type.startsWith('audio')); if (!f.length) return false; this.taci(); this.lista.forEach(x => URL.revokeObjectURL(x.url));
    const curat = f.map(x => ({ nume: x.name.replace(/\.\w+$/, ''), f: x })); this.lista = curat.map(x => ({ nume: x.nume, url: URL.createObjectURL(x.f) })); raft(r => r.put(curat.slice(0, 20), 'lista')).catch(() => {}); this.alege('melodii'); return true;
  }
  porneste() {
    this.vrea = true; const c = this.S.trezeste(); if (this.fel === 'oficial') this.clip.canta(PIESE[this.nr]); else if (this.fel === 'melodii') this.#melodie(c); else if (this.fel === 'beat' && !this.ceas) this.ceas = setInterval(() => this.#scrie(c), 50); this.laSchimbare(this.titlu);
  }
  pauza() { this.vrea = false; this.taci(); }
  taci() { clearInterval(this.ceas); this.ceas = 0; this.casetofon?.pause(); this.clip?.pauza(); }
  volum(v) { this.vol = Math.round(v * 100); this.clip?.tare(this.vol); }
  #player() {
    this.fel = 'oficial'; if (this.clip) return; const inBeat = () => { this.#faraPlayer(); this.fel = 'beat'; if (this.vrea) this.porneste(); this.laSchimbare(this.titlu); };
    this.clip = new Videoclip(this.ecran, { gata: () => { if (this.vrea) this.porneste(); }, sfarsit: () => { this.greseli = 0; this.urmatoarea(); }, piesaStricata: () => { if (++this.greseli >= PIESE.length) inBeat(); else this.urmatoarea(); }, cazut: inBeat }); this.clip.volum = this.vol ?? 70;
  }
  #faraPlayer() { this.clip?.opreste(); this.clip = null; }
  urmatoarea() { if (!this.multe) return; this.nr = (this.nr + 1) % (this.fel === 'oficial' ? PIESE : this.lista).length; if (this.vrea) this.porneste(); this.laSchimbare(this.titlu); }
  #melodie(c) {
    if (!this.casetofon) { const a = this.casetofon = new Audio(); a.onended = () => { if (this.multe) this.urmatoarea(); else { a.currentTime = 0; a.play().catch(() => {}); } }; a.onerror = () => { if (this.multe && this.vrea && this.stricate++ < this.lista.length) this.urmatoarea(); }; a.onplaying = () => { this.stricate = 0; }; this.stricate = 0; this.ureche = c.createAnalyser(); this.ureche.fftSize = 512; this.spectru = new Uint8Array(256); c.createMediaElementSource(a).connect(this.ureche).connect(this.S.muzica); }
    const { url } = this.lista[this.nr % this.lista.length]; if (this.urlAcum !== url) this.casetofon.src = this.urlAcum = url; this.casetofon.play().catch(() => {});
  }
  /* Scrie beat-ul cu puțin înainte să se audă: tobă pe 1, 8, 11, palme pe 9, fus, bas și un arpegiu care coboară. */
  #scrie(c) {
    if (c.state !== 'running') return; const { S } = this, unde = S.muzica, acum = c.currentTime; if (this.urm < acum) this.urm = acum + .05;
    for (; this.urm < acum + .18; this.urm += PAS, this.pas++) {
      const t = this.urm, loc = this.pas % 16, masura = Math.floor(this.pas / 16), bas = BAS[Math.floor(masura / 2) % 4];
      if (loc === 0 || loc === 7 || loc === 10) { S.ton('sine', nota(bas) * 2.2, t, .003, .75, loc ? .5 : .95, { spre: nota(bas) * (loc === 10 ? 1.5 : 1), unde }); S.ton('triangle', nota(bas) * 2, t, .003, .16, .5, { spre: nota(bas), unde }); if (!loc) this.lovituri.push([t, 1]); }
      if (loc === 8) { S.fas(t, .4, .16, 1500, { unde }); S.fas(t + .012, .25, .2, 2400, { unde }); this.lovituri.push([t, .8]); }
      S.fas(t, loc % 2 ? .05 : .1, .04, 8500, { unde }); if (masura % 4 === 3 && loc > 11) for (const k of [1, 2]) S.fas(t + PAS * k / 3, .07, .03, 9000, { unde });
      if (loc % 2 === 0) S.ton('triangle', nota(bas + 24 + ARPEGIU[this.pas / 2 % 8]), t, .01, .07, .42, { filtru: 1800, unde });
      if (loc === 0) for (const k of [0, 3, 7]) S.ton('sawtooth', nota(bas + 12 + k) * (1 + k * 7e-4), t, .5, .035, 1.5, { filtru: 520, unde });
    }
  }
  /* Cheamă-l o dată pe cadru. */
  asculta(dt) {
    this.bataia *= Math.exp(-dt * 5);
    if (this.fel === 'beat') { const t = this.S.ctx?.currentTime ?? 0; while (this.lovituri.length && this.lovituri[0][0] <= t) this.bataia = this.lovituri.shift()[1]; }
    else if (this.fel === 'oficial') { const b = this.clip.bataie(PIESE[this.nr].bpm); if (b >= 0 && b !== this.ultima) { this.ultima = b; this.bataia = Math.max(this.bataia, .85); } }
    else if (this.fel === 'melodii' && this.ureche && this.vrea) { this.ureche.getByteFrequencyData(this.spectru); let s = 0; for (let i = 1; i < 6; i++) s += this.spectru[i]; this.bataia = Math.max(this.bataia, Math.min(1, Math.max(0, s / 1275 - .55) * 2.2)); }
    return this.bataia;
  }
  opreste() { this.oprita = true; this.pauza(); this.#faraPlayer(); if (this.casetofon) { this.casetofon.onerror = this.casetofon.onended = null; this.casetofon.removeAttribute('src'); this.casetofon.load(); this.ureche.disconnect(); } this.lista.forEach(x => URL.revokeObjectURL(x.url)); try { navigator.audioSession.type = 'auto'; } catch { /* doar Safari nou */ } }
}
