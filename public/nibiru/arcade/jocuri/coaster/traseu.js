/* Pista ca linie în spațiu: alege bucățile (viraje, dealuri, bucle, șurub), le leagă și răspunde „unde e punctul de la metrul s”. */
import { T } from '../../nucleu/lume3d.js';
import { TUR, intre01, strange, amesteca, lin, zaruri } from './unelte.js';

export const LINIE = 3.4;
const DESCHIDERE = 7.2, APROPIERE = 34;

/* Fiecare bucată spune cum se schimbă direcția (virat), panta (urcat) și înclinarea (aplecat) pe drumul ei, cu k de la 0 la 1. */
const clopot = k => Math.sin(Math.PI * k) ** 2;
const BUCATI = {
  drept: lung => ({ lung }),
  viraj: (lung, unghi) => ({ lung, virat: k => unghi * (k - Math.sin(TUR * k) / TUR), aplecat: k => Math.sign(unghi) * Math.min(1.02, Math.abs(unghi) / lung * 78) * clopot(k) }),
  deal: (lung, cat) => ({ lung, urcat: k => cat * Math.sin(TUR * k) * clopot(k) / .65 }),
  panta: (lung, cat) => ({ lung, urcat: k => cat * lin(k / .32) * lin((1 - k) / .32) }),
  bucla: (raza, parte) => ({ lung: TUR * raza, urcat: k => TUR * k - .38 * Math.sin(TUR * k), alunecat: k => parte * 17 / (TUR * raza) * (1 - Math.cos(TUR * k)), rasturnat: true }),
  surub: (lung, parte) => ({ lung, aplecat: k => parte * TUR * lin(k), urcat: k => .22 * Math.sin(TUR * k), rasturnat: true }),
};

/* Planul: un șir de bucăți alese la întâmplare, ținute între înălțimea minimă și cea maximă a lumii. */
function plan(zar, R) {
  const lista = []; let y = R.start, curs = 0, lung = 0, ultima = '', intors = 0;
  const pune = (fel, ...date) => {
    const b = BUCATI[fel](...date); lista.push(b); lung += b.lung; ultima = fel;
    if (b.urcat) for (let i = 0; i < 24; i++) y += Math.sin(b.urcat((i + .5) / 24)) * b.lung / 24;
    if (b.virat) curs += b.virat(1);
  };
  const semn = () => zar() < .5 ? -1 : 1;
  pune('drept', 80);
  if (!R.feluri) { while (lung < R.lung) pune('drept', 60); return lista; }
  for (let paza = 0; lung < R.lung - 300 && paza < 4000; paza++) {
    const fel = R.feluri[Math.floor(zar() * R.feluri.length)];
    if (fel === ultima && fel !== 'viraj') continue;
    if (y < R.jos + 25 && (fel === 'panta' || zar() < .5)) { const l = 120 + zar() * 50; pune('panta', l, .55 + zar() * .25); continue; }
    if (y > R.sus - 30 || (fel === 'panta' && y > R.jos + 80)) { const jos = Math.min(y - R.jos - 8, 95), l = 130 + zar() * 30; pune('panta', l, -strange(jos / (l * .66), .15, 1.1)); continue; }
    if (fel === 'viraj') { const u = (zar() < .5 + curs * .5 ? -1 : 1) * (.5 + zar() * .6); if (Math.abs(curs + u) < 1.15) pune('viraj', 100 + zar() * 60, u); }
    else if (fel === 'deal') { if (y > R.jos + 12) { const l = 130 + zar() * 40; pune('deal', l, .5 + zar() * .25); } }
    else if (fel === 'bucla') { if (lung - intors > 420 && y < R.sus) { pune('drept', 30); const r = 27 + zar() * 7; pune('bucla', r, semn()); intors = lung; pune('drept', 45); } }
    else if (fel === 'surub') { if (lung - intors > 300) { const l = 130 + zar() * 30; pune('surub', l, semn()); intors = lung; pune('drept', 30); } }
  }
  if (y > R.jos + 60 && !R.spatiu) pune('panta', 150, -strange((y - R.jos - 30) / 100, .1, .9));
  if (y < R.jos + 10) pune('panta', 110, .35);
  pune('drept', 270);
  return lista;
}

export class Traseu {
  constructor(reguli, samanta) {
    this.desparte = reguli.desparte !== false;
    /* dacă pista trece prea aproape de ea însăși, se încearcă alt plan */
    for (let i = 0; i < 40; i++) { this.#aseaza(plan(zaruri(samanta + i * 977), reguli), reguli.start); if (this.#curat(reguli)) break; }
    this.lung = this.n - 2;
  }
  /* Merge pe plan din metru în metru și ține minte poziția, „susul” și direcția. */
  #aseaza(bucati, start) {
    const poz = [], sus = [], rast = [], p = new T.Vector3(0, start, 0), f = new T.Vector3(), u = new T.Vector3(), d = new T.Vector3(); let curs = 0;
    for (const b of bucati) {
      const pasi = Math.max(8, Math.round(b.lung)), pas = b.lung / pasi;
      for (let i = 0; i < pasi; i++) {
        const k = (i + .5) / pasi, v = curs + (b.virat?.(k) ?? 0), t = b.urcat?.(k) ?? 0, a = b.aplecat?.(k) ?? 0, sv = Math.sin(v), cv = Math.cos(v), st = Math.sin(t), ct = Math.cos(t);
        f.set(sv * ct, st, -cv * ct); u.set(-sv * st, ct, cv * st); d.crossVectors(f, u);
        poz.push(p.x, p.y, p.z); rast.push(b.rasturnat ? 1 : 0); u.multiplyScalar(Math.cos(a)).addScaledVector(d, Math.sin(a)); sus.push(u.x, u.y, u.z);
        p.addScaledVector(f, pas); if (b.alunecat) p.addScaledVector(d, b.alunecat(k) * pas);
      }
      curs += b.virat?.(1) ?? 0;
    }
    const n = this.n = rast.length; this.poz = new Float32Array(poz); this.rast = new Uint8Array(rast); this.sus = new Float32Array(sus); this.fata = new Float32Array(n * 3); this.dreapta = new Float32Array(n * 3);
    for (let i = 3; i < n - 3; i++) for (let c = 0; c < 3; c++) { let s = 0; for (let j = -3; j <= 3; j++) s += sus[(i + j) * 3 + c]; this.sus[i * 3 + c] = s / 7; }
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      f.fromArray(this.poz, b * 3).sub(p.fromArray(this.poz, a * 3)).normalize(); d.crossVectors(f, u.fromArray(this.sus, i * 3)).normalize(); u.crossVectors(d, f);
      f.toArray(this.fata, i * 3); u.toArray(this.sus, i * 3); d.toArray(this.dreapta, i * 3);
    }
  }
  #curat(R) {
    const p = this.poz, n = this.n;
    for (let i = 0; i < n; i += 7) {
      if (!R.spatiu && p[i * 3 + 1] < R.jos - 9) return false;
      for (let j = i + 290; j < n; j += 7) if ((p[i * 3] - p[j * 3]) ** 2 + (p[i * 3 + 1] - p[j * 3 + 1]) ** 2 + (p[i * 3 + 2] - p[j * 3 + 2]) ** 2 < APROPIERE ** 2) return false;
    }
    return true;
  }
  /* Distanța dintre linii: la capăt se desfac, ca fiecare să intre în portalul ei. */
  latime(s) { return this.desparte ? LINIE + DESCHIDERE * lin((s - this.lung + 190) / 110) : LINIE; }
  #citeste(sir, s, v) { const x = strange(s, 0, this.n - 1.001), i = Math.floor(x), k = x - i, a = i * 3; return v.set(amesteca(sir[a], sir[a + 3], k), amesteca(sir[a + 1], sir[a + 4], k), amesteca(sir[a + 2], sir[a + 5], k)); }
  loc(s, v) { return this.#citeste(this.poz, s, v); }
  inainte(s, v) { return this.#citeste(this.fata, s, v).normalize(); }
  insus(s, v) { return this.#citeste(this.sus, s, v).normalize(); }
  lateral(s, v) { return this.#citeste(this.dreapta, s, v).normalize(); }
  intoarcere(s, q) { this.inainte(s, vF).negate(); return q.setFromRotationMatrix(mat.makeBasis(this.lateral(s, vR), this.insus(s, vU), vF)); }
  /* Punctul aflat la „lat” metri în dreapta și „sus” metri deasupra pistei. */
  punct(s, lat, sus, v) { this.loc(s, v); return v.addScaledVector(this.lateral(s, vR), lat).addScaledVector(this.insus(s, vU), sus); }
  /* Pătratul distanței până la pistă. */
  departe2(x, y, z, pas = 5) { const p = this.poz; let m = Infinity; for (let i = 0; i < p.length; i += pas * 3) { const d = (p[i] - x) ** 2 + (p[i + 1] - y) ** 2 + (p[i + 2] - z) ** 2; if (d < m) m = d; } return m; }
}
const vF = new T.Vector3(), vR = new T.Vector3(), vU = new T.Vector3(), mat = new T.Matrix4();
