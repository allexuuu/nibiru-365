/* Tot ce e scris peste joc: cifrele din cursă, strigătele, meniul, garajul, pauza, finalul, muzica și sigla din cod. */
import { h, pune } from '../../nucleu/dom.js';
import { stare } from '../../nucleu/stare.js';
import { GARAJ, VOPSELE, MISIUNI, MASINA, SEMNE, VERS, cifra } from './date.js';
import { tine, sansa, unul, panza, telefon, LAT } from './nuante.js';

const buton = (text, mic, onclick, clasa = '') => h('button.sy-b' + clasa, { onclick }, text, mic && h('small' + (typeof mic === 'string' ? '.sy-tasta' : ''), mic));

/* Sigla: ploaie de litere văzută prin forma cuvintelor. */
function sigla() {
  const L = 880, H = 540, N = 44, el = h('canvas.sy-sigla', { width: L, height: H, role: 'img', 'aria-label': 'YËAT 2093' }), g = el.getContext('2d'), picaturi = Array.from({ length: N }, () => sansa(-20, 27)); let ceas = 0;
  const cod = panza(L, H, c => { c.fillStyle = '#062d18'; c.fillRect(0, 0, L, H); }), c = cod.getContext('2d'), forma = panza(L, H, () => {}), f = forma.getContext('2d');
  const cuvant = (t, marime, jos, inalt) => { f.save(); f.font = `900 ${marime}px ${LAT}`; f.translate(L / 2, jos); f.scale(860 / f.measureText(t).width, inalt); f.fillText(t, 0, 0); f.restore(); };
  const scrie = () => { f.clearRect(0, 0, L, H); f.fillStyle = '#fff'; f.textAlign = 'center'; cuvant('YËAT', 380, 330, .98); cuvant('2093', 260, 530, .86); }; scrie();
  return {
    el, scrie,
    pas(dt) {
      if ((ceas -= dt) > 0) return; ceas = .055; c.fillStyle = 'rgba(4,44,22,.2)'; c.fillRect(0, 0, L, H); c.font = 'bold 21px "MS Gothic",monospace';
      for (let i = 0; i < N; i++) { const y = Math.floor(picaturi[i]) * 20; c.fillStyle = '#1fff7d'; c.fillText(unul(SEMNE), i * 20, y - 20); c.fillStyle = '#f2fff8'; c.fillText(unul(SEMNE), i * 20, y); if ((picaturi[i] += sansa(.6, 1.3)) > 29) picaturi[i] = sansa(-14, 0); }
      g.globalCompositeOperation = 'copy'; g.drawImage(cod, 0, 0); g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgba(60,255,140,.62)'; g.fillRect(0, 0, L, H); g.globalCompositeOperation = 'destination-in'; g.drawImage(forma, 0, 0);
    },
  };
}

export function facEcrane(scena, { salvare, muzica, fapte: F }) {
  const s = salvare.s;
  /* --- cursa --- */
  const scor = h('div.sy-scor', '0'), sub = h('div.sy-sub', '0 m'), mult = h('div.sy-mult'), timpCombo = h('i'), bani = h('div.sy-bani', '$0'), litere = [...MASINA.nume].map(l => h('span', l === ' ' ? ' ' : l)), bara = h('i'), stareM = h('div.sy-stare', 'mașina e curată'), infectie = h('div.sy-inf', h('div.sy-nume', litere), h('div.sy-bara', bara), stareM);
  const doze = Array.from({ length: 8 }, () => h('i')), textEnergie = h('div.sy-tdoza', 'energizant'), energie = h('button.sy-doza', { onclick: F.energie }, h('div.sy-doze', doze), textEnergie), strigat = h('div.sy-strigat'), avert = h('div.sy-avert', { role: 'status' }), plutesc = h('div.sy-plutesc');
  const cursa = h('div.sy-cursa', { hidden: true }, h('div.sy-st', scor, sub, mult, h('div.sy-tc', timpCombo)), infectie, h('div.sy-dr', bani, h('button.sy-pauza', { 'aria-label': 'Pauză', onclick: F.pauza })), strigat, avert, plutesc, energie);

  /* --- panouri --- */
  const misiuni = () => h('ul.sy-mis'), listeMis = [misiuni(), misiuni(), misiuni()], logo = sigla(), vers = h('p.sy-vers'), inBanca = h('small'), muzicaNume = h('small'), sunetNume = h('small');
  const meniu = h('section.sy-panou.sy-meniu', { hidden: true }, h('a.sy-iesi', { href: '#/jocuri', 'aria-label': 'Înapoi la jocuri' }, '‹ Jocuri'), h('div.sy-col', h('div', logo.el, vers), h('div.sy-butoane',
    buton('Intră în Matrix', 'Enter', F.porneste, '.sy-mare'), h('div.sy-doua', h('button.sy-b', { onclick: F.garaj }, 'Garaj ', inBanca), h('button.sy-b', { onclick: () => arataMuzica(true) }, 'Muzică ', muzicaNume)), listeMis[0],
    h('p.sy-nota.sy-tasta', h('kbd', 'WASD'), ' sau săgeți zbori, ', h('kbd', 'Spațiu'), ' energizant, ', h('kbd', 'P'), ' pauză, ', h('kbd', 'M'), ' sunet'), h('p.sy-nota.sy-deget', 'Trage cu degetul ca să zbori. Când dozele sunt pline, apasă pe ele.'), h('p.sy-nota', 'Joc de fan, neoficial.'))));
  const aiBani = h('p.sy-vers.sy-scurt'), trepte = h('div'), vopsele = h('div.sy-vopsele'), garaj = h('section.sy-panou.sy-garaj', { hidden: true }, h('div.sy-col', h('div', h('h2', 'Garaj'), aiBani), trepte, h('h3', 'Vopsea'), vopsele, buton('Înapoi', null, F.meniu)));
  const pauza = h('section.sy-panou.sy-mijloc', { hidden: true }, h('div.sy-col', h('h2', 'Pauză'), listeMis[1], h('div.sy-butoane', buton('Continuă', 'P', F.continua, '.sy-mare'), h('div.sy-doua', h('button.sy-b', { onclick: F.sunet }, 'Sunet ', sunetNume), buton('Ieși', null, F.renunta)))));
  const titlu = h('h2'), subTitlu = h('p.sy-vers.sy-scurt'), cifre = h('dl.sy-cifre'), premiu = h('p.sy-nota'), pret = h('small'), reia = h('button.sy-b.sy-aur', { onclick: F.reia }, 'Reia de aici ', pret);
  const final = h('section.sy-panou.sy-mijloc', { hidden: true }, h('div.sy-col', h('div', titlu, subTitlu), cifre, premiu, listeMis[2], h('div.sy-butoane', buton('Încă o tură', 'Enter', F.porneste, '.sy-mare'), reia, h('div.sy-doua', buton('Garaj', null, F.garajFinal), buton('Meniu', null, F.meniuFinal)))));
  /* Muzica: în locul pieselor de pe YouTube și Spotify sunt ritmurile jocului și fișierele jucătorului. */
  const cateFisiere = h('small', 'mp3'), fisier = h('input', { type: 'file', accept: 'audio/*,.mp3,.m4a,.wav,.ogg,.flac', multiple: true, hidden: true, onchange: e => { if (muzica.pune(e.target.files)) arataMuzica(false); e.target.value = ''; } });
  const panouMuzica = h('section.sy-panou.sy-mijloc.sy-muzica', { hidden: true, onclick: e => e.target === panouMuzica && arataMuzica(false) }, h('div.sy-col', h('div', h('h2', 'Muzică'), h('p.sy-vers.sy-scurt', 'Jocul are trei ritmuri ale lui. Poți pune piesele tale sau lași muzica din altă aplicație, iar beatul jocului tace.')), h('div.sy-butoane',
    h('button.sy-b.sy-mare', { onclick: () => { F.beat(); arataMuzica(false); } }, 'Beatul jocului ', h('small', '3 ritmuri')), h('button.sy-b', { onclick: () => { muzica.alege('afara'); arataMuzica(false); } }, 'Muzica merge deja ', h('small', 'tace beatul')), h('button.sy-b', { onclick: () => fisier.click() }, 'Fișierele mele ', cateFisiere), buton('Înapoi', null, () => arataMuzica(false))), fisier));
  const incarca = h('div.sy-incarca', 'Se încarcă Matrixul…'), panouri = { meniu, garaj, pauza, final }, rad = h('div.sy', cursa, meniu, garaj, pauza, final, panouMuzica, incarca); scena.append(rad);

  function arataMuzica(da) { panouMuzica.hidden = !da; cateFisiere.textContent = muzica.cate ? muzica.cate === 1 ? '1 piesă' : muzica.cate + ' piese' : 'mp3'; muzicaNume.textContent = muzica.nume; }
  function arataMisiuni(ul) { pune(ul, s.misiuni.map(m => h('li' + (m.gata ? '.sy-gata' : ''), h('span', (m.gata ? '✓ ' : '') + MISIUNI[m.fel].text(m.tinta)), h('em', '+$' + m.premiu), h('div', h('i', { stil: { width: tine(m.acum / m.tinta) * 100 + '%' } }))))); }
  function arataGaraj() {
    aiBani.textContent = `Ai $${cifra(s.bani)}.`;
    pune(trepte, GARAJ.map(g => { const n = s.garaj[g.id], p = g.pret[n]; return h('div.sy-treapta', h('strong', g.nume), h('span', g.text), h('span.sy-nivel', '■'.repeat(n) + '□'.repeat(5 - n)), h('button.sy-ia', { disabled: p === undefined || s.bani < p, onclick: () => F.cumpara(g.id, p) }, p === undefined ? 'Maxim' : '$' + cifra(p))); }));
    pune(vopsele, VOPSELE.map((v, i) => h('button.sy-vopsea', { 'aria-pressed': String(s.vopsea === i), onclick: e => { if (!F.vopsea(i)) e.currentTarget.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 160); } }, h('i', { stil: { background: `linear-gradient(${v.sus} 48%,${v.jos} 50%)` } }), h('span', v.nume), !s.vopsele.includes(i) && h('em', '$' + cifra(v.pret)))));
  }
  let ceasCifre = 0, scris = 0, ceasAvert = ''; const pas = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  document.fonts?.load(`900 100px ${LAT.split(',')[0]}`, 'YËAT2093').then(logo.scrie).catch(() => {});

  return {
    rad, arataMuzica, arataGaraj, get muzicaDeschisa() { return !panouMuzica.hidden; }, gata() { incarca.remove(); }, eroare(t) { incarca.textContent = t; },
    arata(st) {
      rad.dataset.stare = st; for (const [k, p] of Object.entries(panouri)) p.hidden = k !== st; cursa.hidden = !['zbor', 'moare', 'pauza'].includes(st); panouMuzica.hidden = true;
      if (st === 'meniu') { inBanca.textContent = '$' + cifra(s.bani); muzicaNume.textContent = muzica.nume; arataMisiuni(listeMis[0]); } if (st === 'garaj') arataGaraj(); if (st === 'pauza') { arataMisiuni(listeMis[1]); this.sunet(); }
    },
    sunet() { sunetNume.textContent = stare.setari.sunet ? 'pornit' : 'oprit'; }, muzicaSchimbata() { muzicaNume.textContent = muzica.nume; },
    final({ record, lipsa, date, aduce, pretul }) { titlu.textContent = record ? 'Record nou' : 'Ai devenit cod'; subTitlu.textContent = record ? 'Cea mai bună tură a ta de până acum.' : `Ți-au lipsit ${cifra(lipsa)} până la record.`; pune(cifre, date.map(([a, b]) => h('div', h('dt', a), h('dd', b)))); premiu.hidden = !aduce; premiu.textContent = `Tura asta îți aduce ${cifra(aduce)} Stardust.`; pret.textContent = '$' + cifra(pretul); reia.disabled = s.bani < pretul; arataMisiuni(listeMis[2]); },
    meniuPas(dt) { logo.pas(dt); if (scris < VERS.length) { scris = Math.min(VERS.length, scris + dt * 34); vers.textContent = VERS.slice(0, scris | 0); } },
    text: {
      mare(t, sub2) { pune(strigat, t, sub2 && h('small', sub2)); strigat.classList.remove('da'); strigat.getBoundingClientRect(); strigat.classList.add('da'); },
      plutitor(t, fel) { const e = h('div.sy-p-' + fel, { stil: { 'margin-left': sansa(-90, 90) + 'px' }, onanimationend: () => e.remove() }, t); plutesc.append(e); if (plutesc.children.length > 6) plutesc.firstChild.remove(); },
      avertisment(t) { if (ceasAvert === t) return; ceasAvert = t; if (t) avert.textContent = t; avert.classList.toggle('da', !!t); },
    },
    /* Cifrele se scriu de 12 ori pe secundă, nu la fiecare cadru. */
    cifre(dt, j, plin, deschis) {
      if ((ceasCifre -= dt) > 0) return; ceasCifre = .08; pas(scor, cifra(j.scor)); pas(sub, `${cifra(j.drum)} m, ${cifra(j.viteza * 5.8)} km/h`); pas(mult, j.mult > 1 ? '×' + j.mult : ''); timpCombo.style.transform = `scaleX(${tine(j.comboT / 4)})`; pas(bani, '$' + cifra(j.bani));
      const n = litere.length, prinse = Math.round(j.infectie * n); litere.forEach((l, i) => { if (MASINA.nume[i] === ' ') return; const cod = i * 7 % n < prinse; l.classList.toggle('cod', cod); pas(l, cod ? SEMNE[Math.random() * 45 | 0] : MASINA.nume[i]); }); bara.style.transform = `scaleX(${tine(j.infectie)})`; infectie.classList.toggle('rau', j.infectie > .6); pas(stareM, j.infectie < .03 ? 'mașina e curată' : Math.round(j.infectie * 100) + '% transformată în cod');
      doze.forEach((e, i) => e.classList.toggle('da', i < plin - .01)); energie.classList.toggle('plin', deschis); pas(textEnergie, j.energieT > 0 ? 'totul merge încet' : deschis ? telefon ? 'apasă aici' : 'apasă Spațiu' : 'energizant');
    },
  };
}
