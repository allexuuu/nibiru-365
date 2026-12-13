/* =====================================================================
   JOC: BANI PE FRUNTE — tribut Vali Vijelie și tradiția oricărei petreceri
   ca lumea: bancnota lipită pe fruntea cântărețului. Vali se leagănă pe
   ritm; bancnota pleacă din mâna ta drept în sus. Atingi când fruntea lui
   va fi exact deasupra mâinii. Perfect = dublu. Ratezi de 3 ori = gata.
   Cât valorează bancnota depinde de cât de tare se mișcă Vali: calm = 10,
   dansează = 50, VIJELIE = 100, mai târziu 200 și 500. Alegi tu: sigur
   sau riscant. Serie de lipite = multiplicator + ploaie de bani.
   Evenimente: frunte:end{score,stars,stuck,perfect}
   ===================================================================== */
(function () {
  const A = Arcade, { $, fmt, clamp, rand } = A.U;
  const STARS = [1500, 5000, 12000];
  // stările lui Vali: cât de repede se leagănă, cât de larg, cât valorează bancnota
  const MODES = [
    { n: 'VALI E CALM', spd: 1.0, amp: .16, d: { v: 10, c: '#e0607e', s: 'LEI' }, col: '#bff3ff' },
    { n: 'VALI DANSEAZĂ', spd: 1.45, amp: .24, d: { v: 50, c: '#e7c04f', s: 'LEI' }, col: '#ffe27a' },
    { n: 'VIJELIE!', spd: 1.95, amp: .3, d: { v: 100, c: '#5a8fd6', s: 'LEI' }, col: '#7fd0ff' },
    { n: 'VIJELIE MAXIMĂ', spd: 2.35, amp: .32, d: { v: 200, c: '#d9894a', s: 'LEI' }, col: '#ffb36b' },
    { n: 'URAGANUL VALI', spd: 2.7, amp: .34, d: { v: 500, c: '#7c8fd6', s: 'LEI' }, col: '#ff6fb5' }
  ];
  const DEDIC = ['Pentru nașul din Tulcea!', 'Pentru cei din Spania!', 'Pentru mama soacră, cu drag!', 'Pentru dușmani, să moară de ciudă!', 'Pentru frații de la Pitești!', 'Pentru cine ne iubește!', 'Pentru șefu’ de la bloc!', 'Pentru Costinești, cu respect!'];
  let root, kit, ctx, W = 0, H = 0, raf = null, active = false, running = false, last = 0;
  let ph, spd, amp, dirT, mode, streak, rainB, stuck, flying, falling, score, nStuck, nPerfect, lives, t, pops, ended, shake, beatT, beatN, glow;
  const who = () => A.kit.tribute('frunte').who;
  const den = () => MODES[mode].d;
  const cmb = () => Math.min(3, 1 + Math.floor(streak / 5) * .5);
  const SH = () => H * .62, BOT = () => H * .9;
  const head = () => { const x = W / 2 + Math.sin(ph) * amp, y = BOT() - SH() + SH() * .11 + Math.abs(Math.cos(ph)) * 6; return { x, y }; };
  const hitTime = () => (BOT() - 40 - head().y) / 900;

  function reset() { ph = 0; spd = 1; amp = W * .16; dirT = 5; mode = 0; streak = 0; rainB = []; stuck = []; flying = null; falling = []; score = 0; nStuck = 0; nPerfect = 0; lives = 3; t = 0; pops = A.kit.pops(); ended = false; shake = 0; beatT = 0; beatN = 0; glow = 0; running = false; hud(); }
  function start() { A.emit('user:gesture'); A.audio.resume(); running = true; last = 0; }
  function hud() { $('.fr-score', root).textContent = fmt(score); $('.fr-stuck', root).textContent = nStuck; $('.fr-lives', root).innerHTML = [0, 1, 2].map(i => `<i class="${i < lives ? 'on' : ''}">💵</i>`).join(''); }
  function tap() { if (!running || flying) return; flying = { x: W / 2, y: BOT() - 40, d: den(), r: 0 }; A.audio.noise(.08, .1, 3000, 0, 'highpass'); }
  function land() {
    const h = head(), dx = flying.x - h.x, tol = SH() * .1;
    if (Math.abs(dx) < tol) {
      const perfect = Math.abs(dx) < tol * .35, d = flying.d; streak++; const pts = Math.round(d.v * (perfect ? 2 : 1) * cmb());
      score += pts; nStuck++; if (perfect) nPerfect++; glow = 1;
      stuck.push({ ox: dx + rand(-6, 6), oy: rand(-6, 10), r: rand(-.5, .5), d }); if (stuck.length > 10) { const s = stuck.shift(); falling.push({ x: h.x + s.ox, y: h.y + s.oy, r: s.r, vr: rand(-4, 4), vy: 0, d: s.d }); }
      pops.add(perfect ? 'PERFECT! +' + pts : '+' + pts, h.x, h.y - 40, { size: perfect ? 34 : 26, color: perfect ? '#ffd36b' : '#fff', glow: '#ff2fa8' });
      pops.add(DEDIC[nStuck % DEDIC.length], W / 2, H * .16, { size: 16, color: '#bff3ff', glow: '#47e6ff', rot: 0, vy: -12 });
      A.audio.tone(perfect ? 1175 : 880, .14, 'triangle', .1, 1.3); A.sfx.coin(); if (perfect) A.audio.noise(.3, .1, 5000, 0, 'highpass');
      if (streak % 5 === 0) { pops.add('SERIE ' + streak + ' · ×' + cmb(), W / 2, H * .42, { size: 30, color: '#7fffd4', glow: '#00d68f', rot: 0 }); for (let k = 0; k < 18 + streak; k++) rainB.push({ x: rand(0, W), y: rand(-H * .6, -20), r: rand(0, 6), vr: rand(-4, 4), vy: rand(120, 220), d: MODES[Math.floor(rand(0, mode + 1))].d }); A.sfx.special(); }
      if (nStuck === 12) A.host.say('Fruntea lui Vali e plină! Așa se face o petrecere.', 'cheer');
    } else {
      lives--; streak = 0; shake = .4; A.sfx.bad(); falling.push({ x: flying.x, y: flying.y, r: 0, vr: rand(-6, 6), vy: -100, d: flying.d });
      pops.add(['A CĂZUT PE JOS!', 'ȚI-A LUAT-O OSPĂTARUL!', 'PE LÂNGĂ!'][lives % 3], flying.x, flying.y - 20, { size: 24, color: '#ff8a8a', glow: '#000' });
      if (lives <= 0) over();
    }
    flying = null; hud();
  }
  function over() { if (ended) return; ended = true; running = false; const stars = A.kit.stars(score, STARS);
    setTimeout(() => A.kit.finish('frunte', { th: STARS, score, stars, extra: { stuck: nStuck, perfect: nPerfect }, kick: 'S-A TERMINAT PETRECEREA', title: stars === 3 ? 'Nașul petrecerii!' : stars ? 'Frunte bogată!' : 'Fruntea a rămas goală', stats: [['BANCNOTE LIPITE', nStuck], ['PERFECTE', nPerfect]], again: () => { reset(); start(); } }), 800); }

  function update(dt) {
    t += dt;
    // schimbă starea la câteva secunde; trecerea e lină (fără smucituri)
    dirT -= dt; if (dirT <= 0) {
      const top = Math.min(MODES.length - 1, 1 + Math.floor(t / 18)), opts = [];
      for (let i = 0; i <= top; i++) if (i !== mode) opts.push(i);
      mode = opts[Math.floor(Math.random() * opts.length)]; dirT = rand(4.5, 7);
      pops.add(MODES[mode].n + ' · ' + MODES[mode].d.v + ' LEI', W / 2, H * .1, { size: mode >= 2 ? 30 : 24, color: MODES[mode].col, glow: '#000', rot: 0, vy: -8 });
      if (mode >= 2) { shake = .25; A.audio.tone(220, .3, 'sawtooth', .05, 2); }
    }
    const M = MODES[mode], k = Math.min(1, dt * 1.2); spd += (M.spd - spd) * k; amp += (W * M.amp - amp) * k; ph += spd * dt;
    rainB = rainB.filter(b => { b.y += b.vy * dt; b.r += b.vr * dt; b.x += Math.sin(b.r) * 20 * dt; return b.y < H + 30; });
    if (flying) { flying.y -= 900 * dt; flying.r += dt * 4; if (flying.y <= head().y) { flying.y = head().y; land(); } }
    for (const f of [...falling]) { f.vy += 900 * dt; f.y += f.vy * dt; f.r += f.vr * dt; if (f.y > H + 40) falling.splice(falling.indexOf(f), 1); }
    glow = Math.max(0, glow - dt * 2);
    beatT -= dt; if (beatT <= 0) { beatT += .2; beatN++; const b = beatN % 8; if (b === 0 || b === 3) A.audio.tone(80, .2, 'sine', .3, .5); if (b === 2 || b === 5 || b === 6) A.audio.noise(.05, .1, 3000); if (b === 4) A.audio.noise(.08, .14, 1400); if (b % 4 === 0) { const sc = [293.66, 311.13, 369.99, 392, 440]; A.audio.tone(sc[Math.floor(rand(0, 5))] * 2, .18, 'square', .02, 1); } }
  }
  function drawBill(c, x, y, r, d, s = 1) {
    c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); c.fillStyle = d.c; c.fillRect(-26, -12, 52, 24); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1; c.strokeRect(-23, -9, 46, 18);
    c.fillStyle = '#fff'; c.font = '700 13px Antonio, Impact'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(d.v + (d.eur ? '€' : ''), 8, 1); c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.arc(-13, 0, 6, 0, 7); c.fill(); c.restore();
  }
  function draw(now) {
    const dt = Math.min(.033, (now - (last || now)) / 1000); last = now; const c = ctx;
    if (running) update(dt);
    c.save(); if (shake > 0) { c.translate(rand(-5, 5) * shake, rand(-5, 5) * shake); shake -= dt; }
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#03141f'); g.addColorStop(1, '#0d2c45'); c.fillStyle = g; c.fillRect(-10, -10, W + 20, H + 20);
    const rg = c.createRadialGradient(W / 2, H * .55, 10, W / 2, H * .55, H * .7); rg.addColorStop(0, `rgba(${mode >= 2 ? '255,90,170' : '60,170,255'},.28)`); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) { const x = W * (i + .5) / 4, a = Math.sin(now / (1100 - mode * 150) + i * 1.7) * .55; c.save(); c.translate(x, 0); c.rotate(a); const lg = c.createLinearGradient(0, 0, 0, H * .85); lg.addColorStop(0, `hsla(${(i * 90 + now / 20) % 360},90%,65%,.22)`); lg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = lg; c.beginPath(); c.moveTo(-5, 0); c.lineTo(5, 0); c.lineTo(65, H * .85); c.lineTo(-65, H * .85); c.fill(); c.restore(); }
    for (let i = 0; i < 9; i++) { const x = W * (i + .5) / 9; c.fillStyle = `hsla(${(i * 40 + now / 15) % 360},90%,60%,.45)`; c.beginPath(); c.arc(x, 12 + (i % 2) * 6, 4, 0, 7); c.fill(); }
    // Vali, legănându-se
    const h = head(), bx = h.x;
    const im = A.kit.sprite(who());
    if (im && im.complete && im.naturalWidth) { const s = SH() * (1 + glow * .03), w = s * im.naturalWidth / im.naturalHeight; c.save(); c.shadowColor = mode >= 2 ? MODES[mode].col : '#47e6ff'; c.shadowBlur = 22 + glow * 30; c.drawImage(im, bx - w / 2 - w * .045, BOT() + 4 - s, w, s); c.restore(); }
    else { c.fillStyle = '#2a4a6a'; c.beginPath(); c.arc(bx, h.y + 30, 34, 0, 7); c.fill(); c.fillRect(bx - 46, h.y + 60, 92, SH() * .7); }
    // ținta pe frunte
    c.save(); c.strokeStyle = 'rgba(255,211,107,.6)'; c.setLineDash([3, 4]); c.beginPath(); c.arc(h.x, h.y, SH() * .1, 0, 7); c.stroke(); c.restore();
    for (const s of stuck) drawBill(c, h.x + s.ox, h.y + s.oy, s.r, s.d, .8);
    for (const f of falling) drawBill(c, f.x, f.y, f.r, f.d, .8);
    for (const b of rainB) drawBill(c, b.x, b.y, b.r, b.d, .7);
    // starea lui Vali + valoarea bancnotei, mereu la vedere
    if (running) { const M = MODES[mode]; c.save(); c.textAlign = 'left'; c.textBaseline = 'top'; c.font = '800 11px Manrope, Arial'; c.fillStyle = 'rgba(255,255,255,.6)'; c.fillText(M.n, 12, 12); c.font = '700 26px Antonio, Impact'; c.fillStyle = M.col; c.shadowColor = M.col; c.shadowBlur = 12; c.fillText(M.d.v + ' LEI', 12, 26);
      if (streak >= 2) { c.textAlign = 'right'; c.font = '700 22px Antonio, Impact'; c.fillStyle = '#7fffd4'; c.shadowColor = '#00d68f'; c.fillText('SERIE ' + streak + (cmb() > 1 ? ' ×' + cmb() : ''), W - 12, 14); }
      c.restore(); for (let i = 0; i < mode * 3; i++) { c.strokeStyle = 'rgba(255,255,255,.12)'; const y = (now / 3 + i * 97) % H; c.beginPath(); c.moveTo(0, y); c.lineTo(W * .15, y); c.moveTo(W, y + 40); c.lineTo(W * .85, y + 40); c.stroke(); } }
    // podeaua + mâna ta cu bancnota
    c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(0, BOT(), W, H - BOT());
    c.save(); c.strokeStyle = 'rgba(255,255,255,.15)'; c.setLineDash([4, 6]); c.beginPath(); c.moveTo(W / 2, BOT() - 40); c.lineTo(W / 2, h.y); c.stroke(); c.restore();
    c.fillStyle = '#f0c8a0'; c.beginPath(); c.ellipse(W / 2, BOT() - 14, 18, 13, 0, 0, 7); c.fill(); c.fillRect(W / 2 - 9, BOT() - 6, 18, H);
    if (flying) drawBill(c, flying.x, flying.y, flying.r, flying.d, .9); else if (running) drawBill(c, W / 2, BOT() - 40, Math.sin(now / 200) * .1, den(), .9);
    if (running && t < 4) { c.save(); c.globalAlpha = .8; c.font = '700 13px Manrope, Arial'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText('Atinge când fruntea vine deasupra mâinii', W / 2, H * .3); c.fillText('Când Vali e VIJELIE, bancnota valorează mai mult', W / 2, H * .3 + 18); c.restore(); }
    pops.draw(c, dt); c.restore();
  }
  function loop(t) { if (!active) return; raf = requestAnimationFrame(loop); draw(t); }

  A.jocuri.pune('frunte', {
    mount(slot) {
      root = slot;
      slot.innerHTML = `${A.kit.strip('frunte')}
        <div class="hud3"><div><small>SCOR</small><b class="fr-score">0</b></div><div><small>LIPITE</small><b class="fr-stuck">0</b></div><div><small>BANCNOTE</small><span class="fr-lives"></span></div></div>
        <div class="fr-stage as-stage gframe"><div class="gin"><canvas class="as-cv fr-cv"></canvas></div></div>
        <p class="g-help">Bancnota pleacă drept în sus · atinge când fruntea vine deasupra mâinii · centrul = dublu · când Vali se agită, bancnota valorează mai mult</p>`;
      const cv = $('.fr-cv', slot); kit = A.kit.canvas(cv); ctx = kit.ctx;
      cv.addEventListener('pointerdown', e => { e.preventDefault(); tap(); });
      addEventListener('keydown', e => { if (active && e.code === 'Space') { e.preventDefault(); tap(); } });
      addEventListener('resize', () => { if (active) ({ W, H } = kit.size()); });
    },
    enter() { active = true; ({ W, H } = kit.size()); reset(); last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
      A.kit.intro(root, 'frunte', { name: 'Bani pe Frunte', kicker: 'CA LA ORICE PETRECERE', tint: 'cyan', sub: 'Vali se leagănă pe ritm. Atinge când fruntea lui ajunge deasupra mâinii tale. Fix pe centru primești dublu, iar după 5 la rând plouă cu bani. Trei bancnote pe jos și gata.', onStart: start }); },
    leave() { active = false; running = false; cancelAnimationFrame(raf); }
  });
})();
