/* Nibiru tot anul: puncte de la parteneri, până se deschide stațiunea.
   bonul(element, opțiuni): poza bonului, în #/parteneri/bon. drumul(element, zile): racheta și planeta, sus la Abonament.
   scena(element): ecranul mare. Restul paginilor sunt în pagini.js.
   Serverul hotărăște ce vede fiecare vârstă și câte puncte primești. Aici doar arătăm. */
const BAZA = '/nibiru/', PLANETA = BAZA + 'sky/a/planet.webp', AN = 365;
const LATURA = 1600, GREUTATE = 900 * 1024, TERMEN = 35000;

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = n => Math.round(+n || 0).toLocaleString('ro-RO');
const bani = n => { const x = typeof n === 'number' ? n : parseFloat(String(n ?? '').replace(',', '.')); return Number.isFinite(x) ? x.toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : esc(n); };
const lei = n => Number.isInteger(+n) ? fmt(n) : bani(+n);
const de = n => n === 0 || (Math.abs(n) % 100 > 0 && Math.abs(n) % 100 < 20) ? '' : 'de ';
const nr = (n, unu, multe, o = 'un') => n === 1 ? `${o} ${unu}` : `${fmt(n)} ${de(n)}${multe}`;
const puncte = n => (fmt(n) + ' Coin');
const tine = (v, a, b) => v < a ? a : v > b ? b : v;
const linistit = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const pauza = ms => new Promise(d => setTimeout(d, ms));
const vibreaza = t => { try { navigator.vibrate && navigator.vibrate(t); } catch (e) {} };
const culoare = c => /^#[0-9a-f]{6}$/i.test(c || '') ? c : '#ff2fa8';
const inchisa = c => { const n = parseInt(culoare(c).slice(1), 16); return (n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114 < 165; };
const aproapeNegru = c => { const n = parseInt(culoare(c).slice(1), 16); return Math.max(n >> 16, n >> 8 & 255, n & 255) < 60; }; // pe ecranul mare, o bară neagră nu s-ar vedea
const stil = () => { if (!document.querySelector('link[href$="parteneri/ecran.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = BAZA + 'parteneri/ecran.css'; document.head.append(l); } };
const cand = t => { const d = new Date(t), o = d.toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Bucharest' }), zi = x => new Date(x).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', timeZone: 'Europe/Bucharest' }); return zi(d) === zi(Date.now()) ? `azi, ${o}` : zi(d) === zi(Date.now() - 864e5) ? `ieri, ${o}` : zi(d); };

const I = {
  poza: '<path d="M4 7.500h3.500L9 5h6l1.500 2.500H20a1.500 1.500 0 0 1 1.500 1.500v9A1.500 1.500 0 0 1 20 19.500H4A1.500 1.500 0 0 1 2.500 18V9A1.500 1.500 0 0 1 4 7.500z"/><circle cx="12" cy="13" r="3.800"/>',
  bon: '<path d="M5 3l2.300 1.600L9.700 3 12 4.600 14.300 3l2.400 1.600L19 3v18l-2.300-1.600L14.300 21 12 19.400 9.700 21l-2.400-1.600L5 21z"/><path d="M8.500 9h7M8.500 13h7"/>'
};
const ic = n => `<svg class="pt-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || I.bon}</svg>`;
const NAVA = '<svg class="pt-nava" viewBox="0 0 44 40" aria-hidden="true"><path class="foc" d="M12 20Q4 14 0 20q4 6 12 0z" fill="#ffd34d"/><path d="M10 12L4 4h12l8 8zM10 28L4 36h12l8-8z" fill="#ff2fa8"/><path d="M12 10h14c9 0 14 5 18 10-4 5-9 10-18 10H12c-3 0-4-4-4-10s1-10 4-10z" fill="#fff"/><circle cx="27" cy="20" r="5" fill="#3a0f58" stroke="#ff7cc8" stroke-width="2"/></svg>';
const reclama = '<span class="pt-et ad">Reclamă</span>';
const sigla = p => `<i class="pt-sig${inchisa(p.culoare) ? '' : ' desc'}" style="--c:${culoare(p.culoare)}" aria-hidden="true">${esc(String(p.nume || '?').charAt(0))}</i>`;
const disc = p => window.Arcade?.discPartener?.(p) || sigla(p); // discul cu logo, din pagini.js

/* ---------- de ce un bon sau un cod nu a adus puncte ---------- */
const DE_CE = { // codul de la server: [titlu, ce faci mai departe, trimite aceeași poză din nou]
  folosit: ['Bonul e folosit deja', 'Un bon aduce Nibiru Coin o singură dată.'],
  vechi: ['Bonul e prea vechi', 'Fă poza în ziua în care cumperi.'],
  viitor: ['Data nu se potrivește', 'Data de pe bon e din viitor.'],
  limita_zi: ['Gata pe azi', 'Trei cumpărări pe zi la fiecare partener. Revii mâine.'],
  limita_poze: ['Gata pe azi', 'Ai trimis destule poze azi. Revii mâine.'],
  fara_partener: ['Niciun partener pe bon', 'Nibiru Coin vine doar de la partenerii din listă.'],
  alcool_tutun: ['Fără Nibiru Coin aici', 'Pentru alcool și tutun nu dăm Nibiru Coin.'],
  nu_e_bon: ['Nu văd un bon', 'Pune bonul pe masă și fă poza de aproape.'],
  incomplet: ['Nu se vede tot bonul', 'Fă poza de sus până jos, cu tot cu total.'],
  necitit: ['Nu se citește bonul', 'Pune-l drept, la lumină, și fă poza de aproape.'],
  ocupat: ['AI-ul e ocupat', 'Poza e încă aici. O trimiți din nou peste câteva secunde.', true],
  retea: ['Nu avem semnal', 'Poza e încă aici. O trimiți din nou când ai semnal.', true],
  altul: ['Nu a mers', 'Poza e încă aici. Mai încearcă o dată.', true]
};
const SPUNE_SERVERUL = ['vechi', 'limita_zi', 'limita_poze', 'incomplet']; // aici textul serverului spune ceva în plus: zilele, partenerul, ce lipsește
DE_CE.imagine = DE_CE.prea_mare = DE_CE.necitit; DE_CE.server = DE_CE.altul;
const felul = r => DE_CE[r.cod] ? r.cod : DE_CE[r.motiv] ? r.motiv : r.ok ? 'fara_partener' : 'altul';
const firma = m => { const x = String(m || '').trim(); return x.replace(/^s\.?\s?c\.?\s+/i, '').replace(/[\s,]+s\.?\s?(r\.?\s?l|a)\.?$/i, '').trim() || x; }; // „LIDL DISCOUNT S.R.L.” → „LIDL DISCOUNT”
const ziua = d => /^\d{4}-\d\d-\d\d$/.test(d || '') ? new Date(d + 'T12:00:00Z').toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : d;
const propozitie = s => /\s/.test(String(s || '').trim()) ? String(s).trim() : '';

/* ---------- poza: micșorată în pagină, ca să plece repede și fără https ---------- */
async function micsoreaza(fisier) {
  const url = URL.createObjectURL(fisier);
  try {
    const img = await new Promise((da, nu) => { const i = new Image(); i.onload = () => da(i); i.onerror = nu; i.src = url; });
    let k = Math.min(1, LATURA / Math.max(img.naturalWidth, img.naturalHeight)), cal = .84, d = '';
    for (let i = 0; i < 7; i++) {
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); d = c.toDataURL('image/jpeg', cal); c.width = 0;
      if (d.length <= GREUTATE) return d; if (cal > .6) cal -= .12; else k *= .8;
    }
    return d.length <= GREUTATE ? d : null;
  } catch (e) { return null; } finally { URL.revokeObjectURL(url); }
}

/* ---------- sunetul: imprimanta și punctele ---------- */
class Sunet {
  constructor(mut) { this.mut = mut; }
  trezeste() { if (this.mut) return; try { this.c ||= new (window.AudioContext || window.webkitAudioContext)(); this.c.resume(); } catch (e) {} }
  ton(hz, t = .06, v = .05, f = 'sine') { if (this.mut || !this.c || this.c.state !== 'running') return; const o = this.c.createOscillator(), g = this.c.createGain(), a = this.c.currentTime; o.type = f; o.frequency.value = hz; g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(.0001, a + t); o.connect(g).connect(this.c.destination); o.start(a); o.stop(a + t); }
  gata() { try { this.c?.close(); } catch (e) {} }
}

/* ---------- bonul pe hârtie: același pe telefon și pe ecranul mare ---------- */
const aleBonului = (r, nume) => { // partenerii recunoscuți pe bon: pe rând sau în antet, când magazinul e partenerul
  const p = [r.partener, ...(r.parteneri || [])].flat().filter(Boolean).map(nume); return p.filter((x, i) => x.nume && p.findIndex(y => y.nume === x.nume) === i);
};
function hartie(citit, { nume, ai = [], incap = 8 }) {
  const toate = (citit.randuri || []).map(r => { const p = r.partener ? nume(r.partener) : null; return { ...r, p: p && ai.some(a => a.nume === p.nume) ? p : null }; }), alese = toate.length <= incap ? toate : (() => { const tin = new Set(toate.filter(r => r.p).slice(0, incap - 1)); for (const r of toate) if (tin.size < incap - 1) tin.add(r); return toate.filter(r => tin.has(r)); })();
  const ascunse = toate.length - alese.length, inAntet = ai.find(p => !toate.some(r => r.p && r.p.nume === p.nume)), semn = p => ` class="pt-r are" style="--c:${culoare(p.culoare)}"`;
  return `<div class="pt-hartie"><div class="pt-rola"><div class="pt-foaia">
    <div${inAntet ? semn(inAntet) : ' class="pt-r"'} data-fel="antet"><b>${esc(firma(citit.magazin) || 'Bon fiscal')}</b></div>
    <div class="pt-r mic"><span>${esc([ziua(citit.data), citit.ora].filter(Boolean).join(' · ') || 'data nu se citește')}</span></div><hr>
    ${alese.map(r => `<div${r.p ? semn(r.p) : ' class="pt-r"'}><span>${esc(r.text)}</span>${r.oprit ? '<small>fără Coin</small>' : ''}<em>${bani(r.pret)}</em></div>`).join('')}
    ${ascunse > 0 ? `<div class="pt-r mic"><span>și încă ${nr(ascunse, 'produs', 'produse')}</span></div>` : ''}
    <hr>${citit.total > 0 ? `<div class="pt-r tot"><span>TOTAL</span><em>${bani(citit.total)} lei</em></div>` : ''}</div></div></div>`;
}
async function tipareste(h, { pas = 150, viu = () => true, tic = () => {} } = {}) { // hârtia iese rând cu rând, apoi rândul partenerului se aprinde
  const rola = h.firstElementChild, foaie = rola.firstElementChild, r = [...h.querySelectorAll('.pt-r')], repede = linistit();
  if (!repede) for (const x of r) { if (!viu()) return; rola.style.height = x.offsetTop + x.offsetHeight + 8 + 'px'; x.classList.add('iese'); tic(); await pauza(x.classList.contains('tot') ? pas * 2.4 : pas); }
  rola.style.height = foaie.offsetHeight + 'px'; if (!repede) await pauza(260); if (!viu()) return; rola.style.height = 'auto'; h.classList.add('gata');
  const a = h.querySelectorAll('.are'); for (const x of a) { if (!viu()) return; x.classList.add('aprins'); tic(true); if (!repede) await pauza(420); }
  if (a.length) h.classList.add('gasit'); return a[0] || null;
}

/* ---------- bonul, în pagina #/parteneri/bon: poza, citirea, hârtia, punctele ----------
   bonul(gazda, {partener, mut, api, laPuncte, laGata}) → {inchide}. partener(id) dă numele, culoarea și logoul.
   laPuncte(eu) vine o singură dată la un bon bun, chiar dacă omul a plecat din pagină. */
export function bonul(gazda, o = {}) {
  const trimite = o.api || (c => window.NP.post('/api/parteneri/bon', c)), sunet = new Sunet(o.mut ? o.mut() : false), $ = s => gazda.querySelector(s);
  let viu = true, cerere = 0, poza = null;
  const gaseste = x => typeof x === 'object' && x ? { ...o.partener?.(x.id), ...x } : o.partener?.(x) || { nume: String(x || ''), culoare: '#ff2fa8' };
  const alege = (text, cls, camera) => `<label class="btn ${cls} btn-lg">${camera ? ic('poza') : ''}<span>${text}</span><input type="file" accept="image/*"${camera ? ' capture="environment"' : ''} data-poza></label>`;
  const jos = () => scrollTo({ top: document.documentElement.scrollHeight, behavior: linistit() ? 'instant' : 'smooth' });
  const nota = t => `<p class="pb-mic">${t}</p>`;

  function inceput(spune = '') {
    cerere++; poza = null; gazda.innerHTML = `<div class="pb-start"><div class="pb-mini" aria-hidden="true"><b></b><i></i><i></i><u></u><i></i><s></s></div>
      <p class="pb-tx">Pune bonul pe masă, la lumină. Să se vadă tot, cu data și totalul.</p><p class="pb-rau" role="status">${esc(spune)}</p>${alege('Fă poza bonului', 'btn-primary', true)}${alege('Am deja poza', 'btn-ghost')}${nota('AI-ul citește poza. Noi nu o păstrăm.')}</div>`;
  }

  async function zboara(din, n) { // punctele pleacă de pe rândul partenerului în soldul de sus
    const am = document.getElementById('capPuncte'); if (linistit() || !din || !am?.offsetWidth) return;
    const a = din.getBoundingClientRect(), b = am.getBoundingClientRect(), cate = tine(Math.round(n), 5, 12), x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
    for (let i = 0; i < cate; i++) {
      const p = document.createElement('i'); p.className = 'pb-pct'; document.body.append(p); const x0 = a.left + a.width * (.12 + .76 * Math.random()), y0 = a.top + a.height / 2, dx = (Math.random() - .5) * 120;
      p.animate([{ transform: `translate(${x0}px,${y0}px) scale(.3)`, opacity: 0 }, { transform: `translate(${x0 + dx * .4}px,${y0 - 30}px) scale(1.1)`, opacity: 1, offset: .22 }, { transform: `translate(${x1}px,${y1}px) scale(.5)`, opacity: 1 }], { duration: 760, delay: i * 45, easing: 'cubic-bezier(.4,.1,.5,1)', fill: 'both' }).onfinish = () => { p.remove(); if (viu) sunet.ton(660 + i * 46, .09, .05); };
    }
    vibreaza([12, 40, 12]); await pauza(cate * 45 + 420);
  }

  async function citeste(date) {
    const eu = ++cerere, inca = () => viu && eu === cerere; poza = date; sunet.trezeste();
    gazda.innerHTML = `<div class="pb-citeste"><div class="pt-poza"><img src="${date}" alt="Poza bonului tău"><div class="pt-raze">${'<i></i>'.repeat(5)}</div><u></u></div><div class="pt-mers"><i></i>${NAVA}</div><p class="pt-zice" role="status"></p><button class="btn btn-ghost btn-sm" data-b="renunta">Renunță</button></div>`; scrollTo({ top: 0, behavior: 'instant' });
    const zice = ['AI-ul citește bonul', 'Caută magazinul și data', 'Ia produsele la rând', 'Caută partenerii Nibiru', 'Mai are puțin. Bonul e lung.'], z = $('.pt-zice'), img = $('.pt-poza'); let i = 0;
    const raze = () => { if (!inca() || !z.isConnected) return; for (const r of img.querySelectorAll('i')) r.style.cssText = `left:${8 + Math.random() * 24}%;top:${8 + Math.random() * 80}%;width:${28 + Math.random() * 36}%`; };
    const spus = () => { if (!inca() || !z.isConnected) return; z.textContent = zice[i]; z.classList.remove('da'); void z.offsetWidth; z.classList.add('da'); i++; if (i < zice.length) setTimeout(spus, i === zice.length - 1 ? 4200 : 2100); }; spus(); raze(); const c = setInterval(raze, 1300), t0 = Date.now();
    const cerut = trimite({ imagine: date }); let dat = false, tarziu = false; const daPuncte = r => { if (!dat && r?.ok && r.eu) { dat = true; o.laPuncte?.(r.eu, r); } };
    cerut.then(r => { if (tarziu || !inca()) daPuncte(r); }, () => {}); // a plecat din pagină sau răspunsul vine după termen: punctele tot ajung în sold
    const r = await Promise.race([cerut, pauza(TERMEN).then(() => { tarziu = true; return { ok: false, cod: 'ocupat' }; })]).catch(() => ({ ok: false, cod: 'retea' })); if (inca() && !linistit()) await pauza(Math.max(0, 900 - (Date.now() - t0))); clearInterval(c); if (!inca()) return daPuncte(r);
    const citit = r.citit && (r.citit.magazin || r.citit.randuri?.length) ? r.citit : null, ai = r.ok ? aleBonului(r, gaseste) : [], castig = r.ok && r.puncte > 0;
    gazda.innerHTML = `<div class="pb-gata">${citit ? `<div class="pt-fanta"></div>${hartie(citit, { nume: gaseste, ai: castig ? ai : [], incap: innerHeight < 780 ? 5 : 6 })}` : ''}<div class="pb-final"></div></div>`; const h = $('.pt-hartie'), f = $('.pb-final');
    if (h) { h.classList.toggle('faraPuncte', !castig); await tipareste(h, { pas: 130, viu: inca, tic: m => m ? sunet.ton(990, .22, .07) : sunet.ton(190 + Math.random() * 60, .035, .035, 'square') }); if (!inca()) return daPuncte(r); }
    if (castig) {
      poza = null; const lista = (r.parteneri?.length ? r.parteneri : [{ id: r.partener, puncte: r.puncte }]).map(gaseste), s = Number(r.suma), total = Number(citit?.total), mai = s > 0 && total - s > .005;
      f.innerHTML = `<p class="pb-plus"><b>+${fmt(r.puncte)}</b> ${r.puncte === 1 ? 'punct' : de(r.puncte) + 'puncte'}</p>
        <div class="pb-ale">${lista.map(p => `<div class="prt-r">${disc(p)}<span><b>${esc(p.nume)}${p.multiplu ? ` ×${fmt(p.multiplu)}` : ''}</b>${p.suma > 0 ? `<small>${bani(p.suma)} lei</small>` : ''}</span><em>${puncte(p.puncte)}</em></div>`).join('')}</div>
        ${mai ? nota(`Am socotit ${bani(s)} lei din ${bani(total)}. Garanția, pungile, alcoolul și tutunul nu aduc Nibiru Coin.`) : ''}
        <button class="btn btn-primary btn-lg" data-b="gata">Gata</button><button class="btn btn-ghost btn-lg" data-b="altul">Alt bon</button>${nota('Reclamă. Parteneri și rate de exemplu.')}`;
      f.classList.add('da'); jos(); await pauza(linistit() ? 0 : 380); if (inca()) await zboara($('.pb-plus'), r.puncte); daPuncte(r);
    } else {
      const k = felul(r), casa = k === 'folosit' && /cas[ăa]/i.test(r.motiv || ''), [t, p, iar] = casa ? ['Ai luat deja Nibiru Coin', r.motiv] : DE_CE[k]; vibreaza(30); sunet.ton(220, .25, .05); if (!iar) poza = null;
      f.innerHTML = `<h2>${t}</h2><p class="pb-tx">${esc(SPUNE_SERVERUL.includes(k) && (propozitie(r.motiv) || propozitie(r.mesaj)) || p)}</p>${iar ? '<button class="btn btn-primary btn-lg" data-b="iar">Trimite din nou</button>' : alege('Altă poză', 'btn-primary', true)}<button class="btn btn-ghost btn-lg" data-b="gata">Înapoi la parteneri</button>`;
      f.classList.add('da'); jos();
    }
  }

  const schimb = async e => { if (!e.target.matches('[data-poza]')) return; const f = e.target.files[0]; e.target.value = ''; if (!f) return; const d = await micsoreaza(f); if (!viu) return; d ? citeste(d) : inceput('Nu putem deschide poza asta. Alege alta.'); };
  const apas = e => { if (e.target.closest('label')) sunet.trezeste(); const b = e.target.closest('[data-b]')?.dataset.b; if (!b) return; sunet.trezeste(); if (b === 'iar') poza && citeste(poza); else if (b === 'gata') o.laGata?.(); else { inceput(); scrollTo({ top: 0, behavior: 'instant' }); } };
  gazda.addEventListener('change', schimb); gazda.addEventListener('click', apas); inceput();
  return { citeste, inchide() { if (!viu) return; viu = false; sunet.gata(); gazda.removeEventListener('change', schimb); gazda.removeEventListener('click', apas); gazda.innerHTML = ''; } };
}

/* ---------- drumul până la Nibiru: racheta stă unde a ajuns anul ---------- */
export function drumul(el, zile) {
  const z = Math.max(0, zile | 0), p = tine(1 - z / AN, .04, .93), linie = 'M14 96C70 112 96 62 148 64S226 96 286 46';
  el.innerHTML = `<h2>${z ? `<b>${fmt(z)}</b> ${z === 1 ? 'zi' : de(z) + 'zile'}<br>până la Nibiru` : 'Nibiru e deschis'}</h2>
    <div class="pt-drum" aria-hidden="true"><svg viewBox="0 0 340 120"><path class="tot" d="${linie}"/><path class="mers" d="${linie}"/></svg><img src="${PLANETA}" alt="">${NAVA}</div>`;
  const d = el.querySelector('.pt-drum'), c = d.querySelector('.mers'), nava = d.querySelector('.pt-nava'), L = c.getTotalLength(), asaza = q => { const a = c.getPointAtLength(L * q), b = c.getPointAtLength(L * Math.min(1, q + .02)), u = Math.atan2(b.y - a.y, b.x - a.x); c.style.strokeDasharray = `${L * q} ${L}`; nava.style.left = a.x / 3.4 + '%'; nava.style.top = a.y / 1.2 + '%'; nava.style.transform = `translate(-50%,-50%) rotate(${u}rad)`; };
  if (linistit()) return asaza(p); const t0 = performance.now(); asaza(.001);
  (function pasul(t) { if (!d.isConnected) return; const q = tine((t - t0) / 1300, 0, 1); asaza(Math.max(.001, p * (1 - (1 - q) ** 3))); if (q < 1) requestAnimationFrame(pasul); })(t0);
}

/* ---------- ecranul mare, 1920×1080 ---------- */
export function scena(el, { cale = '/api/parteneri/scena', ritm = 2500 } = {}) {
  stil(); let viu = true, semn = null, pus = false, tipar = 0, arat = 0; el.classList.add('pt-scena'); const $ = s => el.querySelector(s);
  el.innerHTML = `<div class="st"><h1>Cumperi la parteneri, strângi Nibiru Coin</h1><div class="pt-cifra"><b>0</b><span></span></div><ul></ul><p class="zile"></p><div style="display:flex;align-items:center;gap:18px">${reclama}<span style="font-size:26px;font-weight:700">Parteneri și rate de exemplu.</span></div></div><div class="dr"><div class="pt-fanta"></div><div class="loc"></div></div>`;
  function urca(la) { const b = $('.pt-cifra b'), din = arat, t0 = performance.now(); arat = la; if (din === la || linistit()) { b.textContent = fmt(la); return; } b.classList.remove('salt'); void b.offsetWidth; b.classList.add('salt'); (function p(t) { if (!viu || arat !== la) return; const q = tine((t - t0) / 900, 0, 1); b.textContent = fmt(din + (la - din) * (1 - (1 - q) ** 3)); if (q < 1) requestAnimationFrame(p); })(t0); }
  async function ultimul(D) {
    const u = D.ultima, loc = $('.loc'), eu = ++tipar, inca = () => viu && eu === tipar, gaseste = x => typeof x === 'object' && x ? gaseste(x.id || x.nume) : D.pePartener.find(p => p.id === x || p.nume === x) || { nume: String(x || ''), culoare: '#ff2fa8' };
    if (!u) { loc.innerHTML = `<div class="gol">${ic('bon')}<h2>Arată cardul la casă.</h2></div>`; return; }
    const p = gaseste(u.partener), toti = aleBonului(u, gaseste), jos = `<div class="rez"><b>+${fmt(u.puncte)}</b><span>${u.puncte === 1 ? 'punct' : de(u.puncte) + 'puncte'}<small>${esc(u.porecla)}</small><small>${esc(toti.map(x => x.nume).join(' și ') || p.nume)}</small></span></div>`, are = u.citit && (u.citit.magazin || u.citit.randuri?.length);
    const c = are && u.citit.randuri?.length === 1 && !u.citit.randuri[0].partener ? { ...u.citit, randuri: [{ ...u.citit.randuri[0], text: String(u.citit.randuri[0].text).replace(/^Alte /, '') }] } : u.citit; loc.innerHTML = (are ? hartie(c, { nume: gaseste, ai: toti, incap: 8 }) : hartie({ magazin: p.nume, data: cand(u.la), randuri: [] }, { nume: gaseste, ai: [p] })) + jos;
    const h = loc.querySelector('.pt-hartie'); h.classList.toggle('rar', h.querySelectorAll('.pt-r').length < 8); if (!are) { h.classList.add('cod'); h.querySelectorAll('hr,.tot').forEach(x => x.remove()); h.querySelector('.pt-foaia').insertAdjacentHTML('beforeend', `<div class="pt-r"><span>${esc(u.ce)}</span></div>`); }
    await pauza(pus ? 250 : 900); if (!inca()) return; await tipareste(h, { pas: 210, viu: inca }); if (inca()) { loc.querySelector('.rez').classList.add('da'); urca(D.total.cumparari); }
  }
  async function trage() {
    if (!viu) return; try { const D = await (await fetch(cale, { cache: 'no-store' })).json(); if (D.ok !== false && D.total) {
      D.pePartener ||= []; const n = D.total.cumparari, s = JSON.stringify(D.ultima), max = Math.max(1, ...D.pePartener.map(p => p.cumparari));
      $('.pt-cifra span').textContent = n === 1 ? 'cumpărare dovedită' : de(n) + 'cumpărări dovedite'; $('.zile').innerHTML = D.zile > 0 ? `<b>${fmt(D.zile)}</b> ${D.zile === 1 ? 'zi' : de(D.zile) + 'zile'} până la Nibiru` : 'Nibiru e deschis';
      const ales = [...D.pePartener].sort((a, b) => b.cumparari - a.cumparari).slice(0, 5), l = D.pePartener.filter(p => ales.includes(p)).map(p => `<li>${sigla(p)}<span>${esc(p.nume)}</span><u style="--c:${aproapeNegru(p.culoare) ? '#f8eefc' : culoare(p.culoare)};--p:${p.cumparari / max}"></u><b>${fmt(p.cumparari)}</b></li>`).join(''); if ($('ul')._h !== l) { $('ul')._h = l; $('ul').innerHTML = l; }
      if (s !== semn) { semn = s; if (!D.ultima || !D.ultima.citit && /^La casă/.test(D.ultima.ce || '')) urca(n); ultimul(D); } else if (!tipar || arat > n) urca(n); pus = true;
    } } catch (e) {}
    setTimeout(trage, ritm);
  }
  trage(); return () => { viu = false; el.classList.remove('pt-scena'); el.innerHTML = ''; };
}
