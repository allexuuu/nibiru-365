/* Soarele și lumina împrăștiată de nori. Culoarea vine din etapa de zbor. */
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { SECTOARE } from './date.js';

export function facLumina(scena) {
  const soare = new T.DirectionalLight('#fff', 2.4), nori = new T.HemisphereLight('#bfd8ec', '#fff4e6', .55), c = new T.Color(); soare.position.set(-9, 15, 12); scena.add(soare, nori);
  return { soare, pas(i, k) { const S = SECTOARE[i]; soare.color.lerp(c.set(S.soare), k); soare.intensity += (S.tarie - soare.intensity) * k; nori.color.lerp(c.set(S.umbrit), k); nori.groundColor.lerp(c.set(S.luminat), k); scena.environmentIntensity += (S.mediu - scena.environmentIntensity) * k; } };
}
