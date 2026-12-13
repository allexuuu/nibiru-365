/* Regulile tablei de Planetuțe, fără desen (se pot testa singure). Locul unei piese = rand * N + coloana.
   Piesa: { k: planeta 0–5 sau −1 la gaura neagră, sp: '' | 'rand' | 'col' | 'bomba' | 'gaura' }
   4 la rând = rachetă · L sau T = bombă · 5 la rând = gaură neagră */
export const N = 8;
const zar = n => Math.floor(Math.random() * n), bun = (r, c) => r >= 0 && r < N && c >= 0 && c < N;
export const loc = (r, c) => r * N + c, rc = i => [Math.floor(i / N), i % N];
export const vecine = (a, b) => { const [r, c] = rc(a), [x, y] = rc(b); return Math.abs(r - x) + Math.abs(c - y) === 1; };
let numarator = 0;
const piesa = k => ({ k, sp: '', id: ++numarator, x: 0, y: 0, vy: 0, turtit: 0, sare: 0, mers: null });

export class Tabla {
  constructor(feluri) { this.feluri = feluri; this.nou(); }
  k(r, c) { return bun(r, c) ? this.p[loc(r, c)]?.k ?? -2 : -2; }
  nou() {
    do {
      this.p = [];
      for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
        let k; do k = zar(this.feluri); while ((this.k(r, c - 1) === k && this.k(r, c - 2) === k) || (this.k(r - 1, c) === k && this.k(r - 2, c) === k));
        this.p.push(Object.assign(piesa(k), { x: c, y: r - N - 1.5 - c * .35 }));
      }
    } while (!this.mutare());
  }
  schimba(a, b) { [this.p[a], this.p[b]] = [this.p[b], this.p[a]]; }
  /* Este locul acesta într-un șir de 3? */
  inSir(i) {
    const [r, c] = rc(i), k = this.k(r, c); if (k < 0) return false;
    return [[0, 1], [1, 0]].some(([dr, dc]) => { let n = 1; for (const s of [-1, 1]) for (let q = 1; this.k(r + dr * q * s, c + dc * q * s) === k; q++) n++; return n > 2; });
  }
  /* O mutare bună, pentru indiciu; null = tabla e blocată. */
  mutare() {
    for (let i = 0; i < N * N; i++) for (const j of [i % N < N - 1 ? i + 1 : -1, i + N]) {
      const a = this.p[i], b = j >= 0 && this.p[j]; if (!a || !b) continue; if (a.sp === 'gaura' || b.sp === 'gaura' || (a.sp && b.sp)) return [i, j];
      this.schimba(i, j); const da = this.inSir(i) || this.inSir(j); this.schimba(i, j); if (da) return [i, j];
    }
    return null;
  }
  /* Grupurile de cel puțin 3; șirurile care se încrucișează devin unul singur. */
  grupuri() {
    const g = [];
    for (const [dr, dc] of [[0, 1], [1, 0]]) for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const k = this.k(r, c); if (k < 0 || this.k(r - dr, c - dc) === k) continue; const l = []; for (let q = 0; this.k(r + dr * q, c + dc * q) === k; q++) l.push(loc(r + dr * q, c + dc * q)); if (l.length < 3) continue;
      const nou = { k, l: new Set(l), max: l.length, culcat: !!dc, drept: !!dr };
      for (let i = g.length; i--;) if (l.some(x => g[i].l.has(x))) { const v = g.splice(i, 1)[0]; v.l.forEach(x => nou.l.add(x)); nou.max = Math.max(nou.max, v.max); nou.culcat ||= v.culcat; nou.drept ||= v.drept; }
      g.push(nou);
    }
    return g.map(x => ({ ...x, l: [...x.l] }));
  }
  /* Piesa specială născută de un grup și locul ei. */
  special(g, preferat = []) {
    const sp = g.max >= 5 ? 'gaura' : g.culcat && g.drept ? 'bomba' : g.max === 4 ? (g.culcat ? 'rand' : 'col') : ''; if (!sp) return null;
    const liber = g.l.filter(i => !this.p[i].sp), i = liber.find(x => preferat.includes(x)) ?? liber[liber.length >> 1]; return i == null ? null : { i, sp };
  }
  rand = r => r >= 0 && r < N ? Array.from({ length: N }, (_, c) => loc(r, c)) : [];
  coloana = c => c >= 0 && c < N ? Array.from({ length: N }, (_, r) => loc(r, c)) : [];
  patrat(i, m) { const [r, c] = rc(i), l = []; for (let a = r - m; a <= r + m; a++) for (let b = c - m; b <= c + m; b++) if (bun(a, b)) l.push(loc(a, b)); return l; }
  cuFelul(k) { return this.p.flatMap((x, i) => x && x.k === k ? [i] : []); }
  /* Ce atinge o piesă specială când explodează. */
  atinse(i) {
    const { sp } = this.p[i], [r, c] = rc(i); if (sp === 'rand') return this.rand(r); if (sp === 'col') return this.coloana(c); if (sp === 'bomba') return this.patrat(i, 1);
    if (sp === 'gaura') { const n = Array(6).fill(0); for (const x of this.p) if (x && x.k >= 0) n[x.k]++; return this.cuFelul(n.indexOf(Math.max(...n))); } return [];
  }
  /* Piesele cad, iar de sus vin altele. */
  cade() {
    for (let c = 0; c < N; c++) {
      let jos = N - 1; for (let r = N - 1; r >= 0; r--) { const x = this.p[loc(r, c)]; if (!x) continue; if (jos !== r) { this.p[loc(jos, c)] = x; this.p[loc(r, c)] = null; } jos--; }
      for (let r = jos; r >= 0; r--) this.p[loc(r, c)] = Object.assign(piesa(zar(this.feluri)), { x: c, y: r - jos - 1.4 });
    }
  }
  amesteca() {
    for (let t = 0; t < 400; t++) {
      for (let i = N * N - 1; i > 0; i--) this.schimba(i, zar(i + 1)); if (t > 150) for (const x of this.p) if (!x.sp) x.k = zar(this.feluri);
      if (!this.grupuri().length && this.mutare()) return;
    }
    this.nou();
  }
}

/* Nivelurile: din ce în ce mai greu, dar fiecare se poate trece. La fiecare al 3-lea, după 9, apar 6 planete. */
export function nivelul(n) {
  const feluri = n >= 9 && n % 3 === 0 ? 6 : 5, mutari = n === 1 ? 15 : 18 + n % 3 * 2 + (n % 7 ? 0 : 4), ritm = feluri === 5 ? 1.4 : .75, cere = new Map(), suta = x => Math.round(x / 100) * 100;
  if (n === 1) return { n, feluri, mutari, cere, praguri: [1500, 2600, 3900] };
  const a = n % feluri; cere.set(a, Math.round(ritm * mutari * Math.min(1.05, .5 + n * .02)));
  if (n >= 6) { let b = (n * 3 + 1) % feluri; if (b === a) b = (b + 1) % feluri; cere.set(b, Math.round(ritm * mutari * Math.min(.9, .35 + n * .016))); }
  const baza = mutari * (feluri === 5 ? 300 : 200); return { n, feluri, mutari, cere, praguri: [.6, 1.1, 1.6].map(x => suta(baza * x)) };
}
