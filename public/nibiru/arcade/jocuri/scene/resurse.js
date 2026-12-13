/* Încarcă modelele și imaginile jocului și le dă gata de așezat: la mărimea cerută, cu picioarele pe pământ și vopsite în culorile nivelului. */
import * as T from '/nibiru/arcade/biblioteci/three/three.module.min.js';
import { GLTFLoader } from '/nibiru/arcade/biblioteci/three/extra/GLTFLoader.js';
import { aprins } from './materiale.js';
const MODELE = ['astronaut', 'festivalier', 'festivaliera', 'public1', 'public2', 'public3', 'scena1', 'scena2', 'scena3', 'scena4', 'roata', 'palmier1', 'palmier2', 'boxa1', 'boxa2', 'reflector', 'duba', 'taraba', 'maneta', 'buton', 'cutie', 'moneda', 'butoi', 'cort'];
/* [fișier, se repetă, e imagine color (nu relief)] */
const POZE = { minge: ['minge.webp', 0, 1], abtibild: ['abtibild.jpg', 0, 1], mascota: ['mascota.webp', 0, 1], planeta: ['planeta.webp', 0, 1], cer: ['cer.jpg', 0, 1], podea: ['podea.jpg', 1, 1], podeaRelief: ['podea-relief.jpg', 1, 0], metal: ['metal.jpg', 1, 1], metalRelief: ['metal-relief.jpg', 1, 0], nisip: ['nisip.jpg', 1, 1], nisipRelief: ['nisip-relief.jpg', 1, 0] };

export async function resurse(baza, laPas) {
  const glb = new GLTFLoader(), poza = new T.TextureLoader(), modele = {}, poze = {}, tot = MODELE.length + Object.keys(POZE).length; let gata = 0; const unu = () => laPas(++gata / tot);
  await Promise.all([
    ...MODELE.map(async n => { modele[n] = await glb.loadAsync(`${baza}m/${n}.glb`); unu(); }),
    ...Object.entries(POZE).map(async ([n, [f, repeta, culoare]]) => { const t = poze[n] = await poza.loadAsync(`${baza}m/${f}`); if (culoare) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = repeta ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.anisotropy = 4; unu(); }),
  ]);
  return new Resurse(modele, poze);
}

class Resurse {
  #variante = new Map(); #masuri = new Map();
  constructor(modele, poze) { this.modele = modele; this.poze = poze; }
  /* Schimbă materialele după nume: { Nume: { glow, k } | { culoare, aspru, metal, emite, cat } } sau { '*': { intuneca: .5 } } pentru toate. */
  vopseste(obiect, culori) {
    const nou = m => {
      const c = culori[m.name] ?? culori['*']; if (!c) return m; if (c.glow !== undefined) return aprins(c.glow, c.k ?? 2);
      const v = m.clone(); if (c.culoare !== undefined) v.color.set(c.culoare); if (c.intuneca) v.color.multiplyScalar(c.intuneca); if (c.aspru !== undefined) v.roughness = c.aspru; if (c.metal !== undefined) v.metalness = c.metal; if (c.emite !== undefined) { v.emissive.set(c.emite); v.emissiveIntensity = c.cat ?? 1; } return v;
    };
    const facute = new Map(), da = m => facute.get(m) ?? facute.set(m, nou(m)).get(m);
    obiect.traverse(x => { if (x.isMesh) x.material = Array.isArray(x.material) ? x.material.map(da) : da(x.material); }); return obiect;
  }
  /* Modelul adus la mărimea cerută pe o axă, centrat, cu baza la zero. Copiile împart geometria și materialele. */
  asaza(nume, marime, { axa = 'y', culori, umbra = false, primeste = false } = {}) {
    const cheie = nume + (culori ? JSON.stringify(culori) : ''); let sursa = this.#variante.get(cheie);
    if (!sursa) { sursa = this.modele[nume].scene; if (culori) sursa = this.vopseste(sursa.clone(true), culori); this.#variante.set(cheie, sursa); }
    let m = this.#masuri.get(nume); if (!m) { const b = new T.Box3().setFromObject(sursa); m = { b, s: b.getSize(new T.Vector3()), c: b.getCenter(new T.Vector3()) }; this.#masuri.set(nume, m); }
    const miez = sursa.clone(true), scara = new T.Group(), afara = new T.Group(), k = marime / m.s[axa];
    miez.position.sub(new T.Vector3(m.c.x, m.b.min.y, m.c.z)); scara.add(miez); scara.scale.setScalar(k); afara.add(scara); afara.userData.marime = m.s.clone().multiplyScalar(k);
    if (umbra || primeste) miez.traverse(x => { if (x.isMesh) { x.castShadow = umbra; x.receiveShadow = primeste; } });
    return afara;
  }
  opreste() {
    const arunca = new Set(), mat = m => { arunca.add(m); for (const k in m) if (m[k]?.isTexture) arunca.add(m[k]); };
    const toate = o => o.traverse(x => { if (x.isMesh) { arunca.add(x.geometry); [x.material].flat().forEach(mat); } });
    Object.values(this.modele).forEach(g => toate(g.scene)); this.#variante.forEach(toate); Object.values(this.poze).forEach(t => arunca.add(t));
    for (const x of arunca) { x.dispose(); x.image?.close?.(); } this.#variante.clear();
  }
}
