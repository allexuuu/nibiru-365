/* Selly: Nibiru Dive. Aici pornesc toate: încărcarea, degetul și tastele, bucla de desen, ieșirea curată. */
import { GATA_ATINGEREA } from '../../nucleu/aparat.js';
import { strans, zar, culoare } from './unelte.js';
import { aparat, regulator } from './aparat.js';
import { Ecrane, buton } from './ecrane.js';
import { Sunete } from './sunete.js';
import { Progres, EFECTE } from './date.js';
import { Fir, Regizor, Intrerupt } from './scenariu.js';
import { Lume } from './lume.js';
import { acasa } from './moduri.js';
/* Jocul pornit acum; îl folosesc doar testele. */
export const proba = { acum: null };
const CADRU_MAX = .05, PRAG_TRAS = 16, ALB = culoare('#fff');

export default async function (gazda) {
  const P = new Progres(gazda); if (semn()) P.p.usor = true;
  const A = aparat(gazda.setari.grafica, P.p.usor === true), { reglaje } = P.p, oprire = new AbortController(), sunet = new Sunete(!gazda.setari.sunet || !reglaje.sunet), fir = new Fir(), regie = new Regizor(), ui = new Ecrane(gazda, () => { sunet.trezeste(); sunet.apasa(); });
  let oprit = false, id = 0, t0 = 0, lume = null, reg = null, observ = null, redeseneaza = 0, puse = 2, dim = null; const { signal } = oprire, afara = () => oprit || !ui.rad.isConnected;
  gazda.scena.append(ui.rad); gazda.gata(); if (A.telefon) semn(true);

  /* --- degetul și tastele --- */
  const deget = { jos: false, n: 0, dx: 0, x0: 0, id: null, sens: 0 }, taste = new Set(), STANGA = ['ArrowLeft', 'KeyA'], DREAPTA = ['ArrowRight', 'KeyD'], asculta = (tinta, ev, fa, o) => tinta.addEventListener(ev, fa, { signal, ...o });
  const apasa = () => { sunet.trezeste(); deget.jos = true; deget.n++; }, ridica = () => { deget.jos = false; };
  asculta(ui.panza, 'pointerdown', e => { if (deget.id !== null && deget.jos) return; apasa(); Object.assign(deget, { id: e.pointerId, x0: e.clientX, dx: 0 }); try { ui.panza.setPointerCapture(e.pointerId); } catch { /* degetul s-a ridicat deja */ } }); asculta(ui.panza, 'pointermove', e => { if (deget.jos && e.pointerId === deget.id) deget.dx = e.clientX - deget.x0; });
  for (const ev of GATA_ATINGEREA) asculta(ui.panza, ev, e => { if (e.pointerId === deget.id) ridica(); }); asculta(ui.rad, 'contextmenu', e => e.preventDefault());
  const sens = () => { deget.sens = DREAPTA.some(k => taste.has(k)) - STANGA.some(k => taste.has(k)); };
  asculta(window, 'keydown', e => { if (e.code === 'Space' && !e.target.closest?.('button,a,input')) { e.preventDefault(); if (!e.repeat) { deget.dx = 0; apasa(); } } taste.add(e.code); sens(); ui.tasta(e.code, true); if (e.code === 'Escape' && !e.repeat && !ui.inapoi()) J.pauza(); });
  asculta(window, 'keyup', e => { if (e.code === 'Space') ridica(); ui.tasta(e.code, false); taste.delete(e.code); sens(); }); asculta(window, 'blur', () => { ridica(); ui.lasa(); taste.clear(); sens(); });
  asculta(document, 'visibilitychange', () => { sunet.ascunde(document.hidden); if (document.hidden) { ridica(); ui.lasa(); if (J.inAer) J.pauza(); } });

  /* ce văd celelalte fișiere din joc */
  const J = {
    gazda, P, ui, sunet, fir, regie, deget, get lume() { return lume; }, ritm: 1, rasarit: 0, viu: null, dupaCadru: null, foaie: false, saritura: null, get inAer() { return !!this.saritura && !ui.deschise.size; },
    /* cât trage degetul în lateral, de la -1 la 1 */
    tras() { if (deget.sens) return deget.sens; const m = Math.abs(deget.dx); return m < PRAG_TRAS ? 0 : Math.sign(deget.dx) * strans((m - PRAG_TRAS) / (.16 * Math.min(innerWidth, 460))); }, vibreaza(x) { if (P.p.reglaje.vibratii) gazda.vibreaza(x); },
    /* poziția cerută acum: butonul ținut; degetul pe ecran înseamnă ghem */
    figura() { return ui.figura || (deget.jos ? 'ghem' : ''); },
    async cer(nume) { await lume.seFace(nume); if (oprit) throw new Intrerupt(); const { efect } = P.p; lume.stropi.ton.copy(culoare(EFECTE.find(e => e.id === efect).ton)).lerp(ALB, efect === 'alb' ? .5 : .1).multiplyScalar(nume === 'noapte' ? .5 : 1); sunet.energie = lume.cer.c.ritm; },
    async imbraca(id) { const c = await lume.corpul(id); if (oprit) throw new Intrerupt(); c.ud(0); return c; },
    cadrul(d) { dim = d; masoara(); },
    async pauza() { if (this.oprita || !ui.h || ui.h.el.hidden || ui.deschise.size) return; this.oprita = true; redeseneaza = 2; sunet.bate(0); try { const v = await ui.foaie('Pauză', [buton('da', 'Continuă', { mare: true }), buton('nu', 'Ieși în meniu')], { inapoi: false }); if (v === 'nu') { fir.intrerupe(); ui.intrerupe(); } } catch { /* s-a ieșit din joc */ } this.oprita = false; },
  }; ui.laPauza = () => J.pauza();

  function masoara() { if (oprit || !lume?.post) return; const [l, h] = dim ?? [ui.rad.clientWidth, ui.rad.clientHeight]; if (!l || !h) return; lume.masoara(l, h, dim ? 1 : A.puncte); regie.cam.aspect = l / h; regie.cam.updateProjectionMatrix(); redeseneaza = 2; }
  function bucla(acum) {
    if (oprit) return; id = requestAnimationFrame(bucla); const ms = acum - t0, dt = strans(ms / 1000, 0, CADRU_MAX); t0 = acum; if (J.oprita) { if (redeseneaza > 0) { redeseneaza--; lume.cadru(0, regie.cam, true); } return; } if (!dim) reg.cadru(ms);
    const dtL = dt * J.ritm; lume.t += dtL; lume.bucurie = Math.max(0, lume.bucurie - .28 * dt); J.viu?.(dtL, dt); lume.corp.casca.pas(dt, regie.cam.position); fir.cadru(dt, dtL); if (oprit) return;
    if (lume.cer.nume === 'noapte' && (puse -= dt) < 0) { puse = zar(1.4, 4); for (let n = zar() < .5 ? 1 : 2; n--;) { const d = zar(230, 350), l = zar(-95, 95), [x, z] = zar() < .5 ? [.9536, .3011] : [-.5070, -.8619]; lume.artificiu(x * d - z * l, zar(62, 132), z * d + x * l, 1.25); } }
    regie.cadru(dt); lume.cadru(dtL, regie.cam, regie.taiat); regie.taiat = false; J.dupaCadru?.(ui.panza);
  }
  async function joaca() { while (!oprit) { try { await acasa(J); } catch (e) { if (oprit) return; if (!(e instanceof Intrerupt)) { console.error(e); await new Promise(g => setTimeout(g, 500)); } fir.intrerupe(); ui.intrerupe(); J.ritm = 1; J.dupaCadru = null; if (dim) J.cadrul(null); ui.seFilmeaza(false); sunet.subApa(false); sunet.bate(0); } } }
  function opreste() {
    if (oprit) return; oprit = true; if (proba.acum === J) proba.acum = null; cancelAnimationFrame(id); oprire.abort(new Intrerupt()); observ?.disconnect(); fir.inchide(); ui.intrerupe(); sunet.opreste(); semn(false); P.tine(); lume?.opreste(); lume = null;
  }
  proba.acum = J; J.A = A; Object.defineProperty(J, 'reg', { get: () => reg });
  (async () => {
    try {
      lume = new Lume(ui.panza, A, gazda.baza, signal); asculta(ui.panza, 'webglcontextlost', e => { e.preventDefault(); if (oprit) return; cancelAnimationFrame(id); P.p.usor = true; P.tine(); gazda.mesaj('Telefonul a oprit grafica 3D. Ieși și intră din nou: va porni o variantă mai ușoară.'); });
      await lume.incarca(k => ui.incarcat(.97 * k)); if (afara()) return opreste(); reg = regulator(A, t => { lume.treapta = t; masoara(); }); observ = new ResizeObserver(masoara); observ.observe(ui.rad); masoara();
      joaca(); await new Promise(g => setTimeout(g)); if (oprit) return; t0 = performance.now(); id = requestAnimationFrame(bucla); requestAnimationFrame(() => requestAnimationFrame(() => ui.incarcat(1))); await lume.restul();
    } catch (e) { if (oprit || e instanceof Intrerupt) return; console.error(e); gazda.mesaj('Jocul nu s-a încărcat până la capăt. Verifică semnalul și intră din nou.'); }
  })();
  return { opreste };
}
/* Dacă telefonul închide pagina în timpul jocului (memorie puțină), semnul rămâne și data viitoare pornește varianta ușoară. */
function semn(da) { try { const ramas = sessionStorage.getItem('dive-viu') !== null; if (da === true) sessionStorage.setItem('dive-viu', '1'); else if (da === false) sessionStorage.removeItem('dive-viu'); return ramas; } catch { return false; } }
