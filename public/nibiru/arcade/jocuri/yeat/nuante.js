/* Trusa comună de nuanțe (shadere): valorile împărțite de toate materialele și funcțiile GLSL pentru litere, ploaia de cod, cer și ceață. */
import { panzaGoala } from '../../nucleu/pete2d.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';

/* Funcțiile folosite de toate fragmentele. uLitere e o planșă de 16×16 litere, păstrate ca distanță până la margine. */
export const TRUSA = /* glsl */`
uniform sampler2D uLitere;
uniform float uTimp,uPuls;
uniform vec3 uCul;

float zar(float n){return fract(sin(n*127.1)*43758.5453);}
float zar(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}

float adanc(vec2 p,float nr){
  vec2 casuta=vec2(mod(nr,16.),15.-floor(nr/16.))+.07+fract(p)*.86;
  return textureGrad(uLitere,casuta/16.,dFdx(p)*.05375,dFdy(p)*.05375).r;
}
float intins(vec2 p){vec2 l=abs(dFdx(p))+abs(dFdy(p));return max(l.x,l.y);}
float litera(vec2 p,float nr){
  float a=adanc(p,nr),m=clamp(intins(p)*1.35,.012,.42);
  return smoothstep(.5-m,.5+m,a)+.34*a*a;
}
/* Ploaia de cod: x = lumina literei, y = capul alb al picăturii. Departe se topește într-o medie, ca să nu pâlpâie. */
vec2 ploaie(vec2 p,float iute,float t){
  vec2 loc=floor(p);
  float coloana=zar(loc.x+3.7),lung=mix(12.,34.,zar(loc.x+9.1)),sansa=zar(loc);
  float pas=floor(t*iute*(.4+coloana)*3.)/3.;
  float coada=fract((loc.y+pas)/lung+coloana*7.3);
  float m=intins(p);
  float nr=floor(zar(loc+floor(t*(.6+4.*sansa)+sansa*9.)*.173)*256.);
  float semn=mix(litera(p,nr),.30,smoothstep(.45,1.2,m));
  float lumina=mix(pow(1.-coada,2.2),.30,smoothstep(1.2,3.5,m));
  float cap=(1.-smoothstep(0.,1.6/lung,coada))*(1.-smoothstep(.7,1.9,m));
  return vec2(lumina,cap)*semn;
}
/* Lumina cerului pe direcția d. Ceața ia aceeași culoare, ca orașul să se topească în orizont. */
vec3 cerul(vec3 d){
  float sus=max(d.y,0.),fata=max(-d.z,0.),linie=abs(d.y);
  float zare=.004+.022*exp(-sus*6.)+.07*exp(-sus*9.)*pow(fata,6.)+.30*exp(-linie*22.)*pow(fata,60.);
  vec3 miez=mix(uCul,vec3(1.),.7)*.55*pow(fata,700.)*exp(-linie*30.);
  return uCul*zare+vec3(0.,.004,.006)+miez;
}
vec3 ceata(vec3 c,float d,vec3 dir){
  float k=max(1.-exp(-pow(d*.0036,1.7)),smoothstep(340.,425.,d));
  return mix(c,cerul(dir),k);
}
float colt(vec3 q){return fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453);}
float nori(vec3 p){
  vec3 q=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec4 a=vec4(colt(q),colt(q+vec3(0,1,0)),colt(q+vec3(0,0,1)),colt(q+vec3(0,1,1)));
  vec4 b=vec4(colt(q+vec3(1,0,0)),colt(q+vec3(1,1,0)),colt(q+vec3(1,0,1)),colt(q+vec3(1,1,1)));
  vec4 x=mix(a,b,f.x);vec2 y=mix(x.xz,x.yw,f.y);
  return mix(y.x,y.y,f.z);
}
`;

/* Valorile comune se fac din nou la fiecare deschidere a jocului. uGol = locul feței pe ecran (x, y, rază, cât se vede). */
export function facNuante(litere, culoare) {
  const U = {
    uLitere: { value: litere }, uTimp: { value: 0 }, uPuls: { value: 0 }, uCul: { value: new T.Color(culoare) }, uDrum: { value: 0 },
    uInfectie: { value: 0 }, uEnergie: { value: 0 }, uTare: { value: 0 }, uGol: { value: new T.Vector4() }, uPanza: { value: new T.Vector2(1, 1) }, uMasina: { value: new T.Vector3(0, 2, 0) },
  };
  const nuanta = (varf, frag, { u = {}, ...optiuni } = {}) => new T.ShaderMaterial({ uniforms: { ...U, ...u }, vertexShader: 'uniform float uTimp;\nfloat zar(float n){return fract(sin(n*127.1)*43758.5453);}\n' + varf, fragmentShader: TRUSA + frag, ...optiuni });
  return { U, nuanta };
}
/* Vârful simplu, pentru planuri și corpuri fără nimic special. */
export const VARF = 'varying vec2 vUv;varying vec3 vNor,vPoz;void main(){vUv=uv;vNor=normalMatrix*normal;vec4 v=modelViewMatrix*vec4(position,1.);vPoz=v.xyz;gl_Position=projectionMatrix*v;}';

/* Mici ajutoare de numere, folosite peste tot. */
export const TURA = Math.PI * 2;
export const tine = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const amesteca = (a, b, k) => a + (b - a) * k;
export const spre = (a, b, iute, dt) => a + (b - a) * (1 - Math.exp(-iute * dt));
export const lin = (a, b, x) => { const k = tine((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const sansa = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const unul = lista => lista[Math.random() * lista.length | 0];
export const telefon = matchMedia('(pointer:coarse)').matches;
export const linistit = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const panza = (l, i, desen) => { const c = panzaGoala(l, i); const g = c.getContext('2d'); desen(g, l, i); return c; };
export const textura = (c, { culoare = true, fin = 8 } = {}) => { const t = new T.CanvasTexture(c); if (culoare) t.colorSpace = T.SRGBColorSpace; t.anisotropy = fin; return t; };
export const LAT = '"Saira","Saira Extra Condensed","Arial Narrow",Impact,sans-serif';
