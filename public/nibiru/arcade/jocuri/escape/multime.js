/* Publicul: câțiva oameni cu oase aproape de drum, iar în spate sute de siluete desenate dinainte, câte trei ipostaze de fiecare om. */
import { T } from '../../nucleu/lume3d.js';
import { intre, sansa, unul } from './date.js';
import { modifica } from './materiale.js';
import { Om } from './personaje.js';
const W = 176, H = 384, RANDURI = 3, INALT = 2.16, LATI = INALT * W / H, STAU = ['Idle_Talking_Loop', 'Idle_FoldArms_Loop', 'Idle_TalkingPhone_Loop'], UNDE = new T.Vector3();

/* Planșa cu siluete: fiecare om pozat din față, în trei mișcări, sub luminile roz ale serii. */
function plansa(r, modele) {
  const n = modele.length, t = new T.WebGLRenderTarget(n * W, RANDURI * H, { samples: 4, type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), s = new T.Scene(), cam = new T.OrthographicCamera(-LATI / 2, LATI / 2, INALT - .06, -.06, .1, 10), auto = r.autoClear, ton = r.toneMapping; cam.position.z = 5;
  s.add(new T.HemisphereLight('#c8d4ff', '#7a5a48', 2.2)); for (const [c, i, p] of [['#ff9ad0', 2.6, [-.5, .9, -1]], ['#ffc088', 1.5, [-1, .6, .6]]]) { const l = new T.DirectionalLight(c, i); l.position.set(...p); s.add(l); }
  r.toneMapping = T.NoToneMapping; r.setRenderTarget(t); r.setClearColor(0, 0); r.clear(); r.autoClear = false;
  modele.forEach((m, i) => { const o = new Om(m, 1.6 + i % 4 * .06, m.miscari); o.g.rotation.y = Math.PI; s.add(o.g); for (let k = 0; k < RANDURI; k++) { o.acum = ''; o.face(k === 2 ? STAU[2] : 'Dance_Loop', 0); o.pas(.35 + k * .62 + i * .17); t.viewport.set(i * W, k * H, W, H); t.scissor.copy(t.viewport); t.scissorTest = true; r.setRenderTarget(t); r.render(s, cam); } s.remove(o.g); o.opreste(); });
  t.viewport.set(0, 0, n * W, RANDURI * H); t.scissorTest = false; r.setRenderTarget(null); r.autoClear = auto; r.toneMapping = ton; return t;
}
/* unde stau siluetele: în fața scenei și împrăștiate printre corturi */
function laScena() { let x, z; do { x = 8.2 + 20 * Math.random() ** 1.5; z = intre(214, 332); } while (Math.abs(x - 12.5) < 2.1 && [226, 250, 274, 298].some(t => Math.abs(t - z) < 1.6)); return [x, z]; }
function peParcurs() { const k = Math.random(); return k < .3 ? [intre(8, 24), intre(4, 40)] : k < .55 ? [intre(6.9, 9.1), intre(44, 118)] : [intre(6.45, 7.55), intre(125, 210)]; }
function siluete(poza, nOameni, cate, alege) {
  const g = new T.PlaneGeometry(LATI, INALT).translate(0, INALT / 2 - .05, 0), U = { ceas: { value: 0 } }, cel = new Float32Array(cate * 3), m4 = new T.Matrix4();
  const mat = modifica(new T.MeshBasicMaterial({ map: poza, alphaTest: .5, color: '#d8c3bd', side: T.DoubleSide }), 'silueta' + nOameni, U, { antet: 'attribute vec3 cel; uniform float ceas;', uv_vertex: `+vMapUv = (cel.xy + uv) / vec2(${nOameni}., ${RANDURI}.);`,
    begin_vertex: '+{ float dans = step(cel.y, 1.5); transformed.y += dans * .09 * abs(sin(ceas * 5.4 + cel.z)); transformed.x += .04 * uv.y * sin(ceas * 2.7 + cel.z); vec2 spre = cameraPosition.xz - (modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xz; float a = atan(spre.x, spre.y) * sign(instanceMatrix[0][0]); transformed.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * transformed.xz; }' });
  const p = new T.InstancedMesh(g, mat, cate); for (let i = 0; i < cate; i++) { const [x, z] = alege(), k = intre(.9, 1.02); m4.makeScale(sansa(.5) ? k : -k, k, k).setPosition(i % 2 ? x : -x, 0, -z); p.setMatrixAt(i, m4); cel.set([Math.floor(Math.random() * nOameni), Math.floor(Math.random() * RANDURI), Math.random() * 6.28], i * 3); }
  g.setAttribute('cel', new T.InstancedBufferAttribute(cel, 3)); p.frustumCulled = false; p.faraAdanc = true; p.U = U; return p;
}

export function multime(r, R, scena, A) {
  const modele = Object.values(R.om); for (const m of modele) m.miscari = Object.fromEntries(m.animations.map(a => [a.name, a])); const poza = plansa(r, modele), grupuri = [siluete(poza.texture, modele.length, A.d(520, 160), laScena), siluete(poza.texture, modele.length, A.d(460, 140), peParcurs)];
  const om = (i, h) => { const o = new Om(modele[(i * 3 + 1) % modele.length], h, modele[(i * 3 + 1) % modele.length].miscari, !A.mic); o.g.visible = false; scena.add(o.g); return o; };
  const plimbareti = Array.from({ length: A.d(44, A.usor ? 5 : 8) }, (_, i) => Object.assign(om(i, 1.58 + i * 7 % 5 * .05), { parte: i % 2 ? 1 : -1 })), vecini = Array.from({ length: A.d(10, 4) }, (_, i) => om(i, 1.58 + i * 7 % 5 * .05)); let asteapta = 0, rand = 0;

  /* un om de pe marginea drumului: se plimbă, vorbește sau dansează, după cât de aproape e de scenă */
  function aseaza(o, z) {
    const d = -z, u = Math.random(); let x, rot, ce = 'Walk_Formal_Loop'; o.mers = 0; o.gata = d > 336; if (o.gata) { o.g.visible = false; return; }
    if (d > 212) { x = 5.7 + u * 4.2; rot = intre(-.45, .45) - o.parte * .25; ce = u < .72 ? 'Dance_Loop' : STAU[2]; }
    else if (sansa(.62)) { x = 4.35 + u * 1.45; const s = unul([-1, 1]); o.mers = s * (1.05 + u * .35); rot = s > 0 ? Math.PI : 0; }
    else if (d > 124) { x = 6.1 + u * .5; rot = -o.parte * (Math.PI / 2 + intre(-.4, .4)); ce = STAU[Math.floor(u * 3)]; }
    else { x = 6.9 + u * 2; rot = -o.parte * (Math.PI / 2 + intre(-.8, .8)); ce = u < .5 ? STAU[2] : STAU[0]; }
    o.g.position.set(o.parte * x, 0, z); o.g.rotation.y = rot; o.face(ce, 0, { iute: o.mers ? Math.abs(o.mers) / 1.15 : .9 + u * .2 }); o.pas(Math.random() * 3);
  }
  return {
    grupuri, oameni: [...plimbareti, ...vecini],
    culoare(zi, noapte, k) { for (const g of grupuri) g.material.color.copy(zi).lerp(noapte, k); },
    festival(da) { for (const o of plimbareti) o.g.visible = false; if (da) { for (const o of vecini) { o.g.visible = false; o.loc = null; } plimbareti.forEach((o, i) => aseaza(o, 2 - (i + Math.random()) * 84 / plimbareti.length)); } },
    pasFestival(dt, z) {
      for (const g of grupuri) g.U.ceas.value += dt; rand++;
      plimbareti.forEach((o, i) => { if (o.gata) return; const p = o.g.position; p.z += o.mers * dt; if (p.z > z + 9) { aseaza(o, p.z - 92); if (o.gata) return; } const d = z - p.z; o.g.visible = d < 84 && d > -9; o.strans = (o.strans || 0) + dt; if (o.g.visible && (d < 30 || (i + rand) % 2)) { o.pas(o.strans); o.strans = 0; } });
    },
    /* în cartier oamenii stau la locurile lăsate de constructorul blocurilor: cei mai aproape de jucător */
    pasCartier(dt, cam, segmente) {
      if ((asteapta -= dt) <= 0) {
        asteapta = .4; const l = []; for (const s of segmente) for (const q of s.oameni) { const d = UNDE.set(q.x, q.y, q.z).distanceTo(cam); if (d < 85) l.push([d, q]); } const ales = l.sort((a, b) => a[0] - b[0]).slice(0, vecini.length).map(x => x[1]), ocupat = new Set();
        for (const o of vecini) if (o.loc && ales.includes(o.loc)) ocupat.add(o.loc); else { o.loc = null; o.g.visible = false; }
        for (const q of ales) { if (ocupat.has(q)) continue; const o = vecini.find(v => !v.loc); if (!o) break; o.loc = q; o.g.position.set(q.x, q.y, q.z); o.g.rotation.y = q.rot; o.g.visible = true; o.face(STAU[q.fel % 4 % 3], 0, { iute: .9 + q.fel % 3 * .1 }); o.pas(Math.random() * 3); }
      }
      for (const o of vecini) if (o.g.visible) o.pas(dt);
    },
    opreste() { for (const o of [...plimbareti, ...vecini]) o.opreste(); for (const g of grupuri) g.dispose(); poza.dispose(); },
  };
}
