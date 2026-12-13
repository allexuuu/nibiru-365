/* Sunetele jocului: bandă ruptă, bandă lipită, ultimele secunde. */
import { nota, suflu } from '/nibiru/arcade/nucleu/sunet.js';
export function rupe() { suflu(.26, { vol: .5, frec: 900, spre: 5200, q: .9 }); suflu(.08, { vol: .4, frec: 3000, dupa: .24 }); nota(660, .16, { vol: .16, spre: 990, dupa: .26 }); }
export function lipeste() { suflu(.4, { vol: .3, frec: 2600, spre: 700, q: 1.2 }); }
export function tic() { nota(1150, .05, { tip: 'square', vol: .07 }); }
