/* MOD AVION: zbori deasupra norilor și ocolești telefoane uriașe din care ies bancnote. Aici se leagă lumea, regulile, sunetul și ecranele, și merge bucla jocului. */
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { stare, salveaza } from '../../nucleu/stare.js';
import { rasplata } from '../catalog.js';
import { facNuante, spre, lin, tine, linistit, telefon } from './nuante.js';
import { facRandare } from './randare.js';
import { facLumina } from './lumina.js';
import { facCer } from './cer.js';
import { facFum } from './fum.js';
import { facFurtuna } from './furtuna.js';
import { facAvion } from './avion.js';
import { facObiecte } from './obiecte.js';
import { facScantei, facBancnote } from './scantei.js';
import { facTrusa, facSunete } from './sunete.js';
import { facMuzica } from './muzica.js';
import { facSalvare } from './salvare.js';
import { facEcrane } from './ecrane.js';
import { facZbor } from './zbor.js';
import { NUME, VOPSELE, cifra, lei } from './date.js';

export default async function (gazda) {
  const { scena: cutie } = gazda, salvare = facSalvare(gazda), s = salvare.s, trusa = facTrusa(), sunet = facSunete(trusa), muzica = facMuzica(trusa, salvare), R = facRandare(cutie, stare.setari.grafica); trusa.taci(!stare.setari.sunet);
  let st = 'incarca', oprit = false, id = 0, inainte = 0, ceas = 0, deTrimis = null, adunat = 0, deLaFinal = 0, deget = null, atins = 0, Z = null; const taste = new Set(), asculta = [];

  /* --- butoanele din ecrane --- */
  const F = {
    porneste: () => porneste(), garaj: () => trece('garaj'), meniu: () => trece('meniu'), pauza: () => st === 'zbor' && opresteTimpul(), continua: () => continua(), sunet: () => schimbaSunet(), reia: () => reia(), energie: () => Z.energie(),
    garajFinal() { trimite(); trece('garaj'); }, meniuFinal() { trimite(); trece('meniu'); },
    renunta() { deTrimis = rezultat(); trimite(); laBanca(); s.record = Math.max(s.record, deFapt()); salvare.tine(); trusa.taci(!stare.setari.sunet); trece('meniu'); },
    piesa() { if (!stare.setari.muzica) { stare.setari.muzica = true; salveaza(); } atinge(); muzica.alege('piesa'); if (inJoc()) muzica.porneste(); }, beat() { if (!stare.setari.muzica) { stare.setari.muzica = true; salveaza(); } atinge(); muzica.alege('beat'); if (inJoc()) muzica.porneste(); },
    cumpara(ce, pret) { if (!salvare.cheltuie(pret)) return; s.garaj[ce]++; salvare.tine(); atinge(); sunet.fa('misiune'); E.arataGaraj(); },
    vopsea(i) { if (!s.vopsele.includes(i)) { if (!salvare.cheltuie(VOPSELE[i].pret)) return false; s.vopsele.push(i); atinge(); sunet.fa('misiune'); } s.vopsea = i; avion.vopseste(i); salvare.tine(); E.arataGaraj(); return true; },
  };
  const E = facEcrane(cutie, { salvare, muzica, fapte: F }); gazda.gata(); muzica.laSchimbare = () => E.muzicaSchimbata();
  const inJoc = () => st === 'zbor' || st === 'moare', atinge = () => trusa.porneste();

  /* --- lumea --- */
  const N = facNuante(), { U, nuanta } = N, { scena, cam, efecte } = R; R.leaga(U); const lumina = facLumina(scena); let cer, furtuna, avion, obiecte;
  try { [cer, furtuna, avion, obiecte] = await Promise.all([facCer(nuanta, U, R.r, scena), facFurtuna(nuanta, { sunet, laText: E.text }), facAvion(scena, U), facObiecte(scena, U)]); } catch (e) { curata(); throw e; } if (oprit) return { opreste() {} };
  const fum = facFum(nuanta, cer.atlas), scantei = facScantei(nuanta, cer.atlas, U), bancnote = facBancnote(obiecte.matBan); scena.add(cer.g, furtuna.g, fum.im, scantei.p, bancnote.im); avion.vopseste(s.vopsea); lumina.pas(0, 1);
  Z = facZbor({ U, salvare, obiecte, scantei, bancnote, fum, furtuna, cer, sunet, muzica, text: E.text, avion, vibreaza: ms => gazda.vibreaza(ms), laMoarte: final }); const { j } = Z;
  const poz = new T.Vector3(5, 4.4, 8), tinta = new T.Vector3(0, 3, -10), v = new T.Vector3(); let camp = 60;

  /* --- stările jocului --- */
  function trece(nou) { st = nou; E.arata(nou); if (nou === 'meniu' || nou === 'garaj') { E.text.avertisment(''); Z.odihna(); muzica.tarie = 0; muzica.ritm = 1; } }
  const rezultat = () => ({ scor: deFapt(), drum: Math.round(j.drum), bani: j.bani, combo: j.comboMax }), deFapt = () => Math.round(j.scor);
  const laBanca = () => { s.bani += Math.max(0, j.bani - adunat); adunat = j.bani; };
  function porneste(tura = true) {
    atinge(); trimite(); if (tura) gazda.tura(); j.lat = R.L; j.inalt = R.H; trusa.taci(!stare.setari.sunet); muzica.ritm = 1; muzica.porneste(true); adunat = 0; Z.incepe(); trece('zbor'); document.activeElement?.blur?.();
  }
  function opresteTimpul() { trece('pauza'); muzica.pauza(); trusa.taci(true); }
  function continua() { trece('zbor'); deget = null; trusa.taci(!stare.setari.sunet); muzica.porneste(); }
  function final() {
    const record = deFapt() > s.record, lipsa = s.record - deFapt(); if (record) s.record = deFapt(); laBanca(); salvare.tine(); deLaFinal = 0; muzica.tarie = .05; j.inCursa = false; deTrimis = rezultat(); trece('final');
    E.final({ record, lipsa, aduce: rasplata(gazda.j, deTrimis.scor), pretul: Z.pretReluare(), date: [['Scor', cifra(j.scor)], ['Distanță', cifra(j.drum) + ' m'], ['Strâns', lei(j.bani)], ['Combo maxim', j.comboMax], ['Record', cifra(s.record)], ['În cont', lei(s.bani)]] }); trimite();
  }
  function reia() { if (!salvare.cheltuie(Z.pretReluare())) return; deTrimis = null; Z.reia(); trece('zbor'); trusa.taci(!stare.setari.sunet); muzica.porneste(); }
  /* Runda se trimite cum se termină; dacă o reiei cu bani din joc, se trimite din nou, cu scorul mai mare. */
  function trimite() { const r = deTrimis; deTrimis = null; if (r) gazda.incheie(r.scor, { drum: r.drum, bani: r.bani, combo: r.combo }); }
  function schimbaSunet() { stare.setari.sunet = !stare.setari.sunet; salveaza(); if (stare.setari.sunet) atinge(); trusa.taci(!stare.setari.sunet || st === 'pauza'); E.sunet(); }

  /* --- degete și taste --- */
  const p = R.canvas;
  const la = (tinta2, nume, f, o) => { tinta2.addEventListener(nume, f, o); asculta.push(() => tinta2.removeEventListener(nume, f, o)); };
  la(p, 'pointerdown', e => { atinge(); if (st !== 'zbor') return; deget = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { p.setPointerCapture(e.pointerId); } catch { /* degetul a plecat deja */ } const t = performance.now(); if (e.pointerType === 'touch' && t - atins < 260) Z.energie(); atins = t; });
  la(p, 'pointermove', e => { if (!deget || e.pointerId !== deget.id || st !== 'zbor') return; Z.trage(e.clientX - deget.x, e.clientY - deget.y); deget.x = e.clientX; deget.y = e.clientY; });
  for (const n of ['pointerup', 'pointercancel']) la(p, n, e => { if (deget?.id === e.pointerId) deget = null; });
  la(window, 'keydown', e => {
    if (document.querySelector('.rezultat')) return; if (E.muzicaDeschisa) { if (e.code === 'Escape') E.arataMuzica(false); return; } if (/^(Arrow|Space)/.test(e.code) && st === 'zbor') e.preventDefault(); if (e.repeat) return; taste.add(e.code);
    if (e.code === 'Space') { if (st === 'zbor') Z.energie(); } else if (e.code === 'KeyM') schimbaSunet(); else if (e.code === 'KeyN') muzica.urmatoarea();
    else if (e.code === 'KeyP' || e.code === 'Escape') { if (st === 'zbor') opresteTimpul(); else if (st === 'pauza') continua(); else if (st === 'garaj') trece('meniu'); }
    else if (e.code === 'Enter' && !/^(BUTTON|A)$/.test(document.activeElement?.tagName)) { if (st === 'meniu' || st === 'final' && deLaFinal > .6) porneste(); else if (st === 'pauza') continua(); }
  });
  la(window, 'keyup', e => taste.delete(e.code)); la(window, 'blur', () => { taste.clear(); if (st === 'zbor') setTimeout(() => !oprit && st === 'zbor' && !document.hasFocus() && opresteTimpul()); }); la(document, 'visibilitychange', () => { if (document.hidden && st === 'zbor') opresteTimpul(); });
  la(cutie, 'dragover', e => e.preventDefault()); la(cutie, 'drop', e => { e.preventDefault(); muzica.pune(e.dataTransfer?.files ?? []); }); la(p, 'webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(id); gazda.mesaj('Telefonul a oprit grafica 3D. Ieși și intră din nou în joc.'); });
  const apasat = (...k) => k.some(x => taste.has(x)) ? 1 : 0;

  /* --- camera --- */
  function camera(dt) {
    const inalt = R.H > R.L;
    if (j.inCursa || st === 'final') {
      j.scutura = Math.max(0, j.scutura - dt * 2.2); const t = linistit ? 0 : j.scutura * j.scutura * .7, k = 1 - Math.exp(-dt * 9); poz.lerp(v.set(j.x * .8, j.y * .72 + (inalt ? 4.3 : 4.1), inalt ? 10.4 : 7.5), k); tinta.lerp(v.set(j.x * .84, j.y * .66 + (inalt ? 1.6 : 1.15), -14), k);
      cam.position.set(poz.x + (Math.random() - .5) * t, poz.y + (Math.random() - .5) * t, poz.z); cam.lookAt(tinta); cam.rotateZ(-j.vx * .0042 + Math.sin(ceas * .7) * .006 + Math.sin(ceas * 1.2) * .03 * U.uEnergie.value); camp = spre(camp, (inalt ? 60 : telefon ? 58 : 64) + tine((j.viteza - 36) * .14, 0, 14) - 5 * U.uEnergie.value + 7 * U.uTare.value, 3, dt);
    } else {
      const g = st === 'garaj', a = g ? 2.5 + Math.sin(ceas * .22) * .55 : .55 + Math.sin(ceas * .17) * .5, d = inalt ? 10.5 : g ? 7.2 : 8.2; v.set(Math.sin(a) * d * (g ? 1 : .75), j.y + (g ? 2.1 : 2.2), g ? Math.cos(a) * d : d); poz.lerp(v, 1 - Math.exp(-dt * 2.6)); tinta.lerp(v.set(0, j.y + (inalt ? 1.9 : 1.5), 0), 1 - Math.exp(-dt * 3));
      cam.position.copy(poz); cam.lookAt(tinta); if (!inalt) cam.translateX(-1.9); else if (g) cam.rotateX(-.36); camp = spre(camp, inalt ? 66 : 52, 3, dt);
    }
    if (Math.abs(cam.fov - camp) > .02) { cam.fov = camp; cam.updateProjectionMatrix(); } scantei.marime.value = R.H * R.densitate * .45 / Math.tan(cam.fov * Math.PI / 360);
  }

  /* --- un pas din tot jocul --- */
  function pas(real) {
    ceas += real; deLaFinal += real; R.vegheaza(real); if (st === 'pauza') { R.deseneaza(); return; } j.lat = R.L; j.inalt = R.H;
    const zbor = st === 'zbor', moare = st === 'moare' || zbor && j.moare; if (moare && zbor) st = 'moare'; j.incet = spre(j.incet, moare ? .25 : zbor && j.energieT > 0 ? .58 : 1, 6, real); const dt = real * j.incet; j.timp += dt;
    U.uTimp.value += dt; efecte.uCeas.value = ceas % 600; U.uEnergie.value = spre(U.uEnergie.value, j.energieT > 0 ? 1 : 0, 4, real); j.tare = Math.max(0, j.tare - dt); U.uTare.value = spre(U.uTare.value, j.tare > 0 ? 1 : 0, 5, real); U.uPuls.value = spre(U.uPuls.value, muzica.puls(), 18, real); muzica.pasCadru(); lumina.pas(cer.acum, 1 - Math.exp(-real * .9));
    if (zbor && !moare) Z.zboara(real, dt, apasat('ArrowRight', 'KeyD') - apasat('ArrowLeft', 'KeyA'), apasat('ArrowUp', 'KeyW') - apasat('ArrowDown', 'KeyS')); else if (!moare && st !== 'final') Z.pluteste(real);
    j.drum += j.viteza * dt; U.uDrum.value = j.drum % 8400; efecte.uGoana.value = zbor && !linistit ? tine((j.viteza - 40) / 70) : 0; U.uInfectie.value = spre(U.uInfectie.value, j.infectie, 8, real); sunet.motor(inJoc() ? j.viteza : 0);
    j.strica = Math.max(0, j.strica - real * 1.7); j.fulger = Math.max(0, j.fulger - real * 1.4); efecte.uFulger.value.set(...j.fulgerCul, j.fulger * .5);
    avion.pas(j, real, ceas, fum, tine(1.4 - U.uLuminat.value.r * 1.4)); if (zbor && !j.moare) avion.g.visible = !(j.ferit > 0 && j.ferit < 1.45 && Math.sin(ceas * 38) > .2);
    if (j.joaca) Z.intalniri(dt); else if (j.moare) { Z.cade(real); efecte.uMort.value = lin(1, 2, j.deCand); } else if (st === 'final') avion.g.visible = false; if (!j.moare) efecte.uMort.value = spre(efecte.uMort.value, 0, st === 'final' ? 1.2 : 6, real); if (j.joaca) Z.inFurtuna(dt);
    furtuna.pas(j, dt, real); cer.pas(dt, real, j.drum, j.viteza); fum.pas(dt); bancnote.pas(dt, cam.position.z); camera(real);
    if (inJoc()) E.cifre(real, j, Z.plinEnergie(), j.energie >= 8 && j.energieT <= 0); R.deseneaza();
  }

  function curata() { if (oprit) return; oprit = true; cancelAnimationFrame(id); for (const f of asculta) f(); muzica.opreste(); sunet.opreste(); trusa.opreste(); cer?.opreste(); R.opreste(); E.rad.remove(); }
  /* Totul se desenează o dată cu ecranul de încărcare pus, ca primele secunde să nu sacadeze. */
  trece('meniu'); await R.pregateste(); if (oprit) return { opreste() {} }; pas(.016); muzica.pregateste(); obiecte.ascunde(); E.gata();
  const cadru = t => { if (oprit) return; id = requestAnimationFrame(cadru); const real = Math.min(.05, (t - inainte) / 1000 || .016); inainte = t; if (real > 0) pas(real); }; id = requestAnimationFrame(cadru);
  if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) cutie.proba = { Z, j, U, R, E, F, cer, furtuna, fum, avion, obiecte, muzica, trusa, salvare, pas, trece, porneste, opresteBucla() { cancelAnimationFrame(id); }, get st() { return st; } };
  return { opreste() { if (oprit) return; if (deTrimis) { const r = deTrimis; deTrimis = null; gazda.incheie(r.scor, { drum: r.drum, bani: r.bani, combo: r.combo }); } curata(); delete cutie.proba; gazda.tine(); } };
}
