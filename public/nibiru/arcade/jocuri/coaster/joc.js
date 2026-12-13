/* Astro Coaster: conduci un roller coaster prin spațiu. Aici se leagă totul: încărcare, butoane și degete, bucla de desen, trecerea dintre lumi. */
import { PLACA } from '../../nucleu/gl.js';
import { T } from '../../nucleu/lume3d.js';
import { numar } from '../../nucleu/dom.js';
import { steleLa } from '../catalog.js';
import { aparat } from './aparat.js';
import { resurse } from './resurse.js';
import { materiale } from './materiale.js';
import { pieseSine } from './sine.js';
import { modele, OBIECTE, RARITATI } from './obiecte.js';
import { pieseObstacole } from './obstacole.js';
import { vagon, materialHalou } from './tren.js';
import { scantei, liniiViteza } from './efecte.js';
import { imagine } from './imagine.js';
import { Incalzire } from './incalzire.js';
import { calitate } from './calitate.js';
import { faLumea, lumeaSaltului } from './lume.js';
import { IDURI, LUMI } from './lumi.js';
import { Cursa, inclinat, iute } from './cursa.js';
import { Camera } from './camera.js';
import { Sunete } from './sunete.js';
import { Muzica } from './muzica.js';
import { ecrane } from './ecrane.js';
import { comenzi } from './comenzi.js';
const PAS_MAX = 1 / 40, INCEPUT_MENIU = 215, FEL_CULOARE = Object.fromEntries(Object.entries(RARITATI).map(([k, r]) => [k, new T.Color(r.culoare)])), ALB = new T.Color(1, 1, 1);
/* Jocul pornit acum; îl folosesc doar testele. */
export const proba = { acum: null };

export default async function (gazda) {
  if (!gazda.major) for (const o of OBIECTE) if (/Cactus Jack|Astronomical/.test(o.fel)) { o.fel = 'Obiect de colecție'; o.an = 0; }   // mărcile, doar de la 18 ani
  const sal = gazda.salvat; if (!sal.colectie || typeof sal.colectie !== 'object' || Array.isArray(sal.colectie)) sal.colectie = {}; sal.dinOchi ??= true; if (!(sal.volum >= 0 && sal.volum <= 1)) sal.volum = .7;
  const cazut = semn(); if (cazut) sal.usor = true;
  const A = aparat(gazda.setari.grafica, sal.usor === true), c = new Cursa({}), S = new Sunete(), mut = !gazda.setari.sunet; S.volum(mut ? 0 : sal.volum);
  let oprit = false, id = 0, lume = null, lumeSalt = null, constructor = null, rotire = Math.floor(Math.random() * 1e6), dinainte = '', inainteDePauza = '', fulger = 0, t0 = 0, K = null, reg = null, post = null, cald = null, r = null, deRedesenat = 2, observ = null;
    const ui = ecrane(gazda, A, {
    apasa() { S.trezeste(); S.reda('apasa'); }, start: () => incepe(true), meniu: laMeniu, pauza, turbo: () => c.daTurbo(), camera, urmatoarea: () => M.urmatoarea(), colectie: () => sal.colectie,
    muzica: () => ({ fel: M.fel, volum: S.vol }), alegeMuzica(f) { M.alege(f); gazda.tine(); }, fisiere(f) { const da = M.adauga(f); gazda.tine(); return da; }, volum(v) { S.volum(v); M.volum(v); sal.volum = v; gazda.tine(); },
  });
  const M = new Muzica(S, sal, t => ui.piesa(t, M.multe, M.fel === 'oficial'), { ecran: ui.ecranClip, oficiale: gazda.copil ? '' : A.telefon ? 'alese' : 'singure' }); M.volum(mut ? 0 : sal.volum);
  gazda.scena.append(ui.rad); gazda.gata(); if (A.telefon) semn(true);
  const gata = { opreste }; const afara = () => oprit || !ui.rad.isConnected;

  /* --- scena --- */
  const panza = document.createElement('canvas'); panza.className = 'co-panza'; ui.rad.prepend(panza);
  const scena = new T.Scene(), cam = new Camera(), soare = new T.DirectionalLight(0xffffff, 3), dirSoare = new T.Vector3(0, 1, 0), v = new T.Vector3(), vant = new T.Vector3(); scena.fog = new T.FogExp2(0, .001); scena.add(soare, soare.target);
  const matCer = new T.MeshBasicMaterial({ side: T.BackSide, fog: false, depthWrite: false, depthTest: false }), cer = new T.Mesh(new T.SphereGeometry(8000, 64, 40), matCer); cer.renderOrder = -2; cer.frustumCulled = false; scena.add(cer);
  if (A.umbre) { soare.castShadow = true; soare.shadow.mapSize.set(2048, 2048); Object.assign(soare.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 320 }); soare.shadow.bias = -6e-4; soare.shadow.normalBias = .06; }
  const S3 = scantei(), linii = liniiViteza(); scena.add(S3.el, linii.el);

  async function incarca() {
    r = new T.WebGLRenderer({ canvas: panza, antialias: false, ...PLACA, stencil: false }); r.shadowMap.enabled = A.umbre; r.shadowMap.type = T.PCFSoftShadowMap;
    panza.addEventListener('webglcontextlost', e => { e.preventDefault(); if (oprit) return; cancelAnimationFrame(id); oprit = true; gazda.mesaj('Telefonul a oprit grafica 3D. Ieși și intră din nou în joc.'); });
    post = imagine(r, A); await Promise.all(['800 40px Unbounded', '700 20px Barlow'].map(f => document.fonts.load(f).catch(() => {})));
    const R = await resurse(gazda.baza, A, r, k => ui.incarcat(k * .8)); if (afara()) return;
    const mat = materiale(A, R); K = { A, R, M: mat, obiecte: OBIECTE, pieseSine: pieseSine(A), pieseObstacole: pieseObstacole(A), modele: modele(A, R), vagon: vagon(A, R), halou: materialHalou() }; scena.add(K.vagon.el);
    ui.incarcat(.9); await new Promise(g => setTimeout(g, 30)); lumeSalt = lumeaSaltului(K);
    const prima = faLumea(K, 'orbita', 0, '', 1); let x; while (!(x = prima.next()).done) if (performance.now() - t0 > 40) { await new Promise(g => setTimeout(g)); if (afara()) return; t0 = performance.now(); }
    reg = calitate(A, p => { puncte = p; masoara(); }); puncte = reg.puncte; observ = new ResizeObserver(masoara); observ.observe(ui.rad); masoara();
    /* tunelul se desenează o dată acum, ca prima trecere prin portal să nu sacadeze */
    intra(lumeSalt); c.s = 20; aseaza(); cam.potriveste(lume.tr, c.s); post.deseneaza(scena, cam.cam);
    intra(x.value); c.s = INCEPUT_MENIU;
    for (const [cale, t] of texturi(R)) if (cale !== 'cer' || t === K.R.cer.space) { r.initTexture(t); if (performance.now() - t0 > 30) { await new Promise(g => setTimeout(g)); if (afara()) return; t0 = performance.now(); } }
    /* toate obstacolele și scânteile se desenează o dată, pe ascuns, ca nici ele să nu apară cu întârziere */
    cald = new Incalzire(r, scena, soare); cald.incepe(lume, scena.environment); while (!cald.pas(30)) { await new Promise(g => setTimeout(g)); if (afara()) return; } cald.gata(); scena.add(lume.grup, lume.departe); S3.el.visible = true; post.deseneaza(scena, cam.cam); S3.el.visible = false;
    ui.incarcat(1); c.laMeniu(); ui.meniu(sal.colectie, gazda.record); ui.stare('meniu'); M.incepe(); t0 = performance.now(); id = requestAnimationFrame(bucla);
  }
  let puncte = 1;
  function masoara() { const l = ui.rad.clientWidth, h = ui.rad.clientHeight; if (!l || !h || oprit) return; r.setPixelRatio(puncte); r.setSize(l, h, false); post.masoara(l * puncte, h * puncte); cam.masoara(l, h); S3.inalt.value = K.M.bec.uniforms.inalt.value = h * puncte; deRedesenat = 2; }

  /* --- lumile --- */
  function intra(w) {
    if (lume) { scena.remove(lume.grup, lume.departe); if (!lume.salt) lume.elibereaza(); } lume = c.lume = w; scena.add(w.grup, w.departe); const d = w.date;
    matCer.map = K.R.cer[d.cer]; matCer.color.setScalar({ space: 1.25, moon: 1.2 }[d.cer] ?? 1.05); cer.rotation.y = d.rotit; cer.visible = !w.salt && w.id !== 'tunel';
    scena.environment = K.R.lumina[d.lumina]; scena.environmentIntensity = d.putere; scena.environmentRotation.y = d.rotit; scena.fog.color.set(d.ceata[0]); scena.fog.density = d.ceata[1]; soare.color.set(d.soare[0]); soare.intensity = d.soare[1]; dirSoare.set(...d.soare[2]).normalize();
    const led = K.M.led.uniforms; led.una.value.copy(d.led[0]); led.doua.value.copy(d.led[1]); led.ceata.value.copy(scena.fog.color); led.deasa.value = d.ceata[1]; post.U.nuanta.value.set(...d.nuanta); K.vagon.raza.copy(d.led[0]); linii.u.culoare.value.copy(d.led[0]).lerp(ALB, .5); ui.lume(d.nume);
  }
  const faUrmatoarea = (idLume, nivel) => { r.initTexture(K.R.cer[LUMI[idLume].cer]); dinainte = lume.salt ? '' : lume.id; constructor = faLumea(K, idLume, nivel, dinainte, rotire++); };
  /* Cât ești în tunel, lumea următoare se construiește câte 9 ms pe cadru, apoi piesele ei se trimit pe placa video. */
  function construieste() {
    if (!constructor) { if (pregatita && cald.w && cald.pas(5)) { cald.gata(); c.urmatoarea = pregatita; } return; }
    const gata = performance.now() + 9; while (performance.now() < gata) { const x = constructor.next(); if (!x.done) continue; constructor = null; pregatita = x.value; cald.incepe(pregatita, K.R.lumina[pregatita.date.lumina]); break; }
  }
  let pregatita = null;
  function sari() { intra(lumeSalt); c.salt(); c.s = 4; cam.potriveste(lume.tr, 4); arunca(1, 1, 1, .9); S.reda('portal'); }
  function renunta() { constructor = null; cald.gata(); for (const w of new Set([pregatita, c.urmatoarea])) if (w && w !== lume) w.elibereaza(); pregatita = c.urmatoarea = null; }

  /* --- ce se întâmplă în cursă --- */
  const arunca = (rr, g, b, cat) => { post.U.fulger.value.set(rr, g, b, cat); fulger = cat; }, inFata = k => lume.tr.inainte(c.s, vant).multiplyScalar(c.viteza * k), centru = () => K.vagon.el.position, FOC = new T.Color(1, .35, .1), JAR = new T.Color(1, .6, .2), AUR = new T.Color(1, .65, .15);
  Object.assign(c.ev, {
    linie() { S.reda('linie'); for (const x of [-.6, .6]) S3.arunca(K.vagon.el.localToWorld(v.set(x, 0, 1)), 12, lume.date.led[0], 4, .16, inFata(.6), .4); }, salt: () => S.reda('salt'),
    turbo() { S.reda('turbo'); fulger = .45; ui.spune('Turbo!', 1.4); }, sfaramat() { S3.arunca(centru(), 70, JAR, 16, .5, inFata(1)); S.reda('lovit'); },
    lovit() { S.reda('lovit'); arunca(1, .12, .06, .3); S3.arunca(centru(), 110, FOC, 13, .42, inFata(1)); ui.vieti(c.vieti); gazda.vibreaza(120); }, cade() { S.reda('gata'); ui.stare('cadere'); },
    moneda(l) { S.reda('moneda', c.combo % 15); S3.arunca(lume.tr.punct(l.s, l.linie * lume.tr.latime(l.s), l.y, v), 7, AUR, 4, .22, inFata(.8), .35); },
    obiect(l, puncte) {
      const o = l.obiect, nou = !sal.colectie[o.id]; sal.colectie[o.id] = (sal.colectie[o.id] | 0) + 1; gazda.tine(); S.reda('obiect', o.raritate); const q = FEL_CULOARE[o.raritate];
      S3.arunca(lume.tr.punct(l.s, l.linie * lume.tr.latime(l.s), l.y, v), 60, q, 9, .4, inFata(.85), .8); arunca(q.r, q.g, q.b, A.telefon ? .06 : .16); ui.prinde(o, puncte, nou); if (nou && OBIECTE.every(x => sal.colectie[x.id])) { c.scor += 1e4; ui.spune('Colecție completă: +10.000', 4); }
    },
    portal(idLume) { faUrmatoarea(idLume, c.nivel); sari(); }, ajuns(w) { pregatita = null; intra(w); w.folosita = true; c.ajunge(w); cam.potriveste(w.tr, c.s); arunca(1, 1, 1, 1); S.reda('portal'); ui.spune(w.date.nume, 2.4); },
    final() {
      ui.stare('final'); S.mers(0, false); M.pauza(); const scor = Math.round(c.scor), stele = steleLa(gazda.j, scor);
      gazda.final(scor, { dist: Math.round(c.distanta), worlds: c.lumi, coins: c.monede, items: c.prinse }, () => incepe(false), { fel: 'CURSA S-A TERMINAT', titlu: stele === 3 ? 'Ești o legendă!' : stele ? 'Ce cursă!' : 'Mai încearcă o tură', cifre: [['SCOR', numar(scor)], ['OBIECTE', c.prinse]] });
    },
  });
  function incepe(cuTura) {
    if (c.stare !== 'meniu' && c.stare !== 'final') return; if (cuTura) gazda.tura(); renunta(); const { corp } = K.vagon; corp.position.set(0, 0, 0); corp.rotation.set(0, 0, 0); post.U.cenusiu.value = 0; c.porneste(); ui.vieti(3); ui.stare('cursa'); ui.deschide('');
    if (lume.folosita || lume.salt) { faUrmatoarea(IDURI[Math.floor(Math.random() * IDURI.length)], 0); sari(); } else { lume.folosita = true; cam.potriveste(lume.tr, c.s); }
    M.porneste(); ui.spune(A.telefon ? 'Glisează: lateral schimbi linia, în sus sari' : 'Săgețile schimbă linia. Sus sare. Spațiu pornește turbo.', 5);
  }
  function pauza() { if (c.merge) { inainteDePauza = c.stare; c.stare = 'pauza'; ui.stare('pauza'); M.pauza(); S.mers(0, false); } else if (c.stare === 'pauza') { c.stare = inainteDePauza; ui.stare('cursa'); M.porneste(); } }
  function laMeniu() {
    M.pauza(); S.mers(0, false); const { corp } = K.vagon; corp.position.set(0, 0, 0); corp.rotation.set(0, 0, 0); K.vagon.el.visible = true; post.U.cenusiu.value = 0; c.laMeniu();
    if (lume.salt) { const w = c.urmatoarea ?? pregatita; if (w) { cald.gata(); pregatita = c.urmatoarea = null; constructor = null; intra(w); } else { renunta(); const g = faLumea(K, 'orbita', 0, '', rotire++); let x; while (!(x = g.next()).done); intra(x.value); } }
    c.s = INCEPUT_MENIU; ui.meniu(sal.colectie, gazda.record); ui.stare('meniu');
  }
  function camera() { sal.dinOchi = !sal.dinOchi; gazda.tine(); }
  const deget = comenzi(ui, panza, { stare: () => c.stare, linie: p => c.schimba(p), sare: () => c.sare(), turbo: () => c.daTurbo(), camera, pauza, urmatoarea: () => M.urmatoarea(), start: () => { S.trezeste(); incepe(true); }, ascuns: () => c.merge && pauza() });

  /* --- un cadru --- */
  function aseaza() {
    const V = K.vagon, tr = lume.tr, i = inclinat(c); tr.intoarcere(c.s, V.el.quaternion); tr.punct(c.s, c.x, .46 + c.y, V.el.position);
    if (c.stare !== 'cadere' && c.stare !== 'final') { V.corp.rotation.set(i.x, i.y, i.z); V.el.visible = c.scut > 0 && c.stare === 'cursa' && c.clipeste ? Math.sin(c.timp * 30) > -.4 : true; }
  }
  function bucla(acum) {
    if (oprit) return; id = requestAnimationFrame(bucla); const ms = acum - t0, dt = Math.min(.1, Math.max(0, ms / 1000) || .016); t0 = acum; reg.cadru(ms, c.stare);
    if (c.stare === 'pauza') { if (deRedesenat > 0) { deRedesenat--; post.deseneaza(scena, cam.cam); } return; }
    deRedesenat = 2; const bataie = M.asculta(dt), V = K.vagon; if (c.stare === 'salt' && (constructor || pregatita)) construieste();
    for (let ramas = dt; ramas > 1e-5; ramas -= PAS_MAX) c.pas(Math.min(ramas, PAS_MAX));
    const t = c.timp, d = dt * c.ritm; K.M.ceas.value = t; K.M.ritm.value = bataie; aseaza();
    if (c.stare === 'cadere') { V.el.visible = true; V.corp.position.y += d * (3 - c.cadere * 7); V.corp.position.x += d * 5; V.corp.rotation.z += d * 2.6; V.corp.rotation.x -= d * 1.4; post.U.cenusiu.value = Math.min(.8, c.cadere * .5); }
    if (lume.salt) { const { el, u } = lume.tunel; el.position.copy(lume.tr.loc(c.s, v)); el.quaternion.copy(V.el.quaternion); u.ceas.value = t; u.ritm.value = bataie; } else lume.obstacole.cadru(c.s, t);
    lume.cadru({ dt: d, t, cam: cam.cam.position }); V.el.updateMatrixWorld(); cam.cadru(dt, c, V, sal.dinOchi); S3.cadru(d);
    const ochi = cam.cam.position, fata = lume.tr.inainte(c.s, vant), tare = iute(c.viteza), U = post.U, turbo = c.turbo > 0; cer.position.copy(ochi); soare.target.position.copy(V.el.position).addScaledVector(fata, 28); soare.position.copy(soare.target.position).addScaledVector(dirSoare, 150);
    linii.u.ochi.value.copy(ochi); linii.u.viteza.value.copy(fata).multiplyScalar(c.viteza); linii.u.tare.value = c.stare === 'meniu' ? .1 : .16 + tare * .5;
    U.timp.value = t; U.fuga.value += ((c.stare === 'cursa' ? tare * .055 + (turbo ? .07 : 0) : c.stare === 'salt' ? .14 : 0) - U.fuga.value) * Math.min(1, dt * 5); U.franjuri.value = 5e-4 + tare * 8e-4 + (turbo ? .0014 : 0) + c.zguduit * .003; fulger = Math.max(0, fulger - dt * 1.9); U.fulger.value.w = fulger; U.tarie.value = .42 + bataie * .16 + (c.stare === 'salt' ? .12 : 0);
    if (c.stare !== 'meniu') { ui.bord(c); S.mers(c.viteza, c.merge); } post.deseneaza(scena, cam.cam);
  }
  function opreste() {
    if (proba.acum === test) proba.acum = null; oprit = true; cancelAnimationFrame(id); constructor = null; semn(false); deget?.(); observ?.disconnect(); M.opreste(); S.opreste(); ui.opreste(); gazda.tine();
    if (r) { scena.traverse(o => o.geometry?.dispose?.()); post?.opreste(); cald?.opreste(); for (const t of K?.R.tinte ?? []) t.dispose(); r.dispose(); r.forceContextLoss(); } r = null; lume = lumeSalt = K = null;
  }
  const test = { c, get lume() { return lume; }, lumea(id, samanta) { const g = faLumea(K, id, 0, '', samanta); let x; while (!(x = g.next()).done); intra(x.value); }, get r() { return r; }, cam, incepe, laMeniu, pauza, ui, S, M, get reg() { return reg; }, A, sal }; proba.acum = test;
  try { await incarca(); } catch (e) { console.error(e); if (!afara()) ui.eroare('Nu s-a încărcat: ' + e.message); }
  return gata;
}
/* Dacă Safari închide pagina în timpul jocului (memorie puțină), semnul rămâne și data viitoare pornește varianta ușoară. */
function semn(da) { try { const inainte = sessionStorage.getItem('coaster-viu'); if (da) sessionStorage.setItem('coaster-viu', '1'); else sessionStorage.removeItem('coaster-viu'); return !!inainte; } catch { return false; } }
/* Toate texturile, și cele din modele, fiecare cu dosarul din care vine. */
function* texturi(R) { const vazute = new Set(); for (const cale of ['plan', 'planeta', 'fereastra', 'pantof', 'cer']) for (const x of Object.values(R[cale]).flatMap(t => t.isTexture ? t : Object.values(t))) yield [cale, x]; for (const m of Object.values(R.model)) { const l = []; m.traverse(o => { if (o.material) for (const t of Object.values(o.material)) if (t?.isTexture && t.image && !vazute.has(t)) { vazute.add(t); l.push(t); } }); for (const t of l) yield ['model', t]; } }
