/* Scânteile de la ciocniri și obiecte, plus liniile de viteză care trec pe lângă tine. */
import { LUMINA, varf } from '../../nucleu/gl.js';
import { T } from '../../nucleu/lume3d.js';
import { TUR } from './unelte.js';

export function scantei(cate = 900) {
  const g = new T.BufferGeometry(), loc = new Float32Array(cate * 3).fill(1e6), cul = new Float32Array(cate * 3), mar = new Float32Array(cate), vit = new Float32Array(cate * 3), baza = new Float32Array(cate * 3), viata = new Float32Array(cate); let urm = 0, vii = 0;
  const aL = new T.BufferAttribute(loc, 3), aC = new T.BufferAttribute(cul, 3), aM = new T.BufferAttribute(mar, 1); g.setAttribute('position', aL); g.setAttribute('color', aC); g.setAttribute('marime', aM);
  const inalt = { value: 900 }, el = new T.Points(g, new T.ShaderMaterial({ ...LUMINA, uniforms: { inalt },
    vertexShader: varf({ primeste: ['vec3 color', 'float marime'], reglaje: ['float inalt'], duce: { 'vec3 c': 'color' }, marime: 'min(90., marime * inalt / max(.5, -ochi.z))' }),
    fragmentShader: 'varying vec3 c; void main(){ float d = 1. - length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c * pow(max(0., d), 2.), 1.); }' })); el.frustumCulled = false; el.visible = false;
  return {
    el, inalt,
    /* arunca(din, câte, culoare, viteză, mărime, vântul trenului, cât trăiesc) */
    arunca(din, n, c, iute, marime, vant, trai = .7) {
      for (let k = 0; k < n; k++) {
        const i = urm, j = i * 3, u = Math.random() * TUR, y = Math.random() * 2 - 1, r = Math.sqrt(1 - y * y), f = iute * (.3 + Math.random()); urm = (urm + 1) % cate;
        loc[j] = din.x; loc[j + 1] = din.y; loc[j + 2] = din.z; vit[j] = Math.cos(u) * r * f + vant.x; vit[j + 1] = y * f + vant.y; vit[j + 2] = Math.sin(u) * r * f + vant.z;
        baza[j] = c.r * 3; baza[j + 1] = c.g * 3; baza[j + 2] = c.b * 3; viata[i] = trai * (.5 + Math.random() * .7); mar[i] = marime * (.4 + Math.random());
      } vii = 1; el.visible = true;
    },
    cadru(dt) {
      if (!vii) return; vii = 0;
      for (let i = 0; i < cate; i++) {
        if (viata[i] <= 0) continue; const j = i * 3; viata[i] -= dt; if (viata[i] <= 0) { loc[j] = 1e6; continue; } vii++;
        const k = Math.min(1, viata[i] * 2.5); for (let a = 0; a < 3; a++) { loc[j + a] += vit[j + a] * dt; cul[j + a] = baza[j + a] * k; } vit[j + 1] -= 6 * dt;
      } aL.needsUpdate = aC.needsUpdate = aM.needsUpdate = true; el.visible = vii > 0;
    },
  };
}

/* 420 de linii într-o cutie care se mută cu camera: ce iese prin spate intră prin față, socotit pe placa video. */
export function liniiViteza(cate = 420) {
  const loc = [], cap = []; for (let i = 0; i < cate; i++) { const p = [Math.random() * 80, Math.random() * 60, Math.random() * 80]; loc.push(...p, ...p); cap.push(0, 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(loc, 3)); g.setAttribute('cap', new T.Float32BufferAttribute(cap, 1));
  const u = { ochi: { value: new T.Vector3() }, viteza: { value: new T.Vector3() }, culoare: { value: new T.Color(1, .9, .8) }, tare: { value: 1 } };
  const el = new T.LineSegments(g, new T.ShaderMaterial({ ...LUMINA, uniforms: u,
    vertexShader: `attribute float cap; uniform vec3 ochi, viteza; varying float a; const vec3 CUTIE = vec3(80., 60., 80.);
      void main(){ vec3 d = mod(position - ochi, CUTIE) - CUTIE * .5; float l = length(d); a = smoothstep(40., 18., l) * smoothstep(4., 11., l) * (1. - cap); gl_Position = projectionMatrix * viewMatrix * vec4(ochi + d - viteza * .028 * cap, 1.); }`,
    fragmentShader: 'varying float a; uniform vec3 culoare; uniform float tare; void main(){ gl_FragColor = vec4(culoare * a * tare, 1.); }' })); el.frustumCulled = false;
  return { el, u };
}
