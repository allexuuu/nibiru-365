/* =====================================================================
   JOC: MY STUMMY HURT — tribut meme Playboi Carti (snippet-ul în care își
   freacă burtica, pe baby voice, în timp ce plouă cu bani). Tragi de Carti
   stânga-dreapta: prinzi bani, eviți mâncarea care-l doare (lapte, burger,
   chipsuri iuți). Biberonul calmează burtica. Când burtica ajunge la 100%,
   gata. La fiecare 20 s: PLOAIE DE BANI.
   Evenimente: stummy:end{score,stars,cash,secs}
   ===================================================================== */
(function () {
  const A = Arcade, { $, fmt, clamp, rand } = A.U;
  const STARS = [1500, 4000, 8000], ADLIB = ['SLATT!', 'WHAT!', 'YAH!', 'VAMP!', 'SHH!'];
  const GOOD = { cash: { v: 20, r: .5 }, stack: { v: 60, r: .16 }, bag: { v: 150, r: .06 } }, BAD = { milk: 'LAPTE?!', burger: 'BURGER', chips: 'CHIPSURI IUȚI' };
  let root, kit, ctx, W = 0, H = 0, raf = null, active = false, running = false, last = 0;
  let px, tx, items, score, cash, stummy, t, spawnT, rainT, rainOn, pops, ended, hurt, beatT, beatN, ad;
  const who = () => A.kit.tribute('stummy').who;

  function reset() { px = W / 2; tx = W / 2; items = []; score = 0; cash = 0; stummy = 0; t = 0; spawnT = .5; rainT = 20; rainOn = 0; pops = A.kit.pops(); ended = false; hurt = 0; beatT = 0; beatN = 0; ad = 0; running = false; hud(); }
  function start() { A.emit('user:gesture'); A.audio.resume(); running = true; last = 0; }
  function spawn(forceGood) {
    const r = Math.random(), badP = forceGood ? 0 : clamp(.28 + t / 160, .28, .5);
    let kind; if (r < badP) kind = ['milk', 'burger', 'chips'][Math.floor(rand(0, 3))]; else if (r < badP + .05 && !forceGood) kind = 'bottle'; else { const q = Math.random(); kind = q < .1 ? 'bag' : q < .35 ? 'stack' : 'cash'; }
    items.push({ kind, x: rand(24, W - 24), y: -30, v: rand(160, 230) * (1 + t / 70), r: rand(-.5, .5), vr: rand(-3, 3), sw: rand(0, 6) });
  }
  function hud() { $('.st-score', root).textContent = fmt(score); $('.st-cash', root).textContent = '$' + fmt(cash); const m = $('.st-meter i', root); m.style.width = Math.round(stummy) + '%'; m.style.background = stummy > 70 ? '#ff3b3b' : stummy > 40 ? '#ffb020' : '#7dff9a'; }
  function eat(it) {
    if (GOOD[it.kind]) { const v = GOOD[it.kind].v * (rainOn > 0 ? 2 : 1); cash += v; score += v; pops.add('+$' + v, it.x, it.y, { size: it.kind === 'bag' ? 32 : 22, color: '#9dff9d', glow: '#00c853' }); A.sfx.coin(); ad++; if (ad % 12 === 0) pops.add(ADLIB[(ad / 12) % ADLIB.length], px, H * .55, { size: 40, color: '#fff', glow: '#ff1f3d' }); }
    else if (it.kind === 'bottle') { stummy = Math.max(0, stummy - 25); pops.add('🍼 burtica mai bine', it.x, it.y, { size: 20, color: '#bfe3ff', glow: '#3aa0ff' }); A.audio.tone(880, .2, 'sine', .08, 1.3); score += 30; }
    else { stummy += it.kind === 'chips' ? 24 : 18; hurt = 1; A.sfx.bad(); A.audio.tone(520, .35, 'triangle', .07, .55); pops.add(Math.random() < .5 ? 'my stummy hurt 🥺' : BAD[it.kind], it.x, it.y - 10, { size: 22, color: '#ffd0d0', glow: '#ff1f3d' }); if (stummy >= 100) { stummy = 100; over(); } }
    hud();
  }
  function over() { if (ended) return; ended = true; running = false; const stars = A.kit.stars(score, STARS);
    A.host.say('Burtica a cedat. Data viitoare, fără lapte!', 'sad');
    setTimeout(() => A.kit.finish('stummy', { th: STARS, score, stars, extra: { cash, secs: Math.round(t) }, kick: 'MY STUMMY HURT', title: stars === 3 ? 'O grămadă de bani!' : stars ? 'Plin de bani!' : 'Burtica a câștigat', stats: [['BANI PRINȘI', '$' + fmt(cash)], ['REZISTENȚĂ', Math.round(t) + 's']], again: () => { reset(); start(); } }), 900); }

  function update(dt) {
    t += dt; score += dt * 5;
    px += (tx - px) * Math.min(1, dt * 14);
    spawnT -= dt; if (spawnT <= 0) { spawn(rainOn > 0); spawnT = rainOn > 0 ? .1 : clamp(.75 - t / 120, .32, .75); }
    rainT -= dt; if (rainT <= 0) { rainT = 20; rainOn = 4; pops.add('PLOAIE DE BANI!', W / 2, H * .3, { size: 46, color: '#9dff9d', glow: '#00c853', rot: 0, vy: -20 }); A.sfx.nova(); }
    if (rainOn > 0) rainOn -= dt;
    stummy = Math.max(0, stummy - dt * 1.2); hurt = Math.max(0, hurt - dt * 1.5);
    const cy = H * .84;
    for (const it of [...items]) { it.y += it.v * dt; it.r += it.vr * dt; it.x += Math.sin(it.y / 40 + it.sw) * 20 * dt;
      if (it.y > cy - 70 && it.y < cy + 10 && Math.abs(it.x - px) < 46) { items.splice(items.indexOf(it), 1); eat(it); continue; }
      if (it.y > H + 30) items.splice(items.indexOf(it), 1); }
    beatT -= dt; if (beatT <= 0) { beatT += .3; beatN++; const b = beatN % 16; if (b === 0 || b === 6 || b === 10) A.audio.tone(41, .45, 'sine', .34, .3); if (b % 4 === 2) A.audio.noise(.12, .12, 1600); A.audio.noise(.02, .04, 9000, 0, 'highpass'); if (b === 0) [220, 277, 330].forEach((f, i) => A.audio.tone(f * 2, .1, 'square', .02, 1, i * .1)); }
    if (Math.floor(t * 4) !== Math.floor((t - dt) * 4)) hud();
  }
  function drawItem(c, it) {
    c.save(); c.translate(it.x, it.y); c.rotate(it.r); c.scale(1.3, 1.3);
    if (it.kind === 'cash' || it.kind === 'stack') { const n = it.kind === 'stack' ? 4 : 1; for (let k = n - 1; k >= 0; k--) { c.fillStyle = k ? '#2f7a3e' : '#5cb85c'; c.fillRect(-20, -9 - k * 3, 40, 18); } c.strokeStyle = '#d4ffd4'; c.lineWidth = 1; c.strokeRect(-18, -7, 36, 14); c.fillStyle = '#e9ffe9'; c.font = '700 11px Manrope, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', 0, 0); }
    else if (it.kind === 'bag') { c.fillStyle = '#c9a25a'; c.beginPath(); c.ellipse(0, 4, 18, 16, 0, 0, 7); c.fill(); c.fillRect(-6, -16, 12, 8); c.fillStyle = '#2f7a3e'; c.font = '900 16px Manrope, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('$', 0, 5); }
    else if (it.kind === 'milk') { c.fillStyle = '#fff'; c.fillRect(-12, -14, 24, 30); c.beginPath(); c.moveTo(-12, -14); c.lineTo(0, -24); c.lineTo(12, -14); c.fill(); c.fillStyle = '#3a8dff'; c.fillRect(-12, -2, 24, 10); c.fillStyle = '#fff'; c.font = '800 7px Manrope, Arial'; c.textAlign = 'center'; c.fillText('LAPTE', 0, 6); }
    else if (it.kind === 'burger') { c.fillStyle = '#d98b3a'; c.beginPath(); c.ellipse(0, -6, 18, 10, 0, Math.PI, 0); c.fill(); c.fillStyle = '#5a2e12'; c.fillRect(-18, -4, 36, 6); c.fillStyle = '#4caf50'; c.fillRect(-19, 2, 38, 3); c.fillStyle = '#d98b3a'; c.fillRect(-17, 5, 34, 6); }
    else if (it.kind === 'chips') { c.fillStyle = '#e53935'; c.beginPath(); c.moveTo(-14, -18); c.lineTo(14, -18); c.lineTo(12, 18); c.lineTo(-12, 18); c.closePath(); c.fill(); c.fillStyle = '#ffeb3b'; c.font = '900 9px Manrope, Arial'; c.textAlign = 'center'; c.fillText('HOT', 0, 2); c.fillText('🔥', 0, 14); }
    else if (it.kind === 'bottle') { c.fillStyle = 'rgba(220,240,255,.95)'; c.fillRect(-9, -10, 18, 26); c.fillStyle = '#ff9ec8'; c.fillRect(-10, -14, 20, 5); c.beginPath(); c.ellipse(0, -18, 5, 6, 0, 0, 7); c.fill(); }
    c.restore();
  }
  function draw(now) {
    const dt = Math.min(.033, (now - (last || now)) / 1000); last = now; const c = ctx;
    if (running) update(dt);
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, rainOn > 0 ? '#06210f' : '#140003'); g.addColorStop(1, '#3a0008'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save(); c.globalAlpha = .07; c.fillStyle = '#ff1f3d'; c.font = '700 120px Antonio, Impact'; c.textAlign = 'center'; c.fillText('$$$', W / 2, H * .45); c.restore();
    for (const it of items) drawItem(c, it);
    // Carti: decupaj roșu, se strâmbă când îl doare burtica
    const cy = H * .84, sh = H * .46 - 34, wob = hurt > 0 ? Math.sin(now / 30) * 6 * hurt : 0;
    c.save(); c.translate(wob, 0);
    if (!A.kit.backdrop(c, who(), 'red', px, H + 4, sh, { glow: '#ff1f3d', pulse: hurt })) { c.fillStyle = '#ff1f3d'; c.beginPath(); c.arc(px, cy - sh * .7, 26, 0, 7); c.fill(); c.fillRect(px - 30, cy - sh * .55, 60, sh * .7); }
    c.restore();
    // mâna care freacă burtica
    if (hurt > 0 || stummy > 60) { c.save(); c.globalAlpha = .9; c.fillStyle = '#ffd6dc'; c.font = '700 14px Manrope, Arial'; c.textAlign = 'center'; c.fillText('🥺 ' + (stummy > 60 ? 'my stummy hurt…' : 'au'), px, H - sh - 10); c.restore(); }
    // coșul (unde intră banii)
    c.strokeStyle = 'rgba(255,255,255,.25)'; c.setLineDash([3, 5]); c.beginPath(); c.moveTo(px - 46, cy - 64); c.lineTo(px + 46, cy - 64); c.stroke(); c.setLineDash([]);
    if (rainOn > 0) { c.fillStyle = 'rgba(0,200,83,.08)'; c.fillRect(0, 0, W, H); }
    if (running && t < 4) { c.save(); c.globalAlpha = .7; c.font = '700 13px Manrope, Arial, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('Trage stânga-dreapta oriunde pe ecran', W / 2, 30); c.restore(); }
    pops.draw(c, dt);
  }
  function loop(t) { if (!active) return; raf = requestAnimationFrame(loop); draw(t); }

  A.jocuri.pune('stummy', {
    mount(slot) {
      root = slot;
      slot.innerHTML = `${A.kit.strip('stummy')}
        <div class="hud3"><div><small>SCOR</small><b class="st-score">0</b></div><div><small>BANI</small><b class="st-cash">$0</b></div><div><small>BURTICA</small><span class="st-meter"><i></i></span></div></div>
        <div class="st-stage as-stage gframe"><div class="gin"><canvas class="as-cv st-cv" style="touch-action:none"></canvas></div></div>
        <p class="g-help">Trage stânga-dreapta · prinde banii · fără lapte, burgeri, chipsuri · biberonul calmează burtica</p>`;
      const cv = $('.st-cv', slot); kit = A.kit.canvas(cv); ctx = kit.ctx;
      const mv = e => { e.preventDefault(); const r = cv.getBoundingClientRect(); tx = clamp(e.clientX - r.left, 30, W - 30); };
      cv.addEventListener('pointerdown', mv); cv.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') mv(e); });
      addEventListener('keydown', e => { if (!active) return; if (e.key === 'ArrowLeft') tx = clamp(tx - 60, 30, W - 30); if (e.key === 'ArrowRight') tx = clamp(tx + 60, 30, W - 30); });
      addEventListener('resize', () => { if (active) ({ W, H } = kit.size()); });
    },
    enter() { active = true; ({ W, H } = kit.size()); reset(); last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
      A.kit.intro(root, 'stummy', { name: 'My Stummy Hurt', kicker: 'MEME-UL CU BURTICA', tint: 'red', sub: 'Trage de Carti stânga-dreapta. Prinde banii care plouă, ferește-l de lapte, burgeri și chipsuri iuți. Biberonul îi calmează burtica. La 100% durere, gata.', onStart: start }); },
    leave() { active = false; running = false; cancelAnimationFrame(raf); }
  });
})();
