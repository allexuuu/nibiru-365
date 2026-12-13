// Partenerii Nibiru, tot anul: cumperi de la un partener, dovedești, primești o parte din bani înapoi, în puncte. Punctele devin reducere la abonament și experiențe.
// Dovezile: cardul arătat la casă, poza bonului (citită de AI) și codul unic (sub cheiță sau codul cursei). Codul de bare nu dovedește nimic: e același pe toate dozele.
// Fără HTTP: primește date, întoarce date. Ce valorează un bon se hotărăște aici, niciodată în AI.
import fs from 'node:fs';
import path from 'node:path';
import { Eroare, curat, intreg, litere, semneaza, zi, ziPlus, ora } from './unelte.mjs';

const nu = (http, cod, mesaj, extra) => { throw new Eroare(http, cod, mesaj, extra); };
const DOVEZI = ['cod', 'bon', 'cursa', 'casa'], ZILE_BON = 7, POZE_PE_ZI = 15, GRESELI_PE_ZI = 20, CITIRI_DEODATA = 4, MAX_CODURI = 20_000, TERMEN_MS = 20_500;
export const MAX_PE_ZI = 3, SUMA_MAX = 5000; const PUNCTE_MAX = 100, LEI_PE_PUNCT = 10; // 1 Nibiru Coin la 10 lei înseamnă 1 % înapoi (10 Coin = 1 leu); multiplul partenerului îl crește
// socotit în bani întregi, ca 8,98 lei să nu piardă un punct la rotunjire
export const puncteDin = (suma, multiplu) => Math.min(PUNCTE_MAX, Math.max(1, Math.floor(Math.round(suma * 100) * multiplu / (LEI_PE_PUNCT * 100))));
export const MAX_POZA = 900 * 1024, MAX_CORP_BON = 1_300_000; // poza de 900 KB crește cu o treime în base64

/* ---------- datele din date/parteneri.json, verificate la pornire ---------- */
export function parteneriCurat(d) {
  const gresit = m => { throw new Error('date/parteneri.json: ' + m); }, lista = v => (Array.isArray(v) ? v.map(norm).filter(Boolean) : []), ids = new Set();
  const id = (v, unde) => { const x = String(v ?? ''); if (!/^[a-z0-9-]{2,30}$/.test(x) || ids.has(unde + x)) gresit(`${unde}: „id” are litere mici, cifre sau cratimă și e unic.`); ids.add(unde + x); return x; };
  if (!/^\d{4}-\d\d-\d\d$/.test(d?.deschidereNibiru ?? '') || Number.isNaN(Date.parse(d.deschidereNibiru))) gresit('„deschidereNibiru” e o dată de forma 2027-06-24.');
  if (!Array.isArray(d.parteneri) || !d.parteneri.length) gresit('lipsesc partenerii.');
  const parteneri = d.parteneri.map(p => {
    const x = { id: id(p.id, 'parteneri'), nume: curat(p.nume, 30), categorie: curat(p.categorie, 30), rival: curat(p.rival, 30), dovada: p.dovada, ceFaci: curat(p.ceFaci, 90), multiplu: p.multiplu ?? 1, puncteCod: p.puncteCod ?? null, casa: p.casa === true || p.dovada === 'casa', peNibiru: p.peNibiru === true, culoare: /^#[0-9a-f]{6}$/i.test(p.culoare) ? p.culoare : '#7a3cff', exemplu: p.exemplu !== false, magazin: lista(p.magazin), peBon: lista(p.peBon), comanda: p.comanda === true };
    if (!x.nume) gresit(`${x.id}: lipsește numele.`); if (!DOVEZI.includes(x.dovada)) gresit(`${x.nume}: „dovada” e cod, bon, cursa sau casa.`);
    if (!Number.isInteger(x.multiplu) || x.multiplu < 1 || x.multiplu > 10) gresit(`${x.nume}: „multiplu” e un număr întreg, de la 1 la 10.`);
    if (['cod', 'cursa'].includes(x.dovada) ? !Number.isInteger(x.puncteCod) || x.puncteCod < 1 || x.puncteCod > PUNCTE_MAX : x.puncteCod !== null) gresit(`${x.nume}: „puncteCod” (1–${PUNCTE_MAX}) se scrie doar la partenerii cu cod, și acolo e obligatoriu.`);
    x.puncte = x.puncteCod ?? puncteDin(100, x.multiplu); // pentru ecranele care arată o singură cifră: punctele pe un cod sau pe 100 de lei
    if (x.dovada === 'bon' && !x.magazin.length && !x.peBon.length) gresit(`${x.nume}: scrie la „magazin” cum apare numele pe bon.`);
    if ([x.nume, x.categorie, ...x.peBon].some(t => INTERZIS.alcool.test(norm(t)) || INTERZIS.tutun.test(norm(t)))) gresit(`${x.nume}: fără parteneri de alcool sau tutun.`);
    return x;
  });
  const v = d.prevanzare ?? {}, pret = intreg(v.pret, 1, 100_000, 0); if (!pret) gresit('prevânzarea are nevoie de „pret”.');
  const reduceri = (v.reduceri ?? []).map(r => ({ puncte: intreg(r.puncte, 1, 100_000, 0), lei: intreg(r.lei, 1, pret - 1, 0) })).sort((a, b) => a.puncte - b.puncte);
  if (!reduceri.length || reduceri.some((r, i) => !r.puncte || !r.lei || (i && (r.puncte === reduceri[i - 1].puncte || r.lei <= reduceri[i - 1].lei)))) gresit('la „reduceri”, mai multe puncte înseamnă o reducere mai mare.');
  const experiente = (d.experiente ?? []).map(e => ({ id: id(e.id, 'experiente'), titlu: curat(e.titlu, 50), detaliu: curat(e.detaliu, 120), puncte: intreg(e.puncte, 1, 100_000, 100), locuri: intreg(e.locuri, 0, 100_000, 0), varsta: ['14', '18'].filter(x => (e.varsta ?? ['18']).map(String).includes(x)), exemplu: e.exemplu !== false }));
  for (const t of [v.titlu, ...experiente.filter(e => e.varsta.includes('14')).flatMap(e => [e.titlu, e.detaliu])]) for (const p of parteneri) if (are(norm(t), norm(p.nume))) gresit(`„${t}” se vede și la 14–17 ani, deci nu poate numi partenerul ${p.nume}.`);
  return { deschidere: d.deschidereNibiru, parteneri, prevanzare: { titlu: curat(v.titlu, 50) || 'Abonament Nibiru', pret, reduceri, bonusPuncte: intreg(v.bonusPuncte, 0, 10_000, 0), exemplu: v.exemplu !== false }, experiente };
}

/* ---------- cum recunoaștem un cuvânt pe bon ---------- */
const norm = t => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const are = (text, cuvant) => ` ${text}`.includes(` ${cuvant}`);
// a doua plasă, sub ce spune AI-ul: oricare dintre ele oprește punctele pe rândul acela
const INTERZIS = {
  alcool: /\b(bere|beri|vin|vinuri|vodka|votca|whisky|whiskey|gin|tequila|lichior|coniac|cognac|brandy|sampanie|prosecco|cidru|tuica|palinca|rachiu|vermut|aperol|campari|jagermeister|jack daniels?|johnnie walker|absolut|bacardi|heineken|ursus|timisoreana|ciuc|bergenbier|stella artois|tuborg|carlsberg|peroni|corona extra|alcool|alcoolice?)\b/,
  tutun: /\b(tigari|tigarete|tigara|tutun|kent|marlboro|dunhill|winston|camel|pall mall|lucky strike|rothmans|parliament|heets|terea|iqos|glo|vuse|velo|vape|elf ?bar|nicotina)\b/
};
const SERVICII = /\b(garantie|sgr|punga|pungi|sacosa|sacose|plasa|reducere|discount)\b/;
const FARA_CASHBACK = /\b(garantie|sgr|punga|pungi|sacosa|sacose|plasa)\b/; // se scad din total; reducerile sunt scăzute deja
const opritDe = r => (r.fel === 'tutun' || INTERZIS.tutun.test(norm(r.text)) ? 'tutun' : r.fel === 'alcool' || INTERZIS.alcool.test(norm(r.text)) ? 'alcool' : '');
const bani = v => { const n = Math.round(Number(v) * 100) / 100; return Number.isFinite(n) && Math.abs(n) < 1e6 ? n : 0; };

/* ---------- poza: verificată după primii octeți, nu după ce spune telefonul ---------- */
export function poza(imagine) {
  const m = /^data:image\/(?:jpeg|jpg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(typeof imagine === 'string' ? imagine : ''); if (!m) nu(400, 'imagine', 'Trimite o poză a bonului.');
  const b = Buffer.from(m[1], 'base64'); if (b.length > MAX_POZA) nu(413, 'prea_mare', 'Poza e prea mare. Fă una mai mică.');
  const tip = b.subarray(0, 3).toString('hex') === 'ffd8ff' ? 'image/jpeg' : b.subarray(0, 4).toString('hex') === '89504e47' ? 'image/png' : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'image/webp' : nu(400, 'imagine', 'Trimite o poză a bonului.');
  return { tip, date: m[1] };
}

// campaniile cu story: omul pune povestea pe Instagram și primește Nibiru Coin, o singură dată la fiecare campanie. Le plătește partenerul
export const STORY = { 'coca-cola-story': { partener: 'coca-cola', puncte: 50 }, 'takis-story': { partener: 'takis', puncte: 50 } };
const DE_CE = { folosit: 'dovada a fost folosită deja', gresit: 'codul nu există', limita_zi: `peste ${MAX_PE_ZI} cumpărări în aceeași zi`, vechi: 'bonul are peste 7 zile', viitor: 'data de pe bon e din viitor', necitit: 'poza nu s-a putut citi', nu_e_bon: 'în poză nu era un bon', incomplet: 'nu se vedeau data, numărul sau totalul', fara_partener: 'nimic de la parteneri', alcool_tutun: 'doar alcool sau tutun', expirat: 'codul de pe card a expirat', bon_folosit: 'bonul cumpărării a adus deja puncte', varsta: 'cardul e al cuiva sub 18 ani' };
const leiText = n => `${n.toLocaleString('ro-RO', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} lei`; // 45 lei, 25,50 lei, 1.000 lei
const aproape = (a, b) => Math.abs(a - b) < 1.005; // un leu, cu rotunjirea zecimalelor
// suma scrisă de casier: număr sau text ca „120,50”. Orice altceva e refuzat, nu ghicit
const sumaCasa = v => { const n = typeof v === 'number' ? v : typeof v === 'string' && /^\d{1,4}([.,]\d{1,2})?$/.test(v.trim()) ? Number(v.trim().replace(',', '.')) : NaN; return n >= 1 && n <= SUMA_MAX ? bani(n) : nu(400, 'suma', `Suma e între 1 și ${SUMA_MAX} de lei.`); };

export class Parteneri {
  /* date: din parteneriCurat; secret: cheia serverului, pentru amprente; laPuncte(j, miscari, ce, det, bon): schimbă punctele jucătorului, o singură dată pe dovadă, după forma din Joc.misca, și întoarce id-ul bonului cerut; dinCard(cod): al cui e cardul */
  constructor({ date, secret, stare = null, acum = Date.now, laPuncte = () => null, dinCard = () => ({ stare: 'gresit' }) }) { this.d = date; this.secret = secret; this.acum = acum; this.laPuncte = laPuncte; this.dinCard = dinCard; this.versiune = 0; this.citesc = new Set(); this.incarca(stare); }
  stareNoua() { return { v: 1, coduri: {}, bonuri: {}, oameni: {}, cumparari: {}, respinse: {}, citite: 0, luate: {}, ultima: null, carduri: {}, casa: [], trecute: [], hartii: [], deDat: null }; } // trecute: cumpărările de la casă care așteaptă hârtia lor; hartii: bonurile magazinelor cu casă, trimise deja
  incarca(s) { this.S = s?.v === 1 ? { ...this.stareNoua(), ...s } : this.stareNoua(); const limita = ziPlus(zi(this.acum()), -ZILE_BON - 1); for (const [k, z] of Object.entries(this.S.bonuri)) if (z < limita) delete this.S.bonuri[k]; for (const k of ['trecute', 'hartii']) this.S[k] = this.S[k].filter(x => x.zi >= limita); delete this.S.casaBonuri; this.versiune++; } // un bon vechi e respins oricum, deci amprenta lui nu mai e de folos
  // „Pregătește scena”: jucătorii și punctele pornesc de la zero, deci și dovezile. Codurile tipărite rămân bune.
  reset() { const coduri = this.S.coduri; this.S = this.stareNoua(); for (const [k, c] of Object.entries(coduri)) this.S.coduri[k] = { ...c, folositLa: null }; this.versiune++; }

  zile() { return Math.max(0, Math.round((Date.parse(this.d.deschidere) - Date.parse(zi(this.acum()))) / 864e5)); }
  partener(id) { return this.d.parteneri.find(p => p.id === id) ?? nu(404, 'partener', 'Nu găsesc partenerul.'); }
  amprenta(...x) { return semneaza(this.secret, x.join('|')).slice(0, 32); }
  om(j) { const azi = zi(this.acum()), o = (this.S.oameni[j.id] ??= { zile: {}, istoric: [], abonament: null, experiente: [], story: {}, azi: '', poze: 0, greseli: 0 }); if (o.azi !== azi) { o.azi = azi; o.poze = o.greseli = 0; } return o; }
  noteazaLa(o, x) { o.istoric.unshift({ la: this.acum(), ...x }); o.istoric.length = Math.min(o.istoric.length, 30); }

  // câte cumpărări are azi la un partener, oricare ar fi dovada
  aziLa(o, id) { const x = o.zile[id], azi = zi(this.acum()); return x?.zi === azi ? x.n : 0; }
  plin(o, p) { return this.aziLa(o, p.id) >= MAX_PE_ZI; }

  /* ---------- vârstele: sub 14 pagina nu există; mărci și cumpărări doar de la 18 ---------- */
  permis(j, matur = false) {
    if (!j?.id) nu(401, 'jucator_necunoscut', 'Intră din nou în joc.'); if (!['14', '18'].includes(j.varsta)) nu(404, 'varsta', 'Pagina aceasta nu există în contul de copil.');
    if (matur && j.varsta !== '18') nu(403, 'varsta', 'Partenerii și cumpărăturile sunt doar de la 18 ani.');
  }
  ecran(j) {
    this.permis(j); const matur = j.varsta === '18', o = this.om(j), v = this.d.prevanzare;
    const misiuni = (j.misiuniFacute ?? []).map(m => ({ la: m.la, partener: null, ce: m.titlu, puncte: m.puncte }));
    return {
      zile: this.zile(), puncte: j.puncte, reclama: matur,
      parteneri: matur ? this.d.parteneri.map(({ id, nume, categorie, dovada, ceFaci, puncte, culoare, exemplu, multiplu, puncteCod, logo, casa, peNibiru }) => ({ id, nume, categorie, dovada, ceFaci, puncte, multiplu, puncteCod, culoare, logo: logo ?? null, casa, peNibiru, exemplu, reclama: true, azi: this.aziLa(o, id), maxim: MAX_PE_ZI })) : [],
      prevanzare: { ...v, bonusPuncte: matur ? v.bonusPuncte : 0, poateCumpara: matur && !o.abonament, cumparat: !!o.abonament, pretFinal: o.abonament?.pret ?? null },
      experiente: this.d.experiente.filter(e => e.varsta.includes(j.varsta)).map(({ locuri, varsta, ...e }) => ({ ...e, locuri, ramase: this.ramase({ id: e.id, locuri }), luata: o.experiente.includes(e.id) })),
      story: matur ? Object.keys(o.story ?? {}) : [],
      istoric: [...o.istoric.filter(x => matur || !x.partener), ...misiuni].sort((a, b) => b.la - a.la).slice(0, 30)
    };
  }

  /* ---------- dovezile ---------- */
  respinge(p, cod) { const r = (this.S.respinse[p ?? '-'] ??= {}); r[cod] = (r[cod] ?? 0) + 1; this.versiune++; }
  // o cumpărare dovedită: se numără, se vede pe ecranul mare și aduce puncte. luate: [{p, ce, detaliu (fără sumă, pentru istoric), suma (lei sau null), puncte}]
  dovedit(j, luate, { tip, citit = null, platit = luate[0].suma }) { // platit: banii cumpărării, o singură dată; produsul partener e deja în totalul magazinului partener
    const S = this.S, o = this.om(j), t = this.acum(), azi = zi(t), puncte = luate.reduce((s, l) => s + l.puncte, 0);
    for (const { p, ce, suma, puncte } of luate) {
      const c = (S.cumparari[p.id] ??= { n: 0, puncte: 0, oameni: {}, peZile: {} }); c.n++; c.puncte += puncte; c.suma = bani((c.suma ?? 0) + (suma ?? 0)); c.oameni[j.id] = (c.oameni[j.id] ?? 0) + 1; c.peZile[azi] = (c.peZile[azi] ?? 0) + 1;
      o.zile[p.id] = { zi: azi, n: this.aziLa(o, p.id) + 1 }; this.noteazaLa(o, { partener: p.id, ce, puncte });
    }
    S.ultima = { partener: luate[0].p.id, parteneri: luate.map(l => l.p.id), ce: luate[0].ce, suma: platit, puncte, porecla: j.porecla, la: t, ...(citit && { citit: this.pentruScena(citit) }) };
    this.versiune++; this.laPuncte(j, luate.map(({ p, ce, detaliu = ce, suma, puncte }) => ({ cate: puncte, fel: 'partener', titlu: p.nume, detaliu, partener: p.id, suma })), 'partener', { tip, parteneri: luate.map(l => l.p.id) }); return puncte;
  }
  // pe ecranul mare, restul cumpărăturilor rămâne un singur rând: ce a mai luat omul îl privește
  pentruScena({ magazin, data, total, randuri }) {
    const ale = randuri.filter(r => r.partener), n = randuri.length - ale.length, rest = bani(total - ale.reduce((s, r) => s + r.pret, 0));
    return { magazin, data, total, randuri: [...ale, ...(n && rest > 0 ? [{ text: n === 1 ? 'Alt produs' : `Alte ${n} ${n % 100 === 0 || n % 100 > 19 ? 'de ' : ''}produse`, pret: rest }] : [])] };
  }

  cod(j, { partener, cod } = {}) {
    this.permis(j, true); const p = this.partener(String(partener ?? '')), o = this.om(j), t = this.acum(), c = String(cod ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!p.puncteCod) nu(400, 'dovada', p.dovada === 'casa' ? `La ${p.nume} arăți cardul la casă.` : `La ${p.nume} dovada e bonul. Fă-i o poză.`);
    if (o.greseli >= GRESELI_PE_ZI) nu(429, 'prea_des', 'Prea multe coduri greșite. Mai încearcă mâine.');
    const x = c.length === 8 ? this.S.coduri[this.amprenta('cod', c)] : null;
    if (!x || x.p !== p.id) { o.greseli++; this.respinge(p.id, 'gresit'); nu(404, 'gresit', 'Codul nu e bun. Uită-te încă o dată la el.'); }
    if (x.folositLa) { this.respinge(p.id, 'folosit'); nu(409, 'folosit', 'Codul a fost folosit deja. Fiecare cod merge o singură dată.'); }
    if (this.plin(o, p)) { this.respinge(p.id, 'limita_zi'); nu(409, 'limita_zi', `La ${p.nume} ai deja ${MAX_PE_ZI} cumpărări azi. Codul rămâne bun pentru mâine.`); }
    x.folositLa = t; const ce = p.dovada === 'cursa' ? 'Cursă confirmată' : 'Cod de sub cheiță';
    return { puncte: this.dovedit(j, [{ p, ce, suma: null, puncte: p.puncteCod }], { tip: p.dovada }), partener: p.id, ce };
  }

  // demonstrație: captura nu pleacă de pe telefon și nu o verifică nimeni. La o campanie adevărată, aici intră verificarea postării
  story(j, { campanie } = {}) {
    this.permis(j, true); const id = String(campanie ?? ''), c = Object.hasOwn(STORY, id) ? STORY[id] : nu(404, 'campanie', 'Nu găsesc campania.'), p = this.partener(c.partener), o = this.om(j);
    o.story ??= {}; if (o.story[id]) nu(409, 'ai_deja', 'Ai luat deja Nibiru Coin pentru story-ul acesta.');
    o.story[id] = this.acum(); this.noteazaLa(o, { partener: p.id, ce: 'Story pe Instagram', puncte: c.puncte }); this.versiune++;
    this.laPuncte(j, [{ cate: c.puncte, fel: 'partener', titlu: p.nume, detaliu: 'Story pe Instagram', partener: p.id }], 'story', { campanie: id, partener: p.id, proba: true }); return { puncte: c.puncte, partener: p.id, campanie: id };
  }

  /* bonul: AI-ul citește, codul de aici judecă. citeste({tip, date}) → {ok, bon} */
  async bon(j, { imagine } = {}, citeste, incaAici = () => true) {
    this.permis(j, true); const img = poza(imagine), o = this.om(j);
    if (o.poze >= POZE_PE_ZI) nu(429, 'limita_poze', `Ai trimis ${POZE_PE_ZI} poze azi. Revino mâine.`);
    if (this.citesc.has(j.id)) nu(409, 'ocupat', 'Citesc deja un bon. Așteaptă puțin.'); if (this.citesc.size >= CITIRI_DEODATA) nu(503, 'ocupat', 'Se citesc mai multe bonuri acum. Trimite-l din nou peste câteva secunde.');
    this.citesc.add(j.id); o.poze++; this.versiune++; let r, t;
    try { r = await Promise.race([citeste(img), new Promise(g => { t = setTimeout(g, TERMEN_MS, null); })]); } catch (e) { console.error('Bonul:', e.message); } finally { clearTimeout(t); this.citesc.delete(j.id); }
    if (!incaAici()) nu(401, 'jucator_necunoscut', 'Intră din nou în joc.'); this.permis(j, true); // cât a citit AI-ul, se puteau schimba și sala, și vârsta
    if (!r?.ok || !r.bon) { this.om(j).poze--; this.respinge(null, 'necitit'); nu(422, 'necitit', 'Nu am putut citi bonul. Mai fă o poză.'); }
    this.S.citite++; return this.judeca(j, r.bon);
  }
  judeca(j, b) {
    const azi = zi(this.acum()), o = this.om(j), data = /^\d{4}-\d\d-\d\d$/.test(b.data) ? b.data : '', total = bani(b.total), numar = norm(b.numar).replace(/ /g, '').slice(0, 40).replace(/^[a-z]*0*(?=\d+$)/, ''), la = /^\d\d:\d\d/.exec(b.ora ?? '')?.[0] ?? '', magazin = curat(b.magazin, 40), m = norm(magazin);
    const alMagazinului = this.d.parteneri.find(p => p.magazin.some(c => are(m, c)) && (b.e_bon_fiscal === true || p.comanda)) ?? null;
    const randuri = (Array.isArray(b.randuri) ? b.randuri : []).slice(0, 40).map(r => { const x = { text: curat(r?.text, 40), pret: bani(r?.pret) }, oprit = opritDe({ text: x.text, fel: r?.fel }), p = !oprit && x.pret > 0 && this.d.parteneri.find(p => p.peBon.some(c => are(norm(x.text), c))); return { ...x, ...(p && { partener: p.id }), ...(oprit && { oprit }) }; }).filter(r => r.text);
    // cât se socotește: totalul fără alcool, tutun, garanția SGR și pungi
    const suma = bani(Math.min(total, Math.max(0, total - randuri.filter(r => r.oprit || FARA_CASHBACK.test(norm(r.text))).reduce((s, r) => s + r.pret, 0))));
    const citit = { magazin, data, total, randuri }, fara = (cod, motiv, p = alMagazinului?.id ?? null) => { this.respinge(p, cod); return { citit, suma, puncte: 0, cod, motiv }; };
    if (b.e_bon_fiscal !== true && b.e_comanda !== true) return fara('nu_e_bon', 'Nu văd un bon în poză. Mai fă una.');
    if (!data || !(total > 0) || !(numar || la)) return fara('incomplet', 'Nu se văd data, numărul sau totalul. Fă poza la tot bonul.'); if (!m) return fara('incomplet', 'Nu se vede numele magazinului. Fă poza la tot bonul.'); // antetul îndoit ar face din același bon două
    if (data > azi) return fara('viitor', 'Data de pe bon e din viitor.'); if (data < ziPlus(azi, -ZILE_BON)) return fara('vechi', 'Bonul are mai mult de 7 zile.');
    // două amprente, ca același bon să fie recunoscut și când numărul sau ora nu se citesc a doua oară. Dacă o dată s-a văzut doar numărul și altă dată doar ora, e același bon
    const cine = alMagazinului?.id ?? m.replace(/^(s ?c|sc) /, '').split(' ')[0], amp = (...x) => this.amprenta('bon', cine, data, total, ...x), oriunde = [numar && this.amprenta('bon', data, total, 'nr', numar), la && this.amprenta('bon', data, total, 'ora', la, j.id)].filter(Boolean), // numele magazinului se poate citi în două feluri (marca sau firma): numărul ține singur, ora doar la același om
      urme = [numar && amp('nr', numar), la && amp('ora', la), !la && amp('doar-nr'), !numar && amp('doar-ora')].filter(Boolean), cautate = [...urme.slice(0, numar && la ? 2 : 1), !la && amp('doar-ora'), !numar && amp('doar-nr'), ...oriunde].filter(Boolean); urme.push(...oriunde);
    if (cautate.some(u => this.S.bonuri[u])) return fara('folosit', 'Bonul a fost folosit deja. Un bon aduce Nibiru Coin o singură dată.');
    // cumpărarea e trecută deja la casă, cu cardul: hârtia ei nu mai aduce nimic, nici altcuiva. Casierul poate scrie totalul sau suma fără alcool
    // al lui se recunoaște și dacă a rotunjit casierul, cu cel mult un leu. Cumpărat la 23:59, trecut la casă după miezul nopții: tot o cumpărare
    const laFel = alMagazinului?.casa ? this.S.trecute.filter(x => x.p === alMagazinului.id && (x.zi === data || (la >= '23:30' && x.zi === ziPlus(data, 1))) && (x.suma === total || x.suma === suma || (x.om === j.id && (aproape(x.suma, total) || aproape(x.suma, suma))))) : [], laCasa = laFel.find(x => x.om === j.id) ?? laFel[0];
    if (laCasa) { this.S.trecute.splice(this.S.trecute.indexOf(laCasa), 1); for (const u of urme) this.S.bonuri[u] = data; return fara('folosit', 'Cumpărarea a fost trecută deja la casă, cu cardul.'); }
    const bune = randuri.filter(r => !r.oprit && r.pret > 0 && !SERVICII.test(norm(r.text))), gasiti = [];
    if (alMagazinului && bune.length && suma > 0) gasiti.push({ p: alMagazinului, ce: `Bon de ${leiText(total)}`, detaliu: 'Poza bonului', suma });
    for (const p of this.d.parteneri) { const ale = bune.filter(r => r.partener === p.id); if (p !== alMagazinului && (b.e_bon_fiscal === true || alMagazinului) && ale.length) gasiti.push({ p, ce: `Pe un bon de la ${magazin || 'magazin'}`, suma: bani(Math.min(total, ale.reduce((s, r) => s + r.pret, 0))) }); } // produsul partener se socotește din prețul lui
    for (const x of gasiti) x.puncte = puncteDin(x.suma, x.p.multiplu);
    if (!gasiti.length) return randuri.some(r => r.oprit) && !(bune.length && suma > 0) ? fara('alcool_tutun', 'Pentru alcool și tutun nu dăm Nibiru Coin.') : fara('fara_partener', 'Pe bon nu e nimic de la partenerii Nibiru.');
    const luate = gasiti.filter(x => !this.plin(o, x.p)), dejaAzi = gasiti.filter(x => !luate.includes(x)); for (const x of dejaAzi) this.respinge(x.p.id, 'limita_zi');
    if (!luate.length) return { citit, suma, puncte: 0, cod: 'limita_zi', motiv: `La ${dejaAzi.map(x => x.p.nume).join(' și ')} ai deja ${MAX_PE_ZI} cumpărări azi. Bonul rămâne bun pentru mâine.` }; // bonul nu se consumă
    for (const u of urme) this.S.bonuri[u] = data;
    if (alMagazinului?.casa) this.S.hartii.push({ p: alMagazinului.id, zi: data, om: j.id, total, suma }); // aceeași cumpărare nu mai trece și la casă
    const puncte = this.dovedit(j, luate, { tip: 'bon', citit, platit: luate[0].p === alMagazinului ? suma : bani(luate.reduce((s, l) => s + l.suma, 0)) }); return { citit, suma, puncte, partener: luate[0].p.id, parteneri: luate.map(({ p, suma, puncte }) => ({ id: p.id, nume: p.nume, suma, multiplu: p.multiplu, puncte })) };
  }

  /* ---------- la casa partenerului: casierul scanează cardul și scrie suma ---------- */
  stareCasa() { return { parteneri: this.d.parteneri.filter(p => p.casa).map(({ id, nume, multiplu, culoare, logo }) => ({ id, nume, multiplu, culoare, logo: logo ?? null })), ultimele: this.S.casa.map(({ la, ...x }) => x) }; }
  incaseaza({ cod, partener, suma } = {}) {
    const S = this.S, t = this.acum(), azi = zi(t), p = this.partener(String(partener ?? '')); if (!p.casa) nu(400, 'dovada', `La ${p.nume} nu se folosește cardul la casă.`);
    const { stare, j, cheie } = this.dinCard(cod), refuza = (http, c, mesaj) => { this.respinge(p.id, c); nu(http, c, mesaj); };
    if (cheie && S.carduri[cheie]) refuza(409, 'folosit', 'Codul a fost folosit deja. Cere-i codul nou de pe ecran.');
    if (stare === 'gresit' || !j) refuza(404, 'gresit', 'Codul nu e al unui card Nibiru.'); if (stare === 'expirat') refuza(410, 'expirat', 'Codul a expirat. Cere-i codul nou de pe ecran.');
    if (j.varsta !== '18') refuza(403, 'varsta', 'Cardul merge doar de la 18 ani.');
    const lei = sumaCasa(suma), o = this.om(j); if (this.plin(o, p)) refuza(409, 'limita_zi', `Are deja ${MAX_PE_ZI} cumpărări azi la ${p.nume}.`);
    const noaptea = ora(t) < '00:30' && ziPlus(azi, -1); if (S.hartii.some(x => x.p === p.id && x.om === j.id && (x.zi === azi || x.zi === noaptea) && (aproape(x.total, lei) || aproape(x.suma, lei)))) refuza(409, 'bon_folosit', 'A trimis deja bonul acestei cumpărări. O cumpărare aduce Nibiru Coin o singură dată.');
    for (const [k, la] of Object.entries(S.carduri)) if (la < t - 2 * 3_600_000) delete S.carduri[k]; // după două ore, codul e oricum expirat
    S.carduri[cheie] = t; S.trecute.push({ p: p.id, zi: azi, om: j.id, suma: lei });
    const puncte = puncteDin(lei, p.multiplu), x = { porecla: j.porecla, partener: p.id, nume: p.nume, suma: lei, puncte };
    S.casa.unshift({ la: t, ora: ora(t), ...x }); S.casa.length = Math.min(S.casa.length, 10);
    this.dovedit(j, [{ p, ce: `La casă, ${leiText(lei)}`, detaliu: 'La casă', suma: lei, puncte }], { tip: 'casa' }); return { ...x, multiplu: p.multiplu };
  }

  /* ---------- pe ce se duc punctele: preț fix, fără noroc ---------- */
  prevanzare(j, { puncte = 0 } = {}) {
    this.permis(j); if (j.varsta !== '18') nu(403, 'varsta', 'Abonamentul îl cumpără un părinte.');
    const v = this.d.prevanzare, o = this.om(j), r = Number(puncte) === 0 ? { puncte: 0, lei: 0 } : v.reduceri.find(x => x.puncte === Number(puncte)) ?? nu(400, 'reducere', 'Alege o reducere din listă.');
    if (o.abonament) nu(409, 'ai_deja', 'Ai deja abonamentul.'); if (j.puncte < r.puncte) nu(409, 'puncte', `Mai ai nevoie de ${r.puncte - j.puncte} Nibiru Coin.`);
    const pret = v.pret - r.lei; o.abonament = { la: this.acum(), pret, puncte: r.puncte }; if (r.puncte) this.noteazaLa(o, { partener: null, ce: `Reducere de ${r.lei} lei la abonament`, puncte: -r.puncte }); if (v.bonusPuncte) this.noteazaLa(o, { partener: null, ce: 'Ai luat abonamentul din timp', puncte: v.bonusPuncte });
    this.versiune++; this.laPuncte(j, [{ cate: -r.puncte, fel: 'abonament', titlu: `Reducere de ${r.lei} lei`, detaliu: v.titlu }, { cate: v.bonusPuncte, fel: 'bonus', titlu: 'Ai luat abonamentul din timp', detaliu: v.titlu, doar18: true }], 'prevanzare', { folosite: r.puncte, primite: v.bonusPuncte, pret, proba: true }); return { pretFinal: pret, reducere: r.lei, bonus: v.bonusPuncte, puncte: j.puncte, proba: true };
  }
  ramase(e) { return Math.max(0, e.locuri - (this.S.luate[e.id] ?? 0)); }
  experienta(j, { id } = {}) {
    this.permis(j); const o = this.om(j), e = this.d.experiente.find(x => x.id === id && x.varsta.includes(j.varsta)) ?? nu(404, 'experienta', 'Nu găsesc experiența.');
    if (o.experiente.includes(e.id)) nu(409, 'ai_deja', 'Ai deja experiența aceasta.'); if (this.ramase(e) < 1) nu(409, 'stoc', 'Locurile s-au dat.'); if (j.puncte < e.puncte) nu(409, 'puncte', `Mai ai nevoie de ${e.puncte - j.puncte} Nibiru Coin.`);
    this.S.luate[e.id] = (this.S.luate[e.id] ?? 0) + 1; o.experiente.push(e.id); this.noteazaLa(o, { partener: null, ce: e.titlu, puncte: -e.puncte }); this.versiune++;
    const bonId = this.laPuncte(j, [{ cate: -e.puncte, fel: 'experienta', titlu: e.titlu, detaliu: 'Bonul e la Premii', doar18: !e.varsta.includes('14') }], 'experienta', { experienta: e.id }, { tip: 'premiu', premiuId: 'experienta', album: true, varste: e.varsta, premiu: e.titlu }); return { puncte: j.puncte, bonId }; // album: true = bon dat de un modul separat; se deschide la Premii și se scanează la stand ca oricare altul
  }

  /* ---------- ecranul mare și raportul: doar numărători ---------- */
  scena(j = null) { // un jucător sub 18 ani care cere adresa ecranului mare nu primește mărcile
    const C = this.S.cumparari, marci = !j || j.varsta === '18', suma = k => Object.values(C).reduce((s, c) => s + c[k], 0);
    return { zile: this.zile(), total: { cumparari: suma('n'), puncte: suma('puncte') }, pePartener: marci ? this.d.parteneri.map(p => ({ id: p.id, nume: p.nume, culoare: p.culoare, exemplu: p.exemplu, cumparari: C[p.id]?.n ?? 0 })) : [], ultima: marci ? this.S.ultima : null, ultimele: marci ? this.S.casa.map(({ la, porecla, partener, suma, puncte }) => ({ la, porecla, partener, suma, puncte })) : [] };
  }
  raport() {
    const S = this.S, t = this.acum(), O = Object.values(S.oameni), r1 = this.d.prevanzare.reduceri[0], lei = p => Math.round(100 * p * r1.lei / r1.puncte) / 100; // cât ne costă punctele, dacă se folosesc toate
    const respinse = k => Object.entries(S.respinse[k] ?? {}).sort((a, b) => b[1] - a[1]).map(([cod, n]) => ({ cod, deCe: DE_CE[cod] ?? cod, n }));
    const parteneri = this.d.parteneri.map(p => { const c = S.cumparari[p.id], coduri = Object.values(S.coduri).filter(x => x.p === p.id); return { id: p.id, nume: p.nume, rival: p.rival, dovada: p.dovada, exemplu: p.exemplu, cumparari: c?.n ?? 0, oameni: Object.keys(c?.oameni ?? {}).length, auRevenit: Object.values(c?.oameni ?? {}).filter(n => n > 1).length, suma: c?.suma ?? 0, multiplu: p.multiplu, puncte: c?.puncte ?? 0, costLei: lei(c?.puncte ?? 0), peZile: Object.entries(c?.peZile ?? {}).sort().map(([zi, n]) => ({ zi, n })), respinse: respinse(p.id), coduri: !p.puncteCod ? null : { facute: coduri.length, folosite: coduri.filter(x => x.folositLa).length } }; });
    const ab = O.filter(o => o.abonament);
    return {
      generatLa: t, ora: ora(t), zile: this.zile(), total: { cumparari: parteneri.reduce((s, p) => s + p.cumparari, 0), oameni: new Set(Object.values(S.cumparari).flatMap(c => Object.keys(c.oameni))).size, puncte: parteneri.reduce((s, p) => s + p.puncte, 0) },
      parteneri, bonuri: { citite: S.citite, respinse: respinse('-') }, prevanzare: { proba: true, cumparate: ab.length, cuReducere: ab.filter(o => o.abonament.puncte).length, puncteFolosite: ab.reduce((s, o) => s + o.abonament.puncte, 0) },
      experiente: this.d.experiente.map(e => ({ id: e.id, titlu: e.titlu, luate: S.luate[e.id] ?? 0, locuri: e.locuri }))
    };
  }
  // codurile pleacă o singură dată, spre tipar. Pe disc rămâne doar amprenta lor
  coduriNoi({ partener, cate } = {}) {
    const p = this.partener(String(partener ?? '')), n = intreg(cate, 1, 200, 10); if (!p.puncteCod) nu(400, 'dovada', `La ${p.nume} dovada e ${p.dovada === 'casa' ? 'cardul' : 'bonul'}, nu codul.`);
    if (Object.keys(this.S.coduri).length + n > MAX_CODURI) nu(409, 'prea_multe', 'Sunt deja prea multe coduri.');
    const coduri = []; while (coduri.length < n) { const c = litere(8), k = this.amprenta('cod', c); if (!this.S.coduri[k]) { this.S.coduri[k] = { p: p.id, la: this.acum(), folositLa: null }; coduri.push(c); } } this.versiune++;
    return { partener: p.id, nume: p.nume, coduri };
  }
}

/* ---------- legătura cu motorul sălii (lib/joc.mjs) ---------- */
export function leagaDeJoc(joc, { cale, fisierStare, citesteBon, dosarPublic } = {}) {
  citesteBon ??= async x => (await import('./bon-ai.mjs')).citesteBonCuAI(x);
  // un parteneri.json scris greșit oprește doar pagina partenerilor, nu tot serverul
  let date; try { date = parteneriCurat(JSON.parse(fs.readFileSync(cale, 'utf8'))); } catch (e) { console.error('Partenerii nu pornesc.', e.message); const oprit = () => nu(503, 'parteneri', 'Pagina partenerilor nu e pregătită încă.'); return { parteneri: null, ecran: oprit, cod: oprit, bon: oprit, prevanzare: oprit, experienta: oprit, scena: oprit, raport: oprit, coduri: oprit, card: oprit, stareCasa: oprit, incaseaza: oprit, cumparari: () => [] }; }
  // logoul se arată doar dacă fișierul există; altfel ecranul pune inițiala
  for (const p of date.parteneri) p.logo = dosarPublic ? ['svg', 'webp', 'png'].map(e => `/nibiru/parteneri/logo/${p.id}.${e}`).find(f => fs.existsSync(path.join(dosarPublic, f))) ?? null : null;
  const citeste = () => { try { return JSON.parse(fs.readFileSync(fisierStare, 'utf8')); } catch { return null; } };
  // întâi dovada pe disc, împreună cu punctele ei (deDat), apoi punctele, într-un singur rând de registru. Oprit brusc între ele, le dăm la pornire; refDat spune dacă au ajuns deja
  const da = ({ ref, jucator, miscari, ce, det, bon }) => {
    const om = joc.S.jucatori[jucator], puncte = miscari.reduce((s, m) => s + joc.misca(om, m.cate, m), 0), b = bon && joc.bonNou(om, bon); if (ce === 'partener') joc.ziActiva(om); if (det.tip === 'casa') om.cardNr++;
    om.refDat = ref; joc.noteaza(ce, { jucator: om.id, puncte, ...det }, { jucatori: [om], bonuri: b ? [b] : [] }); return b?.id ?? null;
  };
  const laPuncte = (j, miscari, ce, det, bon = null) => { P.S.deDat = { ref: litere(12), jucator: j.id, miscari, ce, det, bon }; P.versiune++; salveaza(); return da(P.S.deDat); };
  const P = new Parteneri({ date, secret: joc.secret, acum: () => joc.acum(), laPuncte, dinCard: cod => { const { j, ...x } = joc.dinCard(cod); return { ...x, j: ca(j) }; } }), vechi = citeste(); let sesiune = joc.S.sesiune, salvat = -1;
  if (vechi?.stare) { P.incarca(vechi.stare); if (vechi.sesiune !== sesiune) P.reset(); else { salvat = P.versiune; const d = P.S.deDat, om = d && joc.S.jucatori[d.jucator]; if (om && om.refDat !== d.ref) { console.error('Dau punctele rămase de la oprirea bruscă:', d.ce, d.jucator); da(d); } } }
  function salveaza() { if (salvat === P.versiune) return; const t = `${fisierStare}.${process.pid}.tmp`; try { fs.writeFileSync(t, JSON.stringify({ sesiune, stare: P.S }), { mode: 0o600 }); fs.renameSync(t, fisierStare); salvat = P.versiune; } catch (e) { console.error('Partenerii nu se pot salva:', e.message); } }
  const proaspat = () => { if (sesiune === joc.S.sesiune) return; salveaza(); try { fs.copyFileSync(fisierStare, fisierStare.replace(/\.json$/, `-${sesiune}.json`)); } catch {} sesiune = joc.S.sesiune; P.reset(); salveaza(); };
  // modulul vede jucătorul printr-o copie mică: vârsta și punctele de acum, plus misiunile terminate
  const ca = j => j && { get id() { return j.id; }, get varsta() { return j.varsta; }, porecla: j.porecla, get puncte() { return joc.soldul(j); }, get misiuniFacute() { return joc.misiuni(j).filter(m => m.facuta && m.id !== 'vizita' && j.misiuni[m.id]).map(m => ({ la: j.misiuni[m.id], titlu: m.titlu, puncte: m.puncte })); } };
  const cu = f => (...x) => { proaspat(); try { return f(...x); } finally { salveaza(); } }, cuEu = f => (j, c) => { const r = f(ca(j), c); return { ...r, eu: joc.eu(j) }; };
  return {
    parteneri: P, ecran: cu(j => P.ecran(ca(j))), cod: cu(cuEu((j, c) => P.cod(j, c))), story: cu(cuEu((j, c) => P.story(j, c))), prevanzare: cu(cuEu((j, c) => P.prevanzare(j, c))), experienta: cu(cuEu((j, c) => P.experienta(j, c))),
    async bon(j, c) { proaspat(); try { const r = await P.bon(ca(j), c, citesteBon, () => { proaspat(); return joc.S.jucatori[j.id] === j; }); return { ...r, eu: joc.eu(j) }; } finally { salveaza(); } },
    card: cu(j => { P.permis(ca(j), true); return joc.card(j); }), stareCasa: cu(() => P.stareCasa()), incaseaza: cu(c => P.incaseaza(c)), cumparari: cu(() => P.raport().parteneri),
    scena: cu(j => P.scena(j)), raport: cu(() => P.raport()), coduri: cu(c => P.coduriNoi(c))
  };
}
