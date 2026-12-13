/* Un panou de pariu. Stări: 'liber' | 'pus' (înainte de lansare) | 'asteapta' (intră în runda viitoare) | 'zboara'. */
import { h, numar, limita } from '../../nucleu/dom.js';
import { fise, fisa } from './fise.js';
const MIN = 10, MAX = 1000, pas = s => s < 100 ? 10 : s < 500 ? 50 : 100, zec = x => x.toFixed(2).replace('.', ','), intreg = v => limita(Math.round(+v || 0), MIN, MAX);
const schimba = (e, t) => { if (e.textContent !== t) e.textContent = t; };
export class Pariu {
  /* salvat: { suma, auto, la }; J: { ia, da, inAsteptare, multiplicator, tine, incasat, refuzat, atins } */
  constructor(salvat, J) {
    this.J = J; this.s = salvat; salvat.suma = intreg(salvat.suma); salvat.la = limita(+salvat.la || 2, 1.01, 1000); salvat.auto = !!salvat.auto; Object.assign(this, { stare: 'liber', miza: 0, repeta: false, vechi: '', ultima: 0, atinsLa: -1e4 });
    const comut = (text, f) => h('button.ra-comut', { onclick: f }, h('i'), text), iesi = e => e.key === 'Enter' && e.target.blur();
    this.suma = h('input', { inputmode: 'numeric', 'aria-label': 'Suma pariată', value: salvat.suma, onchange: e => this.pune(e.target.value), onkeydown: iesi });
    this.sumaC = h('div.ra-suma', h('div.ra-pas', h('button', { 'aria-label': 'Mai puțin', onclick: () => this.pune(salvat.suma - pas(salvat.suma - 1)) }, '−'), this.suma, h('button', { 'aria-label': 'Mai mult', onclick: () => this.pune(salvat.suma + pas(salvat.suma)) }, '+')), h('div.ra-rapid', [50, 100, 250, 500].map(v => h('button', { onclick: () => this.pune(v) }, v))));
    this.t1 = h('span'); this.t2 = h('small'); this.t4 = h('span'); this.t3 = h('b', fisa(), this.t4);
    /* La încasare contează zecimea de secundă: merge la atingere. Restul merg la clic, ca să nu pariezi din greșeală când derulezi. */
    this.buton = h('button.ra-buton', { onpointerdown: e => { if (this.stare === 'zboara' && !e.button) { this.atinsLa = performance.now(); this.apasa(); } }, onclick: () => { if (performance.now() - this.atinsLa > 800) this.apasa(); } }, this.t1, this.t2, this.t3);
    this.bRep = comut('Pariu automat', () => { this.repeta = !this.repeta; if (this.repeta && this.stare === 'liber' && J.inAsteptare()) this.plaseaza(); this.arata(); }); this.bAuto = comut('Încasare automată', () => { salvat.auto = !salvat.auto; J.tine(); this.arata(); });
    this.la = h('input', { inputmode: 'decimal', 'aria-label': 'Încasează automat la', value: zec(salvat.la), onkeydown: iesi, onchange: e => { salvat.la = limita(Math.round((parseFloat(e.target.value.replace(',', '.')) || 2) * 100) / 100, 1.01, 1000); e.target.value = zec(salvat.la); J.tine(); } });
    this.el = h('div.ra-pariu', this.sumaC, this.buton, h('div.ra-auto', this.bRep, this.bAuto, h('label.ra-la', this.la, h('span', 'x'))));
  }
  pune(v) { if (this.stare !== 'liber') return; this.s.suma = intreg(v); this.suma.value = this.s.suma; this.J.tine(); this.arata(); }
  plaseaza() { if (!this.J.ia(this.s.suma)) { this.repeta = false; this.buton.classList.remove('nu'); this.buton.getBoundingClientRect(); this.buton.classList.add('nu'); this.J.refuzat(MIN); return; } this.miza = this.s.suma; this.stare = 'pus'; }
  incaseaza(x) { const bani = Math.floor(this.miza * x), miza = this.miza; this.elibereaza(); this.J.incasat(miza, x, bani); }
  elibereaza() { this.stare = 'liber'; this.miza = 0; }
  inapoi() { if (this.stare === 'pus') { this.J.da(this.miza); this.elibereaza(); } }
  apasa() {
    this.J.atins(); if (this.stare === 'zboara') { if (this.J.inZbor()) this.incaseaza(this.J.multiplicator()); } else if (this.stare === 'pus') this.inapoi(); else if (this.stare === 'asteapta') this.stare = 'liber'; else if (this.J.inAsteptare()) this.plaseaza(); else this.stare = 'asteapta'; this.arata();
  }
  rundaNoua() { if (this.stare === 'asteapta' || (this.repeta && this.stare === 'liber')) { this.stare = 'liber'; this.plaseaza(); } this.arata(); }
  /* Butonul păstrează mereu aceleași trei elemente: dacă s-ar reface în zbor, atingerea ar cădea pe ceva ce dispare. */
  arata() {
    const { stare, s } = this, text = { liber: ['PARIAZĂ', this.J.inAsteptare() ? fise(s.suma) : 'la zborul următor'], pus: ['ANULEAZĂ', fise(this.miza)], asteapta: ['ANULEAZĂ', 'intră la zborul următor'], zboara: ['ÎNCASEAZĂ', ''] }[stare], cheie = [stare, text[1], this.repeta, s.auto].join();
    if (cheie !== this.vechi) { this.vechi = cheie; schimba(this.t1, text[0]); schimba(this.t2, text[1]); this.t2.hidden = !text[1]; this.el.className = 'ra-pariu ra-' + stare;   // cu „ra-”, fiindcă ecrane.css are și el .pus, .asteapta, .nou
       for (const e of this.sumaC.querySelectorAll('button,input')) e.disabled = stare !== 'liber'; this.bRep.setAttribute('aria-pressed', this.repeta); this.bAuto.setAttribute('aria-pressed', s.auto); }
    const viu = stare === 'zboara', t = performance.now(); if (viu && t - this.ultima < 80) return; this.ultima = t; this.t3.hidden = !viu; schimba(this.t4, viu ? numar(Math.floor(this.miza * this.J.multiplicator())) : '');
  }
}
