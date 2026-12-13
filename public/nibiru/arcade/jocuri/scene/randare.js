/* Randarea: scena se desenează într-o imagine cu lumină peste alb, luminile tari se împrăștie (strălucirea), apoi totul trece prin culorile de film.
   Tot aici: mărimea pânzei, calitatea care scade când telefonul nu ține pasul (și urcă înapoi) și lumina de ambient. */
import { pePanza, TRIUNGHI, PLACA } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
const TREPTE = 5, RAZE = [3, 5, 7, 9, 11], PRAG = .82, STRALUCIRE = .5445; /* cât se adaugă din fiecare treaptă de ceață luminoasă */
const PLIN = pePanza('loc');
const tinta = (set = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, ...set });
const peEcran = (uniforms, fragmentShader, set = {}) => new T.ShaderMaterial({ uniforms, vertexShader: PLIN, fragmentShader, depthTest: false, depthWrite: false, ...set });

const taietura = () => peEcran({ imagine: { value: null } }, `uniform sampler2D imagine; varying vec2 loc;
  void main(){ vec4 c = texture2D(imagine, loc); gl_FragColor = vec4(c.rgb * smoothstep(${PRAG}, ${PRAG + .01}, dot(c.rgb, vec3(.2126, .7152, .0722))), 1.); }`);
/* Ceață pe o singură direcție; greutățile scad după un clopot. Se citesc doi vecini odată, cu filtrarea plăcii video. */
function ceata(raza) {
  const g = Array.from({ length: raza }, (_, i) => Math.exp(-.5 * i * i / (raza * raza))), tot = g[0] + 2 * g.slice(1).reduce((a, b) => a + b, 0), citiri = [];
  for (let i = 1; i < raza; i += 2) { const a = g[i], b = g[i + 1] ?? 0, w = a + b; citiri.push(`c += (texture2D(imagine, loc + pas * ${(i + b / w).toFixed(5)}).rgb + texture2D(imagine, loc - pas * ${(i + b / w).toFixed(5)}).rgb) * ${(w / tot).toFixed(6)};`); }
  return peEcran({ imagine: { value: null }, pas: { value: new T.Vector2() } }, `uniform sampler2D imagine; uniform vec2 pas; varying vec2 loc; void main(){ vec3 c = texture2D(imagine, loc).rgb * ${(g[0] / tot).toFixed(6)}; ${citiri.join(' ')} gl_FragColor = vec4(c, 1.); }`);
}
const finalul = () => peEcran({ imagine: { value: null }, ...Object.fromEntries(RAZE.map((_, i) => ['lumina' + i, { value: null }])) }, `uniform sampler2D imagine, ${RAZE.map((_, i) => 'lumina' + i).join(', ')}; varying vec2 loc;
  void main(){ gl_FragColor = vec4(texture2D(imagine, loc).rgb + ${STRALUCIRE} * (${RAZE.map((_, i) => `texture2D(lumina${i}, loc).rgb`).join(' + ')}), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`);

/* Camera cu lămpi din care se ia lumina de ambient și reflexiile: [poziție, mărime, rotire, putere (0 = cutie mată)]. */
const ODAIE = [[[-10.906, 2.009, 1.846], [2.328, 7.905, 4.651], -.195], [[-5.607, -.754, -.758], [1.97, 1.534, 3.955], .994], [[6.167, .857, 7.803], [3.927, 6.285, 3.687], .561], [[-2.017, .018, 6.124], [2.002, 4.566, 2.064], .333], [[2.291, -.756, -2.621], [1.546, 1.552, 1.496], -.286], [[-2.193, -.369, -5.547], [3.875, 3.487, 2.986], .516],
  [[-16.116, 14.37, 8.208], [.1, 2.428, 2.739], 0, 50], [[-16.109, 18.021, -8.207], [.1, 2.425, 2.751], 0, 50], [[14.904, 12.198, -1.832], [.15, 4.265, 6.331], 0, 17], [[-.462, 8.89, 14.52], [4.38, 5.441, .088], 0, 43], [[3.235, 11.486, -12.541], [2.5, 2, .1], 0, 20], [[0, 20, 0], [1, .1, 1], 0, 100]];
function ambient(r) {
  const s = new T.Scene(), cub = new T.BoxGeometry(), mat = new T.MeshStandardMaterial(), ale = [cub, mat], lampa = new T.PointLight(0xffffff, 900, 28, 2); cub.deleteAttribute('uv'); lampa.position.set(.418, 16.199, .3); s.add(lampa);
  const pune = (m, p, marime, ry) => { const c = new T.Mesh(cub, m); c.position.set(...p); c.scale.set(...marime); c.rotation.y = ry; s.add(c); ale.push(m); };
  pune(new T.MeshStandardMaterial({ side: T.BackSide }), [-.757, 13.219, .717], [31.713, 28.305, 28.591], 0);
  for (const [p, m, ry, putere] of ODAIE) pune(putere ? new T.MeshBasicMaterial({ color: new T.Color().setScalar(putere) }) : mat, p, m, ry);
  const g = new T.PMREMGenerator(r), t = g.fromScene(s, .04); g.dispose(); ale.forEach(x => x.dispose()); return t;
}

export function randare(panza, { telefon, grafica }) {
  const r = new T.WebGLRenderer({ canvas: panza, antialias: false, stencil: false, ...PLACA });
  r.shadowMap.enabled = grafica !== 'usoara'; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.08;
  const camera = new T.PerspectiveCamera(26, 16 / 9, 1, 260), lumina = ambient(r);
  const brut = tinta({ depthBuffer: true, samples: telefon ? 2 : 4 }), clar = tinta(), sir = RAZE.map(() => [tinta(), tinta()]);
  const tri = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(TRIUNGHI, 3)).setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)), foaie = new T.Mesh(tri), ochi = new T.Camera(); foaie.frustumCulled = false;
  const taie = taietura(), ceturi = RAZE.map(ceata), gata = finalul(); gata.uniforms.imagine.value = brut.texture; RAZE.forEach((_, i) => { gata.uniforms['lumina' + i].value = sir[i][1].texture; });
  const desen = (mat, unde) => { foaie.material = mat; r.setRenderTarget(unde); r.render(foaie, ochi); };
  let L = 1, I = 1, treapta = { usoara: .7, inalta: 1 }[grafica] ?? (telefon ? .85 : 1), greu = 0, usor = 0, urcari = 0; const sus = treapta;

  const eu = {
    r, camera, lumina: lumina.texture, get treapta() { return treapta; },
    masoara(l = L, i = I) {
      if (!l || !i) return; L = l; I = i; const d = Math.min(devicePixelRatio || 1, telefon ? 1.5 : 2) * treapta, w = Math.max(1, Math.floor(L * d)), h = Math.max(1, Math.floor(I * d));
      r.setPixelRatio(d); r.setSize(L, I, false); brut.setSize(w, h); camera.aspect = L / I; camera.updateProjectionMatrix();
      let a = Math.max(1, Math.round(w / 4)), b = Math.max(1, Math.round(h / 4)); clar.setSize(a, b);
      for (let k = 0; k < TREPTE; k++) { sir[k].forEach(t => t.setSize(a, b)); a = Math.max(1, Math.round(a / 2)); b = Math.max(1, Math.round(b / 2)); }
    },
    deseneaza(scena) {
      r.setRenderTarget(brut); r.render(scena, camera); taie.uniforms.imagine.value = brut.texture; desen(taie, clar); let de = clar;
      for (let k = 0; k < TREPTE; k++) { const m = ceturi[k].uniforms, [a, b] = sir[k]; m.imagine.value = de.texture; m.pas.value.set(1 / a.width, 0); desen(ceturi[k], a); m.imagine.value = a.texture; m.pas.value.set(0, 1 / a.height); desen(ceturi[k], b); de = b; }
      desen(gata, null);
    },
    /* Pregătește shaderele înainte de primul cadru, ca începutul să nu sacadeze. */
    incalzeste(scena) { r.setRenderTarget(brut); r.compile(scena, camera); r.setRenderTarget(null); },
    /* s = cât a ținut ultimul cadru. Scade rezoluția când cadrele sunt lente; după 12 secunde bune mai încearcă o dată în sus. */
    vegheaza(s) {
      if (s > .2 || grafica === 'inalta') { greu = 0; return; }
      greu = s > .026 ? greu + Math.min(.05, s) : Math.max(0, greu - s * 2); usor = s < .019 ? usor + s : 0;
      if (greu > (telefon ? 1.2 : 2.5) && treapta > .5) { treapta = Math.max(.5, treapta - .2); greu = usor = 0; eu.masoara(); }
      else if (usor > 12 && treapta < sus && urcari < 2) { urcari++; treapta = Math.min(sus, treapta + .15); greu = usor = 0; eu.masoara(); }
    },
    opreste() { for (const x of [brut, clar, ...sir.flat(), lumina, tri, taie, gata, ...ceturi]) x.dispose(); r.dispose(); r.forceContextLoss(); },
  };
  return eu;
}
