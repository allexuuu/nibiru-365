/* Avionul lui Selly: un avion mic din bibliotecă, îngrășat și scurtat ca o jucărie, îmbrăcat cu poza „jet.webp” (cele două părți ale ei = stânga și dreapta avionului). */
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { cuContur } from './resurse.js';

const LUNG = 6.6, SUS = 2.2, INALT = 3.3;
/* Locuri din poză cu o singură culoare: negru lucios, negru, auriu închis. */
const GEAM = [.004, .004], TURBINA = [.02, .004], ARIPA = [.004, .012];

export function avionul(model, poza) {
  const loc = [], uv = [], plat = [], v = [new T.Vector3(), new T.Vector3(), new T.Vector3()], a = new T.Vector3(), b = new T.Vector3(), n = new T.Vector3();
  model.updateMatrixWorld(true);
  model.traverse(o => {
    if (!o.isMesh) return; let nume = ''; for (let p = o; p; p = p.parent) nume += ' ' + p.name; nume = (nume + ' ' + o.material.name).toLowerCase();
    const aripa = /wing|tail/.test(nume), turbina = /turbine/.test(nume), geam = /window/.test(nume), p = o.geometry.attributes.position, ix = o.geometry.index, cate = ix ? ix.count : p.count, gros = aripa ? .24 : turbina ? .46 : .6;
    for (let i = 0; i < cate; i += 3) {
      v.forEach((q, k) => q.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld));
      const inBord = geam && (v[0].z + v[1].z + v[2].z) / 3 > -8, sticla = geam && !inBord;
      /* botul spre dreapta; burta se lățește, partea de sus se turtește */
      for (const q of v) q.set(-(q.z - .04) * .29, q.y < 4.6 ? (q.y - 3.4) * .68 : .816 + (q.y - 4.6) * .42, q.x * gros * (sticla ? 1.02 : 1));
      n.crossVectors(a.subVectors(v[1], v[0]), b.subVectors(v[2], v[0])).normalize(); const spate = n.z < 0;
      for (const q of v) {
        loc.push(q.x, q.y, q.z); plat.push(n.x, n.y, n.z);
        uv.push(...sticla ? GEAM : turbina && !/connector/.test(nume) ? TURBINA : aripa || Math.abs(n.y) > .97 ? ARIPA : [.5 + (spate ? -1 : 1) * q.x / LUNG, (spate ? 0 : .5) + (1 - (SUS - q.y) / INALT) * .5]);
      }
    }
  });
  /* Netezește lumina între fețe vecine, dar păstrează muchiile tari (unghi peste ~53°). */
  const cate = loc.length / 3, vecini = new Map(), neted = new Float32Array(loc.length); for (let i = 0; i < cate; i++) { const k = [0, 1, 2].map(j => Math.round(loc[i * 3 + j] * 500)).join(); vecini.has(k) ? vecini.get(k).push(i) : vecini.set(k, [i]); }
  for (const l of vecini.values()) for (const i of l) { a.fromArray(plat, i * 3); n.set(0, 0, 0); for (const j of l) { b.fromArray(plat, j * 3); if (a.dot(b) > .6) n.add(b); } n.normalize().toArray(neted, i * 3); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(loc, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new T.BufferAttribute(neted, 3)); geo.computeBoundingSphere();
  return [{ geo, mat: cuContur(new T.MeshStandardMaterial({ map: poza, roughness: .42, metalness: .2, envMapIntensity: .85, emissive: '#ffffff', emissiveMap: poza, emissiveIntensity: .24 }), new T.Color(.5, .36, .1), 2.4) }];
}
