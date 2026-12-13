/* Drumul imaginii. Dive folosește același motor ca „Colentina Tei: One Shot”: umbră în colțuri, raze de soare, strălucire și culori de film; aici stau doar reglajele pentru mare. */
import { Imagine } from '../oneshot/imagine.js';
import { comun } from '../oneshot/umbrire.js';

/* expunere, strălucire, saturație, contrast, căldura luminii, umbrele ridicate, culoarea razelor */
const FILM = {
  zi: { expunere: 1.1, straluciri: .2, saturatie: 1.12, contrast: .34, cald: [1.03, 1, .96], ridicat: [.004, .012, .02], raze: [.5, .46, .36] },
  apus: { expunere: .94, straluciri: .15, saturatie: 1.1, contrast: .34, cald: [1.07, .99, .9], ridicat: [.02, .008, .03], raze: [.85, .5, .26] },
  noapte: { expunere: 1.2, straluciri: .5, saturatie: 1.12, contrast: .28, cald: [1, .96, 1.06], ridicat: [.016, .006, .036], raze: [0, 0, 0] },
  apa: { expunere: 1.1, straluciri: .4, saturatie: 1.12, contrast: .2, cald: [.94, 1.02, 1.03], ridicat: [0, .03, .04], raze: [.1, .4, .4] },
};

export const luminaDe = cer => FILM[cer].expunere;

export class Randare {
  constructor(r, A) { this.umbre = !A.usor; this.fel = 1; this.viteza = 0; this.im = new Imagine(r, { probe: A.probe, ocluzie: this.umbre, mic: A.mic }); }
  masoara(l, h) { this.im.pixeli(Math.round(l), Math.round(h)); }
  /* fel = treapta de calitate: pe 0 se lasă deoparte umbra din colțuri și razele */
  cadru(scena, cam, cer, soare, sub, t) {
    const { im } = this, { u } = im, f = FILM[sub ? 'apa' : cer] ?? FILM.zi; im.ocluzie = this.umbre && this.fel > 0; comun.soareSpre.value.copy(soare);
    for (const n of ['expunere', 'straluciri', 'saturatie', 'contrast']) u[n].value = f[n]; u.cald.value.set(...f.cald); u.ridicat.value.set(...f.ridicat); u.razeCuloare.value.set(...f.raze); u.timp.value = t; u.viteza.value = this.viteza;
    im.deseneaza(scena, cam);
  }
  opreste() { this.im.opreste(); }
}
