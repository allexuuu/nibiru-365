// Starea publică, trimisă tuturor deodată: un singur JSON, cel mult 4 trimiteri pe secundă
// bătaia deasă îi arată telefonului că fluxul e viu; dacă tace 6 secunde, cere singur starea
const PAUZA = 250, BATAIE = 2500, MAX = 3000;

// sub 18 ani sau fără vârstă: nimic de la sponsor
const faraMarca = c => c && { ...c, titlu: '', slogan: '', sponsor: '', misiune: '', premiu: '', planPloaie: '', stoc: 0, ramase: 0, puncte: 0, reclama: false, inainte: null, schimbari: [], motiv: '', conditie: '', lectie: null };

export class Flux {
  constructor(joc, extra) { this.joc = joc; this.extra = extra; this.clienti = new Set(); this.v = -1; this.ultima = 0; this.t = null; this.trimiteri = 0; this.puls = setInterval(() => this.trimite(), BATAIE); this.puls.unref(); joc.laSchimbare = () => this.schimbat(); }
  // `acum` se pune la trimitere, altfel ceasul de pe telefoane ar merge strâmb
  text(marca = false) {
    if (this.v !== this.joc.versiune) {
      this.v = this.joc.versiune; const s = { ...this.joc.stare(), ...this.extra() };
      this.cu = JSON.stringify(s).slice(1); this.fara = JSON.stringify({ ...s, campanie: faraMarca(s.campanie), aprobata: faraMarca(s.aprobata), lucreaza: null }).slice(1);
    }
    return `{"ok":true,"acum":${this.joc.acum()},${marca ? this.cu : this.fara}`;
  }
  schimbat() { if (!this.t && this.clienti.size) { this.t = setTimeout(() => { this.t = null; this.trimite(); }, Math.max(15, PAUZA - (Date.now() - this.ultima))); this.t.unref(); } }
  trimite() {
    this.ultima = Date.now(); if (!this.clienti.size) return; this.trimiteri++;
    const cu = Buffer.from(`data: ${this.text(true)}\n\n`), fara = Buffer.from(`data: ${this.text(false)}\n\n`);
    for (const c of this.clienti) { if (c.res.writableLength > 300_000) { c.res.destroy(); continue; } c.res.write(c.marca ? cu : fara); } // telefon blocat: se reconectează singur
  }
  adauga(req, res, marca) {
    if (this.clienti.size >= MAX) return false;
    res.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-cache, no-transform', connection: 'keep-alive', 'x-accel-buffering': 'no', 'x-content-type-options': 'nosniff' });
    req.socket.setNoDelay(true); const c = { res, marca }; this.clienti.add(c); res.on('close', () => this.clienti.delete(c)); res.on('error', () => this.clienti.delete(c));
    res.write(`retry: 2000\n\ndata: ${this.text(marca)}\n\n`); return true;
  }
  inchide() { clearInterval(this.puls); clearTimeout(this.t); for (const c of this.clienti) c.res.end(); }
}
