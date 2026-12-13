/* Tot ce e scris pe ecran: încărcarea, meniul, magazinul, lecția, cifrele din timpul zborului, pauza și finalul. Nu știe nimic despre reguli: primește ce să arate și anunță ce s-a apăsat. */
import { h, svg, pune, numar, limita, alege } from '../../nucleu/dom.js';
import { butonSunet } from '../../nucleu/buton-sunet.js';
import { ZONE, IMBUNATATIRI, PRETURI, INCURCA, AJUTA, FINALURI, NOVA, NUME_ETICHETE } from './date.js';

const desen = (...copii) => svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, ...copii), cale = (d, alt = {}) => svg('path', { d, ...alt });
const trasat = { fill: 'none', stroke: 'currentColor', 'stroke-width': 2 };
const repeta = (el, clasa) => { clasa = 'sk--' + clasa; el.classList.remove(clasa); void el.offsetWidth; el.classList.add(clasa); };
const puncte = (cate, pline) => Array.from({ length: cate }, (_, i) => h(i < pline ? 'i.sk--plin' : 'i'));

export function faEcranele(gazda, { telefon, actiuni }) {
  const apasa = f => () => { actiuni.apasat(); f(); };
  const buton = (clasa, text, f, alt = {}) => h('button.' + clasa, { onclick: apasa(f), ...alt }, text);
  const iesire = (clasa, copil) => h('a.' + clasa, { href: '#/jocuri', 'aria-label': 'Înapoi la jocuri' }, copil);

  /* --- cifrele din zbor --- */
  const metri = h('b', '0'), drum = h('i'), nova = h('i'), novaBara = h('div.sk-nova', nova), stele = h('b', '0'), becuri = h('div.sk-becuri');
  const boost = h('button.sk-boost', { 'aria-label': 'Boost', onpointerdown: e => { e.preventDefault(); e.stopPropagation(); actiuni.boost(); } }, h('span', 'BOOST'), becuri);
  const indiciu = h('div.sk-indiciu'), anuntT = h('b'), anuntX = h('span'), anunt = h('div.sk-anunt', { role: 'status' }, anuntT, anuntX);
  const lectieP = h('u'), lectieT = h('b'), lectieX = h('span'), lectie = h('div.sk-lectie', lectieP, lectieT, lectieX, buton('sk-sari', 'Sari peste', () => actiuni.sariLectia()));
  const zbor = h('div.sk-zbor',
    h('div.sk-sus', h('div.sk-st', buton('sk-ic', desen(cale('M7 5h3.4v14H7zM13.6 5H17v14h-3.4z')), () => actiuni.pauza(), { 'aria-label': 'Pauză' }), butonSunet('sk-ic', () => actiuni.sunet())),
      h('div.sk-metri', metri, h('small', 'm'), h('div.sk-drum', drum), novaBara), h('div.sk-stele', '★ ', stele)),
    boost, indiciu, anunt, lectie);

  /* --- încărcare și meniu --- */
  const titlu = () => h('h1.sk-titlu', 'ASTRO', h('em', 'SKY')), bara = h('i');
  const incarc = h('div.sk-pg.sk-incarc', titlu(), h('div.sk-bara', bara), h('span', 'Se pregătește lansarea'));
  const solduri = [h('b', '0'), h('b', '0')], bulina = () => h('i.sk-bulina', { hidden: true }), buline = [bulina(), bulina()], record = h('p.sk-record'), latText = h('span', 'Pe lat');
  const lat = h('button.sk-lat-b', { onclick: apasa(() => actiuni.lat()), hidden: !telefon }, desen(svg('rect', { x: 2.5, y: 7, width: 19, height: 10, rx: 2.2, ...trasat })), latText);
  const magazinB = i => h('button.sk-sec', { onclick: apasa(() => { magazin(); rad.classList.add('sk--magazin'); }) }, 'Îmbunătățiri', buline[i]);
  const meniu = h('div.sk-pg.sk-meniu', h('div.sk-cap', iesire('sk-ic', desen(cale('M14.5 5.5L8 12l6.5 6.5', { ...trasat, 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }))), lat, h('span.sk-chip', '★ ', solduri[0])), titlu(), record,
    h('div.sk-jos', buton('sk-go', 'DECOLEAZĂ', () => actiuni.porneste()), h('div.sk-rand', magazinB(0), buton('sk-sec', 'Cum se joacă', () => actiuni.lectie()))));

  /* --- magazinul --- */
  const randuri = IMBUNATATIRI.map(u => {
    const nivel = h('u'), pret = h('strong'), el = h('button.sk-up', { onclick: () => { if (actiuni.cumpara(u.id)) magazin(); } }, h('em', u.semn), h('span', h('b', u.nume), h('small', u.text), nivel), pret);
    return { id: u.id, el, pune(n, sold) { const p = PRETURI[n]; pune(nivel, puncte(PRETURI.length, n)); pret.textContent = p === undefined ? 'MAXIM' : '★ ' + numar(p); el.classList.toggle('sk--maxim', p === undefined); el.classList.toggle('sk--poate', p <= sold); } };
  });
  const shop = h('div.sk-pg.sk-magazin', h('div.sk-card', h('header', h('h2', 'Îmbunătățiri'), h('span.sk-chip', '★ ', solduri[1])), h('div.sk-lista', randuri.map(r => r.el)), buton('sk-go.sk--mic', 'GATA', () => rad.classList.remove('sk--magazin'))));
  function bani() { const { stele: s, up } = gazda.salvat, poate = IMBUNATATIRI.some(u => PRETURI[up[u.id]] <= s); for (const b of solduri) b.textContent = numar(s); for (const b of buline) b.hidden = !poate; const r = actiuni.record(); record.textContent = r ? `Recordul tău: ${numar(r)} m` : 'Cât de sus ajungi?'; }
  function magazin() { const { stele: s, up } = gazda.salvat; for (const r of randuri) r.pune(up[r.id], s); bani(); }

  /* --- cartonașul cu pericole, pauza, finalul --- */
  const cartela = ([poza, nume, text]) => h('div.sk-ti', h('img', { src: `${gazda.baza}m/${poza}.webp`, alt: '' }), h('b', nume), h('small', text));
  const reguli = h('div.sk-pg.sk-reguli', h('div.sk-card.sk--lat', h('section.sk--rau', h('h2', 'Te încurcă'), h('p', 'Au cerc roșu. Dacă le lovești, ', h('b', 'pierzi înălțime'), ' și stele.'), h('div.sk-tis', INCURCA.map(cartela))), h('section', h('h2', 'Te ajută'), h('div.sk-tis', AJUTA.map(cartela))), buton('sk-go.sk--mic', 'AM ÎNȚELES', () => actiuni.inteles())));
  const pauza = h('div.sk-pg.sk-pauza', h('h2', 'Pauză'), buton('sk-go', 'CONTINUĂ', () => actiuni.pauza()), buton('sk-sec', 'Meniu', () => actiuni.meniu()));
  const f = { titlu: h('h3'), metri: h('b', '0'), zona: h('b'), stele: h('dd'), record: h('dd') };
  const final = h('div.sk-pg.sk-final', h('div.sk-card', f.titlu, h('div.sk-mare', f.metri, h('small', 'm')), h('p', 'Zona: ', f.zona), h('dl', h('div', h('dt', 'Stele'), f.stele), h('div', h('dt', 'Record'), f.record)), buton('sk-go', 'ÎNCĂ O DATĂ', () => actiuni.porneste()), h('div.sk-rand', magazinB(1), buton('sk-sec', 'Meniu', () => actiuni.meniu()), h('a.sk-sec', { href: '#/jocuri' }, 'Jocuri'))));

  const fulger = h('div.sk-fulger'), rad = h('div.sk.sk--incarca', fulger, zbor, incarc, meniu, shop, reguli, pauza, final); gazda.scena.append(rad);

  /* Scrie în pagină doar ce s-a schimbat față de cadrul dinainte. */
  const vechi = {}, daca = (cheie, v, f) => { if (vechi[cheie] !== v) { vechi[cheie] = v; f(v); } };
  const etichete = []; let aTras = 0; const ceasuri = new Set(), peste = (ms, f) => { const id = setTimeout(() => { ceasuri.delete(id); f(); }, ms); ceasuri.add(id); };
  const e = {
    rad, boostEl: boost,
    progres(p) { bara.style.width = p * 100 + '%'; },
    arata(...stari) { rad.className = ['sk', ...stari.map(s => 'sk--' + s), ...rad.classList.contains('sk--intors') ? ['sk--intors'] : []].join(' '); },
    cu(stare, da) { rad.classList.toggle('sk--' + stare, da); }, are: stare => rad.classList.contains('sk--' + stare),
    bani,
    peLat(da) { rad.classList.toggle('sk--intors', da); lat.classList.toggle('sk--pornit', da); latText.textContent = da ? 'Pe înalt' : 'Pe lat'; },
    cifre(z) {
      daca('m', Math.max(0, z.varf * 10 | 0), v => { metri.textContent = numar(v); }); const z0 = ZONE[z.zona].de, z1 = ZONE[z.zona + 1]?.de;
      daca('d', z1 ? limita((z.varf - z0) / (z1 - z0) * 100, 0, 100) | 0 : 100, v => { drum.style.width = v + '%'; }); daca('s', z.stele, v => { stele.textContent = v; });
      daca('b', z.boosturi * 100 + z.rezervor, () => { pune(becuri, puncte(z.rezervor, z.boosturi)); boost.classList.toggle('sk--gol', !z.boosturi); });
      daca('n', Math.round((z.nova > 0 ? z.nova / NOVA.secunde : z.sarituriNova / NOVA.sarituri) * 50), v => { nova.style.transform = `scaleX(${v / 50})`; }); daca('f', z.nova > 0, v => novaBara.classList.toggle('sk--fierbinte', v));
    },
    fulger(c, tarie) { daca('l', Math.round(tarie * 20) / 20, v => { fulger.style.opacity = v; fulger.style.color = `rgb(${c.r * 255},${c.g * 255},${c.b * 255})`; }); },
    faraBoost() { repeta(becuri, 'nu'); }, boostPrins() { repeta(boost, 'prins'); },
    indiciu(text) { if (text) indiciu.textContent = text; indiciu.classList.toggle('sk--da', !!text); },
    primulIndiciu(arata) { aTras = 0; e.indiciu(arata ? telefon ? 'Trage cu degetul stânga–dreapta' : 'Mouse sau săgeți: te miști · Click sau Space: BOOST' : ''); if (!telefon) peste(6500, () => e.indiciu('')); },
    /* După prima tragere, indiciul trece la boost, apoi dispare. */
    aTras() { if (aTras++ || !indiciu.classList.contains('sk--da')) return; indiciu.textContent = 'Atinge scurt: BOOST. În boost spargi tot'; peste(2600, () => e.indiciu('')); },
    anunta(titlu, text = '', fel = '') { anunt.className = 'sk-anunt'; if (!titlu) return; anuntT.textContent = titlu; anuntX.textContent = text; if (fel) anunt.classList.add('sk--' + fel); repeta(anunt, 'da'); },
    /* Vorba scurtă de lângă astronaut; loc = unde e pe ecran, de la 0 la 1. */
    striga(text, fel = '', mare = false) { const { x, y } = actiuni.unde(), p = h('div.sk-striga' + (fel && '.sk--' + fel) + (mare ? '.sk--mare' : ''), { onanimationend: () => p.remove(), stil: { left: limita(x * 100, 14, 86) + '%', top: limita(y * 100, 12, 80) + '%', 'margin-top': -38 * zbor.querySelectorAll('.sk-striga').length + 'px' } }, text); zbor.append(p); },
    eticheta(i, fel, x, y) { const el = etichete[i] ??= zbor.appendChild(h('div.sk-eticheta')); if (el.dataset.fel !== fel) { el.dataset.fel = fel; el.textContent = NUME_ETICHETE[fel]; } el.style.transform = `translate(-50%,-50%) translate(${x | 0}px,${y | 0}px)`; el.hidden = false; },
    faraEtichete(de) { for (let i = de; i < etichete.length; i++) etichete[i].hidden = true; },
    lectie(p, i, cate) { rad.classList.toggle('sk--invata', !!p); rad.classList.toggle('sk--invata-boost', !!p?.boost); if (!p) return; lectieT.textContent = p.titlu; lectieX.textContent = p.text; pune(lectieP, puncte(cate, i + 1)); repeta(lectie, 'intra'); },
    reguli(da) { rad.classList.toggle('sk--reguli', da); },
    final({ scor, zona, stele: s, record: r, nou }) { f.titlu.textContent = nou ? 'RECORD NOU!' : alege(FINALURI); final.classList.toggle('sk--nou', nou); f.metri.textContent = numar(scor); f.zona.textContent = ZONE[zona].nume; f.stele.textContent = '+' + s; f.record.textContent = numar(r) + ' m'; bani(); e.arata('final'); },
    opreste() { for (const id of ceasuri) clearTimeout(id); ceasuri.clear(); rad.remove(); },
  };
  return e;
}
