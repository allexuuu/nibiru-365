/* Rolele: mișcarea, oprirea și desenul lor, cu liniile câștigătoare și astronautul WILD întins. */
import { h } from '../../nucleu/dom.js';
import { imagine } from '../../nucleu/pinza.js';
import { panzaGoala, pataRotunda, treceri, centrat } from '../../nucleu/pete2d.js';
import { SIMBOLURI, LINII, WILD, BONUS, RANDURI, roteste, oricare } from './motor.js';
const A = '/nibiru/arcade/comun/imagini/planete/', LUMINA = ['#a9b4ff', '#c9a98a', '#8fd0ff', '#ff9ad6', '#ffe08a', '#ff7a45', '#ffb070', '#4fb0ff', '#ffd28a', '#ffc62e', '#ff3fa4'], MARIME = [.74, .74, .84, .74, .84, .8, .8, .8, .98, .9, .78], PLANETA = [0, 5, 6, 7, 8, BONUS];
export const CULORI = ['#ff3fa4', '#ffc62e', '#5fd0ff', '#7dffc9', '#c09bff', '#ff8a5c', '#fff1b0', '#ff7ac2', '#8fa0ff', '#ffe36b', '#4fffb0', '#ffb3dd', '#9ae6ff', '#ffd28a'];
export const poza = k => k === WILD ? '/nibiru/arcade/comun/imagini/wild.webp' : `${A}${SIMBOLURI[k].cod}.webp`;
const patrat = (n, f) => { const c = panzaGoala(n); f(c.getContext('2d'), n); return c; };
export async function role(pz, S) {
  const [plate, foi, astro] = await Promise.all([Promise.all(SIMBOLURI.map((_, k) => imagine(poza(k)))), Promise.all(SIMBOLURI.map((s, k) => k === WILD ? null : imagine(`${A}anim/${s.cod}.webp`))), imagine('/nibiru/arcade/comun/imagini/astro.webp')]);
  const g = pz.getContext('2d'), telefon = matchMedia('(pointer:coarse)').matches; let L = 500, H = 400, C = 100, d = 1, usor = false, T = 0, lumini, dunga, scrisW, scrisB, sclipire, fundal, umbra, arat = null, asteaptaBonus = false;
  const intinse = new Map(); let pocnete = [], final = roteste();
  const R = final.map((col, i) => ({ i, s: [oricare(i), ...col], y: 0, v: 0, st: 'stai', coada: [], la: 0, t: 0, a: 0, suspans: false, gata: null }));
  /* plăcuța aurie de sub WILD și BONUS */
  function eticheta(g, text, s) {
    const sus = s * .74, inalt = s * .2, placa = new Path2D(); placa.roundRect(s * .13, sus, s * .74, inalt, s * .06);
    Object.assign(g, { fillStyle: treceri(g.createLinearGradient(0, sus, 0, sus + inalt), 0, '#fff1b0', .5, '#ffc62e', 1, '#c47800'), strokeStyle: '#5a0636', lineWidth: s * .018 }); g.fill(placa); g.stroke(placa);
    Object.assign(g, { fillStyle: '#4a0a2a', textBaseline: 'middle', textAlign: 'center', font: `${Math.round(s * .156)}px Anton, sans-serif` }); g.fillText(text, s / 2, sus + inalt * .54);
  }
  function marime() {
    const b = pz.getBoundingClientRect(); if (!b.width) return; d = Math.min(usor ? 1 : telefon ? 1.5 : 2, devicePixelRatio || 1); L = b.width; H = L * .8; C = L / 5; pz.width = Math.round(L * d); pz.height = Math.round(H * d); const s = Math.round(C * d);
    const aura = k => pataRotunda(s, 0, LUMINA[k] + (k >= WILD ? 'b3' : k > 4 ? '6b' : '47'), 1, LUMINA[k] + '00');
    lumini = SIMBOLURI.map((_, k) => aura(k)); dunga = SIMBOLURI.map((_, k) => patrat(s, q => { q.drawImage(lumini[k], 0, 0); const m = s * MARIME[k]; q.globalAlpha = .22; for (let j = -3; j <= 3; j++) q.drawImage(plate[k], (s - m) / 2, (s - m) / 2 + j * s * .07, m, m); }));
    scrisW = patrat(s, q => eticheta(q, 'JOKER', s)); scrisB = patrat(s, q => eticheta(q, 'BONUS', s)); sclipire = pataRotunda(s, 0, '#fffadcf2', .25, '#ffc62e99', .6, '#ff3fa440', 1, '#ff3fa400');
    fundal = h('canvas'); fundal.width = pz.width; fundal.height = pz.height; const q = fundal.getContext('2d'); q.scale(d, d); for (let r = 0; r < 5; r++) { q.fillStyle = treceri(q.createLinearGradient(0, 0, 0, H), 0, '#0c0218', .5, r % 2 ? '#24083a' : '#2a0b44', 1, '#0c0218'); q.fillRect(r * C, 0, C, H); if (r) { q.fillStyle = 'rgba(255,63,164,.35)'; q.fillRect(r * C - .75, 0, 1.5, H); } }
    umbra = treceri(g.createLinearGradient(0, 0, 0, H), 0, '#0000008c', .12, '#0000', .88, '#0000', 1, '#0000008c');
  }
  const bonusuriPana = i => final.slice(0, i + 1).flat().filter(s => s === BONUS).length;
  function oprita(r, turbo) {
    S.opreste(r.i); const n = bonusuriPana(r.i); if (final[r.i].includes(BONUS)) S.bonus(n);
    if (n >= 2 && r.i < 4 && !asteaptaBonus) { asteaptaBonus = true; for (const q of R) if (q.i > r.i && q.st === 'merge') { q.la = Math.max(q.la, T) + (q.i - r.i) * (turbo ? .6 : 1.05); q.suspans = true; } S.suspans(); }
  }
  function misca(dt, turbo) {
    for (const r of R) {
      if (r.st === 'salt') { r.t += dt; r.y = r.a * Math.exp(-r.t * 13) * Math.cos(r.t * 21); if (r.t > .4) { r.y = 0; r.st = 'stai'; r.suspans = false; r.gata?.(); r.gata = null; } continue; } if (r.st === 'stai') continue;
      r.v = Math.min((turbo ? 34 : 26) * (r.suspans ? 1.3 : 1), r.v + 150 * dt); r.y += r.v * dt; if (r.y < 0) continue;
      while (r.y >= 1) { r.y--; r.s.pop(); r.s.unshift(r.coada.length ? r.coada.shift() : oricare(r.i)); if (r.st === 'frana' && !r.coada.length) { r.st = 'salt'; r.t = 0; r.y = r.a = Math.min(r.y, .4) + .16; oprita(r, turbo); break; } }
      if (r.st === 'merge' && T >= r.la) { r.st = 'frana'; r.coada = [...final[r.i].toReversed(), oricare(r.i)]; }
    }
  }
  function simbol(k, x, y, m, cadru) { g.drawImage(lumini[k], x, y, m, m); const z = m * MARIME[k] * (k > 0 && k < 5 ? 1.1 : 1), sus = k >= WILD ? m * .06 : 0; if (k === WILD) g.drawImage(plate[k], x + (m - z) / 2, y + (m - z) / 2 - sus, z, z); else { const f = Math.floor(cadru) % 24; g.drawImage(foi[k], f % 6 * 192, Math.floor(f / 6) * 192, 192, 192, x + (m - z) / 2, y + (m - z) / 2 - sus, z, z); } if (k >= WILD) g.drawImage(k === WILD ? scrisW : scrisB, x, y, m, m); }
  function intinsa(r, c) {
    const p = Math.min(1, (T - c.t) / .45), e = 1 - (1 - p) ** 3, x = r * C, sus = c.rand * C * (1 - e), jos = (c.rand + 1) * C + (H - (c.rand + 1) * C) * e; g.save(); g.beginPath(); g.rect(x, sus, C, jos - sus); g.clip(); g.fillStyle = treceri(g.createLinearGradient(0, 0, 0, H), 0, '#4a0c52', .45, '#b0136e', 1, '#3a0848'); g.fillRect(x, 0, C, H);
    g.globalAlpha = .55 + Math.sin(T * 4 + r) * .15; g.drawImage(sclipire, x - C / 2, H / 2 - C, C * 2, C * 2); g.globalAlpha = 1; const l = C * 1.12, i = l * astro.naturalHeight / astro.naturalWidth; g.drawImage(astro, x + (C - l) / 2, H / 2 - i / 2 - C * .25 + Math.sin(T * 2.2 + r) * C * .04, l, i); g.drawImage(scrisW, x, H - C * 1.02, C, C); g.restore();
    g.strokeStyle = '#ffc62e'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x + 2, sus + 2, C - 4, jos - sus - 4, C * .12); g.stroke(); if (p < 1) { g.globalAlpha = 1 - p; g.drawImage(sclipire, x - C, (sus + jos) / 2 - C * 1.5, C * 3, C * 3); g.globalAlpha = 1; }
  }
  const rama = (i, cul, gros) => { g.beginPath(); g.roundRect(Math.floor(i / RANDURI) * C + 3, i % RANDURI * C + 3, C - 6, C - 6, C * .14); g.strokeStyle = cul; g.lineWidth = gros; g.stroke(); };
  function linii() {
    const toate = arat.una < 0 || arat.t < 1.6, { castiguri, imprastiat } = arat.e; g.lineJoin = g.lineCap = 'round';
    for (const w of toate ? castiguri : [castiguri[arat.una]]) {
      const cul = CULORI[w.nr], l = LINII[w.nr], y0 = (l[0] + .5) * C; g.beginPath(); g.moveTo(2, y0); l.forEach((k, r) => g.lineTo((r + .5) * C, (k + .5) * C)); g.lineTo(L - 2, (l[4] + .5) * C); for (const [c, a, m] of [[cul, .35, .14], [cul, 1, .045], ['rgba(255,255,255,.85)', 1, .015]]) { g.strokeStyle = c; g.globalAlpha = a; g.lineWidth = C * m; g.stroke(); }
      w.celule.forEach(i => rama(i, cul, 3)); g.fillStyle = cul; g.beginPath(); g.arc(C * .13, y0, C * .11, 0, 7); g.fill(); g.fillStyle = '#2a0418'; g.font = `${Math.round(C * .13)}px Anton, sans-serif`; centrat(g); g.fillText(w.nr + 1, C * .13, y0 + 1);
    } if (toate) imprastiat?.celule.forEach(i => rama(i, '#ff3fa4', 4));
  }
  marime(); const ob = new ResizeObserver(marime); ob.observe(pz.parentNode); document.fonts?.ready.then(marime);
  return {
    intinse, opreste() { ob.disconnect(); }, scade() { usor = true; marime(); }, ascunde() { arat = null; },
    porneste(grila, turbo) { final = grila; arat = null; asteaptaBonus = false; return Promise.all(R.map(r => new Promise(gata => Object.assign(r, { st: 'merge', v: -4, la: T + (turbo ? .25 : .55) + r.i * (turbo ? .09 : .2), coada: [], suspans: false, gata })))); },
    grabeste() { for (const r of R) if (r.st === 'merge') r.la = Math.min(r.la, T + r.i * .04); },
    lipeste(r, col) { intinse.set(r, { t: T, rand: Math.max(0, col.indexOf(WILD)) }); },
    arata(e) { const celule = new Set([...e.castiguri.flatMap(w => w.celule), ...(e.imprastiat?.celule ?? [])]); arat = { e, t: 0, una: -1, celule, acum: celule }; for (const i of celule) pocnete.push({ x: (Math.floor(i / RANDURI) + .5) * C, y: (i % RANDURI + .5) * C, t: T + Math.floor(i / RANDURI) * .06 }); },
    cadru(dt, turbo, laLinie) {
      T += dt; misca(dt, turbo); if (arat) { arat.t += dt; const n = arat.e.castiguri.length; if (arat.t >= 1.6 && n) { const k = Math.floor((arat.t - 1.6) / 1.25) % n; if (k !== arat.una) { arat.una = k; arat.acum = new Set(arat.e.castiguri[k].celule); laLinie(arat.e.castiguri[k]); } } }
      g.setTransform(d, 0, 0, d, 0, 0); g.drawImage(fundal, 0, 0, L, H); const aprins = arat?.acum;
      for (const r of R) {
        const x = r.i * C, sta = r.st === 'stai', iute = r.st === 'merge' || (r.st === 'frana' && r.v > 12); g.save(); g.beginPath(); g.rect(x, 0, C, H); g.clip();
        if (r.suspans && !sta) { const a = .35 + Math.sin(T * 14) * .15; g.fillStyle = treceri(g.createLinearGradient(x, 0, x + C, 0), 0, `rgba(255,63,164,${a})`, .5, 'rgba(255,63,164,0)', 1, `rgba(255,63,164,${a})`); g.fillRect(x, 0, C, H); }
        r.s.forEach((k, j) => { const rand = j - 1, y = (rand + r.y) * C; if (y > H || y < -C) return; const vede = sta && rand >= 0, bun = vede && aprins?.has(r.i * RANDURI + rand); let s = 1; if (bun) s = 1.06 + Math.sin(T * 9) * .05; else if (vede && aprins) g.globalAlpha = .32; else if (vede && k >= WILD) s = 1 + Math.sin(T * 3 + r.i) * .025; const m = C * s, o = (C - m) / 2; if (iute) g.drawImage(dunga[k], x + o, y + o, m, m); else simbol(k, x + o, y + o, m, bun ? arat.t * 20 + r.i * 3 : PLANETA.includes(k) && !usor ? T * 5 + r.i * 5 + (rand + 1) * 7 : 0); g.globalAlpha = 1; }); g.restore();
      }
      for (const [r, c] of intinse) intinsa(r, c); g.fillStyle = umbra; g.fillRect(0, 0, L, H);
      if (pocnete.length) { g.globalCompositeOperation = 'lighter'; pocnete = pocnete.filter(b => T - b.t < .7); for (const b of pocnete) { const k = (T - b.t) / .7; if (k < 0) continue; const z = C * (1 + k * 1.6); g.globalAlpha = (1 - k) * .9; g.drawImage(sclipire, b.x - z / 2, b.y - z / 2, z, z); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
      if (arat && R.every(r => r.st === 'stai')) linii();
    },
  };
}
