/* Planetuțe: potrivești trei planete. Niveluri fără sfârșit și ajutoare. La 18 ani ajutoarele vin și din Păcănelele Cosmice (fise de joacă, fără valoare);
   sub 18 ani sau cu CU_PARIURI = false (arcade.js), aparatul nu există: fiecare 3 stele aduc un ajutor, știut dinainte. */
import { h, pune, icoana, numar, svg } from '../../nucleu/dom.js';
import { stare, salveaza, azi } from '../../nucleu/stare.js';
import { nota, suflu, sunet, vibreaza } from '../../nucleu/sunet.js';
import { Tabla, nivelul, N, rc, loc, vecine } from './tabla.js';
import { desenator, PLANETE, SEMNE } from './desen.js';
const stai = ms => new Promise(r => setTimeout(r, ms)), zar = n => Math.floor(Math.random() * n), ton = n => 523.25 * 2 ** (n / 12);
const CUVINTE = ['', '', 'Bravo!', 'Super!', 'Uau!', 'Fantastic!', 'GALACTIC!', 'SUPERNOVA!'], CULORI = ['#ffe36b', '#5fd0ff', '#ff7ac2', '#7dffc9', '#c09bff', '#ffb08a'], NUMESP = { rand: 'Rachetă!', col: 'Rachetă!', bomba: 'Bombă!', gaura: 'Gaură neagră!' }, PUNCTE = { rand: 60, col: 60, bomba: 100, gaura: 200 };
const linii = (...d) => svg('svg', { viewBox: '0 0 24 24', class: 'ic' }, d.map(x => svg('path', { d: x })));
const AJUTOARE = [
  { id: 'ciocan', nume: 'Ciocan', sfat: 'Atinge o planetuță ca s-o spargi', semn: () => linii('M14 4l6 6-3 3-6-6z', 'M11 7L4 14l2 2 2 2 7-7', 'M8 18l-4 2 2-4') }, { id: 'racheta', nume: 'Rachetă', sfat: 'Atinge un rând ca să-l ștergi', semn: () => linii('M12 2c3.5 2.5 5 6 5 10l-2.5 4h-5L7 12c0-4 1.5-7.5 5-10z', 'M10.2 9.5a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0', 'M9.5 16l-2 4 3-1.5M14.5 16l2 4-3-1.5') },
  { id: 'amesteca', nume: 'Amestecă', semn: () => linii('M3 7h4c4 0 6 10 10 10h4M3 17h4c4 0 6-10 10-10h4', 'M18 4l3 3-3 3M18 14l3 3-3 3') }, { id: 'mutari', nume: '+5 mutări', semn: () => linii('M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 'M12 8v8M8 12h8') },
];
const S = {
  sparge(k) { const f = ton([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28][Math.min(k, 12)]); nota(f, .16, { vol: .28 }); nota(f * 2, .09, { tip: 'sine', vol: .1, dupa: .03 }); }, raza() { nota(1100, .32, { tip: 'sawtooth', vol: .12, spre: 130 }); suflu(.25, { vol: .15, frec: 3000 }); }, magie() { [0, 4, 7, 11, 14, 19].forEach((n, i) => nota(ton(n + 12), .2, { tip: 'sine', vol: .14, dupa: i * .04 })); },
  naste() { [7, 12, 16].forEach((n, i) => nota(ton(n), .18, { vol: .2, dupa: i * .07 })); }, stea(i) { nota(ton(12 + i * 5), .35, { vol: .25 }); },
};

/* Căsuța spre care s-a tras: contează direcția în care degetul a mers mai mult. */
function vecinul(rand, col, dx, dy) {
  const peLat = dx * dx > dy * dy;
  return [rand + (peLat ? 0 : Math.sign(dy)), col + (peLat ? Math.sign(dx) : 0)];
}

export default async function (gazda) {
  const sal = gazda.salvat, nr = (x, d, max = 1e6) => Number.isInteger(x) && x >= 0 ? Math.min(x, max) : d;
  const cont = { fise: nr(sal.fise, 3), max: Math.max(1, nr(sal.max, 1, 9999)), acum: nr(sal.acum, 1, 9999), vazut: !!sal.vazut, zi: sal.zi, cutie: nr(sal.cutie, 0, 2), urm: nr(sal.urm, 0, 3), stele: Object.fromEntries(Object.entries(sal.stele ?? {}).filter(([k, v]) => /^\d{1,4}$/.test(k) && v >= 1 && v <= 3)), ajutor: Object.fromEntries(AJUTOARE.map(a => [a.id, nr(sal.ajutor?.[a.id], 1, 999)])) };
  const tine = () => { Object.assign(sal, cont); gazda.tine(); }, cuAparat = gazda.noroc, stele = () => Object.values(cont.stele).reduce((a, b) => a + b, 0);
  let niv, mutari = 0, scor = 0, stranse = new Map(), ocupat = true, gata = false, unealta = null, indiciuT, apas = null, oprit = false, asteapta = [], pocnet = 0;
  const st = { tabla: null, ales: null, indiciu: null };

  /* ---- ecranul ---- */
  const pz = h('canvas'), praf = h('b', '0'), nivB = h('b', '1'), mutB = h('b', '0'), mut = h('div.pl-mutari', h('small', 'MUTĂRI'), mutB), tinte = h('div.pl-tinte'), bara = h('i'), stB = [1, 2, 3].map(() => h('span', '★')), scB = h('b', '0'), cuvant = h('div.pl-cuvant'), sfat = h('div.pl-sfat'), ajut = h('div.pl-ajutoare'), anunt = h('div.pl-anunt'), ploi = h('div.pl-ploaie'), fiseT = h('em', '0');
  const sun = h('button.pl-ic', { 'aria-label': 'Sunet', onclick: () => { stare.setari.sunet = !stare.setari.sunet; salveaza(); semnSunet(); } }), semnSunet = () => pune(sun, linii('M4 9.5v5h3.5L12 19V5L7.5 9.5z', stare.setari.sunet ? 'M15 9c1.6 1.6 1.6 4.4 0 6M17.6 6.6c3 3 3 7.8 0 10.8' : 'M15.5 9.5l5 5m0-5l-5 5')); semnSunet();
  const pagina = (clasa, ...c) => h('div.pl-pagina' + clasa, h('div.pl-carton', c)), butoane = h('div.pl-niveluri'), finT = h('h2'), finS = h('div.pl-stele', [0, 1, 2].map(() => h('span', '★'))), finP = h('p.pl-fin'), finR = h('div.pl-rasplata'), fin1 = h('button.pl-mare'), fin2 = h('button.pl-mare.alt');
  const inapoi = () => { inchide(); if (gata) deschide(pgFin); }, pgHarta = pagina('', h('h2', 'Harta galaxiei'), butoane, h('button.pl-mare', { onclick: inapoi }, 'ÎNAPOI LA JOC')), pgFin = pagina('', finT, finS, finP, finR, fin1, fin2);
  const pgCum = pagina('', h('h2', 'Cum se joacă'), h('ol', h('li', h('b', 'Mută o planetuță'), ' lângă alta ca să faci un rând de ', h('b', '3 la fel'), '. Ele dispar și cad altele.'), h('li', h('b', '4 la rând'), ' fac o ', h('b', 'Rachetă'), ': șterge tot rândul sau toată coloana.'), h('li', h('b', 'Formă de L sau T'), ' face o ', h('b', 'Bombă'), ' care sparge tot în jur.'), h('li', h('b', '5 la rând'), ' fac o ', h('b', 'Gaură neagră'), ': mut-o peste o planetuță și le înghite pe toate de culoarea ei.'), h('li', 'Ai un număr de mutări ca să strângi ce cere nivelul. Câte îți rămân se transformă în rachete!')),
    cuAparat ? h('p', 'Pentru fiecare stea primești ', h('b', 'o fisă de joacă'), '. Cu fisele învârți la ', h('b', 'Păcănelele Cosmice'), ' și câștigi ajutoare.') : h('p', 'La fiecare ', h('b', '3 stele'), ' primești un ', h('b', 'ajutor'), '.'), cuAparat && h('p.pl-mic', 'Fisele de joacă nu se cumpără, nu se schimbă în bani și nu devin puncte Nibiru.'), h('button.pl-mare', { onclick: () => { cont.vazut = true; tine(); inapoi(); } }, 'HAI SĂ JUCĂM!'));
  const ap = cuAparat && (await import('./aparat.js')).aparat({ cont, inchide: inapoi, anunta: spune, ploaie, castiga(p) { cont.fise += p.fise | 0; for (const k in p.ajutor) cont.ajutor[k] += p.ajutor[k]; tine(); fise(); ajutoarele(); } });
  const laAparat = h('button.pl-laaparat', { onclick: () => { deschide(ap.el); ap.improspateaza(); } }, h('img', { src: '/nibiru/arcade/comun/imagini/wild.webp', alt: '' }), h('span', h('b', 'PĂCĂNELE COSMICE'), h('small', 'Ai ', fiseT, ' fise de joacă · câștigi ajutoare')));
  const cutie = h('div.pl-laaparat.pl-cutie');
  const rad = h('div.pl', h('div.pl-cer'), h('div.pl-app', h('header.pl-sus', h('a.pl-ic', { href: '#/jocuri', 'aria-label': 'Înapoi la jocuri' }, icoana('inapoi')), h('h1', h('b', 'NIBIRU'), h('span', 'PLANETE')), h('span.pl-chip', { 'aria-label': 'Stelele tale' }, '★ ', praf), sun, h('button.pl-ic', { 'aria-label': 'Cum se joacă', onclick: () => deschide(pgCum) }, h('b', '?'))),
    h('section.pl-hud', h('button.pl-nivel', { 'aria-label': 'Harta nivelelor', onclick: harta }, h('small', 'NIVEL'), nivB), mut, tinte), h('div.pl-bara', bara, stB, scB), h('section.pl-tabla', pz, cuvant, sfat), ajut, cuAparat ? laAparat : cutie, cuAparat && h('p.pl-un', 'Fisele sunt doar de joacă: nu sunt bani și nu devin puncte Nibiru.')), pgHarta, pgFin, pgCum, ap?.el, anunt, ploi);
  gazda.scena.append(rad); const D = await desenator(pz, st);

  /* ---- mărunțișuri ---- */
  const reia = (el, clasa) => { el.classList.remove(clasa); el.getBoundingClientRect(); el.classList.add(clasa); };
  function deschide(p) { inchide(); p.classList.add('da'); } function inchide() { for (const p of rad.querySelectorAll('.pl-pagina.da')) p.classList.remove('da'); }
  function spune(t, ms = 2200) { anunt.textContent = t; anunt.classList.add('da'); clearTimeout(spune.t); spune.t = setTimeout(() => anunt.classList.remove('da'), ms); }
  function striga(t, cul = CULORI[zar(6)]) { cuvant.textContent = t; cuvant.style.color = cul; reia(cuvant, 'da'); }
  function ploaie(n, semn) { for (let i = 0; i < n; i++) { const e = h('i', { stil: { left: Math.random() * 100 + '%', 'animation-duration': 1.2 + Math.random() * 1.4 + 's', 'animation-delay': Math.random() * .6 + 's' } }, semn); ploi.append(e); setTimeout(() => e.remove(), 3400); } }
  function sold(sare) { praf.textContent = numar(stele()); if (sare) reia(praf.parentNode, 'sare'); }
  function fise() { fiseT.textContent = cont.fise; laAparat.classList.toggle('are', cont.fise > 0); if (!cuAparat) pune(cutie, AJUTOARE[cont.urm].semn(), h('span', h('b', 'Urmează: ' + AJUTOARE[cont.urm].nume), h('small', h('i', '★'.repeat(cont.cutie)), h('em', '★'.repeat(3 - cont.cutie)), ' un ajutor la 3 stele'))); }
  /* fără aparat: la fiecare 3 stele, ajutorul arătat dinainte */
  function laCutie(s) { const luate = []; for (cont.cutie += s; cont.cutie > 2; cont.cutie -= 3) { const a = AJUTOARE[cont.urm]; cont.ajutor[a.id]++; cont.urm = (cont.urm + 1) % 4; luate.push(a.nume); } return luate; }
  const cazut = () => new Promise(r => asteapta.push(r)), muta = (p, x, y, d) => new Promise(gata => { p.mers = { x0: p.x, y0: p.y, x, y, t: 0, d, gata }; });
  const ramas = k => Math.max(0, niv.cere.get(k) - (stranse.get(k) | 0)), implinit = () => niv.cere.size ? [...niv.cere.keys()].every(k => !ramas(k)) : scor >= niv.praguri[0];
  function arata(primul) {
    nivB.textContent = niv.n; mutB.textContent = mutari; mut.classList.toggle('putine', mutari <= 3 && !gata); scB.textContent = numar(scor);
    for (const t of tinte.children) { const k = +t.dataset.k, r = k === 7 ? Math.max(0, niv.praguri[0] - scor) : ramas(k), b = t.querySelector('b'), text = numar(r); if (!primul && k !== 7 && b.textContent !== text) reia(t, 'sare'); b.textContent = text; t.classList.toggle('da', !r); }
    const la = s => Math.min(100, s / (niv.praguri[2] * 1.08) * 100); bara.style.width = `calc(${la(scor)}% - 6px)`; stB.forEach((s, i) => { const da = scor >= niv.praguri[i]; s.style.left = la(niv.praguri[i]) + '%'; if (da && !s.classList.contains('da') && !primul) S.stea(i); s.classList.toggle('da', da); });
  }
  function indiciu() { clearTimeout(indiciuT); st.indiciu = null; indiciuT = setTimeout(() => { if (!ocupat && !gata) st.indiciu = st.tabla.mutare(); }, 5000); }
  function faraIndiciu() { clearTimeout(indiciuT); st.indiciu = null; }
  const liber = () => { ocupat = false; indiciu(); };

  /* ---- nivelul ---- */
  async function porneste(n) {
    niv = nivelul(n); cont.acum = n; tine(); mutari = niv.mutari; scor = 0; stranse = new Map(); ocupat = true; gata = false; unealta = null; st.ales = null; faraIndiciu(); D.curata(); st.tabla = new Tabla(niv.feluri);
    const tinta = (k, text, sub) => h('div.pl-tinta', { 'data-k': k }, h('img', { src: SEMNE[k], alt: k < 6 ? PLANETE[k].nume : '' }), h('b', text), sub && h('span', sub)); pune(tinte, niv.cere.size ? [...niv.cere].map(([k, c]) => tinta(k, c)) : tinta(7, numar(niv.praguri[0]), 'scor'));
    arata(true); ajutoarele(); sfatul(); inchide(); striga('Nivelul ' + n, '#ffe36b'); S.naste(); await cazut(); liber();
  }
  /* Sparge locurile date; piesele speciale atinse explodează și ele, val după val. */
  async function sparge(locuri, serie, apara = new Set()) {
    let acum = [...new Set(locuri)], val = 0, n = 0; const facute = new Set();
    while (acum.length) {
      const urm = []; for (const i of acum) {
        const p = st.tabla.p[i]; if (!p || facute.has(i) || apara.has(i)) continue; facute.add(i); n++;
        if (p.sp) { const l = st.tabla.atinse(i); urm.push(...l); if (p.sp === 'rand' || p.sp === 'col') { D.efect(p.sp, i); S.raza(); D.zguduie(5); } else if (p.sp === 'bomba') { D.efect('cerc', i, { raza: 1.8 }); sunet.bum(); D.zguduie(10); vibreaza(40); } else { D.efect('fulger', i, { spre: l }); S.magie(); D.zguduie(8); } }
        st.tabla.p[i] = null; D.sparge(p, i); if (p.k >= 0) stranse.set(p.k, (stranse.get(p.k) | 0) + 1); scor += 20 * serie;
      }
      if (n) S.sparge(serie - 1 + val); arata(); acum = urm.filter(i => !facute.has(i) && !apara.has(i)); val++; if (acum.length) await stai(120);
    }
    if (n) await stai(190);
  }
  async function rezolva(preferat = [], serie = 0) {
    for (let g; (g = st.tabla.grupuri()).length; preferat = []) {
      serie++; const noi = g.map(x => st.tabla.special(x, preferat)).filter(Boolean); for (const x of g) D.cifra('+' + x.l.length * 20 * serie, x.l[x.l.length >> 1], PLANETE[x.k].pal);
      await sparge(g.flatMap(x => x.l), serie, new Set(noi.map(x => x.i)));
      for (const { i, sp } of noi) { const p = st.tabla.p[i]; if (!p) continue; p.sp = sp; if (sp === 'gaura') p.k = -1; p.sare = 1; scor += PUNCTE[sp] * serie; D.cifra(NUMESP[sp], i, '#ffe36b', 1.25); S.naste(); vibreaza(20); }
      if (noi.length) arata(); if (serie >= 2) striga(CUVINTE[Math.min(serie, 7)]); st.tabla.cade(); await cazut();
    }
  }
  /* Două piese speciale una peste alta. p a ajuns în locul i, q în locul j. */
  async function uneste(p, i, q, j) {
    const T = st.tabla, [r, c] = rc(i);
    if (p.sp === 'gaura' && q.sp === 'gaura') { p.sp = q.sp = ''; striga('SUPERNOVA!', '#fff'); sunet.bum(); S.magie(); D.zguduie(18); vibreaza(80); D.efect('cerc', i, { raza: 8 }); return sparge(T.p.map((_, x) => x), 3); }
    if (p.sp === 'gaura' || q.sp === 'gaura') { const [g, gi, o] = p.sp === 'gaura' ? [p, i, q] : [q, j, p], l = T.cuFelul(o.k); D.efect('fulger', gi, { spre: l }); S.magie(); D.zguduie(8); g.sp = ''; if (o.sp) { for (const x of l) { T.p[x].sp = o.sp === 'bomba' ? 'bomba' : ['rand', 'col'][zar(2)]; T.p[x].sare = 1; } striga('Uau!'); await stai(450); } return sparge([gi, ...l], 2); }
    const bombe = (p.sp === 'bomba') + (q.sp === 'bomba'), l = [i, j]; p.sp = q.sp = ''; const cruce = d => { for (const [fel, x, y] of [['rand', r + d, c], ['col', r, c + d]]) if (x >= 0 && x < N && y >= 0 && y < N) { l.push(...fel === 'rand' ? T.rand(x) : T.coloana(y)); D.efect(fel, loc(x, y)); } };
    if (!bombe) { cruce(0); S.raza(); striga('Super!'); } else if (bombe === 1) { [-1, 0, 1].forEach(cruce); S.raza(); sunet.bum(); striga('Fantastic!'); } else { l.push(...T.patrat(i, 2)); D.efect('cerc', i, { raza: 3 }); sunet.bum(); striga('BUM!'); }
    D.zguduie(12); vibreaza(50); return sparge(l, 2);
  }
  async function incearca(a, b) {
    if (ocupat || gata) return; ocupat = true; st.ales = null; faraIndiciu(); const T = st.tabla, p = T.p[a], q = T.p[b], [ra, ca] = rc(a), [rb, cb] = rc(b); nota(420, .1, { tip: 'sine', vol: .16, spre: 700 });
    await Promise.all([muta(p, cb, rb, .16), muta(q, ca, ra, .16)]); T.schimba(a, b);
    if (p.sp === 'gaura' || q.sp === 'gaura' || (p.sp && q.sp)) { mutari--; arata(); await uneste(p, b, q, a); T.cade(); await cazut(); await rezolva([], 1); return dupa(); }
    if (!T.grupuri().length) { sunet.pierdut(); vibreaza(25); await Promise.all([muta(p, ca, ra, .16), muta(q, cb, rb, .16)]); T.schimba(a, b); return liber(); }
    mutari--; arata(); await rezolva([a, b]); return dupa();
  }
  async function dupa() { if (oprit) return; arata(); if (implinit()) { await ploaiaDeRachete(); return incheie(true); } if (mutari <= 0) return incheie(false); if (!st.tabla.mutare()) await amesteca(); liber(); }
  async function amesteca() { striga('Amestec!', '#7dffc9'); S.magie(); await stai(250); st.tabla.amesteca(); await Promise.all(st.tabla.p.map((p, i) => muta(p, i % N, Math.floor(i / N), .45))); }
  async function ploaiaDeRachete() {
    ocupat = true; striga('PLOAIE DE RACHETE!', '#ffe36b'); await stai(900); const T = st.tabla;
    for (let n = 0; mutari > 0; n++) { mutari--; const l = T.p.flatMap((p, i) => p && !p.sp && p.k >= 0 ? [i] : []); if (n < 12 && l.length) { const i = l[zar(l.length)]; T.p[i].sp = ['rand', 'col'][zar(2)]; T.p[i].sare = 1; S.naste(); D.cifra('+120', i, '#ffe36b'); } scor += 120; arata(); await stai(130); }
    for (let n = 0; n < 20; n++) { const l = T.p.flatMap((p, i) => p?.sp ? [i] : []); if (!l.length) break; await sparge(l, 2); T.cade(); await cazut(); await rezolva([], 1); }
  }
  function incheie(castigat) {
    if (oprit) return; gata = ocupat = true; faraIndiciu(); arata(); const n = niv.n, s = castigat ? 1 + (scor >= niv.praguri[1]) + (scor >= niv.praguri[2]) : 0, sp = [...finS.children]; sp.forEach(x => x.classList.remove('da')); finS.hidden = !castigat; pune(finR); const inchis = gazda.incheie(scor, { nivel: n, castigat: castigat ? 1 : 0 }, { stele: s, premiu: castigat ? 10 + s * 15 + n * 3 : 0 });
    const buton = (b, text, sub, f) => { pune(b, text, sub && h('small', sub)); b.onclick = f; b.hidden = !text; }, spreAparat = sub => buton(fin2, cuAparat ? 'PĂCĂNELE ' : '', sub, () => { deschide(ap.el); ap.improspateaza(); });
    if (castigat) {
      cont.stele[n] = Math.max(cont.stele[n] | 0, s); cont.max = Math.max(cont.max, n + 1); cont.acum = n + 1; const luate = cuAparat ? (cont.fise += s, []) : laCutie(s); tine(); sold(true); fise(); ajutoarele(); finT.textContent = ['', 'Bravo!', 'Super tare!', 'PERFECT!'][s]; finP.textContent = `Scor ${numar(scor)}`;
      pune(finR, h('span', `+${numar(inchis.premiu)} Stardust`), cuAparat && h('span', `+${s} ${s === 1 ? 'fisă' : 'fise'} de joacă`), luate.map(x => h('span', `Ajutor nou: ${x}`))); buton(fin1, 'NIVELUL URMĂTOR', '', () => porneste(n + 1)); spreAparat(`ai ${cont.fise} fise`); sunet.castig(); ploaie(14, '⭐'); sp.forEach((x, i) => i < s && setTimeout(() => { x.classList.add('da'); S.stea(i); vibreaza(30); }, 500 + i * 380));
    } else {
      finT.textContent = 'Ups! Gata mutările'; const lipsa = [...niv.cere.keys()].reduce((a, k) => a + ramas(k), 0); finP.textContent = niv.cere.size ? `${lipsa === 1 ? 'Mai era o planetuță.' : `Mai erau ${lipsa} ${lipsa % 100 < 20 && lipsa % 100 ? '' : 'de '}planetuțe.`} Mai încearcă!` : `Îți trebuia scorul ${numar(niv.praguri[0])}, ai făcut ${numar(scor)}. Mai încearcă!`; sunet.pierdut();
      if (cont.ajutor.mutari > 0) { buton(fin1, '+5 MUTĂRI ', 'ai ' + cont.ajutor.mutari, () => { cont.ajutor.mutari--; tine(); ajutoarele(); mutari += 5; gata = false; inchide(); arata(); striga('+5 mutări!', '#7dffc9'); if (!st.tabla.mutare()) amesteca().then(liber); else liber(); }); buton(fin2, 'ÎNCEARCĂ DIN NOU', '', () => porneste(n)); } else { buton(fin1, 'ÎNCEARCĂ DIN NOU', '', () => porneste(n)); spreAparat('câștigi ajutoare'); }
    }
    setTimeout(() => { if (gata) deschide(pgFin); }, castigat ? 300 : 500);
  }
  /* ---- ajutoare ---- */
  function sfatul(t) { sfat.textContent = t ?? ''; sfat.classList.toggle('da', !!t); }
  function ajutoarele() { pune(ajut, AJUTOARE.map(a => h('button' + (cont.ajutor[a.id] ? '' : '.gol') + (unealta === a.id ? '.ales' : ''), { onclick: () => foloseste(a) }, h('span', a.semn()), a.nume, h('em', cont.ajutor[a.id])))); }
  async function foloseste(a) {
    if (unealta === a.id) { unealta = null; sfatul(); return ajutoarele(); } if (!cont.ajutor[a.id]) return spune(cuAparat ? 'Câștigi ajutoare la Păcănele! 🎰' : 'Primești un ajutor la fiecare 3 stele.'); if (ocupat || gata) return;
    if (a.sfat) { unealta = a.id; st.ales = null; sfatul(a.sfat); return ajutoarele(); } cont.ajutor[a.id]--; tine(); ajutoarele(); if (a.id === 'mutari') { mutari += 5; arata(); striga('+5 mutări!', '#7dffc9'); return S.naste(); } ocupat = true; faraIndiciu(); await amesteca(); liber();
  }
  async function loveste(i) {
    const id = unealta; unealta = null; sfatul(); cont.ajutor[id]--; tine(); ajutoarele(); ocupat = true; faraIndiciu();
    if (id === 'ciocan') { sunet.bum(); D.zguduie(8); D.efect('cerc', i); await sparge([i], 1); } else { D.efect('rand', i); S.raza(); D.zguduie(6); await sparge(st.tabla.rand(rc(i)[0]), 1); } st.tabla.cade(); await cazut(); await rezolva(); dupa();
  }
  function harta() { pune(butoane, Array.from({ length: Math.max(cont.max + 4, 20) }, (_, i) => h('button' + (i + 1 === cont.max ? '.acum' : ''), { disabled: i + 1 > cont.max, onclick: () => porneste(i + 1) }, i + 1, h('small', '★'.repeat(cont.stele[i + 1] | 0))))); deschide(pgHarta); butoane.querySelector('.acum')?.scrollIntoView({ block: 'center' }); }

  /* ---- degetul ---- */
  /* pătrățica de sub deget, sau -1 dacă degetul e pe lângă tablă */
  const locul = e => {
    const tabla = pz.getBoundingClientRect(), patratica = (deget, margine, cat) => Math.floor(N * (deget - margine) / cat), peTabla = n => n >= 0 && n < N;
    const rand = patratica(e.clientY, tabla.top, tabla.height), coloana = patratica(e.clientX, tabla.left, tabla.width);
    return peTabla(rand) && peTabla(coloana) ? loc(rand, coloana) : -1;
  };
  pz.addEventListener('pointerdown', e => { const i = locul(e); if (i < 0) return; apas = { i, x: e.clientX, y: e.clientY }; try { pz.setPointerCapture(e.pointerId); } catch { /* deget simulat */ } });
  function trasa(e) { if (!apas || ocupat || gata || unealta) return false; const dx = e.clientX - apas.x, dy = e.clientY - apas.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < D.celula * .32) return false; const [r, c] = rc(apas.i), i = apas.i, [x, y] = vecinul(r, c, dx, dy); apas = null; if (x >= 0 && x < N && y >= 0 && y < N) incearca(i, loc(x, y)); return true; }
  pz.addEventListener('pointermove', trasa); pz.addEventListener('pointercancel', () => { apas = null; });
  pz.addEventListener('pointerup', e => { if (!apas || trasa(e)) return; const i = apas.i; apas = null; if (ocupat || gata) return; if (unealta) return loveste(i); if (st.ales != null && vecine(st.ales, i)) return incearca(st.ales, i); st.ales = st.ales === i ? null : i; if (st.ales != null) nota(880, .05, { tip: 'sine', vol: .1 }); indiciu(); });

  /* ---- mișcarea pieselor ---- */
  function pas(dt) {
    let misca = false, aterizat = false; st.tabla.p.forEach((p, i) => {
      if (!p) return; const [r, c] = rc(i);
      if (p.mers) { const m = p.mers; m.t += dt; const k = Math.min(1, m.t / m.d), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; p.x = m.x0 + (m.x - m.x0) * e; p.y = m.y0 + (m.y - m.y0) * e; misca = true; if (k === 1) { p.mers = null; m.gata(); } }
      else { p.x = c; if (p.y < r - .001) { p.vy = Math.min(p.vy + 48 * dt, 24); p.y += p.vy * dt; misca = true; if (p.y >= r) { p.y = r; if (p.vy > 5) { p.turtit = 1; aterizat = true; } p.vy = 0; } } else { p.y = r; p.vy = 0; } }
      p.turtit = Math.max(0, p.turtit - dt * 5); p.sare = Math.max(0, p.sare - dt * 2.5);
    });
    if (aterizat && performance.now() - pocnet > 70) { pocnet = performance.now(); nota(700 + zar(200), .05, { tip: 'sine', vol: .06 }); } if (!misca && asteapta.length) { const l = asteapta; asteapta = []; l.forEach(f => f()); }
  }
  const ob = new ResizeObserver(() => D.marime()); ob.observe(pz.parentNode); let t0 = 0, id;
  sold(); fise(); if (cont.zi !== azi()) { cont.zi = azi(); if (cont.vazut && cuAparat) { cont.fise += 3; fise(); setTimeout(() => spune('🎁 Azi primești 3 fise de joacă!', 3200), 900); } tine(); }
  porneste(Math.min(cont.max, cont.acum || cont.max)); if (!cont.vazut) deschide(pgCum);
  id = requestAnimationFrame(function cadru(t) { if (oprit) return; id = requestAnimationFrame(cadru); const brut = (t - (t0 || t)) / 1000, dt = Math.min(.05, brut); t0 = t; if (!document.hidden) { pas(dt); D.cadru(dt, brut); } });
  return { opreste() { oprit = true; cancelAnimationFrame(id); clearTimeout(indiciuT); ob.disconnect(); tine(); } };
}
