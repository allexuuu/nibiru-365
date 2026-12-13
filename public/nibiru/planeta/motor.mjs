// Motorul final. Fără dependențe; merge în browser și în Node.
import {AX,FE,Q,CAUT,ZI} from './date.mjs';
import {COR_ZI,COR_FE} from './corectii.mjs';
const sum=a=>a.reduce((x,y)=>x+y,0), clip=x=>Math.max(0,Math.min(1,x)), nrm=v=>Math.sqrt(sum(v.map(x=>x*x)))||1;
const PZ=Object.fromEntries(Object.entries(ZI).map(([n,o])=>{const v=AX.map(a=>o[a]||0),k=nrm(v);return[n,v.map(x=>x/k)]}));
const CV=CAUT.map(o=>{const v=AX.map(a=>o[a]||0),k=nrm(v);return v.map(x=>x/k)});
const st=(q,cheie,camp)=>{const e=q.v.map(x=>x[camp][cheie]||0),m=sum(e)/e.length,s=sum(e.map(x=>(x-m)**2))/e.length;return q.muz?[2*m,2*s*.8]:[m,s]};
const SA=Q.map(q=>AX.map(a=>st(q,a,'ax'))), SF=Q.map(q=>FE.map((f)=>q.muz?[1,2]:st(q,f,'f')));
// r: 10 răspunsuri; 0–3, null = sărită; la întrebarea 7: [gen1,gen2] sau null. mici: suma întrebărilor zilei, ex. {L:.1}
export function profil(r,interese=[],mici={}){
 const x=AX.map(()=>0),vx=AX.map(()=>0),f=FE.map(()=>0),vf=FE.map(()=>0);let n=0;
 Q.forEach((q,i)=>{if(r[i]==null)return;n++;const al=q.muz?r[i]:[r[i]];
  AX.forEach((a,k)=>{x[k]+=sum(al.map(o=>q.v[o].ax[a]||0))-SA[i][k][0];vx[k]+=SA[i][k][1]});
  FE.forEach((p,k)=>{f[k]+=(q.muz?(al.includes(k)?3:0):q.v[al[0]].f[p]||0)-SF[i][k][0];vf[k]+=SF[i][k][1]})});
 const tr=Math.sqrt(n/10);
 const X=x.map((v,k)=>v/Math.sqrt(vx[k]||1)+(mici[AX[k]]||0)),F=f.map((v,k)=>v/Math.sqrt(vf[k]||1));
 const l=nrm(X),ord=Object.keys(PZ).map(p=>[p,sum(PZ[p].map((c,k)=>c*X[k]))/l+COR_ZI[p]]).sort((a,b)=>b[1]-a[1]);
 const fo=FE.map((p,k)=>[p,F[k]+COR_FE[p]]).sort((a,b)=>b[1]-a[1]);
 return {n,x:X.map(v=>v*tr),f:F,gen:r[6]||[],int:interese,caut:r[9]??null,zi:ord[0][0],luna:ord[1][0],fest:fo[0][0]};
}
// ce pleacă în cod: doar cifre rotunjite la jumătate, niciodată lista de răspunsuri
export const rotunjit=p=>({...p,x:p.x.map(v=>Math.round(v*2)/2),f:p.f.map(v=>Math.round(v*2)/2)});
export const PONDERI={prieten:{fire:40,muzica:20,interese:20,cautati:20},echipaj:{ritm:30,muzica:25,grup:20,roluri:25},pereche:{cautati:35,fire:30,interese:20,muzica:15}};
export function potrivire(tip,a,b){
 const d=a.x.map((v,k)=>Math.abs(v-b.x[k])),S=d.map(v=>clip(1-v/2.7));
 const gc=a.gen.filter(g=>b.gen.includes(g)),ic=a.int.filter(g=>b.int.includes(g));
 const muzica=a.gen.length&&b.gen.length?[.15,.65,1][gc.length]:.5, interese=a.int.length&&b.int.length?[0,.4,.7,.9,1,1][ic.length]:.5;
 const ca=(p,o)=>p.caut==null?.5:clip((sum(CV[p.caut].map((c,k)=>c*o.x[k]))+1.3)/2.6);
 const c1=ca(a,b),c2=ca(b,a),cautati=tip=='pereche'?Math.sqrt(c1*c2):(c1+c2)/2;
 const cs=clip((sum(a.f.map((v,k)=>v*b.f[k]))/nrm(a.f)/nrm(b.f)+.6)/1.6);
 const ritm=.6*S[2]+.4*cs;
 const sem=.25*S[0]+.15*S[1]+.25*S[2]+.15*S[3]+.2*S[4];
 const dd=[d[0],d[1],d[2]].map(v=>clip(v/2.4)).sort((p,q)=>q-p);
 const completare=gc.length+ic.length>=2?.6*(dd[0]+dd[1])/2+.4*S[4]:0; // fără două lucruri în comun nu spunem „contrarii”
 const fire=Math.max(sem,.8*completare), roluri=clip((Math.max(a.x[1],b.x[1])+Math.max(a.x[4],b.x[4])+.2)/2.8);
 const part={fire,muzica,interese,cautati,ritm,grup:S[0],roluri},w=PONDERI[tip],puncte={};
 for(const k in w)puncte[k]=w[k]*part[k];
 const pr=Math.round(sum(Object.values(puncte)));
 let cat=null;
 if(pr>=50){ if(.8*completare>sem)cat='contrarii'; else if(ritm>=.68&&ritm>sem+.06)cat='energie'; else if(sem>=.5)cat='unda'; }
 return {procent:Math.min(97,pr),cat,puncte,gc,ic,sem,completare,ritm,c1,c2,roluri};
}
export const arata=n=>n<5?'fara procent':n<8?'mare/medie/mica':'procent';
