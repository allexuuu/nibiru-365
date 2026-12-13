/* Corpul lui Selly: scheletul, trecerea dintr-o poziție în alta, mișcările înregistrate, centrul de greutate și statul pe marginea plăcii. */
import { T, v3, X, Y, Z, rot, strans, neted, apropie, GRAD } from './unelte.js';
import { forma } from './pachet.js';
import { POZITII } from './pozitii.js';
import { STRAT } from './umbre.js';
const cuat = () => new T.Quaternion(), JOS = v3(0, -1, 0), tmp = v3(), tmp2 = v3(), qa = cuat(), qb = cuat(), qc = cuat();

/* Cât cântărește fiecare bucată de corp și unde îi e mijlocul între două oase. */
const GREUTATE = [['Hips', 'Neck', .5, .46], ['Head', 'Head', 0, .08]]; for (const p of ['Left', 'Right']) GREUTATE.push([p + 'Arm', p + 'ForeArm', .45, .028], [p + 'ForeArm', p + 'Hand', .43, .016], [p + 'Hand', p + 'Hand', 0, .006], [p + 'UpLeg', p + 'Leg', .43, .135], [p + 'Leg', p + 'Foot', .43, .042], [p + 'Foot', p + 'ToeBase', .5, .013]);
const TOTAL = GREUTATE.reduce((s, g) => s + g[3], 0), MARGINI = [['LeftHand', .14], ['RightHand', .14], ['Head', .14], ['LeftToeBase', .07], ['RightToeBase', .07], ['Hips', .07]];

export class Corp {
  constructor(date, miscari, materiale) {
    this.afara = new T.Group(); this.trunchi = new T.Group(); this.afara.add(this.trunchi); const rad = new T.Group(); rad.position.fromArray(date.rad.p); rad.quaternion.fromArray(date.rad.q); rad.scale.fromArray(date.rad.s); this.trunchi.add(rad); this.rad = rad;
    this.oase = date.oase.map(o => { const b = new T.Bone(); b.name = o.n; b.position.fromArray(o.p); b.quaternion.fromArray(o.q); b.scale.fromArray(o.s); return b; }); this.tata = date.oase.map(o => o.t); this.tata.forEach((t, i) => (t < 0 ? rad : this.oase[t]).add(this.oase[i]));
    this.nr = Object.fromEntries(date.oase.map((o, i) => [o.n, i])); this.os = Object.fromEntries(this.oase.map(b => [b.name, b]));
    /* ordinea de la bazin spre degete, ca părintele să fie socotit înaintea copilului */
    const adanc = i => i < 0 ? 0 : 1 + adanc(this.tata[i]); this.ordine = this.oase.map((_, i) => i).sort((a, b) => adanc(a) - adanc(b));
    this.afara.updateMatrixWorld(true); this.repaus = this.oase.map(b => ({ local: b.quaternion.clone(), lume: b.getWorldQuaternion(cuat()), loc: b.getWorldPosition(v3()), invers: b.matrixWorld.clone().invert() })); this.soldRepaus = this.os.Hips.position.clone(); this.radInvers = rad.getWorldQuaternion(cuat()).invert();
    const s = this.schelet = new T.Skeleton(this.oase, this.oase.map((_, i) => new T.Matrix4().fromArray(date.ib, i * 16)));
    for (const p of date.m) { const m = new T.SkinnedMesh(forma(p), materiale[p.mat]); m.bind(s, new T.Matrix4()); m.frustumCulled = false; if (p.mat !== 'lumina') { m.layers.enable(STRAT.umbra); m.layers.enable(STRAT.selly); } this.afara.add(m); }
    this.poz = Object.fromEntries(Object.entries(POZITII).map(([n, p]) => [n, this.#construieste(p)])); this.miscari = miscari; this.raport = this.soldRepaus.y / miscari.sold; for (const c of Object.values(miscari.clipuri)) c.nr ??= c.os.map(n => this.nr[n]);
    this.fel = 'pozitie'; this.dela = this.poz.stat.map(q => q.clone()); this.spre = this.poz.stat; this.k = 1; this.durata = 1; this.soldDela = this.soldRepaus.clone(); this.yaw = this.ridicat = 0; this.com = v3(); this.varf = v3(); this.#pune(this.poz.stat); this.masoara(); this.varfStat = this.varf.y; this.afara.visible = false;
  }
  #pune(q) { for (let i = 0; i < q.length; i++) this.oase[i].quaternion.copy(q[i]); }
  /* Din grade și direcții → rotirea fiecărui os față de părintele lui. */
  #construieste(p) {
    const { repaus: r, nr } = this, D = {}, spre = (a, b) => v3().subVectors(r[nr[b]].loc, r[nr[a]].loc).normalize(), inmulti = (...q) => q.reduce((a, b) => a.clone().multiply(b)), intoarce = (baza, dinspre, catre) => cuat().setFromUnitVectors(dinspre.applyQuaternion(baza), catre).multiply(baza);
    D.Hips = cuat(); ['Spine', 'Spine1', 'Spine2'].forEach((n, i) => { D[n] = rot(X, (p.spate || 0) * (i + 1) / 3); }); const bust = D.Spine2; D.Neck = inmulti(bust, rot(X, .4 * (p.gat || 0))); D.Head = inmulti(bust, rot(X, p.gat || 0));
    for (const [parte, s] of [['Left', 1], ['Right', -1]]) {
      const { brat, cot, umar = 0, departat = 0, sold = 0, genunchi = 0, glezna = 0 } = s < 0 ? { ...p, ...p.D } : p, n = x => parte + x, catre = ([x, y, z]) => v3(x * s, y, z).normalize().applyQuaternion(bust), incotroCot = catre(cot);
      D[n('Shoulder')] = inmulti(bust, rot(Z, s * umar)); D[n('Arm')] = intoarce(D[n('Shoulder')], spre(n('Arm'), n('ForeArm')), catre(brat)); D[n('ForeArm')] = intoarce(D[n('Arm')], spre(n('ForeArm'), n('Hand')), incotroCot); D[n('Hand')] = intoarce(D[n('ForeArm')], spre(n('Hand'), n('HandMiddle1')), incotroCot);
      const coapsa = inmulti(rot(Z, s * departat), rot(X, -sold)), gamba = inmulti(coapsa, rot(X, genunchi)); D[n('UpLeg')] = inmulti(coapsa, cuat().setFromUnitVectors(spre(n('UpLeg'), n('Leg')), JOS)); D[n('Leg')] = inmulti(gamba, cuat().setFromUnitVectors(spre(n('Leg'), n('Foot')), JOS));
      D[n('Foot')] = inmulti(gamba, rot(X, glezna)); D[n('ToeBase')] = inmulti(D[n('Foot')], rot(X, glezna > 30 ? 14 : 0));
    }
    return this.#inLocal(D);
  }
  /* D = cât s-a întors fiecare os față de repaus, în spațiul corpului; oasele nenumite merg după părinte. */
  #inLocal(D) {
    const afara = []; for (const i of this.ordine) { const n = this.oase[i].name, t = this.tata[i], r = this.repaus; D[n] ??= D[this.oase[t]?.name] ?? cuat(); const lume = cuat().multiplyQuaternions(D[n], r[i].lume); afara[i] = (t < 0 ? this.radInvers.clone() : cuat().multiplyQuaternions(D[this.oase[t].name], r[t].lume).invert()).multiply(lume); } return afara;
  }
  urmeaza(D, sold) { this.fel = 'mana'; this.#pune(this.#inLocal(D)); this.os.Hips.position.copy(this.soldRepaus); this.trunchi.position.set(0, 0, 0); this.afara.quaternion.identity(); this.afara.position.copy(sold).sub(this.repaus[this.nr.Hips].loc); }

  treci(nume, durata = .25) { const q = this.poz[nume]; if (this.fel === 'pozitie' && this.spre === q) return; this.oase.forEach((b, i) => this.dela[i].copy(b.quaternion)); this.soldDela.copy(this.os.Hips.position); this.fel = 'pozitie'; this.spre = q; this.durata = Math.max(.001, durata); this.k = 0; this.clip = null; }
  amesteca(a, b, k) { this.fel = 'mana'; this.clip = null; const p = this.poz[a], q = this.poz[b]; this.oase.forEach((o, i) => o.quaternion.slerpQuaternions(p[i], q[i], k)); this.os.Hips.position.copy(this.soldRepaus); }
  joaca(nume, trecere = .3) { const c = this.miscari.clipuri[nume]; if (this.clip?.c === c) return; this.vechi = this.fel === 'clip' ? this.clip : null; this.fel = 'clip'; this.clip = { c, t: 0 }; this.trecut = this.vechi ? 0 : 1; this.trecere = trecere; }
  #cadruClip({ c, t }, w) { /* pune pe oase cadrul de la momentul t; w < 1 îl amestecă peste ce e deja */
    const f = t / c.dur * (c.n - 1), a = Math.floor(f) % c.n, b = Math.min(c.n - 1, a + 1), k = f - Math.floor(f);
    c.nr.forEach((i, j) => { const r = c.rot[j]; if (i === undefined) return; /* oasele care nu se mișcă au în fișier doar primele două cadre */ const fix = r.length < c.n * 4, p = fix ? 0 : a * 4, q = fix ? 4 : b * 4; qa.set(r[p], r[p + 1], r[p + 2], r[p + 3]).normalize(); qb.set(r[q], r[q + 1], r[q + 2], r[q + 3]).normalize(); qa.slerp(qb, k); const o = this.oase[i].quaternion; w >= 1 ? o.copy(qa) : o.slerp(qa, w); });
    if (c.sold) { tmp.fromArray(c.sold, a * 3).lerp(tmp2.fromArray(c.sold, b * 3), k).multiplyScalar(this.raport); const s = this.os.Hips.position; w >= 1 ? s.copy(tmp) : s.lerp(tmp, w); }
  }
  pas(dt) {
    if (this.fel === 'clip') { for (const c of [this.clip, this.vechi]) if (c) c.t = (c.t + dt) % c.c.dur; this.trecut = Math.min(1, this.trecut + dt / this.trecere); if (this.vechi && this.trecut < 1) this.#cadruClip(this.vechi, 1); else this.vechi = null; this.#cadruClip(this.clip, this.vechi ? this.trecut : 1); return; }
    if (this.fel !== 'pozitie') return; this.k = Math.min(1, this.k + dt / this.durata); const k = neted(this.k); this.oase.forEach((b, i) => b.quaternion.slerpQuaternions(this.dela[i], this.spre[i], k)); this.os.Hips.position.lerpVectors(this.soldDela, this.soldRepaus, k);
  }
  /* Centrul de greutate și vârful picioarelor, măsurate din trunchi. */
  masoara() {
    this.trunchi.updateMatrixWorld(true); const inv = this.matInv ??= new T.Matrix4(); inv.copy(this.trunchi.matrixWorld).invert(); const la = (n, v) => v.setFromMatrixPosition(this.os[n].matrixWorld); this.com.set(0, 0, 0);
    for (const [a, b, k, m] of GREUTATE) this.com.addScaledVector(la(a, tmp).lerp(la(b, tmp2), k), m / TOTAL); this.com.applyMatrix4(inv); la('LeftToeBase', this.varf).lerp(la('RightToeBase', tmp), .5).applyMatrix4(inv); return this.com;
  }
  /* Cât de jos ajung vârful și călcâiul ghetelor; mișcările înregistrate le mai bagă în podea și atunci corpul e ridicat. */
  #talpa() {
    this.afara.updateMatrixWorld(true); let y = 1e9; this.talpi ??= ['Left', 'Right'].flatMap(p => [['ToeBase', .1], ['Foot', -.07]].map(([n, z]) => { const r = this.repaus[this.nr[p + n]]; return [this.os[p + n], v3(0, -r.loc.y, z).applyQuaternion(cuat().copy(r.lume).invert())]; }));
    for (const [os, d] of this.talpi) y = Math.min(y, tmp.copy(d).applyMatrix4(os.matrixWorld).y); return y;
  }
  /* Stă în picioare la „loc”, cu vârfurile lipite de el. */
  asaza(loc, yaw, inclinat = 0) { if (this.fel === 'clip') { this.trunchi.position.set(0, 0, 0); this.trunchi.position.y = Math.max(0, this.afara.position.y - this.#talpa()); } else { this.masoara(); this.trunchi.position.set(-this.varf.x, this.varfStat - this.varf.y, -this.varf.z); } this.afara.position.copy(loc); this.afara.quaternion.setFromAxisAngle(Y, yaw).multiply(qc.setFromAxisAngle(X, inclinat * GRAD)); }
  /* Atârnă în aer sau în apă, cu centrul de greutate în „loc”. */
  inAer(loc, q) { this.trunchi.position.copy(this.masoara()).negate(); this.afara.position.copy(loc); this.afara.quaternion.copy(q); }
  /* Cel mai de jos punct al corpului. */
  fund(unde) { this.afara.updateMatrixWorld(true); let y = 1e9; for (const [n, gros] of MARGINI) { tmp.setFromMatrixPosition(this.os[n].matrixWorld); if (tmp.y - gros < y) { y = tmp.y - gros; unde.copy(tmp); } } return y; }
  /* Întoarce gâtul și capul spre cameră. */
  priveste(tinta, dt) {
    this.afara.updateMatrixWorld(true); const cap = this.os.Head, dus = tmp.setFromMatrixPosition(cap.matrixWorld).sub(tinta).negate().normalize(), fata = tmp2.set(0, 0, 1).applyQuaternion(cap.getWorldQuaternion(qa).multiply(qb.copy(this.repaus[this.nr.Head].lume).invert()));
    let y = Math.atan2(dus.x, dus.z) - Math.atan2(fata.x, fata.z); y = Math.atan2(Math.sin(y), Math.cos(y)); const e = Math.asin(dus.y) - Math.asin(fata.y), k = apropie(dt, 5); this.yaw += (strans(y, -.9, .9) - this.yaw) * k; this.ridicat += (strans(e, -.35, .35) - this.ridicat) * k; this.casca?.privire(strans(y - this.yaw, -.4, .4), strans(e - this.ridicat, -.2, .2));
    const ax = v3(dus.z, 0, -dus.x).normalize(); for (const [n, w] of [['Neck', .4], ['Head', .6]]) { const b = this.os[n]; b.parent.updateWorldMatrix(true, false); const p = b.parent.getWorldQuaternion(qa), q = qb.setFromAxisAngle(Y, this.yaw * w).multiply(qc.setFromAxisAngle(ax, -this.ridicat * w)); b.quaternion.premultiply(qc.copy(p).invert().multiply(q).multiply(p)); }
  }
  /* Prinde un obiect de un os; locul lui e dat pentru corpul în repaus. */
  prinde(obiect, os) { obiect.updateMatrix(); obiect.matrix.premultiply(this.repaus[this.nr[os]].invers).decompose(obiect.position, obiect.quaternion, obiect.scale); this.os[os].add(obiect); }
  /* O fotografie a corpului, pentru reluare. */
  stare() { const q = new Float32Array(this.oase.length * 4); this.oase.forEach((b, i) => b.quaternion.toArray(q, i * 4)); return { q, loc: this.afara.position.clone(), intors: this.afara.quaternion.clone(), trunchi: this.trunchi.position.clone() }; }
  punStare(a, b, k) { this.fel = 'mana'; this.clip = null; this.os.Hips.position.copy(this.soldRepaus); this.afara.position.lerpVectors(a.loc, b.loc, k); this.afara.quaternion.slerpQuaternions(a.intors, b.intors, k); this.trunchi.position.lerpVectors(a.trunchi, b.trunchi, k); this.oase.forEach((o, i) => o.quaternion.slerpQuaternions(qa.fromArray(a.q, i * 4), qb.fromArray(b.q, i * 4), k)); }
  expresie(o) { this.casca?.expresie(o); }
  ud(x) { this.casca && (this.casca.ud.value = x); }
  opreste() { this.schelet.dispose(); }
}
