/* Imaginea finală: scena se desenează cu lumină reală (HDR), apoi vin umbra din colțuri, razele, strălucirile și culorile de film. */
import { zar } from '../../nucleu/gl.js';
import { T } from '../../nucleu/lume3d.js';
import { comun } from './umbrire.js';
const VARF = 'in vec3 position; in vec2 uv; out vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0., 1. ); }', CAP = 'precision highp float; in vec2 vUv; out vec4 iese;\n', TREPTE = 6, val = value => ({ value }), v2 = () => val(new T.Vector2()), v3 = (x = 0) => val(new T.Vector3(x, x, x));
const ADANC = 'uniform sampler2D adanc; uniform float aproape, departe; float metri( vec2 p ) { float d = textureLod( adanc, p, 0. ).r; return aproape * departe / ( departe - d * ( departe - aproape ) ); }\n', PRAF = 'float praf( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( .06711056, .00583715 ) ) ) ); }\n';

/* Formatul pe 11 biți cere jumătate din memorie; nu toate telefoanele îl știu la margini netezite, așa că îl încerc întâi pe o pânză de 8 pixeli. */
function stie11(r) {
  if (!r.extensions.has('EXT_color_buffer_float')) return false; const g = r.getContext(), f = g.createFramebuffer(), b = g.createRenderbuffer(); let da = false;
  g.bindFramebuffer(g.FRAMEBUFFER, f); g.bindRenderbuffer(g.RENDERBUFFER, b); g.renderbufferStorageMultisample(g.RENDERBUFFER, 2, g.R11F_G11F_B10F, 8, 8); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, b); da = g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE && g.getError() === g.NO_ERROR;
  g.deleteFramebuffer(f); g.deleteRenderbuffer(b); r.resetState(); return da;
}
export class Imagine {
  constructor(r, { probe, ocluzie, mic }) {
    Object.assign(this, { r, ocluzie, L: 4, H: 4 }); this.scena = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.foaie = new T.Mesh(new T.PlaneGeometry(2, 2)); this.foaie.frustumCulled = false; this.scena.add(this.foaie); this.materiale = [];
    const tinta = o => new T.WebGLRenderTarget(4, 4, { depthBuffer: false, ...o }); this.hdr = tinta({ type: T.HalfFloatType, samples: probe, depthBuffer: true, depthTexture: ocluzie ? new T.DepthTexture(4, 4, T.UnsignedIntType) : null });
    if (mic && stie11(r)) { this.hdr.texture.internalFormat = 'R11F_G11F_B10F'; this.hdr.texture.format = T.RGBFormat; }
    this.colturi = [tinta(), tinta()]; this.raze = tinta(); this.stralucire = Array.from({ length: TREPTE }, () => tinta({ type: T.HalfFloatType }));
    const m = (f, uniforms, extra) => { const x = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: VARF, fragmentShader: CAP + f, uniforms, depthTest: false, depthWrite: false, ...extra }); this.materiale.push(x); return x; };
    const deAdanc = () => ({ adanc: val(null), aproape: val(.1), departe: val(900) });
    this.mColturi = m(`${ADANC}${PRAF}uniform vec2 pixel, deschis;
vec3 loc( vec2 p ) { float z = metri( p ); return vec3( ( 2. * p - 1. ) * deschis * z, -z ); }
vec3 panta( vec3 p, vec2 pas ) { vec3 a = loc( vUv + pas ) - p, b = p - loc( vUv - pas ); return abs( a.z ) < abs( b.z ) ? a : b; }
void main() { if ( texture( adanc, vUv ).r > .99999 ) { iese = vec4( 1. ); return; }
vec3 p = loc( vUv ), n = normalize( cross( panta( p, vec2( pixel.x, 0. ) ), panta( p, vec2( 0., pixel.y ) ) ) ); const float RAZA = .9; const int CATE = ${mic ? 9 : 14};
float intins = clamp( -.5 * RAZA / ( p.z * deschis.y ), 3. * pixel.y, .16 ), rotit = 6.2832 * praf( gl_FragCoord.xy ), acoperit = 0.;
for ( int i = 0; i < CATE; i++ ) { float a = rotit + 2.39996 * float( i ), r = intins * ( float( i ) + .5 ) / float( CATE ); vec3 d = loc( vUv + r * vec2( cos( a ) * deschis.y / deschis.x, sin( a ) ) ) - p; float l = length( d ); acoperit += smoothstep( 1.6 * RAZA, .2 * RAZA, l ) * max( 0., dot( d / max( l, .0001 ), n ) - .08 ); }
iese = vec4( clamp( 1. - 2.1 * acoperit / float( CATE ), 0., 1. ) ); }`, { ...deAdanc(), pixel: v2(), deschis: v2() });
    this.mNetezit = m(`${ADANC}uniform sampler2D poza; uniform vec2 pixel;
void main() { float z = metri( vUv ), suma = 0., greu = 0.; for ( int i = 0; i < 16; i++ ) { vec2 p = vUv + pixel * ( vec2( i % 4, i / 4 ) - 1.5 ); float g = exp( -4. * abs( metri( p ) - z ) / ( .02 + .06 * z ) ); suma += g * texture( poza, p ).r; greu += g; } iese = vec4( greu > .001 ? suma / greu : 1. ); }`, { ...deAdanc(), poza: val(null), pixel: v2() });
    this.mRaze = m(`uniform sampler2D adanc; uniform vec2 soare; uniform float forma; ${PRAF}
void main() { vec2 d = soare - vUv; float l = length( d * vec2( forma, 1. ) ), suma = 0., greu = 0., decalat = praf( gl_FragCoord.xy ); d *= min( 1., .75 / max( l, .001 ) );
for ( int i = 0; i < 26; i++ ) { float f = ( float( i ) + decalat ) / 26., g = 1. - .55 * f; vec2 p = vUv + f * d; greu += g; if ( all( greaterThan( p, vec2( 0. ) ) ) && all( lessThan( p, vec2( 1. ) ) ) ) suma += g * step( .99999, textureLod( adanc, p, 0. ).r ); } iese = vec4( exp( -1.9 * l ) * suma / greu ); }`, { adanc: val(null), soare: v2(), forma: val(1) });
    this.mJos = m(`uniform sampler2D poza; uniform vec2 pixel; uniform float prima;
vec3 ia( float x, float y ) { vec3 c = max( vec3( 0. ), texture( poza, vUv + pixel * vec2( x, y ) ).rgb ); if ( prima < .5 ) return c; c = min( vec3( 14. ), c * smoothstep( .85, 2.4, max( c.g, max( c.r, c.b ) ) ) ); return c / ( 1. + .06 * ( c.r + c.g + c.b ) ); }
void main() { vec3 c = ia( 0., 0. ) / 8.; for ( float x = -1.; x < 2.; x += 2. ) for ( float y = -1.; y < 2.; y += 2. ) c += ia( x, y ) / 8. + ia( 2. * x, 2. * y ) / 32. + ( x * y > 0. ? ia( 2. * x, 0. ) : ia( 0., 2. * y ) ) / 16.; iese = vec4( c, 1. ); }`, { poza: val(null), pixel: v2(), prima: val(0) });
    this.mSus = m('uniform sampler2D poza; uniform vec2 pixel; void main() { vec3 c = vec3( 0. ); for ( int i = 0; i < 9; i++ ) { vec2 p = vec2( i % 3, i / 3 ) - 1.; c += ( 2. - abs( p.x ) ) * ( 2. - abs( p.y ) ) * texture( poza, vUv + pixel * p ).rgb; } iese = vec4( c * .059375, 1. ); }', { poza: val(null), pixel: v2() }, { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor });
    const u = this.u = { poza: val(this.hdr.texture), luminos: val(this.stralucire[0].texture), colturi: val(null), razele: val(null), peste: val(null), pesteTare: val(0), pixel: v2(), marime: v2(), timp: val(0), expunere: val(1), straluciri: val(.5), cuColturi: val(0), viteza: val(0), avant: val(0), lovit: val(0), stins: val(0), fulger: val(0), sirena: v2(), ochiPeste: val(0), benzi: val(0), saturatie: val(1), cald: v3(1), ridicat: v3(), albNegru: val(0), contrast: val(.3), razeTare: val(0), razeCuloare: v3() };
    this.mFinal = m(FINAL, u);
  }
  pixeli(L, H) { this.L = L = Math.max(4, L); this.H = H = Math.max(4, H); this.hdr.setSize(L, H); const parte = n => [Math.max(2, L / n | 0), Math.max(2, H / n | 0)]; for (const c of this.colturi) c.setSize(...parte(2)); this.raze.setSize(...parte(4)); this.stralucire.forEach((t, i) => t.setSize(...parte(2 << i))); this.u.pixel.value.set(1 / L, 1 / H); this.u.marime.value.set(L, H); }
  trece(m, unde) { this.foaie.material = m; this.r.setRenderTarget(unde); this.r.render(this.scena, this.cam); }
  /* Doar scena, în pânza HDR; folosit și la încălzire. */
  scenaIn(scena, cam) { const { r } = this; r.setRenderTarget(this.hdr); r.clear(); r.render(scena, cam); }
  deseneaza(scena, cam, unde = null) {
    const { r, u, L, H } = this; this.scenaIn(scena, cam); const curata = r.autoClear; r.autoClear = false; u.cuColturi.value = u.razeTare.value = 0;
    if (this.ocluzie) {
      const adanc = this.hdr.depthTexture, t = Math.tan(cam.fov * Math.PI / 360), [a, b] = this.colturi; for (const m of [this.mColturi, this.mNetezit]) { const x = m.uniforms; x.adanc.value = adanc; x.aproape.value = cam.near; x.departe.value = cam.far; }
      this.mColturi.uniforms.pixel.value.set(1 / L, 1 / H); this.mColturi.uniforms.deschis.value.set(t * cam.aspect, t); this.trece(this.mColturi, a); this.mNetezit.uniforms.poza.value = a.texture; this.mNetezit.uniforms.pixel.value.set(1 / a.width, 1 / a.height); this.trece(this.mNetezit, b); u.colturi.value = b.texture; u.cuColturi.value = 1;
      const s = comun.soareSpre.value, tare = Math.max(0, Math.min(1, (cam.getWorldDirection(this.spre ??= new T.Vector3()).dot(s) - .25) / .55)); if (tare > .01) { const p = this.spre.copy(s).multiplyScalar(500).add(cam.position).project(cam), x = this.mRaze.uniforms; x.adanc.value = adanc; x.soare.value.set(p.x / 2 + .5, p.y / 2 + .5); x.forma.value = cam.aspect; this.trece(this.mRaze, this.raze); u.razele.value = this.raze.texture; u.razeTare.value = tare; }
    }
    let din = this.hdr; const j = this.mJos.uniforms, s = this.mSus.uniforms; this.stralucire.forEach((t, i) => { j.poza.value = din.texture; j.pixel.value.set(1 / din.width, 1 / din.height); j.prima.value = i ? 0 : 1; this.trece(this.mJos, t); din = t; });
    for (let i = TREPTE - 1; i > 0; i--) { const t = this.stralucire[i]; s.poza.value = t.texture; s.pixel.value.set(1 / t.width, 1 / t.height); this.trece(this.mSus, this.stralucire[i - 1]); }
    this.trece(this.mFinal, unde); r.autoClear = curata;
  }
  opreste() { for (const t of [this.hdr, ...this.colturi, this.raze, ...this.stralucire]) { t.depthTexture?.dispose(); t.dispose(); } for (const m of this.materiale) m.dispose(); this.foaie.geometry.dispose(); }
}
/* Curba AgX (aceleași numere ca în standard), puțin mai contrastată și mai colorată. */
const FINAL = `uniform sampler2D poza, luminos, colturi, razele, peste; uniform vec2 pixel, marime, sirena; uniform vec3 cald, ridicat, razeCuloare; uniform float pesteTare, timp, expunere, straluciri, cuColturi, viteza, avant, lovit, stins, fulger, ochiPeste, benzi, saturatie, albNegru, contrast, razeTare;
const vec3 OCHI = vec3( .2126, .7152, .0722 );
const mat3 LA_2020 = mat3( .6274, .0691, .0164, .3293, .9195, .0880, .0433, .0113, .8956 ), DIN_2020 = mat3( 1.6605, -.1246, -.0182, -.5876, 1.1329, -.1006, -.0728, -.0083, 1.1187 );
const mat3 INTRA = mat3( .856627153, .137318973, .111898213, .095121241, .761241991, .076799419, .048251606, .101439036, .811302368 ), IESI = mat3( 1.127100582, -.141329763, -.141329763, -.110606643, 1.157823702, -.110606643, -.016493939, -.016493939, 1.251936407 );
vec3 film( vec3 c ) {
  c = clamp( ( log2( max( INTRA * ( LA_2020 * c ), 1e-10 ) ) + 12.47393 ) / 16.5, 0., 1. );
  c = ( ( ( ( ( 15.5 * c - 40.14 ) * c + 31.96 ) * c - 6.868 ) * c + .4298 ) * c + .1191 ) * c - .00232; c = pow( max( c, 0. ), vec3( 1.38 ) ); c = mix( vec3( dot( c, OCHI ) ), c, 1.26 );
  return clamp( DIN_2020 * pow( max( IESI * c, 0. ), vec3( 2.2 ) ), 0., 1. ); }
${zar('zgomot', 12.9898, 78.233)}
void main() {
  vec2 uv = vUv, c = vUv - .5; if ( ochiPeste > 0. ) { float r = c.x * c.x * ( marime.x * marime.x ) / ( marime.y * marime.y ) + c.y * c.y; uv = .5 + c * ( 1. + ochiPeste * ( .55 * r - .26 ) ); }
  float iute = .6 * viteza + avant; vec3 k = texture( poza, uv ).rgb;
  if ( iute > .02 ) { vec2 pas = .016 * iute * smoothstep( .12, .6, length( c ) ) * ( uv - .5 ); for ( float i = 1.; i < 6.; i++ ) k += textureLod( poza, uv - i * pas, 0. ).rgb; k /= 6.; }
  vec3 jur = .25 * ( texture( poza, uv + vec2( pixel.x, 0. ) ).rgb + texture( poza, uv - vec2( pixel.x, 0. ) ).rgb + texture( poza, uv + vec2( 0., pixel.y ) ).rgb + texture( poza, uv - vec2( 0., pixel.y ) ).rgb );
  k = max( vec3( 0. ), k + .55 * ( 1. + k ) * ( 1. - min( iute, 1. ) ) * clamp( k / ( 1. + k ) - jur / ( 1. + jur ), -.08, .08 ) );
  if ( cuColturi > .5 ) k *= .15 + .85 * texture( colturi, uv ).r; k += straluciri * texture( luminos, uv ).rgb; if ( razeTare > .01 ) k += razeTare * texture( razele, uv ).r * razeCuloare;
  k = pow( film( 1.5 * expunere * cald * k ), vec3( .4545454 ) );
  float l = dot( k, OCHI ); k = mix( vec3( l ), k, saturatie ); k = mix( k, k * k * ( 3. - 2. * k ), contrast ) + ridicat * ( 1. - l ) * ( 1. - l );
  if ( albNegru > 0. ) k = mix( k, mix( vec3( l ), k, smoothstep( .12, .4, k.r - max( k.g, k.b ) ) ), albNegru );
  k *= mix( .84, 1., smoothstep( 1.05, .28, length( c * vec2( 1., .92 ) ) ) );
  vec2 far = uv.x < .5 ? sirena : sirena.yx; k += .2 * smoothstep( .25, .75, 1.15 * abs( c.x ) + .4 * abs( c.y ) ) * ( far.x * vec3( 1., .05, .08 ) + far.y * vec3( .06, .16, 1. ) );
  k = mix( k, vec3( .8, .02, .04 ), lovit * smoothstep( .2, .8, length( c ) ) ) + .022 * ( zgomot( gl_FragCoord.xy + 91. * fract( timp ) ) - .5 );
  if ( benzi > 0. ) k *= step( benzi, min( uv.y, 1. - uv.y ) ); k = ( k + fulger ) * ( 1. - stins );
  if ( pesteTare > 0. ) { vec4 t = texture( peste, vUv ); k = mix( k, t.rgb / max( t.a, .001 ), t.a * pesteTare ); } iese = vec4( k, 1. ); }`;
