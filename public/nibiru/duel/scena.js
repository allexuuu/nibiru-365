/* Duelul pe ecranul mare: scena(el, { mut }) → { trage, inchide }. Fazele le hotărăște serverul (GET /api/duel/scena).
   Cât se votează nu se vede cum se împart voturile, ca nimeni să nu copieze. După 5 secunde de rezultat vine clasamentul casei de discuri. */
import { Muzica } from '/nibiru/duel/sunet.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = n => Math.round(n || 0).toLocaleString('ro-RO'), mare = s => String(s).charAt(0).toUpperCase() + String(s).slice(1);
const nr = (n, unu, multe) => n === 1 ? unu : fmt(n) + (n === 0 || n % 100 > 0 && n % 100 < 20 ? ' ' : ' de ') + multe;
const disc = l => `<div class="du-disc du-${l}" data-l="${l}"><span class="du-vin"></span><svg class="du-inel" viewBox="0 0 200 200"><circle cx="100" cy="100" r="95"/><circle class="du-in" cx="100" cy="100" r="95" pathLength="100"/></svg><b>${l.toUpperCase()}</b></div>`;
const CANTA = 7000, ALEGI = 6000, REZULTAT = 30000, BARE = 5000;

export function scena(el, { mut = false } = {}) {
  // întâi stilul și literele, altfel titlurile lungi se măsoară greșit
  const gata = [document.fonts?.load('800 96px Manrope', 'aăț')]; if (!document.querySelector('link[href$="duel/duel.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/nibiru/duel/duel.css'; gata.push(new Promise(da => { l.onload = l.onerror = da; })); document.head.append(l); }
  el.classList.add('du-mare'); const M = new Muzica(); let D = null, dif = 0, viu = true, cer = false, ceas = 0, semn = '', cantat = '', gong = '';
  const acum = () => Date.now() + dif, pune = (s, h) => { if (s === semn) return false; semn = s; el.innerHTML = h; return true; }, $ = s => el.querySelector(s);
  const peEcran = () => !!el.offsetParent && getComputedStyle(el).visibility !== 'hidden';

  async function trage() {
    clearTimeout(ceas); if (!viu || cer) return; cer = true; let peste = 1000;
    try { const x = await (await fetch('/api/duel/scena', { cache: 'no-store' })).json(); if (x.ok) { D = x; dif = x.acum - Date.now(); const ram = x.runda ? x.runda.seTerminaLa - acum() : 0; if (ram > 0) peste = Math.min(1000, ram + 30); else if (!x.runda) peste = peEcran() ? 2500 : 6000; } } catch (e) {}
    cer = false; if (!viu) return; deseneaza(); clearTimeout(ceas); ceas = setTimeout(trage, peste);
  }
  // titlurile lungi își micșorează litera până încap pe un rând
  const incape = (x, min) => { if (!x) return; let f = parseFloat(getComputedStyle(x).fontSize); while (f > min && x.scrollWidth > x.clientWidth + 1) x.style.fontSize = (f -= 4) + 'px'; };

  function deseneaza() {
    const r = D?.runda; if (!D || !peEcran()) return taci();
    if (r && r.faza !== 'rezultat') { duel(r); return sunetul(r); } taci();
    if (r && r.rezultat && r.voturi && r.seTerminaLa - acum() > REZULTAT - BARE) return bare(r);
    clasament(D.clasament);
  }
  function duel(r) {
    if (pune('d' + r.id, `<section class="dm-duel"><h1>Pe care ai asculta-o încă o dată?</h1>${disc('a')}${disc('b')}<div class="dm-sec"></div><p class="dm-jos"></p><p class="dm-fara" hidden>Apasă F pentru sunet</p></section>`)) for (const l of ['a', 'b']) $('.du-' + l).style.setProperty('--bt', 120 / (r[l].bpm || 100) + 's');
    const f = r.faza; $('.dm-duel').classList.toggle('alegi', f === 'alegi'); for (const l of ['a', 'b']) { $('.du-' + l).classList.toggle('canta', f === l); $('.du-' + l).classList.toggle('tace', f !== 'alegi' && f !== l); }
    $('.dm-jos').textContent = f === 'a' ? 'Se aude piesa A' : r.voturi ? `${r.voturi === 1 ? '1 a' : fmt(r.voturi) + ' au'} ales` : f === 'b' ? 'Se aude piesa B. Alege pe telefon' : 'Alege pe telefon';
    bate();
  }
  // secundele și inelele merg lin între două răspunsuri
  function bate() {
    const r = D?.runda; if (!r || r.faza === 'rezultat' || !$('.dm-duel')) return; const ram = Math.max(0, r.seTerminaLa - acum()), f = r.faza, sec = f === 'a' ? '' : String(Math.ceil((ram + (f === 'b' ? ALEGI : 0)) / 1000)), s = $('.dm-sec');
    if (s.textContent !== sec) s.textContent = sec; for (const l of ['a', 'b']) { const k = f === l ? 1 - Math.min(1, ram / CANTA) : l === 'a' || f === 'alegi' ? 1 : 0; $(`.du-${l} .du-in`).style.strokeDashoffset = 101 - k * 101; }
  }
  const tic = setInterval(bate, 100);
  function bare(r) {
    const z = r.rezultat, c = z.castiga, tot = Math.max(1, z.a.voturi, z.b.voturi);
    if (!pune('r' + r.id, `<section class="dm-rez"><h1>${c === 'egal' ? 'Egalitate' : `Sala a ales „${esc(z[c].nume)}”`}</h1>${['a', 'b'].map(l => `<div class="dm-linie ${l}${c !== 'egal' && c !== l ? ' pierde' : ''}">${disc(l)}<div class="dm-b"><i style="transform:scaleX(${z[l].voturi / tot})"></i><span>${esc(z[l].nume)}</span><b>${fmt(z[l].voturi)}</b></div></div>`).join('')}</section>`)) return;
    incape($('.dm-rez h1'), 60); el.querySelectorAll('.dm-b span').forEach(x => incape(x, 40));
    if (!mut && gong !== r.id) { gong = r.id; M.gong(); }
  }
  function clasament(c) {
    if (!c?.dueluri) return void pune('gol', '<section class="dm-gol"><h1>Primul duel apare aici.</h1></section>');
    const v = c.verdict, g = v.grup, G = c.grupuri, nota = `<p class="nota">${c.album.coperta ? `<img src="${esc(c.album.coperta)}" alt="">` : ''}<span>${nr(c.oameni.toti, 'Un om', 'oameni')}, ${nr(c.dueluri, 'un duel', 'dueluri')}.${c.album.exemplu ? ' Album de exemplu.' : ''}</span></p>`;
    // sub minim nu arătăm procente: din trei dueluri nu iese un clasament. Spunem cât mai lipsește: oameni sau dueluri la piesa auzită cel mai rar
    if (v.stare === 'putine') {
      const toti = c.oameni.toti, rar = c.piese.reduce((a, x) => x.toti.dueluri < a.toti.dueluri ? x : a), din = `din\u00a0${v.minim}.`, [k, t] = toti < v.minim ? [toti, `Prea puține răspunsuri: ${toti}\u00a0${din}`] : [rar.toti.dueluri, `„${esc(rar.nume)}” are ${nr(rar.toti.dueluri, 'un duel', 'dueluri')} ${din}`];
      return void pune('p' + t + nota, `<section class="dm-clas putine"><div class="st"><p class="q">Ce piesă urmează după hit?</p><h1>Încă nu știm</h1><div class="dm-prog"><i style="transform:scaleX(${Math.min(1, k / v.minim)})"></i></div><p class="p">${t}</p></div>${nota}</section>`);
    }
    const la = g === 'toti' ? '' : ` la\u00a0${esc(G[g])}`, f = c.fanii;
    const [t, p] = v.stare === 'clar' ? [`„${esc(v.piesa)}”`, `Câștigă ${v.procent} % din dueluri${la}.`] : ['Încă la egalitate', `${v.piese.map(x => `„${esc(x)}”`).join(' și ')}${la && ',' + la}.`];
    const fani = f?.stare === 'clar' && g !== 'da' ? `<p class="f">${esc(mare(G.da))} aleg „${esc(f.piesa)}”.</p>` : '';
    const h = `<section class="dm-clas"><div class="st"><p class="q">Ce piesă urmează după hit?</p><h1${t.length > 9 ? ' class="lung"' : ''}>${t}</h1><p class="p">${p}</p>${fani}</div>
      <ol>${[...c.piese].sort((x, y) => y[g].procent - x[g].procent).slice(0, 6).map((x, i) => `<li class="${!i && v.stare === 'clar' ? 'unu' : ''}"><i style="transform:scaleX(${x[g].procent / 100});animation-delay:${i * 70}ms"></i><span>${esc(x.nume)}</span><b>${x[g].procent} %</b></li>`).join('')}</ol>${nota}</section>`;
    if (pune(h, h)) { el.querySelectorAll('li span').forEach(x => incape(x, 34)); if (c.piese.length > 5) $('ol').style.gap = '14px'; }
  }

  /* ---------- sunetul sălii: A în faza „a”, B în faza „b”, apoi liniște ---------- */
  async function sunetul(r) {
    const l = r.faza === 'a' || r.faza === 'b' ? r.faza : ''; if (!l) return taci(); const k = r.id + l; if (mut || cantat === k) return; cantat = k;
    const da = (navigator.userActivation?.hasBeenActive ?? true) && await M.canta(r[l], Math.max(0, CANTA - (r.seTerminaLa - acum()))); if (cantat !== k) return;
    const x = $('.dm-fara'); if (x) x.hidden = !!da; if (!da) cantat = '';   // după F încearcă din nou, la următorul răspuns
  }
  function taci() { if (cantat) { cantat = ''; M.opreste(); } }
  let pornit = false; Promise.race([Promise.all(gata), new Promise(da => setTimeout(da, 1500))]).catch(() => {}).then(() => { pornit = true; trage(); });
  return { trage: () => pornit && trage(), inchide() { viu = false; clearTimeout(ceas); clearInterval(tic); M.gata(); el.classList.remove('du-mare'); el.innerHTML = ''; } };
}
