/* =====================================================================
   JOC: SEAWORLD — tribut meme Fat Joe (clipul viral în care cântă „Lean
   Back" la SeaWorld și publicul stă nemișcat). Tribuna adoarme; atingi
   oamenii ca să se ridice și să facă lean back. Cei adormiți (Zzz) au
   nevoie de 2 atingeri. La refren, dacă 70% din tribună e în picioare,
   bonus. Orca sare din bazin: atinge-o și udă primele rânduri (SPLASH
   ZONE = toți în picioare). 45 de secunde; dacă energia stă sub 10%
   prea mult, publicul pleacă acasă.
   Evenimente: seaworld:end{score,stars,choruses,taps}
   ===================================================================== */
(function () {
  const A = Arcade, { $, fmt, clamp, rand } = A.U;
  const LEN = 45, ROWS = 4, COLS = 6, STARS = [2500, 5000, 8000];
  let root, kit, ctx, W = 0, H = 0, raf = null, active = false, running = false, last = 0;
  let ppl, score, t, pops, ended, chorusT, choruses, taps, low, orca, orcaT, splash, beatT, beatN, hypeFlash;
  const who = () => A.kit.tribute('seaworld').who;
  const seat = (r, c) => ({ x: (c + .5) * W / COLS + (r % 2 ? W / COLS / 4 : -W / COLS / 4) * .5, y: H * (.47 + r * .125) });

  function reset() {
    ppl = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) ppl.push({ r, c, hype: Math.random() < .2 ? rand(1, 3) : 0, bored: rand(0, 4), sleep: false, need: 1, hue: rand(0, 360), skin: ['#f1c27d', '#c68642', '#8d5524', '#e0ac69'][Math.floor(rand(0, 4))], phone: Math.random() < .3 });
    score = 0; t = 0; pops = A.kit.pops(); ended = false; chorusT = 8; choruses = 0; taps = 0; low = 0; orca = null; orcaT = 6; splash = 0; beatT = 0; beatN = 0; hypeFlash = 0; running = false; hud();
  }
  function start() { A.emit('user:gesture'); A.audio.resume(); running = true; last = 0; }
  const energy = () => ppl.filter(p => p.hype > 0).length / ppl.length;
  function hud() { $('.sw-score', root).textContent = fmt(score); $('.sw-time', root).textContent = Math.max(0, Math.ceil(LEN - t)) + 's'; const e = Math.round(energy() * 100); $('.sw-en', root).textContent = e + '%'; $('.sw-en', root).style.color = e < 25 ? '#ff6b6b' : e > 65 ? '#7dff9a' : ''; }
  function hypeUp(p, big) { p.hype = big ? 6 : rand(3.2, 4.2); p.sleep = false; p.need = 1; p.bored = 0; p.phone = false; }
  function tap(x, y) {
    if (!running) return;
    if (orca && Math.hypot(x - orca.x, y - orca.y) < 60) { splash = 1; orca.hit = true; ppl.filter(p => p.r < 2).forEach(p => hypeUp(p, true)); score += 300; pops.add('SPLASH ZONE!', W / 2, H * .45, { size: 40, color: '#bff3ff', glow: '#00b3ff', rot: 0 }); A.audio.noise(.8, .35, 1200, 0, 'lowpass'); A.sfx.special(); hud(); return; }
    let best = null, bd = 50; for (const p of ppl) { const s = seat(p.r, p.c), d = Math.hypot(s.x - x, s.y - 20 - y); if (d < bd) { bd = d; best = p; } }
    if (!best) return; taps++;
    if (best.hype > 0) { best.hype = Math.min(5, best.hype + 1); return; }
    if (best.sleep && best.need > 0) { best.need--; pops.add('Zz… ce?', seat(best.r, best.c).x, seat(best.r, best.c).y - 50, { size: 16, color: '#ccc', glow: '#000' }); A.audio.tone(300, .06, 'sine', .05); return; }
    hypeUp(best); score += 15; A.audio.tone(500 + best.c * 60, .07, 'triangle', .06, 1.4);
    hud();
  }
  function chorus() {
    choruses++; const e = energy(); hypeFlash = 1;
    pops.add('LEAN BACK!', W / 2, H * .2, { size: 52, color: '#fff', glow: '#00b3ff', rot: 0, vy: -10 });
    if (e >= .7) { score += 600; pops.add('TOATĂ TRIBUNA! +600', W / 2, H * .28, { size: 24, color: '#7dff9a', glow: '#00c853', rot: 0 }); A.sfx.win(); }
    else { pops.add(Math.round(e * 100) + '% în picioare… mai trebuie', W / 2, H * .28, { size: 18, color: '#ffb0b0', glow: '#000', rot: 0 }); }
    [196, 247, 294, 392].forEach((f, i) => A.audio.tone(f, .3, 'sawtooth', .05, 1, i * .08));
  }
  function over(why) { if (ended) return; ended = true; running = false; const stars = A.kit.stars(score, STARS);
    if (why) A.host.say('Publicul a plecat la delfini. Mai încearcă!', 'sad');
    setTimeout(() => A.kit.finish('seaworld', { th: STARS, score, stars, extra: { choruses, taps }, kick: why || 'CONCERTUL S-A TERMINAT', title: stars === 3 ? 'Ai trezit SeaWorld-ul!' : stars ? 'Măcar s-au mișcat!' : 'Liniște ca la acvariu', stats: [['ATINGERI', taps], ['REFRENE', choruses]], again: () => { reset(); start(); } }), 800); }

  function update(dt) {
    t += dt; if (t >= LEN) over();
    for (const p of ppl) { if (p.hype > 0) { p.hype -= dt * (1 + t / 60); if (p.hype <= 0) { p.hype = 0; p.bored = 0; } } else { p.bored += dt; if (p.bored > 5 && !p.sleep) { p.sleep = true; p.need = 1; } if (p.bored > 2 && Math.random() < dt * .2) p.phone = true; } }
    score += energy() * ppl.length * dt * 4;
    const e = energy(); if (e < .1) { low += dt; if (low > 6) over('PUBLICUL A PLECAT'); } else low = 0;
    chorusT -= dt; if (chorusT <= 0) { chorusT = 8; chorus(); }
    orcaT -= dt; if (orcaT <= 0 && !orca) { orca = { x: rand(W * .2, W * .8), y: H * .36, vy: -560, rot: -.6, hit: false }; orcaT = rand(6, 9); }
    if (orca) { orca.vy += 900 * dt; orca.y += orca.vy * dt; orca.rot += dt * 1.3; if (orca.y > H * .4 && orca.vy > 0) orca = null; }
    splash = Math.max(0, splash - dt); hypeFlash = Math.max(0, hypeFlash - dt * 1.5);
    beatT -= dt; if (beatT <= 0) { beatT += .315; beatN++; const b = beatN % 8; if (b === 0 || b === 3 || b === 5) A.audio.tone(55, .3, 'sine', .3, .4); if (b === 2 || b === 6) A.audio.noise(.14, .13, 1400); A.audio.noise(.03, .035, 8000, 0, 'highpass'); if (b === 0 && beatN % 32 === 0) [330, 392, 440].forEach((f, i) => A.audio.tone(f, .15, 'square', .025, 1, i * .15)); }
    if (Math.floor(t * 4) !== Math.floor((t - dt) * 4)) hud();
  }
  function person(c, p, now) {
    const s = seat(p.r, p.c), sc = .8 + p.r * .09, up = p.hype > 0;
    c.save(); c.translate(s.x, s.y); c.scale(sc, sc);
    const lean = up ? -.35 + Math.sin(now / 160 + p.c) * .12 : 0, rise = up ? -16 : 0;
    c.translate(0, rise); c.rotate(lean);
    c.fillStyle = `hsl(${p.hue},55%,${up ? 55 : 32}%)`; c.beginPath(); c.moveTo(-14, 0); c.lineTo(14, 0); c.lineTo(11, -30); c.lineTo(-11, -30); c.closePath(); c.fill();
    c.fillStyle = p.skin; c.beginPath(); c.arc(0, -40, 11, 0, 7); c.fill();
    if (up) { c.strokeStyle = p.skin; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-10, -26); c.lineTo(-22, -52 + Math.sin(now / 120 + p.r) * 5); c.moveTo(10, -26); c.lineTo(22, -52 + Math.cos(now / 120 + p.c) * 5); c.stroke();
      c.fillStyle = '#111'; c.beginPath(); c.arc(-4, -42, 1.6, 0, 7); c.arc(4, -42, 1.6, 0, 7); c.fill(); c.beginPath(); c.arc(0, -37, 4, 0, Math.PI); c.fill(); }
    else if (p.sleep) { c.strokeStyle = '#222'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-6, -41); c.lineTo(-2, -41); c.moveTo(2, -41); c.lineTo(6, -41); c.stroke(); c.restore(); c.save(); c.fillStyle = 'rgba(200,220,255,.8)'; c.font = '700 13px Manrope, Arial'; c.fillText('z' + (p.need ? 'Z' : ''), s.x + 8, s.y - 58 - Math.sin(now / 400 + p.c) * 4); }
    else if (p.phone) { c.fillStyle = '#111'; c.fillRect(-6, -46, 12, 8); c.fillStyle = '#8fd3ff'; c.fillRect(-5, -45, 10, 6); }
    else { c.fillStyle = '#111'; c.fillRect(-5, -42, 3, 1.6); c.fillRect(2, -42, 3, 1.6); c.fillRect(-4, -35, 8, 1.4); }
    c.restore();
  }
  function draw(now) {
    const dt = Math.min(.033, (now - (last || now)) / 1000); last = now; const c = ctx;
    if (running) update(dt);
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5fb8ff'); g.addColorStop(.3, '#bfe6ff'); g.addColorStop(.31, '#0a6fa8'); g.addColorStop(.4, '#064a75'); g.addColorStop(.41, '#cfd6dd'); g.addColorStop(1, '#7c8894'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    // scena + Fat Joe
    c.fillStyle = '#1b2a44'; c.fillRect(W * .2, H * .22, W * .6, H * .09);
    A.kit.backdrop(c, who(), 'cyan', W / 2, H * .3, H * .27, { glow: '#00b3ff', pulse: hypeFlash });
    // bazinul
    for (let i = 0; i < 14; i++) { const x = (i * W / 13 + now * .03) % (W + 40) - 20; c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(x, H * .34 + (i % 2) * 10, 10, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    if (orca) { c.save(); c.translate(orca.x, orca.y); c.rotate(orca.rot); c.fillStyle = '#0b0d12'; c.beginPath(); c.ellipse(0, 0, 44, 17, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-6, -14); c.lineTo(4, -38); c.lineTo(12, -14); c.fill(); c.beginPath(); c.moveTo(-40, 0); c.lineTo(-58, -12); c.lineTo(-58, 12); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(22, -4, 8, 4, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(4, 9, 22, 6, 0, 0, Math.PI); c.fill(); c.restore();
      c.save(); c.globalAlpha = .7 + Math.sin(now / 80) * .3; c.strokeStyle = '#fff'; c.lineWidth = 2; c.setLineDash([4, 4]); c.beginPath(); c.arc(orca.x, orca.y, 54, 0, 7); c.stroke(); c.restore(); }
    // tribuna
    for (let r = 0; r < ROWS; r++) { const y = H * (.47 + r * .125); c.fillStyle = r % 2 ? '#2f6fb0' : '#2a63a0'; c.fillRect(0, y - 4, W, 12); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(0, y + 8, W, 3); }
    for (let r = 0; r < ROWS; r++) for (const p of ppl) if (p.r === r) person(c, p, now);
    if (splash > 0) { c.fillStyle = `rgba(150,220,255,${splash * .35})`; c.fillRect(0, 0, W, H); for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(220,245,255,.8)'; c.beginPath(); c.arc(rand(0, W), H * .4 + rand(0, H * .3) * (1 - splash), 3, 0, 7); c.fill(); } }
    // bara de refren
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(12, 10, W - 24, 6); c.fillStyle = '#00b3ff'; c.fillRect(12, 10, (W - 24) * (1 - chorusT / 8), 6);
    c.font = '700 10px Manrope, Arial'; c.fillStyle = '#05304d'; c.textAlign = 'right'; c.fillText('REFREN', W - 12, 28); c.textAlign = 'left';
    if (low > 0 && running) { c.save(); c.globalAlpha = .6 + Math.sin(now / 100) * .4; c.font = '700 22px Antonio, Impact'; c.fillStyle = '#ff3b3b'; c.textAlign = 'center'; c.fillText('PUBLICUL SE RIDICĂ SĂ PLECE!', W / 2, H * .44); c.restore(); }
    pops.draw(c, dt);
  }
  function loop(t) { if (!active) return; raf = requestAnimationFrame(loop); draw(t); }

  A.jocuri.pune('seaworld', {
    mount(slot) {
      root = slot;
      slot.innerHTML = `${A.kit.strip('seaworld')}
        <div class="hud3"><div><small>SCOR</small><b class="sw-score">0</b></div><div><small>ENERGIE</small><b class="sw-en">0%</b></div><div><small>TIMP</small><b class="sw-time">45s</b></div></div>
        <div class="sw-stage as-stage gframe"><div class="gin"><canvas class="as-cv sw-cv"></canvas></div></div>
        <p class="g-help">Atinge oamenii ca să se ridice · Zzz = 2 atingeri · atinge orca = SPLASH ZONE · la refren vrei 70% în picioare</p>`;
      const cv = $('.sw-cv', slot); kit = A.kit.canvas(cv); ctx = kit.ctx;
      cv.addEventListener('pointerdown', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); tap(e.clientX - r.left, e.clientY - r.top); });
      addEventListener('resize', () => { if (active) ({ W, H } = kit.size()); });
    },
    enter() { active = true; ({ W, H } = kit.size()); reset(); last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
      A.kit.intro(root, 'seaworld', { name: 'SeaWorld', kicker: 'PUBLICUL STĂ NEMIȘCAT', tint: 'cyan', sub: 'Fat Joe cântă Lean Back, tribuna doarme. Atinge oamenii ca să se ridice și să facă lean back. Cei adormiți au nevoie de 2 atingeri. Când sare orca, atinge-o: îi udă pe primele rânduri.', onStart: start }); },
    leave() { active = false; running = false; cancelAnimationFrame(raf); }
  });
})();
