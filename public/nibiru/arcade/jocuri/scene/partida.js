/* Firul jocului: încarcă resursele, trece între hartă, drum și final și ține bucla. */
import { limita } from '../../nucleu/dom.js';
import { stare } from '../../nucleu/stare.js';
import { interfata, ceas } from './interfata.js';
import { resurse } from './resurse.js';
import { randare } from './randare.js';
import { CEAS, BATAIE } from './materiale.js';
import { harta } from './harta.js';
import { drum } from './drum.js';
import { siluete } from './multimea.js';
import { Erou } from './eroi.js';
import { Camera } from './camera.js';
import { Comenzi } from './comenzi.js';
import { Sunete } from './sunete.js';
import { Partida, PAS } from './reguli.js';
import { NIVELURI, SCENE, scorul, stelele } from './niveluri.js';
import { ROZ, TURCOAZ, AUR } from './lume.js';
const ALB = 0xffffff, CULOARE = [ROZ, TURCOAZ], SFAT = 5.2, OPRIT = { noroi: 'Noroiul verde îi oprește pe amândoi.', roz: 'Bazinul roz e doar pentru astronaut.', turcoaz: 'Bazinul turcoaz e doar pentru festivalier.' };

/* Progresul salvat: câte drumuri sunt deschise și stelele fiecăruia; orice valoare ciudată devine una bună. */
function progres(s) { const n = NIVELURI.length, i = (v, a, b) => limita(Number.isFinite(v) ? Math.floor(v) : a, a, b); return { deschise: i(s.deschise, 1, n), stele: Array.from({ length: n }, (_, k) => i(s.stele?.[k], 0, 3)) }; }

export function partida(gazda, loc) {
  if (!gazda.major) for (const s of SCENE) { s.nume = s.nume.replace('Berăria', 'Promenada'); s.intreg = s.intreg.replace('Scena Berăria', 'Promenada'); }
  const drumuri = progres(gazda.salvat), sunete = new Sunete(), html = document.documentElement;
  let telefon = matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) <= 820), mod = 'incarca', oprit = false, R, D, cam, lume, eroi = [], H = null, N = null, p = null, id = 0, t0 = 0, rest = 0, t = 0, bataie = 0, pauza = 0, sfaturi = [], urmSfat = 0, marit = 0;
  const ui = interfata(gazda.baza, { apasa, alegeGen(g) { sunete.trezeste(); sunete.fa('atinge'); stare.profil.gen = g; gazda.tine(); laHarta(); } });
  const comenzi = new Comenzi({ activ: () => mod === 'joc', reia: () => reia(), inchide: () => { location.hash = '#/jocuri'; } });
  loc.replaceChildren(ui.rad); ui.telefon(telefon, true); ui.sunet(stare.setari.sunet); ui.cine(0);
  for (const [ce, b] of Object.entries(ui.taste)) comenzi.leaga(b, ce, () => sunete.trezeste());
  ui.schimba.addEventListener('pointerdown', e => { e.preventDefault(); sunete.trezeste(); comenzi.schimba(); ui.cine(comenzi.cine); sunete.fa('atinge'); });

  /* --- ecran, butoane --- */
  function mareste(da = !ui.rad.classList.contains('mare')) { ui.rad.classList.toggle('mare', da); (da ? document.body : loc).append(ui.rad); html.classList.toggle('sc-blocat', da); masoara(); ui.rad.focus({ preventScroll: true }); }
  function masoara() { if (!D || oprit) return; D.masoara(ui.rad.clientWidth, ui.rad.clientHeight); cam.reia(); if (mod === 'harta') aranjeazaHarta(); }
  function apasa(ce) {
    sunete.trezeste();
    if (ce === 'iesi' || ce === 'mare') location.hash = '#/jocuri'; /* aici jocul stă mereu pe tot ecranul */
    else if (ce === 'sunet') { stare.setari.sunet = !stare.setari.sunet; gazda.tine(); ui.sunet(stare.setari.sunet); sunete.trezeste(); sunete.canta(stare.setari.sunet && mod !== 'incarca'); }
    else if (ce === 'harta') laHarta(); else if (ce === 'reia') reia();
  }
  /* Un ecran cu atingere folosit prima dată cu degetul: apar butoanele și jocul trece pe tot ecranul. */
  const atins = () => { if (telefon) return; telefon = true; ui.telefon(true, true); if (D && !ui.rad.classList.contains('mare')) marit = setTimeout(() => mareste(true), 350); };
  const ascuns = () => { if (document.hidden) { sunete.canta(false); comenzi.elibereaza(); } else if (mod === 'joc') sunete.canta(true); };
  const ob = new ResizeObserver(masoara); ob.observe(ui.rad); ui.rad.addEventListener('touchstart', atins, { passive: true }); document.addEventListener('visibilitychange', ascuns);
  ui.panza.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(id); }); ui.panza.addEventListener('webglcontextrestored', () => { if (oprit || !D) return; D.masoara(); t0 = 0; id = requestAnimationFrame(cadru); });

  /* --- lumile --- */
  function cheamaEroii() { const fel = stare.profil.gen === 'baiat' ? 'festivalier' : 'festivaliera'; eroi[0] ??= new Erou(R, 0); if (eroi[1]?.fel !== fel) { eroi[1]?.opreste(); eroi[1] = new Erou(R, 1, fel); } return eroi; }
  /* Lumea nouă se face înainte să dispară cea veche, ca plăcile de culoare pregătite să se păstreze. */
  function schimbaLumea(fa) { const veche = lume, noua = fa(); lume = noua.lume; eroi.forEach(e => lume.scena.add(e.loc)); D.incalzeste(lume.scena); veche?.opreste(); return noua; }
  function laHarta() {
    if (!D || oprit) return; mod = 'harta'; p = N = null; const portret = D.camera.aspect < 1;
    H = schimbaLumea(() => harta(R, D, { portret, telefon, deschise: drumuri.deschise, eroi: cheamaEroii() })); ui.mod('harta'); ui.sfat(''); sfaturi = [];
    ui.harta(drumuri, stare.profil.gen, i => { sunete.trezeste(); sunete.fa('atinge'); laDrum(i); }); D.r.shadowMap.autoUpdate = false; D.r.shadowMap.needsUpdate = true; aranjeazaHarta(); if (!stare.profil.gen) ui.intreabaGen();
  }
  function aranjeazaHarta() { if ((D.camera.aspect < 1) !== H.portret) return laHarta(); H.priveste(D.camera); ui.etichete(H.etichete(D.camera)); }
  function laDrum(i, tura = true) {
    if (!D || oprit) return; mod = 'joc'; H = null; if (tura) gazda.tura(); const n = NIVELURI[i]; N = schimbaLumea(() => drum(R, D, n, { telefon, eroi: cheamaEroii() })); D.r.shadowMap.autoUpdate = true;
    comenzi.elibereaza(); comenzi.cine = 0; ui.cine(0); ui.mod('joc'); ui.drum(n); reia(n);
    sfaturi = [...telefon && D.camera.aspect < 1 ? ['Întoarce telefonul pe lat ca să vezi mai mult.'] : [], telefon ? 'Atinge butonul din mijloc ca să schimbi eroul.' : 'Astronautul: săgețile. Festivalierul: A, D și W.', ...n.sfaturi, '']; urmSfat = 0;
    ui.rad.focus({ preventScroll: true }); sunete.canta(true);
  }
  /* Drumul de la capăt, în aceeași lume. */
  function reia(n = p?.nivel) { if (mod !== 'joc' || !n) return; p = new Partida(n); rest = pauza = 0; eroi.forEach(e => e.reia()); ui.cifre(p); }

  /* --- ce se întâmplă în drum --- */
  function intampla({ fel, cine, ce }) {
    const e = p.eroi[cine], c = CULOARE[cine], S = lume.scantei; if (fel !== 'lasa' && fel !== 'pleaca' && fel !== 'fixat') sunete.fa(fel, cine);
    if (fel === 'cade') S.arunca(e.x + .35, e.y + .1, .4, [0xd8b8c8], 6, 2, { marime: .12, sus: 1 });
    else if (fel === 'moneda') { const m = p.nivel.monede[ce]; S.arunca(m.x, m.y, .2, [c, ALB], 18, 5, { marime: .18 }); ui.cifre(p); }
    else if (fel === 'mort') { cam.zgaltaie(.5); eroi[cine].loc.visible = false; S.arunca(e.x + .35, e.y + .8, .2, [c, ALB, AUR], 60, 8, { marime: .28 }); pauza = 1.05; ui.sfat(OPRIT[ce]); if (!sfaturi.length) { sfaturi = ['']; urmSfat = 4; } gazda.vibreaza(60); }
    else if (fel === 'ajuns') { pauza = 2.8; ui.sfat(''); sfaturi = []; }
  }
  function gata() {
    const { nivel: n, monede, t: timp } = p, k = n.nr - 1, scor = scorul(n, monede, timp), stele = stelele(n, monede, timp), premiu = Math.round(scor / 8) + (drumuri.stele[k] ? 0 : 100), ultimul = n.nr === NIVELURI.length; mod = 'final';
    drumuri.stele[k] = Math.max(drumuri.stele[k], stele); drumuri.deschise = Math.max(drumuri.deschise, Math.min(NIVELURI.length, n.nr + 1)); Object.assign(gazda.salvat, drumuri); gazda.tine();
    gazda.final(scor, { nivel: n.nr, stele, monede, secunde: Math.round(timp) }, () => ultimul ? laHarta() : laDrum(k + 1, false), { regula: { stele, premiu }, fel: 'SCENĂ ATINSĂ', titlu: `Ați ajuns la ${SCENE[n.la].nume}!`, cifre: [['MONEDE', `${monede}/${n.monede.length}`], ['TIMP', ceas(timp)]], iarText: ultimul ? 'Harta festivalului' : 'Scena următoare' });
  }
  function pasulDrumului(dt) {
    if (mod === 'joc') {
      for (rest = Math.min(rest + dt, .1); rest >= PAS && !p.sfarsit; rest -= PAS) for (const e of p.pas(comenzi.citeste())) intampla(e);
      ui.timp(p.t); if (sfaturi.length && (urmSfat -= dt) <= 0) { ui.sfat(sfaturi.shift()); urmSfat = SFAT; }
    }
    const ajuns = p.sfarsit === 'ajuns';
    if (p.sfarsit && pauza > 0) {
      if (ajuns && Math.random() < 21 * dt) lume.scantei.arunca(cam.x + (Math.random() - .5) * 16, cam.y + 2 + Math.random() * 5, -1, Math.random() < .5 ? [ROZ, ALB, AUR] : [TURCOAZ, ALB, 0xb98bff], 36, 6, { trage: 5, trece: .9 });
      if ((pauza -= dt) <= 0) ajuns ? gata() : reia();
    }
    p.eroi.forEach((e, i) => eroi[i].pas(e, dt, t, ajuns, telefon && i === comenzi.cine)); N.arata(p, t, dt); cam.pas(dt, p, { urmareste: telefon, cine: comenzi.cine, ceata: lume.scena.fog });
  }

  /* --- bucla --- */
  function cadru(acum) { if (oprit) return; id = requestAnimationFrame(cadru); const brut = t0 ? (acum - t0) / 1000 : .016; t0 = acum; D.vegheaza(brut); pas(Math.min(.05, brut)); }
  function pas(dt) {
    t += dt; bataie = sunete.abatut() ? 1 : Math.max(0, bataie - dt * 3.2); if (!sunete.canta_ || mod === 'harta') bataie = Math.max(bataie, (1 - t * 122 / 60 % 1) * .6);
    CEAS.value = t; BATAIE.value = bataie; if (p) pasulDrumului(dt); lume.pas(t, dt, bataie, D.camera); D.deseneaza(lume.scena);
  }
  /* Pornirea: fonturile ecranelor, modelele, publicul, apoi harta. */
  (async () => {
    try { await Promise.race([document.fonts.load('900 40px Unbounded'), new Promise(g => setTimeout(g, 1500))]); } catch { /* ecranele se scriu cu fontul de rezervă */ }
    R = await resurse(gazda.baza, k => ui.incarcat(k)); if (oprit) return R.opreste();
    D = randare(ui.panza, { telefon, grafica: stare.setari.grafica }); cam = new Camera(D.camera); siluete(R); ui.gata(); mareste(true); laHarta(); id = requestAnimationFrame(cadru);
    if (location.hostname === '127.0.0.1') window.__scena = { laDrum, laHarta, pas, get p() { return p; }, get mod() { return mod; }, get D() { return D; }, get lume() { return lume; }, get id() { return id; } };
  })().catch(e => { if (oprit) return; console.error(e); ui.eroare(e); });

  return { opreste() {
    oprit = true; cancelAnimationFrame(id); clearTimeout(marit); ob.disconnect(); document.removeEventListener('visibilitychange', ascuns); comenzi.opreste(); sunete.opreste(); html.classList.remove('sc-blocat'); ui.rad.remove();
    eroi.forEach(e => e.opreste()); lume?.opreste(); [...R?.siluete ?? [], ...R?.mici ?? []].forEach(g => g.dispose()); R?.opreste(); D?.opreste(); if (window.__scena) delete window.__scena;
  } };
}
