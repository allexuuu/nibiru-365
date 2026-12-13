/* Avionul: modelul 3D din m/avion.glb, vopseaua din hangar, luminile de poziție și felul în care se înclină în zbor. */
import { LUMINA } from '../../nucleu/gl.js';
import { dupa } from '../../nucleu/insertii.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { GLTFLoader } from '/nibiru/arcade/biblioteci/three/extra/GLTFLoader.js';
import { MeshoptDecoder } from '/nibiru/arcade/biblioteci/three/extra/meshopt_decoder.module.js';
import { tine, spre, sansa, panza, fisier } from './nuante.js';
import { VOPSELE, SCARA } from './date.js';

/* Aduce un model la mărimea cerută (latura = cea mai lungă pe axa dată), cu mijlocul în zero. */
export async function ia3D(nume, { lung, axa, roteste = [0, 0, 0] }) {
  const model = (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(fisier(nume))).scene, g = new T.Group(); model.rotation.set(...roteste); g.add(model); g.updateMatrixWorld(true);
  const c = new T.Box3().setFromObject(g), mar = c.getSize(new T.Vector3()), mij = c.getCenter(new T.Vector3()), k = lung / mar[axa]; let geo = null, mat = null;
  g.traverse(o => { if (o.isMesh && !geo) { geo = o.geometry.clone(); for (const n of ['position', 'normal']) { const a = geo.attributes[n]; if (a && !(a.array instanceof Float32Array)) { const v = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) v.set([a.getX(i), a.getY(i), a.getZ(i)], i * 3); geo.setAttribute(n, new T.BufferAttribute(v, 3)); } } geo.applyMatrix4(o.matrixWorld); mat = o.material; } });
  geo.translate(-mij.x, -mij.y, -mij.z).scale(k, k, k); return { geo, mat, mar: mar.multiplyScalar(k) };
}

export async function facAvion(scena, U) {
  const { geo, mat: m0, mar } = await ia3D('avion.glb', { lung: 6.1, axa: 'z', roteste: [0, 0, 0] }), V = { uCorp: { value: new T.Color('#fff') }, uDunga: { value: new T.Color() }, uAlta: { value: 0 }, uCoada: { value: new T.Color() } };
  const mat = new T.MeshPhysicalMaterial({ map: m0.map, roughness: .34, metalness: 0, clearcoat: .8, clearcoatRoughness: .08, envMapIntensity: .72 }); if (mat.map) mat.map.anisotropy = 8;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, V, { uInfectie: U.uInfectie, uTare: U.uTare }); s.vertexShader = dupa(s.vertexShader, { common: 'varying vec3 vCorp;', begin_vertex: 'vCorp=position;' });
    /* Pe avion turcoazul e tot ce are verdele și albastrul mult peste roșu; restul deschis la culoare e vopseaua corpului. */
    s.fragmentShader = dupa(s.fragmentShader, { common: 'varying vec3 vCorp;uniform vec3 uCorp,uDunga,uCoada;uniform float uAlta,uInfectie,uTare;', map_fragment: `{vec3 c=diffuseColor.rgb;float lum=dot(c,vec3(.3,.55,.15)),tq=smoothstep(.10,.30,(min(c.g,c.b)-c.r)/max(.06,max(c.g,c.b))),alb=smoothstep(.16,.42,lum)*(1.-tq);
      c=mix(c,c*uCorp,alb);c=mix(c,uDunga*(.35+lum*1.9),tq*uAlta);
      /* Coada are culoarea ei, ca avionul să se vadă și pe nori albi. */
      float coada=max(smoothstep(.52,.6,vCorp.y+(vCorp.z-2.2)*.35)*smoothstep(1.35,1.5,vCorp.z),smoothstep(.42,.5,abs(vCorp.x))*smoothstep(1.75,1.85,vCorp.z));c=mix(c,uCoada*(.25+lum*.95),coada*alb);float f=fract(sin(dot(floor(vCorp*9.),vec3(12.9,78.2,37.7)))*43758.5),arde=smoothstep(.25,1.,uInfectie)*smoothstep(.2,1.4,vCorp.z+f*.7);
      diffuseColor.rgb=mix(c,c*vec3(.16,.14,.13),arde*.85);}`, emissivemap_fragment: 'totalEmissiveRadiance+=vec3(1.,.62,.18)*uTare*.16;' });
  };
  const g = new T.Group(), corp = new T.Group(); corp.add(new T.Mesh(geo, mat)); g.add(corp); g.scale.setScalar(SCARA); scena.add(g);
  const halo = new T.CanvasTexture(panza(64, 64, c => { const d = c.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, '#fff'); d.addColorStop(.2, '#ffffff99'); d.addColorStop(1, '#ffffff00'); c.fillStyle = d; c.fillRect(0, 0, 64, 64); }));
  const bec = (cul, x, y, z, s) => { const l = new T.Sprite(new T.SpriteMaterial({ map: halo, color: new T.Color(cul).multiplyScalar(2.2), ...LUMINA })); l.position.set(x, y, z); l.scale.setScalar(s); corp.add(l); return l; };
  /* Vârfurile aripilor se caută în model: punctul cel mai din stânga și cel mai din dreapta. */
  const P = geo.attributes.position, st = new T.Vector3(9, 0, 0), dr = new T.Vector3(-9, 0, 0), v = new T.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); if (v.x < st.x) st.copy(v); if (v.x > dr.x) dr.copy(v); }
  const stanga = bec('#ff2a1a', st.x, st.y, st.z, .5), dreapta = bec('#19ff5a', dr.x, dr.y, dr.z, .5), clipa = [bec('#ffffff', st.x, st.y, st.z + .1, .9), bec('#ffffff', dr.x, dr.y, dr.z + .1, .9)], MOTOARE = [new T.Vector3(-1.02, -.5, 1.15), new T.Vector3(1.02, -.5, 1.15)], loc = new T.Vector3(); let ceasFum = 0;
  /* O umbră moale în spatele avionului: îl desprinde de nori fără să se vadă ca umbră. */
  const umbra = new T.Sprite(new T.SpriteMaterial({ map: halo, color: '#1c3a5e', transparent: true, opacity: .3, depthWrite: false })); umbra.scale.set(13, 6.5, 1); umbra.position.set(0, -.2, -3.4); umbra.renderOrder = -1; g.add(umbra);
  return {
    g, corp, mar, varfuri: [st, dr], vopseste(i) { const v = VOPSELE[i]; V.uCorp.value.set(v.corp); V.uAlta.value = v.dunga ? 1 : 0; if (v.dunga) V.uDunga.value.set(v.dunga); V.uCoada.value.set(v.coada); }, dinAvion: p => corp.localToWorld(p),
    mareste(k) { g.scale.setScalar(SCARA * k); },
    pas(j, dt, ceas, fum, noapte) {
      g.position.set(j.x, j.y + 1.15 + Math.sin(ceas * 1.7) * .07, 0); corp.rotation.set(tine(j.vy * .022, -.34, .34) + Math.sin(ceas * 1.3) * .012, tine(-j.vx * .011, -.24, .24), tine(-j.vx * .038, -.75, .75) + Math.sin(ceas * .9) * .018); g.updateMatrixWorld();
      stanga.material.opacity = dreapta.material.opacity = .35 + .65 * noapte; const f = ceas % 1.15 < .07 || ceas % 1.15 > .16 && ceas % 1.15 < .22 ? 1 : 0; for (const c of clipa) c.material.opacity = f * (.6 + .4 * noapte);
      if (!g.visible || (ceasFum -= dt) > 0) return; ceasFum = .02; const rau = U.uInfectie.value, iute = 12 + j.viteza * .35;
      for (const m of MOTOARE) { corp.localToWorld(loc.copy(m)); fum.sufla(loc.x, loc.y, loc.z, '#eef3f7', { mare: .34, creste: 1.3, viata: .34, a: .07, vz: iute * .8 }); }
      if (Math.abs(j.vx) > 7) for (const m of [st, dr]) { corp.localToWorld(loc.copy(m)); fum.sufla(loc.x, loc.y, loc.z, '#ffffff', { mare: .2, creste: .6, viata: .42, a: .16, vz: iute * .8 }); }
      if (rau > .3 && Math.random() < rau) { corp.localToWorld(loc.copy(MOTOARE[rau > .65 && Math.random() < .5 ? 0 : 1])); fum.sufla(loc.x, loc.y, loc.z, rau > .65 ? '#1b1a1c' : '#55565c', { mare: .35, creste: 2.1, viata: .9, a: .62, vx: sansa(-.6, .6), vy: sansa(.2, 1.5), vz: iute * .8 }); }
    },
  };
}
