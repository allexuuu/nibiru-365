// Regulile jocului. Tot ce contează se hotărăște aici, niciodată pe telefon.
// Un singur fir: fiecare metodă rulează până la capăt, deci stocul și codurile nu se pot folosi de două ori.
import { Eroare, litere, amprenta, codBon, citesteCod, stareCod, codCard, stareCard, citesteCard, eCard, FEREASTRA, ora, zi, ziPlus, inceputZi, saptamana, curat, intreg, legatura } from './unelte.mjs';
import crypto from 'node:crypto';

export const TIMP = { intrebare: 20_000, pronostic: 12_000 };
export const VARSTE = ['copil', '14', '18'];
const NAVE = { juriu: 'Juriul', sala: 'Sala' };
const PRONOSTIC = { text: 'Câți din sală au ghicit?', variante: [{ id: 'putini', text: 'Sub 30%', stele: 60 }, { id: 'mijloc', text: '30–60%', stele: 25 }, { id: 'multi', text: 'Peste 60%', stele: 10 }] };
const CAPITOL = 50; // Nibiru Coin în plus când termini cele 4 misiuni: 4 × 25 + 50 = 150, adică 15 lei
const MAX_JUCATORI = 5000;
export const MAX_CLAN = 20;
const ISTORIC = 60;    // câte mișcări de puncte rămân la un om
// Două monede, dinadins separate. Nibiru Coin („puncte” în cod): 10 = 1 leu, vin doar din cumpărături la parteneri, campanii și misiunile lor.
// Stardust: vine doar din jocuri și din seria de zile, nu se schimbă în nimic și hotărăște locul în Orbita, unde sunt premiile.
// Din fiecare joc contează cel mai bun scor al zilei, cel mult stardustPeJoc: cine joacă același joc toată ziua nu adună la nesfârșit.
export const REGULI = { leiPePunct: 10, puncte: 10, lei: 1, stardustPeJoc: 1000 };
const MIN_CURSA = 15_000, CURSE_DEODATA = 5;
// aceleași jocuri și aceleași vârste ca în public/nibiru/jocuri.js; proba din test/server.test.mjs le compară
const DOAR_MARI = ['buzunar', 'oneshot', 'yeat', 'escape']; // galaxy și racheta (pariuri pe fise de joacă) lipsesc dinadins: nu aduc puncte
export const JOCURI = Object.fromEntries(Object.entries({
  scene: 'Din Scenă în Scenă', sky: 'Astro Sky', coaster: 'Astro Coaster', oneshot: 'One Shot', yeat: 'YËAT 2093', album: 'Jocul albumului', verzuz: 'Verzuz', morenita: 'Corre, Morenita', frunte: 'Bani pe Frunte',
  astro: 'Astro Jump', fish: 'Travis Fish', rain: 'Make It Rain', stummy: 'My Stummy Hurt', seaworld: 'SeaWorld', tracy: 'Nu Sunt Tracy', buzunar: 'Buzunarul', gang: 'Un altfel de răspuns', avion: 'Mod Avion', dive: 'Nibiru Dive', planete: 'Planetuțe', escape: 'Escape'
}).map(([id, nume]) => [id, { nume, varste: DOAR_MARI.includes(id) ? ['18'] : ['14', '18'] }]));
const A_PATRA = ['vizita', 'doua', 'echipaj']; // misiunea care diferă după vârstă și grup
const MIN_LECTIE = 5;  // sub atâtea răspunsuri nu tragem nicio concluzie
const MIN_GRUP = 20;   // sub atâția oameni într-un grup nu dăm verdict
// testul Fisher exact, o coadă: cât de des ar ieși din întâmplare o diferență cel puțin la fel de mare
export function fisher(veniti1, oameni1, veniti2, oameni2) {
  const lf = [0]; for (let i = 1; i <= oameni1 + oameni2; i++) lf[i] = lf[i - 1] + Math.log(i);
  const c = (n, k) => lf[n] - lf[k] - lf[n - k], v = veniti1 + veniti2; let p = 0;
  for (let k = veniti1; k <= Math.min(v, oameni1); k++) if (v - k <= oameni2) p += Math.exp(c(oameni1, k) + c(oameni2, v - k) - c(oameni1 + oameni2, v));
  return Math.min(1, p);
}
export function verdict(chemati, nechemati) {
  if (Math.min(chemati.oameni, nechemati.oameni) < MIN_GRUP) return 'Prea puțini oameni ca să știm.';
  return fisher(chemati.veniti, chemati.oameni, nechemati.veniti, nechemati.oameni) < .05 ? 'Da, chemarea aduce oameni.' : 'Nu se vede diferența.';
}
const EXEMPLE = [['Cometa Cluj', 148], ['Racheta Iași', 136], ['Sateliții', 121], ['Luna Plină', 112], ['Echipa Saturn', 97], ['Praf de Stele', 88], ['Orbita 9', 74], ['Valul Roz', 66], ['Nava Mamă', 52], ['Gravitație Zero', 41], ['Marte Sud', 28], ['Ultimii pe Lună', 15]];
const nu = (http, cod, mesaj, extra) => { throw new Eroare(http, cod, mesaj, extra); };

/* ---------- campania: orice ar propune AI-ul, limitele le pune codul ---------- */
const LUNGIMI = { titlu: 60, slogan: 90, artist: 60, piesa: 60, sponsor: 40, loc: 60, zi: 40, misiune: 180, premiu: 80, planPloaie: 180, locSenin: 60 };
export function campanieCurata(brut, baza = {}) {
  const c = { ...baza }, b = brut && typeof brut === 'object' ? brut : {};
  for (const [k, max] of Object.entries(LUNGIMI)) c[k] = k in b ? curat(b[k], max) : c[k] ?? '';
  c.linkPiesa = 'linkPiesa' in b ? legatura(b.linkPiesa) : c.linkPiesa ?? '';
  c.ora = /^([01]?\d|2[0-3]):[0-5]\d$/.test(b.ora ?? '') ? String(b.ora).padStart(5, '0') : c.ora ?? '17:00';
  c.stoc = intreg(b.stoc, 1, 500, c.stoc ?? 40);
  c.puncte = intreg(b.puncte, 10, 100, c.puncte ?? 50);
  c.ploaie = 'ploaie' in b ? !!b.ploaie : !!c.ploaie;
  c.reclama = !!c.sponsor; // nimeni nu poate scoate eticheta
  c.varstaMin = 18;
  return c;
}

export class Joc {
  /* continut: {intrebari, pronosticuri, premii}; stare: ce era pe disc sau null; scrie(linie): registrul; acum(): ceasul */
  constructor({ continut, stare = null, secret, scrie = () => {}, acum = Date.now }) {
    this.continut = continut; this.secret = secret; this.scrieLinie = scrie; this.acum = acum;
    this.versiune = 0; this.laSchimbare = () => {}; this.audio = cale => cale ?? null; // serverul ascunde numele fișierului
    this.jocuri = structuredClone(JOCURI); this.praguri = []; // premiile seriei de zile, din date/orbita.json
    this.planeta = null; // prietenii prin cod, din lib/planeta.mjs
    this.oameni = null;  // „Cu cine mergi?”, de la 18 ani, din lib/oameni.mjs
    this.intrebari = continut.intrebari.filter(q => !q.semnal); this.semnale = continut.intrebari.filter(q => q.semnal);
    this.S = stare ?? this.stareNoua();
    this.indexeaza();
  }
  stareNoua() {
    return {
      v: 1, n: 0, sesiune: litere(4).toLowerCase(), inceputaLa: this.acum(), nrRunda: 0, nrNava: 0, nrCampanie: 0,
      jucatori: {}, echipaje: {}, bonuri: {}, premii: Object.fromEntries(this.continut.premii.map(p => [p.id, p.stoc])),
      campanie: null, aprobata: null, predate: {}, runda: null, runde: [], folosite: [], piete: {},
      setari: { experiment: false, linkPiesa: '', adresa: '', exemple: false, pronosticInSala: false },
      scena: 'auto', cifre: { vizite: 0, respinse: 0 }, scanari: [], peOre: {}, ultimaVizita: null, anterioare: [], noapte: null
    };
  }
  indexeaza() {
    const S = this.S;
    this.dupaToken = new Map(Object.values(S.jucatori).map(j => [j.th, j]));
    this.dupaScurt = new Map(Object.values(S.bonuri).map(b => [b.scurt, b]));
    this.dupaInvitatie = new Map(Object.values(S.echipaje).map(e => [e.invitatie, e]));
    this.dupaCard = new Map(Object.values(S.jucatori).filter(j => j.card).map(j => [j.card, j]));
    for (const p of this.continut.premii) S.premii[p.id] ??= p.stoc; // premiu adăugat între timp
  }
  /* Registrul ține, pe lângă ce s-a întâmplat, și valoarea nouă a fiecărui lucru schimbat:
     după o oprire bruscă, starea se reface din el. */
  noteaza(tip, det, { jucatori = [], bonuri = [], echipaje = [], chei = [] } = {}) {
    const m = {};
    for (const [k, l] of Object.entries({ jucatori, bonuri, echipaje })) if (l.length) m[k] = Object.fromEntries(l.map(x => [x.id, x]));
    for (const k of chei) m[k] = this.S[k];
    this.scrieLinie({ n: ++this.S.n, la: this.acum(), tip, det, m });
    this.versiune++; this.laSchimbare();
  }
  static aplica(S, linie) {
    if (linie.m?.tot) return { ...linie.m.tot, n: linie.n };
    for (const [k, v] of Object.entries(linie.m ?? {})) ['jucatori', 'bonuri', 'echipaje'].includes(k) ? Object.assign(S[k], v) : (S[k] = v);
    S.n = linie.n; return S;
  }
  ora(camp) { const t = this.acum(), k = `${zi(t)} ${ora(t).slice(0, 2)}:00`; (this.S.peOre[k] ??= { jucatori: 0, raspunsuri: 0, vizite: 0, apasari: 0 })[camp]++; }

  /* ---------- punctele: un singur loc prin care se schimbă ----------
     Soldul, totalul de sezon (doar plusurile) și istoricul. Pe disc le scrie cine cheamă, cu noteaza.
     doar18: rândul și punctele vin dintr-un lucru îngăduit doar la 18 ani, deci la 14–17 nu se văd, nu se cheltuiesc și nu contează în clasament.
     puncte18 e partea aceasta din sold. La 18 se cheltuiește întâi ea; rândul ține minte cât (din18), ca istoricul de la 14–17 să dea exact soldul lor. */
  sold18(j) { return Math.min(Math.max(0, j.puncte), j.puncte18 ?? j.sezon18 ?? 0); }
  soldul(j) { return j.varsta === '14' ? j.puncte - this.sold18(j) : j.puncte; }
  misca(j, cate, { fel = 'bonus', titlu = '', detaliu = '', partener = null, suma = null, doar18 = !!partener } = {}) {
    const vechi = Math.max(0, Math.trunc(Number(j.puncte)) || 0), p18 = this.sold18(j), n = Math.max(-(j.varsta === '14' ? vechi - p18 : vechi), Math.trunc(Number(cate)) || 0); if (!n) return 0; // soldul nu coboară sub zero
    j.sezon ??= vechi; j.istoric ??= []; j.surse ??= {}; j.puncte = vechi + n; // jucătorii dinainte de puncte pornesc sezonul cu ce au
    const din18 = n > 0 ? (doar18 ? n : 0) : j.varsta === '14' ? 0 : Math.max(n, -p18); j.puncte18 = p18 + din18;
    if (n > 0) { j.sezon += n; if (doar18) j.sezon18 = (j.sezon18 ?? 0) + n; j.sezonLa = this.acum(); }
    const s = (j.surse[fel] ??= { plus: 0, minus: 0 }); if (n > 0) s.plus += n; else s.minus -= n;
    j.nrMiscari = (j.nrMiscari ?? 0) + 1; j.istoric.unshift({ id: `${j.id}-${j.nrMiscari}`, la: this.acum(), fel, titlu: curat(titlu, 60), detaliu: curat(detaliu, 80), puncte: n, partener, suma, ...(doar18 && { doar18: true }), ...((din18 || doar18) && { din18: din18 || 0 }) });
    if (j.istoric.length > ISTORIC) j.istoric.length = ISTORIC; return n;
  }
  // locul în Orbita vine doar din Stardust: nici cumpărăturile, nici campaniile nu te urcă
  sezonul(j) { return j.stardust ?? 0; }
  praf(j, n) { const cat = Math.max(0, Math.trunc(Number(n)) || 0); if (cat) { j.stardust = (j.stardust ?? 0) + cat; j.stardustLa = this.acum(); } return cat; }
  puncte(j, sezon) {
    if (j.varsta === 'copil') nu(404, 'varsta', 'Pagina aceasta nu există în contul de copil.'); const matur = j.varsta === '18';
    return {
      puncte: this.soldul(j), valoareLei: Math.round(100 * this.soldul(j) * REGULI.lei / REGULI.puncte) / 100, sezon: { nume: 'Orbita', zile: null, puncte: this.sezonul(j), loc: null, total: null, ...sezon }, azi: this.azi(j), reguli: REGULI,
      serie: this.serie(j),
      istoric: (j.istoric ?? []).map(x => (matur ? x : this.randul14(x))).filter(Boolean).map(({ doar18, din18, ...x }) => x)
    };
  }
  // rândul văzut la 14–17: fără partea din cumpărături și fără numele lucrurilor de la 18 ani
  randul14(x) { const n = x.puncte - (x.din18 ?? (x.doar18 ? x.puncte : 0)); return !n ? null : { ...x, puncte: n, partener: null, suma: null, ...(x.doar18 && { titlu: 'Cheltuit în contul de 18 ani', detaliu: '' }) }; }
  raportPuncte(parteneri = []) {
    const F = {}; let date = 0, folosite = 0, sold = 0;
    for (const j of Object.values(this.S.jucatori)) { sold += j.puncte; for (const [fel, s] of Object.entries(j.surse ?? {})) { date += s.plus; folosite += s.minus; if (s.plus) { const f = (F[fel] ??= { fel, puncte: 0, oameni: 0 }); f.puncte += s.plus; f.oameni++; } } }
    const lei = p => Math.round(100 * p * REGULI.lei / REGULI.puncte) / 100;
    return { date, folosite, valoareLei: lei(date), sold, soldLei: lei(sold), peSurse: Object.values(F).sort((a, b) => b.puncte - a.puncte), peParteneri: parteneri.map(({ id, nume, cumparari, suma, puncte }) => ({ id, nume, cumparari, suma, puncte })) };
  }

  /* ---------- seria de zile („365 de zile”) ----------
     Contează ziua în care omul a făcut ceva adevărat: o rundă de joc, semnalul, o rundă cu sala, un pronostic, o cumpărare. Deschiderea aplicației nu ajunge.
     O singură zi ratată din oricare 7 la rând nu rupe seria, dar nici nu se numără. Ziua e cea de la ora României. */
  static zileIntre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  // seria de acum: merge dacă ultima zi bună e azi sau ieri, ori dacă ieri a fost singura zi ratată din ultimele 7
  serieVie(s, azi) { if (!s?.ultima) return false; const d = Joc.zileIntre(s.ultima, azi); const l = s.libere.at(-1); return d < 2 || (d === 2 && (!l || l < s.inceput || Joc.zileIntre(l, ziPlus(azi, -1)) >= 7)); }
  // se cheamă după fiecare faptă adevărată, înainte de noteaza
  ziActiva(j) {
    if (j.varsta === 'copil') return; const azi = zi(this.acum()), s = (j.serie ??= { zile: 0, record: 0, inceput: null, ultima: null, luate: [], facute: [], libere: [] });
    if (s.ultima && s.ultima >= azi) return; // ziua e numărată deja
    if (!this.serieVie(s, azi)) { s.zile = 0; s.luate = []; s.inceput = azi; } else if (Joc.zileIntre(s.ultima, azi) === 2) s.libere = [...s.libere, ziPlus(azi, -1)].slice(-3);
    s.zile++; s.ultima = azi; s.facute = [...s.facute, azi].slice(-8); s.record = Math.max(s.record, s.zile);
    for (const p of this.praguri) if (s.zile >= p.zile && !s.luate.includes(p.zile)) { s.luate.push(p.zile); this.praf(j, p.puncte); }
  }
  // saptamana: de luni până duminică. Ziua de azi, cât nu e făcută, e tot „viitor”: mai ai timp
  serie(j) {
    const t = this.acum(), azi = zi(t), s = j.serie, vie = this.serieVie(s, azi), zile = vie ? s.zile : 0, luni = saptamana(t).cheie, facuta = d => !!s?.facute.includes(d), libera = d => !!s && (s.libere.includes(d) || (vie && d < azi && d > s.ultima)), p = this.praguri.find(p => p.zile > zile);
    return { zile, azi: facuta(azi), record: s?.record ?? 0, ziua: Joc.zileIntre(luni, azi), saptamana: Array.from({ length: 7 }, (_, i) => ziPlus(luni, i)).map(d => (facuta(d) ? 'da' : d >= azi ? 'viitor' : libera(d) ? 'liber' : 'nu')), urmatorul: p ? { zile: p.zile, puncte: p.puncte, raman: p.zile - zile } : null };
  }

  /* ---------- Stardust din jocuri: cel mai bun scor al zilei, la fiecare joc ---------- */
  azi(j) { const z = j.jocuri?.zi === zi(this.acum()) ? j.jocuri : null, jucate = z?.jucate ?? []; return { jocuri: { facute: jucate.length, jucate: [...jucate], stardust: Object.values(z?.record ?? {}).reduce((s, n) => s + n, 0) } }; }
  jocul(j, id) {
    if (j.varsta === 'copil') nu(403, 'varsta', 'În contul de copil jocurile nu aduc Stardust.');
    const g = typeof id === 'string' && Object.hasOwn(this.jocuri, id) ? this.jocuri[id] : null; return g?.varste.includes(j.varsta) ? g : nu(400, 'joc', 'Jocul acesta nu e în lista ta.');
  }
  incepeJoc(j, { joc } = {}) {
    this.jocul(j, joc); const id = `${j.id}-${litere(12)}`; // a cui e cursa se vede din numele ei
    j.curse = [...(j.curse ?? []), { id, joc, la: this.acum() }].slice(-CURSE_DEODATA); this.noteaza('joc', { jucator: j.id, joc }, { jucatori: [j] }); return { cursa: id };
  }
  terminaJoc(j, { cursa, scor, stardust } = {}) {
    if (j.varsta === 'copil') nu(403, 'varsta', 'În contul de copil jocurile nu aduc Stardust.');
    const id = typeof cursa === 'string' ? cursa : '', c = j.curse?.find(x => x.id === id); if (!c) id.includes('-') && !id.startsWith(j.id + '-') ? nu(403, 'straina', 'Runda e a altui jucător.') : nu(409, 'folosita', 'Runda aceasta s-a încheiat deja.');
    const g = this.jocul(j, c.joc), t = this.acum(), azi = zi(t), jucate = this.azi(j).jocuri.jucate; j.curse = j.curse.filter(x => x !== c); // o cursă merge o dată, orice ar urma
    // timpul se numără de la sfârșitul rundei dinainte: cine pornește trei curse deodată a jucat tot una
    const motiv = t - Math.max(c.la, j.cursaGata ?? 0) < MIN_CURSA ? 'prea_scurt' : null, record = { ...(j.jocuri?.zi === azi && j.jocuri.record) }, inainte = Object.hasOwn(record, c.joc) ? record[c.joc] : 0;
    const cat = typeof stardust === 'number' ? Math.max(0, Math.min(REGULI.stardustPeJoc, Math.trunc(stardust) || 0)) : 0, plus = motiv ? 0 : Math.max(0, cat - inainte);
    if (!motiv) { record[c.joc] = Math.max(inainte, cat); j.jocuri = { zi: azi, jucate: jucate.includes(c.joc) ? jucate : [...jucate, c.joc], record }; this.praf(j, plus); }
    j.cursaGata = t; if (motiv !== 'prea_scurt') { this.ziActiva(j); this.planeta?.scor(j, c, scor); } // runda intră și în duelul cu un prieten, dacă are unul la jocul acesta
    this.noteaza('joc_gata', { jucator: j.id, joc: c.joc, scor: intreg(scor, 0, 1e9, 0), stardust: plus, motiv }, { jucatori: [j] }); return { stardust: plus, record: record[c.joc] ?? 0, motiv: motiv ?? (plus ? null : 'sub_record'), azi: this.azi(j), eu: this.eu(j) };
  }

  /* ---------- cardul Nibiru, arătat la casa partenerului ---------- */
  card(j) {
    if (!j.card) { let s; do s = litere(4); while (this.dupaCard.has(s)); j.card = s; j.cardNr = 0; this.dupaCard.set(s, j); this.noteaza('card', { jucator: j.id }, { jucatori: [j] }); }
    const t = this.acum(); return { cod: codCard(this.secret, j.card, j.cardNr, t), expiraLa: (Math.floor(t / FEREASTRA) + 1) * FEREASTRA, puncte: j.puncte, porecla: j.porecla };
  }
  // stare: valid, expirat sau gresit; cheie: același cod de card, oricum ar fi scris
  dinCard(text) {
    const c = citesteCard(text), j = c && this.dupaCard.get(c.scurt); if (!j) return { stare: 'gresit', j: null, cheie: null }; const t = this.acum();
    let stare = stareCard(this.secret, j.card, j.cardNr, c.cifre, t); if (stare === 'gresit' && j.cardNr && stareCard(this.secret, j.card, j.cardNr - 1, c.cifre, t) !== 'gresit') stare = 'expirat'; // era pe ecran când s-a folosit celălalt cod
    return { stare, j, cheie: c.scurt + c.cifre };
  }

  /* ---------- jucători ---------- */
  intra({ varsta, nava } = {}) {
    if (!VARSTE.includes(String(varsta))) nu(400, 'varsta', 'Alege întâi vârsta.');
    const S = this.S; if (Object.keys(S.jucatori).length >= MAX_JUCATORI) nu(503, 'plin', 'Sala e plină. Încearcă puțin mai târziu.');
    const token = crypto.randomBytes(24).toString('base64url'), nr = ++S.nrNava;
    const j = {
      id: 'j' + nr, th: amprenta(token), porecla: 'Nava ' + nr, varsta: String(varsta), nava: Object.hasOwn(NAVE, String(nava)) ? String(nava) : 'sala', la: this.acum(),
      grup: S.setari.experiment && crypto.randomInt(2) ? 'martor' : 'misiune',
      stele: 0, steleRunde: 0, sapt: null, steleSapt: 0, puncte: 0, echipaj: null, raspuns: null, pronostic: null, ultimaRunda: null,
      runde: 0, corecte: 0, participat: [], vizite: 0, vizitatLa: null, alegeri: {}, aPronosticat: false, semnal: null, nrSemnale: 0, misiuni: {}, capitol: false, apasat: false,
      sezon: 0, sezon18: 0, sezonLa: null, surse: {}, istoric: [], jocuri: null, curse: []
    };
    S.jucatori[j.id] = j; this.dupaToken.set(j.th, j); this.ora('jucatori');
    this.noteaza('intra', { jucator: j.id, varsta: j.varsta, nava: j.nava }, { jucatori: [j], chei: ['nrNava', 'peOre'] });
    return { token, eu: this.eu(j) };
  }
  dinToken(token) { return (token && this.dupaToken.get(amprenta(token))) || null; }
  eu(j) {
    const u = j.ultimaRunda, copil = j.varsta === 'copil', mis = this.misiuni(j);
    return {
      id: j.id, porecla: j.porecla, varsta: j.varsta, vedeSponsor: j.varsta === '18', nava: j.nava, stele: j.stele, steleSaptamana: this.steleSapt(j),
      puncte: copil ? 0 : this.soldul(j), stardust: copil ? 0 : this.sezonul(j), echipaj: this.echipajPublic(j.echipaj), etape: { facute: mis.filter(m => m.facuta).length, total: 4, bonus: copil ? 0 : CAPITOL, bonusLuat: j.capitol }, grup: j.grup,
      raspuns: j.raspuns && { runda: j.raspuns.runda, varianta: j.raspuns.varianta }, pronostic: j.pronostic && { runda: j.pronostic.runda, varianta: j.pronostic.varianta },
      ultimaRunda: u && { runda: u.runda, corect: u.corect, pronosticCorect: u.pronosticCorect, stele: u.stele, multiplicator: u.multiplicator },
      areBon: this.areBon(j), vizitat: !!j.vizitatLa, ...(!copil && this.planeta && { planeta: this.planeta.vesti(j) }), ...(j.varsta === '18' && this.oameni && { oameni: this.oameni.vesti(j) })
    };
  }
  schimbaVarsta(j, v) {
    if (!VARSTE.includes(String(v))) nu(400, 'varsta', 'Alege o vârstă din listă.');
    v = String(v); const echipaje = [];
    if (j.varsta !== v) {
      j.varsta = v; if (v !== '18') this.oameni?.pleaca(j); // fișa, saluturile, perechile și mesajele din „Cu cine mergi?” se șterg pe loc
      const e = this.S.echipaje[j.echipaj];
      if (e && e.varsta !== v) { e.membri = e.membri.filter(id => id !== j.id); j.echipaj = null; (j.echipajeVechi ??= {})[e.varsta] = e.id; echipaje.push(e); }
      const v2 = this.S.echipaje[j.echipajeVechi?.[v]]; // întors la vârsta lui, își regăsește clanul
      if (!j.echipaj && v2 && v2.varsta === v && v2.membri.length < MAX_CLAN) { v2.membri.push(j.id); j.echipaj = v2.id; echipaje.push(v2); }
      if (v === 'copil') { j.pronostic = null; j.alegeri = {}; }
      this.noteaza('varsta', { jucator: j.id, varsta: v }, { jucatori: [j], echipaje });
    }
    return this.eu(j);
  }
  // stelele doar cresc; partea săptămânii pornește de la zero lunea
  daStele(j, n) { if (!(n > 0)) return; const s = saptamana(this.acum()).cheie; if (j.sapt !== s) { j.sapt = s; j.steleSapt = 0; } j.stele += n; j.steleSapt += n; }
  steleSapt(j) { return j.sapt === saptamana(this.acum()).cheie ? j.steleSapt : 0; }

  /* ---------- cele 4 misiuni, după vârstă ---------- */
  misiuni(j) {
    const M = {
      runda: ['Joacă o rundă cu sala', j.runde, 1], semnal: ['Răspunde la semnalul zilei', j.nrSemnale, 1], pronostic: ['Fă un pronostic', +j.aPronosticat, 1],
      vizita: ['Vino la stand cu codul tău', j.vizite, 1], doua: ['Joacă două runde', j.runde, 2], trei: ['Ghicește de trei ori', j.corecte, 3],
      echipaj: ['Fă un clan cu un prieten', this.S.echipaje[j.echipaj]?.membri.length ?? 0, 2]
    };
    const lista = { copil: ['runda', 'semnal', 'doua', 'trei'], 14: ['runda', 'semnal', 'pronostic', 'echipaj'], 18: ['runda', 'semnal', 'pronostic', j.grup === 'martor' ? 'doua' : 'vizita'] }[j.varsta];
    return lista.map(id => {
      const [titlu, p, tinta] = M[id], facuta = !!j.misiuni[id] || p >= tinta, alta = A_PATRA.includes(id) && A_PATRA.some(x => x !== id && j.platite?.[x]); // a patra misiune se plătește o dată, chiar dacă la altă vârstă e alta
      return { id, titlu, stele: 10, puncte: j.varsta === 'copil' || alta ? 0 : id === 'vizita' ? this.S.aprobata?.puncte ?? 25 : 25, facuta, progres: facuta ? tinta : Math.min(p, tinta), tinta };
    });
  }
  premiaza(j) {
    const l = this.misiuni(j);
    for (const m of l) if (m.facuta && !j.misiuni[m.id]) { j.misiuni[m.id] = this.acum(); this.daStele(j, m.stele); if (m.puncte) (j.platite ??= {})[m.id] = m.puncte; if (m.id !== 'vizita') this.misca(j, m.puncte, { fel: 'misiune', titlu: m.titlu, detaliu: 'Misiune terminată' }); } // punctele vizitei vin la scanare
    if (!j.capitol && j.varsta !== 'copil' && l.every(m => m.facuta)) { j.capitol = true; this.misca(j, CAPITOL, { fel: 'bonus', titlu: 'Toate cele 4 misiuni', detaliu: 'Nibiru Coin în plus' }); }
  }

  /* ---------- runda ---------- */
  // prima întrebare nefolosită al cărei răspuns nu e deja scris în campania de pe ecran
  urmatoareaIntrebare() {
    const S = this.S, simplu = t => ' ' + String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
    const pe = simplu([S.campanie, S.aprobata].filter(Boolean).flatMap(c => [c.titlu, c.slogan, c.artist, c.piesa, c.misiune]).join(' ')), ascunsa = q => !pe.includes(simplu(q.variante.find(v => v.id === q.corect)?.text));
    const noi = this.intrebari.filter(q => !S.folosite.includes(q.id)), lista = noi.length ? noi : this.intrebari;
    return lista.find(ascunsa) ?? lista[0];
  }
  // audio: lipsă = sunetul întrebării, null = fără fișier, cale = alt fișier din public/audio
  porneste({ intrebareId, audio } = {}) {
    const S = this.S, r = S.runda; if (r && (r.faza === 'intrebare' || r.faza === 'pronostic')) nu(409, 'runda_in_curs', 'E deja o rundă pornită.');
    let q;
    if (intrebareId) q = this.intrebari.find(x => x.id === intrebareId) ?? nu(404, 'intrebare', 'Nu găsesc întrebarea.');
    else q = this.urmatoareaIntrebare();
    if (!q) nu(409, 'fara_intrebari', 'Nu avem nicio întrebare pregătită.');
    if (S.folosite.includes(q.id) && S.folosite.length >= this.intrebari.length) S.folosite = []; // le-am dat pe toate: o luăm de la capăt
    if (!S.folosite.includes(q.id)) S.folosite.push(q.id);
    const t = this.acum(), nr = ++S.nrRunda;
    S.runda = { id: 'r' + nr, nr, faza: 'intrebare', seTerminaLa: t + TIMP.intrebare, schimbataLa: t, intrebare: audio === undefined ? q : { ...q, audio: audio && curat(audio, 200) }, campanieId: S.aprobata?.id ?? null, rezultat: null };
    this.noteaza('runda', { runda: S.runda.id, intrebare: q.id }, { chei: ['runda', 'nrRunda', 'folosite'] });
  }
  // trece singură la faza următoare când expiră timpul; se cheamă la fiecare cerere și de 10 ori pe secundă
  tic() { let r; while ((r = this.S.runda)?.seTerminaLa && this.acum() >= r.seTerminaLa) this.treci(r.seTerminaLa); }
  treci(la) {
    const r = this.S.runda;
    if (r.faza === 'intrebare' && this.S.setari.pronosticInSala) { r.cuPronostic = true; r.faza = 'pronostic'; r.seTerminaLa = la + TIMP.pronostic; r.schimbataLa = this.acum(); this.noteaza('faza', { runda: r.id, faza: r.faza }, { chei: ['runda'] }); }
    else if (r.faza !== 'rezultat') this.incheie(); // implicit, din întrebare direct la rezultat
  }
  urmatoarea() {
    const r = this.S.runda; if (!r) return this.porneste();
    if (this.acum() - r.schimbataLa < 800) return; // două apăsări din greșeală
    r.faza === 'rezultat' ? this.opreste() : this.treci(this.acum());
  }
  opreste() { if (this.S.runda) { const id = this.S.runda.id; this.S.runda = null; this.noteaza('opreste', { runda: id }, { chei: ['runda'] }); } }
  inRunda(j, runda, faza) {
    this.tic(); const r = this.S.runda;
    if (!r || r.id !== runda) nu(409, 'runda_veche', 'Runda asta s-a terminat.');
    if (r.faza !== faza) nu(409, 'termen', 'Timpul a trecut.');
    return r;
  }
  raspunde(j, { runda, varianta } = {}) {
    const r = this.inRunda(j, runda, 'intrebare');
    if (j.raspuns?.runda === r.id) nu(409, 'deja', 'Ai răspuns deja.');
    if (!r.intrebare.variante.some(v => v.id === varianta)) nu(400, 'varianta', 'Alege o variantă din listă.');
    j.raspuns = { runda: r.id, varianta, viteza: Math.max(0, Math.min(10, Math.round(10 * (r.seTerminaLa - this.acum()) / TIMP.intrebare))) };
    this.ziActiva(j); this.ora('raspunsuri'); this.noteaza('raspuns', { jucator: j.id, runda: r.id, varianta }, { jucatori: [j], chei: ['peOre'] });
    return this.eu(j);
  }
  prezice(j, { runda, varianta } = {}) {
    if (j.varsta === 'copil') nu(403, 'varsta', 'Pronosticurile nu sunt pentru contul de copil.');
    const r = this.inRunda(j, runda, 'pronostic');
    if (j.pronostic?.runda === r.id) nu(409, 'deja', 'Ai ales deja.');
    if (!PRONOSTIC.variante.some(v => v.id === varianta)) nu(400, 'varianta', 'Alege o variantă din listă.');
    j.pronostic = { runda: r.id, varianta }; j.aPronosticat = true; this.ziActiva(j); this.premiaza(j);
    this.noteaza('pronostic', { jucator: j.id, runda: r.id, varianta }, { jucatori: [j] });
    return this.eu(j);
  }
  aRaspuns(j) { return !!this.S.runda && j.raspuns?.runda === this.S.runda.id; }
  distributie() {
    const r = this.S.runda, d = Object.fromEntries(r.intrebare.variante.map(v => [v.id, 0])); let total = 0;
    for (const j of Object.values(this.S.jucatori)) if (j.raspuns?.runda === r.id) { d[j.raspuns.varianta]++; total++; }
    return { d, total };
  }
  // ×2 când au răspuns cel puțin două treimi din grup
  static dublat = (raspuns, membri) => membri > 0 && raspuns * 3 >= membri * 2;
  incheie() {
    const S = this.S, r = S.runda, toti = Object.values(S.jucatori), corect = r.intrebare.corect, { d, total } = this.distributie();
    const procentCorect = total ? Math.round(100 * d[corect] / total) : 0, pronosticCorect = !r.cuPronostic ? null : procentCorect < 30 ? 'putini' : procentCorect <= 60 ? 'mijloc' : 'multi';
    r.faza = 'rezultat'; r.seTerminaLa = null; r.schimbataLa = this.acum(); r.rezultat = { corect, procentCorect, pronosticCorect, distributie: d };
    const grup = {}; // cheie: clanul (minimum 2 membri) sau nava
    const cheie = j => (S.echipaje[j.echipaj]?.membri.length >= 2 ? 'e:' + j.echipaj : 'n:' + j.nava);
    for (const j of toti) for (const k of new Set(['n:' + j.nava, cheie(j)])) { const g = (grup[k] ??= [0, 0]); g[1]++; if (this.aRaspuns(j)) g[0]++; }
    const schimbati = []; let jucat = 0, reveniti = 0;
    for (const j of toti) {
      const a = this.aRaspuns(j), p = !!r.cuPronostic && j.pronostic?.runda === r.id && j.varsta !== 'copil'; if (!a && !p) continue;
      const bine = a && j.raspuns.varianta === corect, ghicit = p && j.pronostic.varianta === pronosticCorect;
      const baza = (bine ? 20 + j.raspuns.viteza : 0) + (ghicit ? PRONOSTIC.variante.find(v => v.id === pronosticCorect).stele : 0);
      const multiplicator = Joc.dublat(...grup[cheie(j)]) ? 2 : 1;
      j.ultimaRunda = { runda: r.id, corect: bine, pronosticCorect: ghicit, baza, stele: baza * multiplicator, multiplicator };
      this.daStele(j, j.ultimaRunda.stele); j.steleRunde += j.ultimaRunda.stele;
      if (a) { if (j.runde > 0) reveniti++; jucat++; j.runde++; if (bine) j.corecte++; if (r.campanieId && !j.participat.includes(r.campanieId)) j.participat.push(r.campanieId); }
      this.premiaza(j); schimbati.push(j);
    }
    S.runde.push({ nr: r.nr, la: this.acum(), jucatori: jucat, reveniti, procentCorect, distributie: d, intrebare: { id: r.intrebare.id, text: r.intrebare.text, variante: r.intrebare.variante, corect } });
    this.noteaza('rezultat', { runda: r.id, ...r.rezultat }, { jucatori: schimbati, chei: ['runda', 'runde'] });
  }

  /* ---------- ce am învățat din sală: cifrele ultimei runde, scrise de cod ---------- */
  lectie() {
    const u = this.S.runde.at(-1), q = u?.intrebare; if (!q || !u.distributie) return null; // rundele vechi nu au distribuția
    const nr = v => u.distributie[v.id] ?? 0, n = q.variante.reduce((s, v) => s + nr(v), 0), bun = q.variante.find(v => v.id === q.corect), stiut = nr(bun);
    const g = q.variante.filter(v => v !== bun && nr(v) > 0).sort((a, b) => nr(b) - nr(a))[0], au = k => (k === 1 ? 'a' : 'au');
    const stiu = `${stiut} din ${n} ${au(stiut)} știut că e ${bun.text}`, cred = g && `${au(nr(g))} crezut că e ${g.text}`;
    return {
      runda: u.nr, raspunsuri: n, destule: n >= MIN_LECTIE, stiut, bun: bun.text, gresit: g?.text ?? '', nGresit: g ? nr(g) : 0,
      cifra: g ? `${nr(g)} din ${n} ${cred}` : stiu, conditie: `Întrebarea: ${q.text} ${stiu}${g ? `, ${nr(g)} ${cred}` : ''}. Schimbă un singur lucru pentru mâine.`
    };
  }
  // fără AI: schimbarea scrisă de mână care se potrivește cu cifrele
  lectieDeMana(l, c) {
    const la = t => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim(), L = [];
    if (l.gresit && l.stiut < l.raspunsuri * .7) {
      if (la(c.artist) === la(l.bun)) L.push({ camp: 'slogan', valoare: `E ${l.bun}, nu ${l.gresit}. Ascultă vocea și vino.`, deCe: `${l.nGresit} din ${l.raspunsuri} ${l.nGresit === 1 ? 'a' : 'au'} ales ${l.gresit}, deci spunem clar cine cântă.` });
      const deCe = `Doar ${l.stiut} din ${l.raspunsuri} ${l.stiut === 1 ? 'a' : 'au'} știut, deci îi îndemnăm să asculte mai atent.`;
      L.push({ camp: 'misiune', valoare: 'Ascultă fragmentul de două ori, ghicește cu nava ta, apoi vino și arată codul.', deCe }, { camp: 'slogan', valoare: 'Ascultă până la capăt, apoi ghicești.', deCe });
    } else {
      const deCe = `${l.stiut} din ${l.raspunsuri} ${l.stiut === 1 ? 'a' : 'au'} știut, deci jocul poate chema și oameni noi.`;
      L.push({ camp: 'misiune', valoare: 'Adu un prieten care nu știe piesa, ghiciți împreună, apoi veniți cu codul.', deCe }, { camp: 'slogan', valoare: 'Știi piesa? Adu pe cineva care nu o știe.', deCe });
    }
    return L.find(x => la(c[x.camp]) !== la(x.valoare)) ?? L[0];
  }

  /* ---------- bonuri ---------- */
  ramase(c) { return Math.max(0, c.stoc - (this.S.predate[c.id] ?? 0)); }
  bonCampanie(j) { const c = this.S.aprobata; return c && j.varsta === '18' && j.participat.includes(c.id) ? { c, bon: Object.values(this.S.bonuri).find(b => b.jucator === j.id && b.campanieId === c.id) } : null; }
  permis(j, b) { if (b.varste) return b.varste.includes(j.varsta); if (b.album) return j.varsta !== 'copil'; return b.tip === 'campanie' ? j.varsta === '18' : !!this.continut.premii.find(p => p.id === b.premiuId)?.varsta.includes(j.varsta); }
  bonuriPremii(j) { return Object.values(this.S.bonuri).filter(b => b.jucator === j.id && b.tip === 'premiu' && this.permis(j, b)).sort((a, b) => b.la - a.la); }
  areBon(j) {
    const x = this.bonCampanie(j); if (x && !x.bon?.folositLa && this.ramase(x.c) > 0) return true;
    return this.bonuriPremii(j).some(b => !b.folositLa && !b.online); // „Arată codul la stand” nu e pentru codurile de pe site
  }
  bonNou(j, date) {
    let scurt; do scurt = litere(4); while (this.dupaScurt.has(scurt));
    const b = { id: 'b' + crypto.randomBytes(6).toString('hex'), scurt, jucator: j.id, la: this.acum(), folositLa: null, ...date };
    this.S.bonuri[b.id] = b; this.dupaScurt.set(scurt, b); return b;
  }
  // bonul de arătat: cel cerut, altfel al campaniei, altfel ultimul premiu nefolosit
  bon(j, id) {
    let b;
    if (id) b = [...this.bonuriPremii(j), this.bonCampanie(j)?.bon].find(x => x?.id === id);
    else {
      const x = this.bonCampanie(j), premii = this.bonuriPremii(j);
      if (x) { b = x.bon; if (!b && this.ramase(x.c) > 0) { b = this.bonNou(j, { tip: 'campanie', campanieId: x.c.id, premiu: x.c.premiu }); this.noteaza('bon', { jucator: j.id, bon: b.id }, { bonuri: [b] }); } }
      b ??= premii.find(p => !p.folositLa && !p.online) ?? premii.find(p => !p.online);
    }
    return b ? this.bonPublic(b) : nu(404, 'fara_bon', 'Nu ai niciun bon acum.');
  }
  bonPublic(b) {
    const t = this.acum(), viu = !b.folositLa;
    return { id: b.id, tip: b.tip, premiu: b.tip === 'campanie' ? this.S.aprobata?.premiu || b.premiu : b.premiu, cod: viu ? codBon(this.secret, b.scurt, t) : '', expiraLa: viu ? (Math.floor(t / FEREASTRA) + 1) * FEREASTRA : null, folositLa: b.folositLa, ...(b.online && { online: { cod: b.online, ...this.continut.premii.find(p => p.id === b.premiuId)?.online } }) };
  }

  /* ---------- standul ---------- */
  scaneaza(text) {
    const S = this.S, t = this.acum(), c = citesteCod(text), b = c && this.dupaScurt.get(c.scurt), j = b && S.jucatori[b.jucator];
    const respinge = (http, cod, mesaj, extra) => {
      S.cifre.respinse++; this.scanare({ stare: cod, porecla: j?.porecla ?? null, premiu: b?.premiu ?? null });
      this.noteaza('respins', { cod, bon: b?.id ?? null }, { chei: ['cifre', 'scanari'] }); nu(http, cod, mesaj, extra);
    };
    if (eCard(text)) respinge(404, 'inexistent', 'Acesta e cardul de puncte. La stand arată bonul.');
    if (!j || !this.permis(j, b)) respinge(404, 'inexistent', 'Codul nu există.'); if (b.online) respinge(409, 'online', 'Codul acesta se folosește pe site, nu la stand.');
    if (b.folositLa) respinge(409, 'folosit', `Cod deja folosit la ${ora(b.folositLa)}.`, { folositLa: b.folositLa, porecla: j.porecla });
    const s = stareCod(this.secret, b.scurt, c.cifre, t);
    if (s === 'gresit') respinge(404, 'inexistent', 'Codul nu există.');
    if (s === 'expirat') respinge(410, 'expirat', 'Cod expirat. Cere-i codul nou de pe ecran.');
    let puncteInPlus = 0; const camp = b.tip === 'campanie' ? S.aprobata : null;
    if (b.tip === 'campanie') {
      if (!camp || camp.id !== b.campanieId) respinge(410, 'expirat', 'Campania s-a închis.');
      if (this.ramase(camp) < 1) respinge(409, 'stoc', 'S-a terminat stocul.');
      S.predate[camp.id] = (S.predate[camp.id] ?? 0) + 1; b.premiu = camp.premiu; puncteInPlus = camp.puncte;
    }
    b.folositLa = t; j.vizite++; j.vizitatLa = t; S.cifre.vizite++; this.misca(j, puncteInPlus, { fel: 'campanie', titlu: 'Ai venit la stand', detaliu: camp?.titlu, doar18: true });
    // ×3 la ultima rundă: ia locul lui ×2, nu se înmulțește cu el
    const u = j.ultimaRunda, steleInPlus = u && u.multiplicator < 3 ? u.baza * 3 - u.stele : 0;
    if (u) { u.stele += steleInPlus; u.multiplicator = 3; } this.daStele(j, steleInPlus); j.steleRunde += steleInPlus;
    this.premiaza(j); this.ora('vizite'); S.ultimaVizita = { porecla: j.porecla, nava: j.nava, la: t, ori: u && u.stele ? 3 : 1, puncte: puncteInPlus };
    this.scanare({ stare: 'valid', porecla: j.porecla, premiu: b.premiu });
    this.noteaza('vizita', { bon: b.id, jucator: j.id, stele: steleInPlus, puncte: puncteInPlus }, { jucatori: [j], bonuri: [b], chei: ['predate', 'cifre', 'ultimaVizita', 'peOre', 'scanari'] });
    return { stare: 'valid', porecla: j.porecla, premiu: b.premiu, steleInPlus, puncteInPlus, tip: b.tip, ramase: camp ? this.ramase(camp) : null };
  }
  scanare(x) { this.S.scanari.unshift({ la: this.acum(), ora: ora(this.acum()), ...x }); this.S.scanari.length = Math.min(this.S.scanari.length, 10); }
  stareStand() { const c = this.S.aprobata; return { scanari: this.S.scanari, cifre: this.S.cifre, campanie: c && { titlu: c.titlu, premiu: c.premiu, stoc: c.stoc, ramase: this.ramase(c) } }; }

  /* ---------- clanurile (în cod: echipaje) ---------- */
  echipajPublic(id) {
    const e = this.S.echipaje[id]; if (!e) return null;
    const m = e.membri.map(x => this.S.jucatori[x]).filter(Boolean).map(j => ({ porecla: j.porecla, facute: this.misiuni(j).filter(x => x.facuta).length }));
    // o etapă e parcursă când au ajuns acolo cel puțin două treimi din clan
    let parcurse = 0; while (parcurse < 4 && Joc.dublat(m.filter(x => x.facute > parcurse).length, m.length)) parcurse++;
    const etapa = Math.min(4, parcurse + 1);
    return { id: e.id, nume: e.nume, invitatie: e.invitatie, membri: m.map(x => ({ porecla: x.porecla, terminat: x.facute >= etapa })), etapa, parcurse };
  }
  poateEchipaj(j) { if (j.varsta === 'copil') nu(403, 'varsta', 'Clanul familiei îl face părintele.'); if (j.echipaj) nu(409, 'are_echipaj', 'Ești deja într-un clan.'); }
  echipajNou(j, { nume } = {}) {
    this.poateEchipaj(j); const n = curat(nume, 24); if (n.length < 2) nu(400, 'nume', 'Numele are între 2 și 24 de litere.');
    let invitatie; do invitatie = litere(5); while (this.dupaInvitatie.has(invitatie));
    const e = { id: 'e' + crypto.randomBytes(4).toString('hex'), nume: n, invitatie, varsta: j.varsta, membri: [j.id], la: this.acum() };
    this.S.echipaje[e.id] = e; this.dupaInvitatie.set(invitatie, e); j.echipaj = e.id;
    this.noteaza('echipaj', { echipaj: e.id, jucator: j.id }, { echipaje: [e], jucatori: [j] });
    return this.echipajPublic(e.id);
  }
  echipajIntra(j, { invitatie } = {}) {
    this.poateEchipaj(j); const e = this.dupaInvitatie.get(curat(invitatie, 12).toUpperCase().replace(/\s/g, '')); if (!e) nu(404, 'invitatie', 'Codul de invitație nu există.');
    if (e.varsta !== j.varsta) nu(403, 'varsta', e.varsta === '14' ? 'Clanul acesta e doar pentru 14–17 ani.' : 'Clanul acesta e doar pentru 18 ani sau peste.');
    if (e.membri.length >= MAX_CLAN) nu(409, 'plin', `Clanul are deja ${MAX_CLAN} de membri.`);
    e.membri.push(j.id); j.echipaj = e.id; const toti = e.membri.map(id => this.S.jucatori[id]).filter(Boolean); toti.forEach(x => this.premiaza(x));
    this.noteaza('echipaj_intra', { echipaj: e.id, jucator: j.id }, { echipaje: [e], jucatori: toti });
    return this.echipajPublic(e.id);
  }

  /* ---------- Arena ---------- */
  semnalulZilei() { const z = zi(this.acum()), q = this.semnale[Math.floor(Date.parse(z) / 864e5) % this.semnale.length]; return q && { id: 's-' + z, q }; }
  arena(j) {
    const s = this.semnalulZilei(), r = s && j.semnal?.id === s.id ? j.semnal : null, copil = j.varsta === 'copil', mis = this.misiuni(j);
    return {
      semnal: s ? { id: s.id, text: s.q.text, audio: this.audio(s.q.audio), variante: s.q.variante, raspunsulMeu: r?.varianta ?? null, corect: r ? s.q.corect : null, stele: 10 } : null,
      pronosticuri: copil ? [] : this.piete(j), liga: copil ? null : this.liga(j), echipaj: this.echipajPublic(j.echipaj), misiuni: mis,
      etape: { facute: mis.filter(m => m.facuta).length, total: 4, bonus: copil ? 0 : CAPITOL, bonusLuat: j.capitol }
    };
  }
  semnal(j, { varianta } = {}) {
    const s = this.semnalulZilei() ?? nu(404, 'semnal', 'Azi nu e niciun semnal.');
    if (j.semnal?.id === s.id) nu(409, 'deja', 'Ai răspuns deja la semnalul de azi.');
    if (!s.q.variante.some(v => v.id === varianta)) nu(400, 'varianta', 'Alege o variantă din listă.');
    const corect = varianta === s.q.corect; j.semnal = { id: s.id, varianta }; j.nrSemnale++; if (corect) this.daStele(j, 10); this.ziActiva(j); this.premiaza(j);
    this.noteaza('semnal', { jucator: j.id, semnal: s.id, varianta, corect }, { jucatori: [j] });
    return { corect: s.q.corect, aiGhicit: corect, stele: corect ? 10 : 0 };
  }
  inchidere(p) { return inceputZi(ziPlus(p.inchideLa, 1)); } // se închide la sfârșitul zilei
  piete(j) {
    const t = this.acum();
    return this.continut.pronosticuri.map(p => ({ id: p.id, eveniment: p.eveniment, intrebare: p.intrebare, nota: p.nota ?? null, inchideLa: this.inchidere(p), variante: p.variante, alegereaMea: j?.alegeri[p.id] ?? null, rezultat: this.S.piete[p.id] ?? p.rezultat ?? null }))
      .sort((a, b) => !!a.rezultat - !!b.rezultat || (a.inchideLa < t) - (b.inchideLa < t));
  }
  alegePiata(j, { id, varianta } = {}) {
    if (j.varsta === 'copil') nu(403, 'varsta', 'Pronosticurile nu sunt pentru contul de copil.');
    const p = this.piete(j).find(x => x.id === id) ?? nu(404, 'pronostic', 'Nu găsesc pronosticul.');
    if (p.rezultat || this.acum() >= p.inchideLa) nu(409, 'inchis', 'Pronosticul s-a închis.');
    if (!p.variante.some(v => v.id === varianta)) nu(400, 'varianta', 'Alege o variantă din listă.');
    if (!j.alegeri[id]) this.ziActiva(j); // doar un pronostic nou face o zi, nu apăsarea aceluiași în fiecare zi
    j.alegeri[id] = varianta; j.aPronosticat = true; this.premiaza(j);
    this.noteaza('alegere', { jucator: j.id, pronostic: id, varianta }, { jucatori: [j] });
    return { ...p, alegereaMea: varianta };
  }
  rezolvaPiata({ id, rezultat } = {}) {
    const p = this.piete().find(x => x.id === id) ?? nu(404, 'pronostic', 'Nu găsesc pronosticul.');
    const v = p.variante.find(x => x.id === rezultat) ?? nu(400, 'varianta', 'Alege o variantă din listă.');
    if (p.rezultat) nu(409, 'deja', 'Pronosticul are deja rezultat.');
    this.S.piete[id] = rezultat; const castigat = Object.values(this.S.jucatori).filter(j => j.alegeri[id] === rezultat && j.varsta !== 'copil');
    castigat.forEach(j => this.daStele(j, v.stele));
    this.noteaza('piata', { id, rezultat, ghicit: castigat.length }, { jucatori: castigat, chei: ['piete'] });
    return { ghicit: castigat.length };
  }
  // clasamentul săptămânii: clanuri și jucători singuri, separat pe vârste; primii 10 și vecinii mei
  liga(j) {
    const S = this.S, L = [];
    for (const e of Object.values(S.echipaje)) if (e.varsta === j.varsta && e.membri.length) L.push({ nume: e.nume, stele: e.membri.reduce((s, id) => s + this.steleSapt(S.jucatori[id]), 0), eu: e.id === j.echipaj, exemplu: false });
    for (const x of Object.values(S.jucatori)) if (x.varsta === j.varsta && !x.echipaj) L.push({ nume: x.porecla, stele: this.steleSapt(x), eu: x === j, exemplu: false });
    if (S.setari.exemple) for (const [nume, stele] of EXEMPLE) L.push({ nume, stele, eu: false, exemplu: true });
    L.sort((a, b) => b.stele - a.stele || b.eu - a.eu || a.exemplu - b.exemplu); L.forEach((x, i) => (x.loc = i + 1));
    const eu = L.findIndex(x => x.eu);
    return { nume: 'Liga săptămânii', seInchideLa: saptamana(this.acum()).sfarsit, total: L.length, echipe: L.filter((x, i) => i < (S.setari.exemple ? 13 : 10) || Math.abs(i - eu) <= 2) };
  }

  /* ---------- premii la preț fix ---------- */
  premii(j) {
    if (j.varsta === 'copil') return { puncte: 0, premii: [], bonuri: [], mesaj: 'Premiile sunt în contul părintelui.' };
    return {
      puncte: this.soldul(j), premii: this.continut.premii.filter(p => p.varsta.includes(j.varsta)).map(p => ({ ...p, stoc: this.S.premii[p.id] })),
      bonuri: [this.bonCampanie(j)?.bon, ...this.bonuriPremii(j)].filter(Boolean).map(b => ({ ...this.bonPublic(b), premiuId: b.premiuId ?? null }))
    };
  }
  cumpara(j, { id, marime } = {}) {
    const p = this.continut.premii.find(x => x.id === id); if (!p) nu(404, 'premiu', 'Nu găsesc premiul.');
    if (!p.varsta.includes(j.varsta)) nu(403, 'varsta', j.varsta === 'copil' ? 'Premiile sunt în contul părintelui.' : 'Premiul acesta e doar în contul părintelui.');
    if (p.marimi && !p.marimi.includes(marime)) nu(400, 'marime', 'Alege mărimea.');
    if (this.bonuriPremii(j).some(b => b.premiuId === id && !b.folositLa)) nu(409, 'ai_deja', 'Ai deja bonul acesta. Folosește-l întâi.');
    if (this.S.premii[id] < 1) nu(409, 'stoc', 'S-a terminat stocul.');
    if (this.soldul(j) < p.puncte) nu(409, 'puncte', `Mai ai nevoie de ${p.puncte - this.soldul(j)} Nibiru Coin.`);
    this.S.premii[id]--; this.misca(j, -p.puncte, { fel: 'premiu', titlu: p.nume, detaliu: 'Bonul e la Premii' }); const b = this.bonNou(j, { tip: 'premiu', premiuId: id, premiu: p.marimi ? `${p.nume}, mărimea ${marime}` : p.nume, ...(p.online && { online: 'NIBIRU-' + litere(8) }) }); // codul pentru site nu se schimbă din minut în minut, ca să poată fi scris la plată
    this.noteaza('cumpara', { jucator: j.id, premiu: id, puncte: p.puncte }, { jucatori: [j], bonuri: [b], chei: ['premii'] });
    return { puncte: this.soldul(j), bon: this.bonPublic(b) };
  }
  apasa(j) {
    if (!j.apasat) { j.apasat = true; this.ora('apasari'); this.noteaza('apasare', { jucator: j.id }, { jucatori: [j], chei: ['peOre'] }); }
    return { link: this.linkPiesa() };
  }
  linkPiesa() { return this.S.setari.linkPiesa || this.S.aprobata?.linkPiesa || this.S.campanie?.linkPiesa || ''; }

  /* ---------- campania ---------- */
  campaniePublica(c = this.S.campanie) {
    if (!c) return null;
    const { id, stare, titlu, slogan, artist, piesa, sponsor, loc, zi, ora, misiune, premiu, planPloaie, stoc, puncte, reclama, varstaMin, ploaie, textAI, rezerva } = c;
    return { id, stare, titlu, slogan, artist, piesa, linkPiesa: this.S.setari.linkPiesa || c.linkPiesa, sponsor, loc, zi, ora, misiune, premiu, planPloaie, stoc, ramase: this.ramase(c), puncte, reclama, varstaMin, ploaie, textAI, rezerva };
  }
  dupaId(id) { const c = this.S.campanie; return c && (id === undefined || c.id === id) ? c : nu(404, 'campanie', 'Nu găsesc campania.'); }
  // propunere de la AI: rămâne „propusa” până apasă un om pe Aprobă. Varianta aprobată dinainte merge mai departe.
  propune(brut, { rezerva = false, id, schimbare = null } = {}) {
    const veche = id ? this.dupaId(id) : null, S = this.S;
    S.campanie = { ...campanieCurata(brut, veche ?? {}), id: veche?.id ?? 'c' + ++S.nrCampanie, stare: 'propusa', textAI: !rezerva || !!veche?.textAI, rezerva: !!rezerva, schimbare, la: this.acum() };
    this.noteaza('propunere', { campanie: S.campanie.id, rezerva: !!rezerva }, { chei: ['campanie', 'nrCampanie'] });
    return this.campaniePublica();
  }
  aproba(id) {
    const c = this.dupaId(id); if (c.stare === 'inchisa') nu(409, 'inchisa', 'Campania e închisă. Cere una nouă.');
    if (!c.titlu || !c.premiu) nu(409, 'incompleta', 'Completează titlul și premiul.');
    c.stare = 'aprobata'; this.S.aprobata = { ...c }; this.noteaza('aprobare', { campanie: c.id }, { chei: ['campanie', 'aprobata'] }); return this.campaniePublica();
  }
  inchide(id) { const c = this.dupaId(id); c.stare = 'inchisa'; this.S.aprobata = null; this.noteaza('inchidere', { campanie: c.id }, { chei: ['campanie', 'aprobata'] }); return this.campaniePublica(); }
  editeaza(id, campuri) {
    const c = this.dupaId(id); Object.assign(c, campanieCurata(campuri, c)); if (c.stare === 'aprobata') this.S.aprobata = { ...c }; // a scris-o un om, deci rămâne aprobată
    this.noteaza('editare', { campanie: c.id, campuri: Object.keys(campuri ?? {}).slice(0, 20) }, { chei: ['campanie', 'aprobata'] }); return this.campaniePublica();
  }

  /* ---------- organizator ---------- */
  // ce ecran arată sala: auto, joc, campanie, raport, construit, cerem, final
  ecran(e) { if (!/^[a-z]{2,12}$/.test(String(e))) nu(400, 'ecran', 'Alege un ecran din listă.'); this.S.scena = e; this.noteaza('ecran', { ecran: e }, { chei: ['scena'] }); return { scena: e }; }
  setari(x = {}) {
    const s = this.S.setari;
    if ('experiment' in x) s.experiment = !!x.experiment; if ('linkPiesa' in x) s.linkPiesa = legatura(x.linkPiesa);
    if ('adresa' in x) s.adresa = legatura(x.adresa).replace(/\/+$/, ''); if ('exemple' in x) s.exemple = !!x.exemple; if ('pronosticInSala' in x) s.pronosticInSala = !!x.pronosticInSala; if ('oameniExemplu' in x) s.oameniExemplu = !!x.oameniExemplu;
    this.noteaza('setari', { ...s }, { chei: ['setari'] }); return s;
  }
  // fotografia nopții: cifrele de acum, care nu se mai schimbă la „Pregătește scena” și rămân după repornire
  ingheata() {
    const r = this.raport(), t = this.acum(), { misiune: chemati, martor: nechemati } = r.peVizite; if (!r.cifre.jucatori) nu(409, 'gol', 'Nu a intrat nimeni încă. Nu avem ce îngheța.');
    this.S.noapte = { la: t, data: zi(t), ora: ora(t), intrati: r.cifre.jucatori, jucat: r.cifre.auJucat, vizite: r.cifre.vizite, chemati, nechemati, verdict: verdict(chemati, nechemati) };
    this.noteaza('noapte', { ...this.S.noapte }, { chei: ['noapte'] }); return { noapte: this.S.noapte };
  }
  pregatesteScena({ pastreaza = false } = {}) {
    const v = this.S, n = this.stareNoua();
    if (Object.keys(v.jucatori).length) n.anterioare = [...v.anterioare, this.raport()].slice(-50); else n.anterioare = v.anterioare;
    n.setari = { ...v.setari, experiment: false, exemple: false }; // pe scenă: fără grup martor, fără echipe de exemplu
    n.nrCampanie = v.nrCampanie; n.n = v.n; n.noapte = v.noapte ?? null;
    if (pastreaza === true && v.aprobata) { n.aprobata = v.aprobata; n.campanie = { ...v.aprobata }; }
    this.S = n; this.indexeaza(); n.n++;
    this.scrieLinie({ n: n.n, la: this.acum(), tip: 'scena', det: { pastreaza: pastreaza === true }, m: { tot: n } }); this.versiune++; this.laSchimbare();
  }

  /* ---------- ce vede lumea ---------- */
  cifre() {
    let auJucat = 0, auRevenit = 0, apasariPiesa = 0, jucatori = 0;
    for (const j of Object.values(this.S.jucatori)) { jucatori++; const r = j.runde + (j.dueluri ?? 0) + (this.S.runda?.faza !== 'rezultat' && this.aRaspuns(j)); /* duelul din sală e tot o rundă */ if (r > 0) auJucat++; if (r > 1) auRevenit++; if (j.apasat) apasariPiesa++; }
    return { jucatori, auJucat, auRevenit, vizite: this.S.cifre.vizite, apasariPiesa, respinse: this.S.cifre.respinse, ...(this.S.cifre.dueluri && { dueluri: this.S.cifre.dueluri }) };
  }
  stare() {
    const S = this.S, r = S.runda, nave = Object.entries(NAVE).map(([id, nume]) => ({ id, nume, membri: 0, raspuns: 0, stele: 0, multiplicator: 1, aterizata: false })), N = { juriu: nave[0], sala: nave[1] };
    let raspunsuri = 0, pronosticuri = 0;
    for (const j of Object.values(S.jucatori)) {
      const n = N[j.nava]; n.membri++; n.stele += j.steleRunde; if (j.vizitatLa) n.aterizata = true;
      if (r) { if (this.aRaspuns(j)) { n.raspuns++; raspunsuri++; } if (j.pronostic?.runda === r.id) pronosticuri++; }
    }
    if (r) for (const n of nave) n.multiplicator = Joc.dublat(n.raspuns, n.membri) ? 2 : 1;
    const q = r?.intrebare;
    return {
      sesiune: S.sesiune, campanie: S.campanie && { ...this.campaniePublica(), ...(S.campanie.stare === 'propusa' && S.campanie.schimbare) },
      aprobata: this.campaniePublica(S.aprobata), // rămâne valabilă cât se scrie alta
      runda: r ? { id: r.id, nr: r.nr, faza: r.faza, seTerminaLa: r.seTerminaLa, intrebare: { text: q.text, audio: this.audio(q.audio), variante: q.variante }, pronostic: PRONOSTIC, raspunsuri, pronosticuri, rezultat: r.faza === 'rezultat' ? r.rezultat : null }
        : { id: null, nr: S.nrRunda, faza: 'lobby', seTerminaLa: null, intrebare: null, pronostic: null, raspunsuri: 0, pronosticuri: 0, rezultat: null },
      nave, cifre: this.cifre(), ultimaVizita: S.ultimaVizita, scena: S.scena, noapte: S.noapte ?? null
    };
  }
  raport() {
    const S = this.S, toti = Object.values(S.jucatori), c = S.aprobata ?? S.campanie, pe = g => { const l = toti.filter(j => j.grup === g && j.varsta === '18' && j.participat.length); return { oameni: l.length, veniti: l.filter(j => j.vizite > 0).length }; };
    const cifre = this.cifre();
    return {
      sesiune: S.sesiune, inceputaLa: S.inceputaLa, campanie: c && { id: c.id, titlu: c.titlu, sponsor: c.sponsor, artist: c.artist, piesa: c.piesa, premiu: c.premiu, stoc: c.stoc, ramase: this.ramase(c) }, cifre,
      pePiesa: { apasari: cifre.apasariPiesa, dinCati: cifre.jucatori }, peVizite: { misiune: pe('misiune'), martor: pe('martor') }, experiment: S.setari.experiment,
      peOre: Object.entries(S.peOre).sort().map(([k, v]) => ({ zi: k.slice(0, 10), ora: k.slice(11), ...v })), peRunda: S.runde.map(({ nr, jucatori, reveniti, procentCorect }) => ({ nr, jucatori, reveniti, procentCorect })), generatLa: this.acum()
    };
  }
}
