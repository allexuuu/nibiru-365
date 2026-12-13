/* Zgomotul din care sunt făcute norii planetei, nebuloasa și pânza costumului (formula obișnuită, în 3D). */
export const ZGOMOT = `
float samanta(vec3 p) { p = 17. * fract(.3183 * p + .1); return fract((p.x + p.y + p.z) * p.x * p.y * p.z); }
float zgomot(vec3 p) {
  vec3 a = floor(p), t = p - a; t *= t * (3. - 2. * t); vec2 o = vec2(0., 1.);
  vec4 jos = vec4(samanta(a), samanta(a + o.yxx), samanta(a + o.xyx), samanta(a + o.yyx)), sus = vec4(samanta(a + o.xxy), samanta(a + o.yxy), samanta(a + o.xyy), samanta(a + o.yyy));
  jos = mix(jos, sus, t.z); jos.xy = mix(jos.xz, jos.yw, t.x); return mix(jos.x, jos.y, t.y); }
float nori(vec3 p) { float s = 0.; vec4 f = vec4(1., 2.1, 4.3, 9.), k = vec4(.5, .27, .14, .07); for (int i = 0; i < 4; i++) s += k[i] * zgomot(p * f[i]); return s; }`;
