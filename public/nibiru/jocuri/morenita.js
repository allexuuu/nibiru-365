/* =====================================================================
   JOC: CORRE, MORENITA — tribut Hugel. „Morenita” a fost respinsă de
   toate casele de discuri, apoi a strâns peste 100 de milioane de
   stream-uri. Fugi pe plaja de la NIBIRU pe latin house (124 BPM):
   atingi = sari (dublu salt în aer), sari peste ștampilele „RESPINS”,
   șezlonguri și crabi, strângi viniluri = stream-uri. 3 inimi.
   Evenimente: morenita:end{score,stars,streams,vinyls}
   ===================================================================== */
(function () {
  const A = Arcade, { $, fmt, clamp, rand } = A.U;
  const STARS = [250, 600, 1000], BEAT = 60 / 124;
  let root, kit, ctx, W = 0, H = 0, raf = null, active = false, running = false, last = 0;
  let y, vy, jumps, obs, vin, speed, dist, streams, vinyls, lives, inv, t, beatT, beatN, nextObs, pops, ended, shake, milestone;
  const who = () => A.kit.tribute('morenita').who, GY = () => H * .82, RX = () => W * .22;

  function reset() { y = 0; vy = 0; jumps = 0; obs = []; vin = []; speed = 260; dist = 0; streams = 0; vinyls = 0; lives = 3; inv = 0; t = 0; beatT = 0; beatN = 0; nextObs = 4; pops = A.kit.pops(); ended = false; shake = 0; milestone = 0; running = false; hud(); }
  function start() { A.emit('user:gesture'); A.audio.resume(); running = true; last = 0; }
  const fmtS = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : Math.round(n / 1000) + 'K';
  function hud() { $('.mo-score', root).textContent = fmtS(streams); $('.mo-vin', root).textContent = vinyls; $('.mo-lives', root).innerHTML = [0, 1, 2].map(i => `<i class="${i < lives ? 'on' : ''}">❤</i>`).join(''); }
  function jump() { if (!running) return; if (jumps < 2) { vy = jumps ? -560 : -680; jumps++; A.audio.tone(jumps > 1 ? 880 : 660, .08, 'triangle', .07, 1.5); } }
  function spawnObs() {
    const r = Math.random(), kind = r < .45 ? 'stamp' : r < .7 ? 'chair' : r < .88 ? 'crab' : 'tall';
    const o = { kind, x: W + 40, w: kind === 'chair' ? 70 : kind === 'crab' ? 30 : 46, h: kind === 'tall' ? 86 : kind === 'chair' ? 28 : kind === 'crab' ? 20 : 44, ph: 0 };
    obs.push(o);
    if (Math.random() < .6) { const n = 3 + Math.floor(rand(0, 3)), arc = kind === 'tall' ? 130 : 95; for (let k = 0; k < n; k++) vin.push({ x: o.x - 40 + k * 34, y: GY() - 40 - Math.sin((k + .5) / n * Math.PI) * arc, got: false }); }
  }
  function hit() { if (inv > 0) return; lives--; inv = 1.5; shake = .5; A.sfx.bad(); pops.add(['RESPINS!', 'NU E UN HIT…', 'MAI ÎNCEARCĂ!'][lives % 3], RX(), GY() - 120, { size: 28, color: '#ff8a8a', glow: '#000' }); if (lives <= 0) over(); hud(); }
  function over() { if (ended) return; ended = true; running = false; const score = Math.round(streams / 1e5), stars = A.kit.stars(score, STARS);
    setTimeout(() => A.kit.finish('morenita', { th: STARS, score, stars, extra: { streams: Math.round(streams), vinyls }, kick: 'MELODIA S-A TERMINAT', title: stars === 3 ? 'DISC DE AUR!' : stars ? 'Hit de vară!' : 'Respinsă… deocamdată', stats: [['ASCULTĂRI', fmtS(streams)], ['VINILURI', vinyls]], again: () => { reset(); start(); } }), 800); }

  function update(dt) {
    t += dt; speed = Math.min(560, 260 + t * 6); dist += speed * dt; streams += speed * dt * 40 * (1 + t / 60);
    vy += 1900 * dt; y += vy * dt; if (y > 0) { y = 0; vy = 0; jumps = 0; }
    inv = Math.max(0, inv - dt);
    beatT -= dt; if (beatT <= 0) { beatT += BEAT; beatN++;
      A.audio.tone(52, .22, 'sine', .38, .4); A.audio.noise(.04, .05, 9500, BEAT / 2, 'highpass');
      if (beatN % 2) A.audio.noise(.14, .1, 1800); const cl = [0, 3, 6]; if (cl.includes(beatN % 8)) A.audio.tone(2200, .03, 'square', .025);
      A.audio.tone([110, 110, 98, 123.47][Math.floor(beatN / 4) % 4], .16, 'sawtooth', .05, 1, BEAT / 2);
      if (beatN % 32 === 0) pops.add('¡CORRE, MORENITA!', W / 2, H * .25, { size: 36, color: '#fff', glow: '#ff7a00', rot: 0, vy: -20 });
      nextObs--; if (nextObs <= 0) { spawnObs(); nextObs = Math.max(2, Math.round(rand(2, 4.5) - t / 40)); } }
    const ry = GY() + y;
    for (const o of [...obs]) { o.x -= speed * dt * (o.kind === 'crab' ? 1.25 : 1); o.ph += dt * 10; if (o.x < -100) { obs.splice(obs.indexOf(o), 1); continue; }
      if (RX() + 12 > o.x - o.w / 2 && RX() - 12 < o.x + o.w / 2 && ry > GY() - o.h + 6) hit(); }
    for (const v of [...vin]) { v.x -= speed * dt; if (v.x < -30) { vin.splice(vin.indexOf(v), 1); continue; }
      if (!v.got && Math.abs(v.x - RX()) < 26 && Math.abs(v.y - (ry - 40)) < 40) { v.got = true; vinyls++; streams += 250000; A.sfx.coin(); if (vinyls % 10 === 0) pops.add('+2.5M', RX() + 40, ry - 90, { size: 22, color: '#ffd36b' }); hud(); } }
    const ms = [[25e6, 'A INTRAT LA RADIO!'], [50e6, 'CASELE DE DISCURI TE SUNĂ ÎNAPOI'], [100e6, '100 DE MILIOANE! DISC DE AUR']];
    if (milestone < ms.length && streams >= ms[milestone][0]) { pops.add(ms[milestone][1], W / 2, H * .35, { size: 26, color: '#ffd36b', glow: '#ff7a00', rot: 0, vy: -15 }); A.sfx.win(); if (milestone === 2) A.host.say('O sută de milioane! Și pe vremuri toate casele de discuri o refuzaseră.', 'cheer'); milestone++; }
    if (Math.floor(t * 4) !== Math.floor((t - dt) * 4)) hud();
  }
  function runner(c, now) {
    const x = RX(), base = GY() + y, run = y === 0 ? now / 70 : 1.2, sw = Math.sin(run) * .8;
    if (inv > 0 && Math.floor(now / 80) % 2) return;
    c.save(); c.translate(x, base); c.scale(1.3, 1.3); c.lineCap = 'round';
    const limb = (ax, ay, a1, a2, l, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(ax, ay); const kx = ax + Math.sin(a1) * l, ky = ay + Math.cos(a1) * l; c.lineTo(kx, ky); c.lineTo(kx + Math.sin(a2) * l, ky + Math.cos(a2) * l); c.stroke(); };
    limb(0, -34, sw, sw - .6, 17, '#a0623c', 6); limb(0, -34, -sw, -sw - .6, 17, '#b8744a', 6);
    c.fillStyle = '#ff2fa8'; c.beginPath(); c.moveTo(-8, -64); c.lineTo(8, -64); c.lineTo(15 + Math.sin(now / 90) * 3, -30); c.lineTo(-15 - Math.sin(now / 90) * 3, -30); c.closePath(); c.fill();
    limb(0, -60, -sw * .9 + .6, -sw * .9 - 1, 12, '#b8744a', 5);
    c.fillStyle = '#b8744a'; c.beginPath(); c.arc(2, -74, 9, 0, 7); c.fill();
    c.fillStyle = '#1a0e08'; c.beginPath(); c.arc(0, -77, 10, Math.PI * .9, Math.PI * 2.1); c.fill(); c.beginPath(); c.moveTo(-8, -78); c.quadraticCurveTo(-24 - Math.sin(now / 100) * 4, -68, -16, -54); c.lineTo(-8, -66); c.fill();
    c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(8, -82, 3, 0, 7); c.fill();
    c.restore();
  }
  function drawObs(c, o) {
    const gy = GY(); c.save(); c.translate(o.x, gy);
    if (o.kind === 'stamp' || o.kind === 'tall') { const n = o.kind === 'tall' ? 2 : 1; for (let k = 0; k < n; k++) { c.fillStyle = '#3a2a1a'; c.fillRect(-o.w / 2, -44 * (k + 1), o.w, 42); c.save(); c.translate(0, -23 - 44 * k); c.rotate(-.18); c.strokeStyle = '#e8231e'; c.lineWidth = 2; c.strokeRect(-20, -8, 40, 16); c.fillStyle = '#e8231e'; c.font = '700 10px Antonio, Impact'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('RESPINS', 0, 1); c.restore(); } }
    else if (o.kind === 'chair') { c.fillStyle = '#fff'; c.fillRect(-o.w / 2, -18, o.w * .7, 6); c.save(); c.translate(o.w * .2, -18); c.rotate(-.7); c.fillRect(0, -3, 26, 6); c.restore(); c.fillStyle = '#ff7a2f'; for (let k = 0; k < 4; k++) c.fillRect(-o.w / 2 + k * 12, -17, 6, 4); c.fillStyle = '#888'; c.fillRect(-o.w / 2 + 4, -12, 3, 12); c.fillRect(o.w * .1, -12, 3, 12); }
    else { c.fillStyle = '#e53935'; c.beginPath(); c.ellipse(0, -9, 15, 9, 0, 0, 7); c.fill(); c.strokeStyle = '#e53935'; c.lineWidth = 3; c.beginPath(); c.moveTo(-12, -12); c.lineTo(-20, -22 + Math.sin(o.ph) * 3); c.moveTo(12, -12); c.lineTo(20, -22 - Math.sin(o.ph) * 3); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-5, -17, 3, 0, 7); c.arc(5, -17, 3, 0, 7); c.fill(); }
    c.restore();
  }
  function draw(now) {
    const dt = Math.min(.033, (now - (last || now)) / 1000); last = now; const c = ctx;
    if (running) update(dt);
    c.save(); if (shake > 0) { c.translate(rand(-5, 5) * shake, rand(-5, 5) * shake); shake -= dt; }
    const g = c.createLinearGradient(0, 0, 0, GY()); g.addColorStop(0, '#3b0a45'); g.addColorStop(.55, '#ff4f7b'); g.addColorStop(.8, '#ffb15a'); c.fillStyle = g; c.fillRect(-10, -10, W + 20, GY() + 10);
    c.fillStyle = '#ffe6a8'; c.beginPath(); c.arc(W * .3, H * .5, 40, 0, 7); c.fill();
    c.fillStyle = '#2a6f9a'; c.fillRect(-10, H * .56, W + 20, GY() - H * .56); c.fillStyle = 'rgba(255,230,168,.35)'; for (let k = 0; k < 6; k++) c.fillRect(W * .3 - 30 + rand(-6, 6), H * .58 + k * 10, 60 - k * 6, 2);
    // Hugel în cabina DJ, pe fundal
    const bx = W * .76; c.fillStyle = '#140a1e'; c.fillRect(bx - 70, H * .5, 140, H * .07);
    A.kit.backdrop(c, who(), 'gold', bx, H * .52, H * .3, { glow: '#ff7a00', pulse: (beatT / BEAT) });
    c.fillStyle = '#ff2fa8'; c.font = '700 12px Antonio, Impact'; c.textAlign = 'center'; c.fillText('NIBIRU BEACH', bx, H * .55);
    // palmieri
    for (let i = 0; i < 4; i++) { const x = ((i * 260 - dist * .4) % (W + 300) + W + 300) % (W + 300) - 100; c.strokeStyle = '#2a1206'; c.lineWidth = 7; c.beginPath(); c.moveTo(x, GY()); c.quadraticCurveTo(x + 14, GY() - 80, x + 4, GY() - 150); c.stroke(); c.fillStyle = '#1f3d1a'; for (let k = 0; k < 5; k++) { c.save(); c.translate(x + 4, GY() - 150); c.rotate(k * 1.25); c.beginPath(); c.ellipse(28, 0, 30, 7, 0, 0, 7); c.fill(); c.restore(); } }
    // nisipul
    c.fillStyle = '#f0d39a'; c.fillRect(-10, GY(), W + 20, H - GY() + 10); c.fillStyle = 'rgba(0,0,0,.06)'; for (let k = 0; k < 20; k++) { const x = ((k * 53 - dist) % W + W) % W; c.fillRect(x, GY() + 10 + (k % 4) * 12, 14, 2); }
    for (const v of vin) if (!v.got) { c.save(); c.translate(v.x, v.y); c.rotate(now / 200); c.fillStyle = '#111'; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); c.fillStyle = '#ff2fa8'; c.beginPath(); c.arc(0, 0, 4, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.arc(0, 0, 7, 0, 3); c.stroke(); c.restore(); }
    for (const o of obs) drawObs(c, o);
    runner(c, now);
    if (running && t < 4) { c.save(); c.globalAlpha = .85; c.font = '700 13px Manrope, Arial'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('Atinge = sari · încă o dată în aer = dublu salt', W / 2, 40); c.restore(); }
    pops.draw(c, dt); c.restore();
  }
  function loop(t) { if (!active) return; raf = requestAnimationFrame(loop); draw(t); }

  A.jocuri.pune('morenita', {
    mount(slot) {
      root = slot;
      slot.innerHTML = `${A.kit.strip('morenita')}
        <div class="hud3"><div><small>ASCULTĂRI</small><b class="mo-score">0K</b></div><div><small>VINILURI</small><b class="mo-vin">0</b></div><div><small>INIMI</small><span class="mo-lives"></span></div></div>
        <div class="mo-stage as-stage gframe"><div class="gin"><canvas class="as-cv mo-cv"></canvas></div></div>
        <p class="g-help">Atinge = sari · în aer încă o dată = dublu salt · ferește-te de „RESPINS”, șezlonguri și crabi</p>`;
      const cv = $('.mo-cv', slot); kit = A.kit.canvas(cv); ctx = kit.ctx;
      cv.addEventListener('pointerdown', e => { e.preventDefault(); jump(); });
      addEventListener('keydown', e => { if (active && (e.code === 'Space' || e.key === 'ArrowUp')) { e.preventDefault(); jump(); } });
      addEventListener('resize', () => { if (active) ({ W, H } = kit.size()); });
    },
    enter() { active = true; ({ W, H } = kit.size()); reset(); last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
      A.kit.intro(root, 'morenita', { name: 'Corre, Morenita', kicker: 'DE LA „RESPINS” LA 100 DE MILIOANE', tint: 'gold', sub: 'Fugi pe plaja de la NIBIRU pe ritm latino. Atinge ca să sari, încă o dată în aer pentru dublu salt. Sari peste ștampilele „RESPINS”, strânge viniluri și du piesa la 100 de milioane de ascultări.', onStart: start }); },
    leave() { active = false; running = false; cancelAnimationFrame(raf); }
  });
})();
