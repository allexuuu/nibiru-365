/* Nibiru Play: legătura cu serverul. Contractul complet e în CONTRACT.md */
(function () {
  const KEY = 'np_jucator';
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  const put = v => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch (e) {} };
  async function call(metoda, cale, corp) {
    const j = get(), h = { 'content-type': 'application/json' }; if (j && j.token) h.authorization = 'Bearer ' + j.token;
    let r; try { r = await fetch(cale, { method: metoda, headers: h, body: corp === undefined ? undefined : JSON.stringify(corp), cache: 'no-store' }); } catch (e) { return { ok: false, cod: 'retea', mesaj: 'Nu avem semnal. Mai încearcă.' }; }
    let d; try { d = await r.json(); } catch (e) { d = { ok: false, cod: 'server', mesaj: 'Serverul nu răspunde corect.' }; }
    if (r.status === 401 && d.cod === 'jucator_necunoscut' && (get() || {}).token === (j || {}).token) put(null);
    return d;
  }
  window.NP = {
    jucator: get, uita: () => put(null),
    get: c => call('GET', c), post: (c, b) => call('POST', c, b || {}),
    /* intră o singură dată; a doua oară întoarce același jucător */
    async intra(date) { const j = get(); if (j && j.token) { const r = await call('GET', '/api/eu'); if (r.ok || r.cod === 'retea') return r; } const r = await call('POST', '/api/intra', date || {}); if (r.ok) put({ id: r.eu.id, token: r.token }); return r; },
    /* starea sălii: flux (SSE); dacă tace 6 secunde sau cade, cerem noi starea la 2 secunde. cb(stare).
       {marca:true}: cu sponsor, doar la 18 ani sau pe ecranul mare */
    asculta(cb, { marca = false } = {}) {
      const q = marca ? '?marca=1' : ''; let es = null, viu = true, mut = false, ultim = 0, deschisLa = 0, cerutLa = 0, inCurs = false, acum = 0;
      const da = s => { if (!viu || !s || s.ok === false || (s.acum < acum && acum - s.acum < 10000)) return; acum = s.acum; cb(s); };   // ce a sosit târziu nu mai contează
      const deschide = () => { if (es) es.close(); deschisLa = Date.now(); try { es = new EventSource('/api/flux' + q); } catch (e) { es = null; mut = true; return; }
        es.onmessage = e => { ultim = Date.now(); mut = false; let s; try { s = JSON.parse(e.data); } catch (x) { return; } da(s); }; es.onerror = () => { mut = true; }; };
      const paza = setInterval(() => {
        const t = Date.now(); if (!mut && t - Math.max(ultim, deschisLa) > (ultim > deschisLa ? 6000 : 2500)) mut = true;
        if (!mut) return;
        if (!inCurs && t - cerutLa >= 2000) { inCurs = true; cerutLa = t; call('GET', '/api/stare' + q).then(da).finally(() => { inCurs = false; }); }
        if (t - deschisLa > 15000) deschide();   // fluxul înghețat sau refuzat: mai încercăm din când în când
      }, 400);
      deschide();
      return () => { viu = false; clearInterval(paza); if (es) es.close(); };
    }
  };
})();
