/* =====================================================================
   JOC: NU SUNT TRACY — tribut meme Busta Rhymes (Art Basel 2025: un
   tiktoker îi zice „Tracy Morgan” și Busta îl ia la rost). Oamenii vin
   spre Busta, fiecare cu ce strigă în bulă. Fanii adevărați trec (puncte).
   Pe cei care-i zic Tracy îi oprești cu o atingere. Dacă un „Tracy”
   ajunge la el sau dacă oprești un fan, Busta se enervează. 3 = gata.
   Evenimente: tracy:end{score,stars,fans,stopped}
   ===================================================================== */
(function () {
  const A = Arcade, { $, fmt, clamp, rand } = A.U;
  const STARS = [2000, 5000, 9000];
  const FAN = ['BUSTA!!', 'WOO-HAH!', 'DUNGEON DRAGON!', 'LEGENDĂ!', 'BREAK YA NECK!', 'Poză, Busta?', 'LOOK AT ME NOW!', 'Tracy? Nu… BUSTA!', 'Busta, te iubim!', 'Rege!'];
  const TROLL = ['Tracy Morgan?!', 'Hei, Tracy!', 'Tu ești ăla din 30 Rock?', 'Tracy, o poză?', 'Te-am văzut la SNL!', 'Busta… Morgan?', 'Ești comediantul?', 'Tracy, ce faci?!'];
  const CHECK = ['NU SUNT TRACY!', 'RESPECT!', 'ȘTII CINE SUNT?', 'BUSTA, FRATE!', 'NU MĂ FILMA!'];
  let root, kit, ctx, W = 0, H = 0, raf = null, active = false, running = false, last = 0;
  let ppl, score, strikes, fans, stopped, combo, t, spawnT, pops, ended, shake, mad, beatT, beatN;
  const who = () => A.kit.tribute('tracy').who, GOAL = () => H * .7;

  function reset() { ppl = []; score = 0; strikes = 0; fans = 0; stopped = 0; combo = 0; t = 0; spawnT = .3; pops = A.kit.pops(); ended = false; shake = 0; mad = 0; beatT = 0; beatN = 0; running = false; hud(); }
  function start() { A.emit('user:gesture'); A.audio.resume(); running = true; last = 0; }
  function spawn() {
    const troll = Math.random() < clamp(.45 + t / 200, .45, .6), lane = Math.floor(rand(0, 3)), list = troll ? TROLL : FAN, hard = t > 25;
    const txt = hard ? list[Math.floor(rand(0, list.length))] : list[Math.floor(rand(0, list.length - 2))];
    if (ppl.some(p => p.lane === lane && p.y < 70)) return;
    ppl.push({ troll, lane, y: -30, v: rand(55, 75) * (1 + t / 45), txt, hue: rand(0, 360), phone: troll ? Math.random() < .85 : Math.random() < .35, sign: !troll && Math.random() < .4, out: 0, vx: 0 });
  }
  const laneX = (p) => { const k = clamp(p.y / GOAL(), 0, 1), x0 = W * (.18 + p.lane * .32); return x0 + (W / 2 - x0) * k * .55 + (p.out ? p.vx : 0); };
  function hud() { $('.tr-score', root).textContent = fmt(score); $('.tr-mad', root).innerHTML = [0, 1, 2].map(i => `<i class="${i < strikes ? 'on' : ''}">😤</i>`).join(''); $('.tr-fans', root).textContent = fans; }
  function strike(msg, x, y) { strikes++; combo = 0; shake = .5; mad = 1; A.sfx.bad(); A.audio.tone(90, .4, 'sawtooth', .08, .6); pops.add(msg, x, y, { size: 26, color: '#ff8a8a', glow: '#000' }); if (strikes >= 3) over(); hud(); }
  function tap(x, y) {
    if (!running) return; let best = null, bd = 60;
    for (const p of ppl) { if (p.out) continue; const d = Math.hypot(laneX(p) - x, p.y - 30 - y); if (d < bd) { bd = d; best = p; } }
    if (!best) return;
    best.out = 1; best.vx = 0; best.dir = laneX(best) < W / 2 ? -1 : 1;
    if (best.troll) { stopped++; combo++; const pts = 150 + combo * 20; score += pts; pops.add(CHECK[stopped % CHECK.length], laneX(best), best.y - 50, { size: 26, color: '#ffd36b', glow: '#ff7a00' }); A.audio.tone(220, .08, 'square', .08, .6); A.audio.noise(.12, .2, 800, 0, 'lowpass'); hud(); }
    else strike('ERA FAN! 😭', laneX(best), best.y - 40);
  }
  function over() { if (ended) return; ended = true; running = false; const stars = A.kit.stars(score, STARS);
    A.host.say('Busta a plecat de la Art Basel. Cineva i-a zis iar Tracy.', 'sad');
    setTimeout(() => A.kit.finish('tracy', { th: STARS, score, stars, extra: { fans, stopped }, kick: 'BUSTA S-A ENERVAT', title: stars === 3 ? 'Respect total!' : stars ? 'Ai ținut ordinea!' : 'Tracy a câștigat', stats: [['FANI AJUNȘI', fans], ['„TRACY” OPRIȚI', stopped]], again: () => { reset(); start(); } }), 900); }

  function update(dt) {
    t += dt; score += dt * 3;
    spawnT -= dt; if (spawnT <= 0) { spawn(); spawnT = clamp(1.25 - t / 60, .5, 1.25) * rand(.75, 1.2); }
    for (const p of [...ppl]) {
      if (p.out) { p.out += dt; p.vx += p.dir * 600 * dt; p.y -= 140 * dt; if (p.out > .9) ppl.splice(ppl.indexOf(p), 1); continue; }
      p.y += p.v * dt;
      if (p.y >= GOAL()) { ppl.splice(ppl.indexOf(p), 1);
        if (p.troll) strike('„TRACY MORGAN!” 🤬', W / 2, GOAL() - 40);
        else { fans++; combo++; const pts = 100 + combo * 10; score += pts; pops.add('RESPECT +' + pts, W / 2 + rand(-60, 60), GOAL() - 30, { size: 22, color: '#9dff9d', glow: '#00c853' }); A.sfx.coin(); hud(); } }
    }
    mad = Math.max(0, mad - dt);
    beatT -= dt; if (beatT <= 0) { beatT += .33; beatN++; const b = beatN % 8; if (b === 0 || b === 3) A.audio.tone(60, .25, 'sine', .3, .4); if (b === 2 || b === 6) A.audio.noise(.1, .12, 1700); if (b % 2 === 1) A.audio.noise(.02, .03, 9000, 0, 'highpass'); }
    if (Math.floor(t * 4) !== Math.floor((t - dt) * 4)) hud();
  }
  function bubble(c, x, y, txt, troll) {
    c.save(); c.font = '800 12px Manrope, Arial, sans-serif'; const w = Math.min(W * .44, c.measureText(txt).width + 16), h = 24;
    x = clamp(x, w / 2 + 4, W - w / 2 - 4);
    c.fillStyle = 'rgba(255,255,255,.96)'; c.beginPath(); c.roundRect ? c.roundRect(x - w / 2, y - h, w, h, 10) : c.rect(x - w / 2, y - h, w, h); c.fill();
    c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x + 5, y); c.lineTo(x, y + 6); c.fill();
    c.fillStyle = '#111'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x, y - h / 2, w - 10); c.restore();
  }
  function guy(c, p, now) {
    const x = laneX(p), y = p.y, k = .75 + clamp(p.y / GOAL(), 0, 1) * .45, step = Math.sin(now / 110 + p.hue) * 4;
    c.save(); c.translate(x, y); c.scale(k, k); if (p.out) c.rotate(p.dir * p.out * 1.5);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0, 2, 14, 4, 0, 0, 7); c.fill();
    c.strokeStyle = '#222'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-5, -14); c.lineTo(-6 + step, 0); c.moveTo(5, -14); c.lineTo(6 - step, 0); c.stroke();
    c.fillStyle = `hsl(${p.hue},60%,55%)`; c.fillRect(-11, -40, 22, 28);
    c.fillStyle = '#e0ac69'; c.beginPath(); c.arc(0, -49, 9, 0, 7); c.fill();
    if (p.phone) { c.fillStyle = '#111'; c.fillRect(10, -54, 9, 15); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.beginPath(); c.arc(14, -62, 8, 0, 7); c.stroke(); }
    if (p.sign) { c.fillStyle = '#fff'; c.fillRect(-26, -78, 30, 20); c.fillStyle = '#d00'; c.font = '900 8px Manrope, Arial'; c.textAlign = 'center'; c.fillText('BUSTA', -11, -65); }
    c.restore();
    if (!p.out) bubble(c, x, y - 64 * k, p.txt, p.troll);
  }
  function draw(now) {
    const dt = Math.min(.033, (now - (last || now)) / 1000); last = now; const c = ctx;
    if (running) update(dt);
    c.save(); if (shake > 0) { c.translate(rand(-6, 6) * shake, rand(-6, 6) * shake); shake -= dt; }
    // Art Basel: galerie albă, tablouri pe pereți, palmieri
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f2efe9'); g.addColorStop(.5, '#e4ded4'); g.addColorStop(1, '#bfb6a6'); c.fillStyle = g; c.fillRect(-10, -10, W + 20, H + 20);
    const arts = ['#ff2fa8', '#ffd36b', '#00b3ff', '#7dff9a']; for (let i = 0; i < 4; i++) { const x = W * (.08 + i * .24); c.fillStyle = '#222'; c.fillRect(x - 2, 18, W * .17 + 4, 54); c.fillStyle = arts[i]; c.fillRect(x, 20, W * .17, 50); c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.arc(x + W * .085, 45, 14, 0, 7); c.fill(); }
    c.fillStyle = '#222'; c.font = '700 10px Manrope, Arial'; c.textAlign = 'center'; c.fillText('ART BASEL · MIAMI BEACH', W / 2, 90);
    c.strokeStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(W * (.18 + i * .32), 100); c.lineTo(W / 2 + (W * (.18 + i * .32) - W / 2) * .45, GOAL()); c.stroke(); }
    const sorted = [...ppl].sort((a, b) => a.y - b.y); for (const p of sorted) guy(c, p, now);
    // Busta, jos
    c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(0, GOAL() + 4, W, H);
    const bh = H * .34;
    if (!A.kit.backdrop(c, who(), 'gold', W / 2 + (mad ? Math.sin(now / 25) * 5 : 0), H + bh * .25, bh, { glow: mad ? '#ff2020' : '#ffb000', pulse: mad })) { c.fillStyle = '#c98a1a'; c.beginPath(); c.arc(W / 2, H * .84, 30, 0, 7); c.fill(); }
    if (mad > 0) { c.fillStyle = `rgba(255,0,0,${mad * .15})`; c.fillRect(-10, -10, W + 20, H + 20); }
    if (running && t < 5) { c.save(); c.globalAlpha = .8; c.font = '700 13px Manrope, Arial'; c.textAlign = 'center'; c.fillStyle = '#222'; c.fillText('Citește bulele · atinge doar pe cei care zic „Tracy”', W / 2, 108); c.restore(); }
    pops.draw(c, dt); c.restore();
  }
  function loop(t) { if (!active) return; raf = requestAnimationFrame(loop); draw(t); }

  A.jocuri.pune('tracy', {
    mount(slot) {
      root = slot;
      slot.innerHTML = `${A.kit.strip('tracy')}
        <div class="hud3"><div><small>SCOR</small><b class="tr-score">0</b></div><div><small>FANI</small><b class="tr-fans">0</b></div><div><small>NERVI</small><span class="tr-mad"></span></div></div>
        <div class="tr-stage as-stage gframe"><div class="gin"><canvas class="as-cv tr-cv"></canvas></div></div>
        <p class="g-help">Atinge-i doar pe cei care-i zic „Tracy” · fanii îi lași să treacă · 3 greșeli = gata</p>`;
      const cv = $('.tr-cv', slot); kit = A.kit.canvas(cv); ctx = kit.ctx;
      cv.addEventListener('pointerdown', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); tap(e.clientX - r.left, e.clientY - r.top); });
      addEventListener('resize', () => { if (active) ({ W, H } = kit.size()); });
    },
    enter() { active = true; ({ W, H } = kit.size()); reset(); last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
      A.kit.intro(root, 'tracy', { name: 'Nu Sunt Tracy', kicker: 'ART BASEL, MIAMI', tint: 'gold', sub: 'Lumea vine spre Busta și strigă ceva. Fanii adevărați îi lași să treacă. Pe cei care-i zic „Tracy Morgan” îi oprești cu o atingere. Trei greșeli și Busta pleacă.', onStart: start }); },
    leave() { active = false; running = false; cancelAnimationFrame(raf); }
  });
})();
