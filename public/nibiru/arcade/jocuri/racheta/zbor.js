/* Desenul zborului: scena festivalului, racheta cu astronautul, spațiul și planeta NIBIRU cu numărul scris pe ea. */
import { centrat } from '../../nucleu/pete2d.js';
import { h, limita } from '../../nucleu/dom.js';
import { imagine } from '../../nucleu/pinza.js';
const I = new URL('./img/', import.meta.url).pathname;
const RAPORT = 546 / 820, DUZA = [-.24, .19], INCLINARE = -.555, CERC = [.513, .74], ROSU = '#ff4d6d', CONTUR = '#2a0618';
const lin = x => 1 - (1 - limita(x, 0, 1)) ** 3;
export const cifra = m => m.toFixed(2).replace('.', ',') + 'x';

export async function zbor(cutie, stare) {
  const mic = innerWidth < 800 ? 'm_' : '', [cer, scena, planeta, sus, jos, foc] = await Promise.all([mic + 'spatiu', mic + 'scena', 'nibiru', 'rach_zbor', 'rach_sta', 'rach_foc'].map(n => imagine(I + n + '.webp')));
  const pz = h('canvas'), g = pz.getContext('2d'), telefon = matchMedia('(pointer:coarse)').matches; cutie.prepend(pz);
  let L = 0, H = 0, d = 1, stele = [], scantei = [], cerP, scenaP, talpa = [0, 0], usor = false, greu = 0, medie = 1 / 60, coboara = 0, viteza = 0, apare = 0, T = 0, brutInainte = 0;
  const r = { x: 0, y: 0, a: 0, l: 200 }; let plecat = { x: 0, y: 0, a: 0 };
  const latStat = () => limita(Math.min(L * .8, H * .85), 170, 480), latZbor = () => limita(Math.min(L * .62, H * .8), 160, 420);
  const strat = (l, i, s) => { const c = h('canvas'); c.width = Math.max(1, Math.round(l * s)); c.height = Math.max(1, Math.round(i * s)); const x = c.getContext('2d'); x.scale(s, s); return [c, x]; };
  const acopera = (im, l, i, fx = .5, fy = .5) => { const s = Math.max(l / im.naturalWidth, i / im.naturalHeight), w = im.naturalWidth * s, q = im.naturalHeight * s; return [limita(l / 2 - fx * w, l - w, 0), limita(i / 2 - fy * q, i - q, 0), w, q]; };
  function marime(forta) {
    const b = cutie.getBoundingClientRect(), dn = usor ? 1 : Math.min(telefon ? 1.5 : 2, devicePixelRatio || 1); if (!b.width || (forta !== true && Math.abs(b.width - L) < 1 && Math.abs(b.height - H) < 1 && dn === d)) return;
    d = dn; L = b.width; H = b.height; pz.width = Math.round(L * d); pz.height = Math.round(H * d); stele = Array.from({ length: Math.round(L * H / (usor ? 9000 : 5200)) }, () => [Math.random() * L, Math.random() * H, .2 + Math.random() * .8]);
    const l = L * 1.15, i = H * 1.15; let x; [cerP, x] = strat(l, i, Math.min(d, 1.25)); x.fillStyle = '#12051c'; x.fillRect(0, 0, l, i); x.drawImage(cer, ...acopera(cer, l, i));
    [scenaP, x] = strat(L, H, Math.min(d, 1.5)); const a = acopera(scena, L, H, CERC[0], .55); x.drawImage(scena, ...a); talpa = [a[0] + CERC[0] * a[2], a[1] + CERC[1] * a[3]];
    x.globalCompositeOperation = 'destination-out'; const t = x.createLinearGradient(0, 0, 0, H * .3); t.addColorStop(0, '#000'); t.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = t; x.fillRect(0, 0, L, H * .3);
  }
  function locPlaneta(k, m) { const R = limita(Math.min(L, H) * .17, 48, 140) * (1 + .22 * Math.min(1, Math.log(Math.max(1, m)) / 3)); return [L / 2, -R * 1.4 + (H * .27 + R * 1.4) * lin(k), R]; }
  const duza = () => { const a = DUZA[0] * r.l, b = DUZA[1] * r.l * RAPORT, c = Math.cos(r.a), s = Math.sin(r.a); return [r.x + a * c - b * s, r.y + a * s + b * c]; };
  function flacara(tare, s) {
    if (tare <= 0) return; const l = r.l, i = l * RAPORT, x = DUZA[0] * l, y = DUZA[1] * i; g.save(); g.globalCompositeOperation = 'lighter'; g.translate(r.x, r.y); g.rotate(r.a); g.translate(x, y);
    for (const [k, a] of [[s * 1.45, .55], [s, 1]]) { g.save(); g.globalAlpha = tare * a; g.scale(k, k); g.drawImage(foc, -x - l / 2, -y - i / 2, l, i); g.restore(); } g.restore();
  }
  function scapara(n, v) { const [x, y] = duza(), spre = Math.PI + INCLINARE + r.a; for (; n--;) { if (scantei.length >= (usor ? 20 : telefon ? 50 : 120)) scantei.shift(); const a = spre + (Math.random() - .5) * .6, q = v * (.4 + Math.random() * .6); scantei.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: 0, max: .35 + Math.random() * .45, s: 2 + Math.random() * 4, aur: Math.random() < .4 }); } }
  function fundal(dt, vx, vy) {
    g.drawImage(cerP, -L * .075 + Math.sin(T * .05) * L * .03, -H * .075 + Math.cos(T * .04) * H * .03, L * 1.15, H * 1.15); g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 1.4;
    for (const s of stele) { const z = s[2]; s[0] += vx * z * dt; s[1] += vy * z * dt; if (s[0] < -4) s[0] += L + 8; if (s[1] > H + 4) s[1] -= H + 8; g.globalAlpha = .3 + .55 * z; if (viteza > 60 && !usor && z > .75) { g.beginPath(); g.moveTo(s[0], s[1]); g.lineTo(s[0] - vx * z * .05, s[1] - vy * z * .05); g.stroke(); } else g.fillRect(s[0], s[1], .6 + z * 1.1, .6 + z * 1.1); } g.globalAlpha = 1;
  }
  function scrieMare(f, m) {
    const [x, py, R] = locPlaneta(1, m), s = limita(R * 1.05, 44, 140), y = py + s * .04, jos = f === 'plecat'; centrat(g); g.lineJoin = 'round'; g.strokeStyle = CONTUR;
    const pune = (t, marime, yy, gros, cul, dy = 0) => { g.font = `${Math.round(marime)}px Anton, sans-serif`; g.lineWidth = gros; g.strokeText(t, x, yy + dy); g.fillStyle = cul; g.fillText(t, x, yy); };
    if (jos) pune('A PLECAT!', s * .32, y - s * .82, s * .06, ROSU); pune(cifra(m), s, y, s * .1, jos ? ROSU : m >= 10 ? '#ff8fcb' : '#ffc62e', s * .04);
  }
  /* firul punctat dintre poartă și rachetă; liniuțele curg spre ea */
  function urma(x, y, alfa) {
    const fir = new Path2D(`M-10 ${H + 10}Q${x - L / 20} ${H * .98} ${x} ${y}`);
    g.save(); Object.assign(g, { globalAlpha: alfa, strokeStyle: '#ffc62e', lineCap: 'round', lineWidth: Math.max(L / 200, 2.5), lineDashOffset: T * -90 }); g.setLineDash([9, 9]); g.stroke(fir); g.restore();
  }
  function colturi() { const q = 22; g.fillStyle = '#0a0410'; for (const [x, y, a, b] of [[0, 0, 1, 1], [L, 0, -1, 1], [0, H, 1, -1], [L, H, -1, -1]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + a * q, y); g.arcTo(x, y, x, y + b * q, q); g.closePath(); g.fill(); } }
  const ob = new ResizeObserver(() => marime()); ob.observe(cutie); marime(true);
  return {
    pleaca() { plecat = { ...r }; }, opreste() { ob.disconnect(); },
    /* faza: 'astept' (ramas = secunde până la decolare) | 'zbor' | 'plecat'; t = secunde de la începutul fazei; m = multiplicatorul */
    cadru(acum, { faza, t, m, ramas }) {
      if (!L) marime(); if (!L) return; const brut = Math.min(.1, acum - (brutInainte || acum)), dt = Math.min(.05, brut); brutInainte = acum; T = acum; medie += (brut - medie) * .05; if (!usor && medie > .025 && ++greu > 120) { usor = true; scantei = []; marime(true); }
      let stins = 1, tremura = 0; const ls = latStat(), lz = latZbor();
      if (faza === 'astept') { coboara = Math.max(0, coboara - dt * 1.1); viteza -= viteza * dt * 3; apare = Math.max(0, apare - dt * 1.5); }
      else if (faza === 'zbor') {
        coboara = lin(t / 1.7); apare = Math.min(1, apare + dt * .9); const k = lin(t / 1.6), q = limita(t - 1.4, 0, 1), tx = L * (L > H * 1.3 ? .58 : .55), y0 = talpa[1] + coboara * H * 1.05 - ls * RAPORT * .47;
        r.l = ls + (lz - ls) * k; r.x = talpa[0] + (tx - talpa[0]) * k + Math.cos(T * 1.1) * L * .015 * q; r.y = y0 + (H * .6 - y0) * k + Math.sin(T * 1.7) * H * .02 * q; r.a = Math.sin(T * 1.3) * .035 - .05 * (1 - k); viteza = 30 + 260 * Math.min(1, Math.log(m) / 2.3); if (!usor || Math.random() < .5) scapara(1, 170);
      } else { stins = Math.max(0, 1 - t / .6); const q = 600 * t + 2800 * t * t, a = INCLINARE + plecat.a; r.x = plecat.x + Math.cos(a) * q; r.y = plecat.y + Math.sin(a) * q; viteza *= .25 ** dt; tremura = Math.max(0, .3 - t) * 10; if (t < .35) scapara(2, 260); }
      const vx = -viteza * .9, vy = viteza * .55; g.setTransform(d, 0, 0, d, 0, 0); if (tremura) g.translate((Math.random() - .5) * tremura, (Math.random() - .5) * tremura); fundal(dt, vx, vy);
      if (apare > 0) { const [x, y, R] = locPlaneta(apare, m), s = R / .41; g.drawImage(planeta, x - s / 2, y - s / 2, s, s); }
      const jos_ = coboara * H * 1.05; if (jos_ < H) { g.drawImage(scenaP, 0, jos_, L, H); if (faza === 'astept') { const i = ls * RAPORT, q = Math.max(0, 1.2 - ramas); Object.assign(r, { l: ls, x: talpa[0], y: talpa[1] + jos_ - i * .47, a: 0 }); flacara(q / 1.2 * .8, 1 + Math.sin(T * 40) * .05); g.drawImage(jos, r.x - ls / 2 + (Math.random() - .5) * q * 1.5, r.y - i / 2 + (Math.random() - .5) * q * 1.5, ls, i); } }
      if (faza !== 'astept') {
        const [bx, by] = duza(), a = stins * limita((t - .3) / .6, 0, 1); if (faza === 'zbor' ? a > 0 : stins > 0) { urma(bx, by, faza === 'zbor' ? a : stins); }
        scantei = scantei.filter(p => (p.t += dt) < p.max); for (const p of scantei) { p.x += (p.vx + vx) * dt; p.y += (p.vy + vy) * dt; p.vx *= .97; p.vy *= .97; const k = p.t / p.max, s = p.s * (p.aur ? .6 : 1 + k); g.globalAlpha = (1 - k) * (p.aur ? .9 : .35); g.fillStyle = p.aur ? '#ffe2a0' : '#ff3fa4'; g.fillRect(p.x - s / 2, p.y - s / 2, s, s); } g.globalAlpha = 1;
        flacara(faza === 'plecat' ? 1 : .9 + Math.sin(T * 37) * .1, 1.05 + Math.sin(T * 29) * .08 + Math.min(.35, Math.log(m) * .12)); g.save(); g.translate(r.x, r.y); g.rotate(r.a); g.drawImage(sus, -r.l / 2, -r.l * RAPORT / 2, r.l, r.l * RAPORT); g.restore(); scrieMare(faza, m);
      }
      colturi();
    },
  };
}
