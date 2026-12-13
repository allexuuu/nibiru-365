/* Gazda jocurilor din Nibiru Arcade, în aplicația noastră. Fiecare joc e o funcție default(gazda) care întoarce { opreste }, exact ca în aplicația lor.
   Diferențele față de nucleu/gazda-joc.js:
   · vârsta vine din Nibiru 365, nu din anul nașterii · punctele Nibiru le dă doar serverul nostru, prin evenimentul de final trimis paginii-mamă
   · jocurile cu pariuri (galaxy, racheta) merg pe fise de joacă: nu se cumpără, nu se schimbă, nu devin puncte; când se termină, se dau altele
   · fără clasament cu boți, fără bilete și fără premii inventate
   Spre pagina-mamă: { arcade: 'gata' | 'final' | 'iesi' | 'alt', … } */
import { h, pune, icoana, numar } from './nucleu/dom.js';
import { stare, salveaza } from './nucleu/stare.js';
import { joc, steleLa } from './jocuri/catalog.js';
import { incheieRunda, incheieNivel, ia, intoarce } from './nucleu/economie.js';
import { mesaj } from './nucleu/ui.js';
import { sunet, vibreaza } from './nucleu/sunet.js';
import { incarcaPoze } from './nucleu/poze.js';

const q = new URLSearchParams(location.search), id = q.get('joc'), j = joc(id), FISE = 1500;
const varsta = /copil|14|18/.exec(localStorage.getItem('nbr_varsta') || '')?.[0] || '14';
const spune = (ce, date = {}) => parent !== self && parent.postMessage({ arcade: ce, joc: id, ...date }, location.origin);
const iesi = () => parent === self ? location.replace('/nibiru/#/games') : spune('iesi');
stare.profil.an = new Date().getFullYear() - ({ 18: 25, 14: 16 }[varsta] ?? 10); stare.profil.gata = true;
const mut = q.get('mut') === '1'; if (mut || stare.jocuri.mut) stare.setari.sunet = stare.setari.muzica = !mut; stare.jocuri.mut = mut;   // sunetul oprit din aplicație ține doar cât e oprit acolo
const pariu = j?.fel === 'noroc', punga = pariu && (stare.jocuri.fise = { n: Math.floor(stare.jocuri.fise?.n) || 0 }), fiseNoi = () => { if (punga.n >= 10) return 0; punga.n += FISE; salveaza(); return FISE; }; if (pariu) fiseNoi();   // fisele stau separat de XP
if (+q.get('rec') > (stare.recorduri[id] | 0)) stare.recorduri[id] = +q.get('rec') | 0;   // recordul din versiunea de dinainte a jocului

// legăturile jocurilor spre ecranele aplicației lor
addEventListener('hashchange', () => { const [, ruta, alt] = /^#\/(\w+)(?:\/([\w-]+))?/.exec(location.hash) ?? []; if (!ruta) return; history.replaceState(null, '', location.pathname + location.search); ruta === 'joaca' && alt && alt !== id ? spune('alt', { alt }) : iesi(); });

const cutie = document.getElementById('joc'), scena = h('div.scena'), hud = h('div.hud'), titluScor = h('b.scor.cifre'), detaliu = h('span.detaliu.cifre'), strat = h('div.strat'), loc = h('div.joc-loc'); if (j?.pagina) scena.append(loc);   // scene și rain stau într-o pagină, nu direct pe ecran
document.body.classList.add('in-joc'); document.body.dataset.ecran = 'joaca'; cutie.hidden = false; cutie.dataset.joc = id; hud.hidden = !!j?.stil;
pune(cutie, scena, hud, strat); pune(hud, h('button.rotund.iesi', { 'aria-label': 'Ieși din joc', onclick: iesi }, icoana('inapoi')), h('div.cifre-hud', titluScor, detaliu));
const incarc = h('div.incarc', h('img', { src: '/nibiru/arcade/comun/imagini/planete/nibiru.webp', alt: '' }), h('p', 'Se încarcă ', j?.nume ?? 'jocul')); strat.append(incarc);

let viata = null, trimis = 0;
const gazda = {
  id, j, loc, scena, strat, hud, copil: varsta === 'copil', major: varsta === '18', noroc: varsta === '18' && q.get('noroc') === '1', baza: `/nibiru/arcade/jocuri/${id}/`, sunet, vibreaza, mesaj, setari: stare.setari, fiseNoi, ia: pariu ? n => n > 0 && n <= punga.n && (punga.n -= n, salveaza(), true) : ia,
  get record() { return stare.recorduri[id] | 0; }, get sold() { return pariu ? punga.n : stare.stardust; }, intoarce: pariu ? n => { punga.n += Math.max(0, Math.floor(n)); salveaza(); } : intoarce, tura() {}, gata: () => { incarc.remove(); spune('gata'); },
  get salvat() { return stare.jocuri[id] ??= {}; }, tine: salveaza,
  scor(n, d) { const t = typeof n === 'number' ? numar(n) : n ?? ''; if (titluScor.textContent !== t) titluScor.textContent = t; if (d !== undefined && detaliu.textContent !== d) detaliu.textContent = d; },
  inceput(reguli, porneste, extra) { const p = h('div.panou', h('h1', j.nume), h('ul.reguli', reguli.map(r => h('li', r))), extra, h('button.b.mare', { onclick: () => { p.remove(); sunet.bine(); porneste(); } }, 'Joacă')); strat.append(p); return p; },
  incheie(scor, date, regula) { const r = incheieRunda(id, scor, date, regula); spune('final', { scor: r.scor, stele: r.stele, record: r.record, xp: r.premiu, an: ++trimis }); return { ...r, c: null, total: r.premiu }; },
  final(scor, date, iar, { fel = j.insemn, titlu, cifre = [], iarText = 'Încă o dată', regula } = {}) {
    const r = gazda.incheie(scor, date, regula); r.record || r.stele > 1 ? sunet.castig() : r.stele ? sunet.bine() : sunet.pierdut();
    const p = h('div.rezultat', h('div.panou', h('div.fel-c', fel), h('div.t-aur', titlu ?? (r.record && r.vechi ? 'Record nou!' : r.stele > 1 ? 'Ce tură!' : 'Gata tura')), h('div.stele-g', { 'aria-label': `${r.stele} din 3 stele` }, '★'.repeat(r.stele) + '☆'.repeat(3 - r.stele)),
      h('div.trei-c', [...cifre.length > 1 ? cifre.slice(0, 2) : [...cifre, ['SCOR', numar(r.scor)]], ['RECORD', numar(Math.max(r.vechi, r.scor))]].map(([t, v]) => h('div', h('small', t), h('b', v)))),
      h('div.doi-b', h('button.b.gri', { onclick: iesi }, 'Alte jocuri'), h('button.b', { onclick: () => { p.remove(); iar(); } }, iarText)))); document.body.append(p);
  }
};
window.Arcade365 = { steleLa, incheieNivel, gazda };
addEventListener('pagehide', () => { try { viata?.opreste?.(); } catch { /* se închide oricum */ } });
(async () => {
  if (!j || gazda.copil && !j.copii || pariu && !gazda.major) return iesi();
  const css = j.stil && h('link', { rel: 'stylesheet', href: `/nibiru/arcade/jocuri/${id}/stil.css` }); if (css) await new Promise(ok => { css.onload = css.onerror = ok; document.head.append(css); });
  fetch('/nibiru/arcade/comun/simboluri.svg').then(r => r.text()).then(t => document.getElementById('simboluri').append(document.importNode(new DOMParser().parseFromString(t, 'image/svg+xml').documentElement, true))).catch(() => {});
  try { incarcaPoze?.(); } catch { /* pozele vin și mai târziu */ }
  try { viata = await (await import(`./jocuri/${id}/joc.js`)).default(gazda); incarc.remove(); spune('gata'); }
  catch (e) { console.error(e); pune(strat, h('div.panou', h('h1', 'Jocul nu a pornit'), h('p', navigator.onLine ? 'Încearcă din nou. Dacă nu merge nici așa, alege alt joc.' : 'Nu ai internet.'), h('button.b.mare', { onclick: () => location.reload() }, 'Încearcă din nou'), h('button.b.gri', { onclick: iesi }, 'Alt joc'))); }
})();
