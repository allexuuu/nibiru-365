/* Cerul cu nori și faruri, ploaia adevărată și perdelele de litere care cad între clădiri. */
import { LUMINA, AER_DUBLU } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { sansa, telefon } from './nuante.js';

const FRAG_CER = /* glsl */`
varying vec3 vDir;uniform sampler2D uZgomot;
float panza(vec2 p){return texture2D(uZgomot,p).b*.55+texture2D(uZgomot,p*2.3+.3).b*.28+texture2D(uZgomot,p*5.1+.7).a*.17;}
void main(){
  vec3 d=normalize(vDir);float sus=max(d.y,0.),unghi=atan(d.x,-d.z);vec3 fund=cerul(d),c=fund;
  if(d.y>0.){
    vec2 q=d.xz/(d.y+.16)*.16+vec2(0.,uTimp*.004);float a=panza(q),b=panza(q*1.7+vec2(uTimp*.006,.4)),nor=smoothstep(.42,.70,a);
    float clipa=floor(uTimp*3.),fulger=step(.985,zar(clipa))*step(.4,zar(floor(uTimp*24.)))*smoothstep(.45,.75,panza(q*.6+zar(clipa)));
    vec3 luminat=uCul*((.012+.085*exp(-sus*3.2))*(.35+1.3*b)+smoothstep(.42,.5,a)*(1.-smoothstep(.5,.72,b))*.07)+fund*.6;
    c=mix(c,luminat,nor*smoothstep(.02,.2,d.y))+(uCul*.5+.35)*fulger*nor*.5;
  }
  vec2 mic=ploaie(vec2(unghi*64.,d.y*62.),8.,uTimp),mare=ploaie(vec2(unghi*27.+9.,d.y*25.),6.,uTimp);
  c+=(uCul*(mic.x*.22+mare.x*.20)+mix(uCul,vec3(1.),.6)*(mic.y*.30+mare.y*.40))*exp(-sus*1.9)*smoothstep(-.02,.06,d.y);
  for(float i=0.;i<4.;i++){
    float a=-.9+.6*i+sin(uTimp*.22+i*2.1)*.28,x=unghi-a*(.6+d.y*.5);
    c+=uCul*.06*exp(-abs(x)*(26.-18.*min(sus,1.)))*smoothstep(0.,.08,d.y)*exp(-sus*2.6);
  }
  gl_FragColor=vec4(c,1.);
}`;

export function facCer(nuanta, zgomot, oglinda) {
  const g = new T.Group(), cer = new T.Mesh(new T.SphereGeometry(600, 48, 32), nuanta('varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}', FRAG_CER, { depthWrite: false, side: T.BackSide, u: { uZgomot: { value: zgomot } } }));
  cer.renderOrder = -10; cer.frustumCulled = false; g.add(cer);

  /* Ploaia: linii scurte care cad și vin spre cameră. */
  const N = telefon ? 240 : 700, poz = new Float32Array(N * 6), capat = new Float32Array(N * 2), geo = new T.BufferGeometry();
  for (let i = 0; i < N; i++) { const x = sansa(-26, 26), y = sansa(30), z = -sansa(80); poz.set([x, y, z, x, y, z], i * 6); capat[i * 2 + 1] = 1; }
  geo.setAttribute('position', new T.BufferAttribute(poz, 3)); geo.setAttribute('aCapat', new T.BufferAttribute(capat, 1));
  const ploaie = new T.LineSegments(geo, nuanta('attribute float aCapat;uniform float uDrum;varying float vTare;void main(){vec3 p=position;p.y=mod(p.y-uTimp*26.,30.)-2.2+aCapat*.75;p.z=10.-mod(10.-p.z-uDrum,80.)-aCapat*.9;vec4 v=viewMatrix*vec4(p,1.);vTare=smoothstep(2.,7.,-v.z)*smoothstep(62.,20.,-v.z);gl_Position=projectionMatrix*v;}', 'varying float vTare;void main(){gl_FragColor=vec4((uCul*.22+.10)*vTare,1.);}', { ...LUMINA }));
  ploaie.frustumCulled = false; ploaie.renderOrder = 4; g.add(ploaie); oglinda.ascunse.push(ploaie);

  /* Perdelele: fâșii înalte de cod, unele late și apropiate, altele subțiri. */
  const M = telefon ? 70 : 130, plan = new T.PlaneGeometry(1, 1), ce = new Float32Array(M * 3), m = new T.Matrix4(), perdele = new T.InstancedMesh(plan, nuanta(/* glsl */`
attribute vec3 aCe;uniform float uDrum;varying vec2 vUv;varying vec3 vCe;varying float vDep;
void main(){vUv=uv;vCe=aCe;vec4 w=instanceMatrix*vec4(position,1.);float z=instanceMatrix[3].z;w.z+=30.-mod(30.-z-uDrum,480.)-z;vec4 v=viewMatrix*w;vDep=-v.z;gl_Position=projectionMatrix*v;}`, /* glsl */`
varying vec2 vUv;varying vec3 vCe;varying float vDep;
void main(){vec2 cod=ploaie(vec2(vUv.x*.98+.01+floor(vCe.x*400.),vUv.y*vCe.y),7.,uTimp);
  float tare=smoothstep(0.,.1,vUv.y)*smoothstep(1.,.8,vUv.y)*(1.-smoothstep(200.,420.,vDep))*smoothstep(3.,16.,vDep)*vCe.z;
  gl_FragColor=vec4((uCul*cod.x*1.2+mix(uCul,vec3(1.),.8)*cod.y*1.6)*tare,1.);}`, { ...LUMINA, side: AER_DUBLU.side }), M);
  for (let i = 0; i < M; i++) {
    const lata = Math.random() < .16, l = lata ? sansa(1.6, 2.6) : sansa(.5, .95), n = lata ? 24 : 40, h = l * 1.15 * n, x = sansa(-70, 70);
    ce.set([Math.random(), n, lata ? .9 : .75], i * 3); perdele.setMatrixAt(i, m.makeScale(l, h, 1).setPosition(x, h / 2 + (Math.abs(x) < 15 ? 13 : -2), -sansa(480)));
  }
  plan.setAttribute('aCe', new T.InstancedBufferAttribute(ce, 3)); perdele.frustumCulled = false; perdele.renderOrder = 3; g.add(perdele); oglinda.ascunse.push(perdele);
  return g;
}
