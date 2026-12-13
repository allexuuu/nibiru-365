/* Pozițiile corpului, în grade și direcții. brat / cot = încotro arată brațul și antebrațul stâng (dreptul e în oglindă, dacă nu scrie altceva la „D”);
   spate, gat, sold, genunchi, glezna, departat, umar în grade. */
const SUS = [.22, .95, -.02], PAS = { spate: 5, departat: 2 }, FATA = { sold: 30, genunchi: 10, glezna: 0, brat: [.2, -.93, -.3], cot: [.1, -.95, -.05] }, SPATE = { sold: -16, genunchi: 26, glezna: 0, brat: [.2, -.9, .35], cot: [.1, -.85, .5] };
const PLUTIT = { sold: 38, genunchi: 62, glezna: 20, departat: 16, brat: [.75, -.5, .42], cot: [.55, -.05, .83] };
export const POZITII = {
  /* cele din filmare: cum așteaptă, cum se ghemuiește cu mâinile pe genunchi */
  gata: { spate: 10, gat: 4, sold: 12, genunchi: 18, glezna: -8, departat: 6, brat: [.3, -.9, .3], cot: [.1, -.8, .6] },
  sellyGhem: { spate: 46, gat: 14, sold: 84, genunchi: 104, glezna: -34, departat: 9, brat: [.26, -.62, .74], cot: [.02, -.92, .38] },
  /* din clip: se aruncă drept în față, cu mâinile adunate deasupra capului și picioarele moi; la apă e întins ca o scândură */
  burtaZbor: { spate: -4, gat: -6, sold: 4, genunchi: 22, glezna: 42, departat: 12, umar: 24, brat: [.34, .84, .42], cot: [-.22, .93, .28], D: { sold: -4, genunchi: 40 } },
  burta: { spate: -15, gat: -24, sold: -7, genunchi: 34, glezna: 34, departat: 20, umar: 12, brat: [.72, .6, .34], cot: [-.2, .93, .3], D: { genunchi: 46 } },
  echer: { spate: 42, gat: 12, sold: 112, genunchi: 3, glezna: 50, umar: 14, brat: [.2, .42, .88], cot: [.08, .5, .86] },
  stea: { spate: -8, gat: -10, sold: -4, genunchi: 4, glezna: 30, departat: 36, brat: [.86, .5, 0], cot: [.84, .55, 0] },
  bomba: { spate: 34, gat: 14, sold: 124, genunchi: 138, glezna: 20, departat: 9, brat: [.4, -.4, .82], cot: [-.55, -.4, .73] },
  stat: { brat: [.2, -.97, .06], cot: [.1, -.97, .2], departat: 3 },
  sus: { brat: SUS, cot: [.12, .99, .02], umar: 24, departat: 1, spate: -3 },
  ghemuit: { spate: 24, gat: -18, sold: 58, genunchi: 92, glezna: -34, brat: [.3, -.72, -.62], cot: [.25, -.8, -.5], departat: 4 },
  impins: { spate: -4, sold: -4, glezna: 42, brat: [.22, .93, .2], cot: [.14, .97, .15], umar: 24 },
  intins: { spate: -5, gat: -4, sold: -3, glezna: 52, brat: [.5, .82, .18], cot: [.3, .93, .2], umar: 16 },
  ghem: { spate: 48, gat: 22, sold: 128, genunchi: 142, glezna: 42, departat: 7, brat: [.34, -.45, .82], cot: [-.2, -.75, .62] },
  surub: { spate: -2, glezna: 56, umar: 12, brat: [.15, -.75, .62], cot: [-.95, .15, .28], D: { brat: [.62, .75, .15], cot: [-.75, .45, -.45] } },
  intrareCap: { spate: -3, gat: 2, glezna: 58, umar: 30, brat: [.1, .985, .06], cot: [-.17, .98, .03] },
  intrarePic: { spate: -1, gat: 2, glezna: 56, brat: [.17, -.98, .02], cot: [0, -.99, .04] },
  inot: { spate: -2, sold: 8, genunchi: 15, glezna: 45, departat: 8, brat: [.7, .65, .2], cot: [.5, .82, .2] },
  calca: { spate: 4, gat: -15, ...PLUTIT },
  victorie: { spate: -6, gat: -18, ...PLUTIT, D: { brat: [.35, .9, .15], cot: [.1, .99, .1] } },
  pasStang: { ...PAS, ...FATA, D: SPATE }, pasDrept: { ...PAS, ...SPATE, D: FATA },
};
