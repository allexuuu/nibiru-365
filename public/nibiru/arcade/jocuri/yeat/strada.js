/* Strada udă (asfalt, bălți, oglindire, benzi, cod scris pe jos) și traficul de deasupra ei. */
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { amesteca, tine, sansa, telefon } from './nuante.js';
import { SOL } from './randare.js';

/* Planșă de zgomot care se repetă: rg = înclinarea asfaltului, b = pete mari (bălți), a = granulație. O folosește și cerul. */
export function facZgomot() {
  const N = 512, retele = [8, 16, 32, 64, 128, 256].map(n => ({ n, v: Float32Array.from({ length: n * n }, Math.random) })), fin = new Float32Array(N * N), mare = new Float32Array(N * N), d = new Uint8Array(N * N * 4);
  const citeste = ({ n, v }, x, y) => { const a = x * n / N, b = y * n / N, i = a | 0, j = b | 0; let p = a - i, q = b - j; p *= p * (3 - 2 * p); q *= q * (3 - 2 * q); const i2 = (i + 1) % n, r = j * n, r2 = (j + 1) % n * n; return amesteca(amesteca(v[r + i], v[r + i2], p), amesteca(v[r2 + i], v[r2 + i2], p), q); };
  for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) { const c = retele.map(r => citeste(r, x, y)); mare[k] = c[0] * .5 + c[1] * .3 + c[2] * .2; fin[k] = c[2] * .15 + c[3] * .2 + c[4] * .3 + c[5] * .35; }
  const la = (x, y) => fin[(y + N) % N * N + (x + N) % N], oct = v => tine(v) * 255;
  for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) { d[k * 4] = oct(.5 + (la(x + 1, y) - la(x - 1, y)) * 1.1); d[k * 4 + 1] = oct(.5 + (la(x, y + 1) - la(x, y - 1)) * 1.1); d[k * 4 + 2] = oct(mare[k]); d[k * 4 + 3] = oct(fin[k]); }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = telefon ? 4 : 12; t.needsUpdate = true; return t;
}

const VARF_STRADA = 'uniform mat4 uOglMat;varying vec4 vOgl;varying vec3 vLume;void main(){vec4 w=modelMatrix*vec4(position,1.);vLume=w.xyz;vOgl=uOglMat*w;gl_Position=projectionMatrix*viewMatrix*w;}';
const FRAG_STRADA = /* glsl */`
varying vec4 vOgl;varying vec3 vLume;
uniform float uDrum,uAreOgl;uniform vec4 uZona;uniform vec3 uMasina;uniform sampler2D uOgl,uZgomot;
float dunga(float x,float w){float m=fwidth(x),d=abs(fract(x-.5)-.5);return (1.-smoothstep(w,w+m*1.4,d))*(1.-smoothstep(.2,.8,m));}
/* cercurile picăturilor în bălți */
vec2 picaturi(vec2 p){
  p*=.9;vec2 loc=floor(p),d=fract(p)-.5-(vec2(zar(loc+3.),zar(loc+8.))-.5)*.5;float f=fract(uTimp*1.3+zar(loc)*9.),l=length(d),x=l-f*.45;
  return d/max(l,.02)*sin(x*70.)*exp(-abs(x)*26.)*(1.-f);
}
void main(){
  vec3 v=vLume-cameraPosition;float dep=length(v);vec3 raza=v/dep;vec2 p=vec2(vLume.x,vLume.z-uDrum);float lat=abs(vLume.x);
  vec4 z=texture2D(uZgomot,p/6.);float pete=texture2D(uZgomot,p/50.).b;vec2 mic=texture2D(uZgomot,p/1.5).rg-.5;
  float drum=1.-smoothstep(16.,16.4,lat),balta=smoothstep(.44,.56,pete+(z.a-.5)*.10)*drum;
  vec2 val=(z.rg-.5+mic*.7*(1.-smoothstep(10.,40.,dep)))*mix(1.,.07,balta)+picaturi(p)*.16*balta*(1.-smoothstep(8.,34.,dep));

  vec3 imagine;
  if(uAreOgl>.5){
    vec2 u=vOgl.xy/vOgl.w,d=val*vec2(.10,.16)*mix(.35,1.,1./(1.+dep*.05));float uscat=1.-balta,treapta=mix(${telefon ? '2.,0.' : '3.2,.4'},balta);
    imagine=textureLod(uOgl,u+d,treapta).rgb*.5+textureLod(uOgl,u+d*1.4+vec2(0.,.012*uscat),treapta+.6).rgb*.3+textureLod(uOgl,u+d*.6-vec2(0.,.016*uscat),treapta+.9).rgb*.2;
    imagine=min(imagine,vec3(4.));
  }else imagine=cerul(vec3(raza.x,-raza.y,raza.z))*1.4;

  vec3 c=vec3(.0055,.0075,.0068)*(.45+1.1*z.a)*(1.-.5*balta);
  vec3 n=normalize(vec3(val.x*2.2,1.,val.y*2.2));
  /* lumina mașinii pe asfalt */
  vec2 m=vLume.xz-uMasina.xz;float sus=max(uMasina.y+1.8,.4);vec2 e=m*vec2(.42,.26);
  c+=(vec3(.07,.0602,.035)+uCul*.06)*exp(-dot(e,e)/(.6+sus*.14))/(1.+sus*.18)*(.35+.9*z.a)*max(dot(n,normalize(vec3(-m.x,sus,-m.y))),0.);
  /* felinarele */
  float fx=(lat-15.)*.3,fz=(mod(p.y+6.,24.)-12.)*.16;
  c+=vec3(1.,.95,.75)*exp(-fx*fx-fz*fz)*.045*(.4+z.a)*(.4+n.y*.6);
  c+=imagine*mix(.20,1.,pow(1.-clamp(-raza.y,0.,1.),2.6))*mix(.60,1.25,balta);
  /* plasa și benzile */
  float plasa=max(dunga(p.x/6.,.0035),dunga(p.y/6.,.0035))*drum,w=fwidth(vLume.x)*1.5;c+=uCul*plasa*.07;
  float plina=1.-smoothstep(.06,.06+w,abs(lat-12.)),rupta=step(.5,fract(p.y/8.))*(1.-smoothstep(.07,.07+w,abs(lat-4.)));
  c+=(vec3(.55,.62,.58)*(.35+.7*z.a)*(plina*.22+rupta*.28)+uCul*plina*.10)*(1.-.5*balta);
  /* codul de pe jos */
  vec2 q=vec2(p.x/1.15,-p.y/1.3),cod=ploaie(q,6.,uTimp);
  c+=(uCul*cod.x*.75+mix(uCul,vec3(1.),.7)*cod.y*.8)*step(.52,zar(floor(q.x)*1.7+2.))*mix(.55+.6*z.a,.35,balta)*drum*(1.+.5*uPuls);
  /* zona în care va ajunge fumul */
  float zona=uZona.w*(1.-smoothstep(uZona.y,uZona.y+1.5,abs(vLume.x-uZona.x)))*smoothstep(-90.,-10.,vLume.z);
  c+=vec3(.9,1.,.95)*zona*(.03+.5*plasa+.6*cod.x);
  gl_FragColor=vec4(ceata(c,dep,raza),1.);
}`;

export function facStrada(nuanta, zgomot, oglinda) {
  const zona = new T.Vector4(), areOgl = { value: oglinda.pornita ? 1 : 0 }, g = new T.Group();
  const s = new T.Mesh(new T.PlaneGeometry(300, 600), nuanta(VARF_STRADA, FRAG_STRADA, { u: { uZona: { value: zona }, uOgl: { value: oglinda.rt.texture }, uOglMat: { value: oglinda.mat }, uZgomot: { value: zgomot }, uAreOgl: areOgl } }));
  s.rotation.x = -Math.PI / 2; s.position.set(0, SOL, -160); g.add(s); oglinda.ascunse.push(s);

  /* Mașinile care trec pe sus, pe două sensuri. */
  const N = telefon ? 16 : 26, geo = new T.BoxGeometry(1, 1, 1), loc = new Float32Array(N * 4), unitate = new T.Matrix4(), trafic = new T.InstancedMesh(geo, nuanta(/* glsl */`
attribute vec4 aLoc;uniform float uDrum;varying vec3 vLoc;varying float vSens,vDep;
void main(){vLoc=position;vSens=aLoc.w;bool vine=aLoc.w>0.;float z=aLoc.z+uDrum*(vine?1.:.35)+uTimp*(vine?26.:-4.);
  vec4 v=viewMatrix*vec4(position*vec3(1.7,.55,4.2)+vec3(aLoc.x,aLoc.y+sin(uTimp+aLoc.z)*.2,30.-mod(30.-z,460.)),1.);vDep=length(v.xyz);gl_Position=projectionMatrix*v;}`, /* glsl */`
varying vec3 vLoc;varying float vSens,vDep;
void main(){if(vDep>190.)discard;float lat=abs(vLoc.x);vec3 c=vec3(.006,.009,.008)+uCul*.02;
  if(vLoc.z>.49)c+=(vSens>0.?vec3(3.2,3.2,2.8):vec3(4.,.12,.06))*smoothstep(.2,.25,lat)*step(abs(vLoc.y),.2);
  if(vLoc.y<-.49)c+=uCul*(1.4*step(.36,lat)*step(lat,.44)+.04);
  gl_FragColor=vec4(c*exp(-vDep*.0035),1.);}`), N);
  for (let i = 0; i < N; i++) { const sens = Math.random() < .5 ? -1 : 1; loc.set([sens * sansa(9, 15), sansa(15, 24) + i % 3 * 3.5, -sansa(460), sens], i * 4); trafic.setMatrixAt(i, unitate); }
  geo.setAttribute('aLoc', new T.InstancedBufferAttribute(loc, 4)); trafic.frustumCulled = false; g.add(trafic);
  return { g, zona, faraOglinda() { areOgl.value = 0; } };
}
