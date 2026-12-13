/* Astro Sky: decolezi de pe poarta NIBIRU și sari din orice plutește, prin nori și pe lângă planete, până la planeta roz.
   Aici se leagă bucățile și merge bucla; regulile stau în zbor.js, traseul în traseu.js, cifrele în date.js. */
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { lerp, limita } from '../../nucleu/dom.js';
import { SCARA, IMBUNATATIRI, PRETURI } from './date.js';
import { faRandare } from './randare.js';
import { incarca } from './resurse.js';
import { faCerul, peCer } from './cer.js';
import { faDecorul } from './decor.js';
import { faScantei, peCadru } from './scantei.js';
import { faAstronaut, INALTIME } from './astronaut.js';
import { faObiectele, speta, FELURI } from './obiecte.js';
import { faTraseul } from './traseu.js';
import { faZborul, stareZbor } from './zbor.js';
import { faLectia } from './lectie.js';
import { faComenzile } from './comenzi.js';
import { faSunetele } from './sunete.js';
import { faEcranele } from './ecrane.js';

const { smoothstep } = T.MathUtils, APROAPE = .84; /* cât de aproape stă camera în meniu */
const spre = (a, b, viteza, dt) => lerp(a, b, 1 - Math.exp(-dt * viteza));
/* Jocul deschis acum, pentru roboții de probă din teste (import('/nibiru/arcade/jocuri/sky/joc.js')). Null când jocul e închis. */
export let deschis = null;

function curata(s) {
  const n = (v, max = 1e9) => Number.isFinite(v) ? Math.floor(limita(v, 0, max)) : 0;
  s.stele = n(s.stele) + n(s.inZbor, 1e5); s.inZbor = 0; s.record = n(s.record); s.zboruri = n(s.zboruri); s.invatat = s.invatat === true; s.peLat = s.peLat === true; s.usor = n(s.usor, 1e14);
  s.up = Object.fromEntries(IMBUNATATIRI.map(u => [u.id, n(s.up?.[u.id], PRETURI.length)])); s.vazute = Object.fromEntries(['storm', 'hawk', 'rock', 'jet'].map(k => [k, n(s.vazute?.[k], 9)]));
  return s;
}

export default async function (gazda) {
  const salvat = curata(gazda.salvat), telefon = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 600, z = stareZbor(), sunete = faSunetele(gazda.setari), loc3 = new T.Vector3();
  let oprit = false, record = Math.max(salvat.record, gazda.record), cadru = 0, inainte = 0, ceas = 0, salvatLa = 0, finalLa = 0, incalzit = false; const lumina = { r: 1, g: 1, b: 1, a: 0 };
  const j = { gazda, z, salvat, telefon, sunete, tine: () => gazda.tine(), vibreaza: gazda.vibreaza, record: () => record,
    lumineaza(r, g, b, a) { Object.assign(lumina, { r, g, b, a }); }, intors: () => salvat.peLat && telefon && innerHeight > innerWidth,
    /* Primele dăți când vezi un pericol i se scrie numele dedesubt. */
    eticheta(fel) { if (!incalzit || salvat.vazute[fel] >= (fel === 'jet' ? 2 : 4)) return false; salvat.vazute[fel]++; return true; } };

  const ecrane = j.ecrane = faEcranele(gazda, { telefon, actiuni: {
    apasat() { sunete.porneste(); sunete.fa('apasa'); }, sunet() { sunete.porneste(); }, boost: () => j.zbor.boost(), pauza: () => j.pauza(), porneste: () => salvat.invatat ? j.decoleaza() : lectie(), lectie: () => lectie(), sariLectia: () => j.lectie.termina(false), inteles: () => j.lectie.urmatorul(), meniu: () => meniul(), record: j.record,
    lat() { salvat.peLat = !salvat.peLat; gazda.tine(); ecrane.peLat(salvat.peLat); },
    cumpara(id) { const pret = PRETURI[salvat.up[id]]; sunete.porneste(); if (pret === undefined || salvat.stele < pret) { sunete.fa('gol'); return false; } salvat.stele -= pret; salvat.up[id]++; gazda.tine(); sunete.fa('cumpara'); return true; },
    unde() { loc3.set(z.x, z.y + 2.6, 0).project(cam); return { x: loc3.x * .5 + .5, y: .5 - loc3.y * .5 }; },
  } });
  if (telefon) ecrane.peLat(salvat.peLat); gazda.gata();

  const vedere = faRandare(ecrane.rad, { telefon, grafica: gazda.setari.grafica, salvat }), { scena, cam, m } = vedere; j.m = m; vedere.masoara();
  /* Ce s-a strâns nu se pierde: „inZbor” ține stelele unei curse neterminate și intră în sold la următoarea deschidere, dacă telefonul închide aplicația din fundal. */
  const inCursa = () => !j.lectie?.merge && ['decolare', 'zbor', 'pauza', 'cade'].includes(z.faza);
  const noteaza = () => { if (inCursa()) { salvat.record = Math.max(salvat.record, z.varf * 10 | 0); salvat.inZbor = z.stele; } gazda.tine(); };
  const pastreaza = () => { if (inCursa()) { salvat.record = Math.max(salvat.record, z.varf * 10 | 0); salvat.stele += z.stele; } z.stele = salvat.inZbor = 0; record = Math.max(record, salvat.record, gazda.record); gazda.tine(); };
  const ascuns = () => { if (!document.hidden) return; if (z.faza === 'zbor') j.pauza(); noteaza(); };
  const opreste = () => { if (oprit) return; oprit = true; deschis = null; cancelAnimationFrame(cadru); pastreaza(); ochi?.disconnect(); document.removeEventListener('visibilitychange', ascuns); j.comenzi?.opreste(); sunete.opreste(); j.obiecte?.opreste(); cerul?.opreste(); vedere.opreste(); ecrane.opreste(); };
  let cerul, decor, ochi; const iesit = () => oprit || !ecrane.rad.isConnected;
  let res; try { [res] = await Promise.all([incarca(gazda.baza, telefon, ecrane.progres), document.fonts.load('56px Anton', 'RECORDUL TĂU!').catch(() => 0)]); } catch (e) { opreste(); throw e; } /* gazda arată „Jocul nu a pornit” */
  if (iesit()) { opreste(); return { opreste }; } /* omul a ieșit cât se încărca */

  cerul = faCerul(vedere, res.tex, telefon); decor = faDecorul(vedere, res, telefon); j.sc = faScantei(scena, res.tex.puff, telefon); const { foc, fum } = j.sc, obiecte = j.obiecte = faObiectele(vedere, res, decor.aura, foc), astro = j.astro = faAstronaut(res); scena.add(astro.o);
  j.traseu = faTraseul(j); const zbor = j.zbor = faZborul(j); j.lectie = faLectia(j); j.comenzi = faComenzile(vedere.panza, ecrane.rad, j);

  /* ---------- trecerile dintre ecrane ---------- */
  const cameraMeniu = () => { const d = m.dist * APROAPE; return m.inalt * APROAPE / 2 * (d + 1.4) / d + m.sol - (m.aspect < 1 ? 2.5 : 0) + (m.aspect > 1.9 ? 1.9 : 0); };
  function meniul() {
    sunete.muzica(false); sunete.tacere(false); sunete.vant(0, 0); if (j.lectie.merge) { salvat.stele += z.stele; j.lectie.renunta(); z.faza = 'final'; } pastreaza();
    z.faza = 'meniu'; zbor.nou(); obiecte.goleste(); z.camY = cameraMeniu(); z.dist = APROAPE; ecrane.bani(); ecrane.arata('meniu');
  }
  function lectie() { j.lectie.renunta(); if (z.faza === 'pauza') z.faza = 'final'; if (z.faza !== 'decolare') j.lectie.incepe(); }
  j.decoleaza = (proba = false) => {
    if (z.faza === 'decolare') return; sunete.porneste(); sunete.tacere(false); const dinMeniu = z.faza === 'meniu'; zbor.nou(); if (!dinMeniu) { z.camY = cameraMeniu(); z.dist = APROAPE; j.lumineaza(1, 1, 1, 1); }
    z.faza = 'decolare'; z.cazut = 0; z.camX = 0; salvat.zboruri++; gazda.tine(); if (!proba) gazda.tura(); ecrane.arata('joc'); ecrane.cifre(z); ecrane.primulIndiciu(salvat.zboruri <= 3); ecrane.anunta('NIBIRU', 'Festival City'); decor.record(record); astro.sari(false); sunete.fa('lansare'); sunete.muzica(true);
  };
  j.pauza = () => { if (z.faza === 'zbor') { z.faza = 'pauza'; ecrane.cu('pauza', true); sunete.tacere(true); j.comenzi.uita(); } else if (z.faza === 'pauza' && ecrane.are('pauza')) { z.faza = 'zbor'; ecrane.cu('pauza', false); sunete.tacere(false); } };
  j.sunetul = () => { ecrane.rad.querySelector('.sk-zbor .sk-st button:last-child').click(); };
  /* Space, sus sau Enter: pasul firesc de pe ecranul pe care ești. */
  j.inainte = enter => { if (ecrane.are('reguli')) j.lectie.urmatorul(); else if (z.faza === 'meniu' && !ecrane.are('magazin')) salvat.invatat ? j.decoleaza() : lectie(); else if (z.faza === 'final' && !ecrane.are('magazin') && performance.now() - finalLa > 700) j.decoleaza(); else if (z.faza === 'zbor' && !enter) zbor.boost(); };
  function termina() {
    z.faza = 'final'; finalLa = performance.now(); const scor = z.varf * 10 | 0, stele = z.stele, nou = scor > record; salvat.stele += stele; z.stele = salvat.inZbor = 0; record = salvat.record = Math.max(record, scor); sunete.muzica(false); sunete.vant(0, 0); sunete.fa('final'); gazda.tine();
    gazda.incheie(scor, { metri: scor, zone: z.zona, praf: stele, sarituri: z.sarituri }); ecrane.final({ scor, zona: z.zona, stele, record, nou });
  }

  /* ---------- un cadru ---------- */
  const poza = { zboara: false, vx: 0, vy: 0, priveste: 0, rotire: 0, rostogol: 0, foc: 0 }, stai = priveste => Object.assign(poza, { zboara: false, vx: 0, vy: 0, priveste, rotire: 0, rostogol: 0, foc: 0 });
  function faza(dt, real) {
    if (z.faza === 'meniu') { stai(0); z.dist = spre(z.dist, APROAPE, 3, dt); z.camY = spre(z.camY, cameraMeniu(), 4, dt); return; }
    if (z.faza === 'decolare') {
      z.cazut += dt; stai(-.25); poza.foc = smoothstep(z.cazut, .25, .9); z.zgudui = Math.max(z.zgudui, poza.foc * .35); astro.s.ghemuit = Math.max(astro.s.ghemuit, smoothstep(z.cazut, 0, .5) * .55);
      fum.arunca('pornire', (Math.random() - .5) * .8, .1, Math.random() * .9 - .5, peCadru(60 + poza.foc * 70, dt)); if (poza.foc > .3) foc.arunca('pornire', 0, .1, 0, peCadru(150, dt));
      if (z.cazut > 1) { z.faza = 'zbor'; z.vy = 24 + salvat.up.lansare * 3; z.boost = .35 + salvat.up.lansare * .42; z.zgudui = .8; j.lumineaza(1, .8, .9, .35); fum.arunca('desprins', 0, .1, 0, 34); }
      return;
    }
    Object.assign(poza, { zboara: true, priveste: 0, rotire: 0, rostogol: 0, foc: 0 });
    if (z.faza === 'zbor') {
      const pasi = Math.max(1, Math.ceil(dt / .0125)); for (let i = 0; i < pasi && z.faza === 'zbor'; i++) zbor.pas(dt / pasi); if (j.lectie.merge && z.faza === 'zbor') j.lectie.pas(real);
      poza.foc = z.nova > 0 ? 1.3 : z.boost > 0 ? 1 : 0; poza.rostogol = z.ametit > 0 ? Math.sin(ceas * 22) * .35 * z.ametit : 0; poza.rotire = z.nova > 0 ? ceas * 9 : 0;
    } else if (z.faza === 'cade' || z.faza === 'final') { z.cazut += dt; z.vy = Math.max(-20, z.vy - 17 * dt); if (z.faza === 'cade') { z.y += z.vy * dt; poza.rostogol = z.cazut * 5; poza.rotire = z.cazut * 3; if (z.cazut > .75) termina(); } }
    poza.vx = z.vx; poza.vy = z.vy;
    if (z.faza !== 'final') { const tinta = z.faza === 'cade' ? z.camY - 4 : Math.max(z.y + lerp(1.6, 5.6, limita(z.vy / 20, 0, 1)) + Math.max(0, z.vy) * .1, z.varf - 2.6); z.camY = spre(z.camY, tinta, z.vy > 15 ? 5.5 : 4, dt); z.dist = spre(z.dist, 1, 1.6, dt); j.traseu.pana(z.camY + m.inalt + 14); }
  }
  function urma(dt, aer) { /* focul și fumul de sub tălpi, întinse pe drumul făcut în cadrul ăsta */
    const n = peCadru(telefon ? 130 : 240, dt), reteta = z.nova > 0 ? 'jetNova' : 'jet'; for (let i = 0; i < n; i++) foc.arunca(reteta, z.x - z.vx * dt * i / n, z.y + .15 - z.vy * dt * i / n, -.1, 1);
    foc.arunca('scantei', z.x, z.y, 0, peCadru(30, dt)); if (aer > .05) fum.arunca('jet', z.x, z.y - .3, -.4, peCadru(telefon ? 22 : 50, dt));
  }
  function etichete() { let n = 0; if (z.faza === 'zbor') for (const o of obiecte.lista) { if (!o.eticheta || o.folosit || n > 2 || Math.abs(o.y - z.camY) > m.inalt * .5) continue; loc3.set(o.x, o.y - (o.fel === 'jet' ? 2 : 2.3), 0).project(cam); ecrane.eticheta(n++, speta(o.fel), limita(loc3.x * .5 + .5, .16, .84) * m.L, (.5 - loc3.y * .5) * m.H); } ecrane.faraEtichete(n); }

  function pas(real) {
    z.incet = spre(z.incet, 1, 1.6, real); const dt = real * z.incet; ceas += dt; faza(dt, real);
    const aer = 1 - smoothstep(z.y / SCARA, 190, 300), joc = z.faza === 'zbor'; obiecte.pas(dt, ceas, z.camY); astro.o.position.set(z.x, z.y + INALTIME / 2, z.faza === 'cade' ? -z.cazut * 4 : 0); astro.o.visible = z.faza !== 'final'; astro.pas(dt, ceas, poza);
    if (joc && poza.foc > 0) urma(dt, aer); foc.pas(dt, 1); fum.pas(dt, .5 * (.15 + .85 * aer));

    z.zgudui *= Math.exp(-real * 4.5); z.camX = spre(z.camX, z.x * m.urmarire, 4, dt); const a = z.zgudui * .7, departe = m.dist * z.dist * (z.nova > 0 ? 1.12 : 1);
    cam.position.set(z.camX + (Math.random() - .5) * a, z.camY + (Math.random() - .5) * a, real ? spre(cam.position.z, departe, 7.7, real) : departe); cam.rotation.set(joc ? limita(z.vy, -12, 22) * .0016 : 0, -z.camX * .012, -z.vx * .0022); cam.updateMatrixWorld();

    const h = peCer(z.faza === 'meniu' ? 0 : Math.max(0, z.camY - 3) / SCARA); z.trasnet *= Math.exp(-real * 7); cerul.pas(h, ceas, z.trasnet); const s = decor.pas(h, ceas, z); obiecte.lumineaza(s); astro.contur.setRGB(lerp(.1, .3, s), lerp(.14, .1, s), lerp(.2, .26, s)).multiplyScalar(1 + poza.foc * 1.6);
    lumina.a *= Math.exp(-real * 5); const p = vedere.post;
    if (p) { p.u.ceas.value = ceas % 100; p.u.fulger.value.set(lumina.r, lumina.g, lumina.b, lumina.a); p.u.intins.value = spre(p.u.intins.value, joc ? limita((Math.abs(z.vy) - 16) / 10, 0, 1) * .015 : 0, 9.75, real); p.u.margini.value = .003 + poza.foc * .005 + z.zgudui * .008; p.putere.value = lerp(.3, .46, s); } else ecrane.fulger(lumina, lumina.a);
    if (z.faza !== 'meniu' && z.faza !== 'final') ecrane.cifre(z); etichete(); sunete.pas(); if (joc) { sunete.vant(Math.abs(z.vy), aer); sunete.cat(z.varf / 600 / SCARA, z.nova > 0); }
  }
  function ruleaza(t) {
    if (oprit) return; cadru = requestAnimationFrame(ruleaza); const brut = (t - inainte) / 1000 || .016; inainte = t; if (z.faza === 'pauza') return;
    if (z.faza === 'zbor' && !document.hidden && vedere.vegheaza(brut)) masoara(); pas(Math.min(.05, brut)); vedere.deseneaza(); if ((salvatLa += brut) > 5 && z.faza === 'zbor') { salvatLa = 0; noteaza(); }
  }

  /* ---------- măsuri, încălzire, pornire ---------- */
  function masoara() {
    const lat = m.jumatate; if (!vedere.masoara()) return; decor.marime(); j.sc.marime(m.H * m.dpr); const k = m.jumatate / lat;
    if (Math.abs(m.jumatate - lat) > 1 && (z.faza === 'zbor' || z.faza === 'pauza')) { j.traseu.stramta(k); z.x = limita(z.x * k, -m.jumatate, m.jumatate); z.tinta = null; j.comenzi.uita(); if (z.faza === 'zbor') j.pauza(); }
    if (z.faza === 'meniu') z.camY = cameraMeniu(); if (z.faza === 'pauza') { pas(0); vedere.deseneaza(); }
  }
  /* Desenează o dată câte două din fiecare obiect, sub ambele lumini: shaderele și pozele ajung pe placa video înainte de decolare, nu în primele secunde de joc. */
  function incalzeste() {
    FELURI.forEach((fel, i) => { for (let k = 0; k < 2; k++) obiecte.adauga(fel, cam.position.x + i % 6 - 2.5, cam.position.y + (i / 6 | 0) - 2); }); foc.arunca('stea', 0, cam.position.y, 0, 4); fum.arunca('sarit', 0, cam.position.y, 0, 4);
    const vechi = []; scena.traverse(o => { vechi.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); for (const t of Object.values(res.tex)) vedere.r.initTexture(t);
    cerul.u.parti.value.set(.5, .5, .5, .5); cerul.u.ceata.value = .5; for (const t of Object.values(cerul.medii)) { scena.environment = t.texture; vedere.deseneaza(); } for (const [o, v, f] of vechi) { o.visible = v; o.frustumCulled = f; } obiecte.goleste();
  }

  vedere.panza.addEventListener('webglcontextlost', () => { if (oprit) return; cancelAnimationFrame(cadru); gazda.mesaj('Telefonul a oprit grafica 3D. Ieși și intră din nou în joc.'); });
  masoara(); cam.position.z = m.dist * APROAPE; meniul(); pas(.016); incalzeste(); incalzit = true; meniul(); ochi = new ResizeObserver(() => { if (ecrane.rad.clientWidth !== m.L || ecrane.rad.clientHeight !== m.H) masoara(); }); ochi.observe(ecrane.rad); document.addEventListener('visibilitychange', ascuns);
  cadru = requestAnimationFrame(ruleaza); deschis = { ...j, pas, vedere, termina, meniul };
  return { opreste };
}
