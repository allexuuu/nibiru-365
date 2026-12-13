/* Desenarea unui cadru: scena în lumină mare (HDR), strălucirea în cinci trepte și efectele de ecran (viteză, mod avion, avarie, intrarea în nori). */
import { pePanza, TRIUNGHI, PLACA } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { TRUSA, telefon } from './nuante.js';

const TREPTE = 5, MARE = T.HalfFloatType, PLIN = pePanza('vUv');
const MICSOREAZA = /* glsl */`
varying vec2 vUv;uniform sampler2D uDin;uniform vec2 uPas;uniform float uPrima;
vec3 ia(vec2 d){
  vec3 c=texture2D(uDin,vUv+uPas*d).rgb;if(uPrima<.5)return c;
  uvec3 b=floatBitsToUint(c)&uvec3(0x7f800000u);if(b.r==0x7f800000u||b.g==0x7f800000u||b.b==0x7f800000u)return vec3(0.);   // NaN sau infinit
  c=clamp(c,0.,12.);float m=max(c.r,max(c.g,c.b));return c*smoothstep(.92,1.7,m)/(1.+.12*m);
}
void main(){
  vec3 s=ia(vec2(0.))*.125;
  for(int i=0;i<4;i++){vec2 k=vec2(i%2==0?-1.:1.,i<2?-1.:1.),a=i<2?vec2(k.x*2.,0.):vec2(0.,k.x*2.);s+=ia(k)*.125+ia(a)*.0625+ia(k*2.)*.03125;}
  gl_FragColor=vec4(s,1.);
}`;
const MARESTE = /* glsl */`
varying vec2 vUv;uniform sampler2D uDin;uniform vec2 uPas;uniform float uCat;
void main(){vec3 s=vec3(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)s+=texture2D(uDin,vUv+uPas*vec2(x,y)).rgb*float((2-abs(x))*(2-abs(y)));gl_FragColor=vec4(s/16.*uCat,1.);}`;
const ECRAN = TRUSA + /* glsl */`
varying vec2 vUv;uniform sampler2D uScena,uStralucire;uniform float uInfectie,uEnergie,uCeas,uMort,uTare,uGoana;uniform vec4 uFulger;uniform vec2 uPunct,uZare;
vec3 scena(vec2 u){return clamp(texture2D(uScena,u).rgb,0.,20.);}
float tarie(vec3 c){return max(c.r,max(c.g,c.b));}
vec3 strans(vec3 c){return c/(1.+tarie(c));}
/* Poza rămâne cum e până aproape de alb; doar ce e mai luminos se strânge. */
vec3 umar(vec3 c){vec3 x=max(c-.72,0.);return min(c,.72)+.28*(1.-exp(-x/.28*.8));}
void main(){
  vec2 c=vUv-.5,u=vUv;float departare=length(c);u+=vec2(sin(u.y*6.+uCeas*1.2),cos(u.x*5.+uCeas))*.004*uEnergie;
  vec3 col=scena(u);float curge=uGoana*smoothstep(.26,.75,departare);
  if(curge>.02){vec2 pas=(u-uZare)*.02*curge;float j=zar(gl_FragCoord.xy)-.5;vec3 s=vec3(0.);for(int i=0;i<6;i++)s+=scena(u-pas*(float(i)+j));col=s/6.;}
  vec3 mij=strans(col),jos=mij,sus=mij,vecini=vec3(0.);
  for(int i=0;i<4;i++){float s=i%2==0?1.:-1.;vec3 v=strans(scena(u+(i<2?vec2(0.,uPunct.y*s):vec2(uPunct.x*s,0.))));vecini+=v;jos=min(jos,v);sus=max(sus,v);}
  vec3 a=clamp(mij+(mij*4.-vecini)*.16*(1.-curge),jos,sus);col=a/max(1.-tarie(a),.04);
  col+=texture2D(uStralucire,u).rgb*.10;
  float gri=dot(col,vec3(.3,.55,.15)),margine=smoothstep(.30,.85,departare);
  col=mix(col,mix(vec3(gri),col,.35)*vec3(.72,.93,1.16)+vec3(0.,.02,.05)*margine,.8*uEnergie);
  col=mix(col,col*vec3(1.16,1.0,.74)+vec3(.10,.06,0.)*margine,.75*uTare);
  float rau=smoothstep(.35,1.,uInfectie);col=mix(col,vec3(.30,.05,.03)+col*.25,margine*rau*(.55+.15*sin(uCeas*6.)));
  col+=uFulger.rgb*uFulger.a;col=mix(col,uLuminat*1.05,uMort);
  col*=1.-.20*smoothstep(.5,1.,departare);col=pow(umar(max(col,0.)),vec3(1./2.2));
  col+=(zar(gl_FragCoord.xy+fract(uCeas)*91.)-.5)*.008;gl_FragColor=vec4(col,1.);
}`;

export function facRandare(cutie, grafica) {
  const usor = grafica === 'usoara', canvas = document.createElement('canvas'); canvas.className = 'av-panza'; canvas.setAttribute('aria-label', 'Joc: un avion zboară deasupra norilor printre telefoane uriașe'); cutie.append(canvas);
  const r = new T.WebGLRenderer({ canvas, antialias: false, ...PLACA }); r.toneMapping = T.NoToneMapping;
  const scena = new T.Scene(), cam = new T.PerspectiveCamera(66, 1, .1, 1400), tinta = o => new T.WebGLRenderTarget(4, 4, { type: MARE, ...o });
  const hdr = tinta({ samples: usor ? 0 : telefon ? 2 : 4 }), trepte = Array.from({ length: TREPTE }, () => tinta({ depthBuffer: false }));
  const maxim = usor ? 1 : telefon ? Math.min(devicePixelRatio || 1, grafica === 'inalta' ? 2.5 : 2) : 2, totiPixelii = telefon ? 24e5 : 83e5;
  let densitate = maxim, L = 1, H = 1, real = 1, medie = 60, ceas = 0;

  const foaie = new T.Mesh(new T.BufferGeometry()), plat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); foaie.frustumCulled = false;
  foaie.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(TRIUNGHI), 3)); foaie.geometry.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const val = v => ({ value: v }), mat = (fragmentShader, uniforms, o) => new T.ShaderMaterial({ uniforms, vertexShader: PLIN, fragmentShader, depthTest: false, depthWrite: false, ...o });
  const mic = mat(MICSOREAZA, { uDin: val(null), uPas: val(new T.Vector2()), uPrima: val(0) }), mare = mat(MARESTE, { uDin: val(null), uPas: val(new T.Vector2()), uCat: val(1) }, { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation });
  const efecte = { uScena: val(hdr.texture), uStralucire: val(trepte[0].texture), uZare: val(new T.Vector2()), uFulger: val(new T.Vector4()), uPunct: val(new T.Vector2()), uCeas: val(0), uMort: val(0), uGoana: val(0) };
  let ecran = null; const zare = new T.Vector3(), trece = (m, unde) => { foaie.material = m; r.setRenderTarget(unde); r.render(foaie, plat); };

  function masoara() {
    const b = cutie.getBoundingClientRect(); if (!b.width || !b.height) return; L = b.width; H = b.height; real = Math.min(densitate, Math.sqrt(totiPixelii / (L * H)));
    r.setPixelRatio(real); r.setSize(L, H, false); let w = Math.max(2, Math.floor(L * real)), h = Math.max(2, Math.floor(H * real)); hdr.setSize(w, h); efecte.uPunct.value.set(1 / w, 1 / h);
    for (const t of trepte) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); t.setSize(w, h); } cam.aspect = L / H; cam.updateProjectionMatrix();
  }
  const ob = new ResizeObserver(masoara); ob.observe(cutie);
  return {
    r, scena, cam, canvas, efecte, usor, masoara, get L() { return L; }, get H() { return H; }, get densitate() { return real; },
    leaga(U) { ecran = mat(ECRAN, { ...U, ...efecte }); masoara(); },
    async pregateste() { masoara(); r.setRenderTarget(hdr); const gata = r.compileAsync(scena, cam); r.setRenderTarget(null); await Promise.race([gata, new Promise(x => setTimeout(x, 9000))]); },
    deseneaza() {
      zare.set(cam.position.x * .5, 2, -430).project(cam); efecte.uZare.value.set(zare.x * .5 + .5, zare.y * .5 + .5); r.setRenderTarget(hdr); r.render(scena, cam); r.autoClear = false;
      let din = hdr; for (let i = 0; i < TREPTE; i++) { const u = mic.uniforms; u.uDin.value = din.texture; u.uPas.value.set(1 / din.width, 1 / din.height); u.uPrima.value = i ? 0 : 1; trece(mic, trepte[i]); din = trepte[i]; }
      for (let i = TREPTE - 1; i > 0; i--) { const t = trepte[i], u = mare.uniforms; u.uDin.value = t.texture; u.uPas.value.set(1 / t.width, 1 / t.height); trece(mare, trepte[i - 1]); }
      trece(ecran, null); r.autoClear = true;
    },
    /* La fiecare 2,5 secunde: dacă merge greu scade densitatea, dacă merge ușor o urcă înapoi. */
    vegheaza(dt) {
      medie += (1 / Math.max(dt, .004) - medie) * .04; if ((ceas += dt) < 2.5) return; ceas = 0; const era = densitate;
      if (medie < 44 && densitate > .75) densitate = Math.max(.75, densitate * .85); else if (medie > 57.5 && densitate < maxim) densitate = Math.min(maxim, densitate * 1.06); if (Math.abs(densitate - era) > .01) masoara();
    },
    opreste() {
      ob.disconnect(); scena.traverse(o => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const k in m) if (m[k]?.isTexture) m[k].dispose(); for (const u of Object.values(m.uniforms ?? {})) if (u.value?.isTexture) u.value.dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); });
      for (const t of [hdr, ...trepte]) t.dispose(); for (const m of [mic, mare, ecran]) m?.dispose(); foaie.geometry.dispose(); r.setRenderTarget(null); r.dispose(); r.forceContextLoss(); canvas.remove();
    },
  };
}
