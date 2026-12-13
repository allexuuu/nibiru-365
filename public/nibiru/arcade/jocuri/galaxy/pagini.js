/* Paginile de peste joc: Roata NIBIRU, jackpotul, rotirile automate și tabelul de câștiguri. */
import { centrat } from '../../nucleu/pete2d.js';
import { h, pune, numar } from '../../nucleu/dom.js';
import { SIMBOLURI, LINII, WILD, BONUS, IMPRASTIAT, ROATA, POTURI, SANSA_POT, MAXIM, trageRoata } from './motor.js';
import { norocos } from '../racheta/sansa.js';
import { CULORI, poza } from './role.js';
import { fise, fisa } from '../racheta/fise.js';
const TUR = Math.PI * 2, pagina = (...c) => h('div.ga-pagina', c), zar = n => Math.floor(norocos() * n);
export function roata(S, auto) {
  const pz = h('canvas'), g = pz.getContext('2d'), n = ROATA.length, R = 320, titlu = h('h2'), text = h('p'), buton = h('button.ga-mare'), el = pagina(h('div.ga-roata', titlu, text, h('div.ga-disc', pz, h('i'), h('b', 'NIBIRU')), buton, h('p.ga-mic', 'Feliile au aceeași mărime, dar nu și aceeași șansă. Șansele sunt la „i”.'))); let unghi = 0; pz.width = pz.height = R * 2; pz.className = 'ga-rota'; g.translate(R, R);
  const FEL = ['#ff3fa4', '#2a0b44', '#c4157a', '#3a1050', '#ff6fbd', '#24083a', '#e0147f', '#4a1466'];
  const deseneaza = () => { ROATA.forEach((w, i) => { const a = (i - .5) * TUR / n - TUR / 4, c = g.createRadialGradient(0, 0, R * .2, 0, 0, R); c.addColorStop(0, FEL[i]); c.addColorStop(1, i % 2 ? '#12041e' : '#7a0a48'); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, a, a + TUR / n); g.closePath(); g.fillStyle = c; g.fill(); g.strokeStyle = '#ffc62e'; g.lineWidth = 5; g.stroke(); g.save(); g.rotate(i * TUR / n); centrat(g); g.font = '76px Anton, sans-serif'; g.fillStyle = w.x >= 10 ? '#ffe36b' : '#fff'; g.fillText('×' + w.x, 0, -R * .7); if (w.plus) { g.font = '700 40px Barlow, sans-serif'; g.fillStyle = '#ffd6ee'; g.fillText(`+${w.plus} rotiri`, 0, -R * .5); } g.restore(); }); for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#fff6c2' : '#ffc62e'; g.beginPath(); g.arc(Math.cos(i * TUR / 24) * (R - 12), Math.sin(i * TUR / 24) * (R - 12), 7, 0, TUR); g.fill(); } };
  deseneaza(); document.fonts?.ready.then(deseneaza);
  return { el, invarte: b => new Promise(gata => {
    titlu.textContent = `${b.gratis} ROTIRI GRATUITE`; text.textContent = `${b.n} planete NIBIRU! Învârte roata: ea spune de câte ori se înmulțesc câștigurile.`; buton.disabled = false; buton.textContent = 'ÎNVÂRTE ROATA'; el.classList.add('da'); S.fanfara();
    buton.onclick = () => {
      buton.disabled = true; S.clic(); const i = trageRoata(), pas = 360 / n; unghi += 2160 + (720 - i * pas - unghi % 360) % 360 + (Math.random() - .5) * pas * .6; pz.style.transform = `rotate(${unghi}deg)`; for (let k = 0; k < 40; k++) setTimeout(() => el.isConnected && S.tic(), 40 * k + .8 * k ** 3);
      setTimeout(() => { const w = ROATA[i]; S.fanfara(); text.textContent = `Câștigurile se înmulțesc cu ${w.x}${w.plus ? `, plus ${w.plus} rotiri` : ''}`; buton.textContent = 'ÎNCEPE'; buton.disabled = false; buton.onclick = () => { el.classList.remove('da'); gata(w); }; if (auto()) setTimeout(() => el.classList.contains('da') && buton.click(), 1800); }, 5150);
    }; if (auto()) setTimeout(() => !buton.disabled && buton.click(), 1500);
  }) };
}
/* Rezultatul e deja tras și scris pe ecran; planetele doar îl arată. Celelalte premii apar cel mult o dată, ca să nu pară că erai aproape de ele. */
export function jackpot(S, auto) {
  const text = h('p'), planete = h('div.ga-planete'), stransi = h('div.ga-stransi'), el = pagina(h('div.ga-pot', h('h2', 'JACKPOT NIBIRU'), text, planete, stransi));
  return { el, joaca: (castiga, pariu) => new Promise(res => {
    const sir = POTURI.flatMap((_, i) => Array(i === castiga ? 2 : zar(2)).fill(i)); for (let i = sir.length; i-- > 1;) { const j = zar(i + 1); [sir[i], sir[j]] = [sir[j], sir[i]]; } sir.push(castiga); const cate = [0, 0, 0, 0], semne = POTURI.map(() => h('i')); let k = 0, gata = false;
    text.textContent = 'Premiul e deja tras la sorți. Deschide planetele și îl vezi.'; pune(stransi, POTURI.map((p, i) => h('span.n' + i, h('b', p.nume), ' ', fisa(), ` ${numar(p.ori * pariu)}`, semne[i])).reverse());
    const deschide = b => { if (gata || b.dataset.v) return; const v = sir[k++]; b.dataset.v = v; cate[v]++; b.className = 'deschis n' + v; pune(b, h('b', POTURI[v].nume)); S.deschide(cate[v]); semne[v].textContent = '●'.repeat(cate[v]); if (cate[v] < 3) return; gata = true; S.jackpot(); for (const x of planete.children) x.classList.add(x.dataset.v == v ? 'bun' : 'stins'); text.textContent = `JACKPOT ${POTURI[v].nume}: ${fise(POTURI[v].ori * pariu)}`; setTimeout(() => { el.classList.remove('da'); res(POTURI[v].ori * pariu); }, 2200); };
    pune(planete, Array.from({ length: 12 }, (_, i) => h('button', { 'aria-label': 'Planeta ' + (i + 1), onclick: e => deschide(e.currentTarget) }, h('img', { src: poza(BONUS), alt: '' })))); el.classList.add('da');
    if (auto()) { const singur = () => { if (gata || !el.isConnected) return; const l = [...planete.children].filter(b => !b.dataset.v); deschide(l[zar(l.length)]); setTimeout(singur, 750); }; setTimeout(singur, 1200); }
  }) };
}
export function automate(alege) {
  const el = pagina(h('div.ga-carton', h('h2', 'Rotiri automate'), h('div.ga-optiuni', [10, 25, 50, 100].map(n => h('button', { onclick: () => { el.classList.remove('da'); alege(n); } }, n))), h('p.ga-mic', 'Se opresc singure când nu-ți mai ajung fisele. Le oprești și tu, din AUTO.'), h('button.ga-mare.alt', { onclick: () => el.classList.remove('da') }, 'ÎNCHIDE'))); return el;
}
export function castiguri() {
  const tabel = h('div.ga-tabel'), reguli = h('div.ga-reguli'), p = (...c) => h('p', c), b = t => h('b', t);
  const linii = h('div.ga-linii', LINII.map((l, nr) => { const c = h('canvas'); c.width = 100; c.height = 80; const g = c.getContext('2d'); for (let i = 0; i < 20; i++) { const r = i % 5, k = Math.floor(i / 5); g.fillStyle = l[r] === k ? CULORI[nr] : 'rgba(255,255,255,.1)'; g.fillRect(r * 20 + 2, k * 20 + 2, 16, 16); } return c; }));
  const el = pagina(h('div.ga-carton.lat_', h('h2', 'Câștiguri'), tabel, h('h3', 'Cele 14 linii'), linii, reguli, h('button.ga-mare', { onclick: () => el.classList.remove('da') }, 'ÎNAPOI LA JOC')));
  return { el, deschide(pariu) {
    const sume = l => l.map(n => numar(n * pariu)).join(' / '), imp = Object.values(IMPRASTIAT), rand = k => h('div' + (k === WILD ? '.tot' : ''), h('img', { src: poza(k), alt: '' }), h('div', k === WILD ? [b('JOKER · astronautul NIBIRU'), ' înlocuiește orice simbol în afară de BONUS'] : b(SIMBOLURI[k].nume), [5, 4, 3].map(n => [h('br'), h('i', n + '×'), ' ', fisa(), ' ' + numar(Math.round(SIMBOLURI[k].plata[n - 3] * pariu / LINII.length))])));
    pune(tabel, h('div.tot', h('img', { src: poza(BONUS), alt: '' }), h('div', b('BONUS · planeta NIBIRU'), h('br'), `3, 4 sau 5 oriunde pe role: ${imp[0].gratis}, ${imp[1].gratis} sau ${imp[2].gratis} rotiri gratuite și ${sume(imp.map(x => x.ori))} fise. Roata NIBIRU spune de câte ori se înmulțesc câștigurile din ele.`)), [9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map(rand));
    pune(reguli, p(`Câștigurile sunt pentru pariul de acum, ${fise(pariu)}. O linie câștigă dacă simbolurile la fel pornesc de la prima rolă și merg spre dreapta. Dacă are mai multe câștiguri, îl iei pe cel mai mare.`), p(b('JOKER:'), ' astronautul de pe rolele 2–5 se întinde pe toată rola. ', b('În rotirile gratuite rămâne lipit'), ' până la ultima rotire.'),
      p(b('Roata NIBIRU'), ` (șansele reale): ${ROATA.map(w => `×${w.x}${w.plus ? ` și ${w.plus} rotiri` : ''}: ${w.p}%`).join(' · ')}. În rotirile gratuite, 3 sau mai multe planete NIBIRU mai dau 5 rotiri.`), p(b('Jackpot NIBIRU:'), ` poate porni la orice rotire plătită (cam o dată la ${Math.round(1 / SANSA_POT)} de rotiri). Premiul se trage la sorți dinainte, planetele doar îl arată. ${POTURI.map(j => `${j.nume} ${j.ori}× pariul (${j.p}%)`).join(' · ')}.`),
      p('În medie aparatul dă înapoi ', b('95,5%'), ' din fisele pariate, după o probă de 400 de milioane de rotiri. Din 100 de rotiri, cam 80 nu dau nimic și 5 dau înapoi mai puțin decât pariul. Cu cât joci mai mult, cu atât rămâi cu mai puțin. La o rundă nu poți lua mai mult de ', numar(MAXIM), ' × pariul.'), p('Telefonul tău trage la sorți fiecare rotire, separat de cele dinainte. Când rămâi fără fise, primești altele, gratis.')); el.classList.add('da');
  } };
}
