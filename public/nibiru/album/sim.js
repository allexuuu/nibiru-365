// Simularea jocului. Același fișier rulează pe telefon și pe server, deci scorul iese la fel în ambele locuri.
// Pas fix de 10 ms, numere întregi, sămânță de la server. Fără ceas, fără Math.random, fără virgulă.
export const PAS_MS = 10, BENZI = 3, SCUT = 4, MAX_APASARI = 1200;
export const INTRARE = 150, COADA = 90;                 // pașii de dinaintea primei piese și de după ultima
const DEVREME = 3, TARZIU = 6, LOVIRE = 5, IMUN = 60;   // cât e deschisă nota, cât lovește satelitul, pauza după lovitură
const RITM = 12, DECALAJ = 2;                           // fereastra de ritm și întârzierea ecranului
export const PRAGURI = [10, 25, 45];                    // serie → ×2, ×3, ×4
export const PUNCTE = { nota: 10, curata: 100, final: 200 };
export const MINIM_ATINGERI = 10;                        // sub atât, partida nu intră în clasament: telefonul lăsat pe masă nu joacă
export const inmultitor = serie => 1 + (serie >= PRAGURI[0]) + (serie >= PRAGURI[1]) + (serie >= PRAGURI[2]);

/* ---------- harta: aceleași note, la aceleași momente, pentru toată lumea ----------
   ritm: câte 16 semne pe măsură. x notă · X notă cu satelit alături · s satelit · S doi sateliți · . pauză */
export function harta(piese) {
  const H = { piese: [], ev: [], total: 0, note: 0 }; let p = INTRARE;
  piese.forEach((x, i) => {
    const bpm = x.bpm | 0, masuri = x.ritm.length, start = p, la = k => start + Math.floor((k * 3000 + bpm) / (2 * bpm)); // o șaisprezecime = 1500/bpm pași
    let note = 0;
    for (let m = 0; m < masuri; m++) for (let k = 0; k < 16; k++) {
      const c = x.ritm[m][k], t = la(m * 16 + k);
      if (c === 'x' || c === 'X') { H.ev.push({ t, tip: 0, cati: 0, piesa: i, k: m * 16 + k }); note++; }
      if (c === 'X' || c === 's' || c === 'S') H.ev.push({ t, tip: 1, cati: c === 'S' ? 2 : 1, piesa: i, k: m * 16 + k });
    }
    p = la(masuri * 16); H.piese.push({ start, stop: p, bpm, masuri, note }); H.note += note;
  });
  H.total = p + COADA; return H;
}
// scorul unei partide perfecte: fiecare notă la timp și pe ritm, toate piesele fără greșeală
export function maximul(H) { let s = PUNCTE.final + H.piese.length * PUNCTE.curata; for (let n = 1; n <= H.note; n++) s += (PUNCTE.nota + 5) * inmultitor(n); return s; }

/* ---------- benzile: singurul lucru hotărât de sămânță ---------- */
export function zarul(s) { let a = s >>> 0; return n => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }; }
export function aseaza(H, samanta) {
  const zar = zarul(samanta), O = [], note = []; let b = 1, la = -1000, tot = 0, prima = true;
  for (const e of H.ev) if (!e.tip) {
    const pauza = e.t - la;
    if (pauza > 20) { // notele foarte dese stau pe aceeași bandă, ca să le poți bate
      let n = pauza < 34 ? (b === 1 ? zar(3) : 1 - (zar(3) === 0) * (1 - b)) : zar(BENZI); // la viteză, doar banda vecină
      if (prima) { n = zar(2) * 2; prima = false; } // prima notă nu vine niciodată pe banda ta: abia atunci înveți că trebuie să atingi
      if (n === b && ++tot >= 2) n = (b + 1 + zar(2)) % 3, pauza < 34 && b !== 1 && (n = 1);
      if (n !== b) tot = 0; b = n;
    }
    la = e.t; note.push({ t: e.t, b });
  }
  let i = 0;
  for (const e of H.ev) {
    if (!e.tip) { O.push({ t: e.t, tip: 0, b: note[i].b, piesa: e.piesa, k: e.k, stare: 0, ritm: 0 }); i++; continue; }
    const inainte = note[Math.max(0, i - 1)], dupa = note[Math.min(i, note.length - 1)], libere = [0, 1, 2].filter(x => !note.some(n => n.b === x && n.t - e.t < 24 && e.t - n.t < 24));
    const pune = x => O.push({ t: e.t, tip: 1, b: x, piesa: e.piesa, k: e.k, stare: 0, ritm: 0 });
    if (e.cati === 2) libere.filter(x => x !== dupa.b || libere.length < 2).slice(0, 2).forEach(pune);
    else if (libere.length) pune(libere.includes(inainte.b) && zar(3) ? inainte.b : libere[zar(libere.length)]); // de obicei chiar în fața ta
  }
  return O;
}

/* ---------- partida ---------- */
// apăsarea se ține ca un singur număr: pas × 3 + bandă
export const pune = (pas, banda) => pas * BENZI + banda;
export class Partida {
  constructor(H, samanta, { semne = false } = {}) {
    this.H = H; this.O = aseaza(H, samanta); this.ev = semne ? [] : null;
    this.pas = 0; this.banda = 1; this.serie = 0; this.serieMax = 0; this.scor = 0; this.scut = SCUT; this.piesa = 0; this.i = 0; this.imun = -1;
    this.prinse = 0; this.ratate = 0; this.peRitm = 0; this.lovituri = 0; this.curate = 0; this.curata = true; this.lovita = false; this.gata = false; this.terminat = false;
    this.atins = [-1000, -1000, -1000]; this.asteapta = []; this.nApasari = 0; this.abateri = new Array(2 * RITM + 1).fill(0); this.nD = 0;
  }
  semn(tip, o, n) { if (this.ev) this.ev.push({ tip, o, n }); }
  get ori() { return inmultitor(this.serie); }
  // apăsarea de la pasul p se aplică înaintea pasului p
  apasa(p, b) {
    this.pana(p); if (this.gata || this.nApasari >= MAX_APASARI) return false;
    this.nApasari++; this.banda = b;
    const j = this.asteapta.findIndex(o => o.b === b && Math.abs(p - o.t - DECALAJ) <= RITM);
    if (j >= 0) { const o = this.asteapta[j]; this.asteapta.splice(j, 1); this.inRitm(o, p); } else this.atins[b] = p;
    return true;
  }
  inRitm(o, p) {
    const d = p - o.t - DECALAJ, a = Math.abs(d), q = a <= 2 ? 5 : a <= 4 ? 4 : a <= 6 ? 3 : a <= 9 ? 2 : 1;
    this.abateri[d + RITM]++; this.nD++; o.ritm = q; o.pct = q * this.ori; if (q >= 4) this.peRitm++; this.scor += q * this.ori; this.semn('ritm', o, q);
  }
  pana(p) { while (this.pas < p && !this.gata) this.unPas(); }
  unPas() {
    const t = this.pas, H = this.H, O = this.O;
    if (this.piesa + 1 < H.piese.length && t === H.piese[this.piesa + 1].start) { this.incheiePiesa(); this.piesa++; if (!this.lovita && this.scut < SCUT) { this.scut++; this.semn('scut', null, this.scut); } this.lovita = false; this.semn('piesa', null, this.piesa); } // un scut înapoi doar după o piesă fără lovituri
    while (this.i < O.length && O[this.i].stare && O[this.i].t + RITM < t) this.i++;
    for (let i = this.i; i < O.length && O[i].t - LOVIRE <= t; i++) {
      const o = O[i]; if (o.stare) continue;
      if (!o.tip) {
        if (t >= o.t - DEVREME && this.banda === o.b) {
          o.stare = 1; this.prinse++; this.serie++; if (this.serie > this.serieMax) this.serieMax = this.serie; this.scor += PUNCTE.nota * this.ori; this.semn('prins', o, PUNCTE.nota * this.ori);
          const p = this.atins[o.b]; if (Math.abs(p - o.t - DECALAJ) <= RITM) { this.atins[o.b] = -1000; this.inRitm(o, p); } else this.asteapta.push(o);
        } else if (t > o.t + TARZIU) { o.stare = 2; this.ratate++; this.curata = false; const era = this.serie; this.serie = 0; this.semn('ratat', o, era); }
      } else if (this.banda === o.b && t >= this.imun) {
        o.stare = 2; this.lovituri++; this.curata = false; this.lovita = true; this.serie = 0; this.scut--; this.imun = t + IMUN; this.semn('lovit', o, this.scut);
        if (!this.scut) { this.gata = true; this.pas++; this.semn('sfarsit', null, 0); return; }
      } else if (t > o.t + LOVIRE) o.stare = 3;
    }
    if (this.asteapta.length && this.asteapta[0].t + DECALAJ + RITM < t) this.asteapta.shift();
    this.pas++;
    if (this.pas >= H.total) { this.incheiePiesa(); this.scor += PUNCTE.final; this.gata = this.terminat = true; this.semn('sfarsit', null, 1); }
  }
  incheiePiesa() { if (this.curata) { this.curate++; this.scor += PUNCTE.curata; this.semn('curata', null, this.piesa); } this.curata = true; }
  // o mână de om bate când mai devreme, când mai târziu; dacă patru din cinci atingeri cad în aceiași 30 ms, un om se uită la partidă. E un indiciu, nu o dovadă: un robot care greșește intenționat puțin nu se vede aici
  get preaPrecis() { let m = 0; const A = this.abateri; for (let i = 1; i < A.length - 1; i++) m = Math.max(m, A[i - 1] + A[i] + A[i + 1]); return this.nD >= 40 && m * 5 >= this.nD * 4; }
  // cât de departe de mijloc cad atingerile, în medie
  get abatereMs() { let s = 0; this.abateri.forEach((n, i) => (s += n * Math.abs(i - RITM))); return this.nD ? Math.round(s * PAS_MS / this.nD) : 0; }
  rezultat() {
    const { scor, piesa, terminat, prinse, ratate, peRitm, lovituri, serieMax, curate, pas } = this;
    return { scor, piesa, terminat, prinse, ratate, peRitm, lovituri, serieMax, curate, pas, note: this.H.note, atingeri: this.nApasari, abatereMs: this.abatereMs, preaPrecis: this.preaPrecis };
  }
}

/* ---------- serverul rejoacă partida din apăsări ---------- */
export function rejoaca(H, samanta, apasari, pas) {
  const P = new Partida(H, samanta);
  for (const a of apasari) P.apasa(Math.floor(a / BENZI), a % BENZI);
  P.pana(pas); return P.rezultat();
}
