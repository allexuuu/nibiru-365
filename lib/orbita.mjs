// Orbita: sezonul dintre două veri. Locul vine doar din Stardust, adică din jocuri și din seria de zile; Nibiru Coin nu contează aici.
// Vârstele au clasamente separate: cine are 14–17 ani nu concurează cu cine poate cumpăra. Premiile au locuri fixe, fără noroc.
import fs from 'node:fs';
import { Eroare, curat, intreg, zi } from './unelte.mjs';

const nu = (http, cod, mesaj) => { throw new Eroare(http, cod, mesaj); };
const VARSTE = ['14', '18'], PRIMII = 10, VECINI = 2, locul = x => (x?.puncte > 0 ? x.loc : null); // fără niciun punct în sezon, încă fără loc

/* ---------- date/orbita.json, verificat la pornire ---------- */
export function orbitaCurat(d) {
  const gresit = m => { throw new Error('date/orbita.json: ' + m); };
  for (const k of ['inceput', 'finala']) if (!/^\d{4}-\d\d-\d\d$/.test(d?.[k] ?? '') || Number.isNaN(Date.parse(d[k]))) gresit(`„${k}” e o dată de forma 2027-06-24.`);
  if (d.inceput >= d.finala) gresit('sezonul începe înainte de finală.');
  const premii = (l, unde) => {
    if (!Array.isArray(l) || !l.length) gresit(`lipsesc premiile din „${unde}”.`); const ids = new Set();
    const P = l.map(p => {
      const x = { id: String(p?.id ?? ''), dela: p?.dela, panala: p?.panala, titlu: curat(p?.titlu, 50), detaliu: curat(p?.detaliu, 120), varsta: VARSTE.filter(v => (p?.varsta ?? VARSTE).map(String).includes(v)) };
      if (!/^[a-z0-9-]{2,30}$/.test(x.id) || ids.has(x.id)) gresit(`${unde}: „id” are litere mici, cifre sau cratimă și e unic.`); ids.add(x.id);
      if (!x.titlu) gresit(`${unde}, ${x.id}: lipsește titlul.`);
      if (!Number.isInteger(x.dela) || !Number.isInteger(x.panala) || x.dela < 1 || x.panala < x.dela) gresit(`${unde}, ${x.id}: locurile merg de la „dela” la „panala”, de la 1 în sus.`);
      return x;
    }).sort((a, b) => a.dela - b.dela);
    for (const v of VARSTE) P.filter(p => p.varsta.includes(v)).forEach((p, i, L) => { if (i && p.dela <= L[i - 1].panala) gresit(`${unde}: locul ${p.dela} are două premii la aceeași vârstă.`); });
    return P;
  };
  const serie = (Array.isArray(d.serie) ? d.serie : []).map(p => ({ zile: p?.zile, puncte: p?.puncte })); // premiile seriei de zile
  if (serie.some((p, i) => !Number.isInteger(p.zile) || !Number.isInteger(p.puncte) || p.zile < 2 || p.puncte < 1 || p.puncte > 50_000 || (i && p.zile <= serie[i - 1].zile))) gresit('„serie” are praguri de zile în ordine crescătoare, fiecare cu punctele lui (1–50.000).');
  const ex = l => (Array.isArray(l) ? l : []).slice(0, 30).map(([nume, puncte, membri]) => ({ nume: curat(nume, 24), puncte: intreg(puncte, 1, 1e6, 1), membri: intreg(membri, 1, 20, 2) }));
  return { nume: curat(d.nume, 30) || 'Orbita', inceput: d.inceput, finala: d.finala, serie, premii: premii(d.premii, 'premii'), premiiClan: premii(d.premiiClan, 'premiiClan'), exemple: { jucatori: ex(d.exemple?.jucatori), clanuri: ex(d.exemple?.clanuri) } };
}

export class Orbita {
  constructor(date, joc) { this.d = date; this.joc = joc; this.tinut = { v: -1 }; }
  sezon() { return { nume: this.d.nume, finala: this.d.finala, zile: Math.max(0, Math.round((Date.parse(this.d.finala) - Date.parse(zi(this.joc.acum()))) / 864e5)), inceput: this.d.inceput }; }
  // la puncte egale e mai sus cine a ajuns primul acolo; exemplele rămân după oamenii adevărați
  static ordine = (a, b) => b.puncte - a.puncte || a.exemplu - b.exemplu || a.la - b.la || a.nr - b.nr;
  // clasamentele se refac doar când s-a schimbat ceva: pagina cardului întreabă la 2 secunde
  liste(v) {
    const { joc } = this, S = joc.S; if (this.tinut.v !== joc.versiune || this.tinut.S !== S) this.tinut = { v: joc.versiune, S }; if (this.tinut[v]) return this.tinut[v];
    const pune = (L, ex) => { if (S.setari.exemple) ex.forEach((x, i) => L.push({ ...x, id: null, exemplu: true, la: i, nr: i })); L.sort(Orbita.ordine).forEach((x, i) => (x.loc = i + 1)); return { L, dupaId: new Map(L.filter(x => x.id).map(x => [x.id, x])) }; };
    const oameni = Object.values(S.jucatori).filter(j => j.varsta === v).map((j, i) => ({ id: j.id, nume: j.porecla, puncte: joc.sezonul(j), exemplu: false, la: j.stardustLa ?? Infinity, nr: i }));
    const clanuri = Object.values(S.echipaje).filter(e => e.varsta === v && e.membri.length).map((e, i) => { const m = e.membri.map(id => S.jucatori[id]).filter(Boolean); return { id: e.id, nume: e.nume, puncte: m.reduce((s, j) => s + joc.sezonul(j), 0), membri: m.length, exemplu: false, la: Math.max(0, ...m.map(j => j.stardustLa ?? 0)), nr: i }; });
    return (this.tinut[v] = { oameni: pune(oameni, this.d.exemple.jucatori.map(({ nume, puncte }) => ({ nume, puncte }))), clanuri: pune(clanuri, this.d.exemple.clanuri) });
  }
  premii(care, v) { return this.d[care].filter(p => p.varsta.includes(v)); }
  premiul(care, v, x) { return x && x.puncte > 0 ? this.premii(care, v).find(p => x.loc >= p.dela && x.loc <= p.panala) ?? null : null; } // fără niciun punct, niciun premiu
  // următorul premiu mai bun și câte puncte lipsesc ca să treci de cel care ține acum locul
  urmatorul(v, L, eu) {
    const P = this.premii('premii', v), am = this.premiul('premii', v, eu); if (!am) { const pe = P.find(p => eu.loc >= p.dela && eu.loc <= p.panala); if (pe) return { premiu: pe.id, loc: eu.loc, lipsesc: 1 }; } // e pe loc, dar fără niciun punct
    const p = P.filter(p => p.panala < (am ? am.dela : eu.loc)).at(-1); return p ? { premiu: p.id, loc: p.panala, lipsesc: Math.max(1, (L[p.panala - 1]?.puncte ?? 0) - eu.puncte + 1) } : null;
  }
  static fereastra = (L, i) => L.filter((x, k) => k < PRIMII || (i >= 0 && Math.abs(k - i) <= VECINI));
  pentruPuncte(j) { const s = this.sezon(), { L, dupaId } = this.liste(j.varsta).oameni; const x = dupaId.get(j.id); return { nume: s.nume, zile: s.zile, loc: locul(x), total: L.length }; }
  // ecranul mare: primii de la 18 ani în sus și clanurile lor, doar cine are puncte
  scena() { const L = this.liste('18'), pune = (l, n) => l.L.filter(x => x.puncte > 0).slice(0, n).map(({ loc, nume, puncte, membri, exemplu }) => ({ loc, nume, puncte, ...(membri && { membri }), exemplu })); return { sezon: this.sezon(), primii: pune(L.oameni, 5), clanuri: pune(L.clanuri, 5) }; }
  ecran(j) {
    if (!VARSTE.includes(j?.varsta)) nu(404, 'varsta', 'Pagina aceasta nu există în contul de copil.');
    const v = j.varsta, S = this.joc.S, { oameni, clanuri } = this.liste(v), eu = oameni.dupaId.get(j.id), e = S.echipaje[j.echipaj], c = e && clanuri.dupaId.get(e.id), public_ = P => P.map(({ varsta, ...p }) => p);
    return {
      sezon: this.sezon(), eu: { loc: locul(eu), puncte: eu.puncte, total: oameni.L.length, premiu: this.premiul('premii', v, eu)?.id ?? null, urmatorul: this.urmatorul(v, oameni.L, eu) },
      clasament: Orbita.fereastra(oameni.L, eu.loc - 1).map(x => ({ loc: x.loc, nume: x.nume, puncte: x.puncte, eu: x === eu, exemplu: x.exemplu })), premii: public_(this.premii('premii', v)),
      clan: c ? { id: e.id, nume: e.nume, invitatie: e.invitatie, loc: locul(c), total: clanuri.L.length, puncte: c.puncte, premiu: this.premiul('premiiClan', v, c)?.id ?? null, membri: e.membri.map(id => S.jucatori[id]).filter(Boolean).map(m => ({ porecla: m.porecla, puncte: this.joc.sezonul(m), eu: m === j })).sort((a, b) => b.puncte - a.puncte) } : null,
      clanuri: Orbita.fereastra(clanuri.L, c ? c.loc - 1 : -1).map(x => ({ loc: x.loc, nume: x.nume, puncte: x.puncte, membri: x.membri, eu: x === c, exemplu: x.exemplu })), premiiClan: public_(this.premii('premiiClan', v))
    };
  }
}

/* ---------- legătura cu motorul sălii: un orbita.json scris greșit oprește doar Orbita ---------- */
export function leagaDeJoc(joc, { cale }) {
  let date; try { date = orbitaCurat(JSON.parse(fs.readFileSync(cale, 'utf8'))); } catch (e) { console.error('Orbita nu pornește.', e.message); const oprit = () => nu(503, 'orbita', 'Orbita nu e pregătită încă.'); return { ecran: oprit, scena: oprit, pentruPuncte: () => ({}) }; }
  joc.praguri = date.serie; return new Orbita(date, joc);
}
