/* =====================================================================
   JOC: MAKE IT RAIN — tribut Selly. Tragi în sus teancul și
   arunci bani; cu banii aruncați cumperi bancnote mai mari (1 → 500 lei,
   pe fiecare e Selly la altă vârstă), teancuri mai groase, un bodyguard
   care aruncă singur și afaceri care fac bani și când nu ești în joc.
   Progresul rămâne salvat. Evenimente aleatorii, fără să se repete la rând:
   bancnota de aur (×7), live viral, control ANAF, colet surpriză, inimi
   pe live, factura la curent.
   PLOAIA DE BANI = 30 de secunde în care tot ce arunci intră în scor.
   Evenimente: rain:end{score,stars,throws,maxDen,maxCombo}
   ===================================================================== */
(function () {
  const A = Arcade, { $, fmt, clamp, rand } = A.U;
  const RUSH = 30, STARS = [5000, 100000, 1000000], KEY = 'rain_save';
  const DENS = [
    { v: 1, cost: 0, col: ['#3f8f5a', '#a9e0b0'], cap: 'Primul vlog · 11 ani' },
    { v: 5, cost: 60, col: ['#6a4fb4', '#cdbaf5'], cap: '„La mulți ani, Selly!” · 12 ani' },
    { v: 10, cost: 500, col: ['#c23e63', '#ffc1d2'], cap: '2 ani de vlog · 13 ani' },
    { v: 50, cost: 4000, col: ['#b98b17', '#ffe7a0'], cap: 'Era 5GANG · 16 ani' },
    { v: 100, cost: 30000, col: ['#2f68b8', '#b9d6ff'], cap: 'Majoratul · 18 ani' },
    { v: 200, cost: 220000, col: ['#b0582a', '#ffd0a8'], cap: 'Primul milion' },
    { v: 500, cost: 1500000, col: ['#4d5a9e', '#d6dcff'], cap: 'CEO BEACH, PLEASE!' }
  ];
  const BIZ = [
    { id: 'vlog', ico: '🎥', name: 'Vlog nou', line: 'vizionări care vin singure', cost: 30, inc: .4 },
    { id: 'merch', ico: '👕', name: 'Merch', line: 'hanorace vândute în 4 minute', cost: 250, inc: 3 },
    { id: 'colab', ico: '🤝', name: 'Colaborări 5GANG', line: 'piese împreună și reclame', cost: 2000, inc: 18 },
    { id: 'tabara', ico: '🏕️', name: 'Tabăra', line: 'o vară întreagă de conținut', cost: 16000, inc: 110 },
    { id: 'beach', ico: '🏖️', name: 'Beach, Please!', line: 'festivalul de pe plajă', cost: 130000, inc: 700 },
    { id: 'nibiru', ico: '🪐', name: 'NIBIRU', line: 'festivalul care aterizează din spațiu', cost: 1100000, inc: 4500 },
    { id: 'imperiu', ico: '🏙️', name: 'Imperiul', line: 'agenție, casă de discuri, imobiliare', cost: 1e7, inc: 30000 }
  ];
  const MS = [10, 25, 50, 100, 150, 200, 300, 400];
  const LIFE = [[1e3, 20], [1e4, 40], [1e5, 60], [1e6, 100], [1e7, 150], [1e8, 200], [1e9, 300], [1e10, 500], [1e11, 750], [1e12, 1000]];
  const WAD_MAX = 15, AUTO_MAX = 20;
  const BW = 300, BH = 140;
  let root, kit, ctx, W = 0, H = 0, raf = null, active = false, last = 0, saveT = 0, hudT = 0;
  let flying = [], pile = [], pops, deck = [false, false, false], swipes = {}, flash = 0, shake = 0, bills = {};
  let combo = 0, comboT = 0, clock = 0, fx = {}, evs = [], evT = 6, lastEv = '', autoAcc = 0, offline = null;
  let rush = null, beatT = 0, beatN = 0, tab = 'bani', qty = 1, armed = 0, bgCv = null, bgKey = '', selCv = null;

  const fresh = () => ({ cash: 0, life: 0, all: 0, den: 0, wad: 1, auto: 0, biz: {}, fans: 0, ms: 0, t: Date.now(), seen: false });
  let S = Object.assign(fresh(), A.store.get(KEY, {}));
  const save = () => { S.t = Date.now(); A.store.set(KEY, S); };

  const who = () => A.kit.tribute('rain').who || '';
  const bank = () => who() ? 'BANCA NAȚIONALĂ A LUI ' + who().toUpperCase() : 'BANCA NIBIRU';
  const face = v => A.media.get('bill:' + v);
  const lei = v => v === 1 ? 'leu' : 'lei';
  function big(n) {
    n = Math.max(0, n);
    if (n < 10 && n % 1) return n.toFixed(1).replace('.', ',');
    if (n < 1e4) return fmt(n);
    const U = [[1e12, 'T'], [1e9, 'MLD'], [1e6, 'M'], [1e3, 'K']];
    for (const [d, s] of U) if (n >= d) { const v = n / d; return (v >= 100 ? Math.floor(v) : v.toFixed(v >= 10 ? 1 : 2)).toString().replace('.', ',') + s; }
    return fmt(n);
  }

  /* ---------- economie ---------- */
  const on = k => (fx[k] || 0) > 0;
  const fanK = () => 1 + S.fans * .02;
  const owned = b => S.biz[b.id] || 0;
  const bizMult = b => 2 ** MS.filter(m => owned(b) >= m).length;
  const nextMs = b => MS.find(m => owned(b) < m);
  const baseSec = () => BIZ.reduce((s, b) => s + b.inc * owned(b) * bizMult(b), 0) * fanK();
  const perSec = () => baseSec() * (on('viral') ? 5 : 1);
  const wadN = () => S.wad * (on('wad2') ? 2 : 1);
  const perSwipe = () => DENS[S.den].v * wadN() * fanK() * (on('gold') ? 7 : 1) * (on('viral') ? 2 : 1);
  const autoRate = () => S.auto * .5;
  const costBiz = (b, k) => Math.ceil(b.cost * 1.15 ** owned(b) * (1.15 ** k - 1) / .15);
  const maxBiz = b => Math.max(0, Math.floor(Math.log(S.cash * .15 / (b.cost * 1.15 ** owned(b)) + 1) / Math.log(1.15)));
  const qtyFor = b => qty === 'max' ? Math.max(1, maxBiz(b)) : qty;
  const costWad = () => Math.ceil(80 * 2.3 ** (S.wad - 1));
  const costAuto = () => Math.ceil(250 * 1.8 ** S.auto);
  const fansGain = () => Math.max(0, Math.floor(10 * Math.sqrt(S.all / 1e6)) - S.fans);
  const visibleBiz = () => BIZ.filter((b, i) => i === 0 || owned(b) > 0 || owned(BIZ[i - 1]) > 0 || S.cash >= b.cost * .4);

  function earn(v, active) {
    S.cash += v; S.life += v; S.all += v; if (active && rush) rush.score += v;
    while (S.ms < LIFE.length && S.all >= LIFE[S.ms][0]) {
      const [m, sd] = LIFE[S.ms++]; A.wallet.add(sd);
      pops.add('+' + sd + ' Stardust', W / 2, H * .2, { size: 30, color: '#ffe27a', glow: '#ff2fa8', rot: 0, vy: -20 });
      A.host.say(`Ai aruncat în total peste ${big(m)} lei! Primești ${sd} Stardust.`, 'cheer'); A.sfx.win();
    }
  }

  /* ---------- bancnotele (parodie, desenate în cod; portretul e poza) ---------- */
  function billCanvas(i) {
    const d = DENS[i], key = i + '|' + (face(d.v) || '') + '|' + bank();
    if (bills[i] && bills[i].key === key && bills[i].ready) return bills[i].cv;
    if (!bills[i] || bills[i].key !== key) {
      const cv = document.createElement('canvas'); cv.width = BW * 2; cv.height = BH * 2;
      bills[i] = { key, cv, ready: false };
      const src = face(d.v);
      if (src) { const im = new Image(); im.onload = () => { paint(cv, d, im); bills[i].ready = true; }; im.onerror = () => { paint(cv, d, null); bills[i].ready = true; }; im.src = src; paint(cv, d, null); }
      else { paint(cv, d, null); bills[i].ready = true; }
    }
    return bills[i].cv;
  }
  function paint(cv, d, im) {
    const c = cv.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, BW, BH);
    const [dk, lt] = d.col, r = 10;
    const rr = (x, y, w, h, rad) => { c.beginPath(); c.moveTo(x + rad, y); c.arcTo(x + w, y, x + w, y + h, rad); c.arcTo(x + w, y + h, x, y + h, rad); c.arcTo(x, y + h, x, y, rad); c.arcTo(x, y, x + w, y, rad); c.closePath(); };
    const g = c.createLinearGradient(0, 0, BW, BH); g.addColorStop(0, lt); g.addColorStop(.55, dk); g.addColorStop(1, lt);
    rr(1, 1, BW - 2, BH - 2, r); c.fillStyle = g; c.fill();
    c.save(); rr(1, 1, BW - 2, BH - 2, r); c.clip();
    // ghioșuri (liniile fine de pe bancnote)
    c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = .7;
    for (let k = 0; k < 14; k++) { c.beginPath(); for (let x = 0; x <= BW; x += 4) { const y = BH / 2 + Math.sin(x / 18 + k * .5) * (30 + k * 3) * Math.cos(x / 60 + k); x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
    c.fillStyle = 'rgba(0,0,0,.08)'; for (let k = 0; k < 40; k++) c.fillRect(rand(0, BW), rand(0, BH), 1, 1);
    // stea filigran
    c.globalAlpha = .18; c.fillStyle = '#fff'; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, rad = k % 2 ? 14 : 34; c.lineTo(230 + Math.cos(a) * rad, 78 + Math.sin(a) * rad); } c.fill(); c.globalAlpha = 1;
    // portretul
    const px = 74, py = 72, rx = 50, ry = 58;
    c.save(); c.beginPath(); c.ellipse(px, py, rx, ry, 0, 0, 7); c.clip();
    if (im) { const s = Math.max(rx * 2 / im.width, ry * 2 / im.height); c.drawImage(im, px - im.width * s / 2, py - im.height * s / 2, im.width * s, im.height * s);
      c.globalCompositeOperation = 'color'; c.fillStyle = dk; c.globalAlpha = .55; c.fillRect(px - rx, py - ry, rx * 2, ry * 2); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    else { c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(px - rx, py - ry, rx * 2, ry * 2); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.arc(px, py - 14, 22, 0, 7); c.fill(); c.beginPath(); c.ellipse(px, py + 50, 40, 34, 0, 0, 7); c.fill(); }
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.beginPath(); c.ellipse(px, py, rx, ry, 0, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; c.beginPath(); c.ellipse(px, py, rx + 4, ry + 4, 0, 0, 7); c.stroke();
    // texte
    c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 3; c.textBaseline = 'top';
    c.font = '700 8.5px Manrope, Arial, sans-serif'; c.textAlign = 'left'; c.fillText(bank(), 136, 12);
    c.font = '700 54px Antonio, Impact, sans-serif'; c.textAlign = 'right'; c.fillText(String(d.v), BW - 16, 30);
    c.font = '700 15px Manrope, Arial, sans-serif'; c.fillText(d.v === 1 ? 'LEU' : 'LEI', BW - 18, 92);
    c.font = '700 22px Antonio, Impact, sans-serif'; c.textAlign = 'left'; c.fillText(String(d.v), 10, 8);
    c.font = '600 8px Manrope, Arial, sans-serif'; c.globalAlpha = .85; c.fillText(d.cap.toUpperCase(), 136, BH - 22);
    c.font = '700 8px monospace'; c.fillText('SL ' + String(d.v * 7919 % 999983).padStart(6, '0'), 136, 26); c.globalAlpha = 1; c.shadowBlur = 0;
    c.restore();
    rr(4, 4, BW - 8, BH - 8, r - 3); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.5; c.stroke();
  }
  function invoice() {
    if (bills.inv) return bills.inv;
    const cv = document.createElement('canvas'); cv.width = BW * 2; cv.height = BH * 2; const c = cv.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0);
    c.fillStyle = '#f7f5ef'; c.fillRect(0, 0, BW, BH); c.fillStyle = '#e8231e'; c.fillRect(0, 0, BW, 26);
    c.fillStyle = '#fff'; c.font = '700 17px Antonio, Impact, sans-serif'; c.textBaseline = 'middle'; c.fillText('FACTURĂ LA CURENT', 12, 13);
    c.fillStyle = '#333'; c.font = '600 10px Manrope, Arial, sans-serif'; c.fillText('Total de plată:', 12, 48); c.fillText('Scadentă: IERI', 12, 66); c.fillText('Penalități: DA', 12, 84);
    c.fillStyle = '#e8231e'; c.font = '700 34px Antonio, Impact, sans-serif'; c.textAlign = 'right'; c.fillText('4.870 LEI', BW - 12, 62);
    c.fillStyle = '#999'; for (let k = 0; k < 8; k++) c.fillRect(12 + k * 34, 108, 26, 2);
    c.save(); c.translate(BW - 70, 104); c.rotate(-.2); c.strokeStyle = '#e8231e'; c.lineWidth = 2; c.strokeRect(-46, -14, 92, 28); c.fillStyle = '#e8231e'; c.textAlign = 'center'; c.font = '700 15px Antonio, Impact, sans-serif'; c.fillText('NEPLĂTITĂ', 0, 1); c.restore();
    return (bills.inv = cv);
  }

  /* ---------- aruncatul ---------- */
  function throwBill(vx, vy, x) {
    const isInv = deck[0]; deck.shift(); deck.push(false);
    if (isInv) {
      combo = 0; shake = .5; A.sfx.bad(); A.audio.tone(140, .4, 'sawtooth', .07, .5);
      flying.push({ inv: true, x, y: H * .8, vx: vx * .6, vy: vy * .9, r: 0, vr: rand(-6, 6), ph: 0, vph: rand(8, 12) });
      if (rush) { rush.pen += 3; pops.add('AI ARUNCAT FACTURA! −3s', W / 2, H * .45, { size: 28, color: '#ff5a5a', glow: '#000', rot: 0 }); }
      else { const lose = Math.min(S.cash, Math.max(perSec() * 30, perSwipe() * 15)); S.cash -= lose; pops.add('FACTURA PLĂTITĂ: −' + big(lose), W / 2, H * .45, { size: 26, color: '#ff5a5a', glow: '#000', rot: 0 }); }
      return;
    }
    combo = clock - comboT < .45 ? combo + 1 : 1; comboT = clock;
    const mult = combo >= 25 ? 3 : combo >= 10 ? 2 : 1, v = perSwipe() * mult;
    if (rush) { rush.throws++; rush.maxCombo = Math.max(rush.maxCombo, combo); }
    earn(v, true);
    const n = Math.min(wadN(), 5), gold = on('gold');
    for (let k = 0; k < n; k++) flying.push({ i: S.den, gold, x: clamp(x + (k - (n - 1) / 2) * 16, 30, W - 30), y: H * .8, vx: vx + (k ? rand(-120, 120) : 0), vy: vy * rand(.82, 1.05), r: rand(-.3, .3), vr: rand(-9, 9), ph: rand(0, 6), vph: rand(9, 15) });
    pops.add('+' + big(v), clamp(x, 50, W - 50), H * .6, { size: mult > 1 || gold ? 26 : 20, color: gold ? '#ffe27a' : '#b9ffcf', glow: gold ? '#ffb000' : '#00d68f', rot: 0, vy: -120 });
    if (mult > 1 && (combo === 10 || combo === 25)) { pops.add('COMBO ×' + mult, W / 2, H * .42, { size: 38, color: '#7fffd4', glow: '#00d68f', rot: 0 }); A.sfx.special(); }
    A.audio.noise(.08, .12, 3000 + Math.random() * 900, 0, 'highpass'); if (combo % 5 === 0) A.audio.tone(1568 + combo * 8, .05, 'square', .02);
  }
  function autoThrow() {
    const v = perSwipe(); earn(v, true); if (rush) rush.throws++;
    const left = Math.random() < .5, x = left ? 24 : W - 24;
    flying.push({ i: S.den, gold: on('gold'), x, y: H * .86, vx: (left ? 1 : -1) * rand(120, 260), vy: -rand(900, 1300), r: 0, vr: rand(-9, 9), ph: rand(0, 6), vph: rand(9, 15) });
  }
  function discard(dir) {
    const isInv = deck[0]; deck.shift(); deck.push(false);
    flying.push({ inv: isInv, i: S.den, x: W / 2, y: H * .84, vx: dir * 900, vy: -120, r: 0, vr: dir * 8, ph: 0, vph: 0, side: true });
    if (isInv) { const b = perSwipe() * 20; earn(b, true); pops.add('FACTURA LA COȘ! +' + big(b), W / 2, H * .55, { size: 26, color: '#fff', glow: '#00d68f', rot: 0 }); A.audio.tone(660, .1, 'triangle', .08, 1.4); }
    else { combo = 0; pops.add('BANII NU SE ARUNCĂ LA COȘ', W / 2, H * .55, { size: 20, color: '#ffb0b0', glow: '#000', rot: 0 }); A.sfx.bad(); }
  }

  /* ---------- evenimente aleatorii (niciodată același de două ori la rând) ---------- */
  const EVS = [
    { k: 'gold', w: 3 }, { k: 'live', w: 2 }, { k: 'box', w: 2 }, { k: 'hearts', w: 2 },
    { k: 'anaf', w: 2, ok: () => rush ? rush.score > 500 : S.cash > 300 },
    { k: 'inv', w: 1.4, ok: () => !deck[0] && (rush ? rush.throws > 8 : true) }
  ];
  function spawnEvent() {
    const pool = EVS.filter(e => e.k !== lastEv && (!e.ok || e.ok()) && !evs.some(o => o.k === e.k));
    let r = Math.random() * pool.reduce((s, e) => s + e.w, 0), e = pool[0];
    for (const p of pool) { r -= p.w; if (r <= 0) { e = p; break; } }
    if (!e) return; lastEv = e.k;
    if (e.k === 'inv') { deck[0] = true; return; }
    const o = { k: e.k, t: 0 };
    if (e.k === 'gold') Object.assign(o, { life: 6.5, r: 46, x: -80, y: H * .22 });
    if (e.k === 'live') Object.assign(o, { life: 6, r: 50, x: rand(W * .25, W * .75), y: H * .3, by: H * .3 });
    if (e.k === 'box') Object.assign(o, { life: 10, r: 46, x: rand(W * .22, W * .78), y: -70 });
    if (e.k === 'anaf') { Object.assign(o, { life: 7, r: 52, x: W + 60, y: H * .56, hits: 0, need: 4, kb: 0 }); A.audio.tone(330, .25, 'square', .05, .7); A.audio.tone(250, .3, 'square', .05, .7, .25); }
    if (e.k === 'hearts') Object.assign(o, { life: 8, hs: [], sp: 0, got: 0 });
    evs.push(o);
    const say = { gold: 'BANCNOTA DE AUR! Apas-o!', live: 'Ești LIVE! Apasă pe telefon!', box: 'A venit un colet! Deschide-l!', anaf: 'CONTROL ANAF! Apasă pe el ca să plece!', hearts: 'Prinde inimile de pe live!' }[e.k];
    if (say) pops.add(say, W / 2, H * .12, { size: 18, color: '#fff', glow: '#ff2fa8', rot: 0, vy: -10 });
  }
  function tapEvent(x, y) {
    for (const o of evs) {
      if (o.k === 'hearts') { const h = o.hs.find(h => !h.got && Math.hypot(h.x - x, h.y - y) < 34); if (h) { h.got = 1; o.got++; const v = perSwipe() * 2; earn(v, true); pops.add('+' + big(v), h.x, h.y, { size: 20, color: '#ff9bd2', glow: '#ff2fa8', rot: 0 }); A.audio.tone(880 + o.got * 40, .08, 'sine', .07, 1.3); return true; } continue; }
      if (Math.hypot(o.x - x, o.y - y) > o.r + 16) continue;
      if (o.k === 'gold') { fx.gold = rush ? 8 : 10; flash = 1; shake = .3; o.dead = 1; pops.add('BANCNOTE DE AUR ×7', W / 2, H * .35, { size: 40, color: '#ffe27a', glow: '#ffb000', rot: 0 }); [784, 988, 1175, 1568, 1976].forEach((f, i) => A.audio.tone(f, .14, 'square', .05, 1, i * .05)); }
      if (o.k === 'live') { fx.viral = 15; o.dead = 1; flash = .6; pops.add('VIRAL! ×5 pe secundă · ×2 la aruncare', W / 2, H * .35, { size: 28, color: '#fff', glow: '#ff2fa8', rot: 0 }); A.sfx.special(); }
      if (o.k === 'box') { o.dead = 1; openBox(o); }
      if (o.k === 'anaf') {
        o.hits++; o.kb = .25; o.x = Math.min(W + 40, o.x + 26); A.audio.tone(200 + o.hits * 60, .1, 'square', .06, .6);
        if (o.hits >= o.need) { o.dead = 1; const b = perSwipe() * 10; earn(b, true); pops.add('ANAF A PLECAT CU MÂNA GOALĂ', W / 2, H * .42, { size: 24, color: '#7fffd4', glow: '#00d68f', rot: 0 }); A.sfx.win(); }
      }
      return true;
    }
    return false;
  }
  function openBox(o) {
    const r = Math.random(); flash = .5; A.sfx.coin(2);
    if (r < .45) { const v = Math.max(perSec() * 60, perSwipe() * 25); earn(v, true); pops.add('COLET CU BANI: +' + big(v), o.x, o.y, { size: 24, color: '#ffe27a', glow: '#ffb000', rot: 0 }); }
    else if (r < .8 || rush) { fx.wad2 = 20; pops.add('TEANC DUBLU · 20s', o.x, o.y, { size: 28, color: '#b9ffcf', glow: '#00d68f', rot: 0 }); }
    else { const b = [...visibleBiz()].reverse().find(b => owned(b) > 0) || BIZ[0]; S.biz[b.id] = owned(b) + 1; pops.add('+1 ' + b.name.toUpperCase() + ' GRATIS', o.x, o.y, { size: 24, color: '#fff', glow: '#ff2fa8', rot: 0 }); renderShop(); }
  }
  function updateEvents(dt) {
    evs = evs.filter(o => {
      o.t += dt; if (o.dead) return false;
      if (o.k === 'gold') { o.x = -80 + (W + 160) * (o.t / o.life); o.y = H * .22 + Math.sin(o.t * 3) * 26; }
      if (o.k === 'live') o.y = o.by + Math.sin(o.t * 4) * 8;
      if (o.k === 'box') o.y = Math.min(H * .5, o.y + 90 * dt);
      if (o.k === 'anaf') { o.kb = Math.max(0, o.kb - dt); if (!o.kb) o.x -= (W * .55 + 60) / o.life * dt; if (o.x <= W * .42) { steal(); return false; } }
      if (o.k === 'hearts') { o.sp -= dt; if (o.sp <= 0 && o.t < o.life - 1.5) { o.sp = .32; o.hs.push({ x: rand(40, W - 40), y: H * .9, vy: -rand(90, 150), ph: rand(0, 6) }); } o.hs = o.hs.filter(h => { h.y += h.vy * dt; h.x += Math.sin(o.t * 3 + h.ph) * 30 * dt; return !h.got && h.y > -30; }); if (o.t >= o.life) return false; return true; }
      return o.t < o.life;
    });
  }
  function steal() {
    shake = .6; A.sfx.bad(); A.audio.tone(110, .5, 'sawtooth', .08, .5);
    if (rush) { const l = Math.floor(rush.score * .1); rush.score -= l; pops.add('ANAF ȚI-A LUAT 10%: −' + big(l), W / 2, H * .45, { size: 24, color: '#ff5a5a', glow: '#000', rot: 0 }); }
    else { const l = S.cash * .1; S.cash -= l; pops.add('ANAF ȚI-A LUAT 10%: −' + big(l), W / 2, H * .45, { size: 24, color: '#ff5a5a', glow: '#000', rot: 0 }); }
  }

  /* ---------- RAIN RUSH ---------- */
  function startRush() {
    if (rush) return; A.emit('user:gesture'); A.audio.resume();
    rush = { t: 0, pen: 0, score: 0, throws: 0, maxCombo: 0, ended: false }; evs = []; fx = {}; evT = 4; combo = 0; deck = [false, false, false];
    root.classList.add('rn-rushing'); pops.add('PLOAIA DE BANI!', W / 2, H * .35, { size: 40, color: '#ffe27a', glow: '#ff2fa8', rot: 0 }); A.sfx.special(); scrollTo({ top: 0, behavior: 'smooth' });
  }
  function endRush() {
    const r = rush; if (!r || r.ended) return; r.ended = true;
    const score = Math.floor(r.score), stars = A.kit.stars(score, STARS); save();
    setTimeout(() => {
      rush = null; root.classList.remove('rn-rushing'); renderShop(); hud();
      A.kit.finish('rain', { th: STARS, score, stars, extra: { throws: r.throws, maxDen: DENS[S.den].v, maxCombo: r.maxCombo },
        kick: 'PLOAIA DE BANI · 30 DE SECUNDE', title: stars === 3 ? 'Ai făcut să plouă!' : stars ? 'Frumoasă aversă!' : 'Doar o burniță…',
        stats: [['LEI ARUNCAȚI', big(score)], ['ARUNCĂRI', r.throws]], again: startRush });
    }, 600);
  }

  /* ---------- control: swipe pe teanc (merge cu mai multe degete), tap pe evenimente ---------- */
  function down(e) {
    e.preventDefault(); A.audio.resume(); const r = e.currentTarget.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (offline) { const v = offline.amt; offline = null; earn(v, false); flash = 1; A.sfx.coin(3); pops.add('+' + big(v) + ' LEI', W / 2, H * .4, { size: 44, color: '#ffe27a', glow: '#ffb000', rot: 0 }); save(); return; }
    if (tapEvent(x, y)) return;
    swipes[e.pointerId] = { x, y, t: performance.now(), done: false };
  }
  function move(e) {
    const s = swipes[e.pointerId]; if (!s || s.done) return; const r = e.currentTarget.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, dx = x - s.x, dy = y - s.y;
    const dt = Math.max(16, performance.now() - s.t) / 1000;
    if (dy < -30 && Math.abs(dy) > Math.abs(dx) * .8) { s.done = true; throwBill(clamp(dx / dt * .6, -500, 500), clamp(dy / dt, -2200, -900), clamp(x, 40, W - 40)); }
    else if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) { s.done = true; discard(Math.sign(dx)); }
  }
  function up(e) { delete swipes[e.pointerId]; }

  /* ---------- buclă ---------- */
  function update(dt) {
    clock += dt;
    for (const k in fx) fx[k] = Math.max(0, fx[k] - dt);
    const ps = perSec(); if (ps && !offline) earn(ps * dt, false);
    if (S.auto && !offline) { autoAcc += autoRate() * dt; while (autoAcc >= 1) { autoAcc--; autoThrow(); } }
    const busy = offline || document.body.classList.contains('intro-on') || document.querySelector('#modal.open');
    if (!busy) { evT -= dt; if (evT <= 0) { spawnEvent(); evT = rush ? rand(4.5, 7.5) : rand(8, 16); } }
    updateEvents(dt);
    if (rush && !rush.ended) {
      rush.t += dt; if (rush.t + rush.pen >= RUSH) endRush();
      beatT -= dt; if (beatT <= 0) { beatT += .375; beatN++; const b = beatN % 8; if (b === 0 || b === 3 || b === 6) A.audio.tone(55, .25, 'sine', .3, .35); if (b % 4 === 2) A.audio.noise(.12, .13, 1800); A.audio.noise(.03, .04, 9000, 0, 'highpass'); }
    }
    hudT -= dt; if (hudT <= 0) { hudT = .25; hud(); refreshShop(); }
    saveT -= dt; if (saveT <= 0) { saveT = 4; save(); }
  }

  /* ---------- desen ---------- */
  function drawBg(c) {
    const src = A.media.get('rain:bg'), k = W + 'x' + H + '|' + (src || '');
    if (bgKey !== k) {
      bgKey = k; bgCv = document.createElement('canvas'); const d = Math.min(2, devicePixelRatio || 1); bgCv.width = W * d; bgCv.height = H * d;
      const b = bgCv.getContext('2d'); b.scale(d, d);
      const paintBg = im => {
        const g = b.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#12051f'); g.addColorStop(.6, '#2a0b33'); g.addColorStop(1, '#1b0d05'); b.fillStyle = g; b.fillRect(0, 0, W, H);
        if (im) { const s = Math.max(W / im.width, H / im.height); b.globalAlpha = .9; b.drawImage(im, (W - im.width * s) / 2, (H - im.height * s) / 2, im.width * s, im.height * s); b.globalAlpha = 1; }
        const v = b.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(8,3,14,.55)'); v.addColorStop(.45, 'rgba(8,3,14,.35)'); v.addColorStop(1, 'rgba(8,3,14,.85)'); b.fillStyle = v; b.fillRect(0, 0, W, H);
        const rg = b.createRadialGradient(W / 2, H * .55, 10, W / 2, H * .55, Math.max(W, H) * .75); rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,.55)'); b.fillStyle = rg; b.fillRect(0, 0, W, H);
      };
      paintBg(null); if (src) { const im = new Image(); im.onload = () => paintBg(im); im.src = src; }
    }
    c.drawImage(bgCv, 0, 0, W, H);
  }
  function drawSelly(c, now) {
    const im = A.kit.sprite(who()); if (!im || !im.complete || !im.naturalWidth) return;
    if (!selCv || selCv.src !== im.src) {
      const h = 520, w = Math.round(im.naturalWidth * h / im.naturalHeight), cv = document.createElement('canvas'); cv.width = w + 80; cv.height = h + 80; const s = cv.getContext('2d');
      s.shadowColor = 'rgba(255,190,60,.8)'; s.shadowBlur = 36; s.drawImage(im, 40, 40, w, h); selCv = { src: im.src, cv };
    }
    const cv = selCv.cv, h = H * .72 * (1 + (rush ? Math.max(0, Math.sin(now / 187.5 * Math.PI)) * .015 : 0)), w = h * cv.width / cv.height;
    c.save(); c.globalAlpha = .95; c.drawImage(cv, W / 2 - w / 2, H * .98 - h, w, h); c.restore();
  }
  function drawBill(c, b, s) {
    const cv = b.inv ? invoice() : billCanvas(b.i), w = BW * s, h = BH * s;
    c.save(); c.translate(b.x, b.y); c.rotate(b.r); c.scale(1, b.side ? 1 : Math.max(.12, Math.abs(Math.cos(b.ph))));
    if (b.gold) { c.shadowColor = '#ffc93a'; c.shadowBlur = 16; } else { c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 6; }
    c.drawImage(cv, -w / 2, -h / 2, w, h);
    if (b.gold) { c.globalCompositeOperation = 'overlay'; c.fillStyle = 'rgba(255,200,40,.55)'; c.fillRect(-w / 2, -h / 2, w, h); }
    c.restore();
  }
  function heart(c, x, y, s) { c.beginPath(); c.moveTo(x, y + s * .35); c.bezierCurveTo(x - s * 1.1, y - s * .45, x - s * .45, y - s * 1.1, x, y - s * .45); c.bezierCurveTo(x + s * .45, y - s * 1.1, x + s * 1.1, y - s * .45, x, y + s * .35); c.fill(); }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function drawEvents(c, now) {
    for (const o of evs) {
      const fade = Math.min(1, o.t * 4, (o.life - o.t) * 2);
      c.save(); c.globalAlpha = clamp(fade, 0, 1);
      if (o.k === 'gold') {
        c.translate(o.x, o.y); c.rotate(Math.sin(o.t * 5) * .12); const w = 120, h = 58;
        c.shadowColor = '#ffcc33'; c.shadowBlur = 30 + Math.sin(now / 90) * 10;
        const g = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); g.addColorStop(0, '#fff2b0'); g.addColorStop(.5, '#e0a11b'); g.addColorStop(1, '#fff2b0');
        rr(c, -w / 2, -h / 2, w, h, 8); c.fillStyle = g; c.fill(); c.shadowBlur = 0; c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
        A.kit.face(c, who(), null, -w / 2 + 24, 0, 21, { ring: '#fff' }) || (c.fillStyle = '#b37a00', c.beginPath(), c.arc(-w / 2 + 24, 0, 21, 0, 7), c.fill());
        c.fillStyle = '#5a3500'; c.font = '700 30px Antonio, Impact, sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText('×7', w / 2 - 10, 1);
        c.globalAlpha *= .8 + Math.sin(now / 70) * .2; c.fillStyle = '#fff'; for (let k = 0; k < 3; k++) { const a = now / 300 + k * 2.1; c.fillRect(Math.cos(a) * 70 - 1.5, Math.sin(a) * 38 - 1.5, 3, 3); }
      }
      if (o.k === 'live') {
        c.translate(o.x, o.y); c.rotate(Math.sin(o.t * 6) * .08); const w = 70, h = 120;
        c.shadowColor = '#ff2fa8'; c.shadowBlur = 26; rr(c, -w / 2, -h / 2, w, h, 12); c.fillStyle = '#111'; c.fill(); c.shadowBlur = 0; c.strokeStyle = '#ff2fa8'; c.lineWidth = 2.5; c.stroke();
        c.save(); rr(c, -w / 2 + 5, -h / 2 + 8, w - 10, h - 16, 8); c.clip(); c.fillStyle = '#2a0b33'; c.fillRect(-w / 2, -h / 2, w, h);
        A.kit.face(c, who(), null, 0, -6, 26); c.restore();
        rr(c, -22, -h / 2 + 12, 44, 15, 4); c.fillStyle = '#ff1744'; c.fill(); c.fillStyle = '#fff'; c.font = '700 10px Manrope, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('● LIVE', 0, -h / 2 + 20);
        c.fillStyle = '#ff6fb5'; for (let k = 0; k < 3; k++) { const p = (now / 900 + k / 3) % 1; heart(c, 26 + k * 6, h / 2 - 20 - p * 70, 7); }
        c.fillStyle = '#fff'; c.font = '700 11px Manrope, Arial, sans-serif'; c.fillText('TAP!', 0, h / 2 + 14);
      }
      if (o.k === 'box') {
        c.translate(o.x, o.y); c.rotate(Math.sin(o.t * 3) * .08);
        if (o.y < H * .5) { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-34, -24); c.lineTo(-40, -76); c.moveTo(34, -24); c.lineTo(40, -76); c.stroke(); c.fillStyle = '#ff2fa8'; c.beginPath(); c.arc(0, -76, 46, Math.PI, 0); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(0, -76, 46, Math.PI * 1.33, Math.PI * 1.66); c.lineTo(0, -76); c.fill(); }
        c.shadowColor = 'rgba(255,200,90,.7)'; c.shadowBlur = 20 + Math.sin(now / 120) * 8; c.fillStyle = '#c98a4b'; c.fillRect(-36, -26, 72, 52); c.shadowBlur = 0;
        c.fillStyle = '#e6b07a'; c.fillRect(-36, -26, 72, 10); c.fillStyle = '#ff2fa8'; c.fillRect(-6, -26, 12, 52);
        c.fillStyle = '#3a2108'; c.font = '700 10px Manrope, Arial, sans-serif'; c.textAlign = 'center'; c.fillText('FRAGIL', -21, 14); c.fillText('?', 22, 14);
      }
      if (o.k === 'anaf') {
        const left = 1 - o.hits / o.need; c.translate(o.x + (o.kb ? rand(-3, 3) : 0), o.y);
        c.fillStyle = '#1e2436'; c.fillRect(-26, -10, 52, 80); c.fillStyle = '#f3d2b5'; c.beginPath(); c.arc(0, -30, 20, 0, 7); c.fill();
        c.fillStyle = '#111'; c.fillRect(-22, -52, 44, 10); c.fillRect(-14, -62, 28, 12); c.fillStyle = '#000'; c.fillRect(-12, -34, 9, 4); c.fillRect(3, -34, 9, 4); c.fillRect(-7, -20, 14, 2);
        c.fillStyle = '#fff'; c.fillRect(-6, -10, 12, 24); c.fillStyle = '#c62828'; c.fillRect(-2, -8, 4, 22);
        c.fillStyle = '#f5f0e0'; c.save(); c.translate(-34, 22); c.rotate(-.2); c.fillRect(-14, -18, 28, 36); c.fillStyle = '#333'; for (let k = 0; k < 4; k++) c.fillRect(-10, -12 + k * 8, 20, 2); c.restore();
        rr(c, -36, -96, 72, 22, 6); c.fillStyle = '#c62828'; c.fill(); c.fillStyle = '#fff'; c.font = '700 16px Antonio, Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ANAF', 0, -85);
        c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(-30, 78, 60, 5); c.fillStyle = '#ff5a5a'; c.fillRect(-30, 78, 60 * left, 5);
        c.fillStyle = '#fff'; c.font = '700 11px Manrope, Arial, sans-serif'; c.fillText('ATINGE DE ' + (o.need - o.hits) + (o.need - o.hits === 1 ? ' DATĂ' : ' ORI'), 0, 96);
      }
      if (o.k === 'hearts') { for (const h of o.hs) { c.fillStyle = '#ff3d8b'; c.shadowColor = '#ff2fa8'; c.shadowBlur = 14; heart(c, h.x, h.y, 20); c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(h.x - 6, h.y - 8, 3.5, 0, 7); c.fill(); } }
      c.restore();
    }
  }
  function chips(c) {
    const list = [['gold', 'AUR ×7', '#ffd36b'], ['viral', 'VIRAL', '#ff6fb5'], ['wad2', 'TEANC ×2', '#7fffd4']].filter(([k]) => on(k));
    let x = 12; const y = rush ? 58 : 14;
    c.save(); c.font = '800 11px Manrope, Arial, sans-serif'; c.textBaseline = 'middle';
    for (const [k, t, col] of list) { const s = t + ' ' + Math.ceil(fx[k]) + 's', w = c.measureText(s).width + 18; rr(c, x, y, w, 22, 11); c.fillStyle = 'rgba(0,0,0,.6)'; c.fill(); c.strokeStyle = col; c.lineWidth = 1.5; c.stroke(); c.fillStyle = col; c.fillText(s, x + 9, y + 11.5); x += w + 6; }
    c.restore();
  }
  function draw(now) {
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; const c = ctx;
    update(dt);
    c.save(); if (shake > 0) { c.translate(rand(-5, 5) * shake, rand(-5, 5) * shake); shake -= dt; }
    drawBg(c); drawSelly(c, now);
    for (const p of pile) drawBill(c, p, .2);
    flying = flying.filter(b => {
      if (b.side) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 900 * dt; b.r += b.vr * dt; drawBill(c, b, .46); return b.x > -200 && b.x < W + 200 && b.y < H + 100; }
      b.vy += 1500 * dt; if (b.vy > 0) { b.vy = Math.min(b.vy, 105); b.vx *= .97; b.x += Math.sin(b.ph * .5) * 40 * dt; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt * (b.vy > 0 ? .25 : 1); b.ph += b.vph * dt;
      drawBill(c, b, b.vy < 0 ? .4 : .32);
      if (b.y > H * .9) { if (!b.inv) { pile.push({ i: b.i, x: b.x, y: H * .94 + rand(-6, 10), r: rand(-1, 1), ph: rand(-.4, .4), side: false }); if (pile.length > 70) pile.shift(); } return false; }
      return true;
    });
    if (flying.length > 150) flying.splice(0, flying.length - 150);
    // teancul din mână
    const hx = W / 2, hy = H * .84, ws = Math.min(.5, W / BW * .4);
    c.save(); c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.ellipse(hx, hy + BH * ws * .55, BW * ws * .55, 12, 0, 0, 7); c.fill(); c.restore();
    for (let k = Math.min(4, wadN() + 1); k >= 0; k--) drawBill(c, { inv: !k && deck[0], i: S.den, x: hx + k * 2.5, y: hy - k * 4 + (k ? 0 : Math.sin(now / 160) * 2), r: k * .025, ph: 0, side: true }, ws);
    if (deck[0]) { c.save(); c.font = '800 12px Manrope, Arial, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ff6b6b'; c.fillText('← dă factura la o parte →', hx, hy - BH * ws * .62); c.restore(); }
    else if (S.life < 40 && !rush) { c.save(); c.globalAlpha = .6 + Math.sin(now / 200) * .3; c.font = '800 14px Manrope, Arial, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.shadowColor = '#000'; c.shadowBlur = 6; c.fillText('↑ TRAGE ÎN SUS TEANCUL ↑', hx, hy - BH * ws * .7); c.restore(); }
    drawEvents(c, now);
    if (rush) {
      const left = clamp(1 - (rush.t + rush.pen) / RUSH, 0, 1); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(12, 12, W - 24, 7); c.fillStyle = left < .2 ? '#ff5a5a' : '#ffd36b'; c.fillRect(12, 12, (W - 24) * left, 7);
      c.save(); c.textAlign = 'center'; c.font = '700 30px Antonio, Impact, sans-serif'; c.fillStyle = '#fff'; c.shadowColor = '#ff2fa8'; c.shadowBlur = 14; c.fillText(big(rush.score) + ' LEI', W / 2, 48);
      c.font = '800 12px Manrope, Arial, sans-serif'; c.textAlign = 'right'; c.fillStyle = left < .2 ? '#ff5a5a' : '#ffd36b'; c.fillText(Math.ceil(RUSH * left) + 's', W - 14, 34); c.restore();
    }
    chips(c);
    if (combo >= 5 && clock - comboT < .5) { c.save(); c.font = '700 22px Antonio, Impact, sans-serif'; c.textAlign = 'right'; c.fillStyle = '#7fffd4'; c.shadowColor = '#00d68f'; c.shadowBlur = 12; c.fillText('COMBO ' + combo, W - 14, H * .2); c.restore(); }
    if (flash > 0) { c.fillStyle = `rgba(255,220,120,${flash * .3})`; c.fillRect(-10, -10, W + 20, H + 20); flash -= dt * 2; }
    pops.draw(c, dt);
    if (offline) {
      c.fillStyle = 'rgba(5,2,10,.78)'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#ffd36b'; c.font = '800 12px Manrope, Arial, sans-serif'; c.fillText('CÂT AI LIPSIT ' + offline.mins.toUpperCase() + ', AFACERILE AU MERS:', W / 2, H * .36);
      c.font = '700 52px Antonio, Impact, sans-serif'; c.fillStyle = '#fff'; c.shadowColor = '#ffb000'; c.shadowBlur = 24; c.fillText('+' + big(offline.amt) + ' LEI', W / 2, H * .47); c.shadowBlur = 0;
      c.globalAlpha = .6 + Math.sin(now / 200) * .3; c.font = '800 14px Manrope, Arial, sans-serif'; c.fillText('ATINGE CA SĂ ÎNCASEZI', W / 2, H * .6); c.globalAlpha = 1;
    }
    c.restore();
  }
  function loop(t) { if (!active) return; raf = requestAnimationFrame(loop); draw(t); }

  /* ---------- HUD + magazin ---------- */
  function hud() {
    if (!root) return;
    $('.rn-c', root).textContent = big(S.cash) + ' lei';
    $('.rn-ps', root).textContent = big(perSwipe());
    $('.rn-pc', root).textContent = big(perSec() + perSwipe() * autoRate());
    $('.rn-best', root).textContent = big(A.store.get('best_rain', 0));
  }
  function rowData(id) {
    if (id === 'den') {
      const n = DENS[S.den + 1];
      if (!n) return { ico: `<img src="${face(500) || ''}" alt="">`, name: 'Bancnote de 500 lei', lvl: 'MAX', desc: 'Ai ajuns la cea mai mare bancnotă', cost: null };
      return { ico: face(n.v) ? `<img src="${face(n.v)}" alt="">` : '💸', name: `Bancnote de ${n.v} ${lei(n.v)}`, lvl: `acum ${DENS[S.den].v}`, desc: n.cap, cost: n.cost };
    }
    if (id === 'wad') return S.wad >= WAD_MAX ? { ico: '💵', name: 'Teanc mai gros', lvl: 'MAX', desc: `${S.wad} bancnote dintr-o aruncare`, cost: null } : { ico: '💵', name: 'Teanc mai gros', lvl: '×' + S.wad, desc: `${S.wad + 1} bancnote dintr-o singură aruncare`, cost: costWad() };
    if (id === 'auto') return S.auto >= AUTO_MAX ? { ico: '🕴️', name: 'Bodyguard', lvl: 'MAX', desc: `${big(autoRate())} aruncări pe secundă`, cost: null } : { ico: '🕴️', name: 'Bodyguard', lvl: S.auto ? 'niv. ' + S.auto : 'nou', desc: `aruncă singur ${big(autoRate() + .5)} bancnote / sec`, cost: costAuto() };
    const b = BIZ.find(b => b.id === id), k = qtyFor(b), m = nextMs(b);
    return { ico: b.ico, name: b.name, lvl: owned(b) ? '×' + owned(b) : 'nou', desc: `+${big(b.inc * bizMult(b) * fanK())} lei/s fiecare · ${b.line}${m ? ` · la ${m}: ×2` : ''}`, cost: costBiz(b, k), k };
  }
  const ids = () => tab === 'bani' ? ['den', 'wad', 'auto'] : tab === 'biz' ? visibleBiz().map(b => b.id) : [];
  let shopSig = '';
  function renderShop() {
    if (!root) return; const L = $('.rn-list', root); shopSig = tab + ids().join();
    $$('.rn-tabs [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    $('.rn-qty', root).style.display = tab === 'biz' ? '' : 'none';
    $$('.rn-qty [data-q]').forEach(b => b.classList.toggle('on', String(qty) === b.dataset.q));
    if (tab === 'sezon') {
      const g = fansGain();
      L.innerHTML = `<div class="rn-season"><b>${fmt(S.fans)} ★ abonați de aur</b><span>Fiecare abonat de aur = +2% la tot ce câștigi, pentru totdeauna.</span>
        <p>Sezon nou = o iei de la zero (bani, bancnote, afaceri), dar păstrezi abonații și primești alții noi după cât ai aruncat în total.</p>
        <button class="btn btn-gold rn-reset" ${g ? '' : 'disabled'}>${g ? `Sezon nou · +${fmt(g)} ★` : `Următorul abonat de aur la ${big(1e6 / 100 * ((S.fans + 1) ** 2))} lei aruncați în total`}</button></div>`;
      return;
    }
    L.innerHTML = ids().map(id => `<div class="rn-row" data-id="${id}"><div class="rn-ico"></div><div class="rn-info"><b><span class="rn-nm"></span> <em></em></b><small></small></div><button class="rn-buy" data-buy="${id}"></button></div>`).join('');
    refreshShop(true);
  }
  function refreshShop(force) {
    if (!root || tab === 'sezon') return;
    if (!force && tab + ids().join() !== shopSig) return renderShop();
    $$('.rn-row').forEach(r => {
      const d = rowData(r.dataset.id), can = d.cost != null && S.cash >= d.cost && !rush;
      const ico = $('.rn-ico', r); if (ico.dataset.v !== d.ico) { ico.innerHTML = d.ico; ico.dataset.v = d.ico; }
      $('.rn-nm', r).textContent = d.name; $('em', r).textContent = d.lvl; $('small', r).textContent = d.desc;
      const b = $('.rn-buy', r); b.disabled = !can; b.innerHTML = d.cost == null ? 'MAX' : `${d.k > 1 ? '×' + d.k + ' · ' : ''}${big(d.cost)}<i> lei</i>`;
      r.classList.toggle('can', can);
    });
  }
  const $$ = s => [...root.querySelectorAll(s)];
  function buy(id) {
    if (rush) return; const d = rowData(id); if (d.cost == null || S.cash < d.cost) { A.sfx.bad(); return; }
    S.cash -= d.cost;
    if (id === 'den') { S.den++; const n = DENS[S.den]; flash = 1; shake = .3; pops.add(n.v + ' ' + lei(n.v).toUpperCase() + '!', W / 2, H * .3, { size: 60, color: '#ffe27a', glow: '#ffb000', rot: 0, vy: -30 }); pops.add(n.cap.toUpperCase(), W / 2, H * .3 + 46, { size: 16, color: '#fff', glow: '#ff2fa8', rot: 0, vy: -30 }); [784, 988, 1175, 1568].forEach((f, i) => A.audio.tone(f, .18, 'square', .05, 1, i * .06)); if (n.v === 500) A.host.say('BANCNOTE DE 500! Acum chiar plouă cu bani.', 'cheer'); }
    else if (id === 'wad') S.wad++;
    else if (id === 'auto') { S.auto++; if (S.auto === 1) A.host.say('Ai angajat un bodyguard. Aruncă bani și când tu stai.', 'point'); }
    else { const b = BIZ.find(b => b.id === id), before = bizMult(b); S.biz[id] = owned(b) + d.k; if (bizMult(b) > before) pops.add(b.name.toUpperCase() + ' ×2!', W / 2, H * .3, { size: 30, color: '#7fffd4', glow: '#00d68f', rot: 0 }); }
    A.sfx.coin(2); save(); refreshShop(); hud();
  }
  function season() {
    const g = fansGain(); if (!g || rush) return;
    const btn = $('.rn-reset', root); if (Date.now() - armed > 3000) { armed = Date.now(); btn.textContent = 'Sigur? Apasă din nou'; return; }
    S = Object.assign(fresh(), { all: S.all, fans: S.fans + g, ms: S.ms, seen: true }); armed = 0; pile = []; flying = [];
    save(); flash = 1; A.sfx.win(); pops.add('SEZON NOU · +' + g + ' ★', W / 2, H * .35, { size: 40, color: '#ffe27a', glow: '#ff2fa8', rot: 0 });
    A.host.say(`Sezon nou! Ai ${S.fans} abonați de aur: +${S.fans * 2}% la tot.`, 'cheer'); tab = 'bani'; renderShop(); hud();
  }
  function checkOffline() {
    const secs = (Date.now() - (S.t || Date.now())) / 1000, ps = baseSec();
    if (secs < 60 || !ps) return;
    const s = Math.min(secs, 7200), amt = ps * s * .5;
    offline = { amt, mins: s >= 3600 ? Math.round(s / 360) / 10 + ' ore' : Math.round(s / 60) + ' minute' };
  }

  A.jocuri.pune('rain', {
    mount(slot) {
      root = slot; pops = A.kit.pops();
      slot.innerHTML = `${A.kit.strip('rain')}
        <div class="rn-top"><div class="rn-cash"><small>BANI</small><b class="rn-c">0 lei</b></div>
          <div class="rn-rates"><span><i>pe aruncare</i><b class="rn-ps">1</b></span><span><i>pe secundă</i><b class="rn-pc">0</b></span></div></div>
        <div class="rn-stage as-stage gframe"><div class="gin"><canvas class="as-cv rn-cv" style="touch-action:none"></canvas></div></div>
        <button class="rn-rushbtn"><b>Ploaia de bani · 30 s</b><small>Record: <span class="rn-best">0</span> lei</small></button>
        <div class="rn-shop">
          <div class="rn-tabs"><button data-tab="bani" class="on">Bani</button><button data-tab="biz">Afaceri</button><button data-tab="sezon">Sezon nou</button>
            <div class="rn-qty"><button data-q="1" class="on">×1</button><button data-q="10">×10</button><button data-q="max">MAX</button></div></div>
          <div class="rn-list"></div>
          <div class="rn-lock">Magazinul e închis 30 de secunde. Aruncă!</div>
        </div>
        <p class="g-help">Trage în sus teancul și arunci bani. Atinge ce apare: bancnota de aur, telefonul, coletul, inimile. Factura o dai la o parte.</p>`;
      const cv = $('.rn-cv', slot); kit = A.kit.canvas(cv); ctx = kit.ctx;
      cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      $('.rn-rushbtn', slot).onclick = startRush;
      $('.rn-shop', slot).addEventListener('click', e => {
        const t = e.target.closest('button'); if (!t) return;
        if (t.dataset.tab) { tab = t.dataset.tab; armed = 0; renderShop(); A.sfx.sel(); }
        else if (t.dataset.q) { qty = t.dataset.q === 'max' ? 'max' : +t.dataset.q; renderShop(); A.sfx.sel(); }
        else if (t.dataset.buy) buy(t.dataset.buy);
        else if (t.classList.contains('rn-reset')) season();
      });
      addEventListener('resize', () => { if (active) ({ W, H } = kit.size()); });
      addEventListener('pagehide', () => { if (active) save(); });
      document.addEventListener('visibilitychange', () => { if (!active) return; if (document.hidden) save(); else { checkOffline(); last = 0; } });
    },
    enter() {
      active = true; ({ W, H } = kit.size()); last = 0; flying = []; evs = []; fx = {}; evT = 6; rush = null; root.classList.remove('rn-rushing');
      checkOffline(); renderShop(); hud(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
      if (!S.seen) { S.seen = true; save();
        A.kit.intro(root, 'rain', { name: 'Make It Rain', kicker: 'DE LA 1 LA 500 DE LEI', tint: 'gold', cta: 'Hai să plouă', sub: 'Trage în sus teancul și arunci bani. Cu ei cumperi bancnote mai mari. Ploaia de bani ține 30 de secunde și dă scorul.', onStart: () => A.audio.resume() }); }
    },
    leave() { active = false; if (rush && !rush.ended) { rush = null; root.classList.remove('rn-rushing'); } save(); cancelAnimationFrame(raf); }
  });
})();
