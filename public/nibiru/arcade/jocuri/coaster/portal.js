/* Portalurile de la capătul fiecărei lumi (o fereastră spre lumea următoare) și tunelul de lumină dintre ele. */
import { zar, varf } from '../../nucleu/gl.js';
import { centrat, panzaGoala } from '../../nucleu/pete2d.js';
import { T } from '../../nucleu/lume3d.js';

export function portal(date, fereastra, raza, ceas) {
  const g = new T.Group(), culoare = new T.Color(...date.portal), geam = new T.Mesh(new T.CircleGeometry(raza, 64), new T.ShaderMaterial({
    side: T.DoubleSide, uniforms: { poza: { value: fereastra }, ceas, culoare: { value: culoare } },
    vertexShader: varf({ duce: { 'vec2 q': 'uv * 2. - 1.', 'float departe': '-ochi.z' } }),
    fragmentShader: `varying vec2 q; varying float departe; uniform sampler2D poza; uniform float ceas; uniform vec3 culoare;
      void main(){ float r = length(q), val = .012 * pow(r, 5.) * sin(atan(q.y, q.x) * 4. + ceas * 3. - r * 14.), rama = smoothstep(.8, 1., r);
        vec3 c = texture2D(poza, .5 + q * (.4 + .05 * smoothstep(60., 0., departe)) + normalize(q + 1e-4) * val).rgb; gl_FragColor = vec4(mix(c * 1.25 + c * c * .5, culoare * 2.6, rama * rama), 1.); }`,
  }));
  const lumina = new T.Mesh(new T.TorusGeometry(raza, raza * .05, 14, 90), new T.MeshBasicMaterial({ color: culoare.clone().multiplyScalar(3.2) })), rama = new T.Mesh(new T.TorusGeometry(raza * 1.12, raza * .07, 14, 90), new T.MeshStandardMaterial({ color: 0x2a2530, metalness: 1, roughness: .25 }));
  const c = panzaGoala(768, 160); const x = c.getContext('2d'); x.font = '800 92px Unbounded, sans-serif'; centrat(x); x.fillStyle = '#fff'; x.fillText(date.nume, 384, 84);
  const scris = new T.CanvasTexture(c); scris.colorSpace = T.SRGBColorSpace;
  const nume = new T.Mesh(new T.PlaneGeometry(raza * 2.3, raza * .48), new T.MeshBasicMaterial({ map: scris, transparent: true, color: culoare.clone().multiplyScalar(1.2).addScalar(.9), fog: false })); nume.position.y = raza * 1.55;
  g.add(geam, lumina, rama, nume); g.userData.sters = () => scris.dispose(); return g;
}

/* Saltul: un tub lung de dungi care aleargă, în culorile lumii din care pleci. */
export function tunelSalt() {
  const u = { ceas: { value: 0 }, ritm: { value: 0 }, una: { value: new T.Color(1, .5, .1) }, doua: { value: new T.Color(1, .1, .5) } };
  const el = new T.Mesh(new T.CylinderGeometry(26, 26, 1400, 48, 1, true).rotateX(Math.PI / 2), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms: u, vertexShader: varf({ duce: { 'vec2 u': 'uv', 'float departe': '-ochi.z' } }),
    fragmentShader: `varying vec2 u; varying float departe; uniform float ceas, ritm; uniform vec3 una, doua;
      ${zar('zar', 127.1, 311.7, 43758.5)}
      void main(){ vec3 c = vec3(.01, .004, .02);
        for (int i = 0; i < 3; i++) { float k = float(i), felii = 70. + k * 60.; vec2 loc = vec2(floor(u.x * felii), 0.); float s = zar(loc + k * 7.);
          float cap = fract(u.y * (5. + k * 3.) + s * 9. + ceas * (1.3 + s * 2.)), dunga = pow(cap, 14.) * step(.45, s) * smoothstep(.5, .1, abs(fract(u.x * felii) - .5)); c += mix(una, doua, zar(loc + 3.3 + k)) * dunga * (2.2 + ritm * 2.); }
        float val = .5 + .5 * sin(u.x * 25.13 + u.y * 30. + ceas * 5.); c += mix(doua, una, val) * .08 + mix(una, vec3(1.), .6) * smoothstep(250., 760., departe) * 2.; gl_FragColor = vec4(c, 1.); }`,
  }));
  el.renderOrder = -1; el.frustumCulled = false; return { el, u };
}
