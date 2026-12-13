/* Tot ce se citește: meniul cu încărcarea, scorul din timpul fugii, mesajele, pauza și ecranul de final. */
import { h, numar } from '../../nucleu/dom.js';
import { eTelefon } from '../../nucleu/aparat.js';
export function ecrane(gazda, F) {
  const iesire = h('a.es-iesi', { href: '#/jocuri' }, '← Înapoi'), buton = (text, f) => h('button.es-mare', { type: 'button', onclick: e => { e.currentTarget.blur(); f(); } }, text);
  const scor = h('b', '0'), metri = h('span', '0 m'), monede = h('b', '0'), mesaj = h('div.es-mesaj', { role: 'status' }), fulger = h('div.es-fulger'), bara = h('i'), stare = h('p.es-mic', 'Se încarcă. Prima dată poate dura până la un minut.'), record = h('p.es-mic'), start = buton('Fugi de mascați', F.start); start.hidden = true; const sina = h('div.es-bara', bara);
  const hud = h('div.es-hud', h('div.es-monede', h('i'), monede), h('div.es-scor', scor, metri), h('button.es-pauza', { type: 'button', 'aria-label': 'Pauză', onclick: e => { e.currentTarget.blur(); F.pauza(); } }), mesaj), meniu = h('section.es-meniu', h('p.es-sus', 'Un vis rău, undeva în Ferentari'), h('h1', 'Escape'), stare, sina, start, h('p.es-mic', eTelefon() ? 'Glisează în lateral ca să schimbi banda și să iei virajul, în sus ca să sari, în jos ca să aluneci.' : '← → banda și virajul  ·  ↑ sari  ·  ↓ alunecă  ·  P pauză  ·  M sunet'), record);
  const motiv = h('p.es-sus'), total = h('h2'), detalii = h('p'), final = h('section.es-final', motiv, total, detalii, buton('Încă o dată', F.start)); const rad = h('div.es', hud, fulger, meniu, final, iesire); hud.hidden = final.hidden = true; let t = 0; const scrie = (el, x) => { if (el.textContent !== x) el.textContent = x; };
  return {
    rad, incarcat(k) { bara.style.width = `${Math.round(k * 100)}%`; },
    gata(r) { sina.hidden = stare.hidden = true; start.hidden = false; record.textContent = r ? `Recordul tău: ${numar(r)}` : ''; },
    eroare(x) { sina.hidden = true; stare.hidden = false; stare.textContent = x; },
    arata(ce) { meniu.hidden = ce !== 'meniu'; final.hidden = ce !== 'final'; hud.hidden = ce !== 'hud'; hud.firstChild.hidden = false; iesire.hidden = ce === 'hud'; }, pauza(da) { iesire.hidden = !da; hud.firstChild.hidden = da; hud.classList.toggle('es-stat', da); hud.children[2].setAttribute('aria-label', da ? 'Continuă' : 'Pauză'); },
    numere(c) { scrie(scor, numar(Math.floor(c.scor))); scrie(metri, `${Math.floor(c.dist)} m`); scrie(monede, String(c.monede)); },
    mesaj(x, ms = 1500) { clearTimeout(t); if (x) mesaj.textContent = x; mesaj.classList.toggle('es-vede', !!x); if (x && ms) t = setTimeout(() => mesaj.classList.remove('es-vede'), ms); },
    fulgera() { fulger.getAnimations().forEach(a => a.cancel()); fulger.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: 'ease' }); },
    final(c, m, r) { motiv.textContent = m; total.textContent = numar(Math.floor(c.scor)); detalii.textContent = [`${Math.floor(c.dist)} m`, `${c.monede} monede`, `record ${numar(Math.max(r.record || 0, Math.floor(c.scor)))}`, ...r.premiu > 0 ? [`+${numar(r.premiu)} Stardust`] : []].join(' · '); this.arata('final'); }, opreste() { clearTimeout(t); },
  };
}
