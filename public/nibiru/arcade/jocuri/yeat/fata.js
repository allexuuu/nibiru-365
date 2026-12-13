/* Fața uriașă din cod: apare la capătul străzii, te privește, trage aer în piept și suflă fum spre locul în care ești.
   Imaginea m/fata.webp: r = lumina pielii, g = adâncimea, b = conturul. Altă față = alt fișier, același cod. */
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { spre, amesteca, tine, sansa, unul, telefon, TURA } from './nuante.js';

const LAT = 128 * 1280 / 1408, INALT = 128, GURA = [.492, .474];
const VARF = /* glsl */`
uniform sampler2D uFata;uniform float uFurie;varying vec2 vUv;
void main(){vUv=uv;vec3 p=position;p.z+=texture2D(uFata,uv).g*46.;p.y+=sin(uTimp*.8)*.4;
  float felie=floor(uv.y*34.),sare=step(.990-uFurie*.04,zar(felie+floor(uTimp*7.)*3.1));
  p.x+=sare*(zar(felie*2.3+floor(uTimp*9.))-.5)*9.*(.4+uFurie);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const FRAG = /* glsl */`
uniform sampler2D uFata;uniform float uArata,uOchi,uGura,uFurie;uniform vec2 uPrivire;varying vec2 vUv;
const vec2 STANG=vec2(.4297,.6406),DREPT=vec2(.5859,.6321),GURA=vec2(.492,.474);
float langaOchi(vec2 u,vec2 o){return 1.-smoothstep(.006,.030,length((u-o)*vec2(.75,1.65)));}
/* ochii se mișcă după mașină, gura se umflă când suflă */
vec2 muta(vec2 u){
  u-=uPrivire*vec2(.012,.006)*(langaOchi(u,STANG)+langaOchi(u,DREPT));
  vec2 d=u-GURA;return u-d*(1.-smoothstep(0.,.085,length(d*vec2(1.,1.5))))*.22*uGura;
}
vec2 panta(vec2 u,vec2 d1,vec2 d2){vec4 a=texture2D(uFata,u+d1)-texture2D(uFata,u-d1),b=texture2D(uFata,u+d2)-texture2D(uFata,u-d2);return vec2(a.g*9.,b.r*.55);}
void main(){
  vec2 u=muta(vUv);vec4 f=texture2D(uFata,u);if(f.b<.06)discard;
  vec2 grila=vec2(124.,136.),p=vUv*grila,loc=floor(p);float s=zar(loc),arata=smoothstep(s*.75,s*.75+.25,uArata);if(arata<.02)discard;
  float plin=f.r*(1.-max(uGura,0.)*(1.-smoothstep(.55,1.,length((vUv-GURA)*vec2(30.,62.)))));
  float lum=mix(texture2D(uFata,muta((loc+.5)/grila)).r,plin,.55);

  vec2 dx=panta(u,vec2(6./640.,0.),vec2(2.5/640.,0.)),dy=panta(u,vec2(0.,6./704.),vec2(0.,2.5/704.));
  vec3 n=normalize(vec3(-dx.x-dx.y,-dy.x-dy.y,1.));
  lum=clamp(lum*(.55+.75*max(dot(n,normalize(vec3(-.45,.5,.75))),0.)),0.,1.25);
  vec2 d=vUv-GURA;float rasuflare=exp(-dot(d,d)*60.)*max(dot(n,normalize(vec3(-d,.16))),0.);

  /* literele se îngroașă unde e lumină, ca punctele dintr-un ziar */
  float nr=floor(zar(loc+floor(uTimp*(.4+2.*s)+s*7.)*.17)*256.),m=intins(p),a=adanc(p,nr),prag=mix(.60,.25,pow(clamp(lum,0.,1.),.75)),w=clamp(m*1.3,.02,.4);
  float semn=mix(smoothstep(prag-w,prag+w,a),lum*.8,smoothstep(.55,1.3,m));vec2 cod=ploaie(p,3.2,uTimp);
  vec3 piele=mix(uCul,vec3(.75,1.,.86),.04+.36*smoothstep(.55,1.2,lum));
  vec3 c=uCul*.003+piele*(pow(lum,1.6)*.16+semn*pow(lum,1.25)*.82);
  c+=uCul*pow(1.-n.z,1.6)*(.10+.45*semn)*.55+mix(uCul,vec3(1.),.35)*rasuflare*max(1.1*uFurie-.4*uGura,0.)*(.35+semn);
  c+=uCul*cod.x*.12+vec3(.75)*cod.y*.30;
  vec2 o=uPrivire*vec2(.012,.006),e1=(vUv-STANG-o)*vec2(1.,1.1),e2=(vUv-DREPT-o)*vec2(1.,1.1);
  c+=mix(uCul,vec3(1.),.6)*(exp(-dot(e1,e1)*9000.)+exp(-dot(e2,e2)*9000.))*(.25+2.*uOchi);
  c=mix(c,vec3(c.g*1.15,c.g*.16,c.g*.10),uFurie*.75);
  c=mix(c,vec3(1.2),(1.-smoothstep(0.,.5,uArata))*semn*.5);
  float margine=smoothstep(0.,.30,vUv.y+zar(loc.x)*.10-.06)*smoothstep(0.,.05,vUv.x)*smoothstep(1.,.95,vUv.x);
  if(margine*arata<zar(loc+7.)*.6)discard;
  gl_FragColor=vec4(c,1.);
}`;

export function facFata(nuanta, imagine, { U, zona, fum, sunet, laText }) {
  const u = { uFata: { value: imagine }, uArata: { value: 1 }, uOchi: { value: 0 }, uPrivire: { value: new T.Vector2() }, uGura: { value: 0 }, uFurie: { value: 0 } }, g = new T.Group();
  const m = new T.Mesh(new T.PlaneGeometry(LAT, INALT, telefon ? 110 : 180, telefon ? 120 : 198), nuanta(VARF, FRAG, { side: T.DoubleSide, u })); m.position.y = INALT * .3; m.frustumCulled = false; g.add(m);
  g.position.set(0, -6, -235); g.scale.setScalar(2); g.visible = false;
  const gura = new T.Vector3((GURA[0] - .5) * LAT, (GURA[1] - .5) * INALT + INALT * .3, 34), loc = new T.Vector3(), centru = new T.Vector3();
  let faza = 'ascuns', t = 9, durata = 9, valuri = 0, tx = 0, ty = 0, fel = 'loc', sens = 1, jet = 0, atins = false, aparitii = 0;
  const trece = (f, s) => { faza = f; t = durata = s; };
  const punctGura = () => g.localToWorld(loc.copy(gura));

  /* Un pas din purtarea feței. j = jocul (poziția mașinii, distanța), dt = timpul jocului, real = timpul adevărat. */
  function vaneaza(j, dt, real) {
    const greu = tine(j.drum / 5000), inalt = j.lat < j.inalt; let arata = 1, furie = 0, ochi = .25, gur = 0;
    if (faza === 'ascuns') {
      arata = 0; zona.w = spre(zona.w, 0, 3, real);
      if (t <= 0 && j.joaca) { const p = unul([0, 0, -1, 1]); g.position.set(p * (inalt ? 24 : 66), p || !inalt ? -62 : -54, p ? -215 : -245); trece('apare', 1.7); if (aparitii++ < 2) laText.mare('El te vede', 'Ferește-te de fum'); }
    } else if (faza === 'apare') { arata = 1 - t / durata; if (t <= 0) trece('priveste', sansa(1.4, 3)); }
    else if (faza === 'priveste') { if (t <= 0) { trece('trage', 1.35); sunet.fa('inspira'); laText.avertisment('Trage aer în piept. Schimbă locul.'); tx = j.x; ty = j.y + 1; } }
    else if (faza === 'trage') {
      const k = 1 - t / durata; ochi = .3 + k; furie = k * .35; gur = -.4 * k; tx = spre(tx, j.x, 6, dt); ty = spre(ty, j.y + 1, 6, dt); zona.set(tx, 4, 0, k);
      if (t <= 0) { fel = greu < .15 ? 'loc' : unul(['loc', 'urmareste', 'matura']); sens = Math.random() < .5 ? 1 : -1; jet = 0; atins = false; trece('sufla', 1.15 + greu * .7); sunet.fa('sufla'); }
    } else if (faza === 'sufla') {
      ochi = 1; furie = .45; gur = 1; if (fel === 'urmareste') { tx = spre(tx, j.x, 1.5, dt); ty = spre(ty, j.y + 1, 1.5, dt); } else if (fel === 'matura') tx = sens * amesteca(-8, 8, 1 - t / durata);
      zona.set(tx, 4.2, 0, 1); punctGura(); for (jet += dt * (telefon ? 34 : 52); jet > 1; jet--) { const r = Math.sqrt(Math.random()) * (3.2 + greu * 1.5), a = sansa(TURA); fum.jet(loc, tx + Math.cos(a) * r, tine(ty + Math.sin(a) * r, .5, 9.5)); }
      if (t <= 0) { valuri++; laText.avertisment(''); trece('dupa', 2.8); }
    } else if (faza === 'dupa') { zona.w = spre(zona.w, 0, 1.6, dt); if (t <= 0) { if (!atins) j.scapatDeFum(); valuri < 3 && Math.random() < .35 + greu * .35 ? trece('priveste', sansa(.6, 1.4)) : trece('pleaca', 1.4); } }
    else if (faza === 'pleaca') { arata = t / durata; if (t <= 0) { valuri = 0; trece('ascuns', sansa(5, 9) * (1 - .45 * greu)); } }
    if (j.moare) { arata = 1; furie = .6; ochi = 1.2; if (faza === 'ascuns') { g.position.set(0, -54, -235); faza = 'priveste'; } t = 9; }
    return [arata, furie, ochi, gur];
  }
  return {
    g, trece, get faza() { return faza; }, get atins() { return atins; }, loveste() { atins = true; },
    runda() { valuri = 0; aparitii = 0; atins = false; trece('ascuns', 9); },
    pas(j, dt, real, ceas, cam) {
      t -= dt; let s;
      if (j.joaca || j.moare) s = vaneaza(j, dt, real);
      else {   // în meniu stă în spatele mașinii și scoate câte un norișor
        const inalt = j.lat < j.inalt, k = (245 + Math.abs(cam.z)) / Math.max(4, Math.abs(cam.z)); g.position.set(cam.x - cam.x * k + (inalt ? 0 : 104), inalt ? -52 : -60, -245); s = [1, 0, .45 + .2 * Math.sin(ceas * 1.3), 0];
        if (Math.random() < real * 2.2) fum.norisor(punctGura());
      }
      const [arata, furie, ochi, gur] = s, m = j.masina; u.uArata.value = spre(u.uArata.value, arata, 7, real); g.visible = u.uArata.value > .02; u.uOchi.value = spre(u.uOchi.value, ochi, 4, real); u.uFurie.value = spre(u.uFurie.value, furie, 3, real); u.uGura.value = spre(u.uGura.value, gur, 6, real);
      const p = u.uPrivire.value; p.set(spre(p.x, tine((m.x - g.position.x) / 56, -1, 1), 4, real), spre(p.y, tine((m.y - 8) / 40, -1, 1), 4, real));
      g.rotation.set(.04 + Math.sin(ceas * .6) * .02, spre(g.rotation.y, Math.atan2(m.x * 2.2 - g.position.x, -g.position.z) * .85, 3, real), Math.sin(ceas * .43) * .025);
    },
    /* Locul feței pe ecran: clădirile din dreptul ei devin străvezii. */
    gol(cam, L, H) {
      centru.set(0, .1 * INALT + 38, 30).applyMatrix4(g.matrixWorld).project(cam); const d = Math.abs(g.position.z) + cam.position.z;
      U.uGol.value.set((centru.x * .5 + .5) * L / H, centru.y * .5 + .5, 88 / (2 * d * Math.tan(cam.fov * Math.PI / 360)), g.visible ? u.uArata.value : 0);
    },
  };
}
