/* Completări în materialele three.js. Codul lor e făcut din bucăți numite („common”, „begin_vertex”…);
   dupa() adaugă rânduri imediat sub o bucată, inainte() deasupra ei, inLoc() o schimbă cu totul. */
const semn = nume => `#include <${nume}>`;
const peBucati = (cod, adaosuri, lipeste) => Object.entries(adaosuri).reduce((text, [nume, rand]) => text.replace(semn(nume), () => lipeste(semn(nume), rand)), cod);

export const dupa = (cod, adaosuri) => peBucati(cod, adaosuri, (bucata, rand) => `${bucata}\n${rand}`);
export const inainte = (cod, adaosuri) => peBucati(cod, adaosuri, (bucata, rand) => `${rand}\n${bucata}`);
export const inLoc = (cod, adaosuri) => peBucati(cod, adaosuri, (_, rand) => rand);
