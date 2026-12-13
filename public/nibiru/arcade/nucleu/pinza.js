/* Uneltele jocurilor 2D: pânză clară pe orice ecran, buclă care nu moare la erori, degetul, particule, scris. */
import { centrat } from './pete2d.js';
import { h } from './dom.js';

const poze = new Map();
export const imagine = src => poze.get(src) ?? (() => { const p = new Promise((da, nu) => { const i = new Image(); i.onload = () => da(i); i.onerror = () => { poze.delete(src); nu(new Error('Lipsește ' + src)); }; i.src = src; }); poze.set(src, p); return p; })();
export const imagini = async harta => Object.fromEntries(await Promise.all(Object.entries(harta).map(async ([k, s]) => [k, await imagine(s)])));

/* Pânza are mereu 1000 de unități pe latura „inalt”, iar lățimea urmează ecranul. */
export function pinza(gazda, { inalt = 1000, latMax = 900, cursor } = {}) {
  const el = h('canvas.pinza', { stil: cursor ? { cursor } : {} }), g = el.getContext('2d', { alpha: false }); gazda.scena.append(el);
  const telefon = matchMedia('(pointer:coarse)').matches, p = { el, g, L: 0, H: inalt, k: 1, deget: { x: 0, y: 0, jos: false }, sus: 0, calitate: telefon ? 1.6 : 2 };
  const masoara = () => {
    const r = gazda.scena.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, p.calitate); if (!r.width) return;
    el.width = Math.round(r.width * d); el.height = Math.round(r.height * d); p.k = el.height / inalt; p.L = el.width / p.k; p.css = inalt / r.height;
    p.sus = (gazda.hud.firstChild?.getBoundingClientRect().bottom ?? 60) * p.css; p.x0 = Math.max(0, (p.L - latMax) / 2); p.x1 = p.L - p.x0; p.laMarime?.();
  };
  const ob = new ResizeObserver(masoara); ob.observe(gazda.scena); masoara();
  const loc = e => { const r = el.getBoundingClientRect(); p.deget.x = (e.clientX - r.left) * p.css; p.deget.y = (e.clientY - r.top) * p.css; return p.deget; };
  const ev = { pointerdown: e => { el.setPointerCapture?.(e.pointerId); p.deget.jos = true; p.apasat?.(loc(e).x, p.deget.y); }, pointermove: e => p.miscat?.(loc(e).x, p.deget.y, p.deget.jos), pointerup: e => { p.deget.jos = false; p.ridicat?.(loc(e).x, p.deget.y); }, pointercancel: () => { p.deget.jos = false; p.ridicat?.(p.deget.x, p.deget.y); } };
  for (const k in ev) el.addEventListener(k, ev[k]);
  const taste = e => { if (e.repeat) return; p.tasta?.(e.code, e.type === 'keydown'); if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); };
  addEventListener('keydown', taste); addEventListener('keyup', taste);
  let id, t0 = 0, mediu = 16, erori = 0, viu = true;
  p.porneste = (pas, desen) => {
    const cadru = t => {
      if (!viu) return; id = requestAnimationFrame(cadru); const brut = t - t0 || 16; t0 = t; if (document.hidden) return;
      const dt = Math.min(.05, brut / 1000);
      try { pas(dt, t / 1000); g.setTransform(p.k, 0, 0, p.k, 0, 0); desen(g, t / 1000); erori = 0; } catch (e) { if (!erori++) console.error(e); }
      if (brut < 200) { mediu += (brut - mediu) * .03; if (mediu > 25 && p.calitate > 1) { p.calitate = Math.max(1, p.calitate - .4); mediu = 16; masoara(); } }
    };
    id = requestAnimationFrame(cadru);
  };
  p.opreste = () => { viu = false; cancelAnimationFrame(id); ob.disconnect(); removeEventListener('keydown', taste); removeEventListener('keyup', taste); el.remove(); };
  return p;
}

export function scrie(g, text, x, y, marime, { culoare = '#fff', contur, gros = marime * .16, aliniat = 'center', greu = 900, baza = 'middle' } = {}) {
  g.font = `${greu} ${marime}px Titlu, Impact, sans-serif`; g.textAlign = aliniat; g.textBaseline = baza; g.lineJoin = 'round';
  if (contur) { g.strokeStyle = contur; g.lineWidth = gros; g.strokeText(text, x, y); }
  g.fillStyle = culoare; g.fillText(text, x, y);
}
export function acopera(g, im, x, y, l, i, fx = .5, fy = .5) { const s = Math.max(l / im.width, i / im.height), w = l / s, hh = i / s; g.drawImage(im, (im.width - w) * fx, (im.height - hh) * fy, w, hh, x, y, l, i); }
export function pune_(g, im, x, y, inalt, { rot = 0, sx = 1, sy = 1, alfa = 1, ancora = .5 } = {}) {
  const l = inalt * im.width / im.height; g.save(); g.globalAlpha *= alfa; g.translate(x, y); if (rot) g.rotate(rot); if (sx !== 1 || sy !== 1) g.scale(sx, sy); g.drawImage(im, -l / 2, -inalt * ancora, l, inalt); g.restore();
}
/* Poza unui artist decupată pe cap, cu margine albă, ca un abțibild: o singură dată, apoi se refolosește. */
export function abtibild(im, inalt = 420, gros = 9) {
  const l = Math.round(inalt * im.width / im.height), c = document.createElement('canvas'); c.width = l + gros * 2; c.height = inalt + gros * 2; const g = c.getContext('2d');
  const s = document.createElement('canvas'); s.width = c.width; s.height = c.height; const k = s.getContext('2d'); k.drawImage(im, gros, gros, l, inalt); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#fff'; k.fillRect(0, 0, c.width, c.height);
  for (let a = 0; a < 24; a++) g.drawImage(s, Math.cos(a * Math.PI / 12) * gros, Math.sin(a * Math.PI / 12) * gros);
  g.drawImage(im, gros, gros, l, inalt); return c;
}
export class Particule {
  constructor(max = 260) { this.l = []; this.max = max; }
  arunca(x, y, n, { culori = ['#fff'], viteza = 400, viata = .8, g = 900, marime = 9, sus = 0, im } = {}) {
    for (let i = 0; i < n && this.l.length < this.max; i++) { const a = Math.random() * 6.283, v = viteza * (.3 + Math.random() * .7); this.l.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sus, t: viata * (.6 + Math.random() * .4), v: viata, g, m: marime * (.6 + Math.random() * .8), c: culori[i % culori.length], r: Math.random() * 6, w: (Math.random() - .5) * 12, im }); }
  }
  text(x, y, text, culoare = '#fff', marime = 54) { this.l.push({ x, y, vx: 0, vy: -150, t: .9, v: .9, g: 120, m: marime, c: culoare, text, r: 0, w: 0 }); }
  pas(dt) { for (let i = this.l.length; i--;) { const p = this.l[i]; if ((p.t -= dt) <= 0) { this.l.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.w * dt; } }
  desen(g) {
    for (const p of this.l) { g.globalAlpha = Math.min(1, p.t / p.v * 2); if (p.text) scrie(g, p.text, p.x, p.y, p.m, { culoare: p.c, contur: '#1c0d20' }); else { g.save(); g.translate(p.x, p.y); g.rotate(p.r); if (p.im) g.drawImage(p.im, -p.m * 2, -p.m, p.m * 4, p.m * 2); else { g.fillStyle = p.c; g.fillRect(-p.m / 2, -p.m / 4, p.m, p.m / 2); } g.restore(); } }
    g.globalAlpha = 1;
  }
}
/* Tremuratul ecranului la lovituri */
export const tremur = () => { let f = 0; return { da: x => { f = Math.max(f, x); }, aplica: (g, dt) => { f *= .88; if (f > .5) g.translate((Math.random() - .5) * f, (Math.random() - .5) * f); } }; };
/* Cere memorie pentru un fundal desenat o singură dată. */
export function strat(p, desen) { let c, cheie = ''; return g => { const k = p.el.width + 'x' + p.el.height; if (k !== cheie) { cheie = k; c = document.createElement('canvas'); c.width = p.el.width; c.height = p.el.height; const q = c.getContext('2d'); q.scale(p.k, p.k); desen(q); } g.drawImage(c, 0, 0, p.L, p.H); }; }
/* Cuvintele mari care sar pe ecran (COMBO, +500…). m mărime, c culoare, u strălucire, r înclinare, vy urcare. */
export class Strigate {
  l = [];
  da(text, x, y, { m = 34, c = '#fff', u = '#ff2fa8', r = (Math.random() - .5) * .3, vy = -50 } = {}) { this.l.push({ text, x, y, a: 1, m, c, u, r, vy }); if (this.l.length > 40) this.l.shift(); }
  desen(g, dt) {
    this.l = this.l.filter(s => (s.a -= dt * .9) > 0);
    for (const s of this.l) {
      s.y += s.vy * dt; const k = 1 + (1 - s.a) * .25; g.save(); g.globalAlpha = Math.min(1, s.a * 1.6); g.translate(s.x, s.y); g.rotate(s.r); g.scale(k, k);
      g.font = `400 ${s.m}px Anton, Impact, sans-serif`; centrat(g); g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText(s.text, 0, 0);
      g.shadowColor = s.u; g.shadowBlur = 22; g.fillStyle = s.c; g.fillText(s.text, 0, 0); g.restore();
    }
  }
}
