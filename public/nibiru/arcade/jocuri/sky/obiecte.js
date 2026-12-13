/* Obiectele din aer: cum arată fiecare, rezerva din care se refolosesc și mișcarea lor. Ce se întâmplă când le atingi stă în zbor.js. */
import { AER } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { intre, lerp, alege, limita } from '../../nucleu/dom.js';
import { OBIECTE, ROCI } from './date.js';
import { cuContur, panza, piese } from './resurse.js';
import { avionul } from './avion.js';
import { peCadru } from './scantei.js';

export const FELURI = [...Object.keys(OBIECTE), ...ROCI, 'hawk', 'storm', 'ball', 'ring', 'star', 'jet'];
const CLASE = { ball: 'minge', star: 'stea', ring: 'inel', jet: 'avion', storm: 'rau', hawk: 'rau', rock1: 'rau', rock3: 'rau', rock5: 'rau' };
export const speta = fel => fel.startsWith('rock') ? 'rock' : fel;

/* Cercul roșu, rupt în patru, care spune „ocolește”. */
const cerc = () => panza(256, 256, g => {
  const d = g.createRadialGradient(128, 128, 76, 128, 128, 128); d.addColorStop(0, 'rgba(255,20,30,0)'); d.addColorStop(.62, 'rgba(255,20,30,.34)'); d.addColorStop(1, 'rgba(255,20,30,0)'); g.fillStyle = d; g.fillRect(0, 0, 256, 256);
  for (const [gros, culoare, plus] of [[15, '#fff', .025], [9, '#f0152f', 0]]) { g.lineWidth = gros; g.strokeStyle = culoare; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.beginPath(); g.arc(128, 128, 108, a + .2 - plus, a + 1.37 + plus); g.stroke(); } }
});
const fulger = () => panza(128, 128, g => { g.beginPath(); for (const p of [[74, 6], [26, 72], [58, 72], [48, 122], [102, 50], [68, 50], [88, 6]]) g.lineTo(...p); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = '#2a0b3c'; g.stroke(); g.fillStyle = '#ffd21c'; g.fill(); });
function steaGeo() { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .155 : .32, a = i * Math.PI / 5; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelThickness: .07, bevelSize: .06, bevelSegments: 4, steps: 1 }); g.center(); return g; }

export function faObiectele(vedere, res, aura, foc) {
  const { scena, m } = vedere, { tex, modele } = res, lista = [], rezerva = {}, retete = {};
  const culori = { contur: new T.Color(.16, .16, .2), rosu: new T.Color(1.6, .12, .05) }, C = (r, g, b) => new T.Color(r, g, b);
  const lumina = (r, g, b) => new T.SpriteMaterial({ map: aura, color: C(r, g, b), blending: T.AdditiveBlending, depthWrite: false, transparent: true }), deasupra = map => new T.SpriteMaterial({ map, ...AER, depthTest: false });
  const L = { roz: lumina(.95, .13, .5), rosu: lumina(1.4, .24, .06), auriu: lumina(2.2, 1.5, .5), alb: lumina(.55, .62, .8) }, pericol = deasupra(cerc()), semnFulger = deasupra(fulger()), norNegru = new T.SpriteMaterial({ map: tex.c3, color: C(.075, .06, .12), ...AER }), trasnet = new T.LineBasicMaterial({ color: C(4, 4.4, 6), transparent: true });

  for (const n in OBIECTE) retete[n] = piese(modele[n], OBIECTE[n]).map(p => { cuContur(p.mat, culori.contur); p.mat.envMapIntensity = 1.1; if (p.mat.metalness > .9) p.mat.roughness = Math.max(.25, p.mat.roughness); return p; });
  for (const n of ROCI) retete[n] = piese(modele[n], 1.7).map(p => { p.mat.color.set(10119768); cuContur(p.mat, culori.rosu, 1.2); return p; });
  retete.hawk = piese(modele.hawk, 5.2).map(p => { p.mat.color.setRGB(1, .3, .26); cuContur(p.mat, culori.rosu, 1.3); return p; });
  retete.jet = avionul(modele.jet, tex.jet);
  retete.ball = [{ geo: new T.SphereGeometry(.46, 28, 20), mat: cuContur(new T.MeshStandardMaterial({ map: tex.pink, roughness: .14, emissive: 16719738, emissiveIntensity: .28, envMapIntensity: 1.3 }), C(1.1, .25, .7)) }];
  retete.star = [{ geo: steaGeo(), mat: new T.MeshStandardMaterial({ color: 16758314, metalness: 1, roughness: .3, envMapIntensity: 1.25, emissive: 16747008, emissiveIntensity: .25 }) }];
  retete.ring = [{ geo: new T.TorusGeometry(1.35, .05, 12, 72), mat: new T.MeshBasicMaterial({ color: C(3.4, .35, 1.7) }) }, { geo: new T.TorusGeometry(1.52, .12, 14, 72), mat: new T.MeshStandardMaterial({ color: 3814736, metalness: .9, roughness: .3 }) }, { geo: new T.TorusGeometry(1.66, .03, 10, 72), mat: new T.MeshBasicMaterial({ color: C(.3, 1.6, 3) }) }];

  function construieste(fel) {
    const o = new T.Group(), v = { fel, o, trup: null, cerc: null, trasnet: null, scapara: null, rot: [0, 0, 0] };
    const pune = (mat, lat, inalt = lat, x = 0, y = 0, z = -.6) => { const s = new T.Sprite(mat); s.scale.set(lat, inalt, 1); s.position.set(x, y, z); o.add(s); return s; };
    const avertizeaza = cat => { v.cerc = pune(pericol, cat, cat, 0, 0, .4); v.cerc.renderOrder = 8; v.cercMare = cat; };
    if (retete[fel]) { v.trup = new T.Group(); for (const p of retete[fel]) v.trup.add(new T.Mesh(p.geo, p.mat)); o.add(v.trup); }
    if (OBIECTE[fel]) pune(L.alb, 3.6);
    else if (speta(fel) === 'rock') { pune(L.rosu, 4.6); avertizeaza(3.3); }
    else if (fel === 'hawk') { pune(L.rosu, 4); avertizeaza(4.2); }
    else if (fel === 'jet') pune(L.auriu, 8, 8, 0, 0, -1.6);
    else if (fel === 'ball') pune(L.roz, 2.9);
    else if (fel === 'storm') {
      pune(semnFulger, 1.35, 1.35, .15, -.05, .5).renderOrder = 9; avertizeaza(4.3); pune(norNegru, 4.3, 3, 0, 0, 0); pune(norNegru, -3, 2, .7, -.3, .2);
      const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(27), 3)); v.trasnet = new T.Line(g, trasnet); v.trasnet.frustumCulled = false; o.add(v.trasnet);
      const s = lumina(1.2, 1.4, 2.6); s.opacity = 0; v.scapara = pune(s, 5, 5, 0, 0, .3);
    }
    return v;
  }

  /* Un obiect nou: din rezervă, dacă există unul de același fel. Opțiuni: marime, raza, leagan (cât se leagănă), ritm, vx, vy, eticheta. */
  function adauga(fel, x, y, { marime = 1, raza = .92, leagan = 0, ritm = 1, vx = 0, vy = 0, eticheta = false } = {}) {
    const v = (rezerva[fel] ??= []).pop() ?? construieste(fel); scena.add(v.o); lista.push(v);
    Object.assign(v, { clasa: CLASE[fel] ?? 'sar', x, y, z: 0, x0: x, t: intre(0, 9), marime, raza, leagan, ritm, vx, vy, eticheta, folosit: false, gata: false, prins: false, varsta: 0, deasupra: 4 });
    v.rot[0] = intre(-.5, .5); v.rot[1] = intre(.5, 1.1) * alege([-1, 1]); v.rot[2] = intre(-.4, .4);
    v.o.visible = true; v.o.position.set(x, y, 0); v.o.scale.setScalar(marime); v.o.rotation.set(0, 0, 0);
    if (v.clasa === 'sar') v.trup.rotation.set(intre(-.3, .3), intre(0, 6.28), intre(-.4, .4)); else v.trup?.rotation.set(fel === 'ring' ? 1.25 : 0, 0, 0);
    return v;
  }
  function scoate(i) { const v = lista[i]; scena.remove(v.o); rezerva[v.fel].push(v); lista[i] = lista.at(-1); lista.pop(); }

  /* Avionul se ține de cameră: vine de sus, coboară până în dreptul ei și traversează ecranul. */
  function zboaraAvionul(v, dt, ceas, camY) {
    v.varsta += dt; if (v.folosit) v.y += 7 * dt; else { v.deasupra = lerp(v.deasupra, .8, 1 - Math.exp(-dt * .9)); v.y = camY + v.deasupra; }
    const spre = v.vx > 0 ? 1 : -1; v.trup.rotation.set(.1 + Math.sin(ceas * 2) * .05, spre > 0 ? -.16 : Math.PI + .16, 0); v.o.rotation.z = spre * (.1 + Math.sin(ceas * 1.3) * .04);
    if (v.varsta > 1 && Math.abs(v.x0) > m.jumatate + 6) v.gata = true;
    foc.arunca('avion', v.x - spre * 2.9, v.y + .2, -.4, peCadru(34, dt));
  }
  function fulgera(v) {
    const faza = v.t * 1.1 % 1, aprins = faza < .22; v.trasnet.visible = aprins; v.scapara.material.opacity = aprins ? intre(.3, .9) : 0; if (!aprins) return;
    const p = v.trasnet.geometry.attributes.position; for (let i = 0; i < 9; i++) p.setXYZ(i, i ? intre(-.5, .5) : 0, -.3 - i * .32, .4); p.needsUpdate = true;
  }
  function pas(dt, ceas, camY) {
    for (const v of lista) {
      v.t += dt; const { o, trup } = v;
      if (v.folosit && v.clasa === 'sar') { v.vy -= 14 * dt; v.y += v.vy * dt; v.x += v.vx * dt; v.z -= dt * 7; }
      else { v.x = v.x0 + Math.sin(v.t * v.ritm) * v.leagan; v.x0 += v.vx * dt; v.y += v.vy * dt; if (v.fel === 'hawk' && Math.abs(v.x0) > m.jumatate + 1) v.vx = -Math.sign(v.x0) * Math.abs(v.vx); }
      if (v.cerc) { v.cerc.visible = !v.folosit; const s = v.cercMare * (1 + .06 * Math.sin(ceas * 7 + v.y)); v.cerc.scale.set(s, s, 1); }
      if (v.clasa === 'avion') zboaraAvionul(v, dt, ceas, camY);
      o.position.set(v.x, v.y + (v.clasa === 'sar' || v.clasa === 'minge' ? Math.sin(v.t * 1.6) * .1 : 0), v.z);
      if (v.clasa === 'stea') trup.rotation.set(0, ceas * 3 + v.y * .6, 0);
      else if (v.fel === 'hawk') trup.rotation.set(.15, v.vx > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
      else if (v.clasa === 'inel') { trup.rotation.z += dt; if (v.prins) { o.scale.multiplyScalar(1 + dt * 4); if (o.scale.x > 3.4) v.gata = true; } }
      else if (v.clasa !== 'avion' && trup) { trup.rotation.x += v.rot[0] * dt; trup.rotation.y += v.rot[1] * dt; trup.rotation.z += v.rot[2] * dt; }
      if (speta(v.fel) === 'rock' && !v.folosit && v.y < camY + m.inalt * .6) foc.arunca('meteorit', v.x - v.vx * .05, v.y + .5, -.2, peCadru(45, dt));
      if (v.trasnet) fulgera(v);
    }
  }
  return {
    lista, adauga, scoate, pas, culori,
    goleste() { while (lista.length) scoate(0); },
    /* Culorile se schimbă odată cu lumina: în spațiu marginile și aurele se văd, ziua aproape deloc. */
    lumineaza(s) { culori.contur.setRGB(lerp(.1, .26, s), lerp(.1, .16, s), lerp(.12, .3, s)); L.alb.opacity = lerp(0, .26, s); L.roz.opacity = lerp(.45, 1, s); L.alb.color.setRGB(lerp(.9, .75, s), lerp(.95, .4, s), lerp(1, .8, s)); },
    /* Trage obiectele în ecranul nou când telefonul se rotește. */
    stramta(k, susDe) { for (let i = lista.length - 1; i >= 0; i--) { const v = lista[i]; if (v.y > susDe) scoate(i); else { v.x *= k; v.x0 = limita(v.x0 * k, -m.jumatate - 8, m.jumatate + 8); } } },
    opreste() { for (const l of Object.values(rezerva)) for (const v of l) scena.add(v.o); },
  };
}
