/* =====================================================================
   JOC: BUZUNARUL — tribut Adrian Minune (clipul viral cu copilul care îi
   ia bani din buzunar în timp ce cântă la petrecere; replica lui: „copilul
   a nimerit buzunarul greșit"). Ții apăsat = scoți bancnota. Când Minune
   se oprește din cântat și se întoarce, dai drumul. Dacă te prinde cu
   mâna în buzunar, pierzi o viață. 3 vieți, 60 de secunde.
   Evenimente: buzunar:end{score,stars,bills,caught}
   ===================================================================== */
(function () {
  const A = Arcade, { $, fmt, clamp, rand } = A.U;
  const LEN = 60, STARS = [1500, 4000, 8000], VALS = [10, 50, 100, 200, 500];
  const HIJAZ = [293.66, 311.13, 369.99, 392, 440, 466.16, 523.25, 587.33];
  const DEDIC = ['Dedicație de 1 leu de la nașul 😂', 'Pentru verișorii din Italia!', 'Pentru fratele meu de la Craiova!', 'Pentru cei care ne invidiază!', 'Pentru mireasă, cu respect!'];
  let root, kit, ctx, W = 0, H = 0, raf = null, active = false, running = false, last = 0;
  let holding, pull, score, bills, lives, caught, t, mode, modeT, fake, pops, ended, shake, noteT, noteI, handX, flashR;
  const who = () => A.kit.tribute('buzunar').who;
  const val = () => VALS[Math.min(VALS.length - 1, Math.floor(bills / 5))];

  function reset() { holding = false; pull = 0; score = 0; bills = 0; lives = 3; caught = 0; t = 0; mode = 'sing'; modeT = 2.5; fake = false; pops = A.kit.pops(); ended = false; shake = 0; noteT = 0; noteI = 0; handX = 0; flashR = 0; running = false; hud(); }
  function start() { A.emit('user:gesture'); A.audio.resume(); running = true; last = 0; }
  function hud() { $('.bz-score', root).textContent = fmt(score) + ' lei'; $('.bz-time', root).textContent = Math.max(0, Math.ceil(LEN - t)) + 's'; $('.bz-lives', root).innerHTML = [0, 1, 2].map(i => `<i class="${i < lives ? 'on' : ''}">🤚</i>`).join(''); }
  function setMode(m) {
    mode = m;
    if (m === 'sing') modeT = rand(1.1, 3.4) * clamp(1.1 - t / 120, .6, 1.1);
    if (m === 'warn') { modeT = clamp(.55 - t / 200, .3, .55); fake = t > 12 && Math.random() < .3; A.audio.tone(HIJAZ[4], modeT + .3, 'sawtooth', .05, 1.02); A.audio.tone(HIJAZ[4] * 2, modeT + .3, 'sine', .03, 1.02); }
    if (m === 'look') { modeT = rand(.9, 1.6); A.audio.tone(200, .08, 'square', .04); }
  }
  function grab() {
    bills++; const v = val(); score += v; pull = 0;
    pops.add('+' + v + ' LEI', W * .32, H * .62, { size: 30, color: '#9dff9d', glow: '#00c853' }); A.sfx.coin(1);
    if (bills % 5 === 0 && bills / 5 < VALS.length) { pops.add('ACUM SCOȚI DE ' + val() + '!', W / 2, H * .5, { size: 26, color: '#ffd36b', glow: '#ff7a00', rot: 0 }); }
    if (Math.random() < .25) pops.add(DEDIC[Math.floor(rand(0, DEDIC.length))], W / 2, H * .12, { size: 16, color: '#fff', glow: '#ff2fa8', rot: 0, vy: -10 });
    hud();
  }
  function busted() {
    lives--; caught++; holding = false; pull = 0; shake = .6; flashR = 1; A.sfx.bad(); A.audio.tone(150, .5, 'sawtooth', .08, .6);
    pops.add('AI NIMERIT BUZUNARUL GREȘIT!', W / 2, H * .42, { size: 24, color: '#ff8a8a', glow: '#000', rot: 0, vy: -20 });
    if (lives <= 0) over(); else setMode('sing'); hud();
  }
  function over() { if (ended) return; ended = true; running = false; const stars = A.kit.stars(score, STARS);
    if (lives <= 0) A.host.say('Te-a prins de trei ori. Data viitoare, mai ușor cu buzunarul!', 'sad');
    setTimeout(() => A.kit.finish('buzunar', { th: STARS, score, stars, extra: { bills, caught }, kick: lives <= 0 ? 'TE-A PRINS' : 'S-A TERMINAT CÂNTAREA', title: stars === 3 ? 'Mâini de aur!' : stars ? 'Petrecere reușită!' : 'Doar 1 leu…', stats: [['LEI LUAȚI', fmt(score)], ['BANCNOTE', bills]], again: () => { reset(); start(); } }), 800); }

  function update(dt) {
    t += dt; if (t >= LEN) over();
    modeT -= dt; if (modeT <= 0) { if (mode === 'sing') setMode('warn'); else if (mode === 'warn') { if (fake) { setMode('sing'); pops.add('ooof…', W * .72, H * .1, { size: 18, color: '#ffd6ec', glow: '#ff2fa8' }); } else setMode('look'); } else setMode('sing'); }
    if (holding) { if (mode === 'look') return busted(); pull += dt / clamp(.85 - bills * .005, .55, .85); if (pull >= 1) grab(); }
    else pull = Math.max(0, pull - dt * .6);
    handX += ((holding ? 1 : 0) - handX) * Math.min(1, dt * 10); flashR = Math.max(0, flashR - dt * 1.5);
    if (mode === 'sing') { noteT -= dt; if (noteT <= 0) { noteT = .24; noteI = (noteI + [1, 1, -1, 2, -2, 1][Math.floor(rand(0, 6))] + 8) % 8; A.audio.tone(HIJAZ[noteI], .26, 'sawtooth', .035, 1.005); A.audio.tone(HIJAZ[noteI] / 2, .22, 'triangle', .03); if (Math.random() < .5) A.audio.noise(.05, .08, 2400); } }
    if (Math.floor(t * 4) !== Math.floor((t - dt) * 4)) hud();
  }
  function bill(c, x, y, r, s, v) {
    c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); c.fillStyle = v >= 500 ? '#7c8fd6' : v >= 200 ? '#d9894a' : v >= 100 ? '#5a8fd6' : v >= 50 ? '#e7c04f' : '#e0607e'; c.fillRect(-34, -16, 68, 32); c.strokeStyle = 'rgba(255,255,255,.7)'; c.strokeRect(-31, -13, 62, 26);
    c.fillStyle = '#fff'; c.font = '700 16px Antonio, Impact'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(v, 12, 1); c.beginPath(); c.arc(-16, 0, 8, 0, 7); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill(); c.restore();
  }
  function draw(now) {
    const dt = Math.min(.033, (now - (last || now)) / 1000); last = now; const c = ctx;
    if (running) update(dt);
    c.save(); if (shake > 0) { c.translate(rand(-6, 6) * shake, rand(-6, 6) * shake); shake -= dt; }
    // sala de nuntă
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a0820'); g.addColorStop(1, '#4b1530'); c.fillStyle = g; c.fillRect(-10, -10, W + 20, H + 20);
    for (let i = 0; i < 7; i++) { const x = W * (i + .5) / 7; c.fillStyle = `hsla(${(i * 50 + now / 20) % 360},90%,60%,.5)`; c.beginPath(); c.arc(x, 14, 5, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(W * (.2 + i * .3), H * .5, 40, 10, 0, 0, 7); c.fill(); }
    // Minune: cântă cu spatele la buzunar sau se întoarce spre tine
    const look = mode === 'look', warn = mode === 'warn';
    A.kit.backdrop(c, who(), 'pink', W * .66 + (warn ? Math.sin(now / 30) * 3 : 0), H * .58, H * .55, { glow: look ? '#ff2020' : '#ff2fa8', flip: look, alpha: .95, pulse: look ? .6 : 0 });
    if (mode === 'sing') { c.fillStyle = 'rgba(255,214,236,.9)'; c.font = '20px serif'; for (let k = 0; k < 3; k++) c.fillText('♪', W * .78 + k * 18 + Math.sin(now / 300 + k) * 6, H * .08 + k * 12 - ((now / 20 + k * 30) % 30)); }
    // indicatorul: ochiul
    c.save(); c.translate(W * .14, H * .1); c.fillStyle = look ? '#ff2a2a' : warn ? '#ffb020' : 'rgba(255,255,255,.2)'; c.beginPath(); c.ellipse(0, 0, 30, 16, 0, 0, 7); c.fill(); c.fillStyle = '#000'; c.beginPath(); c.arc(look ? 6 : 0, 0, look ? 9 : 6, 0, 7); c.fill(); if (!look && !warn) { c.strokeStyle = '#000'; c.lineWidth = 3; c.beginPath(); c.moveTo(-30, 0); c.lineTo(30, 0); c.stroke(); } c.restore();
    c.font = '800 11px Manrope, Arial'; c.textAlign = 'center'; c.fillStyle = look ? '#ff6b6b' : warn ? '#ffd36b' : '#bbb'; c.fillText(look ? 'SE UITĂ! DĂ DRUMUL!' : warn ? 'OOOF… SE ÎNTOARCE?' : 'CÂNTĂ. SCOATE BANII!', W * .14 + 30, H * .1 + 32);
    // buzunarul, de aproape: costumul alb
    const px = W * .08, py = H * .6, pw = W * .5, ph = H * .36;
    c.fillStyle = '#f4f1ea'; c.fillRect(px, py, pw, ph); c.strokeStyle = 'rgba(0,0,0,.08)'; for (let k = 0; k < pw; k += 10) { c.beginPath(); c.moveTo(px + k, py); c.lineTo(px + k, py + ph); c.stroke(); }
    c.fillStyle = '#d8d2c4'; c.beginPath(); c.moveTo(px + pw * .15, py + ph * .25); c.quadraticCurveTo(px + pw * .5, py + ph * .38, px + pw * .85, py + ph * .25); c.lineTo(px + pw * .85, py + ph * .3); c.quadraticCurveTo(px + pw * .5, py + ph * .44, px + pw * .15, py + ph * .3); c.fill();
    // bancnotele care ies din buzunar
    for (let k = 3; k >= 1; k--) bill(c, px + pw * (.3 + k * .12), py + ph * .22 - k * 3, -.25 + k * .1, .7, val());
    bill(c, px + pw * .45, py + ph * .2 - pull * ph * .55, -.15 + pull * .2, .9, val());
    // mâna copilului
    const hx = px + pw * .45, hy = py + ph * .25 - pull * ph * .55 + (1 - handX) * ph * .7;
    c.strokeStyle = '#f0c8a0'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(px - 10, H + 10); c.quadraticCurveTo(px + 20, hy + 60, hx - 4, hy + 6); c.stroke();
    c.fillStyle = '#f0c8a0'; c.beginPath(); c.ellipse(hx, hy, 14, 11, -.4, 0, 7); c.fill();
    // bara de progres a bancnotei
    c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(px, py - 14, pw, 6); c.fillStyle = '#9dff9d'; c.fillRect(px, py - 14, pw * clamp(pull, 0, 1), 6);
    const left = clamp(1 - t / LEN, 0, 1); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(W * .62, H * .96, W * .34, 5); c.fillStyle = '#ffd36b'; c.fillRect(W * .62, H * .96, W * .34 * left, 5);
    if (flashR > 0) { c.fillStyle = `rgba(255,0,0,${flashR * .3})`; c.fillRect(-10, -10, W + 20, H + 20); }
    if (running && t < 4) { c.save(); c.globalAlpha = .8; c.font = '700 13px Manrope, Arial'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('Ține apăsat ca să scoți bancnota', W / 2, H * .55); c.restore(); }
    pops.draw(c, dt); c.restore();
  }
  function loop(t) { if (!active) return; raf = requestAnimationFrame(loop); draw(t); }

  A.jocuri.pune('buzunar', {
    mount(slot) {
      root = slot;
      slot.innerHTML = `${A.kit.strip('buzunar')}
        <div class="hud3"><div><small>LUAT</small><b class="bz-score">0 lei</b></div><div><small>ȘANSE</small><span class="bz-lives"></span></div><div><small>TIMP</small><b class="bz-time">60s</b></div></div>
        <div class="bz-stage as-stage gframe"><div class="gin"><canvas class="as-cv bz-cv" style="touch-action:none"></canvas></div></div>
        <p class="g-help">Ține apăsat oriunde = scoți bancnota · când ochiul se face roșu, dă drumul</p>`;
      const cv = $('.bz-cv', slot); kit = A.kit.canvas(cv); ctx = kit.ctx;
      cv.addEventListener('pointerdown', e => { e.preventDefault(); if (running) holding = true; });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => cv.addEventListener(ev, () => { holding = false; }));
      addEventListener('keydown', e => { if (active && e.code === 'Space') { e.preventDefault(); if (running) holding = true; } });
      addEventListener('keyup', e => { if (e.code === 'Space') holding = false; });
      addEventListener('resize', () => { if (active) ({ W, H } = kit.size()); });
    },
    enter() { active = true; ({ W, H } = kit.size()); reset(); last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
      A.kit.intro(root, 'buzunar', { name: 'Buzunarul', kicker: 'CLIPUL VIRAL, ACUM JOC', tint: 'pink', sub: 'Ești copilul de la petrecere. Ține apăsat ca să scoți bancnota din buzunar cât timp Minune cântă. Când ține un „ooof” lung, se poate întoarce: dă drumul înainte să te vadă.', onStart: start }); },
    leave() { active = false; running = false; holding = false; cancelAnimationFrame(raf); }
  });
})();
