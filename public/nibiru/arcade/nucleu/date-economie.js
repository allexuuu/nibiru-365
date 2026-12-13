export const RANGURI = [
  { nume: 'Cadet', de: 0, culoare: '#b9a7d6' }, { nume: 'Pilot', de: 2500, culoare: '#47e6ff' }, { nume: 'Căpitan', de: 8000, culoare: '#8b4dff' }, { nume: 'Comandant', de: 20000, culoare: '#ff2fa8' }, { nume: 'Legendă Nibiru', de: 50000, culoare: '#ffd36b' },
];
/* Roata zilei: șansele reale sunt afișate jucătorului, calculate din greutăți. */
export const ROATA = [[100, 20], [50, 24], [250, 10], [75, 20], [500, 5], [150, 13], [1000, 2], [200, 12]].map(([val, sansa]) => ({ val, sansa }));
/* Misiunile zilei. camp: ce număr din evenimentul jocului contează; min: prinde doar rundele de la atât în sus. desen: a câta piesă a lumii. */
export const ZILNICE = [
  { id: 'ploaie', text: 'Joacă RAIN RUSH cu bancnote de 50', joc: 'rain', camp: 'bancnota', min: 50, tinta: 1, premiu: 300, desen: 0 },
  { id: 'planete', text: 'Joacă o tură de Planetuțe', joc: 'planete', tinta: 1, premiu: 150, desen: 1 },
  { id: 'racheta', text: 'Joacă o tură de Racheta NIBIRU', joc: 'racheta', tinta: 1, premiu: 150, desen: 2, major: true },
];
export const PODIUM = [{ praf: 1000, bilete: 3 }, { praf: 500, bilete: 2 }, { praf: 250, bilete: 1 }];
