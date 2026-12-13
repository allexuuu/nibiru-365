/* Orașul din cod: toate clădirile, podurile, firmele și felinarele sunt cutii desenate dintr-o singură comandă, care se întorc la capăt după ce trec de cameră. */
import { centrat } from '../../nucleu/pete2d.js';
import { LUMINA, AER_DUBLU, peObiect } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { sansa as z, textura, panza, LAT } from './nuante.js';
import { SOL } from './randare.js';
import { RECLAME } from './date.js';

export const CAPAT = 480;
const FEL = { turn: 0, metal: 1, linie: 2, felinar: 3, far: 4, firma: 5 };

/* Lista de cutii: [fel, x, y de jos, z, lățime, înălțime, lungime, samanță]. */
function construieste() {
  const C = [], pune = (fel, x, y, d, l, h, g, s = Math.random()) => C.push([FEL[fel], x, y, d, l, h, g, s]);
  for (const p of [-1, 1]) {
    for (let d = 0; d < CAPAT - 8;) {
      const g = z(11, 19), l = z(10, 16), inalt = Math.random() < .3, h = inalt ? z(30, 46) : z(9, 27), x = p * (17.6 + z(0, 2.4) + l / 2), m = d + g / 2, fata = x - p * l / 2, s = Math.random();
      corp(p, { g, l, h, x, m, fata, s, inalt }); d += g + (Math.random() < .35 ? z(3, 6) : z(.3, 1.2));
    }
    for (let d = 0; d < CAPAT;) {   // rândul doi
      const g = z(15, 26), l = z(15, 26), h = z(26, 64), x = p * (44 + z(0, 18)), m = d + g / 2, s = Math.random(); pune('turn', x, SOL, m, l, h, g, s);
      if (Math.random() < .7) pune('turn', x, SOL + h, m, l * .6, z(6, 20), g * .6, s); pune('metal', x, SOL + h - .1, m, l + .8, .8, g + .8);
      if (Math.random() < .5) { const a = z(8, 20); pune('metal', x, SOL + h, m, .4, a, .4); pune('far', x, SOL + h + a, m, .6, .6, .6); } d += g + z(4, 14);
    }
    for (let d = 0; d < CAPAT; d += 110) { const l = z(22, 34); pune('turn', p * z(92, 150), SOL, d + z(0, 60), l, z(95, 150), l); }   // zgârie-norii din fund
    for (let d = 0; d < CAPAT; d += 12) { pune('metal', p * 16.7, SOL, d + 6, 1.1, .34, 11.8); if (d % 24 === 0) { pune('metal', p * 16.3, SOL, d + 6, .14, 6.2, .14); pune('metal', p * 15.5, SOL + 6.1, d + 6, 1.8, .1, .18); pune('felinar', p * 15, SOL + 6.03, d + 6, .9, .06, .14); } }
    pune('linie', p * 16.12, SOL + .3, CAPAT / 2, .05, .05, CAPAT);
  }
  for (let d = 70; d < CAPAT; d += 160) {   // podurile peste stradă
    const y = 25 + z(0, 5); pune('turn', 0, y, d, 40, 3.2, 4, .9); pune('metal', 0, y - .3, d, 41, .35, 4.6); pune('metal', 0, y + 3.2, d, 41, .3, 4.6); pune('linie', 0, y - .36, d + 2.1, 40, .07, .07);
    for (let x = -18; x <= 18; x += 6) pune('metal', x, y, d + 2.1, .3, 3.2, .2); for (const x of [-6, 6]) pune('far', x, y - .45, d + 2.2, .2, .2, .2);
  }
  /* O clădire de la stradă: soclu, etaje retrase, brâuri, copertină, aparate pe acoperiș, antenă și, uneori, firmă verticală. */
  function corp(p, { g, l, h, x, m, fata, s, inalt }) {
    pune('turn', x, SOL, m, l, h, g, s); let y = SOL + h, lat = l, lung = g; const etaje = inalt ? 2 : Math.random() < .6 ? 1 : 0;
    for (let i = 0; i < etaje; i++) { lat *= z(.6, .8); lung *= z(.6, .8); const a = z(4, 11); pune('turn', x + p * z(0, 1), y, m, lat, a, lung, s); pune('metal', x, y - .05, m, i ? lat + 1.4 : l + .5, .4, i ? lung + 1.4 : g + .5); y += a; }
    pune('metal', x, y - .02, m, lat + .4, .45, lung + .4); pune('linie', fata - p * .06, SOL + h - .1, m, .05, .06, g - .1); pune('metal', x, SOL, m, l + .5, z(.5, 1.1), g + .5);
    for (const c of [-1, 1]) pune('metal', fata, SOL, m + c * (g / 2 - .12), .5, h + .6, .42); if (Math.random() < .5) for (const c of [1, 2]) pune('metal', fata, SOL, m - g / 2 + g * c / 3, .3, h, .24);
    for (let b = SOL + z(4, 6); b < SOL + h - 2; b += z(5.5, 10)) { pune('metal', x, b, m, l + .5, .26, g + .5); if (Math.random() < .45) pune('linie', fata - p * .27, b - .07, m, .05, .05, g + .3); }
    if (Math.random() < .7) { const d = m + z(-g * .25, g * .25); pune('metal', fata - p * .55, SOL + 3.1, d, 1.3, .18, 4.2); pune('felinar', fata - p * .5, SOL + 3.04, d, .9, .06, 3.6); }
    for (let i = 2 + Math.random() * 3 | 0; i--;) pune('metal', x + z(-lat * .3, lat * .3), y, m + z(-lung * .3, lung * .3), z(.8, 2.2), z(.5, 1.8), z(.8, 2.2));
    if (Math.random() < .6) { const a = z(4, 13), ax = x + z(-lat * .2, lat * .2); pune('metal', ax, y, m, .16, a, .16); pune('metal', ax, y + a * .6, m, 1.3, .08, .08); pune('far', ax, y + a, m, .26, .26, .26); }
    if (h > 11 && Math.random() < .75) { const f = z(1.3, 2.1), a = Math.max(3, Math.floor(Math.min(h - 5, z(6, 14)) / f)) * f, d = m + g / 2 - z(.6, g * .6), b = SOL + z(3.4, Math.max(3.5, h - a - 1)); pune('firma', fata - p * (f / 2 + .35), b, d, f, a, .26); for (const k of [.8, .2]) pune('metal', fata - p * .2, b + a * k, d, .6, .1, .1); }
  }
  return C;
}

const VARF_ORAS = /* glsl */`
attribute vec2 aCe;uniform float uDrum;
varying vec3 vLoc,vFata,vMas,vLume;varying float vSam,vFel,vDep;
void main(){
  mat4 m=instanceMatrix;vMas=vec3(length(m[0].xyz),length(m[1].xyz),length(m[2].xyz));
  vLoc=position*vMas;vFata=normal;vSam=aCe.x;vFel=aCe.y;
  vec4 w=m*vec4(position,1.);
  if(vMas.z<400.)w.z+=100.-mod(100.-(m[3].z+uDrum),480.)-m[3].z;
  vLume=w.xyz;vec4 v=viewMatrix*w;vDep=length(v.xyz);gl_Position=projectionMatrix*v;
}`;
const FRAG_ORAS = /* glsl */`
varying vec3 vLoc,vFata,vMas,vLume;varying float vSam,vFel,vDep;
uniform vec4 uGol;uniform vec2 uPanza;
vec3 raza,lumJos;vec2 pe,jum;vec3 tang;float deJos;   // direcția privirii, lumina de jos, locul pe față, jumătățile feței, tangenta, înălțimea față de stradă

float ramaPlina(vec2 f,vec2 a,vec2 b,vec2 w){vec2 q=smoothstep(a-w,a+w,f)*(1.-smoothstep(b-w,b+w,f));return q.x*q.y;}
float fresnel(vec3 n,float baza,float plus){return baza+plus*pow(1.-abs(dot(raza,n)),4.);}

vec3 metal(){
  float n=nori(vLume*1.3)*.5+.5;
  vec3 c=vec3(.020,.026,.024)*n*(.5+.9*max(dot(vFata,vec3(0.,.6,.8)),0.)+.35*max(vFata.y,0.))+lumJos*1.2+cerul(reflect(raza,vFata))*fresnel(vFata,.10,.75)*1.1;
  float sus=abs(vFata.y)>.5?jum.y-abs(pe.y):min(jum.y-pe.y,pe.y),muchie=min(jum.x-abs(pe.x),sus),w=fwidth(pe.x)+fwidth(pe.y);
  return c+(uCul*.045+.012)*(1.-smoothstep(.012,.03+w,muchie))*(1.-smoothstep(.15,.6,w));
}
vec3 firma(){
  vec3 ton=vSam<.45?mix(uCul,vec3(1.),.25):vSam<.62?vec3(.62,.18,1.):vSam<.8?vec3(1.,.72,.28):vec3(.95,1.,.97);
  if(abs(vFata.z)<.5)return vec3(.01)+ton*.08;
  vec2 q=vec2(pe.x/vMas.x+.5,pe.y/vMas.x),loc=floor(q);
  float clipa=step(.04,zar(floor(uTimp*13.)+vSam*40.));
  float s=litera((q-loc-.5)*1.12+.5,floor(zar(loc+floor(vSam*50.)+floor(uTimp*.35+vSam*5.+loc.y*.13))*110.));
  float plin=ramaPlina(vec2(pe.x/jum.x,pe.y/jum.y*2.-1.),vec2(-.93,-.985),vec2(.93,.985),vec2(fwidth(pe.x)/jum.x,fwidth(pe.y)/jum.y));
  return vec3(.008,.012,.010)+ton*(.02+s*1.75*clipa+(1.-plin)*.9);
}
/* Turn de sticlă: codul curge în trei straturi, la adâncimi diferite. */
vec3 sticla(vec2 celula,vec2 mut,vec2 fuge,vec2 cod,vec2 f,vec2 w,float gros,float za,vec3 oglinda,float F){
  vec2 b=ploaie((pe+fuge*1.5)/celula+mut+17.,5.,uTimp),a=ploaie((pe+fuge*4.2)/(celula*1.25)+mut+41.,3.5,uTimp);
  vec3 c=vec3(.002,.006,.004)+uCul*(.006*za+a.x*.34+b.x*.62)+mix(uCul,vec3(1.),.5)*b.y*.35;
  c+=uCul*cod.x*(1.45+.5*step(.8,za))*(1.+.55*uPuls)+mix(uCul,vec3(1.),.8)*cod.y*1.7+oglinda*F*1.5;
  vec2 m=vec2(.022,.028);float rama=1.-ramaPlina(f,m,1.-m,w*.7+.002);
  return mix(c,vec3(.010,.013,.012)+lumJos+oglinda*F*.7,rama*(1.-smoothstep(.5,1.5,gros)));
}
/* Camera din spatele geamului: pereți, tavan cu neon și cod pe pereți, calculate fără geometrie în plus. */
vec3 camera(vec2 f,vec2 pas,vec2 loc,vec3 privire,float fel,vec3 bec,float gros){
  vec3 plec=vec3(f*pas,0.),cutie=vec3(pas,3.6),d=privire;d.xy+=vec2(1e-4);
  vec3 t=(step(0.,d)*cutie-plec)/d;float lateral=max(t.x,0.),sus=max(t.y,0.),k=min(t.z,min(lateral,sus));vec3 h=plec+d*k;
  bool peLateral=k==t.x,peTavan=k==t.y,peFund=k==t.z;
  vec2 cod=ploaie((peLateral?h.zy:h.xy)/.36+loc*13.,4.,uTimp);vec3 p;
  if(peFund)p=bec*.10*(.4+h.y/pas.y)+(fel<.84?uCul:bec)*cod.x*.6;
  else if(peTavan&&d.y>0.)p=bec*(.08+1.6*step(abs(h.z-1.6),.16));
  else{
    p=bec*(.03+.30*exp(-abs(h.z-1.6)*1.1))*(.25+.75*pow(h.y/pas.y,1.5))+uCul*cod.x*(fel<.50?.35:.55)*exp(-h.z*.25);
    if(!peTavan)p*=.75+.25*step(.12,abs(fract(h.z*1.1)-.5));
  }
  return mix(p,bec*.13+uCul*.02,smoothstep(.10,.35,gros));
}
/* Bloc: plăci gravate cu cod și ferestre adânci. */
vec3 bloc(vec2 pas,vec2 f,vec2 loc,vec2 w,float gros,vec3 privire,vec2 fuge,vec2 cod,float za,float zb,vec3 oglinda,float F){
  float n=nori(vec3(pe*.55,vSam*31.))*.6+nori(vec3(pe*4.,vSam*11.))*.4,cade=.45+.55*max(dot(vFata,normalize(vec3(0.,.3,1.))),0.);
  vec3 c=vec3(.016,.021,.019)*(.45+.9*n)*cade*(.75+.5*zb)+lumJos*(.6+.7*n)+oglinda*F*.45;
  vec2 m=abs(f-.5);float rost=smoothstep(.488-w.x,.496,m.x)+smoothstep(.486-w.y,.496,m.y);c*=1.-.6*clamp(rost,0.,1.)*(1.-smoothstep(.4,1.2,gros));
  bool banda=fract(vSam*13.)>=.5;vec2 A=banda?vec2(.04,.30):vec2(.16,.20),B=banda?vec2(.96,.86):vec2(.84,.86);
  float are=step(.20,za)*step(1.,loc.y),geam=ramaPlina(f,A,B,w*.7+.002)*are;
  c+=(uCul*cod.x*1.5*(1.+.6*uPuls)+mix(uCul,vec3(1.),.8)*cod.y*1.5)*(1.-geam)*(are>.5?.55:1.);
  if(geam<.01)return c;
  vec3 bec=zb<.50?vec3(0.):zb<.84?uCul*.30+.01:zb<.94?vec3(.42,.58,.52):zb<.98?vec3(.85,.55,.24):vec3(.45,.14,.85);
  vec2 g=f+fuge*.34/pas;
  vec3 inauntru=vec3(.001,.003,.002)+camera(g,pas,loc,privire,zb,bec,gros)*.85+oglinda*F*1.7,glaf=vec3(.008,.011,.010)+bec*.10+lumJos*.5;
  return mix(c,mix(glaf,inauntru,ramaPlina(g,A,B,w*.7+.004)),geam);
}
float golFata(){vec2 d=gl_FragCoord.xy/uPanza.y-uGol.xy;return uGol.w*(1.-smoothstep(uGol.z*.75,uGol.z,length(d*vec2(1.,.8))))*smoothstep(30.,55.,vDep);}

vec3 turn(){
  float masura=vSam<.28?1.05:vSam<.66?.70:.52;vec2 celula=vec2(masura,masura*1.12),mut=floor(vSam*vec2(71.,37.)),cod;vec3 c;
  bool acoperis=abs(vFata.y)>.5;
  if(acoperis)c=vec3(.006,.010,.008)*(.5+nori(vec3(pe*.7,vSam*9.)))+uCul*ploaie(pe/celula+mut,3.,uTimp).x*.22;
  else{
    vec3 privire=vec3(dot(raza,tang),raza.y,max(-dot(raza,vFata),.07));vec2 fuge=clamp(privire.xy/privire.z,-7.,7.);
    vec2 pas=vec2(jum.x*2./max(1.,floor(jum.x*2./3.1)),3.3),b=vec2((pe.x+jum.x)/pas.x,pe.y/pas.y),loc=floor(b),f=b-loc,w=fwidth(b);float gros=max(w.x,w.y);
    float za=zar(loc+floor(vSam*91.)),zb=zar(loc*1.7+floor(vSam*53.)+5.);
    vec3 n=normalize(vFata+tang*(za-.5)*.05+vec3(0.,(zb-.5)*.05,0.)),r=reflect(raza,n);float F=fresnel(n,.035,.80);
    vec3 oglinda=cerul(r)*1.2+uCul*.35*smoothstep(.62,.95,nori(vec3(r.x*7.+za*3.,r.y*2.5,r.z*7.)));
    cod=ploaie(pe/celula+mut,4.+vSam*5.,uTimp);
    c=vSam<.42?sticla(celula,mut,fuge,cod,f,w,gros,za,oglinda,F):bloc(pas,f,loc,w,gros,privire,fuge,cod,za,zb,oglinda,F);
    c*=mix(.35,1.,smoothstep(-.5,4.5,deJos));
  }
  float muchie=min(jum.x-abs(pe.x),acoperis?jum.y-abs(pe.y):jum.y-pe.y),w=fwidth(pe.x)+fwidth(pe.y),dunga=1.-smoothstep(.02,.05+w*.8,muchie);
  c+=uCul*dunga*(.05+.22*uPuls)*(1.-smoothstep(.2,.8,w));
  /* în dreptul feței uriașe, din clădire rămâne doar codul aprins */
  if(uGol.w>.02){
    float k=golFata();vec2 p=pe/celula+mut,q=ploaie(p,4.+vSam*5.,uTimp);
    if(k>.3&&q.x*1.4+q.y+dunga<.16+.3*zar(floor(p))*k)discard;c*=1.-.45*k;
  }
  return c;
}
void main(){
  raza=normalize(vLume-cameraPosition);deJos=vLume.y+2.2;lumJos=uCul*(.012*exp(-deJos*.22)+.0025)+vec3(.8,1.,.95)*.0035;
  if(abs(vFata.y)>.5){pe=vLoc.xz;jum=vMas.xz*.5;tang=vec3(1.,0.,0.);}
  else if(abs(vFata.x)>.5){pe=vLoc.zy;jum=vec2(vMas.z*.5,vMas.y);tang=vec3(0.,0.,1.);}
  else{pe=vLoc.xy;jum=vec2(vMas.x*.5,vMas.y);tang=vec3(1.,0.,0.);}
  int fel=int(vFel+.5);vec3 c;
  if(fel==0)c=turn();
  else{
    if(uGol.w>.02&&golFata()>.3+.5*zar(floor(gl_FragCoord.xy/2.)))discard;
    if(fel==1)c=metal();else if(fel==2)c=uCul*(1.5+1.2*uPuls)+.25;else if(fel==3)c=vec3(2.85,2.625,2.025);
    else if(fel==4)c=vec3(5.,.25,.12)*(.15+step(.5,fract(uTimp*.7+vSam*3.)));else c=firma();
  }
  gl_FragColor=vec4(ceata(c,vDep,raza),1.);
}`;

export function facOras(nuanta) {
  const cutii = construieste(), geo = new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), ce = new Float32Array(cutii.length * 2), m = new T.Matrix4(), g = new T.Group();
  const oras = new T.InstancedMesh(geo, nuanta(VARF_ORAS, FRAG_ORAS), cutii.length); oras.frustumCulled = false;
  cutii.forEach(([fel, x, y, d, l, h, lung, s], i) => { ce[i * 2] = s; ce[i * 2 + 1] = fel; oras.setMatrixAt(i, m.makeScale(l, h, lung).setPosition(x, y, -d + (lung > 400 ? 60 : 0))); });
  geo.setAttribute('aCe', new T.InstancedBufferAttribute(ce, 2)); g.add(oras);

  /* Cuvintele mari din lumină, pe marginea străzii. */
  const FRAG = 'uniform sampler2D uCuvant;uniform float uNr;varying vec2 vUv;void main(){float m=texture2D(uCuvant,vUv).r;vec2 p=ploaie(vUv*vec2(34.,15.)+uNr*50.,6.,uTimp);float clipa=.8+.2*step(.06,zar(floor(uTimp*11.)+uNr));gl_FragColor=vec4((uCul*(m*(.35+2.4*p.x+.4*uPuls)+.10*p.x)+m*p.y)*clipa,1.);}';
  const plan = new T.PlaneGeometry(14, 7), panouri = RECLAME.map((cuvant, i) => {
    const t = textura(panza(1024, 512, c => { c.scale(2, 2); c.fillStyle = '#000'; c.fillRect(0, 0, 512, 256); c.fillStyle = c.strokeStyle = '#fff'; centrat(c); let s = 220; do c.font = `900 ${s}px ${LAT}`; while (c.measureText(cuvant).width > 470 && (s -= 8)); c.fillText(cuvant, 256, 140); c.lineWidth = 6; c.strokeRect(5, 5, 502, 246); }), { culoare: false });
    const p = new T.Mesh(plan, nuanta(peObiect('vUv'), FRAG, { ...LUMINA, side: AER_DUBLU.side, u: { uCuvant: { value: t }, uNr: { value: i } } })), parte = i % 2 ? 1 : -1;
    p.position.set(parte * 16.2, 9 + i % 3 * 4, 0); p.rotation.y = -parte; g.add(p); return p;
  });
  return { g, muta(drum) { panouri.forEach((p, i) => { p.position.z = 40 - ((40 + i * 60 - drum) % CAPAT + CAPAT) % CAPAT; }); } };
}
