/* Un altfel de răspuns: 7 întrebări pe zi, scrii singur răspunsul, iar cu cât e mai rar, cu atât mai bine. Fiecare răspuns bun îi rupe lui Selly o bandă. */
import { h, pune, icoana, numar } from '/nibiru/arcade/nucleu/dom.js';
import { butonSunet } from '/nibiru/arcade/nucleu/buton-sunet.js';
import { PUNCTE, pentru } from './intrebari.js';
import { cauta, curat, setulZilei, setLiber, ziua, SAPTE } from './potrivire.js';
import { rupe, lipeste, tic } from './sunete.js';

const SECUNDE = 25, B = '/nibiru/arcade/jocuri/gang/img/';
const TREPTE = [
  ['Vorbă de clacă', ['Asta o știe și vecina.', 'Primul gând al tuturor.', 'Carafă a căscat.']],
  ['Autocorect', ['Aproape original.', 'Au mai zis-o câțiva. Mulți.']],
  ['Vlogger', ['Bun. Banda s-a rupt.', 'Merge și-n vlog.']],
  ['Gang', ['Trupa te vrea înapoi.', 'Răspuns de om care nu doarme.']],
  ['Hâtz!', ['Dorian a ridicat din sprâncene.', 'Cine te-a învățat asta?']],
  ['Un altfel de răspuns', ['Nimeni n-a zis asta. Niciodată.', 'Contabilul plânge de fericire.']],
];
const FINAL = [[0, 'Selly rămâne la Carafă', 'Alina l-a pus în vitrină. Mai vino mâine cu foarfeca.'], [2, 'I-ai dezlegat un picior', 'Sare într-un picior spre ușă. Îl ajunge bunica.'], [4, 'Aproape liber', 'A scăpat până la poartă. Câinele avea altă părere.'], [6, 'L-ai salvat pe Selly', 'E în dubă, cu tortul Alinei pe genunchi.'], [7, 'Mare salvare de gang', 'Nici Dorian Popa n-a făcut-o mai curat.']];
const unul = l => l[Math.floor(Math.random() * l.length)], stai = ms => new Promise(r => setTimeout(r, ms));
/* Unde stau cele 7 benzi pe Selly: [stânga %, sus %, lățime %, rotire]. Prima ruptă e cea de la gură, ultima. */
const BENZI = [[-2, 86, 104, -4], [2, 72, 98, 7], [-1, 79, 102, 2], [6, 63, 88, -9], [0, 67, 100, 5], [8, 56, 84, -3], [30, 45.5, 27, -4]];

export default async function (gazda) {
  const s = gazda.salvat, lista = pentru(gazda.major ? 18 : 14), radacina = h('div.gn'), oprite = []; let oprit = false, ceas = 0, tura = 0;
  gazda.scena.append(radacina);
  const la = (t, e, f) => { t.addEventListener(e, f); oprite.push(() => t.removeEventListener(e, f)); };
  /* Când se deschide tastatura, jocul se strânge în ce a rămas din ecran, ca întrebarea să se vadă mereu. */
  let vv = window.visualViewport, rama = null; try { if (frameElement) { vv = parent.visualViewport ?? vv; rama = frameElement; } } catch { /* altă adresă */ }   // în ramă, tastatura micșorează doar pagina-mamă
  const incape = () => {
    const deSus = rama?.getBoundingClientRect().top ?? 0, sus = Math.max(0, (vv?.offsetTop ?? 0) - deSus), jos = Math.min(innerHeight, (vv ? vv.offsetTop + vv.height : innerHeight) - deSus), inalt = Math.max(200, jos - sus);
    radacina.style.setProperty('--h', inalt + 'px'); radacina.style.transform = `translateY(${sus}px)`; radacina.classList.toggle('strans', inalt < 520);
  };
  if (vv) { la(vv, 'resize', incape); la(vv, 'scroll', incape); } la(window, 'resize', incape); incape();
  for (const n of ['titlu', 'pivnita']) new Image().src = B + n + '.webp';

  const selly = (ramase, cls = '') => h('div.gn-selly' + cls, h('img.om', { src: '/nibiru/arcade/comun/imagini/artisti/selly.webp', alt: 'Selly, legat cu bandă roșie' }), BENZI.map(([x, y, l, r], i) => h('img.banda' + (i < SAPTE - ramase ? '.rupta' : ''), { src: `${B}banda${i + 1}.webp`, alt: '', stil: { left: x + '%', top: y + '%', width: l + '%', '--r': r + 'deg' } })));
  const sus = (...x) => h('div.gn-sus', h('a.gn-iesi', { href: '#/jocuri', 'aria-label': 'Înapoi la jocuri' }, icoana('inapoi')), ...x, butonSunet('gn-sunet'));
  const astazi = () => s.zi === ziua() && Array.isArray(s.azi) ? s.azi : null;

  function inceput() {
    const azi = astazi(), gata = azi?.length >= SAPTE && azi, rest = !gata && azi?.length;
    pune(radacina, sus(), h('div.gn-afis', h('img.gn-titlu', { src: B + 'titlu.webp', alt: 'Un altfel de răspuns' }), selly(SAPTE),
      h('div.gn-jos', h('p.gn-intro', 'Alina Carafă l-a răpit pe Selly. Îl dezlegi cu răspunsuri la care nu s-a gândit nimeni.'),
        gata ? h('button.gn-b', { onclick: () => rezultat(gata, false) }, 'Vezi rezultatul de azi') : h('button.gn-b', { onclick: () => porneste(setulZilei(ziua(), lista), true, azi ?? []) }, rest ? `Continuă: ${rest + 1} din ${SAPTE}` : 'Salvează-l pe Selly'),
        h('button.gn-b2', { onclick: () => porneste(setLiber(lista), false) }, 'Tură liberă'),
        h('p.gn-mic', gata ? 'Mâine vin alte 7 întrebări. Tura liberă nu schimbă recordul.' : '7 întrebări pe zi, câte 25 de secunde fiecare.')))); // prettier-ignore
  }

  async function porneste(set, zilnic, date = []) {
    const eu = ++tura, note = [...date]; if (zilnic) gazda.tura(); lipeste();
    for (const q of set) new Image().src = B + q.scena + '.webp';
    /* Răspunsul dat rămâne dat: dacă ieși la jumătate, continui de unde ai rămas. */
    for (let i = note.length; i < set.length; i++) { const n = await intrebare(set[i], i, note); if (oprit || eu !== tura) return; note.push(n); if (zilnic) { s.zi = ziua(); s.azi = [...note]; gazda.tine(); } }
    rezultat(note, zilnic, !zilnic);
  }

  const ramaseDupa = note => SAPTE - note.filter(n => n[2] >= 2).length, puncte = note => note.reduce((t, n) => t + (PUNCTE[n[2]] ?? 0), 0);

  function intrebare(q, i, note) {
    return new Promise(gata => {
      const camp = h('input.gn-camp', { type: 'text', maxlength: 40, autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', enterkeyhint: 'send', placeholder: 'Scrie un răspuns', 'aria-label': 'Răspunsul tău' });
      const zi = h('div.gn-zi', { role: 'status' }), sfoara = h('i'), sec = h('b', SECUNDE), om = selly(ramaseDupa(note), '.mic'), incercate = new Set();
      const forma = h('form.gn-forma', { onsubmit: e => { e.preventDefault(); verifica(); } }, camp, h('button.gn-b', 'Zic asta'));
      const cadru = h('div.gn-tura', h('div.gn-scena', { stil: { 'background-image': `url(${B}${q.scena}.webp)` } }, om, h('span.gn-scor', numar(puncte(note)))), h('div.gn-foaie', h('div.gn-cap', h('span', `${i + 1} din ${SAPTE}`), h('div.gn-timp', sfoara), sec), h('h2', q.text), h('p.gn-gluma', q.gluma), forma, zi));
      pune(radacina, sus(), cadru); camp.focus({ preventScroll: true });
      const t0 = performance.now(); let terminat = false, ultima = SECUNDE;
      const pas = () => {
        if (terminat || oprit) return; const r = SECUNDE - (performance.now() - t0) / 1000, sc = Math.max(0, Math.ceil(r)); sfoara.style.transform = `scaleX(${Math.max(0, r / SECUNDE)})`;
        if (sc !== ultima) { ultima = sc; sec.textContent = sc; if (sc <= 5 && sc) { tic(); cadru.classList.add('graba'); } } if (r <= 0) incheie(null); else ceas = requestAnimationFrame(pas);
      }; ceas = requestAnimationFrame(pas);
      function verifica() {
        const text = camp.value.trim(), c = curat(text); if (!c || terminat) return; const r = cauta(q, text); if (r) return incheie(r);
        zi.textContent = incercate.has(c) ? 'Tot nu e pe listă. Altceva!' : unul(['Nu e pe lista lui Carafă. Zi altceva!', 'Nimeni din trupă n-a înțeles. Mai încearcă!', 'Nu se pune. Ai timp, zi alta!']); incercate.add(c);
        forma.classList.remove('nu'); void forma.offsetWidth; forma.classList.add('nu'); gazda.vibreaza(40); camp.select();
      }
      async function incheie(r) {
        if (terminat) return; terminat = true; cancelAnimationFrame(ceas); const t = r?.treapta ?? -1, rar = unul(q.raspunsuri.filter(x => x.treapta === 5 && x !== r)), ruptura = t >= 2;
        camp.blur(); cadru.classList.add('aflat', 't' + Math.max(0, t)); if (ruptura) { const b = om.querySelectorAll('.banda:not(.rupta)')[0]; b?.classList.add('rupta', 'acum'); rupe(); gazda.vibreaza(60); } else r ? gazda.sunet.bine() : gazda.sunet.pierdut(); if (t === 5) gazda.sunet.castig();
        const inainte = h('button.gn-b', { onclick: () => { gata([q.id, r?.nume ?? '', t]); } }, i + 1 < SAPTE ? 'Următoarea' : 'Vezi ce-ai făcut');
        pune(cadru.querySelector('.gn-foaie'), h('div.gn-raspuns', h('p.gn-spus', r ? r.nume : 'Timpul a expirat'), h('h2.gn-treapta', r ? TREPTE[t][0] : 'Mut ca Selly'), r && h('b.gn-plus', '+' + PUNCTE[t])), h('p.gn-gluma', r ? unul(TREPTE[t][1]) : 'Măcar tu n-ai bandă la gură.'), t !== 5 && h('p.gn-rar', 'Un răspuns de 100: ', h('b', rar.nume)), inainte);
        await stai(350); if (!oprit) inainte.focus({ preventScroll: true });
      }
    });
  }

  function rezultat(note, zilnic, liber = false) {
    const scor = puncte(note), ramase = ramaseDupa(note), rupte = SAPTE - ramase, [, titlu, text] = [...FINAL].reverse().find(f => rupte >= f[0]);
    const proaspat = zilnic, inchisa = proaspat || liber ? gazda.incheie(liber ? 0 : scor, { rupte }, liber ? { stele: 0, premiu: 0 } : undefined) : null, r = proaspat ? inchisa : null;   // și tura liberă se încheie: de acolo vin punctele Nibiru ale zilei
    rupte >= 4 ? gazda.sunet.castig() : proaspat || liber ? gazda.sunet.bine() : null;
    const trimis = `Un altfel de răspuns: ${scor} din 700. ${titlu}, ${rupte} ${rupte === 1 ? 'bandă ruptă' : 'benzi rupte'} din 7.\n${note.map(n => n[2] < 0 ? '·' : PUNCTE[n[2]]).join(' | ')}\n${location.origin}/nibiru/#/play/gang`;
    const trimite = h('button.gn-b', { onclick: async () => { try { if (navigator.share) await navigator.share({ text: trimis }); else { await navigator.clipboard.writeText(trimis); trimite.textContent = 'Copiat. Dă-l mai departe!'; } } catch { /* a renunțat */ } } }, 'Trimite-l în grup');
    pune(radacina, sus(), h('div.gn-final', h('div.gn-scena', { stil: { 'background-image': `url(${B}${rupte >= 6 ? 'duba' : 'pivnita'}.webp)` } }, selly(ramase, '.mare')),
      h('div.gn-foaie', h('h2.gn-treapta', titlu), h('p.gn-gluma', text), h('div.gn-total', h('b', numar(scor)), h('span', 'din 700'), r && h('em', r.record && r.vechi ? 'Record nou' : `+${numar(r.total)} Stardust`)),
        h('ol.gn-lista', note.map(n => h('li.t' + Math.max(0, n[2]), h('span', n[1] || 'fără răspuns'), h('small', n[2] < 0 ? '' : TREPTE[n[2]][0]), h('b', PUNCTE[n[2]] ?? 0)))),
        h('div.gn-doua', trimite, h('button.gn-b2', { onclick: () => porneste(setLiber(lista), false) }, liber ? 'Altă tură liberă' : 'Tură liberă'))))); // prettier-ignore
  }
  inceput();
  return { opreste() { oprit = true; tura++; cancelAnimationFrame(ceas); oprite.forEach(f => f()); radacina.remove(); } };
}
