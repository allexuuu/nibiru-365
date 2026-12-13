/* Escape: Selly fuge de mascați prin Ferentari, iar portalul îl scoate la festivalul Nibiru. Aici se leagă totul: încărcarea, lumina, personajele și bucla de desen. */
import { PLACA } from '../../nucleu/gl.js';
import { T } from '../../nucleu/lume3d.js';
import { LUMINI, BENZI, strange, neted, lin, spre } from './date.js';
import { aparat, Pixeli } from './calitate.js';
import { resurse } from './resurse.js';
import { materiale, CEAS } from './materiale.js';
import { ceruri } from './cer.js';
import { imagine } from './imagine.js';
import { Copii } from './copii.js';
import { cartier } from './strada.js';
import { festival, artificii, catNoapte } from './nibiru.js';
import { multime } from './multime.js';
import { Traseu } from './traseu.js';
import { Alergare } from './alergare.js';
import { Camera } from './camera.js';
import { personaje } from './personaje.js';
import { Intro } from './intro.js';
import { pasari } from './pasari.js';
import { Sunete } from './sunete.js';
import { ecrane } from './ecrane.js';
import { comenzi } from './comenzi.js';
/* Jocul pornit acum; îl folosesc doar testele. */
export const proba = { acum: null };
const CULORI = Object.fromEntries(['soare', 'luna', 'ceata', 'noapteCeata'].map(k => [k, new T.Color(LUMINI.nibiru[k])])), OM_ZI = new T.Color('#d8c3bd'), OM_NOAPTE = new T.Color('#5d4560');

export default async function (gazda) {
  const sal = gazda.salvat, cazut = semn(); if (cazut) sal.usor = true; const A = aparat(gazda.setari.grafica, sal.usor === true && gazda.setari.grafica !== 'inalta'), S = new Sunete(gazda.setari.sunet !== false), ecran = new Camera(), scena = new T.Scene();
  let oprit = false, cadru = 0, r = null, post = null, observ = null, pixeli = null, taste = null, copii = null, traseu = null, c = null, P = null, M = null, intro = null, fest = null, foc = null, gloata = null, cer = null, stol = null, zare = null, camp = null, R = null, lume = '', sfarsit = 0, yaw = 0, clatin = [0, 0, 0], asteaptaStart = false, umbraRand = 0, inapoiDin = '';
  const ui = ecrane(gazda, { start, pauza }); gazda.scena.append(ui.rad); gazda.gata(); if (A.telefon) semn(true); const afara = () => oprit || !ui.rad.isConnected, respira = () => new Promise(g => setTimeout(g));

  /* --- lumina --- */
  const soare = new T.DirectionalLight('#fff', 1), cerLumina = new T.HemisphereLight('#b9cdf5', '#8a7a52', .35), dir = new T.Vector3(), loc = new T.Vector3(), inainte = new T.Vector3(0, 0, -1), v = new T.Vector3(), lx = new T.Vector3(), ly = new T.Vector3(); soare.castShadow = true; soare.shadow.bias = -4e-4; soare.shadow.normalBias = .04; scena.add(soare, soare.target, cerLumina); scena.fog = new T.FogExp2('#a7bcd4', 9e-4);
  function aprinde(fel) {
    const L = LUMINI[fel], zi = fel === 'cartier', K = post.K, u = soare.shadow.camera, marime = zi && !A.mic ? 4096 : A.umbra; lume = fel; cer.zi.visible = zi; cer.seara.visible = !zi; scena.environment = cer.lumina[fel]; scena.environmentIntensity = L.mediu; scena.environmentRotation.y = L.rotit; scena.fog.color.set(L.ceata); scena.fog.density = L.deasa; soare.color.set(L.soare); soare.intensity = L.tarie; cerLumina.intensity = L.cer; dir.set(...L.dir);
    [u.left, u.right, u.top, u.bottom, u.far] = L.umbra; u.near = 1; u.updateProjectionMatrix(); if (soare.shadow.mapSize.x !== marime) { soare.shadow.mapSize.setScalar(marime); soare.shadow.map?.dispose(); soare.shadow.map = null; } r.shadowMap.needsUpdate = true;
    K.zi.value = +zi; K.tarie.value = zi ? .14 : .16; post.limita.value = .9; K.expunere.value = L.expunere ?? 1; K.satura.value = zi ? 1.06 : 1.24; K.contrast.value = zi ? 1 : 1.15; K.curba.value = zi ? .46 : 0; K.cuRaze.value = 0; zare.visible = camp.visible = zi; stol.arata(zi); fest.arata(!zi); foc.arata(!zi); gloata.festival(!zi); traseu.arata(fel); for (const k in copii) if (k !== fel) copii[k].ascunde(); copii[fel].murdar = true; R.cos.visible = !zi; S.roti(zi ? 0 : .1);
  }
  function intuneca(k) { const L = LUMINI.nibiru, K = post.K; cer.seara.material.uniforms.tarie.value = L.fundal * .035 ** k; scena.environmentIntensity = L.mediu * .2 ** k; soare.intensity = lin(L.tarie, .4, k); soare.color.copy(CULORI.soare).lerp(CULORI.luna, k); cerLumina.intensity = lin(L.cer, .25, k); scena.fog.color.copy(CULORI.ceata).lerp(CULORI.noapteCeata, k); K.expunere.value = L.expunere * (1 + .05 * k); K.tarie.value = lin(.16, .34, k); post.limita.value = lin(.9, .86, k); for (const e of R.seara) e.m.emissiveIntensity = e.zi * (1 + e.plus * k); gloata.culoare(OM_ZI, OM_NOAPTE, k); }

  /* --- încărcarea --- */
  async function incarca() {
    const panza = document.createElement('canvas'); panza.className = 'es-panza'; ui.rad.prepend(panza); r = new T.WebGLRenderer({ canvas: panza, antialias: false, ...PLACA, stencil: false }); r.toneMapping = T.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false; r.info.autoReset = false;
    panza.addEventListener('webglcontextlost', e => { e.preventDefault(); if (oprit) return; cancelAnimationFrame(cadru); oprit = true; sal.usor = true; gazda.tine(); S.tacere(true); gazda.mesaj('Telefonul a oprit grafica 3D. Ieși și intră din nou: va porni o variantă mai ușoară.'); });
    post = imagine(r, A); R = await resurse(gazda.baza, A, k => ui.incarcat(k * .7), afara); if (afara()) return; await respira();
    M = materiale(R, A); cer = ceruri(r, R); scena.add(cer.zi, cer.seara); copii = { cartier: new Copii(scena, A), nibiru: new Copii(scena, A) }; const strazi = cartier(R, A, M, copii.cartier), zidari = { cartier: strazi }; traseu = new Traseu(scena, copii, zidari, A); await respira(); if (afara()) return;
    fest = zidari.nibiru = festival(R, A, scena, copii.nibiru, traseu); zare = strazi.orizont(); camp = new T.Mesh(new T.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), M.camp); camp.position.y = -.015; camp.receiveShadow = true; scena.add(zare, camp); foc = artificii(scena, A); stol = pasari(scena, A); ui.incarcat(.75); await respira(); if (afara()) return;
    P = personaje(R, scena); gloata = multime(r, R, scena, A); fest.g.add(...gloata.grupuri); R.cos = new T.Group(); for (const p of R.lib.cos) { const m = new T.Mesh(p.geo, p.mat); m.castShadow = m.receiveShadow = true; R.cos.add(m); } R.cos.scale.setScalar(1.25); R.cos.rotation.order = P.selly.g.rotation.order = 'YXZ'; scena.add(R.cos);
    c = new Alergare(traseu, { sare() { S.reda('sare'); P.selly.acum = ''; if (!c.inCos) P.selly.face('A_Sare', .06, { odata: true, iute: 1.15 }); }, aluneca() { S.reda('aluneca'); P.selly.acum = ''; if (!c.inCos) P.selly.face('A_Alunec2', .08, { odata: true }); }, pas: () => S.reda('pas'), moneda(m, n) { m.c.vazut = false; copii[lume].murdar = true; S.reda('moneda', n); }, zgarie() { S.reda('loveste'); S.reda('fluier'); gazda.vibreaza?.(60); ui.mesaj('Sunt pe urmele tale!'); }, strada: n => n && ui.mesaj(n), portal, prins });
    intro = new Intro(P, ecran, traseu.lumina, { descindere() { S.reda('loveste'); S.reda('fluier'); ui.mesaj('Poliția! Nimeni nu mișcă!'); } });
    pixeli = new Pixeli(A, masoara); pixeli.usureaza = () => { A.umbraRara = true; }; observ = new ResizeObserver(masoara); observ.observe(ui.rad); masoara();
    /* cele două lumi se zidesc pe ascuns, apoi se desenează o dată, ca în joc să nu mai fie nimic de pregătit */
    traseu.pregateste('cartier'); traseu.pregateste('nibiru'); while (!traseu.lucreaza(24)) { await respira(); if (afara()) return; } ui.incarcat(.84); const texturi = new Set(Object.values(R.poza)); scena.traverse(o => { for (const m of [o.material ?? []].flat()) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) if (m[k]) texturi.add(m[k]); }); for (const l of Object.values(R.lib)) for (const p of l) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) if (p.mat[k]) texturi.add(p.mat[k]);
    let t0 = performance.now(), n = 0; for (const t of texturi) { if (t.image) r.initTexture(t); n++; if (performance.now() - t0 > 30) { ui.incarcat(.84 + .06 * n / texturi.size); await respira(); if (afara()) return; t0 = performance.now(); } }
    for (const k of ['nibiru', 'cartier']) { aprinde(k); if (k === 'nibiru') { c.inCos = true; intuneca(0); } else c.inCos = false; await incalzeste(k); if (afara()) return; ui.incarcat(k === 'nibiru' ? .95 : 1); }
    taste = comenzi(ui.rad, { stare: () => c.st, sari: () => intro.sari(), pauza, comanda: x => c.comanda(x), sunet() { ui.mesaj(S.comuta() ? 'Sunet pornit (M)' : 'Sunet oprit (M)', 900); }, ascuns(da) { if (da) { if (c.st === 'fuga' || c.st === 'intro') pauza(); S.tacere(true); } else if (c.st !== 'pauza') S.tacere(false); }, plecat: () => semn(false) });
    c.st = 'meniu'; ui.gata(gazda.record); gazda.gata(); cadru = requestAnimationFrame(bucla);
  }
  /* Cere programele video fără să blocheze pagina, apoi desenează totul o dată, oriunde ar fi. */
  async function incalzeste(fel) {
    copii[fel].pregateste(); P.selly.g.visible = true; for (const o of [...P.jandarmi, ...P.mascati, ...gloata.oameni]) o.g.visible = true; ecran.cam.position.set(0, 3, 6); ecran.cam.lookAt(0, 1, -10); await r.compileAsync(scena, ecran.cam); if (afara()) return; const taiate = []; scena.traverse(o => { if (o.isMesh && o.frustumCulled) { taiate.push(o); o.frustumCulled = false; } }); r.shadowMap.needsUpdate = true; post.deseneaza(scena, ecran.cam); for (const o of taiate) o.frustumCulled = true; for (const o of [...P.jandarmi, ...P.mascati, ...gloata.oameni]) o.g.visible = false; copii[fel].murdar = true; await respira();
  }
  function masoara() { const l = ui.rad.clientWidth, h = ui.rad.clientHeight; if (!l || !h || oprit || !post) return; r.setPixelRatio(pixeli.puncte); r.setSize(l, h, false); post.masoara(l * pixeli.puncte, h * pixeli.puncte); ecran.masoara(l, h); }

  /* --- mersul jocului --- */
  async function start() {
    if (!c || asteaptaStart || c.st !== 'meniu' && c.st !== 'final') return; asteaptaStart = true; S.trezeste(); gazda.tura();
    if (c.st === 'final') { ui.arata('negru'); if (lume !== 'cartier') intuneca(0); traseu.pregateste('cartier'); traseu.fel = 'cartier'; while (!traseu.lucreaza(14)) { await respira(); if (afara()) return; } traseu.pregateste('nibiru'); traseu.lucreaza(50); aprinde('cartier'); }
    clearTimeout(sfarsit); c.nou(); c.st = 'intro'; P.selly.acum = ''; ecran.deodata(); ui.arata(''); intro.porneste(traseu.bucati[0]); asteaptaStart = false;
  }
  function pauza() { if (!c) return; if (c.st === 'fuga' || c.st === 'intro') { inapoiDin = c.st; c.st = 'pauza'; S.tacere(true); ui.mesaj('Pauză. Apasă pe ecran ca să continui.', 0); ui.pauza(true); } else if (c.st === 'pauza') { c.st = inapoiDin; S.tacere(false); ui.pauza(false); ui.mesaj(inapoiDin === 'fuga' ? 'Fugi!' : ''); } }
  function portal() {
    S.reda('portal'); ui.fulgera(); const fel = lume === 'cartier' ? 'nibiru' : 'cartier'; while (!traseu.lucreaza(1000)); if (lume === 'nibiru') intuneca(0); intro.ascunde(); aprinde(fel); traseu.pregateste(fel === 'nibiru' ? 'cartier' : 'nibiru'); c.inCos = fel === 'nibiru'; c.s = 0; c.x = c.y = c.vy = 0; c.banda = 1; c.intoarce = false; c.jd = 9; yaw = 0; ecran.deodata(); P.selly.acum = ''; if (c.inCos) intuneca(0); ui.mesaj(c.inCos ? 'Nibiru, în coș de cumpărături!' : 'Înapoi în Ferentari');
  }
  function prins(motiv) { S.reda('loveste'); S.roti(0); gazda.vibreaza?.(160); if (!c.cadere && !c.inCos) P.selly.face('A_Lovit', .08, { odata: true }); sfarsit = setTimeout(() => { if (oprit) return; c.st = 'final'; ui.final(c, motiv, gazda.incheie(Math.floor(c.scor), { metri: Math.floor(c.dist), monede: c.monede }) ?? {}); }, 1500); }

  /* --- un cadru --- */
  let inainteT = 0, ceas = 0;
  function bucla(t) { if (oprit) return; cadru = requestAnimationFrame(bucla); const ms = t - inainteT; inainteT = t; if (c.st === 'pauza' || asteaptaStart) return; if (c.st === 'fuga') pixeli.cadru(ms); misca(Math.min(.05, Math.max(0, ms / 1000))); deseneaza(); }
  function deseneaza() { r.info.reset(); if (!A.umbraRara || ++umbraRand % 2) r.shadowMap.needsUpdate = true; post.deseneaza(scena, ecran.cam); }
  function misca(dt) {
    ceas += dt; CEAS.value = ceas; if (c.st === 'fuga') c.pas(dt); else if (c.st === 'mort' || c.st === 'final') c.pasMort(dt); traseu.lucreaza(A.d(5, 3)); const b = c.b, { selly, jandarmi } = P;
    b.punct(c.x, c.s, c.y, loc); if (c.cadere) loc.addScaledVector(b.spre, c.tMort * 3); const drept = -b.h * Math.PI / 2; yaw += (drept - yaw) * spre(9, dt); const dx = BENZI[c.banda] - c.x, inclin = strange(dx * .16, -.3, .3), fuga = c.st === 'fuga';
    if (c.st === 'meniu') { intro.meniu(traseu.bucati[0], ceas); selly.face('A_Stat', .3); }
    else if (c.st === 'intro') { if (intro.pas(traseu.bucati[0], dt)) { c.start(); traseu.arata(lume); yaw = 0; selly.acum = ''; ui.arata('hud'); ui.mesaj('Fugi!'); ecran.deodata(); b.punct(0, c.s, 0, loc); } }
    if (c.st !== 'meniu' && c.st !== 'intro') {
      const k = ecran; selly.g.position.copy(loc); selly.g.rotation.set(0, yaw - (fuga && !c.inCos ? inclin * .9 : 0), fuga && !c.inCos ? -k.lat * .05 : 0);
      if (c.inCos) inCarucior(dt, inclin); else if (fuga) { if (c.jos > 0 || c.y > .05); else if (c.impiedicat > 0) selly.face('A_Imp', .06, { odata: true, iute: 1.2 }); else { selly.face('A_Fuga', c.atins > 0 ? .1 : .14); selly.iuteala = strange(c.v / 10, 1, 1.5); } }
      jandarmi.forEach((j, i) => { const d = c.jd + [0, .25, 1.5][i]; j.g.visible = d < 8.4 && !c.cadere; if (!j.g.visible) return; b.punct(strange(c.x * .6 + [-1.35, 1.35, 0][i], -2.8, 2.8), c.s - d, 0, j.g.position); j.g.rotation.y = yaw; const ce = fuga ? 'J_Fuga' : c.jd < 1.7 ? 'J_Stat' : 'Jog_Fwd_Loop'; j.face(ce, .2); if (ce === 'J_Fuga') j.iuteala = strange(c.v / 10, 1, 1.5) + i * .04; j.pas(dt); });
      post.iute.value = k.pas(dt, c, loc, yaw, ceas); ui.numere(c); if (lume === 'cartier') intro.dupa(dt, loc); inainte.copy(k.fata);
    } else { for (const j of jandarmi) j.g.visible = false; post.iute.value = 0; }
    selly.g.visible = true; selly.pas(dt); if (c.inCos) P.inCos(); const p = c.st === 'meniu' || c.st === 'intro' ? selly.g.position : loc;
    /* soarele merge cu jucătorul, din pătrățică în pătrățică, ca marginea umbrelor să nu tremure */
    const pas = (soare.shadow.camera.right - soare.shadow.camera.left) / soare.shadow.mapSize.x; v.copy(dir).normalize(); lx.set(0, 1, 0).cross(v).normalize(); ly.copy(v).cross(lx); const tx = Math.round(p.dot(lx) / pas) * pas - p.dot(lx), ty = Math.round(p.dot(ly) / pas) * pas - p.dot(ly); soare.target.position.copy(p).addScaledVector(lx, tx).addScaledVector(ly, ty); soare.position.copy(soare.target.position).add(dir);
    traseu.pas(dt); copii[lume].alege(ecran.cam);
    if (lume === 'nibiru') { const n = catNoapte(loc.z); intuneca(n); fest.pas(dt, loc.z, n); foc.pas(dt, ui.rad.clientHeight * pixeli.puncte); gloata.pasFestival(dt, loc.z); }
    else { zare.position.set(p.x, 0, p.z); camp.position.x = p.x; camp.position.z = p.z; stol.pas(dt, p, inainte); gloata.pasCartier(dt, p, traseu.bucati); if (post.soare) { v.copy(dir).normalize().multiplyScalar(900).add(ecran.cam.position); ecran.cam.updateMatrixWorld(); v.project(ecran.cam); post.soare.spre.value.set(v.x * .5 + .5, v.y * .5 + .5); post.K.cuRaze.value = v.z < 1 ? 1 : 0; } }
  }
  /* Selly în coșul de cumpărături: tremură pe pavaj, se apleacă la schimbarea benzii și se răstoarnă la final. */
  function inCarucior(dt, inclin) {
    const { selly } = P, g = R.cos, k = clatin, cad = c.st === 'fuga' ? 0 : Math.min(1, c.tMort * 2.6); k[0] += (-ecran.lat * .085 - k[0]) * spre(8, dt); k[1] += ((c.atins > 0 ? -.07 * c.atins / .22 : 0) + (c.y > .05 ? .05 : 0) - k[1]) * spre(10, dt); const tremura = Math.sin(ceas * 31) * .007 + Math.sin(ceas * 13.7) * .005, z = cad ? -1.15 * cad * cad : k[0] + tremura, sus = Math.abs(Math.sin(ceas * 27)) * .018;
    g.position.copy(loc); g.position.y += sus + .25 * cad; selly.g.position.copy(loc).addScaledVector(c.b.spre, -.04); selly.g.position.y += .2 - (c.jos > 0 ? .3 : 0) + .15 * cad; for (const o of [g, selly.g]) o.rotation.set(k[1], yaw - inclin * .8, z); selly.face('Sitting_Idle_Loop', .1);
  }

  function opreste() {
    if (proba.acum === test) proba.acum = null; oprit = true; cancelAnimationFrame(cadru); clearTimeout(sfarsit); semn(false); taste?.(); observ?.disconnect(); S.opreste(); ui.opreste(); gazda.tine();
    P?.opreste(); gloata?.opreste(); traseu?.opreste(); for (const k in copii ?? {}) copii[k].opreste(); cer?.opreste(); post?.opreste(); soare.shadow.map?.dispose(); const gata = new Set(), scoate = x => { if (x && !gata.has(x)) { gata.add(x); x.dispose?.(); } };
    const deMaterial = m => { if (!m?.isMaterial) return; for (const k in m) if (m[k]?.isTexture) { scoate(m[k]); m[k].image?.close?.(); } scoate(m); }; scena.traverse(o => { scoate(o.geometry); [o.material].flat().forEach(deMaterial); }); for (const t of Object.values(R?.poza ?? {})) scoate(t); for (const l of Object.values(R?.lib ?? {})) if (Array.isArray(l)) for (const p of l) { scoate(p.geo); deMaterial(p.mat); } for (const m of [M, M?.casa, M?.fatada]) for (const x of Object.values(m ?? {})) deMaterial(x?.mat ?? x);
    r?.dispose(); r?.forceContextLoss(); r?.domElement.remove(); R = M = null;
  }
  const test = { A, S, ui, get c() { return c; }, get r() { return r; }, get traseu() { return traseu; }, get lume() { return lume; }, get pixeli() { return pixeli; }, get post() { return post; }, get copii() { return copii; }, scena, ecran, start, portal, intuneca, misca, deseneaza, get intro() { return intro; }, get P() { return P; }, get R() { return R; }, soare };
  proba.acum = test; incarca().catch(e => { if (oprit) return; console.error(e); ui.eroare('Jocul nu s-a încărcat. Verifică semnalul, ieși și intră din nou.'); }); return { opreste };
}
/* Dacă telefonul închide pagina din lipsă de memorie, semnul rămâne și data viitoare pornește varianta ușoară. */
function semn(da) { try { const era = sessionStorage.getItem('escape-viu'); if (da) sessionStorage.setItem('escape-viu', '1'); else sessionStorage.removeItem('escape-viu'); return !!era; } catch { return false; } }
