// „Planeta ta” și prietenii prin cod: potrivirea se face față în față, cu acordul amândurora. Înțelegerea e în CONTRACT-PLANETA.md.
// Profilul stă pe server doar cât trăiește codul sau cererea. După acord rămân procentul și lucrurile în comun, nu și cifrele din care au ieșit.
import { Eroare, litere } from './unelte.mjs';
import { potrivire, rotunjit, PONDERI } from '../public/nibiru/planeta/motor.mjs';
import { AX, FE, GEN, INT } from '../public/nibiru/planeta/date.mjs';
import { PLANETE, FESTIVAL } from '../public/nibiru/planeta/texte.mjs';

const nu = (http, cod, mesaj) => { throw new Eroare(http, cod, mesaj); };
const MINUT = 60_000, ORA = 60 * MINUT, VIATA = 5 * MINUT;                           // cât trăiesc un cod și o cerere
const MIN_RASPUNSE = 8, MAX_GENURI = 2, MAX_INTERESE = 5, MARGINE = 6;               // testul dă cel mult 4,6 pe o axă, plus întrebările zilei
const CODURI_PE_ORA = 10, INCERCARI_PE_ORA = 30, DUELURI_DESCHISE = 3, DUELURI_GATA = 5, PE_DUEL = 10;
const are = (o, k) => typeof k === 'string' && Object.hasOwn(o, k);

/* ---------- ce vine de la telefon: doar cheile știute, doar cifre finite, doar valori din liste; restul nu se ține și nu se întoarce ---------- */
export function profilCurat(p) {
  const rau = () => nu(400, 'profil', 'Nu am putut citi planeta ta. Deschide pagina din nou.'); if (!p || typeof p !== 'object' || Array.isArray(p)) rau();
  const ia = k => (Object.hasOwn(p, k) ? p[k] : undefined), n = ia('raspunse') ?? ia('n'), caut = ia('caut') ?? null, zi = ia('zi'), fest = ia('fest');
  const cifre = (v, cate) => (Array.isArray(v) && v.length === cate && v.every(x => typeof x === 'number' && Math.abs(x) <= MARGINE) ? [...v] : rau()); // NaN și Infinity pică la comparație
  const alese = (v, L, max) => { // numere de ordine sau nume din listă, fără repetări
    if (v === undefined || v === null) return []; if (!Array.isArray(v) || v.length > max) rau();
    const i = v.map(x => (typeof x === 'string' ? L.indexOf(x) : x)); return i.every(x => Number.isInteger(x) && x >= 0 && x < L.length) && new Set(i).size === i.length ? i : rau();
  };
  if (!Number.isInteger(n) || n < 0 || n > 10 || (caut !== null && ![0, 1, 2, 3].includes(caut)) || !are(PLANETE, zi) || !are(FESTIVAL, fest)) rau();
  const curat = rotunjit({ x: cifre(ia('x'), AX.length), f: cifre(ia('f'), FE.length), gen: alese(ia('gen'), GEN, MAX_GENURI), int: alese(ia('int'), INT, MAX_INTERESE), caut, zi, fest });
  return n < MIN_RASPUNSE ? nu(409, 'putine', `Răspunde la cel puțin ${MIN_RASPUNSE} întrebări, apoi poți face potrivirea.`) : curat;
}

/* ---------- textele: doar din planete (se văd oricum) și din ce au ales amândoi ---------- */
const UNA = { // articulat, două la fel, ce face una, ce faceți amândoi
  'Zarva': ['Zarvă', 'Zarve', 'strânge lumea', 'intrați în vorbă cu oricine'], 'Busola': ['Busolă', 'Busole', 'știe drumul', 'nu vă rătăciți niciodată'],
  'Furtuna': ['Furtună', 'Furtuni', 'pornește prima', 'plecați întâi, întrebați după'], 'Hoinara': ['Hoinară', 'Hoinare', 'găsește locuri noi', 'ajungeți mereu în altă parte'],
  'Vatra': ['Vatră', 'Vetre', 'are grijă de toți', 'la voi se adună toată lumea'], 'Tihna': ['Tihnă', 'Tihne', 'aduce liniștea', 'vă înțelegeți și fără vorbe'],
  'Taina': ['Taină', 'Taine', 'vede ce le scapă altora', 'vedeți ce le scapă altora'], 'Săgeata': ['Săgeată', 'Săgeți', 'merge drept la țintă', 'știți ce vreți']
};
const MUZICA = [['rock', 'rockul'], ['muzică electronică', 'muzica electronică'], ['hip-hop și trap', 'hip-hopul'], ['muzică liniștită', 'muzica liniștită'], ['pop', 'popul'], ['muzică nouă', 'muzica nouă']];
const INTERESE = ['dansul', 'concertele mici', 'filmele', 'gătitul', 'sportul', 'muntele', 'jocurile video', 'fotografia', 'desenul', 'cafeaua bună', 'călătoriile', 'cititul', 'muzica pe care o faceți', 'stilul', 'mașinile', 'animalele'];
const CATEGORII = { unda: 'Pe aceeași lungime de undă', contrarii: 'Contrariile se atrag', energie: 'Aceeași energie cosmică' };
const PARTI = { fire: 'Fire', muzica: 'Muzică', interese: 'Interese', cautati: 'Ce căutați' };

// părțile rotunjite dau exact procentul: diferența intră în partea cea mai mare în care mai are loc (altfel am scrie „41 din 40”)
export function parti({ procent, puncte }, tip = 'prieten') {
  const P = Object.entries(puncte).map(([k, v]) => ({ k, nume: PARTI[k] ?? k, puncte: Math.round(v), v })), rest = procent - P.reduce((s, p) => s + p.puncte, 0);
  const D = [...P].sort((a, b) => b.v - a.v), mare = D.find(p => p.puncte + rest >= 0 && p.puncte + rest <= PONDERI[tip][p.k]) ?? D[0]; mare.puncte += rest;
  return P.map(({ nume, puncte }) => ({ nume, puncte }));
}
export function compara(a, b) {
  const r = potrivire('prieten', a, b), muz = r.gc.map(i => MUZICA[i]), L = [...muz.slice(0, 1), ...r.ic.map(i => [INT[i], INTERESE[i]]), ...muz.slice(1)].slice(0, 3), x = UNA[a.zi], y = UNA[b.zi];
  const fire = a.zi === b.zi ? `Două ${x[1]}: ${x[3]}.` : `O ${x[0]} și o ${y[0]}: una ${x[2]}, cealaltă ${y[2]}.`;
  const leaga = L.length ? ` Vă leagă ${L.slice(0, 2).map(c => c[1]).join(' și ')}.` : a.fest === b.fest ? ` La festival aveți aceeași planetă: ${a.fest}.` : '';
  return { procent: r.procent, parti: parti(r), comune: L.map(c => c[0]), explicatie: fire + leaga, categorie: CATEGORII[r.cat] ?? null };
}

export class Planeta {
  /* joc: motorul sălii, de acolo vin oamenii, vârstele și jocurile; salveaza(): scrie starea pe disc chiar acum */
  constructor(joc, { salveaza = () => {} } = {}) { this.joc = joc; this.salveaza = salveaza; this.limite = new WeakMap(); }
  // totul stă în starea sălii, la „planeta”. O stare veche n-are câmpul; „Pregătește scena” îl golește odată cu jucătorii
  get S() { const s = (this.joc.S.planeta ??= {}); s.nr ??= 0; for (const k of ['coduri', 'cereri', 'prieteni', 'blocati']) s[k] ??= {}; return s; }
  // în registru, unde nimic nu se șterge, ajunge doar că s-a întâmplat ceva. „nr” merge în starea publică: telefoanele află că e o veste, nu și a cui
  anunta() { this.S.nr++; this.joc.noteaza('planeta', {}); }
  peTacute() { this.joc.S.n++; } // refuz, ștergere, blocare: se salvează, dar nimeni nu e anunțat
  curata() { const t = this.joc.acum(), S = this.S; for (const k of ['coduri', 'cereri']) for (const [id, x] of Object.entries(S[k])) if (!(x.expiraLa > t)) { delete S[k][id]; this.peTacute(); } }

  om(id) { return this.joc.S.jucatori[id]; }
  permis(j) { if (j?.varsta !== '14' && j?.varsta !== '18') nu(403, 'varsta', 'Prietenii prin cod sunt de la 14 ani.'); this.curata(); }
  blocat(a, b) { const B = this.S.blocati; return !!(B[a]?.includes(b) || B[b]?.includes(a)); }
  limita(j, ce, cate, mesaj) {
    const t = this.joc.acum(), l = this.limite.get(j) ?? {}; l[ce] = (l[ce] ?? []).filter(x => t - x < ORA); this.limite.set(j, l);
    if (l[ce].length >= cate) nu(429, 'prea_des', mesaj); l[ce].push(t);
  }
  incearca(j) { this.limita(j, 'incercari', INCERCARI_PE_ORA, 'Prea multe încercări. Mai încearcă peste o oră.'); }

  /* ---------- codul ---------- */
  cod(j, { profil } = {}) {
    this.permis(j); const p = profilCurat(profil); this.limita(j, 'coduri', CODURI_PE_ORA, 'Ai făcut prea multe coduri. Mai încearcă peste o oră.');
    const C = this.S.coduri; let cod; do cod = litere(6); while (Object.values(C).some(c => c.cod === cod));
    C[j.id] = { cod, expiraLa: this.joc.acum() + VIATA, varsta: j.varsta, profil: p }; this.peTacute(); return { cod, expiraLa: C[j.id].expiraLa };
  }
  // greșit, expirat, folosit, al meu sau al cuiva blocat: același răspuns. Vârsta se verifică ultima, fără să spunem care e
  gaseste(j, cod) {
    const [id, c] = Object.entries(this.S.coduri).find(([, c]) => c.cod === cod) ?? [], o = this.om(id);
    if (!o || o === j || o.varsta !== c.varsta || this.blocat(j.id, id)) nu(404, 'expirat', 'Codul a expirat. Cere-i altul.');
    if (o.varsta !== j.varsta) nu(409, 'varste', 'Nu vă putem compara aici.'); return { o, c };
  }
  static citeste = cod => (typeof cod === 'string' && cod.length < 20 ? cod.toUpperCase().replace(/[\s-]/g, '') : '');
  vezi(j, { cod } = {}) {
    this.permis(j); this.incearca(j); const k = Planeta.citeste(cod), { o, c } = this.gaseste(j, k); this.limite.get(j).vazut = k;
    return { porecla: o.porecla, planeta: c.profil.zi, festival: c.profil.fest };
  }
  cere(j, { cod, profil } = {}) {
    this.permis(j); const k = Planeta.citeste(cod); if (!k || this.limite.get(j)?.vazut !== k) this.incearca(j); // codul tocmai văzut nu se numără a doua oară
    const p = profilCurat(profil), { o, c } = this.gaseste(j, k), S = this.S, id = litere(10); delete S.coduri[o.id];
    for (const x of Object.values(S.cereri)) if (x.de === j.id && x.la === o.id) delete S.cereri[x.id]; // l-a scanat iar: cererea nouă o înlocuiește
    S.cereri[id] = { id, de: j.id, la: o.id, varsta: j.varsta, expiraLa: this.joc.acum() + VIATA, profil: p, al: c.profil }; this.anunta(); return { asteapta: true, id, expiraLa: S.cereri[id].expiraLa };
  }
  // cererea pe care o văd eu: prima venită, cât suntem amândoi la vârsta de atunci
  cererea(j) { const t = this.joc.acum(); return Object.values(this.S.cereri).filter(c => c.la === j.id && c.expiraLa > t && c.varsta === j.varsta && this.om(c.de)?.varsta === c.varsta).sort((a, b) => a.expiraLa - b.expiraLa)[0] ?? null; }
  // cel care așteaptă vede aceeași așteptare până la capăt, orice ar fi răspuns celălalt; despre celălalt nu mai rămâne nimic
  inchide(c) { this.S.cereri[c.id] = { id: c.id, de: c.de, expiraLa: c.expiraLa }; }
  raspunde(j, { id, da } = {}) {
    this.permis(j); if (typeof da !== 'boolean') nu(400, 'raspuns', 'Alege „Da” sau „Nu”.');
    const S = this.S, c = are(S.cereri, id) ? S.cereri[id] : null; if (c?.de === j.id && !da) { delete S.cereri[id]; this.anunta(); return {}; } // „Renunț”: cel care a întrebat își retrage cererea. Vestea pleacă la fel și dacă fusese refuzat, altfel s-ar vedea
    if (!c || c.la !== j.id || c.varsta !== j.varsta || this.om(c.de)?.varsta !== c.varsta) nu(404, 'expirat', 'Cererea a expirat. Arată-i un cod nou.');
    if (!da) { this.inchide(c); this.peTacute(); return {}; }
    const vechi = this.intre(c.de, j.id).find(p => p.varsta === j.varsta), pid = litere(10); if (vechi) delete S.prieteni[vechi.id]; // s-au scanat iar: procent nou și id nou (telefonul care așteaptă vede că a venit), prietenia și duelurile rămân
    const p = S.prieteni[pid] = { prietenie: 0, dueluri: [], ...vechi, id: pid, la: this.joc.acum(), varsta: j.varsta, oameni: { [c.de]: { zi: c.profil.zi, fest: c.profil.fest }, [j.id]: { zi: c.al.zi, fest: c.al.fest } }, ...compara(c.profil, c.al) };
    for (const x of Object.values(S.cereri)) if ((x.de === c.de && x.la === j.id) || (x.de === j.id && x.la === c.de)) delete S.cereri[x.id];
    this.anunta(); this.salveaza(); return { prieten: this.prieten(j, p) };
  }

  /* ---------- prietenii ---------- */
  static celalalt = (j, p) => Object.keys(p.oameni).find(id => id !== j.id);
  // cine își schimbă vârsta declarată nu mai vede prietenii de la cealaltă; întors la ea, îi regăsește
  ai(j) { return Object.values(this.S.prieteni).filter(p => p.oameni[j.id] && p.varsta === j.varsta && this.om(Planeta.celalalt(j, p))?.varsta === p.varsta); }
  intre(a, b) { return Object.values(this.S.prieteni).filter(p => p.oameni[a] && p.oameni[b]); } // cel mult una la 14–17 și una la 18
  rupe(a, b) { for (const p of this.intre(a, b)) delete this.S.prieteni[p.id]; }
  prieten(j, p) {
    const el = Planeta.celalalt(j, p), { zi, fest } = p.oameni[el];
    return {
      id: p.id, porecla: this.om(el).porecla, planeta: zi, festival: fest, procent: p.procent, parti: p.parti, tip: 'prieten', comune: p.comune, explicatie: p.explicatie, categorie: p.categorie, prietenie: p.prietenie,
      dueluri: p.dueluri.map(d => { const eu = d.scor[j.id] ?? null, lui = d.scor[el] ?? null; return { id: d.id, joc: d.joc, eu, el: eu === null ? null : lui, gata: eu !== null && lui !== null }; }).reverse() // întâi cel mai nou; scorul lui abia după al meu
    };
  }
  ecran(j) {
    this.permis(j); const c = this.cererea(j), a = Object.values(this.S.cereri).filter(x => x.de === j.id).sort((a, b) => b.expiraLa - a.expiraLa)[0];
    return { cerere: c && { id: c.id, porecla: this.om(c.de).porecla, planeta: c.profil.zi, festival: c.profil.fest }, asteapta: a ? { id: a.id, expiraLa: a.expiraLa } : null, prieteni: this.ai(j).sort((a, b) => b.la - a.la).map(p => this.prieten(j, p)) };
  }
  // în „eu”: câte lucruri mă așteaptă
  vesti(j) { return { cerere: !!this.cererea(j), duel: this.ai(j).reduce((s, p) => s + p.dueluri.filter(d => d.scor[j.id] === undefined).length, 0) }; }

  /* ---------- duelul: câte o rundă fiecare. Nu aduce puncte Nibiru, doar prietenie ---------- */
  duel(j, { id, joc } = {}) {
    this.permis(j); const p = this.ai(j).find(p => p.id === id) ?? nu(404, 'prieten', 'Nu găsesc prietenul acesta.');
    if (!are(this.joc.jocuri, joc) || !this.joc.jocuri[joc].varste.includes(p.varsta)) nu(400, 'joc', 'Alege un joc din listă.'); // jocurile cu pariuri nu sunt în listă
    if (p.dueluri.filter(d => Object.keys(d.scor).length < 2).length >= DUELURI_DESCHISE) nu(409, 'prea_multe', `Aveți deja ${DUELURI_DESCHISE} dueluri deschise. Terminați unul.`);
    p.dueluri.push({ id: litere(8), joc, la: this.joc.acum(), scor: {} }); this.anunta(); return { prieten: this.prieten(j, p) };
  }
  // chemată din Joc.terminaJoc: runda începută după provocare intră, la fiecare prieten, în cel mai vechi duel nejucat la jocul acela
  scor(j, cursa, scor) {
    if (!['14', '18'].includes(j.varsta) || !Number.isFinite(scor)) return; const n = Math.min(1e9, Math.max(0, Math.round(scor)));
    for (const p of this.ai(j)) {
      const d = p.dueluri.find(d => d.joc === cursa.joc && d.scor[j.id] === undefined && cursa.la >= d.la); if (!d) continue; d.scor[j.id] = n; this.S.nr++;
      if (Object.keys(d.scor).length < 2) continue; p.prietenie = Math.min(100, p.prietenie + PE_DUEL);
      const gata = p.dueluri.filter(d => Object.keys(d.scor).length === 2); if (gata.length > DUELURI_GATA) p.dueluri.splice(p.dueluri.indexOf(gata[0]), 1);
    }
  }

  /* ---------- ieșirile: celălalt nu primește nicio veste ---------- */
  al(j, id) { const p = are(this.S.prieteni, id) ? this.S.prieteni[id] : null; return p?.oameni[j.id] ? p : null; }
  sterge(j, { id } = {}) { this.permis(j); const p = this.al(j, id); if (p) { this.rupe(j.id, Planeta.celalalt(j, p)); this.peTacute(); this.salveaza(); } return {}; } // dacă m-a șters el întâi, e tot șters
  // merge și pentru cel care tocmai mi-a scanat codul
  blocheaza(j, { id } = {}) {
    this.permis(j); const S = this.S, p = this.al(j, id), c = are(S.cereri, id) && S.cereri[id].la === j.id ? S.cereri[id] : null, el = p ? Planeta.celalalt(j, p) : c?.de ?? nu(404, 'prieten', 'Nu găsesc prietenul acesta.');
    S.blocati[j.id] = [...new Set([...(S.blocati[j.id] ?? []), el])]; this.rupe(j.id, el);
    for (const x of Object.values(S.cereri)) if (x.de === el && x.la === j.id) this.inchide(x); else if (x.de === j.id && x.la === el) delete S.cereri[x.id];
    this.peTacute(); this.salveaza(); return {};
  }
  // rămâne doar dacă altcineva m-a blocat pe mine: e alegerea lui
  iesi(j) {
    this.permis(j); const S = this.S, p = Object.values(S.prieteni).some(p => p.oameni[j.id]), c = Object.values(S.cereri).some(c => c.de === j.id || c.la === j.id); if (!p && !c && !S.coduri[j.id] && !S.blocati[j.id]) return {};
    delete S.coduri[j.id]; delete S.blocati[j.id]; for (const p of Object.values(S.prieteni)) if (p.oameni[j.id]) delete S.prieteni[p.id];
    for (const c of Object.values(S.cereri)) if (c.de === j.id) delete S.cereri[c.id]; else if (c.la === j.id) this.inchide(c); this.peTacute(); this.salveaza(); return {};
  }
}

/* ---------- legătura cu motorul sălii (lib/joc.mjs): câmpul eu.planeta și scorul duelului ---------- */
export function leagaDeJoc(joc, { salveaza } = {}) {
  const P = joc.planeta = new Planeta(joc, { salveaza }); setInterval(() => P.curata(), 30_000).unref(); return P; // profilurile din codurile expirate pleacă și dacă nu mai întreabă nimeni
}
