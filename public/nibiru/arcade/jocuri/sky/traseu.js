/* Traseul: ce apare și unde, pe măsură ce urci. Rând după rând, mereu cu un obiect la care se poate ajunge; tot aici cad meteoriții și vine avionul lui Selly. */
import { intre, alege, limita, lerp } from '../../nucleu/dom.js';
import { SCARA, PLUTESC, ROCI, RAND, greutate } from './date.js';

export function faTraseul(j) {
  const { z, m, obiecte } = j, t = { y: 5, x: 0, minge: 14, inel: 38, rau: 0, sac: [], felii: 4 };
  const ocupat = []; /* unde e deja ceva pe rândul de acum */

  /* Locurile se trag dintr-un sac amestecat de felii, ca obiectele să acopere tot ecranul, nu să se strângă într-o parte. */
  function loc(margine) {
    if (!t.sac.length) { t.felii = Math.max(4, Math.round(margine)); for (let i = 0; i < t.felii; i++) t.sac.splice(Math.random() * (i + 1) | 0, 0, i); }
    return -margine + (t.sac.pop() + intre(.1, .9)) * 2 * margine / t.felii;
  }
  const liber = (margine, departe) => { for (let i = 0; i < 7; i++) { const x = loc(margine); if (ocupat.every(o => Math.abs(o - x) > departe)) return x; } return null; };

  function rand() {
    const margine = m.jumatate - .35, coloane = Math.max(1, Math.round(margine * 2 / 7.4)), larg = coloane > 1, g = greutate(t.y), dinainte = t.x;
    t.y += lerp(RAND.aproape, RAND.departe, g) * (larg ? RAND.lat : RAND.inalt) + intre(.2, 1.3); const y = t.y, harta = y / SCARA;
    const feluri = PLUTESC.find(e => harta < e[0])[1], leagan = () => Math.random() < g * .75 ? intre(.6, 1.2 + g * 1.8) : intre(0, .1);
    const sar = (x, sus) => obiecte.adauga(alege(feluri), x, sus, { marime: lerp(1.12, .78, g), leagan: leagan(), ritm: intre(.8, 1.2 + g * 1.6) });

    ocupat.length = 0; ocupat.push(dinainte); let x = liber(margine, 1.6) ?? -dinainte;
    if (Math.abs(x - dinainte) > 8.5) x = dinainte + Math.sign(x - dinainte) * intre(4.5, 8.5);
    ocupat[0] = x; sar(x, y);
    if (Math.random() < .34 * (1 - g)) { const a = liber(margine, 2.4); if (a !== null) { ocupat.push(a); sar(a, y + intre(-.8, .8)); } }
    for (let i = 1; i < coloane; i++) if (Math.random() < lerp(.75, .5, g)) { const a = liber(margine, 2.6); if (a !== null) { ocupat.push(a); sar(a, y + intre(-1.5, 1.5)); } }

    /* stele: un șir arcuit de la obiectul dinainte la cel de acum; pe ecranele late și câte o coloană separată */
    if (Math.random() < .5) { const n = Math.max(2 + (Math.random() * 4 | 0), Math.abs(x - dinainte) / 1.5 | 0), arc = intre(-1, 1); for (let i = 1; i <= n; i++) obiecte.adauga('star', limita(lerp(dinainte, x, i / n) + Math.sin(i / n * 3.14) * arc, -margine, margine), y - (n - i) * .6 - .6); }
    if (larg && Math.random() < .3) { const a = liber(margine, 2); if (a !== null) for (let i = 0; i < 4; i++) obiecte.adauga('star', a, y + .5 + i * .75); }
    if (y > t.minge) { t.minge = y + (lerp(17, 46, g) + intre(0, 8)) / (larg ? 1.4 : 1); obiecte.adauga('ball', liber(margine, 2) ?? -x, y + 1, { leagan: .3, ritm: 1.4 }); }
    if (y > t.inel) { t.inel = y + (lerp(50, 105, g) + intre(0, 25)) / (larg ? 1.5 : 1); obiecte.adauga('ring', limita(liber(margine, 1) ?? -x, -margine + .8, margine - .8), y + 1.6, { raza: 1.3 }); }

    /* ce te încurcă: nori de furtună până în stratosferă, drone peste tot, mai rare în spațiu */
    if (harta > 32 && !j.lectie.merge && y - t.rau > lerp(11, 6.5, g)) for (let i = 0; i < coloane; i++) {
      if (Math.random() >= (.12 + .5 * g) * (i ? .55 : 1)) continue; const a = liber(margine, 2.5); if (a === null) continue; ocupat.push(a); t.rau = y;
      if (harta > 50 && harta < 230 && Math.random() < .6) obiecte.adauga('storm', a, y + 1.2, { raza: 1.2, leagan: intre(.2, .8), ritm: .6, eticheta: j.eticheta('storm') });
      else if (harta < 230 || Math.random() < .3) obiecte.adauga('hawk', a, y + 1.4, { raza: 1, vx: alege([-1, 1]) * intre(1.6, 3), eticheta: j.eticheta('hawk') });
    }
    t.x = x;
  }

  /* Meteoriții: întâi semnul de atenție sus pe ecran, după o secundă cade roca. */
  function meteoriti(dt) {
    const g = greutate(z.y), larg = m.jumatate > 6;
    for (let i = z.avertizari.length - 1; i >= 0; i--) { const a = z.avertizari[i]; if ((a.t -= dt) > 0) continue; z.avertizari.splice(i, 1); obiecte.adauga(alege(ROCI), a.x, z.camY + m.inalt / 2 + 1.6, { raza: .85, vx: intre(-.5, .5), vy: -intre(2, 3 + 3 * g), marime: intre(.8, 1.15), eticheta: j.eticheta('rock') }); }
    if (j.lectie.merge || z.y / SCARA < 230 || (z.meteoritT -= dt) > 0) return;
    let cate = z.avertizari.length; const langa = x => z.avertizari.some(a => Math.abs(a.x - x) < 3) || obiecte.lista.some(o => eRoca(o) && Math.abs(o.x - x) < 3), eRoca = o => !o.folosit && o.clasa === 'rau' && o.fel.startsWith('rock') && o.y > z.y - 1;
    for (const o of obiecte.lista) if (eRoca(o)) cate++;
    if (cate >= (larg ? 3 : 2)) { z.meteoritT = .3; return; }
    for (let i = 0; i < 6; i++) { const x = limita(Math.random() < .5 ? z.x + intre(-1.6, 1.6) : intre(-m.jumatate, m.jumatate), -m.jumatate, m.jumatate); if (!langa(x)) { z.avertizari.push({ x, t: 1.1 }); j.sunete.fa('atentie'); break; } }
    z.meteoritT = lerp(2.8, 1.25, g) * intre(.8, 1.3) / (larg ? 1.4 : 1) / 1.2;
  }
  function avion() {
    if (j.lectie.merge || z.y < z.avionY) return; z.avionY = z.y + intre(440, 560); const spre = alege([-1, 1]);
    obiecte.adauga('jet', -spre * (m.jumatate + 4.5), z.camY + 2, { vx: spre * (m.jumatate > 6 ? 6.5 : 3.1), eticheta: j.eticheta('jet') }); j.sunete.fa('zona'); j.ecrane.anunta('Vine Selly!', 'Prinde-i avionul', 'auriu');
  }
  return {
    t, meteoriti, avion,
    nou(de = 0) { obiecte.goleste(); z.avertizari.length = 0; Object.assign(t, { y: de + 4, x: 0, minge: de + 13, inel: de + 34, rau: de }); t.sac.length = 0; },
    pana(y) { while (t.y < y) rand(); },
    /* Ecranul și-a schimbat forma în timpul zborului. */
    stramta(k) { const sus = z.camY + m.inalt * .55; obiecte.stramta(k, sus); z.avertizari.length = 0; t.sac.length = 0; Object.assign(t, { y: Math.min(t.y, sus), x: z.x, minge: Math.min(t.minge, sus + 10), inel: Math.min(t.inel, sus + 30), rau: sus }); },
  };
}
