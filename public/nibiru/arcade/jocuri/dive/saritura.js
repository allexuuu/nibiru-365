/* O săritură: cât ții apăsat se ghemuiește, la ridicarea degetului pornește. În aer, fiecare buton ținut e o figură; când nu ții nimic, corpul se așază singur pe burtă.
   Intrarea „ca Selly” e cea din clip: se aruncă drept în față și cade plat, pe burtă. */
import { T, v3, X, Y, strans, apropie, TUR, GRAD, zar } from './unelte.js';
import { valLa } from './marea.js';
import { Papusa } from './papusa.js';
export const GREU = 7.4;
/* de unde începe verdele pe bara de putere */
export const VERDE = .72;
/* butoanele: numele scris și câte ture pe secundă face */
export const FIGURI = { ghem: ['Ghem', 1.5], echer: ['Echer', 1], stea: ['Stea', .1], surub: ['Șurub', .2], bomba: ['Bombă', .34] };
const INTINS = .12, RASUCIT = 1.9, TINTA = 90, TINUT = .2, PAS = 1 / 120, cuat = () => new T.Quaternion();
export const pornire = putere => ({ sus: 3 + 2.2 * putere, larg: 1.4 + 1.1 * putere });
/* secunde până cade de la înălțimea h, dacă urcă acum cu viteza v */
export const cadere = (h, v) => (v + Math.sqrt(v * v + 2 * GREU * Math.max(0, h))) / GREU;
const rotund = g => g - 360 * Math.round(g / 360);

export class Saritura {
  constructor(K, corp, placa, ev) {
    Object.assign(this, { K, corp, placa, ev }); this.loc = v3(placa.x, placa.y + .02, placa.z - .04); this.com = v3(placa.x, placa.y + 1, placa.z); this.faza = 'gata'; this.t = this.film = 0; this.sens = 1; this.putere = this.rotit = this.rasucit = this.iuteR = this.iuteS = this.monede = this.salturi = this.suruburi = this.maxS = 0;
    this.cadre = []; this.poz = this.fig = ''; this.figuri = []; this.tinut = this.catSelly = 0; this.laSelly = 9; this.q = cuat(); this.q2 = cuat(); corp.ud(0); corp.treci('gata', .35);
  }
  incarca(putere, sens) { this.faza = 'incarca'; this.putere = putere; this.sens = sens; this.corp.amesteca('gata', 'sellyGhem', strans(putere)); }
  sari() { this.putere = strans(this.putere); const p = pornire(this.putere); this.sus = p.sus; this.larg = p.larg; this.faza = 'impuls'; this.t = 0; this.corp.treci('impins', .15); }
  panaLaApa() { return cadere(this.com.y - .7, this.sus - GREU * this.t); }
  /* unde arată capul, 0–360: 0 sus, 90 înainte, 180 drept în jos */
  get unghi() { return (this.rotit / GRAD % 360 + 360) % 360; }
  /* câte grade mai sunt până la intrarea lui Selly */
  abatere() { return rotund(this.rotit / GRAD - TINTA); }
  #pozitie(n, durata) { if (this.poz !== n) { this.poz = n; this.corp.treci(n, durata); } }

  /* fig = butonul ținut acum ('' = niciunul), tras = cât trage degetul în lateral */
  cadru(dt, cerut, tras) {
    const fig = cerut || (this.aruncat ? '' : 'selly');
    const { corp, K } = this; this.t += dt;
    switch (this.faza) {
      case 'gata': corp.pas(dt); corp.asaza(this.loc, 0, .5 * Math.sin(1.3 * K.t)); return;
      case 'incarca': corp.asaza(this.loc, 0, this.putere * (this.sens > 0 ? 5 : -3)); return;
      case 'impuls': corp.pas(dt); corp.asaza(this.loc, 0, this.sens * (5 + 13 * strans(this.t / .15))); if (this.t >= .15) this.#desprinde(); break;
      case 'aer': this.#aer(dt, fig, tras); break;
      case 'apa': this.#apa(dt); break;
      case 'papusa': this.papusa.cadru(dt, K.t); this.papusa.centru(this.com);
    }
    if (this.film < 8) { this.film += dt; this.cadre.push({ t: this.film, corp: corp.stare(), com: this.com.clone() }); }
  }
  #desprinde() { const { corp } = this; corp.afara.updateMatrixWorld(true); this.plecat = corp.trunchi.localToWorld(corp.masoara().clone()); this.com.copy(this.plecat); this.rotit = 18 * GRAD * this.sens; this.iuteR = INTINS * this.sens; this.faza = 'aer'; this.t = 0; this.#pozitie('intins', .25); this.ev.desprins(this); }
  /* ține minte ce poziții a arătat; aceeași poziție la rând se pune o singură dată */
  #numara(dt, fig) {
    if (fig !== this.fig) { this.fig = fig; this.tinut = 0; } if (!fig) { this.laSelly += dt; return; } this.tinut += dt; if (fig === 'selly') { this.catSelly += dt; this.laSelly = 0; } else this.laSelly += dt;
    if (this.tinut >= TINUT && this.tinut - dt < TINUT && this.figuri.at(-1) !== fig && (fig !== 'selly' || this.figuri.length)) { this.figuri.push(fig); this.ev.figura(this.figuri); }
  }
  #aer(dt, fig, tras) {
    const ramas = this.panaLaApa(), { sens } = this; this.#numara(dt, fig); let spre = fig === 'selly' ? this.#spreBurta() : sens * (fig ? FIGURI[fig][1] * (fig === 'ghem' ? .86 + .22 * this.putere : 1) : INTINS); const spreS = fig === 'surub' ? (tras || 1) * RASUCIT : fig === 'ghem' && Math.abs(tras) > .35 ? tras * RASUCIT : 0;
    /* pași mărunți, egali, ca rotirea să iasă la fel la orice număr de cadre */
    for (let n = Math.max(1, Math.round(dt / PAS)), h = dt / n; n--;) {
      this.iuteR += (spre - this.iuteR) * apropie(h, fig ? 10 : 12); this.rotit += this.iuteR * TUR * h; this.iuteS += (spreS - this.iuteS) * apropie(h, 9); this.rasucit += this.iuteS * TUR * h;
      if (!spreS && Math.abs(this.iuteS) < .4) this.rasucit += (Math.round(this.rasucit / TUR) * TUR - this.rasucit) * apropie(h, 6); this.maxS = Math.max(this.maxS, Math.abs(this.rasucit));
    }
    if (fig === 'selly') this.#pozitie(ramas > .32 ? 'burtaZbor' : 'burta', .26); else if (fig) this.#pozitie(fig, .17); else if (ramas < .5 && this.unghi > 120 && this.unghi < 240) this.#pozitie('intrareCap', .22); else this.#pozitie('intins', .2);
    this.corp.pas(dt); const t = this.t; this.com.set(this.plecat.x, this.plecat.y + this.sus * t - GREU / 2 * t * t, this.plecat.z + this.larg * t); this.#intoarce(0);
    const s = Math.floor((Math.abs(this.rotit) + .9) / TUR), r = Math.floor((this.maxS + .5) / TUR); if (s > this.salturi) this.ev.salt(this.salturi = s); if (r > this.suruburi) this.ev.surub(this.suruburi = r);
    if (this.com.y < 2.2 && this.corp.fund(this.jos ??= v3()) <= valLa(this.com.x, this.com.z, this.K.t) + .03) this.#atinge();
  }
  /* cât de repede se rotește ca să ajungă plat: repede când e departe, lin când e aproape */
  #spreBurta() { let lipsa = -this.abatere(); if (Math.abs(lipsa) > 130) lipsa = Math.abs(lipsa) * (Math.sign(this.iuteR) || this.sens); return strans(lipsa / 360 * 3.4, -1.15, 1.15); }
  #intoarce(k) { this.q.setFromAxisAngle(X, this.rotit).multiply(this.q2.setFromAxisAngle(Y, this.rasucit)); if (k > 0) this.q.slerp(this.q2.setFromAxisAngle(Y, -.4), k); this.corp.inAer(this.com, this.q); }
  #atinge() {
    const K = this.K, u = this.unghi, ab = Math.abs(this.abatere()), { fig } = this, ture = Math.abs(this.rotit) / TUR; this.bomba = fig === 'bomba' || fig === 'ghem'; const burta = this.burta = !this.bomba && u > 48 && u < 132; this.cap = !burta && u > 100 && u < 260;
    this.sal = burta ? Math.abs(Math.round((this.rotit / GRAD - TINTA) / 360)) : Math.floor(ture) + (this.cap ? .5 : ture % 1 > .75 ? 1 : 0); this.sur = Math.round(this.maxS / Math.PI) / 2; this.inapoi = this.sens < 0;
    const spate = !this.bomba && u > 244 && u < 312;
    /* cât a semănat cu Selly, din 100: elanul 20, zborul întins 25, poziția la apă 15, cât de plat cade 40 */
    const p = this.parti = { ghemuit: this.putere > VERDE ? 20 : Math.round(20 * this.putere / VERDE * .8), zbor: Math.round(25 * strans(this.catSelly / .45)), intrare: this.laSelly < .25 ? 15 : 0, unghi: Math.round(40 * strans(1 - (ab - 12) / 40)) }; this.prea = this.abatere() > 0;
    this.selly = !burta ? Math.min(30, p.ghemuit + p.zbor) : p.ghemuit + p.zbor + p.intrare + p.unghi; this.olimpic = !this.bomba && Math.abs(u - 180) < 16;
    /* 3 = ca Selly, 2 = pe burtă, 1 = altfel, 0 = pe spate */
    this.ver = spate ? 0 : !burta ? 1 : this.selly >= 85 ? 3 : 2; this.forta = this.bomba ? 1.25 : this.olimpic ? .12 : [.75, .45, .85, 1][this.ver];
    this.lovit = v3(.4 * this.com.x + .6 * this.jos.x, 0, .4 * this.com.z + .6 * this.jos.z); this.filmApa = this.film; const jos = this.sus - GREU * this.t;
    K.impact(this.lovit, this.forta, 10 + .3 * Math.hypot(jos, this.larg), this.ver !== 1); if (burta) { this.v = v3(0, .24 * jos, .6 * this.larg); this.faza = 'apa'; this.t = 0; } else if (this.ver) { this.v = v3(0, jos * (this.bomba ? .55 : this.cap ? .75 : .95), (this.cap ? .95 : .55) * this.larg); this.faza = 'apa'; this.t = 0; } else this.inmoaie(v3(0, .9 * jos, .9 * this.larg)); this.ev.intrat(this);
  }
  /* După ce a căzut pe burtă rămâne lat pe apă, cu fața în jos, și se leagănă pe val. */
  #plat(dt) {
    const { v, com, K, corp, t } = this, apa = valLa(com.x, com.z, K.t) + .07; v.y += (14 * (apa - com.y) - 4.2 * v.y) * dt; v.z *= 1 - Math.min(.9, 1.6 * dt); com.addScaledVector(v, dt); corp.ud(1);
    this.rotit += (TINTA * GRAD + TUR * Math.round((this.rotit / GRAD - TINTA) / 360) - this.rotit) * apropie(dt, 7); this.bule = (this.bule || 0) + dt * 160 * Math.max(0, 1 - t); const n = Math.floor(this.bule); this.bule -= n; if (n) K.stropi.bule(com.x, com.y - .2, com.z, K.t, n, .5);
    corp.pas(dt); this.#intoarce(0);
  }
  inmoaie(v) { const p = this.papusa = new Papusa(this.corp, v, v3(this.iuteR * TUR * .8, 3 * this.iuteS, zar(-2, 2)), this.com); this.faza = 'papusa'; this.t = 0; p.laApa = (unde, cat) => { if (cat < -5) { this.K.stropi.lovitura(unde.x, unde.z, this.K.t, .12, 8); this.K.marea.lovitura(unde.x, unde.z, this.K.t, .4); } }; }
  #apa(dt) {
    const { v, com, K, corp } = this; if (this.burta) return this.#plat(dt); v.multiplyScalar(1 - Math.min(.95, (.6 * v.length() + .5) * dt)); if (this.t > .5) v.y += 2.2 * dt * Math.min(1, this.t); com.addScaledVector(v, dt); com.y = Math.max(-6, com.y); corp.ud(1);
    this.bule = (this.bule || 0) + dt * (this.t < 1 ? 1080 * (1 - this.t) : 60); const n = Math.floor(this.bule); this.bule -= n; if (n) K.stropi.bule(com.x, com.y + .35, com.z, K.t, n, this.t < 1 ? .4 : .25);
    if (this.t > .8) this.#pozitie('inot', .6); corp.pas(dt); this.#intoarce(strans((this.t - .7) / .9));
  }
}
