export const RETUR = .97;
/* Numere din generatorul sigur al browserului, nu Math.random. */
export const norocos = () => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 2 ** 32; };
/* P(plecare ≥ x) = 0,97 / x, deci oricând ai coborî, se întorc în medie 97%. */
export const punctPlecare = (u = norocos()) => Math.min(1000, Math.max(1, Math.floor(RETUR / (1 - u) * 100) / 100));
