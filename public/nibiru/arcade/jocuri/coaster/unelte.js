/* Matematică mică folosită peste tot: limite, treceri line, numere la întâmplare care se pot repeta și un zgomot pentru teren. */
export const TUR = Math.PI * 2;
export const intre01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
export const strange = (x, jos, sus) => Math.min(sus, Math.max(jos, x));
export const amesteca = (a, b, k) => a + (b - a) * k;
/* 0 → 1 cu pornire și oprire lină */
export const lin = x => { const k = intre01(x); return k * k * (3 - 2 * k); };

/* Aceeași sămânță dă mereu aceeași pistă (generatorul public „mulberry32”). */
export function zaruri(samanta) {
  let s = samanta | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let x = Math.imul(s ^ (s >>> 15), s | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 2 ** 32;
  };
}

/* Zgomot de valori pe o rețea de 256, adunat pe mai multe octave. */
export function relief(samanta) {
  const zar = zaruri(samanta), inalt = new Float32Array(256), ordine = new Uint8Array(256);
  for (let i = 0; i < 256; i++) { inalt[i] = zar(); ordine[i] = i; }
  for (let i = 255; i > 0; i--) { const j = Math.floor(zar() * (i + 1)), t = ordine[i]; ordine[i] = ordine[j]; ordine[j] = t; }
  const nod = (x, z) => inalt[ordine[(ordine[x & 255] + z) & 255]];
  const unStrat = (x, z) => {
    const x0 = Math.floor(x), z0 = Math.floor(z), kx = lin(x - x0), kz = lin(z - z0);
    return amesteca(amesteca(nod(x0, z0), nod(x0 + 1, z0), kx), amesteca(nod(x0, z0 + 1), nod(x0 + 1, z0 + 1), kx), kz);
  };
  return (x, z, straturi = 4) => {
    let suma = 0;
    for (let k = 0, forta = .5; k < straturi; k++, forta /= 2) { suma += forta * unStrat(x, z); x = x * 2.03 + 7; z = z * 2.03 + 3; }
    return suma;
  };
}
