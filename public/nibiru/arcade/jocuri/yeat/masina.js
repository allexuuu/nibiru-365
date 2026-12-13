/* Mașina zburătoare: modelul din m/masina.glb, roțile rabatate ca reactoare, conductele, grila, portbagajul plin și vopseaua care se infectează cu cod. */
import { centrat } from '../../nucleu/pete2d.js';
import { LUMINA } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { GLTFLoader } from '/nibiru/arcade/biblioteci/three/extra/GLTFLoader.js';
import { mergeGeometries } from '/nibiru/arcade/biblioteci/three/extra/BufferGeometryUtils.js';
import { TRUSA, VARF, spre, tine, sansa, panza, textura, TURA } from './nuante.js';
import { dupa, inainte } from '../../nucleu/insertii.js';
import { VOPSELE, MASINA } from './date.js';

/* Ce e pus în plus în materialele three.js: oglindirea orașului, cifrele de pe plafon, infecția cu cod și strălucirea pastilei roșii. */
const COD_MASINA = TRUSA + /* glsl */`
varying vec3 vCorp,vLume;uniform float uInfectie,uTare,uDrum;uniform vec3 uSus,uJos;uniform sampler2D uPlafon;
float clopot(float x){return exp(-x*x);}
vec3 orasul(vec3 p,vec3 r){
  vec3 c=cerul(r)*.7;float t=(sign(r.x)*17.6-p.x)/(abs(r.x)<.001?.001:r.x);vec3 h=p+r*t;
  if(t>0.&&t<160.&&h.y>-2.2&&h.y<24.){float z=h.z-uDrum,plin=step(.18,zar(floor(z/13.)+3.));vec2 cod=ploaie(vec2(z/1.5,h.y/1.7),6.,uTimp);c+=plin*((uCul*cod.x*1.1+mix(uCul,vec3(1.),.7)*cod.y*.8)*exp(-t*.012)+uCul*.5*exp(-abs(mod(h.y,6.)-3.)*14.));}
  if(r.y<-.02){float s=(-2.2-p.y)/r.y,x=abs(p.x+r.x*s);c+=uCul*(x<16.3?.05:0.)+uCul*1.2*exp(-abs(x-16.1)*2.2-s*.03);}
  if(r.y>.05){vec3 l=p+r*(5./r.y);c+=vec3(1.6,1.488,1.152)*clopot((abs(l.x)-15.)*.7)*clopot((mod(l.z-uDrum+6.,24.)-12.)*.55);}
  return c;
}
/* harta cu care se scrie codul pe caroserie, după fața cea mai apropiată */
vec2 peCorp(){vec3 n=abs(normalize(cross(dFdx(vCorp),dFdy(vCorp))+1e-6));return (n.y>.62?vCorp.xz:n.x>.6?vCorp.zy:vCorp.xy)*10.;}
vec3 imbraca(vec3 c){
  if(vCorp.y>1.6&&abs(vCorp.x)<.56&&vCorp.z>-.25&&vCorp.z<2.){
    vec2 u=vec2((vCorp.x+.56)/1.12,(2.-vCorp.z)/2.25),p=u*vec2(22.,40.);float s=litera(p,floor(zar(floor(p)+floor(uTimp*2.))*256.));
    c=mix(c,uCul*(.45+.5*uPuls+s*.5)+vec3(.50,.62,.54),smoothstep(.4,.6,texture2D(uPlafon,u).r));
  }
  if(uInfectie>.005){
    float n=nori(vCorp*vec3(2.2,2.6,1.7)+3.)*.62+nori(vCorp*7.)*.38,prag=uInfectie*1.1-.04,prins=smoothstep(n-.025,n+.025,prag);vec2 p=peCorp(),cod=ploaie(p,5.,uTimp);
    c=mix(c,vec3(0.,.010,.004)+uCul*(cod.x*2.6+.05)+vec3(.9)*cod.y,prins)+uCul*1.5*smoothstep(.022,0.,abs(n-prag));
    if(prins>.5&&zar(floor(p)+floor(uTimp*5.))<(uInfectie-.6)*.8)discard;
  }
  return mix(c,c*vec3(1.7,1.2,.45)+vec3(.07,.04,0.),uTare*.85);
}
`;
const VOPSEA = { caroserie: 'float prag=1.192+.02*smoothstep(1.,-2.,vCorp.z);diffuseColor.rgb=mix(uJos,uSus,smoothstep(prag-.004,prag+.004,vCorp.y));if(vCorp.z>1.5&&vCorp.z<2.34&&abs(vCorp.x)<.80&&vCorp.y>.7&&vCorp.y<1.66)diffuseColor.rgb=vec3(.004);', capota: 'diffuseColor.rgb=vCorp.z>1.4&&vCorp.y<1.66?vec3(.004):uSus;' };

/* „2093” cu alb pe negru, lățit cât tot plafonul; de aici știe shaderul unde să aprindă codul. */
function anulPePlafon(g, latura) {
  const AN = '2093', mijloc = latura / 2;
  g.fillStyle = '#000'; g.fillRect(0, 0, latura, latura);
  Object.assign(g, { font: '900 500px Impact,"Arial Black",sans-serif', fillStyle: '#fff', textBaseline: 'middle', textAlign: 'center' });
  g.setTransform(latura * .957 / g.measureText(AN).width, 0, 0, 1.75, mijloc, mijloc + 24);
  g.fillText(AN, 0, 0);
}

export async function facMasina({ U, nuanta, scena, bancnota, teanc }) {
  const M = { uSus: { value: new T.Color() }, uJos: { value: new T.Color() }, uPlafon: { value: textura(panza(1024, 1024, anulPePlafon), { culoare: false }) } };
  const imbraca = (m, { vopsea = '', luciu = 0 } = {}) => {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, M);
      s.vertexShader = dupa(s.vertexShader, { common: 'varying vec3 vCorp,vLume;', begin_vertex: 'vCorp=position;vLume=(modelMatrix*vec4(position,1.)).xyz;' });
      const oglinda = (luciu ? `{vec3 d=normalize(vLume-cameraPosition),n=inverseTransformDirection(normal,viewMatrix);outgoingLight+=orasul(vLume,reflect(d,n))*(${(luciu * .07).toFixed(3)}+${(luciu * .75).toFixed(3)}*pow(1.-clamp(-dot(d,n),0.,1.),4.));}` : '');
      s.fragmentShader = inainte(dupa(s.fragmentShader, { common: COD_MASINA, color_fragment: VOPSEA[vopsea] ?? '' }), { opaque_fragment: oglinda + 'outgoingLight=imbraca(outgoingLight);' });
    }; m.customProgramCacheKey = () => 'sy-' + vopsea + luciu; return m;
  };
  const simplu = (o, x) => imbraca(new T.MeshStandardMaterial(o), x), scump = (o, x) => imbraca(new T.MeshPhysicalMaterial(o), x), lac = { metalness: .62, roughness: .3, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.1, side: T.DoubleSide };
  const mat = {
    paint: scump(lac, { vopsea: 'caroserie', luciu: 1 }), hood: scump(lac, { vopsea: 'capota', luciu: 1 }), chrome: simplu({ color: '#e8ecef', metalness: 1, roughness: .12, envMapIntensity: 1.5 }), black: simplu({ color: '#0a0b0c', metalness: .2, roughness: .6 }), gloss: simplu({ color: '#060708', metalness: .4, roughness: .12 }, { luciu: .9 }), dark: simplu({ color: '#15171a', metalness: .7, roughness: .4 }),
    lamp: simplu({ color: '#400800', emissive: '#ff4a10', emissiveIntensity: 5.5 }), red: simplu({ color: '#6d0205', emissive: '#ff0a08', emissiveIntensity: .75, metalness: .2, roughness: .2 }), lglass: simplu({ color: '#330305', transparent: true, opacity: .35, roughness: .05, metalness: .1, depthWrite: false }), silver: simplu({ color: '#bfc5ca', metalness: 1, roughness: .2, envMapIntensity: 1.4 }),
    white: simplu({ color: '#ffffff', emissive: '#e8fff2', emissiveIntensity: 5 }), glass: scump({ color: '#020304', metalness: .2, roughness: .08, clearcoat: .6, envMapIntensity: .55, side: T.DoubleSide }, { luciu: 1.1 }), tire: simplu({ color: '#0c0d0e', roughness: .85 }),
  };
  const argint2 = mat.silver.clone(); argint2.side = T.DoubleSide; imbraca(argint2); const neon = new T.MeshBasicMaterial({ color: new T.Color(1.5, 1.3, .8) });

  const g = new T.Group(), corp = new T.Group(), haion = new T.Group(), BALAMA = new T.Vector3(0, 1.735, 2.05), roti = {}, jeturi = [], jante = []; g.add(corp); corp.add(haion); haion.position.copy(BALAMA); scena.add(g);
  /* Piesele fixe se adună pe materiale și se lipesc la sfârșit, ca să fie puține comenzi de desenat. */
  const adunate = new Map(), strange = (m, geo, x = 0, y = 0, z = 0) => { geo = (geo.index ? geo.toNonIndexed() : geo).translate(x, y, z); adunate.has(m) ? adunate.get(m).push(geo) : adunate.set(m, [geo]); };
  const pune = (geo, m, x, y, z, unde = corp) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); unde.add(o); return o; };

  const model = await new GLTFLoader().loadAsync(new URL('./m/masina.glb', import.meta.url).pathname); model.scene.updateMatrixWorld(true);
  model.scene.traverse(o => {
    if (!o.isMesh) return; const [parte, fel] = o.name.split('_'), geo = new T.BufferGeometry();
    for (const n of ['position', 'normal']) { const a = o.geometry.attributes[n], v = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { v[i * 3] = a.getX(i); v[i * 3 + 1] = a.getY(i); v[i * 3 + 2] = a.getZ(i); } geo.setAttribute(n, new T.BufferAttribute(v, 3)); }
    geo.setIndex(o.geometry.index); geo.applyMatrix4(o.matrixWorld); o.geometry.dispose(); const p = new T.Mesh(geo, mat[fel]); if (fel === 'lglass') p.renderOrder = 2;
    if (parte === 'hatch') { p.position.copy(BALAMA).negate(); haion.add(p); } else if (parte[0] === 'w') (roti[parte] ??= []).push(p); else corp.add(p);
  });

  /* Numărul de înmatriculare */
  const numar = textura(panza(512, 112, c => { c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, 512, 112); c.strokeStyle = '#111'; c.lineWidth = 6; c.strokeRect(3, 3, 506, 106); c.fillStyle = '#1b3f9c'; c.fillRect(6, 6, 52, 100); c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = '700 34px Arial'; c.fillText('Ÿ', 32, 86); c.fillStyle = '#0b0b0b'; c.font = '900 72px "Arial Narrow",Arial'; c.textBaseline = 'middle'; c.fillText(MASINA.numar, 285, 62, 430); }));
  pune(new T.PlaneGeometry(.5, .11), new T.MeshStandardMaterial({ map: numar, emissiveMap: numar, emissive: '#fff', emissiveIntensity: .35, roughness: .5 }), 0, 1.05 - BALAMA.y, 2.555 - BALAMA.z, haion).rotation.x = -.06;

  /* Portbagajul plin cu teancuri */
  pune(new T.BoxGeometry(1.5, .75, .5), new T.MeshBasicMaterial({ color: '#020503' }), 0, 1.14, 2.05); pune(new T.PlaneGeometry(1.42, .62), new T.MeshBasicMaterial({ color: new T.Color(.1, .075, .02) }), 0, 1.1, 2.305);
  const bani = new T.InstancedMesh(new T.BoxGeometry(.42, .15, .2), teanc, 22), o = new T.Object3D(); for (let i = 0; i < 22; i++) { o.position.set(-.44 + i % 6 * .176, .86 + Math.floor(i / 6) * .12, 2.27 + sansa(-.04, .07)); o.rotation.set(sansa(-.06, .06), 1.57 + sansa(-.35, .35), sansa(-.1, .1)); o.updateMatrix(); bani.setMatrixAt(i, o.matrix); } corp.add(bani);

  /* Grila din față */
  strange(mat.gloss, new T.BoxGeometry(1.04, .34, .04), 0, .85, -2.46); for (let i = -15; i <= 15; i++) strange(mat.chrome, new T.BoxGeometry(.011, .33, .045), i / 30, .85, -2.5 + .05 * (i / 15) ** 2);
  for (const y of [.67, 1.025]) strange(mat.chrome, new T.BoxGeometry(1.1, .03, .07), 0, y, -2.49);
  for (const semn of [-1, 1]) strange(mat.chrome, new T.BoxGeometry(.03, .36, .07), semn * .54, .85, -2.49);

  /* Roțile, culcate cu fața în jos, cu inel de neon și jet de lumină */
  const inel = new T.TorusGeometry(.405, .022, 10, 48).rotateX(Math.PI / 2), con = new T.CylinderGeometry(.36, .62, 1.15, 32, 1, true).translate(0, -.6, 0);
  const spite = textura(panza(256, 256, c => { c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256); const d = c.createRadialGradient(128, 128, 10, 128, 128, 126); d.addColorStop(0, '#fffbe0'); d.addColorStop(.6, '#ffe08a'); d.addColorStop(1, '#000'); c.fillStyle = d; c.fillRect(0, 0, 256, 256); c.globalCompositeOperation = 'destination-out'; c.translate(128, 128); for (let i = 0; i < 24; i++) { c.rotate(TURA / 24); c.fillRect(-2, 40, 4, 90); } }));
  const matSpite = new T.MeshBasicMaterial({ map: spite, color: new T.Color(1.1, .95, .6), transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), abur = { ...LUMINA, side: T.DoubleSide };
  const matCon = nuanta(VARF, 'varying vec2 vUv;varying vec3 vNor,vPoz;void main(){float m=dot(normalize(vNor),normalize(vPoz));gl_FragColor=vec4(mix(vec3(1.,.85,.5),uCul,.35)*pow(max(vUv.y,0.),3.)*m*m*(.16+.04*sin(uTimp*40.+vUv.y*22.)),1.);}', abur);
  for (const nume in roti) {
    const cutie = new T.Box3(), mij = new T.Vector3(), roata = new T.Group(), culcata = new T.Group(), sub = new T.Group(); for (const p of roti[nume]) { p.geometry.computeBoundingBox(); cutie.union(p.geometry.boundingBox); } cutie.getCenter(mij); const parte = Math.sign(mij.x);
    for (const p of roti[nume]) { p.position.copy(mij).negate(); culcata.add(p); } culcata.rotation.z = -parte * (Math.PI / 2 - .16); roata.position.set(parte * .86, .36, mij.z); sub.rotation.z = parte * .16;
    sub.add(new T.Mesh(inel, neon)); pune(new T.CircleGeometry(.36, 40), matSpite, 0, -.17, 0, sub).rotation.x = Math.PI / 2; pune(con, matCon, 0, -.12, 0, sub); pune(new T.BoxGeometry(.55, .07, .16), mat.silver, -parte * .35, .1, 0, roata).rotation.z = parte * .25; roata.add(culcata, sub); corp.add(roata); jante.push(roata);
    strange(mat.black, new T.BoxGeometry(1.52, .62, .94), 0, .62, mij.z);
  }
  /* Conductele de pe margini, reactoarele din spate */
  const matMiez = nuanta(VARF, 'varying vec2 vUv;void main(){vec2 p=vUv-.5;float r=length(p)*2.,pala=.5+.5*sin(atan(p.y,p.x)*22.+uTimp*9.),x=(r-.82)*14.;gl_FragColor=vec4(mix(vec3(2.6),uCul*1.6+.25,smoothstep(.05,.55,r))*(1.-.75*smoothstep(.45,1.,r)*pala)+uCul*1.6*exp(-x*x),1.);}');
  const FLACARA = 'varying vec2 vUv;varying vec3 vNor;uniform float uTarie;void main(){float a=pow(max(1.-vUv.y,0.),2.4)*(.30+.70*abs(normalize(vNor).z))*(.8+.2*sin(uTimp*55.+vUv.y*26.)),unda=.5+.5*sin(vUv.y*34.-uTimp*30.);gl_FragColor=vec4(mix(uCul,vec3(1.),.75*a)*a*(.55+.35*unda*(1.-vUv.y))*uTarie,1.);}', tarie = { value: .8 }, matJet = nuanta(VARF, FLACARA, { ...abur, u: { uTarie: tarie } });
  for (const p of [-1, 1]) {
    for (const [r, y, x] of [[.055, .36, 1], [.032, .46, 1.03], [.032, .27, .97]]) strange(r > .05 ? mat.silver : mat.dark, new T.TubeGeometry(new T.CatmullRomCurve3([[x - .16, y + .12, -1.22], [x, y + .02, -1.02], [x + .02, y, -.4], [x + .02, y, .4], [x, y + .02, .86], [x - .14, y + .16, 1.02]].map(([a, b, c]) => new T.Vector3(p * a, b, c))), 60, r, 12));
    for (let i = 0; i < 7; i++) strange(mat.chrome, new T.TorusGeometry(.075, .018, 8, 20), p * 1.02, .36, -.75 + i * .25); strange(neon, new T.BoxGeometry(.025, .025, 1.9), p * 1.09, .31, -.08);
    strange(argint2, new T.CylinderGeometry(.2, .15, .5, 28, 1, true).rotateX(Math.PI / 2), p * .62, .4, 2.42); strange(mat.chrome, new T.TorusGeometry(.2, .028, 10, 32), p * .62, .4, 2.67); pune(new T.CircleGeometry(.18, 36), matMiez, p * .62, .4, 2.655);
    const j = pune(new T.CylinderGeometry(.03, .17, 1, 40, 1, true).translate(0, .5, 0), matJet, p * .62, .4, 2.62); j.rotation.x = Math.PI / 2; jeturi.push(j);
  }
  strange(mat.dark, new T.BoxGeometry(1.5, .16, 4.2), 0, .3, -.05); for (let i = 0; i < 9; i++) strange(neon, new T.BoxGeometry(1.2, .05, .05), 0, .215, -1.7 + i * .42);
  for (const [m, l] of adunate) { corp.add(new T.Mesh(mergeGeometries(l), m)); l.forEach(x => x.dispose()); }

  const vopseste = i => { M.uSus.value.set(VOPSELE[i].sus); M.uJos.value.set(VOPSELE[i].jos); };
  let marime = MASINA.scara; g.scale.setScalar(marime);
  return {
    g, corp, vopseste, dinPortbagaj: p => corp.localToWorld(p),
    pas(j, dt, ceas, strica) {
      /* Mașina e desenată mai mare cu 20% în joc, dar cutia de ciocnire rămâne cea veche, deci regulile sunt aceleași. */
      const tare = U.uTare.value; marime = spre(marime, MASINA.scara * (1 + .22 * tare) * (j.inCursa ? MASINA.maiMare : 1), 6, dt); g.scale.setScalar(marime); const plus = Math.max(0, marime / (MASINA.scara * (1 + .22 * tare)) - 1);
      g.position.set(j.x, j.y + Math.sin(ceas * 2.1) * .09 - .6 * plus, 0); corp.rotation.set(tine(j.vy * .016, -.22, .22) + Math.sin(ceas * 1.4) * .008, tine(-j.vx * .012, -.28, .28), tine(-j.vx * .026, -.5, .5) + Math.sin(ceas * 1.1) * .012);
      jante.forEach((r, i) => { r.position.y = .36 + Math.sin(ceas * 3 + i * 1.7) * .012; }); tarie.value = .5 + j.viteza * .006; jeturi.forEach((f, i) => f.scale.set(1, .7 + j.viteza * .014 + Math.sin(ceas * 47 + i) * .12 + tare, 1));
      haion.rotation.x = -.34 - Math.sin(ceas * 5.3) * .025 - Math.abs(j.vx) * .004 - Math.min(1, strica) * .2;
    },
  };
}

/* Bancnota și teancul de pe ecran, desenate o dată. */
export function facBani() {
  const V = '#1d5233', fata = textura(panza(256, 116, g => {
    g.fillStyle = '#93bd92'; g.fillRect(0, 0, 256, 116); g.strokeStyle = '#2e6b45'; g.lineWidth = 5; g.strokeRect(7, 7, 242, 102); g.lineWidth = 1; g.strokeStyle = '#2e6b4533'; for (let i = 0; i < 60; i++) { g.beginPath(); g.ellipse(128, 58, 30 + i * 1.6, 10 + i * .75, 0, 0, TURA); g.stroke(); }
    g.fillStyle = V; g.beginPath(); g.ellipse(128, 58, 30, 38, 0, 0, TURA); g.fill(); centrat(g); const scrie = (t, x, y, f, c = V) => { g.font = `${f}px Georgia`; g.fillStyle = c; g.fillText(t, x, y); }; scrie('Ÿ', 128, 60, '900 54', '#d6eccb'); for (const x of [38, 218]) for (const y of [28, 90]) scrie('100', x, y, '900 26'); for (const x of [60, 196]) scrie('2093', x, 59, '700 13');
  })), dunga = textura(panza(64, 32, g => { g.fillStyle = '#8fb98d'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#7fa585'; for (let y = 0; y < 32; y += 3) g.fillRect(0, y, 64, 1); g.fillStyle = '#e8c66a'; g.fillRect(25, 0, 14, 32); }));
  const alb = '#ffffff', bancnota = new T.MeshStandardMaterial({ map: fata, emissiveMap: fata, emissive: alb, emissiveIntensity: .16, side: T.DoubleSide, roughness: .8 }), cant = new T.MeshStandardMaterial({ map: dunga, emissiveMap: dunga, emissive: alb, emissiveIntensity: .1 });
  return { bancnota, teanc: [cant, cant, bancnota, bancnota, cant, cant] };
}
