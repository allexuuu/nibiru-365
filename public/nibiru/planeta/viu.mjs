// Planeta vie: aceeași rețetă din care au fost desenate imaginile din img/, mișcată pe placa video. Fără placă video rămâne imaginea.
const FEL = { benzi: 0, ocean: 1, lava: 2, cristal: 3, vartej: 4, cratere: 5, valuri: 6, puls: 7 };
const F = `precision highp float;uniform vec2 R;uniform vec3 A,B,C;uniform float K,I,S,T;
float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float f(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
vec2 v(vec3 p){vec3 i=floor(p),q=fract(p);float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 o=vec3(x,y,z);vec3 r=o+vec3(h(i+o+S),h(i+o+S+3.7),h(i+o+S+9.2))-q;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
mat2 r2(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
void main(){vec2 u=(gl_FragCoord.xy*2.-R)/min(R.x,R.y)*1.42;float d=dot(u,u),r=sqrt(d);vec3 L=normalize(vec3(-.62,.62,.62));vec4 o=vec4(0);
 vec3 N=vec3(u,sqrt(max(0.,1.-d)));vec3 em=vec3(0);
 float gl=exp(-max(0.,r-1.)*6.5)*smoothstep(1.42,1.05,r)*(.35+.65*clamp(dot(normalize(vec3(u,.2)),L)*.6+.55,0.,1.));
 if(d<1.){vec3 p=N;p.yz*=r2(.35);p.xy*=r2(-.32);p.xz*=r2(T+S);vec3 q=p*2.2+S;vec3 col;float b=0.;
  if(K<.5){float y=p.y*5.5+f(q*1.4)*1.5;float w=.5+.5*sin(y*2.2);col=mix(A,B,smoothstep(.2,.8,w));col=mix(col,C,smoothstep(.62,.95,f(vec3(p.y*9.,q.x*.7,S)))*.75);}
  else if(K<1.5){float e=f(q*1.15);col=mix(C*.75,A,smoothstep(.36,.5,e));col=mix(col,B,smoothstep(.5,.62,e));float cl=smoothstep(.52,.74,f(q*2.1+vec3(4.)));col=mix(col,vec3(1),cl*.78);b=e;}
  else if(K<2.5){vec2 w=v(p*2.6+f(q)*.6);float cr=1.-smoothstep(.0,.17,w.y-w.x);col=mix(C,A*.55,f(q*2.));em=mix(A,B,cr)*cr*1.35*(.65+.5*f(q*3.));}
  else if(K<3.5){vec2 w=v(p*3.4);float e=h(floor(p*3.4+w.x));col=mix(A,B,smoothstep(.15,.75,w.x));col=mix(col,C,smoothstep(.1,.0,w.y-w.x)*.85);N=normalize(N+.55*(vec3(h(vec3(floor(w.x*9.))),h(vec3(floor(w.y*11.))),.5)-.5));}
  else if(K<4.5){vec3 z=normalize(vec3(-.18+.12*sin(T),.12,1.));float l=acos(clamp(dot(N,z),-1.,1.));vec2 s=vec2(N.x-z.x,N.y-z.y);float sw=sin(l*9.-atan(s.y,s.x)*3.+T*2.+f(N*2.4+S)*3.2);col=mix(A,B,.5+.5*sw);col=mix(col,C,smoothstep(.30,.04,l)+.6*smoothstep(.72,1.,sw)*exp(-l*.9));col*=.8+.35*f(N*5.+S);}
  else if(K<5.5){vec2 w=v(p*2.7);float rim=smoothstep(.30,.36,w.x)*smoothstep(.46,.37,w.x);float bo=smoothstep(.34,.1,w.x);col=mix(A,B,f(q*2.6));col=mix(col,C,bo*.75);col=col*.82+rim*.2;}
  else if(K<6.5){float w=sin(p.y*16.+f(q*1.2)*9.+sin(p.x*3.)*1.5);col=mix(A,B,smoothstep(-.5,.8,w));col=mix(col,C,smoothstep(.82,1.,w));}
  else {float l=acos(clamp(dot(p,normalize(vec3(.35,.25,1.))),-1.,1.));float w=sin(l*15.+f(q)*1.6);col=mix(C,A,smoothstep(-.3,.6,w));em=B*smoothstep(.86,1.,w)*.95;}
  float df=dot(N,L),t=smoothstep(-.28,.95,df);vec3 H=normalize(L+vec3(0,0,1));float sp=pow(max(0.,dot(N,H)),38.)*(K>2.5&&K<3.5?.9:K>.5&&K<1.5?.4:.14);
  float fr=pow(1.-N.z,2.6);vec3 x=col*(.06+1.*t)+em*(.45+.55*t)+sp+mix(A,vec3(1),.35)*fr*(.12+.95*clamp(df+.25,0.,1.));
  float aa=smoothstep(1.,.985,r);o=vec4(x*aa,aa);}
 vec3 hc=mix(A,B,.35);o.rgb+=hc*gl*.42*(1.-o.a);o.a=max(o.a,gl*.42*(1.-o.a)+o.a);
 if(I>.5){float ti=.27;vec2 w=u*1.;w*=r2(-.38);vec2 e=vec2(w.x,w.y/ti);float q=length(e);float m=smoothstep(1.17,1.2,q)*smoothstep(1.4/.985,1.36,q*1.);m*=I>1.5?1.:1.;float de=.45+.55*n(vec3(q*34.,S,1.));float ra=m*de*.95;bool fata=w.y<0.;float um=(!fata)?1.:1.;if(!fata&&d<1.)ra=0.;vec3 rc=mix(B,C,n(vec3(q*18.,S,4.)))*(.55+.6*clamp(.5-w.x*.45,0.,1.))*1.15;o.rgb=mix(o.rgb,rc,ra);o.a=max(o.a,ra);}
 gl_FragColor=vec4(min(o.rgb,vec3(1)),clamp(o.a,0.,1.));}`;
const rgb = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255);
/* { deseneaza(rotire), schimba(p), opreste() } sau null. p = { c: [3 culori], fel, inel, s } */
export function viu(canvas, p, px) {
  canvas.width = canvas.height = px; const g = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' }); if (!g) return null;
  const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); return x; }, P = g.createProgram();
  g.attachShader(P, sh(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}')); g.attachShader(P, sh(g.FRAGMENT_SHADER, F)); g.bindAttribLocation(P, 0, 'a'); g.linkProgram(P);
  if (!g.getProgramParameter(P, g.LINK_STATUS)) return null; g.useProgram(P);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const U = n => g.getUniformLocation(P, n), T = U('T'); g.viewport(0, 0, px, px); g.uniform2f(U('R'), px, px);
  const schimba = p => { ['A', 'B', 'C'].forEach((k, i) => g.uniform3fv(U(k), rgb(p.c[i]))); g.uniform1f(U('K'), FEL[p.fel] ?? 0); g.uniform1f(U('I'), p.inel ? 1 : 0); g.uniform1f(U('S'), p.s); }; schimba(p);   // altă planetă, același canvas: teancul de oameni nu pornește placa video la fiecare cartonaș
  return {
    schimba,
    deseneaza(rot) { if (g.isContextLost()) return false; g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.uniform1f(T, rot); g.drawArrays(g.TRIANGLES, 0, 3); return true; },
    opreste() { g.getExtension('WEBGL_lose_context')?.loseContext(); }
  };
}
