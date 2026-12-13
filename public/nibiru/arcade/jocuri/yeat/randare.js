/* Desenarea unui cadru: oglinda străzii, scena în lumină mare (HDR), strălucirea în șase trepte și efectele de ecran (glitch, energizant, raze, infecție). */
import { pePanza, TRIUNGHI, PLACA } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { TRUSA, telefon } from './nuante.js';

export const SOL = -2.2;
const TREPTE = 6, MARE = T.HalfFloatType;
const PLIN = pePanza('vUv');

/* Micșorare cu 13 citiri. Prima treaptă lasă doar ce strălucește și aruncă valorile stricate. */
const MICSOREAZA = /* glsl */`
varying vec2 vUv;uniform sampler2D uDin;uniform vec2 uPas;uniform float uPrima;
vec3 ia(vec2 d){
  vec3 c=texture2D(uDin,vUv+uPas*d).rgb;
  if(uPrima<.5)return c;
  uvec3 b=floatBitsToUint(c)&uvec3(0x7f800000u);if(b.r==0x7f800000u||b.g==0x7f800000u||b.b==0x7f800000u)return vec3(0.);   // NaN sau infinit
  c=clamp(c,0.,12.);float m=max(c.r,max(c.g,c.b));
  return c*smoothstep(.45,1.5,m)/(1.+.12*m);
}
void main(){
  vec3 miez=ia(vec2(0.)),aproape=vec3(0.),cruce=vec3(0.),colturi=vec3(0.);
  for(int i=0;i<4;i++){
    vec2 s=vec2(i%2==0?-1.:1.,i<2?-1.:1.),a=i<2?vec2(s.x*2.,0.):vec2(0.,s.x*2.);
    aproape+=ia(s);colturi+=ia(s*2.);cruce+=ia(a);
  }
  gl_FragColor=vec4(miez*.125+aproape*.125+cruce*.0625+colturi*.03125,1.);
}`;
const MARESTE = /* glsl */`
varying vec2 vUv;uniform sampler2D uDin;uniform vec2 uPas;uniform float uCat;
void main(){
  vec3 s=vec3(0.);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=texture2D(uDin,vUv+uPas*vec2(x,y)).rgb*float((2-abs(x))*(2-abs(y)));
  gl_FragColor=vec4(s/16.*uCat,1.);
}`;
const ECRAN = TRUSA + /* glsl */`
varying vec2 vUv;
uniform sampler2D uScena,uStralucire,uRaze;
uniform float uStrica,uInfectie,uEnergie,uCeas,uMort,uTare,uGoana;
uniform vec4 uFulger;uniform vec2 uMarime,uPunct;uniform vec3 uZare;
vec3 scena(vec2 u){return clamp(texture2D(uScena,u).rgb,0.,20.);}
float tarie(vec3 c){return max(c.r,max(c.g,c.b));}
vec3 strans(vec3 c){return c/(1.+tarie(c));}
vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}

/* Imaginea obișnuită: marginile curg la viteză mare, iar detaliul e puțin ascuțit. */
vec3 clar(vec2 u,float departare){
  vec3 c=scena(u);float curge=uGoana*smoothstep(.30,.75,departare);
  if(curge>.02){
    vec2 pas=(u-uZare.xy)*.016*curge;float j=zar(gl_FragCoord.xy)-.5;c=vec3(0.);
    for(int i=0;i<6;i++)c+=scena(u-pas*(float(i)+j));c/=6.;
  }
  vec3 mij=strans(c),jos=mij,sus=mij,vecini=vec3(0.);
  for(int i=0;i<4;i++){
    float s=i%2==0?1.:-1.;vec2 d=i<2?vec2(0.,uPunct.y*s):vec2(uPunct.x*s,0.);
    vec3 v=strans(scena(u+d));vecini+=v;jos=min(jos,v);sus=max(sus,v);
  }
  vec3 a=clamp(mij+(mij*4.-vecini)*.16*(1.-curge),jos,sus);
  return a/max(1.-tarie(a),.04);
}
void main(){
  vec2 c=vUv-.5,u=vUv;float departare=length(c);
  u+=vec2(sin(u.y*7.+uCeas*1.3),cos(u.x*6.+uCeas*1.1))*.007*uEnergie;
  float tact=floor(uCeas*16.),rand=floor(u.y*28.);
  if(zar(vec2(rand,tact))<uStrica*.42)u.x+=(zar(vec2(tact,rand+3.))-.5)*.13*uStrica;

  float rupe=.008*uStrica+.004*uEnergie;vec3 col;
  if(rupe>.0004){vec2 d=c*rupe*2.+vec2(rupe*.4,0.);col=vec3(scena(u+d).r,scena(u).g,scena(u-d).b);}
  else col=clar(u,departare);
  col+=texture2D(uStralucire,u).rgb*.075;

  if(uZare.z>.5){
    vec2 pas=(uZare.xy-u)*.075,q=u+pas*zar(gl_FragCoord.xy+fract(uCeas));vec3 raze=vec3(0.);float k=1.;
    for(int i=0;i<9;i++){raze+=texture2D(uRaze,q).rgb*k;q+=pas;k*=.86;}
    col+=raze*.006;
  }
  float gri=dot(col,vec3(.3,.5,.2));
  col=mix(col,vec3(.10,.62,1.20)*gri*1.30+col*vec3(.35,.60,.75),.72*uEnergie);
  col=mix(col,vec3(1.25,.92,.45)*gri*1.15+col*.35,.35*uTare);

  float prins=clamp(uInfectie*1.25-.15,0.,1.);
  if(prins>0.||uMort>0.){
    vec2 cod=ploaie(vUv*uMarime/(uMarime.x>800.?22.:15.),5.,uCeas);
    col+=(uCul*cod.x*.9+vec3(.4)*cod.y)*smoothstep(.34,.78,length(c*vec2(1.,.92)))*prins;
    col=mix(col,uCul*cod.x*1.2+cod.y*.8,uMort*.85);
  }
  col+=uFulger.rgb*uFulger.a;
  col*=1.-.38*smoothstep(.42,.98,departare);
  col=pow(film(col*1.1),vec3(1./2.2));
  col=mix(col,col*col*(3.-2.*col),.22);
  col+=(zar(gl_FragCoord.xy+fract(uCeas)*91.)-.5)*.010;
  gl_FragColor=vec4(col,1.);
}`;

export function facRandare(cutie, grafica) {
  const usor = grafica === 'usoara', canvas = document.createElement('canvas'); canvas.className = 'sy-panza'; canvas.setAttribute('aria-label', 'Joc: o mașină zburătoare într-un oraș din cod'); cutie.append(canvas);
  const r = new T.WebGLRenderer({ canvas, antialias: false, ...PLACA }); r.toneMapping = T.NoToneMapping; r.info.autoReset = true;
  const scena = new T.Scene(), cam = new T.PerspectiveCamera(66, 1, .1, 900); scena.background = new T.Color('#000502');
  const tinta = o => new T.WebGLRenderTarget(4, 4, { type: MARE, ...o }), hdr = tinta({ samples: usor ? 0 : telefon ? 2 : 4 }), trepte = Array.from({ length: TREPTE }, () => tinta({ depthBuffer: false }));
  const ogl = { pornita: !usor, k: telefon ? .42 : .55, rt: tinta({ generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), mat: new T.Matrix4(), cam: new T.PerspectiveCamera(), ascunse: [] };
  const maxim = usor ? 1 : telefon ? Math.min(devicePixelRatio || 1, grafica === 'inalta' ? 2 : 1.5) : 2, totiPixelii = telefon ? 24e5 : 83e5;
  let densitate = maxim, L = 1, H = 1, real = 1, medie = 60, ceas = 0, jos = 0, E = null;

  /* Un singur triunghi acoperă tot ecranul. */
  const foaie = new T.Mesh(new T.BufferGeometry()), plat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); foaie.frustumCulled = false;
  foaie.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(TRIUNGHI), 3)); foaie.geometry.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const mat = (fragmentShader, uniforms, o) => new T.ShaderMaterial({ uniforms, vertexShader: PLIN, fragmentShader, depthTest: false, depthWrite: false, ...o });
  const mic = mat(MICSOREAZA, { uDin: { value: null }, uPas: { value: new T.Vector2() }, uPrima: { value: 0 } }), mare = mat(MARESTE, { uDin: { value: null }, uPas: { value: new T.Vector2() }, uCat: { value: 1 } }, { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation });
  const efecte = { uScena: { value: hdr.texture }, uStralucire: { value: trepte[0].texture }, uRaze: { value: trepte[2].texture }, uZare: { value: new T.Vector3() }, uStrica: { value: 0 }, uFulger: { value: new T.Vector4() }, uMarime: { value: new T.Vector2() }, uPunct: { value: new T.Vector2() }, uCeas: { value: 0 }, uMort: { value: 0 }, uGoana: { value: 0 } };
  let ecran = null;
  const trece = (m, unde) => { foaie.material = m; r.setRenderTarget(unde); r.render(foaie, plat); };

  function masoara() {
    const b = cutie.getBoundingClientRect(); if (!b.width || !b.height) return; L = b.width; H = b.height; real = Math.min(densitate, Math.sqrt(totiPixelii / (L * H)));
    r.setPixelRatio(real); r.setSize(L, H, false); let w = Math.max(2, Math.floor(L * real)), h = Math.max(2, Math.floor(H * real)); hdr.setSize(w, h); efecte.uPunct.value.set(1 / w, 1 / h); efecte.uMarime.value.set(L, H); E?.uPanza.value.set(L * real, H * real);
    if (ogl.pornita) { const k = ogl.k * Math.min(real, 1.3) / real; ogl.rt.setSize(Math.max(2, w * k | 0), Math.max(2, h * k | 0)); }
    for (const t of trepte) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); t.setSize(w, h); }
    cam.aspect = L / H; cam.updateProjectionMatrix();
  }
  const ob = new ResizeObserver(masoara); ob.observe(cutie);

  /* Aceeași scenă văzută de sub asfalt; strada o citește înapoi prin matricea „mat”. */
  const poz = new T.Vector3(), dir = new T.Vector3(), sus = new T.Vector3(), zare = new T.Vector3(), vazute = [];
  function oglinda() {
    const o = ogl.cam; cam.updateMatrixWorld(); o.projectionMatrix.copy(cam.projectionMatrix); o.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    poz.setFromMatrixPosition(cam.matrixWorld); dir.set(0, 0, -1).transformDirection(cam.matrixWorld); sus.set(0, 1, 0).transformDirection(cam.matrixWorld);
    const y = 2 * SOL - poz.y; o.position.set(poz.x, y, poz.z); o.up.set(sus.x, -sus.y, sus.z); o.lookAt(poz.x + dir.x, y - dir.y, poz.z + dir.z); o.updateMatrixWorld();
    ogl.mat.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(o.projectionMatrix).multiply(o.matrixWorldInverse);
    const gol = E.uGol.value.w; E.uGol.value.w = 0; ogl.ascunse.forEach((x, i) => { vazute[i] = x.visible; x.visible = false; });
    r.setRenderTarget(ogl.rt); r.clear(); r.render(scena, o); ogl.ascunse.forEach((x, i) => { x.visible = vazute[i]; }); E.uGol.value.w = gol;
  }
  return {
    r, scena, cam, canvas, efecte, oglinda: ogl, usor, masoara,
    get L() { return L; }, get H() { return H; }, get densitate() { return real; },
    leaga(U) { E = U; ecran = mat(ECRAN, { ...U, ...efecte }); masoara(); },
    /* Shaderele se fac înainte de start, pentru aceeași țintă în care se desenează. */
    async pregateste() { masoara(); r.setRenderTarget(hdr); const gata = r.compileAsync(scena, cam); r.setRenderTarget(null); await Promise.race([gata, new Promise(x => setTimeout(x, 9000))]); },
    deseneaza() {
      zare.set(cam.position.x * .5, 7, -430).project(cam); efecte.uZare.value.set(zare.x * .5 + .5, zare.y * .5 + .5, zare.z < 1 && Math.abs(zare.x) < 1.6 && Math.abs(zare.y) < 1.6 ? 1 : 0);
      if (ogl.pornita) oglinda(); r.setRenderTarget(hdr); r.render(scena, cam); r.autoClear = false;
      let din = hdr; for (let i = 0; i < TREPTE; i++) { const u = mic.uniforms; u.uDin.value = din.texture; u.uPas.value.set(1 / din.width, 1 / din.height); u.uPrima.value = i ? 0 : 1; trece(mic, trepte[i]); din = trepte[i]; }
      for (let i = TREPTE - 1; i > 0; i--) { const t = trepte[i], u = mare.uniforms; u.uDin.value = t.texture; u.uPas.value.set(1 / t.width, 1 / t.height); u.uCat.value = i > 3 ? 1.15 : .95; trece(mare, trepte[i - 1]); }
      trece(ecran, null); r.autoClear = true;
    },
    /* La fiecare 2,5 secunde: dacă merge greu scade densitatea, dacă merge ușor o urcă înapoi. Când nici minimul nu ajunge, se stinge oglinda. */
    vegheaza(dt) {
      medie += (1 / Math.max(dt, .004) - medie) * .04; if ((ceas += dt) < 2.5) return false; ceas = 0; const era = densitate;
      if (medie < 44) { if (densitate > .75) densitate = Math.max(.75, densitate * .85); else if (ogl.pornita && ++jos > 1) { ogl.pornita = false; return true; } } else if (medie > 57.5 && densitate < maxim) densitate = Math.min(maxim, densitate * 1.06);
      if (Math.abs(densitate - era) > .01) masoara(); return false;
    },
    opreste() {
      ob.disconnect(); scena.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const k in m) if (m[k]?.isTexture) m[k].dispose(); for (const u of Object.values(m.uniforms ?? {})) if (u.value?.isTexture) u.value.dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); });
      scena.environment?.dispose(); for (const t of [hdr, ogl.rt, ...trepte]) t.dispose(); for (const m of [mic, mare, ecran]) m?.dispose(); foaie.geometry.dispose(); r.setRenderTarget(null); r.dispose(); r.forceContextLoss(); canvas.remove();
    },
  };
}
