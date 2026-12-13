/* Harta festivalului: cele 6 scene pe plajă, drumul dintre ele (roz până unde ai ajuns), corturi, palmieri, public și cei doi eroi la ultima scenă deschisă. */
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { Lume, ROZ, TURCOAZ, AUR } from './lume.js';
import { aprins } from './materiale.js';
import { cer, mare, nisip, scena, roata, palmier } from './decor.js';
import { multime } from './multimea.js';
import { SCENE, NIVELURI } from './niveluri.js';
/* Unde stă fiecare scenă [x, z], cu telefonul pe lat / în picioare, și cât e de lată. */
const PE_LAT = [[-23, 7], [-13.5, -7], [-3, 6.5], [6, -8], [14, 6.5], [23, -7]], IN_SUS = [[-5, 29], [5, 18], [-5, 8], [5, -3], [-5, -14], [3, -26]], LATIMI = [9, 11, 9.5, 12, 9.5, 14], LUMINI = [ROZ, TURCOAZ, AUR, 0x9a5cff, TURCOAZ, ROZ];
const PALMIERI = [[-30, 1], [-33, 9], [-22, -11], [-5, -14], [-29, -8], [31, -16], [34, 2], [32, 11], [-27, 15], [26, 15], [9, 15], [-13, 15], [0, -17], [-18, 0], [19, 0]], PALMIERI_SUS = [[-10, 24], [10, 12], [-11, 2], [11, -10], [-10, -24], [11, 24], [-11, 13], [10, -18]];
const CORTURI = [[-33, 14, 0], [-31, 19, 1], [-26, 20, 2], [-19, 18, 0], [-9, 19, 1], [1, 19, 2], [11, 20, 0], [20, 18, 1], [27, 20, 2], [33, 17, 0], [-36, 6, 1], [36, 8, 2], [5, 22, 1], [-15, 22, 2]], CORTURI_SUS = [[-9, 37, 0], [-3, 39, 1], [4, 37, 2], [9, 39, 0]], PANZE = [0xff5fae, 0x2fd9d0, 0xffb84a];
/* Același șir „la întâmplare” la fiecare deschidere, ca harta să nu se schimbe de la o zi la alta. */
const sir = () => { let n = 7; return () => (n = n * 16807 % 2147483647) / 2147483647; };

export function harta(R, randare, { portret, telefon, deschise, eroi }) {
  const L = portret ? IN_SUS : PE_LAT, lume = new Lume(R, 'amurg', { lumina: randare.lumina, umbra: telefon ? 1024 : 2048 }), rnd = sir(), zare = portret ? -44 : -34;
  const loc = (x, z, raza) => !portret || L.every(([a, b]) => Math.hypot(a - x, (b - z) * 1.1) > raza);
  cer(lume, 0, { z: -105, lat: 330, y: -2, planeta: 92, dx: 4 }); mare(lume, -10, zare, -102, -.6); nisip(lume, 0, 70, zare, 0, 240, 0xd9b4c8); lume.lumineaza(0, 0, 40, 30, 120);
  const drum = new T.CatmullRomCurve3(L.map(([x, z]) => new T.Vector3(x, .1, z + 5.4))), facut = Math.max(3, Math.round(160 * Math.min(1, deschise / (L.length - 1))) + 1);
  lume.corp(new T.TubeGeometry(drum, 160, .34, 8), new T.MeshBasicMaterial({ color: 0x6d3f74 })); lume.corp(new T.TubeGeometry(new T.CatmullRomCurve3(drum.getPoints(160).slice(0, facut)), 160, .37, 8), aprins(ROZ, 1.5), { la: [0, .03, 0] });
  SCENE.forEach((s, i) => {
    const [x, z] = L[i], ultima = i === SCENE.length - 1; scena(lume, s, LATIMI[i] * (portret ? .84 : 1), x, 0, z, { a: LUMINI[i], b: i % 2 ? ROZ : AUR, raze: ultima ? 7 : 4, mascota: ultima ? 9 : i ? 0 : 6 });
    if (!telefon || i % 2 === 0) { const l = new T.PointLight(LUMINI[i], 260, 17, 1.8); l.position.set(x, 4.5, z + 4); lume.scena.add(l); }
  });
  portret ? roata(lume, -6, 0, -34, 17) : roata(lume, 15, 0, -15, 19);
  const obiecte = portret ? [['duba', 7.5, 29, 2.8, -.5], ['taraba', -6, -3, 2.3, .4], ['taraba', 7, 9, 2.3, -.4], ['duba', -8, 18, 2.6, .5]] : [['duba', -8.5, 12, 2.6, .5], ['taraba', 4.2, 13, 2.2, -.6]];
  for (const [n, x, z, m, ry] of [...obiecte, ['duba', 30, 5, 2.6, -.5], ['taraba', -20, -8, 2.2, .5]]) lume.model(n, m, x, 0, z, { ry });
  for (const [x, z] of portret ? [...PALMIERI, ...PALMIERI_SUS] : PALMIERI) if (loc(x, z, 5)) palmier(lume, x, 0, z, 5 + rnd() * 2.5);
  for (const [x, z, c] of portret ? [...CORTURI, ...CORTURI_SUS] : CORTURI) if (loc(x, z, 6.5)) lume.model('cort', 2.1, x, 0, z, { ry: rnd() * 6, umbra: true, culori: { cloth: { culoare: PANZE[c], aspru: .8 } } });
  /* publicul: în fața scenelor (fără cei care ar sta pe drum), pe drum și pe plajă */
  const oameni = [];
  L.forEach(([x, z], i) => { const lat = LATIMI[i]; for (let k = 0; k < (telefon ? 18 : 34); k++) { const px = x + (rnd() - .5) * lat * 1.25, pz = z + lat * .3 + rnd() * 2.6; if (Math.abs(pz - z - 5.4) < .9 && Math.abs(px - x) < 3.4) continue; oameni.push([px, 0, pz, Math.PI + (rnd() - .5) * .8]); } });
  for (let k = 0; k < (telefon ? 20 : 44); k++) { const p = drum.getPoint(rnd()); oameni.push([p.x + (rnd() < .5 ? -1 : 1) * (1 + rnd() * 2), 0, p.z + 1 + rnd() * 3, rnd() * 6]); }
  for (let k = 0; k < 16; k++) oameni.push([-30 + rnd() * 60, 0, 14 + rnd() * 5, rnd() * 6]);
  multime(lume, oameni, { marime: .78, culoare: 0xd6c6e6 });
  for (let i = 0; i < 5; i++) lume.ghirlanda(L[i][0], L[i + 1][0], 5.6, (L[i][1] + L[i + 1][1]) / 2, 1.5);
  const [ex, ez] = L[Math.min(deschise, NIVELURI.length) - 1]; eroi.forEach((e, i) => { const s = i ? 1 : -1; e.incepe(lume.scena); e.loc.position.set(ex + s * 1.1, .1, ez + 6.6); e.loc.scale.setScalar(1.45); e.loc.rotation.y = -s * .25; });
  lume.misca((t, dt) => eroi.forEach(e => e.mix.update(dt))); lume.inchide();

  const p = new T.Vector3();
  return {
    lume, portret,
    /* Camera se trage înapoi cât să încapă toate scenele. */
    priveste(cam) {
      const j = Math.tan(cam.fov * Math.PI / 360), f = lume.scena.fog;
      if (portret) { const d = Math.max(13.5 / (j * cam.aspect), 31 / j * .82); cam.position.set(0, d * .52, d * .854 + 4); cam.lookAt(0, 2, 4); f.near = d + 30; f.far = d + 140; }
      else { const d = Math.max(50, 32 / (j * cam.aspect)); cam.position.set(0, d * .36, d * .93); cam.lookAt(0, 4.6, 0); f.near = d + 20; f.far = d + 120; }
      cam.updateMatrixWorld();
    },
    /* Locul etichetei fiecărei scene, de la 0 la 1. */
    etichete: cam => L.map(([x, z]) => { p.set(x, 0, z + 5.6).project(cam); return [p.x / 2 + .5, .5 - p.y / 2]; }),
  };
}
