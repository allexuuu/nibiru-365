/* Lecția de început: șapte pași scurți, jucați chiar în joc. Nu poți pierde cât ține și nu intră la record. */
import { alege, intre, limita } from '../../nucleu/dom.js';
import { PASI } from './date.js';

export function faLectia(j) {
  const { z, m, obiecte, ecrane, sunete } = j, pasi = PASI(j.telefon), deArata = pasi.filter(p => p.titlu);
  const l = { merge: false, i: 0, t: 0, miscat: 0, x: 0, urm: 0, sarituri: 0, mingi: 0, folosite: 0, sparte: 0, rele: [] };
  const gataPas = {
    misca: () => l.miscat > 6, sari: () => z.sarituri - l.sarituri >= 3, minge: () => z.mingi > l.mingi, boost: () => z.folosite > l.folosite,
    ocoleste: () => l.rele.length >= 3 && l.rele.every(o => o.folosit || o.gata || o.y < z.y), sparge: () => z.sparte > l.sparte,
  };
  const langa = d => limita(z.x + d, .6 - m.jumatate, m.jumatate - .6);

  function la(i) {
    if (!l.merge) return; const p = pasi[i]; ecrane.reguli(false); if (!p) { termina(true); return; }
    Object.assign(l, { i, t: 0, miscat: 0, x: z.x, urm: .4, sarituri: z.sarituri, mingi: z.mingi, folosite: z.folosite, sparte: z.sparte }); l.rele.length = 0;
    if (p.id === 'pericole') { z.faza = 'pauza'; ecrane.reguli(true); return; }
    if (z.faza === 'pauza') z.faza = 'zbor'; if (p.boost) z.boosturi = Math.max(z.boosturi, p.boost);
    ecrane.lectie(p, deArata.indexOf(p), deArata.length);
  }
  function termina(invatat) { if (!l.merge) return; l.merge = false; j.salvat.stele += z.stele; j.salvat.invatat = true; j.tine(); ecrane.reguli(false); ecrane.lectie(null); j.decoleaza(); ecrane.indiciu(''); if (invatat) ecrane.anunta('Ai învățat!', 'Acum pe bune: cât de sus ajungi?', 'auriu'); }

  return Object.assign(l, {
    la, termina,
    incepe() { j.decoleaza(true); l.merge = true; z.recordTrecut = true; ecrane.anunta(null); ecrane.indiciu(''); la(0); },
    urmatorul() { la(l.i + 1); },
    renunta() { l.merge = false; l.rele.length = 0; ecrane.reguli(false); ecrane.lectie(null); },
    pas(dt) {
      const p = pasi[l.i]; l.t += dt; l.miscat += Math.abs(z.x - l.x); l.x = z.x;
      if (z.vy < 0 && z.y < z.camY - m.inalt * .5 + 1) { z.vy = 18; ecrane.striga('Te-am prins!', 'tare'); }
      if (l.t > 1.2 && gataPas[p.id]?.() || l.t > 26) { sunete.fa('zona'); ecrane.striga('BRAVO!', 'tare'); la(l.i + 1); return; }
      if ((l.urm -= dt) > 0) return; const sus = k => Math.max(z.y + k, z.camY + m.inalt * .4);
      if (p.id === 'minge') { l.urm = 2.4; if (!obiecte.lista.some(o => o.clasa === 'minge' && o.y > z.y + 2 && o.y < z.y + 9)) obiecte.adauga('ball', langa(intre(-1.5, 1.5)), z.y + 6.5, { leagan: .2 }); }
      if (p.id === 'ocoleste' && l.rele.length < 3) {
        const [fel, alt] = [['storm', { raza: 1.2 }], ['hawk', { raza: 1, vx: alege([-1, 1]) * 1.2 }], ['rock1', { raza: .85, vy: -2.4 }]][l.rele.length];
        l.rele.push(obiecte.adauga(fel, langa(alege([-1, 1]) * intre(.6, 1.6)), Math.max(z.y + 8.5, z.camY + m.inalt * .42), { ...alt, eticheta: true })); l.urm = 3; z.incet = .4; sunete.fa('atentie');
      }
      if (p.id === 'sparge') { l.urm = 1.6; z.boosturi ||= 1; if (!obiecte.lista.some(o => o.clasa === 'rau' && !o.folosit && o.y > z.y + 2)) obiecte.adauga(alege(['hawk', 'rock3']), z.x, sus(8), { raza: 1.2, vx: .2, eticheta: true }); }
    },
  });
}
