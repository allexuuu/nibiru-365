/* Ce se întâmplă pe pistă, din loc în loc: linii de monede, stânci, bariere laser, șine lipsă, trenuri din față și obiecte rare. */
import { amesteca, intre01, strange } from './unelte.js';
const zar = Math.random, unaDin = l => l[Math.floor(zar() * l.length)], amestecate = l => l.map(x => [zar(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

/* Întoarce { goluri: [{ linie, de, pana }], lucruri: [{ fel, s, linie, y, obiect }] } ordonate pe drum. */
export function asezare(lung, nivel, obiecte) {
  const goluri = [], lucruri = []; let sigur = 0, s = 190, ultimul = null;
  const pune = (fel, la, linie, y = 1.15, obiect) => lucruri.push({ fel, s: la, linie, y, obiect });
  const monede = (dela, panala, rar, linie, inalt = () => 1.15, la = 0) => { for (let k = dela; k <= panala; k++) pune('moneda', s + k * rar + la, typeof linie === 'function' ? linie(k) : linie, inalt(k)); };
  const unObiect = () => { let o; for (let i = 0; i < 12; i++) { const n = zar(), raritate = n < .5 ? 1 : n < .83 ? 2 : 3; o = unaDin(obiecte.filter(x => x.raritate === raritate)); if (o !== ultimul) return (ultimul = o); } return obiecte[0]; };
  for (let runda = 1; s < lung - 260; runda++) {
    const pas = amesteca(66, 48, intre01(nivel / 7)) + zar() * 14, liber = strange(sigur + Math.floor(zar() * 3) - 1, -1, 1), alte = amestecate([-1, 0, 1].filter(l => l !== liber)), soarta = runda < 3 ? .9 : zar();
    if (soarta < .28) { for (const l of alte.slice(0, zar() < .35 + nivel * .07 ? 2 : 1)) pune('stanca', s, l); monede(-3, 3, 4.5, liber); }
    else if (soarta < .48) { for (const l of [-1, 0, 1]) if (l !== liber || zar() < .45) pune('laser', s, l, .85); monede(-3, 3, 4.5, liber, k => 1.15 + 2.1 * (1 - (k / 4) ** 2)); }
    else if (soarta < .63) { const gol = 50 + zar() * 40; goluri.push({ linie: alte[0], de: s, pana: s + gol }); monede(0, 8, 5, liber); s += gol / 2; }
    else if (soarta < .76 && runda > 4) { pune('tren', s, alte[0]); monede(-2, 3, 5, liber); }
    else { const dela = sigur; monede(0, 8, 4.6, k => Math.round(amesteca(dela, liber, k / 8)), undefined, -18); }
    if (runda % 2 === 0 || zar() < .25) pune('obiect', s + pas * .52, zar() < .6 ? liber : alte[0], zar() < .24 ? 3.1 : 1.35, unObiect());
    sigur = liber; s += pas;
  }
  const inGol = l => { const [f, d] = l.fel === 'tren' ? [60, 300] : [16, 16]; return goluri.some(g => g.linie === l.linie && l.s > g.de - f && l.s < g.pana + d); };
  const ramase = lucruri.filter(l => !inGol(l)), grele = ramase.filter(l => l.fel === 'stanca' || l.fel === 'tren');
  return { goluri, lucruri: ramase.filter(l => l.fel !== 'obiect' || !grele.some(g => g.linie === l.linie && Math.abs(g.s - l.s) < 14)).sort((a, b) => a.s - b.s) };
}
