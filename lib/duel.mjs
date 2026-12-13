// „A doua piesă”: două piese fără titlu și o întrebare, „Pe care ai asculta-o încă o dată?”. Fără HTTP și fără disc: primește date, întoarce date.
// Hitul nu intră la vot. Titlurile pleacă abia după alegere. Punctele sunt pentru răspuns, oricare ar fi, niciodată pentru ascultare.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Eroare, amprenta, litere, zi } from './unelte.mjs';

const nu = (http, cod, mesaj) => { throw new Eroare(http, cod, mesaj); };
const ASCULTA_MS = 8000;                                                            // cât trebuie să treacă până la alegere
export const FAZE = [['a', 7000], ['b', 7000], ['alegi', 6000], ['rezultat', 30_000]]; // duelul din sală; faza se socotește din ora pornirii

export class Duel {
  /* album: jocul albumului (lib/album.mjs), de acolo vin piesele și vârstele; stare: ce era pe disc sau null; clan(j): id-urile celor din clanul lui;
     ascunde(cale): alt nume pentru fișierul cu sunet, ca numele lui să nu spună titlul */
  constructor({ album, stare = null, sesiune = '', acum = Date.now, clan = () => [], ascunde = c => c }) {
    this.album = album; this.a = album.a; this.d = album.a.duel; this.acum = acum; this.clan = clan; this.ascunde = ascunde; this.versiune = 0;
    this.piese = [...this.a.piese.keys()].filter(i => !this.a.piese[i].hit);
    this.perechi = this.piese.flatMap((a, i) => this.piese.slice(i + 1).map(b => `${a}-${b}`));
    this.cheie = Duel.cheia(this.a);
    this.S = stare?.v === 1 && stare.album === this.cheie ? stare : this.stareNoua(sesiune); this.schimbaSesiunea(sesiune);
  }
  static cheia(a) { return [a.id, ...a.piese.flatMap((p, i) => (p.hit ? [] : `${i}:${p.nume}`))].join('|'); } // alte piese = voturi noi
  stareNoua(sesiune) { return { v: 1, album: this.cheie, sesiune, voturi: {}, participanti: { da: 0, nu: 0, x: 0 }, oameni: {}, sala: null }; }
  // „Pregătește scena” aduce jucători noi. Voturile strânse până atunci rămân
  schimbaSesiunea(s) { if (this.S.sesiune === s) return; Object.assign(this.S, { sesiune: s, oameni: {}, sala: null }); this.versiune++; }
  reset() { this.S = this.stareNoua(this.S.sesiune); this.versiune++; }
  nume(i) { return this.a.piese[i].nume; }
  sunet(i) { const { sunet, bpm, stil, ton, ritm } = this.a.piese[i]; return { sunet: sunet && this.ascunde(sunet), bpm, stil, ton, ritm }; } // fără nume și fără culoare

  permis(j) { if (!this.album.poate(j?.varsta)) nu(403, 'varsta', `Duelurile sunt de la ${this.a.reclama ? 18 : 14} ani.`); }
  om(j) {
    const o = (this.S.oameni[j.id] ??= { grup: null, zi: '', azi: 0, platit: false, alese: {}, deschis: null }), azi = zi(this.acum());
    if (o.zi !== azi) Object.assign(o, { zi: azi, azi: 0, platit: false }); return o;
  }
  ramase(o) { return this.perechi.filter(id => !(id in o.alese)); }
  azi(o) { const total = Math.min(this.d.peZi, o.azi + this.ramase(o).length); return { facute: o.azi, total, puncte: this.d.puncte, gata: o.azi >= total }; }
  voturi(id) { return Object.values(this.S.voturi[id] ?? {}).flat().reduce((s, n) => s + n, 0); }
  // piesa aleasă de cele mai multe ori; la egalitate, cea mai recentă
  favorita(o) { const n = {}; let f = null; for (const p of Object.values(o?.alese ?? {})) { n[p] = (n[p] ?? 0) + 1; if (f === null || n[p] >= n[f]) f = p; } return f; }
  // cu cine ține clanul: cel puțin doi au votat și una e clar înainte
  alClanului(j) {
    const F = this.clan(j).map(id => this.favorita(this.S.oameni[id])).filter(f => f !== null), n = {}; for (const f of F) n[f] = (n[f] ?? 0) + 1;
    const [x, y] = Object.entries(n).sort((a, b) => b[1] - a[1]); return F.length < 2 || x[1] === y?.[1] ? null : { piesa: this.nume(x[0]), cati: x[1], din: F.length };
  }
  // același duel până la alegere, deci reîncărcarea paginii nu schimbă perechea
  deschide(o) {
    if (!o.grup || this.azi(o).gata) return null;
    if (!o.deschis?.cod || o.deschis.id in o.alese) {
      const r = this.ramase(o), min = Math.min(...r.map(id => this.voturi(id))), l = r.filter(id => this.voturi(id) === min), id = l[crypto.randomInt(l.length)]; // perechea cea mai puțin jucată
      o.deschis = { cod: litere(8), id, ordine: this.laIntamplare(id), la: this.acum() }; this.versiune++;
    }
    const { cod, ordine: [a, b] } = o.deschis; return { id: cod, a: this.sunet(a), b: this.sunet(b) }; // pe telefon pleacă un cod: „1-3” ar spune ce piese din album sunt
  }
  laIntamplare(id) { const p = id.split('-').map(Number); return crypto.randomInt(2) ? p.reverse() : p; }
  starea(j, o) { const f = this.favorita(o); return { azi: this.azi(o), tot: { facute: Object.keys(o.alese).length, total: this.perechi.length }, duel: this.deschide(o), piesaMea: f === null ? null : this.nume(f), clan: this.alClanului(j) }; }

  /* ---------- pe telefon ---------- */
  ecran(j) {
    this.permis(j); const o = this.om(j), { artist, titlu, coperta, linkAlbum, exemplu, reclama } = this.a;
    return { album: { artist, titlu, coperta, linkAlbum, exemplu, reclama }, intrebare: this.d.intrebare, grup: o.grup, promisiune: this.d.promisiune, ...this.starea(j, o) };
  }
  grup(j, { raspuns } = {}) {
    this.permis(j); if (raspuns !== 'da' && raspuns !== 'nu') nu(400, 'raspuns', 'Alege „Da” sau „Nu”.');
    const o = this.om(j), alese = Object.entries(o.alese); if (o.grup && o.grup !== raspuns && alese.length) nu(409, 'deja', 'Ai răspuns deja. După primul vot, răspunsul nu se mai schimbă.');
    if (!o.grup && alese.length) { this.S.participanti.x--; this.S.participanti[raspuns]++; for (const [id, p] of alese) { this.numara(id, 'x', p, -1); this.numara(id, raspuns, p, 1); } } // a votat întâi în sală
    o.grup = raspuns; this.versiune++; return this.ecran(j);
  }
  numara(id, grup, piesa, n) { (this.S.voturi[id] ??= { da: [0, 0], nu: [0, 0], x: [0, 0] })[grup][id.split('-').map(Number).indexOf(piesa)] += n; }
  // un om votează o pereche o singură dată, oriunde ar fi
  voteaza(o, id, piesa) { const g = o.grup ?? 'x'; if (!Object.keys(o.alese).length) this.S.participanti[g]++; o.alese[id] = piesa; this.numara(id, g, piesa, 1); this.versiune++; }
  // punctele zilei, o singură dată, oricare ar fi alegerile
  plata(o) { if (o.platit || !o.azi || !this.azi(o).gata) return 0; o.platit = true; return this.d.puncte; }
  alege(j, { duel, ales } = {}) {
    this.permis(j); if (ales !== 'a' && ales !== 'b') nu(400, 'alegere', 'Alege piesa A sau piesa B.');
    const o = this.om(j), d = o.deschis; if (this.azi(o).gata) nu(409, 'gata_azi', 'Ai terminat duelurile de azi. Mâine ai altele.');
    if (!d || d.cod !== duel || d.id in o.alese) nu(409, 'alt_duel', 'Duelul acesta s-a încheiat. Îl aducem pe următorul.');
    if (this.acum() - d.la < ASCULTA_MS) nu(422, 'prea_repede', 'Ascultă întâi amândouă piesele.');
    const [piesa, alta] = ales === 'a' ? d.ordine : [...d.ordine].reverse(), i = piesa < alta ? 0 : 1, din = this.voturi(d.id), laFel = Object.values(this.S.voturi[d.id] ?? {}).reduce((s, v) => s + v[i], 0); // doar voturile dinaintea lui
    this.voteaza(o, d.id, piesa); o.azi++; const puncte = this.plata(o);
    return { ales: this.nume(piesa), cealalta: this.nume(alta), laFel, din, puncte, ...this.starea(j, o) };
  }

  /* ---------- duelul din sală: telefoanele tac, sunetul vine din boxe ---------- */
  runda() { const s = this.S.sala; if (s) for (let t = s.la, i = 0; i < FAZE.length; i++) if (this.acum() < (t += FAZE[i][1])) return { s, faza: FAZE[i][0], seTerminaLa: t }; return null; }
  sala(j = null) {
    const r = this.runda(), acum = this.acum(); if (!r) return { acum, runda: null };
    const V = Object.values(r.s.voturi), [a, b] = ['a', 'b'].map((x, i) => ({ nume: this.nume(r.s.ordine[i]), voturi: V.filter(v => v === x).length }));
    return { acum, runda: {
      id: r.s.id, faza: r.faza, seTerminaLa: r.seTerminaLa, intrebare: this.d.intrebare, grup: this.S.oameni[j?.id]?.grup ?? null, poate: this.album.poate(j?.varsta), ales: r.s.voturi[j?.id] ?? null, voturi: V.length, coperta: r.faza === 'rezultat' ? this.a.coperta : null,
      rezultat: r.faza === 'rezultat' ? { a, b, castiga: a.voturi === b.voturi ? 'egal' : a.voturi > b.voturi ? 'a' : 'b' } : null
    } };
  }
  salaAlege(j, { runda, ales } = {}) {
    this.permis(j); if (ales !== 'a' && ales !== 'b') nu(400, 'alegere', 'Alege piesa A sau piesa B.');
    const r = this.runda(); if (!r || r.s.id !== runda || !['b', 'alegi'].includes(r.faza)) nu(409, 'inchisa', r?.faza === 'a' ? 'Alegi după ce auzi piesa B.' : 'Votul din sală s-a închis.');
    const { s } = r; if (s.voturi[j.id]) nu(409, 'deja', 'Ai ales deja. Uită-te la ecran.');
    const o = this.om(j); s.voturi[j.id] = ales; this.versiune++; if (!(s.pereche in o.alese)) this.voteaza(o, s.pereche, s.ordine[ales === 'a' ? 0 : 1]); return { ales, puncte: this.plata(o) }; // 0, în afară de cazul rar când ultima pereche rămasă pe azi s-a votat aici
  }
  // a și b: numărul piesei în album.json, de la 0. Fără ele, perechea cea mai puțin votată
  porneste({ a, b } = {}) {
    if (['a', 'b', 'alegi'].includes(this.runda()?.faza)) nu(409, 'in_curs', 'Un duel e deja pornit.'); let ordine = [a, b];
    if (a === undefined && b === undefined) ordine = this.laIntamplare([...this.perechi].sort((x, y) => this.voturi(x) - this.voturi(y))[0]); else if (a === b || ordine.some(x => !this.piese.includes(x))) nu(400, 'pereche', 'Alege două piese diferite, fără hit.');
    this.S.sala = { id: litere(4), pereche: [...ordine].sort((x, y) => x - y).join('-'), ordine, la: this.acum(), voturi: {} }; this.versiune++; return this.sala();
  }
  opreste() { this.S.sala = null; this.versiune++; return {}; }
  // cât se votează, clasamentul tace: cifrele care cresc ar spune ce piese sunt și cum se împart voturile
  scena() {
    const x = this.sala(), s = this.S.sala, { sala, ...c } = this.raport(); c.piese = c.piese.map(({ nr, ...p }) => p);
    return { acum: x.acum, runda: x.runda && { ...x.runda, a: this.sunet(s.ordine[0]), b: this.sunet(s.ordine[1]) }, clasament: x.runda && !x.runda.rezultat ? null : c };
  }

  /* ---------- pentru casa de discuri: doar cifre adunate ---------- */
  // piesa i față de fiecare piesă cu care s-a întâlnit: [câștigate, dueluri]
  intalniri(i, grup) {
    return this.perechi.flatMap(id => {
      const k = id.split('-').map(Number).indexOf(i), v = this.S.voturi[id]; if (k < 0 || !v) return [];
      const [a, b] = (grup === 'toti' ? Object.values(v) : [v[grup]]).reduce((s, x) => [s[0] + x[0], s[1] + x[1]], [0, 0]); return a + b ? [[k ? b : a, a + b]] : [];
    });
  }
  raport() {
    const { participanti: P } = this.S, oameni = { ...P, toti: P.da + P.nu + P.x }, { da, nu: rar, daScurt, nuScurt, minim, sala } = this.d;
    const piese = this.piese.map(i => {
      const r = { nr: i, nume: this.nume(i) };
      for (const g of ['nu', 'da', 'toti']) {
        const [castigate, dueluri] = this.intalniri(i, g).reduce((s, x) => [s[0] + x[0], s[1] + x[1]], [0, 0]);
        r[g] = { castigate, dueluri, procent: dueluri ? Math.round(100 * castigate / dueluri) : 0 };
      } return r;
    });
    let verdict = this.verdict(piese, 'nu', oameni.nu); if (verdict.stare === 'putine') { const t = this.verdict(piese, 'toti', oameni.toti); if (t.stare !== 'putine') verdict = t; } // contează întâi cei care ascultă rar: ei sunt publicul nou
    return {
      album: { artist: this.a.artist, titlu: this.a.titlu, coperta: this.a.coperta, exemplu: this.a.exemplu }, hit: this.a.piese.find(p => p.hit)?.nume ?? null, grupuri: { da, nu: rar, daScurt, nuScurt }, oameni,
      dueluri: this.perechi.reduce((s, id) => s + this.voturi(id), 0), minim, sala, verdict, fanii: this.verdict(piese, 'da', oameni.da), piese: piese.sort(Duel.ordine(verdict.grup))
    };
  }
  static ordine = g => (a, b) => Duel.parte(b[g]) - Duel.parte(a[g]) || a.nr - b.nr;
  static parte = x => (x.dueluri ? x.castigate / x.dueluri : 0);
  // sub minim nu spunem nimic. La fel dacă o piesă s-a auzit prea puțin: doar cu duelul din sală, o piesă ar ieși prima fără să le fi întâlnit pe celelalte
  verdict(piese, grup, oameni) {
    const { minim } = this.d, rar = piese.reduce((a, p) => (p[grup].dueluri < a[grup].dueluri ? p : a), piese[0]); if (oameni < minim) return { stare: 'putine', grup, cati: oameni, minim };
    if (rar[grup].dueluri < minim) return { stare: 'putine', grup, cati: rar[grup].dueluri, minim, piesa: rar.nume }; // oameni sunt, dar piesa aceasta s-a auzit prea rar
    const [x, y] = [...piese].sort(Duel.ordine(grup)), p = r => Duel.parte(r[grup]), s = r => p(r) * (1 - p(r)) / r[grup].dueluri;
    // a doua probă: fiecare adversar cântărește la fel. Altfel un singur duel votat de toată sala ar face o piesă prima pe album
    const e = r => { const L = this.intalniri(r.nr, grup), k = L.length; return [L.reduce((t, [c, n]) => t + c / n, 0) / k, L.reduce((t, [c, n]) => { const q = (c + 1) / (n + 2); return t + q * (1 - q) / n; }, 0) / k / k]; }, [px, sx] = e(x), [py, sy] = e(y);
    return p(x) - p(y) > 1.64 * Math.sqrt(s(x) + s(y)) && px - py > 1.64 * Math.sqrt(sx + sy) ? { stare: 'clar', grup, piesa: x.nume, procent: x[grup].procent } : { stare: 'egal', grup, piese: [x.nume, y.nume] };
  }
}

/* ---------- legătura cu motorul sălii (lib/joc.mjs): puncte, seria de zile, ecranul mare, salvare ---------- */
export function leagaDeJoc(joc, { album, fisierStare }) {
  const A = album.album; if (!A?.a.duel) { const oprit = () => nu(503, 'duel', 'Duelurile nu sunt pregătite încă.'); return Object.fromEntries(['ecran', 'grup', 'alege', 'sala', 'salaAlege', 'scena', 'porneste', 'opreste', 'reset', 'raport'].map(k => [k, oprit])); }
  const copie = ce => fisierStare.replace(/\.json$/, `-${ce}.json`), copiaza = (f, ce) => { try { fs.copyFileSync(f, copie(ce)); } catch {} }, pe = cheie => amprenta(cheie).slice(0, 8);
  const citeste = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') { console.error('Voturile nu se pot citi:', e.message); copiaza(f, 'rupt'); } return null; } };
  // fiecare album cu voturile lui: când se schimbă albumul, voturile rămân într-o copie și revin odată cu el
  let vechi = citeste(fisierStare); const cheie = Duel.cheia(A.a); if (vechi && vechi.album !== cheie) { copiaza(fisierStare, pe(vechi.album)); vechi = citeste(copie(pe(cheie))); }
  const fisiere = new Map(A.a.piese.filter(p => p.sunet).map(p => [`/nibiru/duel/s/${amprenta(joc.secret + p.sunet).slice(0, 16)}${path.extname(p.sunet).toLowerCase()}`, p.sunet])), nume = new Map([...fisiere].map(([a, b]) => [b, a]));
  const duel = new Duel({ album: A, stare: vechi, sesiune: joc.S.sesiune, acum: () => joc.acum(), clan: j => joc.S.echipaje[j.echipaj]?.membri ?? [], ascunde: c => nume.get(c) }); let salvat = 0;
  const salveaza = () => { if (salvat === duel.versiune) return; const t = `${fisierStare}.${process.pid}.tmp`; try { fs.writeFileSync(t, JSON.stringify(duel.S), { mode: 0o600 }); fs.renameSync(t, fisierStare); salvat = duel.versiune; } catch (e) { console.error('Duelurile nu se pot salva:', e.message); } };
  const intrebare = () => ['intrebare', 'pronostic'].includes(joc.S.runda?.faza); // o rundă cu întrebare oprește duelul: telefonul arată un singur lucru
  const cu = f => (...x) => { duel.schimbaSesiunea(joc.S.sesiune); if (duel.S.sala && intrebare()) duel.opreste(); try { return f(...x); } finally { salveaza(); } };
  const plateste = (j, r) => {
    if (!r.puncte) return r; if (j.istoric?.some(x => x.titlu === 'A doua piesă' && zi(x.la) === zi(joc.acum()))) return { ...r, puncte: 0 }; // o dată pe zi și după „Șterge voturile” sau alt album
    joc.misca(j, r.puncte, { fel: 'album', titlu: 'A doua piesă', detaliu: 'Duelurile de azi', doar18: A.a.reclama });
    joc.ziActiva(j); joc.noteaza('duel', { jucator: j.id }, { jucatori: [j] }); return { ...r, eu: joc.eu(j) };
  };
  return {
    duel, ecran: cu(j => duel.ecran(j)), grup: cu((j, corp) => duel.grup(j, corp)), sala: cu(j => duel.sala(j)), scena: cu(() => duel.scena()), raport: cu(() => duel.raport()),
    alege: cu((j, corp) => plateste(j, duel.alege(j, corp))), salaAlege: cu((j, corp) => { const { puncte, ...r } = duel.salaAlege(j, corp); j.dueluri = (j.dueluri ?? 0) + 1; if (duel.sala().runda?.voturi === 1) joc.S.cifre.dueluri = (joc.S.cifre.dueluri ?? 0) + 1; joc.noteaza('duel_sala', { jucator: j.id }, { jucatori: [j], chei: ['cifre'] }); plateste(j, { puncte }); return r; }),
    porneste: cu(corp => { if (intrebare()) nu(409, 'runda', 'Oprește întâi runda cu întrebarea.'); const r = duel.porneste(corp); joc.ecran('duel'); return r; }), opreste: cu(() => duel.opreste()), fisier: c => fisiere.get(c),
    reset: cu(() => { if (Object.keys(duel.S.voturi).length) copiaza(fisierStare, 'sters-' + new Date(joc.acum()).toLocaleString('sv-SE', { timeZone: 'Europe/Bucharest' }).replace(/\D/g, '')); duel.reset(); return {}; }) // copia rămâne lângă stare
  };
}
