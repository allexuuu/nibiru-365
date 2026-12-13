/* Duelul din sală, peste pagina deschisă (/live și aplicația). Telefonul tace: sunetul vine din boxele sălii.
   GET /api/duel/sala la 1,5 secunde cât pagina e vizibilă. Nu schimbă nimic din pagina de dedesubt. */
(function () {
  'use strict';
  const NP = window.NP; if (!NP) return;
  const app = () => window.Arcade, esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  if (!document.querySelector('link[href$="duel/duel.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/nibiru/duel/duel.css'; document.head.append(l); }
  const PAS = 1500; let el = null, r = null, dif = 0, inchisa = '', rau = '', trimit = false, ceas = 0, cer = false, semn = '';
  const acum = () => Date.now() + dif, mare = l => l.toUpperCase(), vibreaza = t => { try { navigator.vibrate?.(t); } catch (e) {} };
  // în aplicație nu acoperă un joc pornit și nici alegerea vârstei
  const liber = () => { const A = app(); return !document.hidden && NP.jucator() && !(A && (A.np?.copil || document.querySelector('#splash') || A.games?.[A.screen])); };

  async function intreaba() {
    clearTimeout(ceas); if (cer) return; let peste = PAS;
    if (liber()) {
      cer = true; const x = await NP.get('/api/duel/sala').catch(() => null); cer = false;
      if (x?.ok) { dif = x.acum - Date.now(); if (x.runda?.id !== r?.id) rau = ''; r = x.runda; if (r) { const ram = r.seTerminaLa - acum(); if (ram > 0) peste = Math.min(PAS, ram + 40 + Math.random() * 120); } }   // la schimbarea fazei cerem imediat, dar nu toți odată
      else if (x?.cod === 'adresa') peste = 20000;
    }
    arata(); clearTimeout(ceas); ceas = setTimeout(intreaba, peste);
  }

  const titlu = s => esc(s).replace(/[^\s]+-[^\s]+/g, m => `<span style="white-space:nowrap">${m}</span>`);
  const disc = (l, buton, plin, cop = '') => `<${buton ? `button data-ds="alege" data-v="${l}" aria-label="Aleg piesa ${mare(l)}"` : 'div aria-hidden="true"'} class="du-disc du-${l}${plin ? ' canta' : ''}"><span class="du-vin"></span>${cop}<b>${cop ? '' : mare(l)}</b></${buton ? 'button' : 'div'}>`;
  function corp() {
    const f = r.faza, z = r.rezultat;
    if (f === 'rezultat' && z) {
      const c = z.castiga, ales = r.ales, al = ales && z[ales]?.nume, t = !r.voturi ? 'Nu a ales nimeni.' : c === 'egal' ? 'Egalitate.' : `Sala a ales „${titlu(z[c].nume)}”.${ales === c ? ' Și tu.' : ''}`;
      return `<div class="ds-corp">${c === 'egal' ? '' : `<div class="ds-unu">${disc(c, 0, 0, r.coperta ? `<img class="du-cop" src="${esc(r.coperta)}" alt="">` : '')}</div>`}<h2>${t}</h2>${al && ales !== c ? `<p>Tu ai ales „${titlu(al)}”.</p>` : ''}</div><div class="ds-jos"><button class="ds-btn roz" data-ds="mele">Vezi duelurile tale</button><button class="ds-btn" data-ds="inchide">Închide</button></div>`;
    }
    if (r.ales) return `<div class="ds-corp"><div class="ds-unu">${disc(r.ales)}</div><h2>Ai ales ${mare(r.ales)}.</h2><p>Uită-te la ecran.</p></div>`;
    if (f === 'a') return `<div class="ds-corp"><div class="ds-unu">${disc('a', 0, 1)}</div><h2>Se aude piesa A</h2>${r.grup ? '<p>Alegi după ce auzi piesa B.</p>' : `<div class="ds-intreb"><h3>${esc(r.intrebare)}</h3><div class="ds-but"><button class="ds-btn" data-ds="grup" data-v="da">Da</button><button class="ds-btn" data-ds="grup" data-v="nu">Nu</button></div></div>`}<p class="ds-rau" role="alert"></p></div>`;
    if (f === 'b' || f === 'alegi') return `<div class="ds-corp" style="padding-top:26px"><h2>Pe care ai <span style="white-space:nowrap">asculta-o</span> încă o dată?</h2><div class="ds-doua">${disc('a', 1)}${disc('b', 1)}</div><p class="ds-rau" role="alert"></p></div>`;
    return '';
  }
  function arata() {
    const h = r && r.poate && r.id !== inchisa && liber() && (el || r.ales || r.faza !== 'rezultat') ? corp() : '';   // cine nu a fost la duel nu primește doar rezultatul
    if (!h) { if (el) { el.remove(); el = null; semn = ''; } return; }
    if (!el) { app()?.duel?.taci(); el = document.createElement('div'); el.className = 'du-sala'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Duelul din sală'); el.tabIndex = -1; document.body.append(el); el.focus({ preventScroll: true }); vibreaza([40, 60, 40]); requestAnimationFrame(timpul); }
    if (h !== semn) { semn = h; el.innerHTML = `<div class="ds-timp" aria-hidden="true"><i></i></div>${r.faza === 'rezultat' ? '' : '<button class="ds-x" data-ds="inchide" aria-label="Închide"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'}${h}`; aseaza(); }
    el.querySelector('.ds-doua .du-b')?.classList.toggle('canta', r.faza === 'b');   // se vede care piesă se aude acum
    const e = el.querySelector('.ds-rau'); if (e && e.textContent !== rau) e.textContent = rau;
  }
  const DURATA = { a: 7000, b: 7000, alegi: 6000 };   // doar pentru linia de sus; fazele le hotărăște serverul
  function timpul() { if (!el) return; const i = el.querySelector('.ds-timp i'), d = DURATA[r?.faza]; el.querySelector('.ds-timp').style.visibility = d ? '' : 'hidden'; if (d) i.style.transform = `scaleX(${Math.max(0, Math.min(1, (r.seTerminaLa - acum()) / d))})`; requestAnimationFrame(timpul); }
  function aseaza() { const x = el?.querySelector('.ds-doua'); if (!x) return; const w = x.clientWidth, h = x.clientHeight; if (w && h) x.style.setProperty('--d', Math.floor(Math.min(w * .74, h, w + h - Math.sqrt(2 * w * h)) - 6) + 'px'); }
  addEventListener('resize', aseaza);

  async function trimite(cale, date, bun) {
    if (trimit) return; trimit = true; const id = r?.id, x = await NP.post(cale, date); trimit = false; if (r?.id !== id) return;
    if (x.ok) { rau = ''; bun(x); } else { rau = x.cod === 'retea' ? 'Nu avem semnal. Mai încearcă.' : x.mesaj || 'Nu a ajuns. Mai încearcă.'; if (['inchisa', 'deja'].includes(x.cod)) intreaba(); } arata();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest?.('.du-sala [data-ds]'); if (!b || !r) return; const ce = b.dataset.ds, v = b.dataset.v;
    if (ce === 'alege') { vibreaza([12, 30, 24]); trimite('/api/duel/sala/alege', { runda: r.id, ales: v }, x => { r = { ...r, ales: x.ales || v }; }); }
    else if (ce === 'grup') { vibreaza(12); trimite('/api/duel/grup', { raspuns: v }, () => { r = { ...r, grup: v }; app()?.duel?.incarca(); }); }
    else { inchisa = r.id; arata(); if (ce === 'mele') app() ? app().nav('piesa') : location.assign('/nibiru/#/piesa'); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) intreaba(); });
  setTimeout(intreaba, 600);
})();
