// Jocul albumului: încercări, clasament, închidere, bonuri, raport. Fără HTTP și fără disc: primește date, întoarce date.
// Scorul îl calculează serverul, rejucând partida. Telefonul trimite doar apăsările.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { Eroare, curat, intreg, legatura, litere, zi, ora } from './unelte.mjs';
import { harta, maximul, rejoaca, BENZI, MAX_APASARI, MINIM_ATINGERI, PAS_MS } from '../public/nibiru/album/sim.js';

const nu = (http, cod, mesaj, extra) => { throw new Eroare(http, cod, mesaj, extra); };
const MAX_OAMENI = 5000, GRABA_MS = 400;            // cât poate rămâne în urmă ceasul telefonului față de server
const PAUZA_TINUTA = 30 * 60_000, PARTIDE_TINUTE = 30; // cât așteaptă o partidă oprită de un telefon; câte partide rămân întregi pentru verificare
const STILURI = ['pop', 'dans', 'latino', 'noapte', 'club', 'final'];
const local = v => typeof v === 'string' && /^\/[\w\-./%]+$/.test(v) && !v.includes('..') ? v : null; // doar fișiere de pe serverul nostru

/* ---------- albumul din date/album.json, verificat la pornire ---------- */
// „A doua piesă” (lib/duel.mjs): întrebarea, cele două grupuri și câte dueluri sunt pe zi. Hitul nu intră la vot
function duelCurat(d, piese, gresit) {
  const t = (k, n) => curat(d[k], n) || gresit(`la „duel” lipsește „${k}”.`), bun = i => Number.isInteger(i) && piese[i] && !piese[i].hit;
  if (piese.filter(p => !p.hit).length < 2) gresit('la „duel” trebuie cel puțin 2 piese în afară de hit.');
  if (d.sala && !(d.sala.length === 2 && d.sala[0] !== d.sala[1] && d.sala.every(bun))) gresit('„sala” de la „duel” are două piese diferite, numărate de la 0, fără hit.');
  return { intrebare: t('intrebare', 80), da: t('da', 40), nu: t('nu', 40), daScurt: t('daScurt', 20), nuScurt: t('nuScurt', 20), peZi: intreg(d.peZi, 1, 10, 3), puncte: intreg(d.puncte, 0, 10, 2), minim: intreg(d.minim, 2, 1000, 20), promisiune: curat(d.promisiune, 120), sala: d.sala ?? null };
}
export function albumCurat(a) {
  const gresit = m => { throw new Error('date/album.json: ' + m); };
  if (!Array.isArray(a?.piese) || a.piese.length < 2 || a.piese.length > 12) gresit('trebuie între 2 și 12 piese.');
  const piese = a.piese.map((p, i) => {
    const ritm = Array.isArray(p.ritm) ? p.ritm.map(String) : [];
    if (!ritm.length || ritm.some(r => !/^[xXsS.]{16}$/.test(r))) gresit(`piesa ${i + 1}: fiecare măsură din „ritm” are exact 16 semne din x X s S și punct.`);
    if (!(p.bpm >= 60 && p.bpm <= 180)) gresit(`piesa ${i + 1}: „bpm” e între 60 și 180.`);
    const culori = (p.culori ?? []).filter(c => /^#[0-9a-f]{6}$/i.test(c)); if (culori.length !== 3) gresit(`piesa ${i + 1}: „culori” are trei culori de forma #ff2fa8.`);
    return { nume: curat(p.nume, 40) || `Piesa ${i + 1}`, bpm: Math.round(p.bpm), stil: STILURI.includes(p.stil) ? p.stil : 'pop', ton: intreg(p.ton, 40, 70, 57), sunet: local(p.sunet), culori, ritm, hit: p.hit === true };
  });
  const durata = harta(piese).total * PAS_MS / 1000; if (durata < 30 || durata > 120) gresit(`jocul ține ${Math.round(durata)} de secunde. Scurtează sau lungește piesele: bine e între 60 și 75.`);
  const premii = (a.premii ?? []).map(p => ({ de: intreg(p.de, 1, 10, 1), pana: intreg(p.pana, 1, 10, 10), nume: curat(p.nume, 60), desen: curat(p.desen, 20) }));
  for (let l = 1; l <= 10; l++) if (premii.filter(p => l >= p.de && l <= p.pana).length !== 1) gresit(`locul ${l} trebuie să aibă exact un premiu.`);
  const inchideLa = a.inchideLa ? Date.parse(a.inchideLa) : null; if (Number.isNaN(inchideLa)) gresit('„inchideLa” nu e o dată bună. Exemplu: 2026-12-20T20:00:00+02:00');
  if (piese.filter(p => p.hit).length > 1) gresit('o singură piesă poate fi „hit”.');
  return {
    duel: a.duel ? duelCurat(a.duel, piese, gresit) : null,
    id: curat(a.id, 40) || 'album', exemplu: !!a.exemplu, reclama: !!a.reclama, artist: curat(a.artist, 50), titlu: curat(a.titlu, 50), coperta: local(a.coperta), linkAlbum: legatura(a.linkAlbum),
    inchideLa, incercariPeZi: intreg(a.incercariPeZi, 1, 50, 5), steleInsigna: intreg(a.steleInsigna, 0, 50, 10), insigna: curat(a.insigna, 60) || 'Am trecut prin tot albumul', pauzaMax: intreg(a.pauzaMaximaSecunde, 10, 60, 20) * 1000,
    varstaPremii: a.varstaPremii === 14 ? 14 : 18, probaLaStand: intreg(a.probaLaStand, 0, 90, 50),
    unde: curat(a.unde, 60), premii, piese, clasamentExemplu: (a.clasamentExemplu ?? []).slice(0, 10).map(([n, s]) => ({ porecla: curat(n, 30), scor: intreg(s, 1, 1e6, 1) }))
  };
}
export const citesteAlbum = cale => albumCurat(JSON.parse(fs.readFileSync(cale, 'utf8')));

export class Album {
  /* album: din citesteAlbum; stare: ce a întors stareDeSalvat() sau null; laInchidere(bonuri): o singură dată, la închidere */
  constructor({ album, stare = null, acum = Date.now, laInchidere = () => {} }) { this.a = album; this.acum = acum; this.laInchidere = laInchidere; this.H = harta(album.piese); this.durataMs = this.H.total * PAS_MS; this.maxim = maximul(this.H); this.versiune = 0; this.incarca(stare); }
  stareNoua() { return { v: 2, album: this.a.id, n: 0, oameni: {}, deschise: {}, folosite: [], inchis: null, peZile: {}, opriri: this.a.piese.map(() => 0), ajunsi: this.a.piese.map(() => 0), partide: 0, jucate: 0, terminate: 0, antrenamente: 0, respinse: 0 }; }
  stareDeSalvat() { return this.S; }
  incarca(s) { this.S = s && s.v === 2 && s.album === this.a.id && s.opriri.length === this.a.piese.length ? s : this.stareNoua(); this.versiune++; }
  reset() { this.S = this.stareNoua(); this.versiune++; }

  /* ---------- vârstele ----------
     Premiile casei de discuri se văd doar de la 18 ani (CONTRACT.md, regula 3); „varstaPremii”: 14 le deschide și la 14–17, cu părintele.
     Sub vârsta premiilor se joacă la fel, în clasamentul fără premii. Album plătit („reclama”: true) = doar de la 18 ani. */
  poate(v) { return v === '18' || (v === '14' && !this.a.reclama); }
  cuPremii(v) { return v === '18' || (this.poate(v) && this.a.varstaPremii === 14); }
  grup(v) { return this.cuPremii(v) ? 'premii' : this.poate(v) ? 'tineri' : ''; }
  permis(j) { if (!this.poate(j?.varsta)) nu(403, 'varsta', `Jocul albumului e de la ${this.a.reclama ? 18 : 14} ani.`); }

  om(j) {
    if (!j?.id) nu(401, 'jucator_necunoscut', 'Intră din nou în joc.'); const S = this.S; let o = S.oameni[j.id];
    if (!o) {
      if (Object.keys(S.oameni).length >= MAX_OAMENI) { const joaca = new Set(Object.values(S.deschise).map(p => p.om)); for (const x of Object.values(S.oameni)) if (!x.scor && !joaca.has(x.id)) delete S.oameni[x.id]; } // cine a intrat fără să joace lasă locul altuia
      if (Object.keys(S.oameni).length >= MAX_OAMENI) nu(503, 'plin', 'Sunt prea mulți jucători acum. Încearcă puțin mai târziu.');
      o = S.oameni[j.id] = { id: j.id, porecla: '', varsta: '', zi: '', incercari: 0, partide: 0, scor: 0, la: null, nr: 0, piesa: -1, terminat: false, insigna: null, ascultat: 0, scos: null, record: null };
    }
    o.porecla = curat(j.porecla, 30); o.varsta = String(j.varsta); return o;
  }
  vechi(j) { return (j && this.S.oameni[j.id]) || null; }
  ramase(o) { return o && o.zi === zi(this.acum()) ? Math.max(0, this.a.incercariPeZi - o.incercari) : this.a.incercariPeZi; }
  // la termen se opresc doar scorurile; codurile pleacă după ce un om confirmă lista
  tic() {
    const S = this.S, t = this.acum(); if (!S.inchis && this.a.inchideLa && t >= this.a.inchideLa) this.inchide();
    for (const [k, p] of Object.entries(S.deschise)) if (t > (p.pauza ? p.pauza.la + PAUZA_TINUTA : p.expira + 600_000)) this.lasa(k);
  }

  /* ---------- o partidă ---------- */
  incepe(j) {
    this.permis(j); this.tic(); const S = this.S, t = this.acum(), o = this.om(j), azi = zi(t);
    for (const [k, p] of Object.entries(S.deschise)) if (p.om === o.id) this.lasa(k); // o singură partidă deodată
    if (o.zi !== azi) { o.zi = azi; o.incercari = 0; }
    const antrenament = !!S.inchis || !!o.scos || o.incercari >= this.a.incercariPeZi;
    if (antrenament) S.antrenamente++; else o.incercari++; // se numără la pornire, ca nimeni să nu arunce partidele slabe
    o.partide++; S.partide++; const z = (S.peZile[azi] ??= { partide: 0, oameni: 0 }); z.partide++; if (o.ultimaZi !== azi) { o.ultimaZi = azi; o.zile = (o.zile ?? 0) + 1; z.oameni++; }
    const id = litere(16), samanta = crypto.randomInt(2 ** 32), expira = t + this.durataMs + this.a.pauzaMax;
    S.deschise[id] = { om: o.id, samanta, la: t, expira, antrenament }; this.versiune++;
    return { partida: { id, samanta, expiraLa: expira, antrenament, pauzaMaxMs: this.a.pauzaMax }, piese: this.a.piese, incercari: { ramase: antrenament ? 0 : this.ramase(o), total: this.a.incercariPeZi } };
  }
  foloseste(id) { const f = this.S.folosite; f.push(id); if (f.length > 3000) f.splice(0, 1000); }
  // partida părăsită: dacă a rămas pe pauză, scorul de până acolo se păstrează
  lasa(id) { const S = this.S, p = S.deschise[id], o = S.oameni[p.om]; delete S.deschise[id]; this.foloseste(id); this.versiune++; if (p.pauza && o) this.socoteste(o, p, rejoaca(this.H, p.samanta, p.pauza.apasari, p.pauza.pas), p.pauza); }
  respinge(...x) { this.S.respinse++; this.versiune++; nu(...x); }
  // partida trimisă de telefon: a cui e, se poate citi, a ținut cât jocul
  citeste(j, partida) {
    this.permis(j); const S = this.S, t = this.acum(), d = partida && typeof partida === 'object' ? partida : {}, id = String(d.id ?? ''), p = Object.hasOwn(S.deschise, id) ? S.deschise[id] : null;
    if (!p) this.respinge(...(S.folosite.includes(id) ? [409, 'folosita', 'Partida asta a fost deja trimisă.'] : [404, 'partida', 'Nu găsesc partida. Pornește una nouă.']));
    if (p.om !== j.id) this.respinge(403, 'straina', 'Partida e a altui jucător.');
    if (!Array.isArray(d.apasari) || !Number.isInteger(d.pas)) this.respinge(400, 'fara_partida', 'Trimite partida, nu scorul. Scorul îl calculăm noi.');
    const { apasari, pas } = d, max = (pas + 1) * BENZI;
    if (pas < 1 || pas > this.H.total || apasari.length > MAX_APASARI || apasari.some((a, i) => !Number.isInteger(a) || a < 0 || a >= max || (i && Math.floor(a / BENZI) < Math.floor(apasari[i - 1] / BENZI)))) this.respinge(400, 'apasari', 'Partida nu se poate citi.');
    return { id, p, apasari, pas, la: t, trecut: t - p.la };
  }
  // telefonul trimite partida și când intră pe pauză: dacă sună cineva și nu mai revine, scorul de până acolo rămâne
  pauza(j, partida) {
    const x = this.citeste(j, partida), ms = x.pas * PAS_MS; if (x.trecut < ms - GRABA_MS || x.trecut > ms + this.a.pauzaMax || (x.p.pauza && x.pas < x.p.pauza.pas)) this.respinge(422, 'pauza', 'Pauza nu se potrivește cu partida.');
    x.p.pauza = { apasari: x.apasari, pas: x.pas, la: x.la }; this.versiune++; return {};
  }
  termina(j, partida) {
    const S = this.S, { id, p, apasari, pas, la: t, trecut } = this.citeste(j, partida), oprita = p.pauza?.pas === pas ? p.pauza : null; // a rămas pe pauză: contează ce știm deja
    delete S.deschise[id]; this.foloseste(id); // de aici încolo sămânța nu mai e bună, orice ar urma
    const r = rejoaca(this.H, p.samanta, oprita?.apasari ?? apasari, pas), jucat = r.pas * PAS_MS;
    if (trecut < jucat - GRABA_MS) this.respinge(422, 'prea_scurta', 'Partida a durat mai puțin decât jocul. Nu o putem lua în seamă.');
    if (!oprita && (t > p.expira || trecut > jucat + this.a.pauzaMax)) this.respinge(410, 'prea_lunga', 'Partida a stat prea mult pe pauză. Pornește una nouă.');
    const o = this.om(j), inainte = o.scor, locInainte = this.locul(o), x = this.socoteste(o, p, r, oprita ?? { apasari, pas, la: t }); this.tic();
    this.versiune++; const { preaPrecis, ...rezultat } = r; return { rezultat, ...x, recordInainte: inainte, locInainte, stele: x.insignaNoua ? this.a.steleInsigna : 0, clasament: this.clasament(j) };
  }
  // ce rămâne după o partidă. O partidă pornită înainte de închidere contează și dacă se termină după, până la confirmare
  socoteste(o, p, r, { apasari, pas, la }) {
    const S = this.S, jucata = r.atingeri >= MINIM_ATINGERI, intra = jucata && !p.antrenament && !S.inchis?.confirmat && !o.scos;
    S.jucate++; for (let i = 0; i <= r.piesa; i++) S.ajunsi[i]++; if (r.terminat) S.terminate++; else S.opriri[r.piesa]++;
    o.piesa = Math.max(o.piesa, r.piesa); if (r.terminat) o.terminat = true;
    const record = intra && r.scor > o.scor; // la scor egal rămâne ora primei partide
    if (record) { o.scor = r.scor; o.la = la; o.nr = ++S.n; o.record = { prinse: r.prinse, lovituri: r.lovituri, atingeri: r.atingeri, abatereMs: r.abatereMs, preaPrecis: r.preaPrecis, partida: { samanta: p.samanta, apasari, pas } }; this.lista(this.grup(o.varsta), false).forEach((x, i) => { if (i >= PARTIDE_TINUTE && x.record) delete x.record.partida; }); }
    const insignaNoua = r.terminat && jucata && r.prinse * 2 >= r.note && !o.insigna; if (insignaNoua) o.insigna = la; // insigna cere tot albumul și jumătate din note
    return { antrenament: p.antrenament, record, insignaNoua, neatinsa: !jucata };
  }

  /* ---------- clasamentul ---------- */
  static ordine = (a, b) => b.scor - a.scor || a.la - b.la || a.nr - b.nr; // la egalitate, cine a făcut scorul primul
  lista(grup = 'premii', cuExemple = true) {
    const L = Object.values(this.S.oameni).filter(o => o.scor > 0 && !o.scos && this.grup(o.varsta) === grup);
    if (cuExemple && !this.S.inchis) this.a.clasamentExemplu.forEach((x, i) => L.push({ ...x, exemplu: true, la: i, nr: i }));
    return L.sort(Album.ordine);
  }
  locul(o) { if (!o?.scor || o.scos) return null; const i = this.lista(this.grup(o.varsta)).indexOf(o); return i < 0 ? null : i + 1; }
  premiul(loc) { return this.a.premii.find(p => loc >= p.de && loc <= p.pana) ?? null; }
  // cât trebuie să faci la stand, de față cu noi, înainte de premiu
  proba(scor) { return Math.floor(scor * this.a.probaLaStand / 100); }
  publicAlbum(premii = true) { const { id, exemplu, reclama, artist, titlu, coperta, insigna, steleInsigna, unde, linkAlbum, probaLaStand } = this.a; return { id, exemplu, reclama, artist, titlu, coperta, insigna, steleInsigna, unde, linkAlbum, probaLaStand, premii: premii ? this.a.premii : [], durataSecunde: Math.round(this.durataMs / 1000), note: this.H.note, piese: this.a.piese.map(p => ({ nume: p.nume, culori: p.culori })) }; } // fără ritm: lângă titlu, ar da de gol piesele din duel
  // fără jucător: doar ce se poate arăta pe ecranul mare. Premiile nu pleacă spre cine nu are vârsta lor
  clasament(j = null) {
    this.tic(); const S = this.S, acum = this.acum(), inchis = S.inchis?.la ?? null, confirmat = S.inchis?.confirmat ?? null;
    if (j && !this.poate(j.varsta)) return { album: null, acum, inchis, confirmat, primii: [], eu: { varsta: j.varsta, poate: false, deLa: this.a.reclama ? 18 : 14 } };
    const premii = !j || this.cuPremii(j.varsta), L = this.lista(premii ? 'premii' : 'tineri'), o = this.vechi(j), eu = o && L.indexOf(o), al10 = L[9];
    return {
      album: this.publicAlbum(premii), acum, inchideLa: this.a.inchideLa, inchis, confirmat, total: L.length,
      primii: Array.from({ length: 10 }, (_, i) => ({ loc: i + 1, porecla: L[i]?.porecla ?? null, scor: L[i]?.scor ?? null, eu: !!o && L[i] === o, exemplu: !!L[i]?.exemplu, ...(premii ? { premiu: this.premiul(i + 1).nume, desen: this.premiul(i + 1).desen } : {}) })),
      eu: j && {
        porecla: j.porecla, varsta: j.varsta, poate: true, premii, minor: premii && j.varsta === '14', scor: o?.scor ?? 0, loc: eu >= 0 && o ? eu + 1 : null,
        panaLa10: o && eu >= 0 && eu < 10 ? 0 : al10 ? al10.scor - (o?.scor ?? 0) + 1 : 0, // la egalitate rămâne cel dinainte, deci îți trebuie un punct în plus
        incercari: { ramase: S.inchis ? 0 : this.ramase(o), total: this.a.incercariPeZi }, piesa: o?.piesa ?? -1, terminat: !!o?.terminat, insigna: o?.insigna ?? null, scos: o?.scos ?? null,
        bon: (premii && S.inchis?.bonuri.find(b => b.jucator === j.id)) || null
      }
    };
  }

  /* ---------- închiderea, în doi pași ----------
     inchide: scorurile se opresc, lista e provizorie. confirma: primii 10 rămași primesc codul, o singură dată. Între ele, un om se uită la partide. */
  inchide() { const S = this.S; if (S.inchis) return { deja: true, inchis: S.inchis.la }; S.inchis = { la: this.acum(), confirmat: null, bonuri: [] }; this.versiune++; return { deja: false, inchis: S.inchis.la }; }
  confirma() {
    const S = this.S; if (!S.inchis) nu(409, 'deschis', 'Închide întâi clasamentul.'); if (S.inchis.confirmat) return { deja: true, bonuri: S.inchis.bonuri };
    for (const [k, p] of Object.entries(S.deschise)) if (p.pauza) this.lasa(k); // cine a rămas pe pauză își păstrează scorul
    const bonuri = this.lista('premii', false).slice(0, 10).map((o, i) => ({ jucator: o.id, porecla: o.porecla, loc: i + 1, scor: o.scor, la: o.la, premiu: this.premiul(i + 1).nume, proba: this.proba(o.scor), minor: o.varsta === '14', bonId: null }));
    S.inchis.confirmat = this.acum(); S.inchis.bonuri = bonuri; this.versiune++; this.laInchidere(bonuri); return { deja: false, bonuri };
  }
  // cel scos poate juca mai departe, fără loc în clasament; următorul urcă în listă
  scoate({ id, porecla, motiv } = {}) {
    if (this.S.inchis?.confirmat) nu(409, 'confirmat', 'Câștigătorii sunt deja confirmați.');
    const o = Object.values(this.S.oameni).sort(Album.ordine).find(x => (id ? x.id === id : x.porecla === curat(porecla, 30))) ?? nu(404, 'jucator', 'Nu găsesc jucătorul.'); o.scos = curat(motiv, 120) || 'Partida nu a trecut de verificare.'; this.versiune++; return { scos: o.porecla, motiv: o.scos };
  }
  // numără oameni, nu apăsări; fără puncte și fără stele pentru ascultare. Fără legătură nu a ascultat nimeni, deci nu se numără
  asculta(j) { this.permis(j); if (!this.a.linkAlbum) return { link: '' }; const o = this.om(j); o.ascultat++; this.versiune++; return { link: this.a.linkAlbum }; }

  /* ---------- raportul pentru casa de discuri: doar numărători reale, fără exemple ---------- */
  ciudat(o) { return o.record.preaPrecis || o.scor > .9 * this.maxim; }
  raport() {
    const S = this.S, O = Object.values(S.oameni), jucat = O.filter(o => o.partide), L = this.lista('premii', false), max = Math.max(...S.opriri), t = this.acum();
    return {
      album: { titlu: this.a.titlu, artist: this.a.artist, exemplu: this.a.exemplu }, generatLa: t, ora: ora(t), inchis: S.inchis?.la ?? null, confirmat: S.inchis?.confirmat ?? null, inchideLa: this.a.inchideLa,
      oameni: jucat.length, partide: S.partide, partideTerminate: S.jucate, abandonate: S.partide - S.jucate - Object.keys(S.deschise).length, antrenamente: S.antrenamente, respinse: S.respinse,
      auTerminatAlbumul: O.filter(o => o.terminat).length, auRevenitInAltaZi: O.filter(o => o.zile > 1).length, deCateOriPeOm: jucat.length ? Math.round(10 * S.partide / jucat.length) / 10 : 0,
      pePiese: this.a.piese.map((p, i) => ({ nr: i + 1, nume: p.nume, ajunsi: S.ajunsi[i], opriti: S.opriri[i] })), ceiMaiMultiSeOpresc: max ? { nr: S.opriri.indexOf(max) + 1, nume: this.a.piese[S.opriri.indexOf(max)].nume, deCateOri: max } : null,
      asculta: { oameni: O.filter(o => o.ascultat).length, apasari: O.reduce((s, o) => s + o.ascultat, 0) }, peVarste: { '14-17': jucat.filter(o => o.varsta === '14').length, '18+': jucat.filter(o => o.varsta === '18').length }, peZile: Object.entries(S.peZile).sort().map(([zi, v]) => ({ zi, ...v })),
      // indicii pentru cine verifică, nu dovezi: peste 90 % din scorul maxim sau atingeri nefiresc de egale
      primii: L.slice(0, 15).map((o, i) => ({ id: o.id, loc: i + 1, porecla: o.porecla, scor: o.scor, premiu: this.premiul(i + 1)?.nume ?? null, proba: this.proba(o.scor), dinMaxim: Math.round(100 * o.scor / this.maxim), prinse: o.record.prinse, note: this.H.note, atingeri: o.record.atingeri, abatereMs: o.record.abatereMs, deVerificat: this.ciudat(o) })),
      deVerificat: L.filter(o => this.ciudat(o)).map(o => ({ porecla: o.porecla, scor: o.scor, loc: L.indexOf(o) + 1 }))
    };
  }
}

/* ---------- legătura cu motorul sălii (lib/joc.mjs): stele, bonuri, salvare ----------
   Bonul e unul obișnuit, deci codul care se schimbă, standul și „un cod, o singură vizită” merg fără nimic în plus. */
export function leagaDeJoc(joc, { cale, fisierStare }) {
  const citeste = () => { try { return JSON.parse(fs.readFileSync(fisierStare, 'utf8')); } catch { return null; } };
  const laInchidere = bonuri => { const noi = []; for (const b of bonuri) { const j = joc.S.jucatori[b.jucator]; if (!j) continue; const x = joc.bonNou(j, { tip: 'premiu', premiuId: 'album', album: true, varste: album.a.varstaPremii === 14 ? ['14', '18'] : ['18'], premiu: `${b.premiu} · locul ${b.loc}${b.proba ? ` · probă ${b.proba.toLocaleString('ro-RO')}` : ''}` }); b.bonId = x.id; noi.push(x); } if (noi.length) joc.noteaza('album_inchis', { bonuri: noi.length }, { bonuri: noi }); };
  // un album.json scris greșit oprește doar jocul albumului, nu tot serverul
  let date; try { date = citesteAlbum(cale); } catch (e) { console.error('Jocul albumului nu pornește.', e.message); const oprit = () => nu(503, 'album', 'Jocul albumului nu e pregătit încă.'); return { album: null, ecran: oprit, incepe: oprit, asculta: oprit, pauza: oprit, termina: oprit, inchide: oprit, confirma: oprit, reset: oprit, scoate: oprit, raport: oprit }; }
  const album = new Album({ album: date, acum: () => joc.acum(), laInchidere }), vechi = citeste(); if (vechi?.sesiune === joc.S.sesiune) album.incarca(vechi.stare);
  let sesiune = joc.S.sesiune, salvat = album.versiune;
  const salveaza = () => { if (salvat === album.versiune) return; const t = `${fisierStare}.${process.pid}.tmp`; try { fs.writeFileSync(t, JSON.stringify({ sesiune, stare: album.stareDeSalvat() }), { mode: 0o600 }); fs.renameSync(t, fisierStare); salvat = album.versiune; } catch (e) { console.error('Albumul nu se poate salva:', e.message); } };
  // „Pregătește scena” pornește cu jucători noi, deci și clasamentul pornește de la zero; cel vechi rămâne pe disc
  const proaspat = () => { if (sesiune === joc.S.sesiune) return; salveaza(); try { fs.copyFileSync(fisierStare, fisierStare.replace(/\.json$/, `-${sesiune}.json`)); } catch {} sesiune = joc.S.sesiune; album.reset(); salveaza(); };
  const cu = f => (...x) => { proaspat(); try { return f(...x); } finally { salveaza(); } };
  return {
    album, ecran: cu(j => album.clasament(j)), incepe: cu(j => album.incepe(j)), asculta: cu(j => album.asculta(j)), pauza: cu((j, corp) => album.pauza(j, corp)),
    termina: cu((j, corp) => { const r = album.termina(j, corp); if (r.stele) { joc.daStele(j, r.stele); joc.noteaza('album_insigna', { jucator: j.id, stele: r.stele }, { jucatori: [j] }); } return { ...r, eu: joc.eu(j) }; }),
    inchide: cu(() => album.inchide()), confirma: cu(() => album.confirma()), reset: cu(() => { album.reset(); return {}; }), scoate: cu(c => album.scoate(c)), raport: cu(() => album.raport())
  };
}
