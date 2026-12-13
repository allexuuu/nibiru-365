/* Pânzele desenate din mers: ecranele scenelor (raze, egalizator, mingea NIBIRU, numele) și firmele luminoase din drumuri. */
import { panzaGoala } from '../../nucleu/pete2d.js';
import { AER } from '../../nucleu/gl.js';
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
const L = 512, I = 256, SCRIS = 'Unbounded, "Arial Black", sans-serif', hex = c => '#' + new T.Color(c).getHexString();

function picteaza(g, { nume, culori, faza, minge }, t, bataie) {
  const u = t * 1.1 + faza, fund = g.createLinearGradient(0, 0, L, I); fund.addColorStop(0, '#14042a'); fund.addColorStop(1, '#2d0838'); g.fillStyle = fund; g.fillRect(0, 0, L, I);
  const sus = Math.sin(u) * 18 - 22, jos = Math.cos(u) * 18 + 26;
  g.save(); g.translate(L / 2, 112); g.globalAlpha = .24 + bataie * .3;
  for (let i = 0; i < 18; i++) { g.rotate(Math.PI / 9); g.fillStyle = culori[i % 2 ? 0 : 1]; g.beginPath(); g.moveTo(0, 0); g.lineTo(420, sus); g.lineTo(420, jos); g.fill(); }
  g.restore();
  for (let i = 0; i < 32; i++) { const h = (22 + 54 * Math.abs(Math.sin(u * 2.1 + i * .7) * Math.cos(u * 1.3 + i * .31))) * (.65 + bataie * .6); g.fillStyle = culori[i % 2 ? 0 : 1]; g.fillRect(i * 16 + 2, I - h, 12, h); }
  const r = 86 + bataie * 12; g.drawImage(minge, L / 2 - r, 102 - r, r * 2, r * 2);
  g.font = `900 34px ${SCRIS}`; g.textAlign = 'center'; g.lineWidth = 8; g.strokeStyle = '#12021f'; g.strokeText(nume, L / 2, 236); g.fillStyle = '#fff'; g.fillText(nume, L / 2, 236);
}
/* La fiecare cadru se redesenează un singur ecran din lume, pe rând, ca telefonul să nu ducă toate pânzele odată. */
export function ecran(lume, nume, a, b) {
  const p = panzaGoala(L, I); const tex = lume.tine(new T.CanvasTexture(p)); tex.colorSpace = T.SRGBColorSpace;
  const e = { g: p.getContext('2d'), tex, nume: nume.toUpperCase(), culori: [hex(a), hex(b)], faza: Math.random() * 9, minge: lume.R.poze.minge.image }; picteaza(e.g, e, 0, 0);
  if (!lume.ecrane) { lume.ecrane = []; let rand = 0; lume.misca((t, dt, bataie) => { const q = lume.ecrane[rand++ % lume.ecrane.length]; picteaza(q.g, q, t, bataie); q.tex.needsUpdate = true; }); }
  lume.ecrane.push(e); return tex;
}
export function firma(lume, text, culoare, inalt, x, y, z) {
  const p = document.createElement('canvas'), g = p.getContext('2d'), scris = `900 84px ${SCRIS}`; g.font = scris; const lat = Math.ceil(g.measureText(text).width) + 90; p.width = lat; p.height = 160;
  Object.assign(g, { font: scris, textBaseline: 'middle', textAlign: 'center', shadowColor: hex(culoare), shadowBlur: 34, fillStyle: hex(culoare) }); g.fillText(text, lat / 2, 84); g.shadowBlur = 14; g.fillStyle = '#fff'; g.fillText(text, lat / 2, 84);
  const tex = lume.tine(new T.CanvasTexture(p)); tex.colorSpace = T.SRGBColorSpace;
  lume.corp(new T.PlaneGeometry(inalt * lat / 160, inalt), new T.MeshBasicMaterial({ map: tex, ...AER, fog: false }), { ordine: 6, la: [x, y, z] }).userData.viu = true;
}
