// Nibiru Play: serverul. Pornire: node server.mjs   (PORT, implicit 8790). Tot ce face e descris în CONTRACT.md
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import { Joc } from './lib/joc.mjs';
import { Disc, cheile } from './lib/disc.mjs';
import { Flux } from './lib/flux.mjs';
import { Fisiere, Limita, antete, adresaReala, citesteCorp, cookie, json } from './lib/http.mjs';
import { leagaDeJoc } from './lib/album.mjs';
import { leagaDeJoc as leagaDuel } from './lib/duel.mjs';
import { leagaDeJoc as leagaParteneri, MAX_CORP_BON } from './lib/parteneri.mjs';
import { leagaDeJoc as leagaOrbita } from './lib/orbita.mjs';
import { leagaDeJoc as leagaPlaneta } from './lib/planeta.mjs';
import { leagaDeJoc as leagaOameni } from './lib/oameni.mjs';
import { Eroare, egal, semneaza, curat, amprenta } from './lib/unelte.mjs';

const AICI = path.dirname(fileURLToPath(import.meta.url));
const PAGINI = { '/live': '/live.html', '/scena': '/scena.html', '/organizator': '/organizator.html', '/stand': '/stand.html', '/casa': '/casa.html', '/favicon.ico': '/nibiru/icon-180.png' };
const ZI = 24 * 3600;

/* fără lib/ai.mjs: o campanie scrisă de mână, ca demonstrația să meargă mai departe */
function rezerva({ conditie, campanieAnterioara: a, lectie }) {
  const c = { titlu: 'Ne vedem la Nibiru', slogan: 'Ghicești piesa, vii, îți iei premiul.', artist: '', piesa: '', sponsor: '', loc: 'Roata Panoramică', zi: 'sâmbătă', ora: '17:00', misiune: 'Ghicește piesa împreună cu nava ta, apoi vino și arată codul.', premiu: 'Un abțibild Nibiru Play', planPloaie: 'Dacă plouă, ne mutăm la Muzeul Planetelor, la aceeași oră.', stoc: 40, puncte: 50, ...(a ?? {}) };
  const schimbari = [], t = String(conditie ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  if (a && /plou|ploai/.test(t)) { c.ploaie = true; if (c.loc !== 'Muzeul Planetelor') { schimbari.push(`Locul: ${c.loc} → Muzeul Planetelor. Acolo suntem la adăpost.`); c.loc = 'Muzeul Planetelor'; } }
  if (a && /jumatate|50 ?%/.test(t)) { const s = Math.max(1, Math.floor(c.stoc / 2)); schimbari.push(`Numărul de premii: ${c.stoc} → ${s}. Jumătate din buget înseamnă jumătate din premii.`); c.stoc = s; }
  if (a && lectie) { const { camp, valoare, deCe } = lectie.rezerva; c[camp] = valoare; return { ok: true, campanie: c, schimbari: [`${camp === 'slogan' ? 'Sloganul' : 'Misiunea'}: „${valoare}” ${deCe}`], motiv: 'Un singur lucru schimbat. Mâine vedem dacă a ajutat.', sursa: 'rezerva' }; }
  return { ok: true, campanie: c, schimbari, motiv: schimbari.length ? 'Am schimbat doar ce cere condiția nouă.' : 'Campanie de rezervă, scrisă de mână. AI-ul nu răspunde acum.', sursa: 'rezerva' };
}
async function aiImplicit(date) {
  let f; try { f = (await import('./lib/ai.mjs')).propuneCampanie; } catch (e) { console.error('AI indisponibil:', e.message); }
  return f ? f(date) : rezerva(date);
}

export async function pornesteServer({ port = 8790, gazda, dosarStare = path.join(AICI, 'date'), dosarCheie = dosarStare, dosarContinut = path.join(AICI, 'date'), caleAlbum = path.join(dosarContinut, 'album.json'), dosarPublic = path.join(AICI, 'public'), acum = Date.now, ai = aiImplicit, citesteBon, adresa = '' } = {}) {
  const citeste = f => JSON.parse(fs.readFileSync(path.join(dosarContinut, f), 'utf8'));
  const continut = { intrebari: citeste('intrebari.json'), pronosticuri: citeste('pronosticuri.json'), premii: citeste('premii.json') };
  const chei = cheile(dosarCheie), disc = new Disc(dosarStare), vechi = disc.incarca();
  const joc = new Joc({ continut, stare: vechi, secret: chei.secret, scrie: l => disc.scrie(l), acum });
  if (!vechi) { disc.scrie({ n: ++joc.S.n, la: acum(), tip: 'inceput', det: {}, m: { tot: joc.S } }); disc.salveaza(joc.S); }

  const album = leagaDeJoc(joc, { cale: caleAlbum, fisierStare: path.join(dosarStare, 'album-stare.json') });
  const duel = leagaDuel(joc, { album, fisierStare: path.join(dosarStare, 'duel-stare.json') });
  for (const p of album.album?.a.piese ?? []) if (p.sunet && !fs.existsSync(path.join(dosarPublic, p.sunet))) console.error(`date/album.json: „${p.nume}” nu are fișierul public${p.sunet}. Se aude ritmul nostru.`);

  const parteneri = leagaParteneri(joc, { cale: path.join(dosarContinut, 'parteneri.json'), fisierStare: path.join(dosarStare, 'parteneri-stare.json'), citesteBon, dosarPublic });
  const orbita = leagaOrbita(joc, { cale: path.join(dosarContinut, 'orbita.json') });
  const salveaza = () => { try { disc.salveaza(joc.S); } catch (e) { console.error('Nu pot salva starea:', e.message); } }, planeta = leagaPlaneta(joc, { salveaza }), oameni = leagaOameni(joc, { cale: path.join(dosarContinut, 'oameni-exemplu.json'), salveaza });
  if (album.album?.a.reclama) joc.jocuri.album.varste = ['18']; // un album plătit se joacă doar de la 18 ani, deci și punctele lui

  /* ---------- sunetul: numele fișierului ar putea spune răspunsul, deci pe telefon ajunge altul ---------- */
  const dosarAudio = path.join(dosarPublic, 'audio');
  const audio = () => { try { return fs.readdirSync(dosarAudio).filter(f => /\.(mp3|m4a|wav|ogg)$/i.test(f)).sort(); } catch { return []; } };
  const poreclaAudio = f => `a-${amprenta(chei.secret + f).slice(0, 14)}${path.extname(f).toLowerCase()}`;
  joc.audio = cale => { const f = cale && path.basename(String(cale)); return f && audio().includes(f) ? '/audio/' + poreclaAudio(f) : null; };

  const fisiere = new Fisiere(dosarPublic);
  const retea = () => Object.values(os.networkInterfaces()).flat().find(x => x && x.family === 'IPv4' && !x.internal)?.address ?? 'localhost';
  const adresaPublica = () => joc.S.setari.adresa || adresa || `http://${retea()}:${server.address()?.port ?? port}`;
  let lucreaza = null; // cât scrie AI-ul: {cerere, conditie, la}, ca ecranul mare să arate ce se întâmplă
  const flux = new Flux(joc, () => ({ adresa: adresaPublica(), lucreaza, planeta: planeta.S.nr, oameni: oameni.S.nr })); // planeta: un număr care crește când e o veste între prieteni; nu spune a cui
  const anuntaLucrul = x => { lucreaza = x; joc.versiune++; joc.laSchimbare(); };

  /* ---------- limite: strâns pe jucător, larg pe adresă (toată sala iese prin aceeași) ---------- */
  const peJucator = new Limita(40, 4), peAdresa = new Limita(9000, 1000), intrari = new Limita(800, 10), pinuri = new Limita(10, 1 / 30);
  const preaDes = () => new Eroare(429, 'prea_des', 'Prea repede. Așteaptă o clipă.');

  /* ---------- intrarea cu PIN ---------- */
  const semn = rol => { const pana = Math.floor(Date.now() / 1000) + ZI; return `${pana}.${semneaza(chei.secret, rol + pana)}`; };
  const are = (req, rol) => { const [pana, s] = cookie(req, 'np_' + rol).split('.'); return +pana > Date.now() / 1000 && egal(s ?? '', semneaza(chei.secret, rol + pana)); };
  const cere = rol => x => { if (!are(x.req, rol)) throw new Eroare(401, 'pin', 'Introdu PIN-ul.'); };
  function intraPin(rol, bun) {
    return x => {
      if (!pinuri.ia(rol + x.ip)) throw new Eroare(429, 'prea_des', 'Prea multe încercări. Așteaptă un minut.');
      if (!egal(String(x.corp.pin ?? '').trim(), bun)) throw new Eroare(401, 'pin', 'PIN greșit.');
      const https = x.req.headers['x-forwarded-proto'] === 'https';
      return { antete: { 'set-cookie': `np_${rol}=${semn(rol)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${ZI}${https ? '; Secure' : ''}` } };
    };
  }

  /* ---------- campania ---------- */
  async function campanie({ corp }) {
    const cerere = curat(corp.cerere, 600), lectie = corp.lectie === true ? joc.lectie() : null, conditie = lectie ? lectie.conditie : curat(corp.conditie, 300); // „Ce schimbăm mâine?”: cifrele le scrie serverul, nu pagina
    if (corp.lectie === true) {
      if (!lectie?.destule) throw new Eroare(409, 'putine', `${!lectie?.raspunsuri ? 'Nu a răspuns nimeni încă.' : lectie.raspunsuri === 1 ? 'A răspuns un singur om.' : `Au răspuns doar ${lectie.raspunsuri} oameni.`} Ne trebuie cel puțin 5 răspunsuri.`);
      if (!joc.S.campanie || joc.S.campanie.stare === 'inchisa') throw new Eroare(409, 'fara_campanie', 'Nu avem o campanie de schimbat. Scrie întâi una.');
    }
    if (!cerere && !conditie) throw new Eroare(400, 'cerere_goala', 'Scrie ce lansezi, cine plătește și când vrei oamenii la Nibiru.');
    if (lucreaza) throw new Eroare(409, 'ocupat', 'AI-ul scrie deja o campanie. Așteaptă puțin.');
    const veche = conditie && joc.S.campanie ? joc.dupaId(corp.campanieId || undefined) : null, inainte = veche && joc.campaniePublica(veche);
    const r0 = joc.raport(), rap = r0.cifre.auJucat ? r0 : joc.S.anterioare.at(-1) ?? null; // după o scenă nouă, ne sprijinim pe runda dinainte
    anuntaLucrul({ cerere, conditie, lectie: !!lectie, la: Date.now() }); const t0 = Date.now(); let r;
    const intrare = { cerere, conditie: conditie || undefined, campanieAnterioara: veche ? { ...inainte, locSenin: veche.locSenin } : undefined, rezultate: rap && { cifre: rap.cifre, pePiesa: rap.pePiesa, peVizite: rap.peVizite, peRunda: rap.peRunda }, context: { acum: acum(), linkPiesa: joc.S.setari.linkPiesa || undefined }, ...(lectie && { lectie: { ...lectie, rezerva: joc.lectieDeMana(lectie, veche) } }) };
    try { let t; r = await Promise.race([ai(intrare), new Promise((_, nu) => { t = setTimeout(() => nu(new Error('termen depășit')), 28_000); })]).finally(() => clearTimeout(t)); }
    catch (e) { console.error('AI:', e.message); r = rezerva(intrare); }
    finally { anuntaLucrul(null); }
    if (lectie && r?.ok === false) r = rezerva(intrare);
    if (r?.ok === false) throw new Eroare(422, r.cod ?? 'ai', r.mesaj ?? 'Nu am putut face campania. Scrie altfel cererea.');
    if (!r?.campanie) r = rezerva(intrare);
    if (veche && joc.S.campanie?.id !== veche.id) throw new Eroare(409, 'schimbata', 'Campania s-a schimbat între timp. Mai cere o dată.');
    if (lectie) { // o singură schimbare, oricâte ar propune AI-ul: prima care chiar schimbă ceva
      const prima = x => [x.schimbariDetaliate?.[0]?.camp, 'titlu', 'slogan', 'misiune', 'loc', 'zi', 'ora', 'premiu', 'stoc'].find(k => k && x.campanie[k] !== undefined && String(x.campanie[k]) !== String(inainte[k] ?? ''));
      if (!prima(r)) r = rezerva(intrare);
      const camp = prima(r); r = { ...r, campanie: camp ? { [camp]: r.campanie[camp] } : {}, schimbari: (r.schimbari ?? []).slice(0, 1), schimbariDetaliate: (r.schimbariDetaliate ?? []).slice(0, 1) };
    }
    const schimbare = inainte && { inainte, schimbari: r.schimbari ?? [], motiv: r.motiv ?? '', conditie, lectie: lectie && { cifra: lectie.cifra } }; // scena arată „înainte → acum” și de pe alt calculator
    const gata = joc.propune(r.campanie, { id: veche?.id, rezerva: r.sursa === 'rezerva', schimbare });
    return { campanie: gata, inainte, lectie: schimbare?.lectie ?? null, schimbari: r.schimbari ?? [], schimbariDetaliate: r.schimbariDetaliate ?? [], observatii: r.observatii ?? [], motiv: r.motiv ?? '', durataMs: r.durataMs ?? Date.now() - t0, sursa: r.sursa ?? 'rezerva' };
  }

  /* ---------- adresele: [cine are voie, ce face] ---------- */
  const oricine = () => {}, jucator = x => { if (!x.j) throw new Eroare(401, 'jucator_necunoscut', 'Intră din nou în joc.'); if (!peJucator.ia(x.j.id)) throw preaDes(); };
  const org = cere('org'), stand = cere('stand'), casa = cere('casa'), J = f => [jucator, f], O = f => [org, x => f(x.corp) ?? {}];
  const stareOrg = () => ({
    ...JSON.parse(flux.text(true)), urmatoarea: joc.urmatoareaIntrebare()?.id ?? null, intrebari: joc.intrebari.map(q => ({ id: q.id, artist: q.artist, text: q.text, audio: joc.audio(q.audio), folosita: joc.S.folosite.includes(q.id) })), // fără răspuns: laptopul poate fi pe proiector
    lectie: (l => l && { raspunsuri: l.raspunsuri, destule: l.destule, cifra: l.cifra, conditie: l.conditie })(joc.lectie()), audio: audio().map(f => '/audio/' + f), setari: joc.S.setari, piete: joc.piete(), stand: joc.stareStand().scanari
  });
  const qr = text => QRCode.toString(text, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#14061f', light: '#ffffff' } });
  const CAI = {
    'POST /api/intra': [x => { if (!intrari.ia(x.ip)) throw preaDes(); }, x => joc.intra(x.corp)],
    'GET /api/eu': J(x => ({ eu: joc.eu(x.j) })),
    'POST /api/varsta': J(x => ({ eu: joc.schimbaVarsta(x.j, x.corp.varsta) })),
    'POST /api/raspuns': J(x => ({ eu: joc.raspunde(x.j, x.corp) })),
    'POST /api/pronostic': J(x => ({ eu: joc.prezice(x.j, x.corp) })),
    'GET /api/bon': J(async x => { const bon = joc.bon(x.j, x.url.searchParams.get('id')); bon.qr = bon.cod ? await qr(bon.cod) : ''; return { bon }; }),
    'POST /api/echipaj': J(x => ({ echipaj: joc.echipajNou(x.j, x.corp) })),
    'POST /api/echipaj/intra': J(x => ({ echipaj: joc.echipajIntra(x.j, x.corp) })),
    'GET /api/arena': J(x => joc.arena(x.j)),
    'POST /api/arena/semnal': J(x => ({ ...joc.semnal(x.j, x.corp), eu: joc.eu(x.j) })),
    'POST /api/arena/pronostic': J(x => ({ pronostic: joc.alegePiata(x.j, x.corp) })),
    'GET /api/premii': J(x => joc.premii(x.j)),
    'POST /api/premii/cumpara': J(x => joc.cumpara(x.j, x.corp)),
    'POST /api/piesa/apasare': J(x => joc.apasa(x.j)),
    'GET /api/album': J(x => album.ecran(x.j)),
    'POST /api/album/incepe': J(x => album.incepe(x.j)),
    'POST /api/album/pauza': J(x => album.pauza(x.j, x.corp)),
    'POST /api/album/termina': J(x => album.termina(x.j, x.corp)),
    'POST /api/album/asculta': J(x => album.asculta(x.j)),
    'GET /api/album/clasament': [oricine, () => album.ecran(null)],
    'POST /api/org/album/inchide': O(() => album.inchide()),
    'POST /api/org/album/confirma': O(() => album.confirma()),
    'POST /api/org/album/reset': O(() => album.reset()),
    'POST /api/org/album/scoate': O(c => album.scoate(c)),
    'GET /api/org/album/raport': [org, () => ({ raport: album.raport() })],
    'GET /api/duel': J(x => duel.ecran(x.j)),
    'POST /api/duel/grup': J(x => duel.grup(x.j, x.corp)),
    'POST /api/duel/alege': J(x => duel.alege(x.j, x.corp)),
    'GET /api/duel/sala': [oricine, x => duel.sala(x.j)],
    'POST /api/duel/sala/alege': J(x => duel.salaAlege(x.j, x.corp)),
    'GET /api/duel/scena': [oricine, () => duel.scena()],
    'GET /api/org/duel/raport': [org, () => ({ raport: duel.raport() })],
    'POST /api/org/duel/porneste': O(c => duel.porneste(c)),
    'POST /api/org/duel/opreste': O(() => duel.opreste()),
    'POST /api/org/duel/reset': O(() => duel.reset()),
    'GET /api/parteneri': J(x => parteneri.ecran(x.j)),
    'POST /api/parteneri/cod': J(x => parteneri.cod(x.j, x.corp)),
    'POST /api/parteneri/story': J(x => parteneri.story(x.j, x.corp)),
    'POST /api/parteneri/bon': [...J(x => parteneri.bon(x.j, x.corp)), MAX_CORP_BON],
    'POST /api/parteneri/prevanzare': J(x => parteneri.prevanzare(x.j, x.corp)),
    'POST /api/parteneri/experienta': J(x => parteneri.experienta(x.j, x.corp)),
    'GET /api/parteneri/scena': [oricine, x => parteneri.scena(x.j)],
    'GET /api/org/parteneri/raport': [org, () => ({ raport: parteneri.raport() })],
    'POST /api/org/parteneri/coduri': O(c => parteneri.coduri(c)),
    'GET /api/puncte': J(x => joc.puncte(x.j, x.j.varsta === 'copil' ? {} : orbita.pentruPuncte(x.j))),
    'POST /api/joc/incepe': J(x => joc.incepeJoc(x.j, x.corp)),
    'POST /api/joc/termina': J(x => joc.terminaJoc(x.j, x.corp)),
    'GET /api/planeta': J(x => planeta.ecran(x.j)),
    ...Object.fromEntries(['cod', 'vezi', 'cere', 'raspunde', 'duel', 'sterge', 'blocheaza', 'iesi'].map(f => ['POST /api/planeta/' + f, J(x => planeta[f](x.j, x.corp))])),
    'POST /api/planeta/cod': J(async x => { const c = planeta.cod(x.j, x.corp); return { ...c, qr: await qr(`${adresaPublica()}/nibiru/#/planeta/${c.cod}`) }; }), // codul și ca imagine de scanat
    'GET /api/oameni': J(x => oameni.ecran(x.j)),
    'GET /api/oameni/mesaje': J(x => oameni.mesaje(x.j, { id: x.url.searchParams.get('id') })),
    ...Object.fromEntries(['fisa', 'pauza', 'cauta', 'saluta', 'treci', 'inapoi', 'scrie', 'rupe', 'blocheaza', 'raporteaza', 'iesi'].map(f => ['POST /api/oameni/' + f, J(x => oameni[f](x.j, x.corp))])),
    'GET /api/org/oameni': [org, () => oameni.organizator()],
    'POST /api/org/oameni/hotaraste': O(c => oameni.hotaraste(c)),
    'POST /api/org/oameni/exemple': O(c => (joc.setari({ oameniExemplu: c.pornit === true }), oameni.organizator())),
    'GET /api/orbita': J(x => orbita.ecran(x.j)),
    'GET /api/orbita/scena': [oricine, () => orbita.scena()],
    'GET /api/card': J(async x => { const c = parteneri.card(x.j); return { ...c, qr: await qr(c.cod) }; }),
    'POST /api/casa/intra': [oricine, intraPin('casa', chei.pinStand)],
    'GET /api/casa/stare': [casa, () => parteneri.stareCasa()],
    'POST /api/casa/incaseaza': [casa, x => parteneri.incaseaza(x.corp)],
    'GET /api/org/puncte/raport': [org, () => joc.raportPuncte(parteneri.cumparari())],
    'POST /api/stand/intra': [oricine, intraPin('stand', chei.pinStand)],
    'POST /api/stand/scaneaza': [stand, x => joc.scaneaza(x.corp.cod)],
    'GET /api/stand/stare': [stand, () => joc.stareStand()],
    'POST /api/org/intra': [oricine, intraPin('org', chei.pinOrganizator)],
    'POST /api/org/campanie': [org, campanie],
    'POST /api/org/campanie/aproba': O(c => ({ campanie: joc.aproba(c.id) })),
    'POST /api/org/campanie/inchide': O(c => ({ campanie: joc.inchide(c.id) })),
    'POST /api/org/campanie/editeaza': O(c => ({ campanie: joc.editeaza(c.id, c.campuri) })),
    'POST /api/org/runda/porneste': O(c => joc.porneste(c)),
    'POST /api/org/runda/urmatoarea': O(() => joc.urmatoarea()),
    'POST /api/org/runda/opreste': O(() => joc.opreste()),
    'POST /api/org/scena': O(c => joc.ecran(c.ecran)),
    'POST /api/org/pregateste-scena': O(c => joc.pregatesteScena(c)),
    'POST /api/org/exemple': O(c => ({ setari: joc.setari({ exemple: c.pornit }) })),
    'POST /api/org/noapte': O(() => joc.ingheata()),
    'POST /api/org/piata': O(c => joc.rezolvaPiata(c)),
    'POST /api/org/setari': O(c => ({ setari: joc.setari(c) })),
    'GET /api/org/stare': [org, stareOrg],
    'GET /api/org/raport': [org, () => ({ ...joc.raport(), anterioare: joc.S.anterioare, noapte: joc.S.noapte ?? null })]
  };
  const CU_STARE = /^\/api\/org\/(runda|pregateste)/; // răspund și cu starea nouă, ca ecranul să se schimbe imediat

  async function api(x) {
    const { req, res, url, cale } = x;
    const token = /^Bearer (\S+)$/i.exec(req.headers.authorization ?? '')?.[1]; x.j = joc.dinToken(token);
    if (cale === '/api/stare' || cale === '/api/flux') {
      if (req.method !== 'GET') throw new Eroare(405, 'metoda', 'Cererea nu e de felul potrivit.');
      const m = url.searchParams.get('marca'), marca = m === '1' || (m !== '0' && x.j?.varsta === '18'); // marca pleacă doar la 18 ani sau când o cere ecranul mare; fără vârstă, nimic de la sponsor
      // un tunel rapid Cloudflare ține fluxul pe loc, fără eroare; îl refuzăm, iar telefonul trece singur pe întrebări la 2 secunde
      if (cale === '/api/flux' && /\.trycloudflare\.com(:\d+)?$/i.test(req.headers.host ?? '')) throw new Eroare(503, 'fara_flux', 'Prin tunelul acesta starea se cere la 2 secunde.');
      if (cale === '/api/flux') { if (!flux.adauga(req, res, marca)) throw new Eroare(503, 'plin', 'Sala e plină. Încearcă puțin mai târziu.'); return; }
      const b = Buffer.from(flux.text(marca)); res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'content-length': b.length, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); return void res.end(b);
    }
    const ruta = CAI[`${req.method} ${cale}`];
    if (!ruta) throw CAI[`${req.method === 'GET' ? 'POST' : 'GET'} ${cale}`] ? new Eroare(405, 'metoda', 'Cererea nu e de felul potrivit.') : new Eroare(404, 'adresa', 'Adresa nu există.');
    if (req.method === 'POST' && req.headers['sec-fetch-site'] && !['same-origin', 'none'].includes(req.headers['sec-fetch-site'])) throw new Eroare(403, 'strain', 'Cererea vine de pe alt site.');
    x.corp = {}; ruta[0](x); if (req.method === 'POST') x.corp = await citesteCorp(req, ruta[2]); if (x.j && joc.dinToken(token) !== x.j) throw new Eroare(401, 'jucator_necunoscut', 'Intră din nou în joc.'); // cât a venit cererea, sala s-a golit: id-ul lui e deja al altcuiva
    joc.tic(); const { antete: h, ...r } = (await ruta[1](x)) ?? {};
    json(res, 200, CU_STARE.test(cale) ? { ok: true, ...r, stare: JSON.parse(flux.text(true)) } : { ok: true, ...r }, h);
  }

  async function paginile({ req, res, url, cale }) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { ok: false, cod: 'metoda', mesaj: 'Cererea nu e de felul potrivit.' });
    if (cale === '/') return void res.writeHead(302, { location: '/nibiru/' + url.search, 'cache-control': 'no-store' }).end();
    let c = PAGINI[cale.replace(/(.)\/$/, '$1')] ?? cale;
    if (c.startsWith('/audio/a-')) { const f = audio().find(f => '/audio/' + poreclaAudio(f) === c); if (f) c = '/audio/' + encodeURIComponent(f); }
    if (c.startsWith('/nibiru/duel/s/')) c = duel.fisier?.(c) ?? c; // la fel și fragmentele din „A doua piesă”
    if (await fisiere.trimite(req, res, c, cale.replace(/(.)\/$/, '$1'))) return;
    res.writeHead(404, { ...antete(cale), 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : '<!doctype html><html lang="ro"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Pagina nu există</title><link rel="stylesheet" href="/ui/ui.css"><main style="min-height:100vh;display:grid;place-content:center;gap:20px;text-align:center;padding:24px"><h1>Pagina nu există</h1><a class="btn" href="/nibiru/">Înapoi în aplicație</a></main></html>');
  }

  const server = http.createServer({ keepAliveTimeout: 65_000, headersTimeout: 20_000, requestTimeout: 30_000, maxHeaderSize: 16_384 }, async (req, res) => {
    try {
      const url = new URL(req.url, 'http://n'), cale = url.pathname, ip = adresaReala(req.socket.remoteAddress, req.headers);
      if (!peAdresa.ia(ip)) throw preaDes();
      joc.tic();
      await (cale.startsWith('/api/') ? api : paginile)({ req, res, url, cale, ip });
    } catch (e) {
      if (res.headersSent) return void res.destroy();
      const bun = e instanceof Eroare; if (!bun && e.code !== 'ERR_INVALID_URL') console.error(req.method, req.url, e);
      const http = bun ? e.http : e.code === 'ERR_INVALID_URL' ? 400 : 500, h = http === 429 ? { 'retry-after': '2' } : http === 413 ? { connection: 'close' } : {};
      json(res, http, { ok: false, cod: bun ? e.cod : 'server', mesaj: bun ? e.message : 'Ceva n-a mers. Mai încearcă.', ...(bun ? e.extra : {}) }, h);
    }
  });
  server.on('clientError', (e, s) => s.writable && s.end('HTTP/1.1 400 Bad Request\r\nconnection: close\r\n\r\n'));
  const ceas = setInterval(() => joc.tic(), 100), salvare = setInterval(() => { try { disc.salveaza(joc.S); } catch (e) { console.error('Nu pot salva starea:', e.message); } }, 2000);
  await new Promise((da, nu) => { server.once('error', nu); server.listen({ port, host: gazda, backlog: 2048 }, () => { server.off('error', nu); da(); }); });

  let inchis = false;
  async function inchide() { if (inchis) return; inchis = true; clearInterval(ceas); clearInterval(salvare); flux.inchide(); disc.inchide(joc.S); server.closeAllConnections(); await new Promise(g => server.close(g)); }
  return { server, joc, flux, disc, chei, port: server.address().port, adresa: adresaPublica, inchide };
}

/* ---------- pornit din terminal ---------- */
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 8790, date = path.join(AICI, 'date');
  // alt port = probă: ține starea separat, ca să nu strice seara adevărată
  const dosarStare = process.env.NP_DATE ? path.resolve(process.env.NP_DATE) : port === 8790 ? date : path.join(date, 'proba-' + port);
  const s = await pornesteServer({ port, dosarStare, dosarCheie: process.env.NP_DATE ? dosarStare : date, adresa: process.env.ADRESA ?? '', gazda: process.env.GAZDA || undefined }) // GAZDA=127.0.0.1 pe internet: se intră doar prin nginx
    .catch(e => { console.error(e.code === 'EADDRINUSE' ? `Portul ${port} e ocupat. Oprește celălalt server sau pornește cu PORT=8791.` : e); process.exit(1); });
  // pe scenă nu cădem din cauza unei erori scăpate
  for (const fel of ['uncaughtException', 'unhandledRejection']) process.on(fel, e => console.error('Eroare neprinsă, merg mai departe:', e));
  const b = `http://localhost:${s.port}`;
  console.log(`\nNibiru Play a pornit.\n\n  Aplicația     ${b}/nibiru/\n  Ecranul mare  ${b}/scena\n  Organizator   ${b}/organizator   PIN ${s.chei.pinOrganizator}\n  Stand         ${b}/stand         PIN ${s.chei.pinStand}\n  Casa          ${b}/casa          PIN ${s.chei.pinStand}\n  Pe telefoane  ${s.adresa()}/live\n\n  Starea: ${dosarStare}\n`);
  for (const semnal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(semnal, async () => { await s.inchide(); process.exit(0); });
}
