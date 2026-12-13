/* Tot ce se vede în jur și nu se atinge: poarta NIBIRU, norii, centura de asteroizi, dungile de viteză, luminile, linia recordului, semnele de meteorit și aura care te apără. */
import { LUMINA, AER as STRAT } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { intre, lerp, limita } from '../../nucleu/dom.js';
import { SCARA } from './date.js';
import { panza, piese } from './resurse.js';

const { smoothstep } = T.MathUtils, AER = [44, 40, 26];
export const stralucire = () => panza(128, 128, g => { const d = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 16; i++) d.addColorStop(i / 16, `rgba(255,255,255,${(1 - i / 16) ** 3.2 * .9})`); g.fillStyle = d; g.fillRect(0, 0, 128, 128); }, false);
const foaie = (map, alt = {}) => new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map, ...STRAT, ...alt }));

function norii(tex, telefon) {
  const grup = new T.Group(), gata = new Map();
  const mat = (i, plin, departe) => { const k = i + '|' + plin + departe; if (!gata.has(k)) gata.set(k, new T.SpriteMaterial({ map: tex['c' + i], ...STRAT, fog: false, opacity: plin, color: departe ? new T.Color(1.02, 1.08, 1.16) : new T.Color(1.22, 1.2, 1.18) })); return gata.get(k); };
  const nor = (i, x, y, z, lat, plin) => { i %= 5; const s = new T.Sprite(mat(i, plin, plin < 1 && z < -60)), p = tex['c' + i].image; s.scale.set(lat, lat * p.height / p.width, 1); s.position.set(x, y, z); s.updateMatrix(); s.matrixAutoUpdate = false; grup.add(s); };
  for (let i = 0; i < 7; i++) nor(i, intre(-34, 34), 14 + i * 9, intre(-70, -42), intre(10, 17), .9);
  const multi = telefon ? 38 : 90; for (let i = 0; i < multi; i++) { const z = -8 - 82 * Math.random() ** 1.1, lat = 8 - z * .75; nor(i, intre(-lat, lat), lerp(52, 205 * SCARA, i / multi) + intre(-6, 6), z, intre(7, 13) * (1 - z / 60), .96); }
  /* covorul de nori prin care ieși în stratosferă */
  const covor = telefon ? 15 : 48; for (let i = 0; i < covor; i++) { const z = -14 - i * 150 / covor; nor(i, intre(-1, 1) * (10 - z * .62), 194 * SCARA + intre(-4, 3) + z * .03, z, intre(14, 22) * (1 - z / 90), 1); }
  return grup;
}

function asteroizii(model, telefon) {
  const [p] = piese(model, 1), cate = telefon ? 70 : 320, o = new T.InstancedMesh(p.geo, p.mat, cate), pion = new T.Object3D(); p.mat.color.set(9271916); o.frustumCulled = false;
  for (let i = 0; i < cate; i++) { const z = intre(-70, -7); pion.position.set(intre(-1, 1) * (8 - z * .6), intre(715, 950) * SCARA, z); pion.rotation.set(intre(0, 6), intre(0, 6), intre(0, 6)); pion.scale.setScalar(intre(.3, 1.6) * (1 - z / 60)); pion.updateMatrix(); o.setMatrixAt(i, pion.matrix); }
  return o;
}

/* Linii scurte care trec pe lângă tine: stau într-o cutie care se repetă în jurul camerei și se lungesc cu viteza. */
function dungile(telefon) {
  const cate = telefon ? 130 : 260, loc = [], capat = []; for (let i = 0; i < cate; i++) { const p = AER.map(v => intre(0, v)); loc.push(...p, ...p); capat.push(0, 1); }
  const g = new T.BufferGeometry(), u = { centru: { value: new T.Vector3() }, viteza: { value: 0 }, tarie: { value: 0 } }; g.setAttribute('position', new T.Float32BufferAttribute(loc, 3)); g.setAttribute('capat', new T.Float32BufferAttribute(capat, 1));
  const o = new T.LineSegments(g, new T.ShaderMaterial({ ...LUMINA, uniforms: u,
    vertexShader: 'attribute float capat; uniform vec3 centru; uniform float viteza; varying float a; void main(){ vec3 cutie = vec3(44., 40., 26.), q = mod(position - centru, cutie) - cutie * .5; a = (1. - capat) * smoothstep(18., 10., abs(q.y)); gl_Position = projectionMatrix * viewMatrix * vec4(centru + q + vec3(0., (viteza * .06 + .02) * capat, -6.), 1.); }',
    fragmentShader: 'varying float a; uniform float tarie; void main(){ gl_FragColor = vec4(vec3(a * tarie), 1.); }' })); o.frustumCulled = false; return { o, u };
}

const atentie = () => panza(128, 128, g => {
  g.lineJoin = 'round'; g.beginPath(); g.moveTo(64, 16); g.lineTo(118, 108); g.lineTo(10, 108); g.closePath(); g.lineWidth = 16; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = g.strokeStyle = '#e8102e'; g.fill(); g.lineWidth = 6; g.stroke();
  g.fillStyle = '#fff'; g.font = '62px Anton, sans-serif'; g.textAlign = 'center'; g.fillText('!', 64, 100);
});

export function faDecorul(vedere, res, telefon) {
  const { scena, cam, m } = vedere, { tex } = res, aura = stralucire();
  const poarta = foaie(tex.gate); poarta.renderOrder = -5;
  const jos = foaie(panza(4, 256, g => { const d = g.createLinearGradient(0, 0, 0, 256); for (const [k, c] of [[0, '16,5,26,0'], [.1, '16,5,26,.32'], [.2, '16,5,26,.86'], [.275, '16,5,26,1'], [1, '10,3,18,1']]) d.addColorStop(k, `rgba(${c})`); g.fillStyle = d; g.fillRect(0, 0, 4, 256); })); jos.renderOrder = -4;
  const umbra = new T.Sprite(new T.SpriteMaterial({ map: aura, color: 0, transparent: true, opacity: .75, depthWrite: false })); umbra.scale.set(1.5, .26, 1); umbra.position.set(0, .02, -.7);
  const nori = norii(tex, telefon), asteroizi = asteroizii(res.modele.rock3, telefon), dungi = dungile(telefon);
  const soare = new T.DirectionalLight('#ffffff', 2.4), contra = new T.DirectionalLight('#ffffff', 2); soare.position.set(.55, .62, .56).normalize().multiplyScalar(20); contra.position.set(-9, 6, -10);
  const triunghi = new T.SpriteMaterial({ map: atentie(), transparent: true, depthTest: false, depthWrite: false }), semne = [0, 1, 2].map(() => { const s = new T.Sprite(triunghi); s.renderOrder = 60; s.visible = false; return s; });
  const scut = new T.Sprite(new T.SpriteMaterial({ map: aura, color: new T.Color(1.3, .3, .8), blending: T.AdditiveBlending, ...STRAT })); scut.scale.set(5.6, 6.4, 1); scut.visible = false;
  scena.add(poarta, jos, umbra, nori, asteroizi, dungi.o, soare, contra, ...semne, scut);

  /* Linia recordului: se vede doar după ce ai trecut o dată de 200 m. */
  const linie = new T.Group(), bara = new T.Mesh(new T.BoxGeometry(60, .05, .05), new T.MeshBasicMaterial({ color: new T.Color(3, 2, .5) })), scris = foaie(panza(512, 96, g => { g.font = '56px Anton, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('RECORDUL TĂU', 256, 68); }), { color: new T.Color(1.3, 1, .45), depthWrite: true }); scris.scale.set(3.2, .6, 1); scris.position.y = .42; linie.add(bara, scris); linie.visible = false; scena.add(linie);

  return {
    aura,
    marime() { const k = m.poarta; poarta.scale.set(2400 * k, 900 * k, 1); poarta.position.set(-215 * k, -108 * k, -1.4); jos.scale.set(80, 9, 1); jos.position.set(0, m.sol - 1.9, -1.3); },
    record(metri) { linie.visible = metri >= 200; linie.position.set(0, metri / 10 + 1, -1.6); },
    /* h = înălțimea pe harta cerului; z = starea zborului */
    pas(h, ceas, z, contur) {
      const spatiu = smoothstep(h, 270, 400), jos_ = z.camY < 30;
      poarta.visible = jos.visible = umbra.visible = jos_; nori.visible = z.camY < 330 * SCARA; if (asteroizi.visible = h > 660 && h < 1000) asteroizi.rotation.y = Math.sin(ceas * .02) * .05;
      soare.intensity = lerp(2.4, 2.5, spatiu); soare.color.setRGB(1, lerp(.94, .98, spatiu), lerp(.84, .96, spatiu)); contra.intensity = lerp(1.2, 3, spatiu); contra.color.setRGB(lerp(.7, 1, spatiu), lerp(.85, .25, spatiu), lerp(1, .62, spatiu));
      dungi.u.centru.value.copy(cam.position); dungi.u.viteza.value = z.vy; dungi.u.tarie.value = limita((Math.abs(z.vy) - 9) / 14, 0, 1) * .5 + spatiu * .03;
      const joc = z.faza === 'zbor', larg = m.jumatate > 6;
      for (let i = 0; i < 3; i++) { const w = joc ? z.avertizari[i] : null, s = semne[i]; if (s.visible = !!w) { s.scale.setScalar((larg ? 1.05 : 1) * (1.05 + .18 * Math.sin(w.t * 22))); s.position.set(w.x, z.camY + m.inalt * (larg ? .25 : .33), .5); } }
      const apara = joc ? limita(Math.max(z.aparat, z.nova) * 3, 0, 1) : 0; scut.visible = apara > 0; scut.material.opacity = apara * .85; scut.position.set(z.x, z.y + 1.4, -.7);
      return spatiu;
    },
  };
}
