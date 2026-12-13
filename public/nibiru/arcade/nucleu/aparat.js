/* Pe ce aparat rulează: deget sau mouse, și cât de mică e latura scurtă a ecranului. */
const laturaScurta = () => Math.min(screen.width, screen.height);
export const degetGros = () => matchMedia('(pointer:coarse)').matches;
export const ecranMicCuAtingere = prag => navigator.maxTouchPoints > 0 && laturaScurta() < prag;
export const eTelefon = (prag = 900) => degetGros() || ecranMicCuAtingere(prag);

/* Degetul s-a ridicat, gestul a fost întrerupt sau elementul l-a pierdut: pentru jocuri e același lucru. */
export const GATA_ATINGEREA = ['up', 'cancel'].map(x => 'pointer' + x).concat('lostpointercapture');

/* Fișierele noastre .bin: 4 octeți cu lungimea, cuprinsul în JSON, apoi datele. */
export const cuprins = (pachet, lung, refa) => JSON.parse(new TextDecoder().decode(new Uint8Array(pachet, 4, lung)), refa);
