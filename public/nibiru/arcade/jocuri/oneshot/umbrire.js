/* Lumina comună tuturor materialelor: soarele cu trei hărți de umbră, câtă boltă se vede din fiecare loc, felinarele și ceața.
   Se pune pe fiecare material în parte, ca să nu schimbe nimic în celelalte jocuri care folosesc aceeași bibliotecă. */
import { T } from '../../nucleu/lume3d.js';
const val = value => ({ value });
export const comun = { soareSpre: val(new T.Vector3(0, 1, 0)), soareCeata: val(new T.Color(0, 0, 0)), timp: val(0), noapte: val(0), ud: val(0), felinare: val(null), felinareTare: val(0), felinareIntins: val(270), bolta: val(null), boltaIntins: val(270), boltaJos: val(new T.Color(.4, .36, .31)) };

/* Locul din fragmentul standard unde stau luminile direcționale: îl înlocuiesc cu un singur soare, umbrit de toate hărțile. */
const LUMINI = (() => {
  const t = T.ShaderChunk.lights_fragment_begin, a = t.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), b = t.indexOf('#if ( NUM_RECT_AREA_LIGHTS'); if (a < 0 || b < a) throw new Error('lumini');
  return t.slice(0, a) + `#if NUM_DIR_LIGHTS > 0 && defined( RE_Direct )
  getDirectionalLightInfo( directionalLights[ 0 ], directLight );
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  if ( receiveShadow && dot( directLight.direction, geometryNormal ) > 0. ) directLight.color *= soareVazut();
  #endif
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
` + t.slice(b);
})();
const UMBRE = `#include <shadowmap_pars_fragment>
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
#define UMBRA(k) getShadow( directionalShadowMap[k], directionalLightShadows[k].shadowMapSize, 1., directionalLightShadows[k].shadowBias, directionalLightShadows[k].shadowRadius, vDirectionalShadowCoord[k] )
float soareVazut() {
  float lumina = 1., aproape = 0.;
  #if NUM_DIR_LIGHT_SHADOWS > 2
  vec3 loc = vDirectionalShadowCoord[2].xyz / vDirectionalShadowCoord[2].w; vec2 margine = abs( loc.xy - .5 );
  if ( loc.z > 0. && loc.z < 1. ) aproape = 1. - smoothstep( .43, .495, max( margine.x, margine.y ) );
  if ( aproape > 0. ) lumina = mix( 1., UMBRA(2), aproape );
  #endif
  if ( aproape < 1. ) lumina *= mix( UMBRA(0), 1., aproape );
  #if NUM_DIR_LIGHT_SHADOWS > 1
  if ( lumina > 0. ) lumina *= UMBRA(1);
  #endif
  return lumina;
}
#endif`;
const CEATA_V = '#ifdef USE_FOG\nvarying vec3 vDinOchi;\n#endif', CEATA_VF = '#ifdef USE_FOG\nvDinOchi = ( vec4( mvPosition.xyz, 0. ) * viewMatrix ).xyz;\n#endif';
const CEATA_F = `#ifdef USE_FOG
varying vec3 vDinOchi; uniform vec3 fogColor, soareSpre, soareCeata, boltaJos; uniform float fogDensity, felinareTare, felinareIntins, boltaIntins; uniform sampler2D felinare, bolta;
#endif`;
const BOLTA = `#include <aomap_fragment>
#if defined( USE_FOG ) && defined( STANDARD )
{ vec3 spre = inverseTransformDirection( normal, viewMatrix ), loc = cameraPosition + vDinOchi; loc += spre * vec3( 2.4, 1., 2.4 );
  vec4 trepte = texture2D( bolta, loc.xz / ( 2. * boltaIntins ) + .5 ); /* cât cer se vede la 1.5, 9, 19 și 33 m */
  float cer = mix( trepte.x, trepte.y, clamp( ( loc.y - 1.5 ) / 7.5, 0., 1. ) ); cer = mix( cer, trepte.z, clamp( ( loc.y - 9. ) / 10., 0., 1. ) ); cer = mix( cer, trepte.w, clamp( ( loc.y - 19. ) / 14., 0., 1. ) );
  cer = min( cer * 1.12, 1. ); reflectedLight.indirectDiffuse *= mix( boltaJos, vec3( 1. ), cer ); reflectedLight.indirectSpecular *= .3 + .7 * cer; }
#endif`;
const CEATA = `#ifdef USE_FOG
if ( felinareTare > .01 ) { vec3 loc = cameraPosition + vDinOchi; vec2 bec = texture2D( felinare, loc.xz / ( 2. * felinareIntins ) + .5 ).rg;
  gl_FragColor.rgb += diffuseColor.rgb * vec3( 1., .79, .55 ) * felinareTare * ( 1.5 * pow( bec.r, 3. ) * exp( -.2 * max( loc.y, 0. ) ) + .4 * bec.g * bec.g * step( 5., loc.y ) ); }
{ float drum = length( vDinOchi ), spreSoare = max( 0., dot( vDinOchi / max( drum, .001 ), soareSpre ) );
  gl_FragColor.rgb = mix( fogColor + soareCeata * ( .35 * pow( spreSoare, 3. ) + .65 * pow( spreSoare, 16. ) ), gl_FragColor.rgb, exp( -pow( drum * fogDensity, 1.35 ) ) ); }
#endif`;
const BUCATI = { vertexShader: { fog_pars_vertex: CEATA_V, fog_vertex: CEATA_VF }, fragmentShader: { fog_pars_fragment: CEATA_F, shadowmap_pars_fragment: UMBRE, lights_fragment_begin: LUMINI, aomap_fragment: BOLTA, fog_fragment: CEATA } };

/* Pune lumina comună pe un material și, peste ea, bucățile lui: { u: uniforme, v / f: { nume_fragment: text } }. Cheia îi spune plăcii video care materiale au același program. */
export function imbraca(mat, cheie, { u = {}, v = {}, f = {}, dupa } = {}) {
  mat.customProgramCacheKey = () => 'os-' + cheie;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, comun, u);
    for (const [fel, ale] of [['vertexShader', v], ['fragmentShader', f]]) { let t = s[fel]; for (const bucati of [ale, BUCATI[fel]]) for (const nume in bucati) t = t.replace(`#include <${nume}>`, () => bucati[nume]); s[fel] = t; }
    dupa?.(s);
  }; return mat;
}
/* Relieful texturilor: roșu și verde țin înclinarea, albastrul e folosit la altceva (geam, asprime). */
export const RELIEF = `#ifdef USE_NORMALMAP_TANGENTSPACE
{ vec2 panta = texture2D( normalMap, vNormalMapUv ).xy * 2. - 1.; normal = normalize( tbn * vec3( panta * normalScale, sqrt( max( 0., 1. - dot( panta, panta ) ) ) ) ); }
#endif`;
export const DREPT_IN_SUS = '#include <normal_fragment_begin>\nnormal = normalize( ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz );';
