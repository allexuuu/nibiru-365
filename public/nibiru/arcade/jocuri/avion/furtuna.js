/* Norul de furtună: vine drept spre locul în care ești. Te anunță, apoi îl ocolești. Înăuntru avionul se strică. */
import { AER } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { spre, lin, tine, sansa, telefon, linistit, poza } from './nuante.js';

export async function facFurtuna(nuanta, { sunet, laText }) {
  const tex = await poza('furtuna.webp'), N = telefon ? 12 : 20, plan = new T.PlaneGeometry(1, 1), g = new T.Group(), uF = { uFulger: { value: 0 }, uArata: { value: 0 }, uNor: { value: tex } };
  const aCe = new T.InstancedBufferAttribute(new Float32Array(N * 2), 2); plan.setAttribute('aCe', aCe);
  const im = new T.InstancedMesh(plan, nuanta('attribute vec2 aCe;varying vec2 vUv;varying float vNr,vDep;void main(){vUv=vec2(aCe.y>.5?1.-uv.x:uv.x,uv.y);vNr=aCe.x;vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);vDep=-v.z;gl_Position=projectionMatrix*v;}', /* glsl */`
varying vec2 vUv;varying float vNr,vDep;uniform sampler2D uNor;uniform float uFulger,uArata;
void main(){vec4 n=texture2D(uNor,vUv);float a=n.a*uArata*smoothstep(1.,9.,vDep)*.94;if(a<.004)discard;float l=dot(n.rgb,vec3(.3,.5,.2)),aprins=uFulger*step(.45,zar(vNr+floor(uTimp*9.)));
  vec3 c=mix(vec3(.045,.055,.085),vec3(.27,.31,.40),l*1.5)+mix(vec3(0.),uLuminat*.12,l);c+=vec3(.62,.72,1.35)*pow(l,1.6)*aprins*3.2;gl_FragColor=vec4(c,a);}`, { ...AER, u: uF }), N);
  im.frustumCulled = false; im.renderOrder = 4; g.add(im); g.visible = false;
  const m = new T.Matrix4(), L = Array.from({ length: N }, (_, i) => { const a = i * 2.4, r = Math.sqrt(i / N); return [Math.cos(a) * r * 4.2, Math.sin(a) * r * 2.9, -9 + i / N * 18, sansa(6.5, 10)]; }).sort((a, b) => a[2] - b[2]);
  L.forEach(([x, y, z, s], i) => { aCe.setXY(i, i * 3.7, i % 2); im.setMatrixAt(i, m.makeScale(s, s * .72, 1).setPosition(x, y, z)); });
  let faza = 'ascuns', t = 9, x = 0, y = 4, z = -260, atins = false, vazute = 0, clipa = 0;
  return {
    g, get faza() { return faza; }, get loc() { return { x, y, z }; },
    runda() { faza = 'ascuns'; t = 12; vazute = 0; g.visible = false; uF.uArata.value = 0; }, linisteste(s) { faza = 'ascuns'; t = s; g.visible = false; uF.uArata.value = 0; },
    /* Cât de adânc în nor e avionul: 0 = afară. */
    inauntru(j) { if (faza !== 'vine' || Math.abs(z) > 10) return 0; const d = Math.hypot((x - j.x) / 4.6, (y - j.y - 1) / 3.3); if (d >= 1) return 0; atins = true; return 1 - d; },
    pas(j, dt, real) {
      uF.uFulger.value = Math.max(0, uF.uFulger.value - real * 3.5); t -= dt;
      if (faza === 'ascuns') { if (t <= 0 && j.joaca) { faza = 'vine'; z = -300; x = j.x; y = j.y + 1; atins = false; g.visible = true; sunet.fa('tunet'); laText.avertisment('Furtună în față. Schimbă direcția.'); if (vazute++ < 1) laText.mare('Furtună', 'Ocolește norul negru'); } return; }
      const greu = tine(j.drum / 5000), iute = j.viteza * .9 + 14 + greu * 22; z += iute * dt; uF.uArata.value = spre(uF.uArata.value, 1, 2.4, real);
      if (z < -120) { x = spre(x, j.x, .9 + greu, dt); y = spre(y, j.y + 1, .9 + greu, dt); } else if (z > -30) laText.avertisment('');
      if ((clipa -= real) <= 0) { clipa = sansa(.25, 1.1); uF.uFulger.value = linistit ? .25 : 1; if (z > -150 && Math.random() < .5) sunet.fa('tunet'); }
      g.position.set(x, y, z); if (z > 22) { faza = 'ascuns'; t = sansa(9, 15) * (1 - .45 * greu); g.visible = false; uF.uArata.value = 0; laText.avertisment(''); if (!atins && j.joaca) j.scapatDeFurtuna(); }
    },
  };
}
