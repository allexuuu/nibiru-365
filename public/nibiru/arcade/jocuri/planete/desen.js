/* Desenul tablei: planetele care se învârt, lumina din spatele lor, exploziile și cifrele care sar. */
import { h } from '../../nucleu/dom.js';
import { imagine } from '../../nucleu/pinza.js';
import { fasie, panzaGoala, pataRotunda, treceri, centrat } from '../../nucleu/pete2d.js';
import { N, rc } from './tabla.js';
const A = '/nibiru/arcade/comun/imagini/planete/', TUR = Math.PI * 2;
export const PLANETE = [
  { nume: 'NIBIRU', f: 'nibiru', pal: '#ffb3dd', tare: '#ff3fa4' }, { nume: 'Pământ', f: 'pamant', pal: '#a8ecff', tare: '#3aa0ff' }, { nume: 'Saturn', f: 'saturn', pal: '#fff5ad', tare: '#ffc62e' },
  { nume: 'Marte', f: 'marte', pal: '#ffbe9c', tare: '#ff5a2e' }, { nume: 'Jupiter', f: 'jupiter', pal: '#e3d0ff', tare: '#a070ff' }, { nume: 'Luna', f: 'luna', pal: '#d8f6ff', tare: '#6fd8ff' },
];
/* Conturul unei stele cu cinci colțuri. „miez” spune cât de adânc intră între colțuri. */
export function stea(g, x, y, raza, rot = 0, miez = .45) {
  const punct = (zecime, departe) => { const a = rot + TUR * (zecime / 10 - .25); g.lineTo(x + departe * Math.cos(a), y + departe * Math.sin(a)); };
  g.beginPath();
  for (let colt = 0; colt < 10; colt += 2) { punct(colt, raza); punct(colt + 1, raza * miez); }
  g.closePath();
}
export function gaura(g, R, rot) {
  g.save(); g.lineCap = 'round'; g.lineWidth = R * .13;
  ['#ffe9a8', '#ffc62e', '#ff8a3a', '#ff3fa4', '#c4157a', '#7a5cff'].forEach((cul, i) => { const a = rot * (1 + i / 4) + i * 1.1; g.globalAlpha = .95 - i * .07; g.strokeStyle = cul; g.beginPath(); g.arc(0, 0, R * (1.02 - i * .065), a, a + Math.PI * 1.35); g.stroke(); });
  g.globalAlpha = 1; g.fillStyle = treceri(g.createRadialGradient(0, 0, 0, 0, 0, R * .64), 0, '#000', .78, '#05000a', .9, '#ffc878f2', 1, '#ff3fa400'); g.beginPath(); g.arc(0, 0, R * .64, 0, TUR); g.fill(); g.restore();
}
function steaPlina(g, R) {
  Object.assign(g, { strokeStyle: '#78320099', lineJoin: 'round', lineWidth: R * .06, fillStyle: treceri(g.createRadialGradient(-R * .2, -R * .3, R * .1, 0, 0, R), 0, '#fff7c2', .5, '#ffd23f', 1, '#e08a00') });
  stea(g, 0, R * .05, R * 1.05, 0, .5); g.fill(); g.stroke();
}
const semnDesenat = f => { const c = panzaGoala(120), g = c.getContext('2d'); g.translate(60, 63.6); f(g); return c.toDataURL(); };
/* Semnele de la păcănele și de la ținte: 0–5 planetele, 6 racheta, 7 steaua, 8 gaura neagră. */
export const SEMNE = [...PLANETE.map(p => A + p.f + '.webp'), A + 'gemini.webp', semnDesenat(g => steaPlina(g, 47.5)), semnDesenat(g => gaura(g, 56, .6))];

export async function desenator(pz, stare) {
  const foi = await Promise.all(PLANETE.map(p => imagine(`${A}anim/${p.f}.webp`))), telefon = matchMedia('(pointer:coarse)').matches, g = pz.getContext('2d');
  let L = 300, C = 37, d = 1, usor = false, lumini = [], fundal, bucati = [], efecte = [], cifre = [], mor = [], zgl = 0, T = 0, incet = 0;
  const mij = i => { const [r, c] = rc(i); return [(c + .5) * C, (r + .5) * C]; };
  function marime() {
    const r = pz.parentNode.getBoundingClientRect(); if (!r.width) return; d = Math.min(usor ? 1 : telefon ? 1.5 : 2, devicePixelRatio || 1); L = r.width; C = L / N; pz.width = pz.height = Math.round(L * d); const m = Math.ceil(C * 1.3 * d);
    lumini = PLANETE.map(p => pataRotunda(m, 0, p.tare + 'aa', .45, p.tare + '44', 1, p.tare + '00'));
    fundal = panzaGoala(pz.width); const q = fundal.getContext('2d'); q.scale(d, d); q.fillStyle = treceri(q.createLinearGradient(0, 0, 0, L), 0, '#1a0530', .5, '#2a0b44', 1, '#14041f'); q.beginPath(); q.roundRect(0, 0, L, L, 14); q.fill();
    for (let i = 0; i < N * N; i++) { const [a, b] = rc(i); q.beginPath(); q.roundRect(b * C + 1.5, a * C + 1.5, C - 3, C - 3, C * .16); q.fillStyle = (a + b) % 2 ? 'rgba(255,63,164,.07)' : 'rgba(10,2,20,.35)'; q.fill(); }
  }
  function piesa(p, x, y, s, rot = 0) {
    const R = C * .4; g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(s * (1 + p.turtit * .16), s * (1 - p.turtit * .16));
    if (p.sp === 'bomba') { g.fillStyle = 'rgba(255,214,60,.35)'; g.beginPath(); g.arc(0, 0, R * (1.12 + Math.sin(T * 6) * .06) * 1.12, 0, TUR); g.fill(); }
    if (p.k < 0) { const z = C * 1.4; g.globalAlpha *= .7 + Math.sin(T * 5) * .2; g.drawImage(lumini[0], -z / 2, -z / 2, z, z); g.globalAlpha = 1; gaura(g, R * 1.3, T * 3); }
    else {
      const z = C * 1.3, m = C * (p.k === 2 ? 1 : .84), f = Math.floor(usor ? p.id * 7 : T * (p.sare ? 24 : 4) + p.id * 7) % 24;
      g.drawImage(lumini[p.k], -z / 2, -z / 2, z, z); g.drawImage(foi[p.k], f % 6 * 192, Math.floor(f / 6) * 192, 192, 192, -m / 2, -m / 2, m, m);
    }
    if (p.sp === 'rand' || p.sp === 'col') {
      if (p.sp === 'col') g.rotate(Math.PI / 2); const o = T * 1.6 % 1 * R * .18, gr = fasie(g, [0, -R * .22, 0, R * .22], '#ff3fa400', `rgb(255 220 240 / ${.55 + .2 * Math.sin(8 * T)})`);
      g.fillStyle = gr; g.fillRect(-R * 1.3, -R * .22, R * 2.6, R * .44); g.fillStyle = '#fff'; g.strokeStyle = '#e0147f'; g.lineWidth = R * .1; g.lineJoin = 'round';
      for (const q of [-1, 1]) { g.beginPath(); for (const [a, b] of [[1.3, 0], [.72, -.42], [.86, 0], [.72, .42]]) g.lineTo(q * (R * a + o), R * b); g.closePath(); g.stroke(); g.fill(); }
    }
    if (p.sp === 'bomba') {
      g.save(); g.rotate(T * 1.5); g.setLineDash([R * .28, R * .2]); g.lineWidth = R * .13; g.strokeStyle = '#ffd23f'; g.beginPath(); g.arc(0, 0, R * 1.08, 0, TUR); g.stroke(); g.restore();
      g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { const a = T * 2.4 + i * TUR / 3; stea(g, Math.cos(a) * R * 1.1, Math.sin(a) * R * 1.1, R * .16, a); g.fill(); }
    }
    g.restore();
  }
  const EFECT = {
    rand(f, a, k) { const [, y] = mij(f.i), m = C * (.9 - k * .6); banda([0, y - m, 0, y + m], a, [0, y - m, L, m * 2]); },
    col(f, a, k) { const [x] = mij(f.i), m = C * (.9 - k * .6); banda([x - m, 0, x + m, 0], a, [x - m, 0, m * 2, L]); },
    cerc(f, a, k) { g.strokeStyle = `rgba(255,220,120,${a})`; g.lineWidth = C * .35 * a; g.beginPath(); g.arc(...mij(f.i), f.raza * C * (.3 + k * .9), 0, TUR); g.stroke(); },
    fulger(f, a) { const [x, y] = mij(f.i), z = () => (Math.random() - .5) * C * .5; g.strokeStyle = `rgba(220,200,255,${a})`; g.lineWidth = 3; for (const i of f.spre) { const [p, q] = mij(i); g.beginPath(); g.moveTo(x, y); for (let s = 1; s < 5; s++) g.lineTo(x + (p - x) * s / 4 + (s < 4 ? z() : 0), y + (q - y) * s / 4 + (s < 4 ? z() : 0)); g.stroke(); } },
  };
  function banda(incotro, a, loc) { g.fillStyle = fasie(g, incotro, '#fff0', `rgb(255 240 180 / ${a})`); g.fillRect(...loc); }
  const tine = f => f.fel === 'fulger' ? .5 : .4;
  marime();
  return {
    marime, get celula() { return C; },
    efect(fel, i, o = {}) { efecte.push({ fel, i, t: 0, raza: 1, ...o }); }, zguduie(x) { zgl = Math.max(zgl, x); }, cifra(text, i, cul = '#fff', mare = 1) { const [x, y] = mij(i); cifre.push({ text, x, y, t: 0, cul, mare }); }, curata() { efecte = []; cifre = []; mor = []; },
    sparge(p, i) {
      const [x, y] = mij(i), [r, c] = rc(i); mor.push({ p, x: c, y: r, t: 0 }); if (bucati.length > (usor ? 120 : telefon ? 260 : 500)) return;
      for (let n = 0; n < 10; n++) { const st = n < 7, a = Math.random() * TUR, v = C * (st ? 2 + Math.random() * 5 : 1 + Math.random() * 3); bucati.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (st ? C * 2 : 0), t: 0, max: st ? .5 + Math.random() * .4 : .4, m: C * (st ? .08 + Math.random() * .1 : .06), cul: st && p.k >= 0 ? PLANETE[p.k].tare : '#fff', r: Math.random() * 6, st }); }
    },
    cadru(dt, brut) {
      T += dt; const { tabla, ales, indiciu } = stare; mor = mor.filter(x => (x.t += dt) < .28); efecte = efecte.filter(f => (f.t += dt) < tine(f)); cifre = cifre.filter(f => (f.t += dt) < 1);
      bucati = bucati.filter(b => { b.t += dt; b.vy += C * 14 * dt; b.vx *= .985; b.x += b.vx * dt; b.y += b.vy * dt; b.r += dt * 6; return b.t < b.max; }); zgl *= .004 ** dt;
      if (!usor && brut < .5) { incet = brut > .025 ? incet + brut : Math.max(0, incet - brut / 2); if (incet > 2.5) { usor = true; marime(); } }
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, L, L); if (zgl > .3) g.translate((Math.random() - .5) * zgl, (Math.random() - .5) * zgl); g.drawImage(fundal, 0, 0, L, L);
      if (ales != null) { const [r, c] = rc(ales); g.beginPath(); g.roundRect(c * C + 2, r * C + 2, C - 4, C - 4, C * .24); g.fillStyle = 'rgba(255,214,60,.25)'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#ffd23f'; g.stroke(); }
      g.save(); g.beginPath(); g.roundRect(0, 0, L, L, 18); g.clip();
      tabla.p.forEach((p, i) => { if (!p) return; let s = 1 + Math.sin(T * 2.3 + p.id) * .025 + p.sare * .45 * Math.sin(p.sare * Math.PI), rot = 0; if (ales === i) s *= 1.1 + Math.sin(T * 10) * .04; if (indiciu?.includes(i)) { s *= 1.06; if (Math.sin(T * 3) > 0) rot = Math.sin(T * 18) * .18; } piesa(p, (p.x + .5) * C, (p.y + .5) * C, s, rot); });
      for (const m of mor) { const k = m.t / .28; g.globalAlpha = 1 - k * .6; piesa(m.p, (m.x + .5) * C, (m.y + .5) * C, Math.max(.01, k < .3 ? 1 + k * 1.2 : 1.36 * (1 - (k - .3) / .7))); g.globalAlpha = 1; } g.restore();
      for (const f of efecte) { const k = f.t / tine(f); g.save(); g.globalCompositeOperation = 'lighter'; EFECT[f.fel](f, 1 - k, k); g.restore(); }
      for (const b of bucati) { g.globalAlpha = 1 - b.t / b.max; g.fillStyle = b.cul; if (b.st) stea(g, b.x, b.y, b.m, b.r); else { g.beginPath(); g.arc(b.x, b.y, b.m, 0, TUR); } g.fill(); }
      centrat(g); g.lineJoin = 'round'; g.lineWidth = C * .12; g.strokeStyle = '#2a0a3e';
      for (const f of cifre) { const k = f.t, s = (k < .15 ? .6 + k / .3 : 1.1 - Math.min(.1, k - .15)) * f.mare, y = f.y - k * C * .9; g.globalAlpha = k > .7 ? (1 - k) / .3 : 1; g.font = `${Math.round(C * .5 * s)}px Anton, sans-serif`; g.strokeText(f.text, f.x, y); g.fillStyle = f.cul; g.fillText(f.text, f.x, y); } g.globalAlpha = 1;
    },
  };
}
