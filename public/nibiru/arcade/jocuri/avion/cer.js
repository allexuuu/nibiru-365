/* Cerul: panorame pe patru ore ale zilei, marea de nori de dedesubt și norii pe lângă care treci. Totul din poze; aici e doar mișcarea. */
import { AER } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { sansa, spre, tine, telefon, poza } from './nuante.js';
import { SECTOARE } from './date.js';

export const CERURI = ['cer-zi.webp', 'cer-apus.webp', 'cer-roz.webp', 'cer-noapte.webp'], JOS_NORI = -19;
/* Panorama acoperă 180°; pe cealaltă jumătate e oglindită, deci nu are cusătură. */
const PE_CER = /* glsl */`
vec3 pecer(sampler2D p,vec3 d){return texture2D(p,vec2(.5+atan(d.x,-d.z)/3.14159265,clamp(.5+asin(clamp(d.y,-1.,1.))/1.5707963,.02,.98))).rgb;}`;
const VARF_CER = 'varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}';
const FRAG_CER = PE_CER + 'varying vec3 vDir;uniform sampler2D uCerA,uCerB;uniform float uTrece;void main(){vec3 d=normalize(vDir);gl_FragColor=vec4(mix(pecer(uCerA,d),pecer(uCerB,d),uTrece),1.);}';

export async function facCer(nuanta, U, r, scena) {
  const [ceruri, atlas, covor] = await Promise.all([Promise.all(CERURI.map(n => poza(n))), poza('nori.webp'), poza('covor.webp', { repeta: T.MirroredRepeatWrapping })]);
  for (const c of ceruri) { c.wrapS = T.MirroredRepeatWrapping; c.generateMipmaps = false; c.minFilter = T.LinearFilter; }
  const g = new T.Group(), uc = { uCerA: { value: ceruri[0] }, uCerB: { value: ceruri[0] }, uTrece: { value: 0 } }, bolta = new T.SphereGeometry(600, 64, 40);
  const cer = new T.Mesh(bolta, nuanta(VARF_CER, FRAG_CER, { depthWrite: false, depthTest: false, side: T.BackSide, u: uc })); cer.renderOrder = -10; cer.frustumCulled = false; g.add(cer);

  /* Lumina care cade pe avion și pe obstacole vine din aceeași poză de cer. */
  const pm = new T.PMREMGenerator(r), studio = new T.Scene(), us = { uCerA: { value: null }, uCerB: { value: null }, uTrece: { value: 0 } }, boltaStudio = new T.Mesh(new T.SphereGeometry(50, 48, 32), nuanta(VARF_CER.replace('position+cameraPosition', 'position'), FRAG_CER, { side: T.BackSide, u: us })); studio.add(boltaStudio);
  const medii = ceruri.map(c => { us.uCerA.value = us.uCerB.value = c; return pm.fromScene(studio, .01).texture; }); pm.dispose(); boltaStudio.geometry.dispose(); boltaStudio.material.dispose(); scena.environment = medii[0];

  /* Covorul de nori văzut de sus. Spre zare se pierde în panoramă. */
  const fund = new T.Mesh(new T.PlaneGeometry(1400, 620).rotateX(-Math.PI / 2).translate(0, JOS_NORI - 9, -270), nuanta('varying vec3 vLoc;varying float vDep;void main(){vec4 w=modelMatrix*vec4(position,1.);vLoc=w.xyz;vec4 v=viewMatrix*w;vDep=-v.z;gl_Position=projectionMatrix*v;}', /* glsl */`
varying vec3 vLoc;varying float vDep;uniform sampler2D uCovor;
void main(){vec2 p=vec2(vLoc.x,-vLoc.z+uDrum*.55);vec3 a=texture2D(uCovor,p/210.).rgb,b=texture2D(uCovor,p.yx/330.+.37).rgb;
  float la=dot(a,vec3(.3,.5,.2)),lb=dot(b,vec3(.3,.5,.2)),l=max(la,lb*.92);vec3 c=mix(uUmbrit*.62,norul(l,vDep),smoothstep(.03,.42,l));
  gl_FragColor=vec4(mix(c,uZareCul,smoothstep(150.,420.,vDep)*.6),1.-smoothstep(230.,470.,vDep));}`, { ...AER, u: { uCovor: { value: covor } } })); fund.renderOrder = -8; fund.frustumCulled = false; g.add(fund);

  /* Norii: o listă ținută în ordinea adâncimii, ca să se deseneze de la spate spre față. */
  const N = telefon ? 110 : 210, LUNG = 460, FATA = 26, plan = new T.PlaneGeometry(1, 1), aCe = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3).setUsage(T.DynamicDrawUsage); plan.setAttribute('aCe', aCe);
  const matNori = nuanta('attribute vec3 aCe;varying vec2 vUv;varying float vDep,vTare;void main(){vec2 u=vec2(aCe.y>.5?1.-uv.x:uv.x,uv.y);vUv=vec2((u.x+mod(aCe.x,2.))*.5,(u.y+floor(aCe.x*.5))*.5);vTare=aCe.z;vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);vDep=-v.z;gl_Position=projectionMatrix*v;}', /* glsl */`
varying vec2 vUv;varying float vDep,vTare;uniform sampler2D uNori;
void main(){vec4 n=texture2D(uNori,vUv);float a=n.a*vTare*smoothstep(5.,34.,vDep)*(1.-smoothstep(330.,430.,vDep));if(a<.004)discard;gl_FragColor=vec4(norul(n.r,vDep),a);}`, { ...AER, u: { uNori: { value: atlas } } });
  const nori = new T.InstancedMesh(plan, matNori, N); nori.frustumCulled = false; nori.renderOrder = -6; g.add(nori);
  const L = Array.from({ length: N }, (_, i) => {
    const z = (i + sansa(.8)) / N * LUNG, turn = i % 9 === 0, lat = turn ? sansa(60, 190) * (i % 2 ? 1 : -1) : sansa(-150, 150), s = turn ? sansa(60, 105) : sansa(24, 52);
    return { z, x: lat, y: turn ? JOS_NORI + s * .2 : JOS_NORI - sansa(5) + s * .1, s, fel: i % 4, inv: Math.random() < .5 ? 1 : 0, a: turn ? .95 : sansa(.8, 1) };
  });
  /* Fuioare care trec pe lângă aripi: ele dau senzația de viteză. */
  const F = telefon ? 8 : 14, planF = new T.PlaneGeometry(1, 1), aF = new T.InstancedBufferAttribute(new Float32Array(F * 3), 3).setUsage(T.DynamicDrawUsage); planF.setAttribute('aCe', aF);
  const fuioare = new T.InstancedMesh(planF, matNori, F); fuioare.frustumCulled = false; fuioare.renderOrder = 5; g.add(fuioare);
  const W = Array.from({ length: F }, (_, i) => ({ z: -sansa(260), noua: true })), alege = w => { const p = Math.random() < .5 ? -1 : 1; w.x = p * sansa(13, 34); w.y = sansa(-7, 17); w.s = sansa(9, 20); w.fel = Math.random() * 4 | 0; w.a = sansa(.18, .42); }; W.forEach(alege);
  const m = new T.Matrix4(), p = new T.Vector3(), q = new T.Quaternion(), s3 = new T.Vector3(); let acum = 0;

  function culori(i, k) { const S = SECTOARE[i]; U.uLuminat.value.lerp(C.set(S.luminat), k); U.uUmbrit.value.lerp(C.set(S.umbrit), k); U.uZareCul.value.lerp(C.set(S.zare), k); }
  const C = new T.Color(); culori(0, 1);
  return {
    g, atlas, get acum() { return acum; }, get medii() { return medii; },
    /* Schimbă ora zilei; la k = 1, pe loc. */
    trece(i, peLoc) { if (i === acum && !peLoc) return; acum = i; const c = ceruri[SECTOARE[i].cer]; if (uc.uTrece.value > .5 || peLoc) { uc.uCerA.value = uc.uCerB.value; } uc.uCerB.value = c; uc.uTrece.value = 0; if (peLoc) { uc.uCerA.value = c; culori(i, 1); } scena.environment = medii[SECTOARE[i].cer]; },
    pas(dt, real, drum, viteza) {
      uc.uTrece.value = tine(uc.uTrece.value + real / 4); culori(acum, 1 - Math.exp(-real * .9));
      const d = drum * .55 % LUNG; let prim = 0; for (let i = 0; i < N; i++) { if (FATA - LUNG + (L[i].z + d) % LUNG < FATA - LUNG + (L[prim].z + d) % LUNG) prim = i; }
      for (let k = 0; k < N; k++) { const n = L[(prim + k) % N], z = FATA - LUNG + (n.z + d) % LUNG; nori.setMatrixAt(k, m.compose(p.set(n.x, n.y, z), q, s3.set(n.s, n.s * .7, 1))); aCe.setXYZ(k, n.fel, n.inv, n.a); }
      nori.instanceMatrix.needsUpdate = aCe.needsUpdate = true;
      W.forEach((w, i) => { w.z += viteza * dt * 1.25; if (w.z > 12) { w.z = -sansa(200, 280); alege(w); } fuioare.setMatrixAt(i, m.compose(p.set(w.x, w.y, w.z), q, s3.set(w.s, w.s * .6, 1))); aF.setXYZ(i, w.fel, i % 2, w.a); }); fuioare.instanceMatrix.needsUpdate = aF.needsUpdate = true;
    },
    opreste() { for (const t of [...medii, ...ceruri]) t.dispose(); },
  };
}
