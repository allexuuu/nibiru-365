/* Păcănelele Cosmice: doar la 18 ani, pe fise de joacă (nu se cumpără, nu se schimbă, nu devin puncte). O învârtire costă o fisă câștigată din joc. Premiul se trage întâi, apoi rolele se opresc pe el. */
import { h, pune, icoana, numar } from '../../nucleu/dom.js';
import { trage } from '../../nucleu/economie.js';
import { nota, sunet, suflu, vibreaza } from '../../nucleu/sunet.js';
import { SEMNE } from './desen.js';
/* sansa = procente; arata = cele trei semne din tabelul de pe aparat */
const PREMII = [
  { sansa: 2, fel: 'jackpot', fise: 10, text: 'JACKPOT! +10 fise', arata: [7, 7, 7], scurt: '10 fise' }, { sansa: 12, fel: 'planete', fise: 2, text: '3 planetuțe la fel! +2 fise', arata: [0, 0, 0], scurt: '2 fise' },
  { sansa: 6, fel: 'rachete', ajutor: { racheta: 2 }, text: '3 rachete! +2 ajutoare Rachetă', arata: [6, 6, 6], scurt: '2 Rachete' }, { sansa: 4, fel: 'gauri', ajutor: { ciocan: 1, racheta: 1, amesteca: 1, mutari: 1 }, text: '3 găuri negre! +1 din fiecare ajutor', arata: [8, 8, 8], scurt: 'toate ajutoarele' },
  { sansa: 30, fel: 'doua', fise: 1, text: '2 la fel! Primești fisa înapoi.', arata: [3, 3], scurt: 'fisa înapoi' }, { sansa: 46, fel: 'nimic' },
];
const zar = n => Math.floor(Math.random() * n), altul = (...nu) => { let x; do x = zar(9); while (nu.includes(x)); return x; };
function semnele(fel) {
  if (fel === 'jackpot') return [7, 7, 7]; if (fel === 'rachete') return [6, 6, 6]; if (fel === 'gauri') return [8, 8, 8]; if (fel === 'planete') return Array(3).fill(zar(6));
  const a = zar(9); if (fel === 'doua') { const l = [a, a, a]; l[zar(3)] = altul(a); return l; } const b = altul(a); return [a, b, altul(a, b)];
}
export function aparat({ cont, castiga, inchide, anunta, ploaie }) {
  const img = s => h('img', { src: SEMNE[s], alt: '' }), benzi = [0, 1, 2].map(() => h('div.pl-banda')), arata = [0, 1, 2].map(i => [zar(9), i, zar(9)]);
  const fise = h('b', '0'), mesaj = h('div.pl-mesaj', { 'aria-live': 'polite' }, 'Trage de manetă!'), role = h('div.pl-role', benzi.map(b => h('div.pl-rola', b)), h('div.pl-linie')), maneta = h('button.pl-maneta', { 'aria-label': 'Învârte', onclick: invarte }, h('i'), h('b'));
  const pune3 = (b, l) => { b.style.transition = 'none'; b.style.transform = 'translateY(0)'; pune(b, l.map(img)); }; benzi.forEach((b, i) => pune3(b, arata[i]));
  const becuri = []; for (let i = 0; i <= 10; i++) becuri.push([i * 10, 0], [i * 10, 100]); for (let i = 1; i < 10; i++) becuri.push([0, i * 10], [100, i * 10]);
  const cutie = h('div.pl-aparat', h('div.pl-becuri', becuri.map(([x, y]) => h('i', { stil: { left: x + '%', top: y + '%' } }))),
    h('div.pl-sus2', h('button.pl-ic', { 'aria-label': 'Înapoi la joc', onclick: inchide }, icoana('inapoi')), h('h2', 'PĂCĂNELE', h('em', 'COSMICE')), h('span.pl-chip', 'Fise ', fise)), mesaj, h('div.pl-corp', role, maneta),
    h('button.pl-mare.pl-invarte', { onclick: invarte }, 'ÎNVÂRTE ', h('small', '1 fisă')),
    h('div.pl-plati', PREMII.filter(p => p.arata).map(p => h('div', p.arata.map(img), h('b', p.scurt), h('small', p.sansa + '%'))), h('span', 'Atât de des iese fiecare premiu. La 46% din învârtiri nu iese nimic.', h('br'), '„3 planetuțe la fel” = oricare planetuță, de 3 ori.')),
    h('p.pl-mic', 'O stea din joc înseamnă o fisă, iar în fiecare zi ai încă 3. Sunt fise de joacă: nu se cumpără, nu se schimbă în bani și nu devin puncte Nibiru.'));
  const el = h('div.pl-pagina.sus', cutie); let merge = false;
  const GOL = 'Câștigi fise jucând niveluri.';
  function improspateaza() { fise.textContent = cont.fise; if (!merge) mesaj.textContent = cont.fise ? 'Trage de manetă!' : GOL; }
  async function invarte() {
    if (merge) return; if (cont.fise <= 0) { anunta('Nu mai ai fise. Joacă un nivel ca să câștigi! ⭐'); mesaj.textContent = GOL; return; }
    merge = true; cont.fise--; castiga({}); fise.textContent = cont.fise; cutie.classList.add('merge'); role.classList.remove('castig'); mesaj.classList.remove('mare'); mesaj.textContent = 'Se învârte...';
    maneta.classList.add('tras'); nota(300, .2, { tip: 'sawtooth', vol: .12, spre: 120 }); suflu(.15, { frec: 900 }); setTimeout(() => maneta.classList.remove('tras'), 450);
    const p = PREMII[trage(PREMII)], final = semnele(p.fel), inalt = benzi[0].firstChild.getBoundingClientRect().height, tic = setInterval(() => sunet.tic(), 75);
    await Promise.all(benzi.map((b, i) => new Promise(gata => {
      const l = [...arata[i], ...Array.from({ length: 16 + i * 7 }, () => zar(9))], oprit = [zar(9), final[i], zar(9)], d = 1.2 + i / 2; l.push(...oprit); pune3(b, l); b.getBoundingClientRect();
      b.style.transition = `transform ${d}s cubic-bezier(.2,.65,.25,1.06)`; b.style.transform = `translateY(${-(l.length - 3) * inalt}px)`; setTimeout(() => { nota(180, .1, { tip: 'square', vol: .15, spre: 100 }); vibreaza(15); arata[i] = oprit; pune3(b, oprit); gata(); }, d * 1000 + 40);
    })));
    clearInterval(tic); cutie.classList.remove('merge'); merge = false; if (p.fel === 'nimic') { mesaj.textContent = 'Nimic de data asta. Mai încearcă!'; return nota(300, .15); }
    role.classList.add('castig'); mesaj.textContent = p.text; castiga(p); fise.textContent = cont.fise; if (p.fise) { for (let i = 0; i < Math.min(8, 2 + p.fise); i++) setTimeout(() => sunet.moneda(i), i * 80); ploaie(4 + p.fise * 3, '🪙'); } else ploaie(10, '🚀');
    if (p.fel === 'jackpot') { mesaj.classList.add('mare'); sunet.castig(); vibreaza(120); ploaie(60, '⭐'); } else sunet.bine();
  }
  return { el, improspateaza };
}
