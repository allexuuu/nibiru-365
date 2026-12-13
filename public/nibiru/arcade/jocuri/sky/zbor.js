/* Regulile zborului: mișcarea astronautului, săriturile, boostul, NIBIRU MODE, loviturile, zonele și căderea. */
import { intre, limita, lerp } from '../../nucleu/dom.js';
import { SCARA, ZONE, ACASA, NOVA, zonaLa, greutate } from './date.js';

const GREUTATE = 17, CADERE_MAX = -18, NORMA = 1.35; /* NORMA = mijlocul corpului, de la tălpi în sus */

export const stareZbor = () => ({ faza: 'incarca', x: 0, y: 0, vx: 0, vy: 0, varf: 0, camY: 4, camX: 0, dist: 1, zgudui: 0, incet: 1, boosturi: 2, rezervor: 4, stele: 0, lant: 0, lantT: 0, sarituriNova: 0, nova: 0, boost: 0, ametit: 0, imun: 0, aparat: 0, trasnet: 0, meteoritT: 0, avionY: 130, zona: 0, timp: 0, sarituri: 0, mingi: 0, sparte: 0, folosite: 0, recordTrecut: false, cazut: 0, tinta: null, avertizari: [] });

export function faZborul(j) {
  const { z, m, obiecte, astro, sc: { foc, fum }, sunete, ecrane } = j, up = () => j.salvat.up;

  function boost() {
    if (z.faza !== 'zbor' || z.nova > 0 || z.boost > .25) return;
    if (z.boosturi <= 0) { sunete.fa('gol'); ecrane.faraBoost(); return; }
    z.boosturi--; z.folosite++; z.boost = .62; z.aparat = 1; z.vy = Math.max(z.vy, 12); z.zgudui = .25; astro.sari(false); sunete.fa('boost'); ecrane.indiciu(''); j.vibreaza(18);
  }
  function sare(o) {
    z.sarituri++; z.lant = z.lantT > 0 ? z.lant + 1 : 1; z.lantT = 1.7; z.vy = Math.max(z.vy, 13.6 + up().arcuri * .35 + Math.min(z.lant, 12) * .16);
    o.folosit = true; o.leagan = 0; o.vy = -intre(5, 8); o.vx = limita((o.x - z.x) * 2.5, -4, 4) || intre(-2, 2); for (let i = 0; i < 3; i++) o.rot[i] = intre(-6, 6);
    z.x += (z.x - o.x) * .06; z.zgudui = Math.max(z.zgudui, .12); astro.sari(z.lant % 4 === 0); sunete.fa('saritura', Math.min(14, z.lant));
    foc.arunca('sarit', o.x, o.y, .3, 12); if (z.y / SCARA < 260) fum.arunca('sarit', o.x, o.y, -.2, 4);
    if (z.lant >= 3 && (z.lant < 8 || z.lant % 5 === 0)) ecrane.striga('x' + z.lant, z.lant >= 8 ? 'tare' : '');
    if (z.nova <= 0 && z.lant >= 2 && ++z.sarituriNova >= NOVA.sarituri) { z.sarituriNova = 0; z.nova = NOVA.secunde; z.zgudui = .7; sunete.fa('nova'); j.lumineaza(1, .35, .7, .7); ecrane.anunta('NIBIRU MODE', 'Nimic nu te oprește', 'roz'); }
    j.vibreaza(8);
  }
  function loveste(o) {
    const nor = o.fel === 'storm';
    if (z.nova > 0 || z.aparat > 0) {
      o.folosit = true; if (nor) { foc.arunca('norSpart', o.x, o.y, 0, 24); return; }
      o.gata = true; z.stele += 3; z.sparte++; z.zgudui = .4; foc.arunca('spart', o.x, o.y, 0, 40); sunete.fa('lovit'); ecrane.striga('SPART +3 ★', 'tare'); return;
    }
    if (z.imun > 0) return;
    const inainte = Math.max(0, z.vy); z.vy *= z.vy > 0 ? nor ? .55 : .38 : .7; const pierdut = Math.round((inainte ** 2 - Math.max(0, z.vy) ** 2) / (2 * GREUTATE) * 10);
    z.imun = 1.6; z.ametit = .55; z.vx = limita((z.x - o.x) * 5, -7, 7); z.lant = z.lantT = 0; z.sarituriNova = Math.max(0, z.sarituriNova - 4); z.zgudui = .7; o.folosit = true;
    if (nor) { z.trasnet = 1; sunete.fa('trasnet'); j.lumineaza(.85, .9, 1, .6); } else { o.gata = true; sunete.fa('lovit'); j.lumineaza(1, .1, .05, .5); }
    foc.arunca(nor ? 'trasnit' : 'lovit', z.x, z.y + 1.4, .4, 36);
    if (z.stele > 0) { const n = Math.min(z.stele, 3); z.stele -= n; ecrane.striga(`−${n} ★`, 'rau'); }
    ecrane.striga(pierdut > 4 ? `↓ −${pierdut} m` : 'LOVIT!', 'rau', true); j.vibreaza(60);
  }
  function prindeAvionul(o) { o.folosit = true; z.vy = Math.max(z.vy, 26); z.boost = .9; z.aparat = 1.7; z.stele += 25; z.zgudui = .5; astro.sari(true); sunete.fa('nova'); j.lumineaza(1, .8, .3, .5); foc.arunca('avionPrins', o.x, o.y, .3, 60); ecrane.anunta('Avionul lui Selly', '+25 ★ și spargi tot', 'auriu'); }
  function trecePrinInel(o) { o.folosit = o.prins = true; z.vy = Math.max(z.vy, 22); z.boost = Math.max(z.boost, .35); z.aparat = Math.max(z.aparat, .9); z.zgudui = .35; sunete.fa('inel'); j.lumineaza(1, .4, .8, .28); foc.arunca('inel', o.x, o.y, 0, 40); ecrane.striga('INEL!', 'tare'); }
  function aduna(o) {
    o.gata = true; if (o.clasa === 'stea') { z.stele++; sunete.fa('stea', z.stele); foc.arunca('stea', o.x, o.y, .2, 5); return; }
    z.boosturi = Math.min(z.rezervor, z.boosturi + 1); z.mingi++; sunete.fa('minge'); foc.arunca('minge', o.x, o.y, .2, 26); ecrane.striga('+1 BOOST', 'tare'); ecrane.boostPrins();
  }

  function misca(dt, g) {
    const iute = limita(Math.sqrt(m.jumatate / 4), 1, 1.75), taste = j.comenzi.directie(); let spre = 0;
    if (taste) { spre = taste * 10.5 * iute; z.tinta = null; } else if (z.tinta !== null) spre = limita((z.tinta - z.x) * 17, -22 * iute, 22 * iute);
    if (z.ametit > 0) { z.ametit -= dt; spre *= .6; }
    z.vx += (spre - z.vx) * Math.min(1, dt * 22); z.vy = Math.max(CADERE_MAX, z.vy - GREUTATE * (1 + g * .2) * dt);
    if (z.boost > 0) { z.boost -= dt; z.vy = Math.max(z.vy, 21); }
    if (z.nova > 0) { z.nova -= dt; z.vy = 25; if (z.nova <= 0) { z.vy = 17; z.aparat = .5; } }
    z.x += z.vx * dt; if (Math.abs(z.x) > m.jumatate) { z.x = limita(z.x, -m.jumatate, m.jumatate); z.vx *= -.2; }
    z.y += z.vy * dt; z.varf = Math.max(z.varf, z.y); if ((z.lantT -= dt) <= 0) z.lant = 0;
  }
  function atinge(dt) {
    const x = z.x, y = z.y + NORMA, trage = 2.75 + up().magnet * .55 + (z.nova > 0 ? 2 : 0), jos = z.camY - m.inalt * .5 - 7;
    for (let i = obiecte.lista.length - 1; i >= 0; i--) {
      const o = obiecte.lista[i]; if (o.gata || o.y < jos) { obiecte.scoate(i); continue; } if (o.folosit) continue;
      const dx = o.x - x, dy = o.y - y, marime = o.o.scale.x;
      if (o.clasa === 'sar') { if (Math.hypot(dx, dy * .86) < o.raza * marime + .85) sare(o); }
      else if (o.clasa === 'rau') { if (Math.hypot(dx, dy * .75) < o.raza * marime * .72 + .38) loveste(o); }
      else if (o.clasa === 'avion') { if (Math.abs(dx) < 2.7 && Math.abs(dy) < 1.5) prindeAvionul(o); }
      else if (o.clasa === 'inel') { if (Math.abs(dx) < 1.5 && Math.abs(dy) < .9) trecePrinInel(o); }
      else { const d = Math.hypot(dx, dy * .86); if (d < trage && z.timp > .1) { const k = (trage - d) * 5 * dt; o.x -= dx * k; o.x0 = o.x; o.leagan = 0; o.y -= dy * k; } if (d < .95) aduna(o); }
    }
  }
  function praguri() {
    const zona = zonaLa(z.varf); if (zona > z.zona) { z.zona = zona; if (!j.lectie.merge) ecrane.anunta(ZONE[zona].nume, ZONE[zona].text, zona === ACASA ? 'roz' : ''); sunete.fa('zona'); }
    const record = j.record(); if (!z.recordTrecut && record >= 200 && z.varf * 10 > record) { z.recordTrecut = true; ecrane.anunta('RECORD DEPĂȘIT', 'De aici e teritoriu nou', 'auriu'); sunete.fa('nova'); foc.arunca('record', z.x, z.y + 1, 0, 60); }
  }
  return {
    boost,
    /* „de” = înălțimea de plecare; în joc e mereu 0, la probe se poate porni de mai sus. */
    nou(de = 0) {
      const { faza, camY, dist, avertizari } = z; Object.assign(z, stareZbor(), { faza, camY, dist, avertizari, y: de, varf: de, zona: zonaLa(de), boosturi: 1 + up().rezervor, rezervor: 3 + up().rezervor, meteoritT: 1.5, avionY: de + intre(110, 150) });
      j.traseu.nou(de); j.traseu.pana(de + 34);
    },
    pas(dt) {
      z.timp += dt; z.aparat -= dt; z.imun -= dt; j.traseu.meteoriti(dt); j.traseu.avion(); misca(dt, greutate(z.y)); atinge(dt); praguri();
      if (z.y < z.camY - m.inalt / 2 - 2.4) { if (j.lectie.merge) z.vy = 18; else { z.faza = 'cade'; z.cazut = 0; z.incet = .35; sunete.fa('lovit'); ecrane.arata('joc', 'cade'); } }
    },
  };
}
