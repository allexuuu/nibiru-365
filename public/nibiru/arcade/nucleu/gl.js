/* Ce se repetă în materialele scrise de mână, la toate jocurile 3D. Cifrele sunt constantele three.js. */
const ADUNA = 2, AMBELE_FETE = 2;

/* aer: se vede prin el și nu ascunde nimic; lumina: aer care se adună peste ce e în spate */
export const AER = Object.freeze({ transparent: true, depthWrite: false });
export const AER_DUBLU = Object.freeze({ ...AER, side: AMBELE_FETE });
export const LUMINA = Object.freeze({ ...AER, blending: ADUNA });

/* un strat lipit de altul se trage puțin spre cameră, ca să nu pâlpâie */
export const lipit = pas => ({ polygonOffset: true, polygonOffsetFactor: -pas, polygonOffsetUnits: -pas });

/* Programul de vârfuri care doar trimite mai departe un punct: locul de pe poză (uv) sau locul din spațiu. */
const trimite = (fel, nume, sursa, loc) => `varying ${fel} ${nume};\nvoid main() {\n  ${nume} = ${sursa};\n  gl_Position = ${loc};\n}`;
const IN_LUME = 'projectionMatrix * (modelViewMatrix * vec4(position, 1.))';
export const pePanza = nume => trimite('vec2', nume, 'uv', 'vec4(position.xy, 0., 1.)');
export const peObiect = nume => trimite('vec2', nume, 'uv', IN_LUME);
export const peCer = nume => trimite('vec3', nume, 'position', IN_LUME);

/* Număr la întâmplare dintr-un punct, același la fiecare cadru: zar('nume', 127.1, 311.7) scrie funcția GLSL. */
const numar = x => Number.isInteger(x) ? x + '.' : String(x);
export const zar = (nume, a, b, marire = 43758.5453) => `float ${nume}(vec2 loc) {
  float urma = a_pe_b(loc);
  return urma - floor(urma);
}`.replace('a_pe_b(loc)', `sin(loc.x * ${numar(a)} + loc.y * ${numar(b)}) * ${numar(marire)}`);

/* Un triunghi cât două ecrane: acoperă imaginea fără cusătura dintre două jumătăți. */
export const TRIUNGHI = [[-1, -1], [3, -1], [-1, 3]].flatMap(([x, y]) => [x, y, 0]);

/* Placa video bună, unde telefonul sau laptopul are două. */
export const PLACA = Object.freeze({ powerPreference: 'high-performance' });

/* Un vârf trimis în afara ecranului: punctul nu se mai desenează. */
export const ASCUNS = 'gl_Position = vec4(vec3(2.), 1.);';

/* Programul de vârfuri, descris în loc să fie scris: ce primește fiecare punct, ce duce mai departe spre culoare și cât de mare e.
   În formule: lume = locul în scenă, ochi = locul față de cameră (în față z e negativ). */
export function varf({ primeste = [], reglaje = [], duce = {}, marime }) {
  const nume = Object.entries(duce);
  return [
    ...primeste.map(x => `attribute ${x};`), ...reglaje.map(x => `uniform ${x};`), ...nume.map(([x]) => `varying ${x};`),
    'void main() {', '  vec4 lume = modelMatrix * vec4(position, 1.), ochi = viewMatrix * lume;',
    ...nume.map(([x, formula]) => `  ${x.split(' ').at(-1)} = ${formula};`),
    marime ? `  gl_PointSize = ${marime};` : '', '  gl_Position = projectionMatrix * ochi;', '}',
  ].join('\n');
}
