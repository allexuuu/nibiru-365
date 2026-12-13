/* Tot ce se citește și se apasă: încărcarea, meniul, tabloul de bord, pauza, colecția și muzica. */
import { h, svg, pune, numar } from '../../nucleu/dom.js';
import { OBIECTE, RARITATI } from './obiecte.js';
const semn = (...d) => svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, d.map(x => typeof x === 'string' ? svg('path', { d: x }) : svg('circle', x)));

/* F = ce se întâmplă la fiecare buton. */
export function ecrane(gazda, A, F) {
  const poza = o => `${gazda.baza}img/${o.id}.webp`, b = (text, f, clasa = '', ...rest) => h('button' + clasa, { type: 'button', onclick: e => { e.currentTarget.blur(); F.apasa(); f(); } }, text, ...rest), iesire = () => h('a.co-iesi', { href: '#/jocuri' }, 'Înapoi la jocuri');
  const scor = h('span.co-scor', '0'), multi = h('span.co-multi'), vieti = [0, 1, 2].map(() => h('i')), kmh = h('span', '0'), numeLume = h('div.co-lume'), drum = h('i'), energie = h('i'), spus = h('div.co-spus', { role: 'status' }), prins = h('div.co-prins'), nrColectie = h('span'), record = h('p.co-record'), bara = h('i'), eroare = h('p'), piesa = h('span.co-piesa'), altaPiesa = h('button', { type: 'button', 'aria-label': 'Piesa următoare', onclick: e => { e.currentTarget.blur(); F.urmatoarea(); } }, semn('M5 5l10 7-10 7zM16 5h3v14h-3z')), ecranClip = h('div.co-clip'), radio = h('aside.co-radio', ecranClip, piesa, altaPiesa), tastaN = h('span', h('kbd', 'N'), 'altă piesă');
  const taste = h('div.co-taste', [['← →', 'schimbi linia'], ['↑', 'sari'], ['Spațiu', 'turbo'], ['C', 'camera']].map(([k, t]) => h('span', h('kbd', k), t)), tastaN);
  const colectie = h('section.co-panou', { 'data-p': 'colectie' }), muzica = h('section.co-panou', { 'data-p': 'muzica' }), fisiere = h('input', { type: 'file', accept: 'audio/*', multiple: true, hidden: true, onchange: () => { if (F.fisiere(fisiere.files)) arataMuzica(); fisiere.value = ''; } });
  const deschide = p => { if (p === 'colectie') arataColectia(); if (p === 'muzica') arataMuzica(); rad.dataset.p = p; }, inchide = () => b('Închide', () => deschide(''));
  const rad = h('div.co' + (A.telefon ? '.co-tel' : ''), { 'data-st': 'incarca' },
    h('section.co-s.co-bord',
      h('div.co-stanga', scor, multi, h('div.co-vieti', vieti)), h('div.co-mijloc', numeLume, h('div.co-drum', drum)),
      h('div.co-dreapta', h('span.co-viteza', kmh, h('small', 'km/h')), h('div.co-butoane', h('button', { type: 'button', 'aria-label': 'Schimbă camera', onclick: e => { e.currentTarget.blur(); F.apasa(); F.camera(); } }, semn('M3 8h4l2-3h6l2 3h4v11H3z', { cx: 12, cy: 13, r: 3.5 })), h('button', { type: 'button', 'aria-label': 'Pauză', onclick: e => { e.currentTarget.blur(); F.apasa(); F.pauza(); } }, semn('M8 5v14M16 5v14')))),
      spus, prins, h('div.co-jos', b('Turbo', () => F.turbo()), h('div.co-energie', energie))),
    h('section.co-s.co-meniu', record, h('h1', 'Astro', h('br'), 'Coaster'), h('p.co-despre', 'Trenul merge singur printre planete. Tu alegi linia, aduni obiectele, ocolești stâncile și intri în portal.'), h('div.co-rand', b('Urcă în tren', () => F.start(), '.co-go'), b('Colecția', () => deschide('colectie'), '', nrColectie), b('Muzica', () => deschide('muzica')), iesire()), taste),
    h('section.co-s.co-pauza', h('div', h('h2', 'Pauză'), h('div.co-rand', b('Continuă', () => F.pauza(), '.co-go'), b('Muzica', () => deschide('muzica')), b('Meniu', () => F.meniu()), iesire()))),
    radio, colectie, muzica, fisiere,
    h('section.co-s.co-incarca', h('b', 'Astro Coaster'), h('div.co-bara', bara), eroare, iesire()));

  function arataColectia() {
    const am = F.colectie(), cate = OBIECTE.filter(o => am[o.id]).length;
    pune(colectie, h('header', h('h2', 'Colecția'), h('p', `${cate} din ${OBIECTE.length}`), inchide()), h('div.co-grila', OBIECTE.map(o => h('figure' + (am[o.id] ? '' : '.co-nu'), { stil: { '--c': o.hex } }, h('img', { src: poza(o), alt: '' }), h('figcaption', h('b', am[o.id] ? o.nume : 'Neprins'), h('span', am[o.id] ? o.fel + (o.an ? ', ' + o.an : '') : RARITATI[o.raritate].nume))))),
      h('p.co-nota', 'Făcut de un fan, nu e oficial. Obiectele nu au logo și nu copiază un produs anume; numele spune doar ce colaborare a dat ideea. Modele: Eric Chadwick / Darmstadt Graphics Group, Wayfair, Shopify (CC BY 4.0), NASA, Poly Haven. Planete: Solar System Scope (CC BY 4.0).'));
  }
  function arataMuzica() {
    const acum = F.muzica(), un = (fel, nume, despre, f) => h('button' + (acum.fel === fel ? '.co-ales' : ''), { type: 'button', onclick: () => { F.apasa(); f(); arataMuzica(); } }, h('b', nume), h('span', despre)), alege = fel => () => F.alegeMuzica(fel);
    const volum = h('input', { type: 'range', min: 0, max: 100, value: Math.round(acum.volum * 100), oninput: () => F.volum(volum.value / 100) });
    pune(muzica, h('header', h('h2', 'Muzica'), inchide()), h('div.co-feluri',
      A.telefon && un('liniste', 'Spotify sau Apple Music', 'Pornești piesa în aplicația ta, apoi joci. Ea cântă mai departe pe fundal.', alege('liniste')),
      !A.telefon && !gazda.copil && un('oficial', 'Piesele oficiale', 'Cântă playerul YouTube din colț, uneori și cu reclame.', alege('oficial')),
      un('melodii', 'Melodiile mele', A.telefon ? 'Pui melodii din telefon. Le ține minte și le cântă cât joci.' : 'Pui MP3-uri din calculator, iar luminile bat odată cu muzica.', () => fisiere.click()),
      un('beat', 'Beat original', A.telefon ? 'Cântă pe fundal, fără internet.' : 'Făcut pentru joc. Merge și fără internet.', alege('beat')),
      A.telefon && !gazda.copil && un('oficial', 'Piesele oficiale, cu videoclip', 'Videoclipul trebuie să rămână la vedere, așa cere YouTube. Cu el, jocul e mai lent.', alege('oficial'))), h('label', 'Volum', volum));
  }

  const scris = new Map(), daca = (cheie, v, f) => { if (scris.get(cheie) !== v) { scris.set(cheie, v); f(v); } }; let cSpus = 0, cPrins = 0, cadru = 0;
  const reia = el => { el.classList.remove('co-da'); el.getBoundingClientRect(); el.classList.add('co-da'); };
  return {
    rad, deschide, get panou() { return rad.dataset.p ?? ''; }, stare(st) { rad.dataset.st = st; }, incarcat(k) { bara.style.transform = `scaleX(${k})`; }, eroare(t) { eroare.textContent = t; },
    lume(n) { numeLume.textContent = n; }, ecranClip, piesa(t, multe, clip) { piesa.textContent = t; rad.classList.toggle('co-cu-clip', clip); altaPiesa.hidden = tastaN.hidden = !multe; },
    meniu(am, rec) { nrColectie.textContent = `${OBIECTE.filter(o => am[o.id]).length}/${OBIECTE.length}`; record.textContent = rec ? 'Record ' + numar(rec) : ''; },
    vieti(n) { vieti.forEach((v, i) => v.classList.toggle('co-stins', i >= n)); },
    /* Cifrele se scriu doar când se schimbă; pe telefon, o dată la patru cadre. */
    bord(c) {
      if (A.telefon && cadru++ % 4) return;
      daca('scor', Math.round(c.scor), v => { scor.textContent = numar(v); }); daca('kmh', Math.round(c.viteza * 3.6), v => { kmh.textContent = v; }); daca('multi', c.multiplicator, v => { multi.textContent = v > 1 ? '×' + v : ''; });
      daca('energie', c.energie.toFixed(3), v => { energie.style.transform = `scaleX(${v})`; }); daca('plin', c.energie >= 1 || c.turbo > 0, v => rad.classList.toggle('co-plin', v)); daca('drum', Math.min(1, c.lume.salt ? 1 : c.s / c.lume.capat).toFixed(3), v => { drum.style.transform = `scaleX(${v})`; });
    },
    spune(text, sec = 2) { spus.textContent = text; spus.classList.toggle('co-lung', text.length > 22); spus.classList.add('co-da'); clearTimeout(cSpus); cSpus = setTimeout(() => spus.classList.remove('co-da'), sec * 1000); },
    prinde(o, puncte, nou) { prins.style.setProperty('--c', o.hex); pune(prins, h('img', { src: poza(o), alt: '' }), h('div', h('b', o.nume), h('span', o.fel)), h('em', '+' + numar(puncte)), nou && h('u', 'Nou')); reia(prins); clearTimeout(cPrins); cPrins = setTimeout(() => prins.classList.remove('co-da'), A.telefon ? 1200 : 1700); },
    opreste() { clearTimeout(cSpus); clearTimeout(cPrins); rad.remove(); },
  };
}
