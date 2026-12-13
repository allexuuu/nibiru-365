// „Cu cine mergi?”: căutarea de oameni, doar de la 18 ani. Înțelegerea e în CONTRACT-OAMENI.md.
// Fișa ține profilul rotunjit cât e activă, fiindcă din el iese potrivirea. Nimeni nu primește de aici vârsta, cifrele din profil sau id-ul din joc.
import fs from 'node:fs';
import { Eroare, litere } from './unelte.mjs';
import { profilCurat, compara } from './planeta.mjs';
import { potrivire, profil, rotunjit } from '../public/nibiru/planeta/motor.mjs';
import { oras, numeTara, TARI } from '../public/nibiru/oameni/orase.mjs';
import { FESTIVALURI, CAUT, LIMBI, SEMNE, MOTIVE, MAX_SEMNE, MAX_TEXT, numeBun, numeDin } from '../public/nibiru/oameni/liste.mjs';

const nu = (http, cod, mesaj) => { throw new Eroare(http, cod, mesaj); };
const MINUT = 60_000, ORA = 60 * MINUT, ZI = 24 * ORA, ODATA = 30, MAX_MESAJE = 200, DIN_MESAJE = 20, RAPORTARI_ASCUNS = 3; // câți oameni într-o căutare, câte mesaje rămân, câte ajung la organizator
const LIMITE = { fisa: [20, ZI, 'Ai schimbat fișa de multe ori azi. Mai încearcă mâine.'], cauta: [200, ORA, 'Ai căutat de prea multe ori. Mai încearcă peste o oră.'], saluta: [100, ZI, 'Ai salutat 100 de oameni azi. Continuă mâine.'], scrie: [20, MINUT, 'Scrii prea repede. Așteaptă puțin.'], raporteaza: [10, ZI, 'Ai trimis multe raportări azi. Mai încearcă mâine.'] };
const are = (o, k) => !!o && typeof k === 'string' && Object.hasOwn(o, k);
const tara = f => f.oras.slice(0, 2), deArata = cod => { const { alt, ...o } = oras(cod) ?? oras(cod.slice(0, 2) + '-alt') ?? { cod, nume: '', tara: '', numeTara: '' }; return o; }; // „fr-paris” → fr; un oraș scos din listă rămâne „Alt oraș din …”

/* ---------- ce vine de la telefon ---------- */
const alese = (v, L, min, max, cod, mesaj) => (Array.isArray(v) && v.length >= min && v.length <= max && v.every(x => L.some(y => y.cod === x)) ? L.filter(y => v.includes(y.cod)).map(y => y.cod) : nu(400, cod, mesaj)); // doar coduri din listă, fără repetări, în ordinea listei
const unul = (v, L) => (v === undefined || v === null || v === '' ? null : L.includes(v) ? v : nu(400, 'filtru', 'Alege din listă.'));
export function fisaCurata(c, veche) {
  return {
    nume: numeBun(c.nume) || nu(400, 'nume', 'Scrie prenumele tău: 2 până la 16 litere, fără cifre și fără linkuri.'), oras: oras(c.oras)?.cod ?? nu(400, 'oras', 'Alege orașul din listă.'),
    festivaluri: alese(c.festivaluri, FESTIVALURI, 1, FESTIVALURI.length, 'festivaluri', 'Alege la ce festival mergi.'), caut: alese(c.caut, CAUT, 1, CAUT.length, 'caut', 'Alege ce cauți.'),
    limbi: alese(c.limbi, LIMBI, 1, LIMBI.length, 'limbi', 'Alege cel puțin o limbă.'), semne: alese(c.semne ?? [], SEMNE, 0, MAX_SEMNE, 'semne', `Alege cel mult ${MAX_SEMNE}.`),
    profil: c.profil === undefined && veche ? veche.profil : profilCurat(c.profil)
  };
}
// o singură linie, fără caractere de control sau invizibile; semnele < și > rămân, pagina le arată ca text
export function textBun(v) {
  const t = typeof v === 'string' && v.length <= 8 * MAX_TEXT ? v.toWellFormed().normalize('NFC').replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ').replace(/(?!‍)\p{Cf}/gu, '').replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/\s+/g, ' ').trim() : v;
  if (typeof t !== 'string' || !t.replace(/[‍ᅟᅠㅤﾠ⠀\s\p{M}]/gu, '')) nu(400, 'text', 'Scrie întâi mesajul.');
  return [...t].length <= MAX_TEXT ? t : nu(400, 'text', `Mesajul e prea lung: cel mult ${MAX_TEXT} de caractere.`);
}

export class Oameni {
  /* joc: motorul sălii; exemple: oamenii inventați, deja cu profil; salveaza(): scrie starea pe disc chiar acum */
  constructor(joc, { exemple = [], salveaza = () => {} } = {}) { this.joc = joc; this.salveaza = salveaza; this.limite = new WeakMap(); this.exemple = new Map(exemple.map(f => [f.id, f])); }
  /* fise: pe id public; ale: jucător → fișă; saluturi: cui → de la cine; trecuti, rupti: cine → pe cine; perechi; pe jucători: blocati, raportari, scosi.
     O stare veche n-are câmpul; „Pregătește scena” îl golește odată cu jucătorii */
  get S() { const s = (this.joc.S.oameni ??= {}); s.nr ??= 0; for (const k of ['fise', 'ale', 'saluturi', 'trecuti', 'rupti', 'perechi', 'blocati', 'raportari', 'scosi']) s[k] ??= {}; return s; }
  get cuExemple() { return this.joc.S.setari.oameniExemplu !== false; }
  anunta() { this.S.nr++; this.joc.noteaza('oameni', {}); } // ca la planetă: în registru și în starea publică ajunge doar că e o veste
  peTacute() { this.joc.S.n++; }
  limita(j, ce) {
    const [cate, cat, mesaj] = LIMITE[ce], t = this.joc.acum(), l = this.limite.get(j) ?? {}; l[ce] = (l[ce] ?? []).filter(x => t - x < cat); this.limite.set(j, l);
    if (l[ce].length >= cate) nu(429, 'prea_des', mesaj); l[ce].push(t);
  }

  /* ---------- cine pe cine vede ---------- */
  permis(j) { if (j?.varsta !== '18') nu(403, 'varsta', 'Căutarea de oameni e de la 18 ani.'); if (this.joc.S.jucatori[j.id] !== j) nu(401, 'jucator_necunoscut', 'Intră din nou în joc.'); } // după „Pregătește scena”, id-ul lui poate fi deja al altcuiva
  aMea(j) { this.permis(j); const S = this.S; return S.fise[S.ale[j.id]] ?? null; }
  fisa_(j) { return this.aMea(j) ?? nu(409, 'fara_fisa', 'Completează întâi fișa.'); }
  activa(j) { const f = this.fisa_(j); return this.S.scosi[j.id] ? nu(403, 'verificare', 'Ne uităm peste fișa ta. Revino mai târziu.') : f; }
  ia(id) { return are(this.S.fise, id) ? this.S.fise[id] : this.exemple.get(id) ?? null; }
  vizibil(f) { return f.exemplu ? this.cuExemple : !f.pauza && !this.S.scosi[f.j] && this.joc.S.jucatori[f.j]?.varsta === '18'; }
  blocat(id, f) { const B = this.S.blocati; return !!(B[id]?.includes(f.j ?? f.id) || (f.j && (B[f.j]?.includes(id) || this.joc.planeta?.blocat(id, f.j)))); }
  liber(eu, f) { return f.id !== eu.id && this.vizibil(f) && !this.S.rupti[eu.id]?.[f.id] && !this.blocat(eu.j, f); }
  gaseste(eu, id) { const f = this.ia(id); return f && this.liber(eu, f) ? f : nu(404, 'om', 'Nu mai e în căutare.'); } // blocat, ascuns, șters sau inventat: același răspuns
  // cine m-a salutat și n-a primit încă răspuns
  saluturile(eu) { const S = this.S, T = S.trecuti[eu.id]; return Object.keys(S.saluturi[eu.id] ?? {}).map(id => S.fise[id]).filter(f => f && !T?.[f.id] && this.liber(eu, f)); }

  /* ---------- fișa ---------- */
  fisa(j, c = {}) {
    this.permis(j); const S = this.S, veche = this.aMea(j), f = fisaCurata(c, veche), id = veche?.id ?? 'o' + litere(10); if (!veche || Object.keys(f).some(k => JSON.stringify(f[k]) !== JSON.stringify(veche[k]))) this.limita(j, 'fisa'); // altfel, schimbând planeta la nesfârșit, din procente s-ar afla profilul altora
    S.fise[id] = { id, j: j.id, la: this.joc.acum(), pauza: false, ...veche, ...f }; S.ale[j.id] = id; this.peTacute(); return { fisa: this.fisaPublica(j) };
  }
  fisaPublica(j) { const f = this.aMea(j); return f && { nume: f.nume, oras: deArata(f.oras), festivaluri: f.festivaluri, caut: f.caut, limbi: f.limbi, semne: f.semne, planeta: f.profil.zi, festival: f.profil.fest, pauza: f.pauza, ascunsa: !!this.S.scosi[j.id] }; }
  pauza(j, { da } = {}) { const f = this.fisa_(j); if (typeof da !== 'boolean') nu(400, 'raspuns', 'Alege din nou.'); f.pauza = da; this.peTacute(); return { fisa: this.fisaPublica(j) }; }
  ecran(j) { const f = this.aMea(j); return { fisa: this.fisaPublica(j), perechi: f ? this.perechile(f).map(p => this.pereche(f, p)).sort((a, b) => (b.ultimul?.la ?? b.la) - (a.ultimul?.la ?? a.la)) : [], saluturi: f ? this.saluturile(f).length : 0, exemple: this.cuExemple }; }
  // în „eu”: ce e nou pentru mine. Perechile cu oameni de exemplu nu dau vești
  vesti(j) { const f = this.aMea(j), P = f ? this.perechile(f) : []; return { mesaje: P.reduce((s, p) => s + this.necitite(f, p), 0), saluturi: f ? this.saluturile(f).length : 0, perechi: P.filter(p => p.citit[f.id] === undefined).length }; }

  /* ---------- teancul ---------- */
  om(eu, f, salut = false) { const c = compara(eu.profil, f.profil); return { id: f.id, nume: f.nume, planeta: f.profil.zi, festival: f.profil.fest, oras: deArata(f.oras), festivaluri: f.festivaluri, caut: f.caut, limbi: f.limbi, semne: f.semne, procent: c.procent, comune: c.comune, explicatie: c.explicatie, teASalutat: salut, exemplu: !!f.exemplu, ...(f.poza && { poza: f.poza }) }; }
  cauta(j, c = {}) {
    const eu = this.activa(j), S = this.S, o = unul(c.oras, [c.oras].filter(x => oras(x))), t = o ? o.slice(0, 2) : unul(c.tara, TARI)?.toLowerCase() ?? null;
    const [fest, caut, limba] = [['festival', FESTIVALURI], ['caut', CAUT], ['limba', LIMBI]].map(([k, L]) => unul(c[k], L.map(x => x.cod))); this.limita(j, 'cauta');
    const T = S.trecuti[eu.id] ?? {}, P = new Set(this.perechile(eu, true).flatMap(p => p.oameni)), salut = new Set(this.saluturile(eu)), aici = { oameni: 0, exemple: 0 }, inTara = { ...aici }, lume = { ...aici }, L = [];
    for (const F of [Object.values(S.fise), this.cuExemple ? this.exemple.values() : []]) for (const f of F) {
      if ((fest && !f.festivaluri.includes(fest)) || (caut && !f.caut.includes(caut)) || (limba && !f.limbi.includes(limba))) continue;
      if (T[f.id] || P.has(f.id) || S.saluturi[f.id]?.[eu.id] || !this.liber(eu, f)) continue;
      const k = f.exemplu ? 'exemple' : 'oameni'; lume[k]++; if (t && tara(f) !== t) continue; inTara[k]++; if (o && f.oras !== o) continue; aici[k]++; if (!salut.has(f)) L.push({ f, p: potrivire('prieten', eu.profil, f.profil).procent });
    }
    L.sort((a, b) => !!a.f.exemplu - !!b.f.exemplu || b.p - a.p); // cine m-a salutat e primul, oriunde ar sta: altfel numărul de saluturi n-ar avea pe cine arăta
    return { oameni: [...[...salut].slice(0, ODATA).map(f => this.om(eu, f, true)), ...L.slice(0, ODATA).map(x => this.om(eu, x.f))].slice(0, ODATA), cati: aici, maiLarg: { tara: o ? { cod: t.toUpperCase(), nume: numeTara(t.toUpperCase()), cati: inTara } : null, lume: t ? lume : null } };
  }
  treci(j, { id } = {}) { const eu = this.fisa_(j), f = this.gaseste(eu, id), T = (this.S.trecuti[eu.id] ??= {}); delete T[f.id]; T[f.id] = this.joc.acum(); this.peTacute(); return {}; }
  // readuce ultimul trecut care mai e în căutare; apăsat iar, merge mai în urmă
  inapoi(j) {
    const eu = this.fisa_(j), T = this.S.trecuti[eu.id] ?? {};
    for (const id of Object.keys(T).reverse()) { delete T[id]; this.peTacute(); const f = this.ia(id); if (f && this.liber(eu, f)) return { om: this.om(eu, f, !!this.S.saluturi[eu.id]?.[id]) }; } return { om: null };
  }
  // celălalt află doar că l-a salutat cineva. Când salutul e întors, sunt pereche
  saluta(j, { id } = {}) {
    const eu = this.activa(j), S = this.S, f = this.gaseste(eu, id), gata = this.perechile(eu).find(p => p.oameni.includes(f.id)); if (gata) return { pereche: this.pereche(eu, gata) };
    if (S.saluturi[f.id]?.[eu.id]) return { pereche: null }; if (eu.pauza) nu(409, 'pauza', 'Ești în pauză. Arată-te din nou, apoi salută.'); this.limita(j, 'saluta'); delete S.trecuti[eu.id]?.[f.id];
    if (!f.exemplu && !S.saluturi[eu.id]?.[f.id]) { (S.saluturi[f.id] ??= {})[eu.id] = this.joc.acum(); this.anunta(); return { pereche: null }; }
    delete S.saluturi[eu.id]?.[f.id]; const pid = 'p' + litere(10), p = S.perechi[pid] = { id: pid, la: this.joc.acum(), oameni: [eu.id, f.id], nr: 0, citit: { [eu.id]: 0 }, mesaje: [] };
    if (f.exemplu) this.peTacute(); else this.anunta(); return { pereche: this.pereche(eu, p) };
  }

  /* ---------- perechile și mesajele ---------- */
  static celalalt = (eu, p) => p.oameni.find(id => id !== eu.id);
  perechile(eu, toate = false) { return Object.values(this.S.perechi).filter(p => { if (!p.oameni.includes(eu.id)) return false; const f = this.ia(Oameni.celalalt(eu, p)); return toate || (f && (!f.exemplu || this.cuExemple) && !this.blocat(eu.j, f)); }); }
  aNoastra(eu, id) { return (typeof id === 'string' && this.perechile(eu).find(p => p.id === id)) || nu(404, 'pereche', 'Conversația nu mai există.'); }
  necitite(eu, p) { const c = p.citit[eu.id] ?? 0; return p.mesaje.filter(m => m.de !== eu.id && m.nr > c).length; }
  static mesaj = (eu, m) => ({ id: String(m.nr), text: m.text, alMeu: m.de === eu.id, la: m.la, ...(m.exemplu && { exemplu: true }) });
  pereche(eu, p) {
    const f = this.ia(Oameni.celalalt(eu, p)), c = compara(eu.profil, f.profil), u = p.mesaje.at(-1);
    return { id: p.id, nume: f.nume, planeta: f.profil.zi, festival: f.profil.fest, oras: deArata(f.oras), festivaluri: f.festivaluri, procent: c.procent, parti: c.parti, comune: c.comune, explicatie: c.explicatie, la: p.la, ultimul: u ? { text: u.text, alMeu: u.de === eu.id, la: u.la } : null, necitite: this.necitite(eu, p), noua: p.citit[eu.id] === undefined, exemplu: !!f.exemplu, ...(f.poza && { poza: f.poza }) };
  }
  mesaje(j, { id } = {}) { const eu = this.fisa_(j), p = this.aNoastra(eu, id); if (p.citit[eu.id] !== p.nr) { p.citit[eu.id] = p.nr; this.peTacute(); } return { pereche: this.pereche(eu, p), mesaje: p.mesaje.map(m => Oameni.mesaj(eu, m)) }; }
  scrie(j, { id, text } = {}) {
    const eu = this.activa(j), p = this.aNoastra(eu, id), t = textBun(text); this.limita(j, 'scrie'); const f = this.ia(Oameni.celalalt(eu, p)), pune = (de, text, x) => { const m = { nr: ++p.nr, de, text, la: this.joc.acum(), ...x }; p.mesaje.push(m); if (p.mesaje.length > MAX_MESAJE) p.mesaje.splice(0, p.mesaje.length - MAX_MESAJE); return m; };
    const m = pune(eu.id, t), r = f.exemplu && !p.raspuns ? pune(f.id, f.raspuns, { exemplu: true }) : null; p.citit[eu.id] = p.nr; // omul de exemplu răspunde o singură dată
    if (f.exemplu) { p.raspuns = true; this.peTacute(); } else this.anunta(); return { mesaj: Oameni.mesaj(eu, m), raspuns: r && Oameni.mesaj(eu, r) };
  }

  /* ---------- ieșirile: celălalt nu primește nicio veste ---------- */
  desparte(eu, f) { // nici el nu-l mai vede în căutare
    const S = this.S; for (const p of Object.values(S.perechi)) if (p.oameni.includes(eu.id) && p.oameni.includes(f.id)) delete S.perechi[p.id];
    for (const [a, b] of [[eu.id, f.id], [f.id, eu.id]]) { delete S.saluturi[a]?.[b]; delete S.trecuti[a]?.[b]; if (!a.startsWith('ex-')) (S.rupti[a] ??= {})[b] = 1; } this.peTacute();
  }
  rupe(j, { id } = {}) { const eu = this.fisa_(j), p = this.perechile(eu).find(p => p.id === id); if (p) { this.desparte(eu, this.ia(Oameni.celalalt(eu, p))); this.salveaza(); } return {}; }
  // id-ul unei conversații sau al unui om din teanc. Merge și dacă el m-a blocat primul: altfel ar scăpa de raportare, iar răspunsul diferit ar spune că m-a blocat
  tinta(eu, id) { const p = this.perechile(eu).find(p => p.id === id), f = p ? this.ia(Oameni.celalalt(eu, p)) : this.ia(id); return f && f.id !== eu.id && !this.S.blocati[eu.j]?.includes(f.j ?? f.id) && (!f.exemplu || this.cuExemple) ? { p: p ?? this.perechile(eu, true).find(p => p.oameni.includes(f.id)), f } : nu(404, 'om', 'Nu mai e în căutare.'); }
  // blocarea intră și în lista prietenilor prin cod, deci ține în ambele locuri
  blocheazaPe(j, eu, f) { const cine = f.j ?? f.id; for (const B of [this.S.blocati, ...(f.j && this.joc.planeta ? [this.joc.planeta.S.blocati] : [])]) B[j.id] = [...new Set([...(B[j.id] ?? []), cine])]; if (f.j) this.joc.planeta?.rupe(j.id, f.j); this.desparte(eu, f); this.salveaza(); return {}; }
  blocheaza(j, { id } = {}) { const eu = this.fisa_(j); return this.blocheazaPe(j, eu, this.tinta(eu, id).f); }
  raporteaza(j, { id, motiv } = {}) {
    const eu = this.fisa_(j), S = this.S, { p, f } = this.tinta(eu, id); if (!MOTIVE.some(m => m.cod === motiv)) nu(400, 'motiv', 'Alege un motiv din listă.'); this.limita(j, 'raporteaza'); if (f.exemplu) return this.blocheazaPe(j, eu, f);
    const R = (S.raportari[f.j] ??= { id: 'r' + litere(8), lista: [] }); R.nume = f.nume; R.oras = f.oras; R.hotarat = null;
    R.lista = [...R.lista.filter(x => x.de !== j.id), { de: j.id, motiv, la: this.joc.acum(), direct: !!p || !!S.saluturi[eu.id]?.[f.id], mesaje: (p?.mesaje ?? []).slice(-DIN_MESAJE).map(m => ({ text: m.text, la: m.la, raportat: m.de === f.id })) }];
    // fișa se ascunde singură doar când raportează oameni pe care chiar i-a salutat sau cărora le-a scris; trei conturi făcute pe loc nu pot ascunde pe nimeni, dar organizatorul le vede raportările
    if (R.lista.filter(x => x.direct).length >= RAPORTARI_ASCUNS) S.scosi[f.j] ??= 'raportari'; return this.blocheazaPe(j, eu, f);
  }
  // șterge fișa, saluturile, perechile și mesajele. Chemată și din Joc.schimbaVarsta, când omul nu mai are 18 ani. Rămân blocările și ce s-a raportat: țin de siguranța celorlalți
  pleaca(j) {
    const S = this.S, id = S.ale[j.id]; if (!id) return; delete S.ale[j.id]; delete S.fise[id]; for (const p of Object.values(S.perechi)) if (p.oameni.includes(id)) delete S.perechi[p.id];
    for (const k of ['saluturi', 'trecuti', 'rupti']) { delete S[k][id]; for (const x of Object.values(S[k])) delete x[id]; } this.peTacute(); this.salveaza();
  }
  iesi(j) { this.permis(j); this.pleaca(j); return {}; }
  // la pornire: fișele rămase ale celor care nu mai au 18 ani (oprire bruscă între registru și stare) și tot ce s-a stricat pe disc. O singură fișă stricată ar opri căutarea tuturor
  curata() {
    const J = this.joc.S.jucatori, ob = x => !!x && typeof x === 'object' && !Array.isArray(x), lista = x => Array.isArray(x) && x.every(y => typeof y === 'string'); let stricate = 0; if (!ob(this.joc.S.oameni ?? {})) this.joc.S.oameni = {};
    const S = this.S, doar = (k, bun) => { if (!ob(S[k])) { S[k] = {}; stricate++; } for (const [id, x] of Object.entries(S[k])) if (!bun(x, id)) { delete S[k][id]; stricate++; } }, profilBun = p => { try { return !!profilCurat({ ...p, n: 10 }); } catch { return false; } };
    if (!Number.isFinite(S.nr)) S.nr = 0; if (!ob(S.ale)) S.ale = {}; for (const id of Object.keys(S.ale)) if (J[id]?.varsta !== '18') this.pleaca({ id });
    doar('fise', (f, id) => ob(f) && f.id === id && S.ale[f.j] === id && typeof f.nume === 'string' && typeof f.oras === 'string' && [f.festivaluri, f.caut, f.limbi, f.semne].every(lista) && profilBun(f.profil)); doar('ale', id => are(S.fise, id));
    doar('perechi', (p, id) => ob(p) && p.id === id && lista(p.oameni) && p.oameni.length === 2 && p.oameni.every(x => are(S.fise, x) || x.startsWith('ex-')) && Number.isFinite(p.nr) && ob(p.citit) && Array.isArray(p.mesaje) && p.mesaje.every(m => ob(m) && typeof m.text === 'string'));
    for (const k of ['saluturi', 'trecuti', 'rupti']) doar(k, ob); doar('blocati', lista); doar('scosi', x => typeof x === 'string'); doar('raportari', r => ob(r) && typeof r.oras === 'string' && Array.isArray(r.lista) && r.lista.length > 0 && r.lista.every(x => ob(x) && Array.isArray(x.mesaje)));
    if (stricate) { console.error(`„Cu cine mergi?”: am scos ${stricate} înregistrări stricate din stare.`); this.peTacute(); }
  }

  /* ---------- organizatorul, cu PIN. Cifrele numără doar oameni adevărați ---------- */
  organizator() {
    const S = this.S, R = Object.entries(S.raportari).map(([j, r]) => ({ id: r.id, nume: r.nume, oras: deArata(r.oras), ascunsa: !!S.scosi[j], hotarat: r.hotarat ?? null, raportari: r.lista.map(x => ({ motiv: numeDin(MOTIVE, x.motiv), la: x.la, mesaje: x.mesaje })) }));
    return { raportari: R.sort((a, b) => !!a.hotarat - !!b.hotarat || b.raportari.at(-1).la - a.raportari.at(-1).la), exemple: this.cuExemple, cifre: { oameni: Object.values(S.fise).filter(f => this.vizibil(f)).length, perechi: Object.values(S.perechi).filter(p => p.oameni.every(id => S.fise[id])).length } };
  }
  hotaraste({ id, ce } = {}) {
    const S = this.S, [j, r] = Object.entries(S.raportari).find(([, r]) => r.id === id) ?? nu(404, 'raportare', 'Raportarea nu mai există.');
    if (ce === 'scoate') { S.scosi[j] = 'organizator'; r.hotarat = 'scoate'; } else if (ce === 'bine') { delete S.scosi[j]; delete S.raportari[j]; } else nu(400, 'raspuns', 'Alege din nou.'); // „E în regulă” șterge și mesajele din raportare
    this.peTacute(); this.salveaza(); return this.organizator();
  }
}

/* ---------- oamenii de exemplu: din răspunsuri fixe, cu același motor ---------- */
export function citesteExemple(cale) {
  let L; try { L = JSON.parse(fs.readFileSync(cale, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') console.error('date/oameni-exemplu.json:', e.message); return []; }
  return L.flatMap(x => { try { return [{ id: 'ex-' + x.id, ...fisaCurata({ ...x, profil: rotunjit(profil(x.raspunsuri, x.interese)) }), raspuns: textBun(x.raspuns), exemplu: true, ...(/^[a-z]{2,20}$/.test(x.poza ?? '') && { poza: x.poza }) }];   // poze au doar exemplele: oameni inventați, făcuți cu AI
    } catch (e) { console.error(`date/oameni-exemplu.json, ${x?.id}: ${e.message}`); return []; } });
}
/* ---------- legătura cu motorul sălii (lib/joc.mjs): câmpul eu.oameni și plecarea la schimbarea vârstei ---------- */
export function leagaDeJoc(joc, { cale, exemple = cale ? citesteExemple(cale) : [], salveaza } = {}) { const O = joc.oameni = new Oameni(joc, { exemple, salveaza }); O.curata(); return O; }
