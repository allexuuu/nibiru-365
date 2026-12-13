/* Tot ce e scris peste joc: cifrele din zbor, strigătele, meniul, hangarul, pauza, finalul și muzica. */
import { h, pune } from '../../nucleu/dom.js';
import { stare } from '../../nucleu/stare.js';
import { GARAJ, VOPSELE, MISIUNI, VERS, cifra, lei } from './date.js';
import { tine, sansa, telefon, fisier as inM } from './nuante.js';

const buton = (text, mic, onclick, clasa = '') => h('button.av-b' + clasa, { onclick }, text, mic && h('small' + (typeof mic === 'string' ? '.av-tasta' : ''), mic));

const sigla = () => h('h1.av-sigla', h('span', 'Mod'), h('span', 'Avion'));

export function facEcrane(scena, { salvare, muzica, fapte: F }) {
  const s = salvare.s;
  /* --- cursa --- */
  const scor = h('div.av-scor', '0'), sub = h('div.av-sub', '0 m'), mult = h('div.av-mult'), timpCombo = h('i'), bani = h('div.av-bani', '0 lei'), bara = h('i'), stareM = h('div.av-stare', 'Avionul e întreg'), infectie = h('div.av-inf', stareM, h('div.av-bara', bara));
  const doze = Array.from({ length: 8 }, () => h('img', { src: inM('buton.webp'), alt: '' })), textEnergie = h('div.av-tdoza', 'mod avion'), energie = h('button.av-doza', { onclick: F.energie }, h('div.av-doze', doze), textEnergie), strigat = h('div.av-strigat'), avert = h('div.av-avert', { role: 'status' }), plutesc = h('div.av-plutesc');
  const cursa = h('div.av-cursa', { hidden: true }, h('div.av-st', scor, sub, mult, h('div.av-tc', timpCombo)), infectie, h('div.av-dr', bani, h('button.av-pauza', { 'aria-label': 'Pauză', onclick: F.pauza })), strigat, avert, plutesc, energie);

  /* --- panouri --- */
  const misiuni = () => h('ul.av-mis'), listeMis = [misiuni(), misiuni(), misiuni()], vers = h('p.av-vers', VERS), inBanca = h('small'), muzicaNume = h('small'), sunetNume = h('small');
  const meniu = h('section.av-panou.av-meniu', { hidden: true }, h('a.av-iesi', { href: '#/jocuri', 'aria-label': 'Înapoi la jocuri' }, '‹ Jocuri'), h('div.av-col', h('div', sigla(), vers), h('div.av-butoane',
    buton('Decolează', 'Enter', F.porneste, '.av-mare'), h('div.av-doua', h('button.av-b', { onclick: F.garaj }, 'Hangar ', inBanca), h('button.av-b', { onclick: () => arataMuzica(true) }, 'Muzică ', muzicaNume)), listeMis[0],
    h('p.av-nota.av-tasta', h('kbd', 'WASD'), ' sau săgeți zbori, ', h('kbd', 'Spațiu'), ' mod avion, ', h('kbd', 'P'), ' pauză, ', h('kbd', 'M'), ' sunet'), h('p.av-nota.av-deget', 'Trage cu degetul ca să zbori. După 8 butoane portocalii, apasă pe ele.'), h('p.av-nota', 'Joc de fan, neoficial. Bancnotele din joc sunt inventate.'))));
  const aiBani = h('p.av-vers.av-scurt'), trepte = h('div'), vopsele = h('div.av-vopsele'), garaj = h('section.av-panou.av-garaj', { hidden: true }, h('div.av-col', h('div', h('h2', 'Hangar'), aiBani), trepte, h('h3', 'Culoarea avionului'), vopsele, buton('Înapoi', null, F.meniu)));
  const pauza = h('section.av-panou.av-mijloc', { hidden: true }, h('div.av-col', h('h2', 'Pauză'), listeMis[1], h('div.av-butoane', buton('Continuă', 'P', F.continua, '.av-mare'), h('div.av-doua', h('button.av-b', { onclick: F.sunet }, 'Sunet ', sunetNume), buton('Ieși', null, F.renunta)))));
  const titlu = h('h2'), subTitlu = h('p.av-vers.av-scurt'), cifre = h('dl.av-cifre'), premiu = h('p.av-nota'), pret = h('small'), reia = h('button.av-b.av-aur', { onclick: F.reia }, 'Reia de aici ', pret);
  const final = h('section.av-panou.av-mijloc', { hidden: true }, h('div.av-col', h('div', titlu, subTitlu), cifre, premiu, listeMis[2], h('div.av-butoane', buton('Zboară iar', 'Enter', F.porneste, '.av-mare'), reia, h('div.av-doua', buton('Hangar', null, F.garajFinal), buton('Meniu', null, F.meniuFinal)))));
  /* Muzica: piesa 5GANG, ritmurile jocului sau fișierele jucătorului. */
  const cateFisiere = h('small', 'mp3'), fisier = h('input', { type: 'file', accept: 'audio/*,.mp3,.m4a,.wav,.ogg,.flac', multiple: true, hidden: true, onchange: e => { if (muzica.pune(e.target.files)) arataMuzica(false); e.target.value = ''; } });
  const panouMuzica = h('section.av-panou.av-mijloc.av-muzica', { hidden: true, onclick: e => e.target === panouMuzica && arataMuzica(false) }, h('div.av-col', h('div', h('h2', 'Muzică'), h('p.av-vers.av-scurt', 'Alegi ce se aude cât zbori.')), h('div.av-butoane',
    h('button.av-b.av-mare', { onclick: () => { F.piesa(); arataMuzica(false); } }, 'Mod Avion ', h('small', '5GANG')), h('button.av-b', { onclick: () => { F.beat(); arataMuzica(false); } }, 'Beatul jocului ', h('small', '2 ritmuri')), h('button.av-b', { onclick: () => { muzica.alege('afara'); arataMuzica(false); } }, 'Muzica merge deja ', h('small', 'tace beatul')), h('button.av-b', { onclick: () => fisier.click() }, 'Fișierele mele ', cateFisiere), buton('Înapoi', null, () => arataMuzica(false))), fisier));
  const incarca = h('div.av-incarca', 'Se pregătește avionul…'), panouri = { meniu, garaj, pauza, final }, rad = h('div.av', cursa, meniu, garaj, pauza, final, panouMuzica, incarca); scena.append(rad);

  function arataMuzica(da) { panouMuzica.hidden = !da; cateFisiere.textContent = muzica.cate ? muzica.cate === 1 ? '1 piesă' : muzica.cate + ' piese' : 'mp3'; muzicaNume.textContent = muzica.nume; }
  function arataMisiuni(ul) { pune(ul, s.misiuni.map(m => h('li' + (m.gata ? '.av-gata' : ''), h('span', (m.gata ? '✓ ' : '') + MISIUNI[m.fel].text(m.tinta)), h('em', '+' + lei(m.premiu)), h('div', h('i', { stil: { width: tine(m.acum / m.tinta) * 100 + '%' } }))))); }
  function arataGaraj() {
    aiBani.textContent = `Ai ${lei(s.bani)}.`;
    pune(trepte, GARAJ.map(g => { const n = s.garaj[g.id], p = g.pret[n]; return h('div.av-treapta', h('strong', g.nume), h('span', g.text), h('span.av-nivel', '■'.repeat(n) + '□'.repeat(5 - n)), h('button.av-ia', { disabled: p === undefined || s.bani < p, onclick: () => F.cumpara(g.id, p) }, p === undefined ? 'Maxim' : cifra(p))); }));
    pune(vopsele, VOPSELE.map((v, i) => h('button.av-vopsea', { 'aria-pressed': String(s.vopsea === i), onclick: e => { if (!F.vopsea(i)) e.currentTarget.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 160); } }, h('i', { stil: { background: `linear-gradient(${v.corp} 58%,${v.dunga ?? '#12867f'} 60% 80%,${v.corp} 82%)` } }), h('span', v.nume), !s.vopsele.includes(i) && h('em', lei(v.pret)))));
  }
  let ceasCifre = 0, ceasAvert = ''; const pas = (el, t) => { if (el.textContent !== t) el.textContent = t; };

  return {
    rad, arataMuzica, arataGaraj, get muzicaDeschisa() { return !panouMuzica.hidden; }, gata() { incarca.remove(); }, eroare(t) { incarca.textContent = t; },
    arata(st) {
      rad.dataset.stare = st; for (const [k, p] of Object.entries(panouri)) p.hidden = k !== st; cursa.hidden = !['zbor', 'moare', 'pauza'].includes(st); panouMuzica.hidden = true;
      if (st === 'meniu') { inBanca.textContent = lei(s.bani); muzicaNume.textContent = muzica.nume; arataMisiuni(listeMis[0]); } if (st === 'garaj') arataGaraj(); if (st === 'pauza') { arataMisiuni(listeMis[1]); this.sunet(); }
    },
    sunet() { sunetNume.textContent = stare.setari.sunet ? 'pornit' : 'oprit'; }, muzicaSchimbata() { muzicaNume.textContent = muzica.nume; },
    final({ record, lipsa, date, aduce, pretul }) { titlu.textContent = record ? 'Record nou' : 'Ai aterizat'; subTitlu.textContent = record ? 'Cel mai bun zbor al tău de până acum.' : `Ți-au lipsit ${cifra(lipsa)} până la record.`; pune(cifre, date.map(([a, b]) => h('div', h('dt', a), h('dd', b)))); premiu.hidden = !aduce; premiu.textContent = `Zborul ăsta îți aduce ${cifra(aduce)} Stardust.`; pret.textContent = lei(pretul); reia.disabled = s.bani < pretul; arataMisiuni(listeMis[2]); },
    text: {
      mare(t, sub2) { pune(strigat, t, sub2 && h('small', sub2)); strigat.classList.remove('da'); strigat.getBoundingClientRect(); strigat.classList.add('da'); },
      plutitor(t, fel) { const e = h('div.av-p-' + fel, { stil: { 'margin-left': sansa(-90, 90) + 'px' }, onanimationend: () => e.remove() }, t); plutesc.append(e); if (plutesc.children.length > 6) plutesc.firstChild.remove(); },
      avertisment(t) { if (ceasAvert === t) return; ceasAvert = t; if (t) avert.textContent = t; avert.classList.toggle('da', !!t); },
    },
    /* Cifrele se scriu de 12 ori pe secundă, nu la fiecare cadru. */
    cifre(dt, j, plin, deschis) {
      if ((ceasCifre -= dt) > 0) return; ceasCifre = .08; pas(scor, cifra(j.scor)); pas(sub, `${cifra(j.drum)} m, ${cifra(j.viteza * 9)} km/h`); pas(mult, j.mult > 1 ? '×' + j.mult : ''); timpCombo.style.transform = `scaleX(${tine(j.comboT / 4)})`; pas(bani, lei(j.bani));
      bara.style.transform = `scaleX(${1 - tine(j.infectie)})`; infectie.classList.toggle('rau', j.infectie > .6); pas(stareM, j.infectie < .03 ? 'Avionul e întreg' : j.infectie > .6 ? 'Avionul cedează' : 'Avion ' + Math.round(100 - j.infectie * 100) + '%');
      doze.forEach((e, i) => e.classList.toggle('da', i < plin - .01)); energie.classList.toggle('plin', deschis); pas(textEnergie, j.energieT > 0 ? 'mod avion pornit' : deschis ? telefon ? 'apasă aici' : 'apasă Spațiu' : 'mod avion');
    },
  };
}
