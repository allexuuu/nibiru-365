/* Efectele peste tot ecranul: câștigul mare cu ploaie de fise și cerul viu din spate (stele, comete, astronautul și sonda care trec). */
import { centrat } from '../../nucleu/pete2d.js';
import { h, numar } from '../../nucleu/dom.js';
import { imagine } from '../../nucleu/pinza.js';
const MARI = [[100, 'CÂȘTIG URIAȘ', '#ff3fa4', 5.5], [40, 'CÂȘTIG FOARTE MARE', '#c09bff', 4.5], [15, 'CÂȘTIG MARE', '#ffc62e', 3.4]], TUR = Math.PI * 2, z = (a, b) => a + Math.random() * (b - a);
const pictat = (n, f) => { const c = h('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); return c; }, trepte = (g, ...l) => { l.forEach(x => g.addColorStop(...x)); return g; };
export function castigMare(pz, S) {
  const g = pz.getContext('2d'); let L = 0, H = 0, d = 1, monede = [], e = null, T = 0, murdar = false;
  const ban = pictat(72, (q, s) => { const m = s / 2; q.fillStyle = trepte(q.createRadialGradient(s * .38, s * .32, s * .05, m, m, m), [0, '#fff6c8'], [.45, '#ffc62e'], [1, '#a86400']); q.beginPath(); q.arc(m, m, s * .47, 0, TUR); q.fill(); q.lineWidth = s * .06; q.strokeStyle = q.fillStyle = '#8a4f00'; q.beginPath(); q.arc(m, m, s * .36, 0, TUR); q.stroke(); q.beginPath(); q.arc(m, m, s * .15, 0, TUR); q.fill(); q.beginPath(); q.ellipse(m, m, s * .27, s * .085, -.38, 0, TUR); q.stroke(); });
  const marime = () => { L = innerWidth; H = innerHeight; d = Math.min(1.5, devicePixelRatio || 1); pz.width = Math.round(L * d); pz.height = Math.round(H * d); };
  const arunca = (n, x, y) => { for (; n-- > 0 && monede.length < 160;) { const a = z(-1.2, 1.2) - TUR / 4, v = z(380, 900); monede.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: z(0, 6), vr: z(-7, 7), s: z(22, 40), t: 0 }); } };
  const inchide = () => { if (!e) return; const f = e.gata; e = null; pz.classList.remove('da'); f(); }; pz.addEventListener('pointerdown', () => { if (e) e.t < e.tine ? e.t = e.tine : inchide(); }); addEventListener('resize', marime); marime();
  const scris = (t, m, y, cul) => { g.font = `${Math.round(m)}px Anton, sans-serif`; g.lineWidth = m * .12; g.strokeText(t, L / 2, y); g.fillStyle = cul; g.fillText(t, L / 2, y); };
  return {
    arata(bani, ori, titlu) {
      const m = MARI.find(x => ori >= x[0]) ?? MARI[2], s = Math.ceil(Math.hypot(L, H) * 1.2), raze = pictat(s, q => { const l = s / 2; q.translate(l, l); for (let i = 0; i < 24; i++) { q.rotate(TUR / 24); q.fillStyle = trepte(q.createLinearGradient(0, 0, 0, -l), [0, i % 2 ? m[2] : '#fff6c8'], [1, 'rgba(0,0,0,0)']); q.globalAlpha = i % 2 ? .5 : .28; q.beginPath(); q.moveTo(0, 0); q.lineTo(-l * .07, -l); q.lineTo(l * .07, -l); q.fill(); } });
      pz.classList.add('da'); S.mare(); return new Promise(gata => { e = { t: 0, bani, titlu: titlu ?? m[1], cul: m[2], tine: titlu ? 2.2 : m[3], raze, gata, sunat: 0, plin: false }; });
    },
    opreste() { removeEventListener('resize', marime); inchide(); },
    cadru(dt) {
      T += dt; if (!e && !monede.length) { if (murdar) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, pz.width, pz.height); murdar = false; } return; } murdar = true; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, L, H);
      if (e) {
        e.t += dt; const k = Math.min(1, e.t / e.tine), a = Math.min(1, e.t * 4), ms = Math.min(L, H) * .55; g.fillStyle = `rgba(8,2,14,${.78 * a})`; g.fillRect(0, 0, L, H); g.save(); g.translate(L / 2, H * .38); g.rotate(T * .25); g.globalAlpha = a; g.drawImage(e.raze, -e.raze.width / 2, -e.raze.width / 2); g.restore();
        g.fillStyle = trepte(g.createRadialGradient(L / 2, H * .42, 0, L / 2, H * .42, ms), [0, 'rgba(10,2,18,.9)'], [1, 'rgba(10,2,18,0)']); g.fillRect(0, 0, L, H); centrat(g); g.lineJoin = 'round'; g.strokeStyle = '#2a0418';
        const m = Math.min(L * .16, 96, L * 2 / e.titlu.length) * (e.t < .35 ? .4 + e.t / .35 * .75 : 1.15 - Math.min(.15, (e.t - .35) * .6)) * (1 + Math.sin(T * 6) * .02), y = H * .3; scris(e.titlu, m, y, trepte(g.createLinearGradient(0, y - m / 2, 0, y + m / 2), [0, '#fff6c8'], [.5, e.cul], [1, '#8a2a00'])); scris(numar(Math.floor(e.bani * (1 - (1 - k) ** 3))), Math.min(L * .16, 96), H * .45, '#fff'); scris('FISE DE JOACĂ', Math.min(L * .05, 28), H * .52, '#ffd6ee');
        g.font = '700 17px Barlow, sans-serif'; g.fillStyle = 'rgba(255,255,255,.6)'; g.fillText('Atinge ca să continui', L / 2, H * .6); if (k < 1 && e.t - e.sunat > .07) { e.sunat = e.t; S.moneda(); arunca(3, L / 2 + z(-.15, .15) * L, H / 2); } if (k === 1 && !e.plin) { e.plin = true; S.castig(10); arunca(40, L / 2, H * .45); } if (e.t > e.tine + 1.6) inchide();
      }
      monede = monede.filter(c => c.y < H + 60 && c.t < 4); for (const c of monede) { c.t += dt; c.vy += 1100 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.r += c.vr * dt; g.save(); g.translate(c.x, c.y); g.scale(Math.cos(c.r), 1); g.drawImage(ban, -c.s / 2, -c.s / 2, c.s, c.s); g.restore(); }
    },
  };
}
export function cer(pz, jos) {
  const g = pz.getContext('2d'); let L, H, stele, T = 0, strans = 0, cometa = null, trece = null, urmC = 3, urmT = 6, poze = null; Promise.all(['/nibiru/arcade/comun/imagini/zbor.webp', '/nibiru/arcade/comun/imagini/planete/cassini.webp'].map(imagine)).then(p => { poze = p; });
  const punct = pictat(16, q => { q.fillStyle = trepte(q.createRadialGradient(8, 8, 0, 8, 8, 8), [0, '#fff'], [.3, 'rgba(255,220,240,.6)'], [1, 'rgba(255,120,200,0)']); q.fillRect(0, 0, 16, 16); });
  const marime = () => { L = pz.width = innerWidth; H = pz.height = innerHeight; stele = Array.from({ length: Math.min(220, Math.round(L * H / 4000)) }, () => ({ x: z(0, L), y: z(0, H), m: (.9 + Math.random() ** 3 * 3) * (Math.random() < .18 ? 5 : 3.2), f: z(0, 7), v: z(.6, 2.8) })); }; addEventListener('resize', marime); marime();
  return {
    opreste() { removeEventListener('resize', marime); },
    cadru(dt) {
      T += dt; strans += dt; if (strans < 1 / 30) return; const p = strans; strans = 0; g.clearRect(0, 0, L, H); for (const s of stele) { g.globalAlpha = .675 + .325 * Math.sin(T * s.v + s.f); g.drawImage(punct, s.x - s.m / 2, s.y - s.m / 2, s.m, s.m); } g.globalAlpha = 1;
      if (!cometa && T > urmC) { const a = z(.55, .9); cometa = { x: L * z(.3, 1.2), y: -20, vx: -Math.cos(a) * 900, vy: Math.sin(a) * 900 }; } if (cometa) { const c = cometa; c.x += c.vx * p; c.y += c.vy * p; const x = c.x - c.vx * .16, y = c.y - c.vy * .16; g.strokeStyle = trepte(g.createLinearGradient(c.x, c.y, x, y), [0, 'rgba(255,240,250,.95)'], [.3, 'rgba(255,120,200,.4)'], [1, 'rgba(255,63,164,0)']); g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(x, y); g.stroke(); g.drawImage(punct, c.x - 9, c.y - 9, 18, 18); if (c.y > H + 60 || c.x < -200) { cometa = null; urmC = T + z(4, 12); } }
      if (!trece && T > urmT && poze) { const om = Math.random() < .55, m = om ? Math.min(L * .32, 230) : Math.min(L * .2, 130), liber = H - jos.getBoundingClientRect().bottom, y = L < 900 && liber > 110 ? H - liber / 2 : H * z(.12, .82); trece = { im: poze[om ? 0 : 1], m, t: 0, tine: om ? 9 : 22, x: om ? [-m, L + m] : [L + m, -m], y: om ? [y + 30, y - 30] : [y, y + 40], r: om ? [-.15, .05] : [0, .8] }; }
      if (trece) { const q = trece, k = (q.t += p) / q.tine, la = ([a, b]) => a + (b - a) * k, i = q.m * q.im.naturalHeight / q.im.naturalWidth; g.save(); g.translate(la(q.x), la(q.y) + Math.sin(q.t * 1.3) * 10); g.rotate(la(q.r)); g.globalAlpha = .9; g.drawImage(q.im, -q.m / 2, -i / 2, q.m, i); g.restore(); if (k >= 1) { trece = null; urmT = T + z(12, 26); } }
    },
  };
}
