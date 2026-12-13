/* Vagonul jucătorului (o mașină fără acoperiș, pe roți de roller coaster), astronautul din el și trenul care vine din față. */
import { LUMINA, peObiect } from '../../nucleu/gl.js';
import { T } from '../../nucleu/lume3d.js';
import { dupa } from '../../nucleu/insertii.js';
import { pataRotunda } from '../../nucleu/pete2d.js';
import { piese, grupeaza, ieftin } from './resurse.js';

export function vagon(A, R) {
  const tot = new T.Group(), corp = new T.Group(), P = piese(R.model.car); tot.add(corp);
  for (const p of P) {
    const m = p.mat = ieftin(A, p.mat.clone()), n = m.name; m.side = T.DoubleSide; m.envMapIntensity = .6;
    if (n.includes('Paint 1')) { m.color.set(0xb8160c); m.metalness = .6; m.roughness = .42; m.clearcoat = .35; m.clearcoatRoughness = .12; }
    if (n.includes('Paint 2')) { m.color.set(0xd98a22); m.metalness = .8; m.roughness = .5; }
    if (n.includes('Headlight')) { m.emissive.set(0xfff0d0); m.emissiveIntensity = 5; }
    /* acoperișul se taie din desen: tot ce e peste linia geamurilor, în spatele parbrizului, nu se vede */
    const inauntru = /Interior|Hardware/.test(n), prag = inauntru ? '1.02' : '.885 + smoothstep(-.6, -1.6, loc.z) * .06';
    m.onBeforeCompile = s => {
      const declara = { common: 'varying vec3 loc;' };
      s.vertexShader = dupa(s.vertexShader, { ...declara, begin_vertex: 'loc = position;' });
      s.fragmentShader = dupa(s.fragmentShader, { ...declara, clipping_planes_fragment: `if (loc.z < 1.15 && loc.y > ${prag}) discard;` });
    }; m.customProgramCacheKey = () => 'co-taiat' + inauntru;
  }
  const caroserie = grupeaza(P, true); caroserie.rotation.y = Math.PI; caroserie.position.z = .24; corp.add(caroserie);
  const otel = new T.MeshStandardMaterial({ color: 0x17171b, metalness: .9, roughness: .35 }), crom = new T.MeshStandardMaterial({ color: 0x9a9aa2, metalness: 1, roughness: .25, envMapIntensity: .7 }), portocaliu = new T.MeshStandardMaterial({ color: 0xff6a12, roughness: .5 });
  const pune = (geo, mat, x, y, z, culcat = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.z = culcat; m.castShadow = true; corp.add(m); return m; };
  const roata = new T.CylinderGeometry(.19, .19, .16, 24), butuc = new T.CylinderGeometry(.08, .08, .18, 16), sfert = Math.PI / 2;
  for (const z of [-1.15, 1.25]) { pune(new T.BoxGeometry(1.5, .2, .9), otel, 0, .12, z); for (const x of [-.76, .76]) for (const dz of [-.3, .3]) { pune(roata, portocaliu, x, -.16, z + dz, sfert); pune(butuc, crom, x * 1.02, -.16, z + dz, sfert); pune(roata, otel, x * .82, -.48, z + dz, sfert).scale.setScalar(.6); } }
  /* bara de siguranță: jumătatea dreaptă, apoi aceeași în oglindă */
  const brat = [[.4, .95, -.5], [.6, .86, -.42], [.62, .5, -.1]], puncte = [...brat.map(([x, y, z]) => new T.Vector3(-x, y, z)).reverse(), ...brat.map(b => new T.Vector3(...b))];
  const curba = new T.CatmullRomCurve3(puncte), bara = pune(new T.TubeGeometry(curba, 40, .04, 10), crom, 0, 0, 0);
  pune(new T.BoxGeometry(1.35, .045, .04), new T.MeshBasicMaterial({ color: new T.Color(5, .25, .1) }), 0, .74, 2.2).castShadow = false;
  const raza = { value: new T.Color(1, .45, .1) }, dedesubt = new T.Mesh(new T.PlaneGeometry(2.4, 4.6), new T.ShaderMaterial({ ...LUMINA, uniforms: { raza }, vertexShader: peObiect('u'), fragmentShader: 'varying vec2 u; uniform vec3 raza; void main(){ vec2 d = abs(u - .5) * 2.; gl_FragColor = vec4(raza * .8 * smoothstep(1., .2, d.x) * smoothstep(1., .5, d.y), 1.); }' }));
  dedesubt.rotation.x = -sfert; dedesubt.position.y = -.12; corp.add(dedesubt);

  const om = piese(R.model.rider, { jos: true });
  for (const p of om) { const m = p.mat = ieftin(A, p.mat.clone()); m.envMapIntensity = .7; m.color.multiplyScalar(.5); if (!p.geo.attributes.uv) m.normalMap = null; if (m.map) { m.map = null; m.color.set(0x4a3226); } if (m.name === 'visor' || m.metalness > .8) m.envMapIntensity = 1.6; }
  const calaret = grupeaza(om, true); calaret.scale.setScalar(1.02); calaret.position.set(0, .66, .3); corp.add(calaret);
  for (const p of P) p.geo.userData.comun = true;
  return { el: tot, corp, calaret, bara, caroserie, raza: raza.value };
}

/* Trenul din față: aceeași caroserie întoarsă, cu două faruri mari. */
export function trenDinFata(V, halou) {
  const g = new T.Group(), c = V.caroserie.clone(); c.rotation.y = 0; c.position.z = -.24; g.add(c);
  for (const x of [-.6, .6]) { const s = new T.Sprite(halou); s.position.set(x, .62, 2.1); s.scale.setScalar(1.5); g.add(s); } return g;
}
export function materialHalou() {
  const pata = pataRotunda(128, 0, '#fff', .25, '#ffffff8c', 1, '#fff0');
  return new T.SpriteMaterial({ map: new T.CanvasTexture(pata), color: new T.Color(6, 5, 3.6), blending: T.AdditiveBlending, depthWrite: false, transparent: true });
}
