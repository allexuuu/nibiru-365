/* Pânza 3D: camera, măsurile ecranului și calitatea care coboară singură când telefonul sau calculatorul nu ține pasul. */
import { PLACA } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { limita } from '../../nucleu/dom.js';
import { lucire } from './lucire.js';

const O_SAPTAMANA = 6048e5;

export function faRandare(loc, { telefon, grafica, salvat }) {
  /* Varianta ușoară: fără strălucire. Pe telefon mereu; pe calculator dacă a cerut-o omul sau dacă a mers greu în ultima săptămână. */
  const usor = telefon || grafica === 'usoara' || (grafica !== 'inalta' && Date.now() - (+salvat.usor || 0) < O_SAPTAMANA);
  const panza = document.createElement('canvas'); panza.className = 'sk-panza'; loc.prepend(panza);
  const r = new T.WebGLRenderer({ canvas: panza, antialias: usor, stencil: false, ...PLACA }); r.setClearColor(0);
  const scena = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .5, 3000);
  const plafon = grafica === 'usoara' ? 1.15 : telefon && grafica !== 'inalta' ? 1.5 : 2;
  /* inalt/lat = cât din lume încape pe ecran; jumatate = până unde ajunge astronautul; urmarire = cât îl urmează camera în lateral. */
  const m = { L: 1, H: 1, aspect: 1, inalt: 17, dist: 25, unghi: cam.fov / 2, jumatate: 3.4, urmarire: .06, poarta: .0068, sol: -4, dpr: 1, usor };
  let post = null, finete = 1;
  const pregateste = () => { r.toneMapping = post ? T.NoToneMapping : T.NeutralToneMapping; };
  if (!usor) post = lucire(r); pregateste();

  function masoara() {
    const L = loc.clientWidth, H = loc.clientHeight; if (!L || !H) return false;
    const a = L / H, raza = T.MathUtils.degToRad(m.unghi);
    Object.assign(m, { L, H, aspect: a, inalt: a < .75 ? Math.min(20.5, 8.9 / a) : a < 1.2 ? 15.5 : a < 1.9 ? 14 : 13.2, urmarire: a < 1 ? .06 : .04 });
    m.dist = m.inalt / 2 / Math.tan(raza); m.jumatate = limita((m.inalt * a / 2 - .7) / (1 - m.urmarire), 2.9, 16);
    m.poarta = a < .75 ? .0068 : Math.max(.0075, (m.inalt * a * 1.06 + 1.5) / 1970); m.sol = -558 * m.poarta;
    cam.aspect = a; cam.updateProjectionMatrix();
    const pixeli = telefon ? 115e4 : post ? 28e5 : 2e6;
    m.dpr = Math.min(devicePixelRatio || 1, plafon, Math.sqrt(pixeli / (L * H))) * finete;
    r.setPixelRatio(m.dpr); r.setSize(L, H, false); post?.marime(Math.floor(L * m.dpr), Math.floor(H * m.dpr));
    return true;
  }
  function faraLucire() { post.arunca(); post = null; m.usor = true; pregateste(); scena.traverse(o => { for (const x of [o.material].flat()) if (x) x.needsUpdate = true; }); }

  /* Se uită la câte 60 de cadre. Sub 50 pe secundă taie o treaptă; dacă tăierea n-a ajutat, o pune la loc și se oprește. */
  const v = { astept: 60, suma: 0, cadre: 0, inainte: 0, gata: false };
  function vegheaza(secunde) {
    if (v.gata || secunde > .2 || v.astept-- > 0) return false;
    v.suma += secunde; if (++v.cadre < 60) return false;
    const mediu = v.suma / v.cadre, inainte = v.inainte; v.suma = v.cadre = v.inainte = 0;
    if (inainte && mediu > inainte * .93) { finete = Math.min(1, finete / .8); v.gata = true; return true; }
    if (mediu <= 1 / 50) return false;
    if (post) { salvat.usor = Date.now(); faraLucire(); v.astept = 60; return true; }
    if (finete <= .62) { v.gata = true; return false; }
    v.inainte = mediu; finete *= .8; v.astept = 10; return true;
  }
  return {
    r, scena, cam, m, panza, masoara, vegheaza,
    get post() { return post; },
    deseneaza() { post ? post.deseneaza(scena, cam) : r.render(scena, cam); },
    opreste() {
      const gata = new Set(), arunca = x => { if (x && !gata.has(x)) { gata.add(x); x.dispose?.(); } };
      post?.arunca(); scena.traverse(o => { arunca(o.geometry); if (o.skeleton) arunca(o.skeleton); if (o.isInstancedMesh) arunca(o); for (const x of [o.material].flat()) if (x) { for (const k in x) if (x[k]?.isTexture) arunca(x[k]); for (const u of Object.values(x.uniforms ?? {})) if (u.value?.isTexture) arunca(u.value); arunca(x); } });
      r.dispose(); r.forceContextLoss(); panza.remove();
    },
  };
}
