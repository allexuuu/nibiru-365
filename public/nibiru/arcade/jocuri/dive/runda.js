/* O săritură cap-coadă: vine pe marginea epavei, se ghemuiește, zboară prin poziții, intră în apă, iese la suprafață. Camera și strigătele sunt tot aici. */
import { T, v3, strans, neted, apropie, zar, unul, TUR } from './unelte.js';
import { locul } from './epava.js';
import { valLa } from './marea.js';
import { EFECTE, puncteaza, strigaSalt, sfat } from './date.js';
import { Saritura, GREU, FIGURI, VERDE, cadere, pornire } from './saritura.js';

const MERS = .85, VENIRE = 1.5, PAS_PICIOR = .22, PLIN = 1;   // PLIN = în câte secunde se ghemuiește de tot
const LA_INTRARE = [['PE SPATE!', 'mare rau'], ['PLEOSC!', ''], ['PE BURTĂ!', 'mare'], ['CA SELLY!', 'mare aur']], BUCURIE = [.5, .35, .65, 1], TREMUR = [[60, 40, 120], 40, 40, [20, 30, 20]];

/* Monedele stau pe drumul unei sărituri aproape pline. */
function punMonede(lume, p) { const { sus, larg } = pornire(.92), cat = cadere(p.y + .2, sus); lume.monede.toate.forEach((m, i) => { const t = .3 + (cat - .62) * i / 5; m.loc.set(p.x, p.y + 1.2 + sus * t - GREU / 2 * t * t, p.z + .35 + larg * t); m.vie = true; }); }

export async function saritura(J, { h, cer, eticheta = '', scor = 0, combo = 1, papusa = false }) {
  const { lume, ui, fir, regie, sunet, deget, P } = J, { p: sal } = P, loc = locul(h), cifre = sal.cifre, inalt = regie.inalt, la = (a, b) => inalt ? a : b;
  ui.goleste(); J.ritm = 1; regie.zgaltaie = 0; sunet.subApa(false); await J.cer(cer); const corp = await J.imbraca(sal.tinuta); corp.expresie({ ras: .3, sprancene: .2 }); ui.hud({ scor, sub: eticheta, monede: sal.monede, combo });
  const efect = EFECTE.find(e => e.id === sal.efect), { mari } = lume.plut, nou = cifre.sarituri < 6; lume.monede.ascunde(); mari.forEach((m, i) => { m.visible = papusa; m.scale.setScalar(1.7); m.position.set(loc.x + [.1, -.6, .7, 0][i], .8, loc.z + 7.6 * cadere(loc.y, 8.2) * [.8, 1, 1.25, 1.5][i]); }); lume.monede.ascunde();

  const s = new Saritura(lume, corp, loc, {
    desprins() { sunet.saltul(); J.vibreaza(15); corp.expresie(h >= 7 ? { uimit: .8 } : { ras: 1 }); if (s.putere > VERDE) ui.striga('CE ELAN!'); },
    salt(n) { ui.striga(strigaSalt(n)); sunet.bine(); J.vibreaza(10); },
    surub(n) { ui.striga(n > 1 ? 'DUBLU ȘURUB!' : 'ȘURUB!'); sunet.bine(); },
    figura(f) { ui.lant(f.map(n => FIGURI[n]?.[0] ?? 'Burtă')); sunet.moneda(f.length); J.vibreaza(8); },
    intrat() {
      puncteaza(s, h, combo); corp.expresie(s.ver && !s.burta ? { umflat: 1 } : { uimit: 1 }); sunet.plescait(strans(s.forta)); regie.zgaltaie = .2 + .6 * s.forta; J.vibreaza(s.bomba ? 40 : TREMUR[s.ver]); lume.bucurie = BUCURIE[s.ver]; sunet.aplauze(lume.bucurie); ui.lant(null); ui.butoane(null);
      ui.striga(...s.bomba ? ['BOMBĂĂĂ!', 'mare'] : s.olimpic ? ['PREA PERFECT!', 'mare rau'] : s.selly >= 98 ? ['100% SELLY!', 'mare aur'] : LA_INTRARE[s.ver]);
      if (s.ver === 3 && efect.artificii) for (let i = 0; i < 4; i++) fir.peste(.16 * i, () => lume.artificiu(s.lovit.x + zar(-14, 16), zar(12, 22), zar(-12, 2), .35)); if (s.ver === 3 && s.figuri.length >= 3) fir.peste(1.25, () => ui.striga(`${s.figuri.length} FIGURI!`, 'mare aur'));
      cifre.sarituri++; cifre.salturi += s.sal; if (s.ver === 3) cifre.perfecte++; if (!s.ver) cifre.ratate++;
    },
  });
  J.saritura = s; s.aruncat = papusa; let venit = 0, laMargine = false, picior = 0; const apasari = deget.n, aici = v3();
  corp.amesteca('pasStang', 'pasStang', 0);
  J.viu = (dt, real) => {
    if (laMargine) s.cadru(dt, s.faza === 'aer' ? J.figura() : '', J.tras());
    else {
      venit += dt; const n = Math.floor(venit / PAS_PICIOR); if (n !== picior) { picior = n; corp.treci(n % 2 ? 'pasDrept' : 'pasStang', PAS_PICIOR); } corp.pas(dt); const k = strans(venit / MERS); corp.asaza(aici.set(loc.x, loc.y + .02, loc.z - .04 - VENIRE * (1 - k)), 0); s.com.set(loc.x, loc.y + 1, loc.z);
      if (k >= 1 || deget.n > apasari) { laMargine = true; corp.treci('gata', .3); }
    }
    lume.loc.copy(s.com); const zboara = s.faza === 'aer';
    if (zboara) for (const m of lume.monede.toate) if (m.vie && m.loc.distanceToSquared(s.com) < 1.3225) { m.vie = false; sunet.moneda(++s.monede); lume.scantei.scanteie(m.loc, 5, '#ff7ac0', 16, .6, lume.t); }
    /* urma din spatele lui Selly: cam 180 de scântei pe secundă, oricâte cadre ar fi */
    if (efect.urma && (zboara || s.faza === 'papusa') && s.com.y > .3) { s.praf = (s.praf || 0) + 180 * real; const c = Math.floor(s.praf); s.praf -= c; if (c) lume.scantei.scanteie(s.com, .8, unul(efect.urma), c, .75, lume.t); }
  };
  /* camera stă mereu dinspre larg, ca epava să fie în spatele săriturii */
  const a = v3(), b = v3(); let vazut = 0; regie.plan(dt => { vazut += dt; const k = 1 - neted(vazut / 1.5); return [a.set(loc.x - la(2.5, 3.6) - 9 * k, loc.y + 1 + 4 * k, loc.z + la(4.5, 4) + 24 * k), b.set(loc.x, loc.y + la(.5, .75), loc.z - .5)]; }, { camp: la(58, 46) });
  await fir.pana(() => laMargine); ui.indemn('Ține apăsat', nou ? 'Ridică degetul când bara e în verde.' : ''); await fir.pana(() => deget.jos);

  ui.indemn(nou && !papusa ? 'Ridică în verde' : '', cifre.sarituri > 3 ? 'Trage spre stânga pentru salt înapoi' : ''); let tinut = 0;
  await fir.pana(dt => { if (!deget.jos) return true; tinut += dt; const x = tinut / PLIN % 2, putere = x < 1 ? x : 2 - x, sens = J.tras() < -.4 ? -1 : 1; s.incarca(putere, sens); ui.bara(putere, sens); return false; });
  ui.bara(null); ui.indemn(''); s.sari(); if (!papusa) punMonede(lume, loc); const dx = la(4.3, 5), dz = la(3.6, 3);
  regie.plan(() => [a.set(loc.x - dx, Math.max(1.25, s.com.y + .35), .3 * loc.z + .7 * s.com.z + dz), b.set(loc.x + .1, Math.max(.5, s.com.y - la(.45, .15)), s.com.z)], { camp: la(60, 46), urma: .1 });
  if (papusa) return arunca(J, s, loc, { scor, combo });

  ui.butoane(FIGURI);
  await fir.pana(dt => {
    const aer = s.faza === 'aer', ramas = aer ? s.panaLaApa() : 9, fig = aer ? J.figura() : ''; J.ritm += ((ramas < .5 ? .5 : 1) - J.ritm) * apropie(dt, 9); sunet.bate(aer ? strans(s.t / 2.4) : 0);
    if (aer) { ui.cadran(s.rotit, s.abatere()); const lasa = fig && fig !== 'bomba' && ramas < .7; if (nou || lasa) ui.indemn(lasa ? 'Ridică degetul!' : fig || ramas < .9 ? '' : cifre.sarituri ? 'Ține un buton pentru o figură' : 'Cade singur pe burtă'); else ui.indemn(''); }
    return s.faza === 'apa' || s.faza === 'papusa';
  });
  ui.indemn(''); ui.cadran(null); sunet.bate(0); J.ritm = .5; const l = s.lovit, locCam = v3(l.x - la(3.6, 4.2), 1.3, l.z + la(3.3, 2.9)), spre = v3(l.x, 1, l.z); regie.plan(() => [locCam, spre], { camp: la(58, 46), urma: .18 }); ui.hud({ scor: scor + s.puncte, combo: s.ver ? combo : 1 }); await fir.stai(1.15);
  if (!s.ver) { J.ritm = .85; let t = 0; regie.plan(dt => { t += dt; const q = s.com; return [a.set(q.x - 3.2 + .2 * t, 1.5 + .12 * t, q.z + 3.2), b.set(q.x, Math.max(.2, q.y), q.z)]; }, { camp: la(56, 44), urma: .2 }); await fir.stai(1.7); }
  else if (s.burta) { J.ritm = .75; let t = 0; regie.plan(dt => { t += dt; const q = s.com; return [a.set(q.x - 2.3 + .15 * t, 1.75 - .1 * t, q.z + 2.5), b.set(q.x, .1, q.z - .1)]; }, { camp: la(54, 42), urma: .22 }); await fir.stai(.45); ui.striga('AU!', 'rau'); await fir.stai(1.05); pluteste(J, s); }
  else { J.ritm = .8; sunet.subApa(true); ui.clipire(); locCam.set(l.x - 3, -1.3, l.z + 1.1); regie.plan(() => [locCam, b.set(s.com.x, Math.min(-.7, s.com.y + .25), s.com.z)], { camp: la(66, 55), urma: .12 }); await fir.stai(1.05); sunet.subApa(false); pluteste(J, s); }
  s.sfat = sfat(s); J.ritm = 1; return s;
}

/* După săritură, Selly plutește la suprafață, cu epava în spate, și se uită în cameră. */
function pluteste(J, s) {
  const { lume, regie, ui } = J, { corp } = s, c = v3(s.lovit.x, 0, s.lovit.z + .7), loc = v3(), e = new T.Euler(), q = new T.Quaternion(), yaw = -.33; let t = 0, strop = 0; s.poza = s.ver >= 2 ? 'victorie' : 'calca'; corp.treci(s.poza, .01); corp.ud(1); corp.expresie(s.ver >= 2 ? { ras: 1, sprancene: .5 } : {});
  J.viu = dt => {
    t += dt; corp.pas(dt); corp.inAer(loc.set(c.x, valLa(c.x, c.z, lume.t) - .22 + .05 * Math.sin(2.6 * t), c.z), q.setFromEuler(e.set(.05 * Math.sin(2 * t), yaw + .12 * Math.sin(1.2 * t), .05 * Math.sin(1.7 * t)))); corp.priveste(regie.cam.position, dt); lume.loc.copy(c);
    for (strop += 10 * dt; strop > 1; strop--) lume.stropi.picura(c.x, .5, c.z, lume.t, 3);
  };
  lume.marea.lovitura(c.x, c.z, lume.t, .35); const i = regie.inalt, plan = i ? [v3(c.x - .9, .95, c.z + 2.7), v3(c.x, -.35, c.z)] : [v3(c.x - 1, .9, c.z + 2.7), v3(c.x + (regie.cam.aspect > 1.9 ? 1 : .55), .42, c.z)]; ui.clipire(); regie.plan(() => plan, { camp: i ? 56 : 42 });
}

/* „Păpușa”: Selly e aruncat moale peste mingile mari; fiecare atingere îi mai dă un avânt. */
const PE_METRU = 25, PE_RADIAN = 18, PE_MINGE = 200;
async function arunca(J, s, loc, { scor, combo }) {
  const { lume, ui, fir, regie, sunet, deget, P } = J, { mari } = lume.plut, inalt = regie.inalt, { putere } = s, a = v3(), b = v3(); await fir.pana(() => s.faza === 'aer' && s.t > .12);
  s.iuteR = 1; s.inmoaie(v3(zar(-.3, .3), s.sus + 2.5 + 2 * putere, 5.2 + 3.4 * putere)); s.corp.expresie({ uimit: 1 }); ui.striga('AAAAA!', 'rau'); const { papusa } = s; let mingi = 0, avanturi = 3, n = deget.n, calm = 0, rostogol = 0, t = 0, axa = null;
  papusa.mingi = mari.map(m => ({ loc: m.position, raza: 1.75, m })); papusa.laMinge = x => { mingi++; sunet.boing(); J.vibreaza(30); ui.striga(['BOING!', 'BOING BOING!', 'SUPER BOING!'][Math.min(2, mingi - 1)], 'aur'); x.m.scale.setScalar(2); };
  const stropeste = papusa.laApa; papusa.laApa = (p, v) => { stropeste(p, v); if (s.lovit) return; s.lovit = p.clone(); s.filmApa = s.film; sunet.plescait(1); regie.zgaltaie = .7; };
  regie.plan(() => [a.set(s.com.x - (inalt ? 6 : 7), Math.max(1.4, s.com.y + .9), s.com.z + 4.2), b.set(s.com.x, Math.max(.4, s.com.y), s.com.z)], { camp: inalt ? 56 : 44, urma: .14 }); const departe = () => Math.max(0, s.com.z - loc.z), puncte = () => Math.round(departe() * PE_METRU + rostogol * PE_RADIAN + mingi * PE_MINGE), trunchi = v3();
  await fir.pana(dt => {
    t += dt; for (const m of mari) { m.visible = m.position.distanceToSquared(regie.cam.position) > 14; m.scale.setScalar(m.scale.x + (1.7 - m.scale.x) * apropie(dt, 7)); m.position.y = .8 + valLa(m.position.x, m.position.z, lume.t); } trunchi.subVectors(papusa.p[1], papusa.p[0]).normalize(); if (axa) rostogol += trunchi.angleTo(axa); (axa ??= v3()).copy(trunchi); ui.hud({ scor: scor + puncte() });
    if (deget.n > n && avanturi) { n = deget.n; avanturi--; papusa.avant(v3(zar(-1, 1), 4.6, 2.6)); sunet.saltul(); lume.scantei.scanteie(s.com, 6, '#ff2f95', 30, .6, lume.t); } ui.indemn(avanturi && s.com.y > 1 ? `Apasă: încă un avânt (${avanturi})` : ''); calm = papusa.iuteala < 1.6 && s.com.y < .8 ? calm + dt : 0; return calm > .7 || t > 11;
  });
  ui.indemn(''); for (const m of mari) m.visible = m.position.distanceToSquared(s.com) > 30; const ture = Math.round(rostogol / TUR); s.lovit ??= s.com.clone(); s.filmApa ??= s.film; Object.assign(s, { ver: 1, forta: 1, sal: ture, sur: 0, puncte: Math.round(puncte() * combo), linii: [['Distanță', departe().toFixed(1).replace('.', ',') + ' m'], ['Rostogoliri', ture], ['Mingi lovite', mingi]] }); ui.striga(s.puncte > 900 ? 'CĂDERE DE LEGENDĂ!' : 'PLEOSC!', 'mare'); P.p.cifre.sarituri++; await fir.stai(.8); return s;
}
