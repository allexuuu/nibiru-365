/* Drumul dintre două scene, desenat din harta nivelului: podele, bălți, porți, lifturi, butoane, manete, cutii, monede, portaluri și decorul din spate. */
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { Lume, ROZ, TURCOAZ } from './lume.js';
import { aprins, balta, portalul } from './materiale.js';
import { cer, mare, nisip, scena, roata, palmier, lipite } from './decor.js';
import { firma } from './ecrane3d.js';
import { multime } from './multimea.js';
import { SCENE } from './niveluri.js';
const SPATE = -1.3, FATA = 1.15, IESE = 14; /* cât continuă podelele dincolo de marginile ecranului */
const CANALE = [0xffc861, 0xb98bff, 0x58b6ff, 0xff8a3c, 0xb6f04a], limita = (v, a, b) => Math.max(a, Math.min(b, v)), lin = (a, b, iute, dt) => a + (b - a) * (1 - Math.exp(-dt * iute));

/* Cutie cu textura măsurată în metri, ca să nu se întindă pe bucățile lungi. */
function cutie(x, y, lat, inalt, z0 = SPATE, z1 = FATA) {
  const g = new T.BoxGeometry(lat, inalt, z1 - z0).translate(x + lat / 2, y + inalt / 2, (z0 + z1) / 2), { position: p, normal: n, uv } = g.attributes;
  for (let i = 0; i < p.count; i++) { const lateral = Math.abs(n.getX(i)) > .5, sus = Math.abs(n.getY(i)) > .5; uv.setXY(i, (lateral ? p.getZ(i) : p.getX(i)) * .25, (sus ? p.getZ(i) : p.getY(i)) * .25); } return g;
}
const bucati = (rand, bun = v => v) => { const l = []; for (let x = 0; x < rand.length;) { const v = bun(rand[x], x); if (!v) { x++; continue; } const de = x; while (x < rand.length && bun(rand[x], x) === v) x++; l.push([de, x, v]); } return l; };

function podele(lume, n, mat) {
  const corpuri = [], scanduri = [], dungi = [], lampi = [], { lat } = n;
  n.harta.forEach((rand, y) => {
    const groapa = y ? 0 : 6, deasupra = n.harta[y + 1] ?? [];
    for (const [a, b, fel] of bucati(rand)) {
      if (fel !== 'zid') { corpuri.push(cutie(a, y - groapa, b - a, .3 + groapa), cutie(a, y, b - a, .9, SPATE, SPATE + .2), cutie(a, y + .28, b - a, .12, FATA - .1, FATA)); continue; }
      const st = a ? a : -IESE, dr = b === lat ? lat + IESE : b; corpuri.push(cutie(st, y - groapa, dr - st, .84 + groapa));
      for (const [c, d, acoperit] of bucati(rand, (_, x) => x < a || x >= b ? 0 : deasupra[x] === 'zid' ? 1 : 2)) {
        if (acoperit === 1) { for (let x = c; x < d; x++) corpuri.push(cutie(x, y + .84, 1, .16)); continue; }
        const s = c ? c : -IESE, e = d === lat ? lat + IESE : d; scanduri.push(cutie(s, y + .84, e - s, .16, SPATE, FATA + .06)); dungi.push(new T.BoxGeometry(e - s - .06, .07, .07).translate((s + e) / 2, y + .78, FATA + .05));
      }
      if (y && !n.harta[y - 1][a] && b - a >= 4) for (let x = a + 1.5; x < b - .5; x += 4) lampi.push([x, y]);
    }
  });
  lume.corp(lipite(corpuri), mat.metal, { umbra: true, primeste: true }); lume.corp(lipite(scanduri), mat.podea, { umbra: true, primeste: true }); lume.corp(lipite(dungi), aprins(lume.ton.a, 1.5));
  for (const [x, y] of lampi) { lume.model('reflector', .5, x, y + .02, .2, { rx: Math.PI }); lume.fascicul(x, y - .4, .2, lume.ton.b, { lung: 2.6, raza: 1.1, putere: .28, sta: true }); }
}
function portal(lume, [x, y], culoare) {
  const g = new T.Group(), v = (a, b) => new T.Vector3(a, b, 0), arc = [...Array.from({ length: 7 }, (_, i) => v(-.82, i / 6 * 1.6)), ...Array.from({ length: 11 }, (_, i) => { const u = Math.PI * (1 - (i + 1) / 12); return v(Math.cos(u) * .82, 1.6 + Math.sin(u) * .82); }), ...Array.from({ length: 7 }, (_, i) => v(.82, (6 - i) / 6 * 1.6))], linie = new T.CatmullRomCurve3(arc);
  const usa = new T.Shape(); usa.moveTo(-.8, 0); usa.lineTo(-.8, 1.6); usa.absarc(0, 1.6, .8, Math.PI, 0, true); usa.lineTo(.8, 0);
  const rama = lume.corp(new T.TubeGeometry(linie, 70, .2, 8), new T.MeshStandardMaterial({ color: 0x2a2038, metalness: .6, roughness: .4 }), { la: [0, 0, -.16] }), neon = lume.corp(new T.TubeGeometry(linie, 70, .1, 8), aprins(culoare, 2)), vartej = lume.corp(new T.ShapeGeometry(usa, 20), portalul(culoare), { la: [0, 0, -.05] });
  rama.scale.set(1.12, 1.05, 1); g.userData.viu = true; g.position.set(x, y, -.55); g.add(rama, neon, vartej); lume.scena.add(g); return vartej.material.uniforms.aprins;
}

export function drum(R, randare, n, { telefon, eroi }) {
  const lume = new Lume(R, n.ton, { lumina: randare.lumina, umbra: telefon ? 1024 : 2048 }), P = lume.ton, { poze } = R, mij = n.lat / 2, usa = (n.usi[0][0] + n.usi[1][0]) / 2, dreapta = usa > mij, spre = SCENE[n.la], dela = SCENE[n.de], JOS = .72;
  const mat = { metal: lume.tine(new T.MeshStandardMaterial({ map: poze.metal, normalMap: poze.metalRelief, color: 0x6d5a8c, roughness: .55, metalness: .35 })), podea: lume.tine(new T.MeshStandardMaterial({ map: poze.podea, normalMap: poze.podeaRelief, color: 0xd8b8c8, roughness: .7 })) };
  /* --- fundalul: plaja, scena spre care mergi, cea de unde vii, roata, publicul --- */
  cer(lume, mij, { dx: dreapta ? 8 : -8 }); mare(lume, mij, -40, -118, .7); nisip(lume, mij, -1.2, -40, JOS);
  scena(lume, spre, 19, dreapta ? n.lat - 9 : 9, JOS, -19, { a: P.a, b: P.b, raze: 7, mascota: 12 }); scena(lume, dela, 13, dreapta ? 6 : n.lat - 7, JOS, -24, { a: P.b, b: P.a, raze: 4 });
  roata(lume, n.la === 4 || n.de === 4 ? mij : mij + (dreapta ? -6 : 6), .7, -32, n.la === 4 ? 24 : 17);
  for (let i = 0; i < 6; i++) palmier(lume, -3 + i * (n.lat + 6) / 5 + Math.random() * 2, .7, -8 - Math.random() * 9, 6.5 + Math.random() * 3, true);
  lume.model('duba', 3.4, mij - 4, JOS, -8.5, { ry: .3 }); lume.model('taraba', 2.6, mij + 7, JOS, -7, { ry: -.4 }); lume.model('butoi', 1.1, mij + 3.6, JOS, -5.1);
  for (const [x, z] of [[3, -5], [mij + 2, -5.5], [n.lat - 4, -5]]) lume.model('boxa1', 1.9, x, JOS, z, { ry: .2 });
  multime(lume, Array.from({ length: telefon ? 34 : 64 }, () => [-4 + Math.random() * (n.lat + 8), JOS, -5.5 - Math.random() * 8.5, Math.random() < .55 ? Math.PI + Math.random() - .5 : (Math.random() - .5) * 1.2]), { culoare: 0x8a74b0, larg: true });
  lume.ghirlanda(-4, mij, 9.5, -2.4, 1.7); lume.ghirlanda(mij, n.lat + 4, 9.8, -2.6, 1.7); lume.ghirlanda(mij * .5, mij * 1.5, 15.5, -3, 1.5);
  podele(lume, n, mat);
  for (const [fel, x, y, w] of n.balti) lume.corp(new T.BoxGeometry(w - .02, .36, FATA - SPATE - .3, Math.max(8, w * 8), 1, 6).translate(0, .18, 0), balta(fel), { la: [x + w / 2, y + .36, (SPATE + FATA) / 2 + .13] });

  /* --- piesele mobile: fiecare canal are culoarea lui, ca să se vadă ce pornește ce --- */
  const canale = [...new Set([...n.butoane, ...n.manete].map(b => b.canal))], culoarea = c => CANALE[Math.max(0, canale.indexOf(c)) % CANALE.length], viu = g => { g.userData.viu = true; lume.scena.add(g); return g; }, cub = (a, b, c) => lume.tine(new T.BoxGeometry(a, b, c));
  const lifturi = n.lifturi.map(l => {
    const g = viu(new T.Group()), neon = lume.tine(aprins(l.canal ? culoarea(l.canal) : P.b, 1.7)), bucata = (geo, m, y, umbra) => { const q = new T.Mesh(geo, m); q.position.y = y; q.castShadow = !!umbra; q.receiveShadow = umbra === 2; g.add(q); };
    if (l.poarta) { bucata(cub(l.w, 1, 2), lume.tine(new T.MeshStandardMaterial({ color: 0x3a2d50, metalness: .5, roughness: .4 })), .5, 1); const dunga = cub(l.w + .04, .07, 2.04); for (let i = 0; i < 4; i++) bucata(dunga, neon, .12 + i * .25); lume.corp(cub(l.w + .3, .3, 2.3), mat.metal, { la: [l.din[0] + l.w / 2, l.din[1] + l.h + .05, 0] }); }
    else { bucata(cub(l.w, l.h, 2), mat.podea, l.h / 2, 2); bucata(cub(l.w + .04, .12, 2.06), neon, l.h * .4); const r = R.asaza('reflector', .45); r.rotation.x = Math.PI; g.add(r); } return g;
  });
  const butoane = n.butoane.map(b => { lume.model('buton', 1.1, b.x, b.y, .1, { axa: 'x' }); const m = lume.corp(new T.BoxGeometry(.8, .14, .8), aprins(culoarea(b.canal), 1.8), { la: [b.x, b.y + .26, .1] }); m.userData.viu = true; return m; });
  const manete = n.manete.map(b => { const g = lume.model('maneta', .95, b.x, b.y, -.2, { ry: Math.PI / 2 }), bec = lume.corp(new T.SphereGeometry(.16, 14, 10), aprins(culoarea(b.canal), .45), { la: [b.x, b.y + 1.25, -.2] }); g.userData.viu = bec.userData.viu = true; return { g, bec, culoare: new T.Color(culoarea(b.canal)) }; });
  const cutii = n.cutii.map(() => viu(R.asaza('cutie', 1.1, { umbra: true, primeste: true })));
  const monede = n.monede.map(m => { const c = m.cine ? TURCOAZ : ROZ, g = viu(new T.Group()), q = R.asaza('moneda', .85, { culori: { Gold: { culoare: c, emite: c, cat: .28, aspru: .25, metal: .45 } } }); q.position.y = -.42; g.add(q); g.position.set(m.x, m.y, .1); return g; });
  const usi = n.usi.map((u, i) => portal(lume, u, i ? TURCOAZ : ROZ));
  firma(lume, spre.intreg, P.a, 1.15, limita(usa, 5, n.lat - 5), n.usi[0][1] + 3.5, -.7); firma(lume, dela.nume, P.b, .7, Math.max(3, n.start[0][0] + 1), 4.1, -.9);
  eroi.forEach(e => e.incepe(lume.scena)); lume.lumineaza(mij, 8, 26, 17, 90); lume.inchide();

  return {
    lume,
    /* Pune piesele unde spun regulile. */
    arata(p, t, dt) {
      lifturi.forEach((g, i) => { const l = p.lifturi[i]; g.position.set(l.x + l.w / 2, l.y, 0); if (l.d.poarta) g.scale.y = l.h; });
      butoane.forEach((m, i) => { m.position.y = lin(m.position.y, n.butoane[i].y + (p.butoane[i] ? .1 : .26), 21.4, dt); });
      manete.forEach((m, i) => { const da = p.manete[i]; m.g.rotation.y = lin(m.g.rotation.y, da ? -Math.PI / 2 : Math.PI / 2, 13.4, dt); m.bec.material.color.copy(m.culoare).multiplyScalar(da ? 2.4 : .45); });
      cutii.forEach((g, i) => { const c = p.cutii[i]; g.position.set(c.x + c.w / 2, c.y, 0); });
      monede.forEach((g, i) => { g.visible = !p.luate[i]; g.rotation.y = t * 2 + i; g.position.y = n.monede[i].y + Math.sin(t * 2.4 + i) * .1; });
      usi.forEach((u, i) => { u.value = lin(u.value, p.eroi[i].laUsa ? 1 : 0, 7.67, dt); });
    },
  };
}
