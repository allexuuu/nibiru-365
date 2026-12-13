/* „Prieteni”: cardul de pe Acasă și ecranul cu două module, prietenii tăi (prin cod) și căutarea de oameni (doar 18+; sub 18 ani, clanul).
   Ruta: #/prieteni. Datele vin din A.planeta și A.oameni; aici doar le arătăm. */
(function () {
  'use strict';
  const A = window.Arcade; if (!A?.ui || !A.planeta) return;
  const R = A.screens, { esc, ic } = A.ui, { $ } = A.U, { glob } = A.planeta.piese, v0 = '<section class="screen view" data-screen="prieteni"><div class="wrap" id="v-prieteni"></div></section>';
  A.views.push('prieteni'); A.tabOf.prieteni = 'home'; $('main').insertAdjacentHTML('beforeend', v0);
  const matur = () => A.np.varsta === '18', cauta = () => matur() && !!A.oameni, ai = () => A.planeta.prieteni?.() || [], vesti = () => cauta() && A.oameni.vesti?.() || { mesaje: 0, saluturi: 0 };
  const poza = n => `<img src="/nibiru/oameni/poze/${n}.webp" alt="" draggable="false">`, sag = '<svg class="pri-sag" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.500 12h15M13 5.500l6.500 6.500-6.500 6.500"/></svg>';
  const cati = n => n === 1 ? 'un prieten' : `${n}${n % 100 > 19 || n && n % 100 === 0 ? ' de' : ''} prieteni`, mesaje = n => n === 1 ? 'Un mesaj nou' : `${n}${n % 100 > 19 ? ' de' : ''} mesaje noi`;

  A.prieteni = {
    card() {
      const l = ai(), w = vesti(), sub = w.mesaje ? mesaje(w.mesaje) : w.saluturi ? (w.saluturi === 1 ? 'Te-a salutat cineva' : `Te-au salutat ${w.saluturi}`) : cauta() ? 'Ai tăi și oameni noi' : l.length ? `Ai ${cati(l.length)}` : 'Adaugă-i pe ai tăi';
      const fete = cauta() ? ['camille', 'hugo', 'ioana'].map(n => `<span>${poza(n)}</span>`).join('') : (l.length ? l.slice(0, 3).map(p => p.planeta) : ['Zarva', 'Busola', 'Vatra']).map(n => glob(n)).join('');
      return `<span class="pri-t"><b>Prieteni</b><small>${sub}</small></span><span class="pri-fete" aria-hidden="true">${fete}</span>${sag}`;
    }
  };

  const v = $('#v-prieteni'); let cerut = 0;
  R.prieteni = () => {
    if (!A.np.varsta) return; if (A.np.copil) return void location.replace('#/home');
    const l = ai(), w = vesti(), eu = A.planeta.gata()?.zi || 'Taina';
    const unu = `<article class="pri-mod" data-go="${l.length ? 'planeta/prieteni' : 'planeta/cod'}"><div class="pri-sus"><div><h2>Prietenii tăi</h2><p>${l.length ? `Ai ${cati(l.length)}. Jucați dueluri împreună.` : 'Îi adaugi cu un cod, când sunteți unul lângă altul.'}</p></div>
        <div class="pri-plan">${l.length ? l.slice(0, 4).map(p => `<span>${glob(p.planeta)}<small>${esc(p.porecla)}</small></span>`).join('') : `<span>${glob(eu)}<small>Tu</small></span><span><i>+</i></span><span><i>+</i></span><span><i>+</i></span>`}</div></div>
      <div class="pri-jos">${l.length ? '<button class="pri-b" data-go="planeta/prieteni">Vezi prietenii</button><button class="pri-b gol" data-go="planeta/cod">Adaugă</button>' : '<button class="pri-b" data-go="planeta/cod">Adaugă un prieten</button>'}</div></article>`;
    const doi = cauta() ? `<article class="pri-mod roz" data-go="oameni"><div class="pri-sus"><div><h2>Găsește prieteni</h2><p>Oameni din orice oraș care merg la Beach, Please!</p></div><div class="pri-teanc" aria-hidden="true">${['camille', 'hugo', 'ioana'].map(poza).join('')}</div></div>
      <div class="pri-jos"><button class="pri-b" data-go="oameni">${w.saluturi && !w.mesaje ? 'Vezi cine te-a salutat' : 'Caută oameni'}</button>${w.mesaje ? `<button class="pri-b gol" data-go="oameni/mesaje">${mesaje(w.mesaje)}</button>` : ''}</div></article>`
      : `<article class="pri-mod roz" data-go="orbita/clan"><div class="pri-sus"><div><h2>Clanul tău</h2><p>Vă adunați Stardust-ul și urcați împreună în Orbita.</p></div><div class="pri-echipaj" aria-hidden="true">${'<img src="/nibiru/img/astronaut.webp" alt="">'.repeat(3)}</div></div>
      <div class="pri-jos"><button class="pri-b" data-go="orbita/clan">Vezi clanul</button></div></article>`;
    const h = `<div class="vhead ac-cap"><button class="iconbtn" data-go="home" aria-label="Înapoi">${ic('back')}</button><h1>Prieteni</h1></div>${unu}${doi}${cauta() ? '<p class="ac-nota">Pozele sunt de exemplu, făcute cu AI. Căutarea e doar de la 18 ani.</p>' : ''}`;
    if (v._h !== h) { v._h = h; v.innerHTML = h; }
    if (Date.now() - cerut > 4000) { cerut = Date.now(); Promise.allSettled([A.planeta.citeste(), cauta() && A.oameni.citeste?.()]).then(() => { if (A.screen === 'prieteni') R.prieteni(); }); }
  };
  A.on('varsta:change', () => { v._h = null; cerut = 0; });
})();
