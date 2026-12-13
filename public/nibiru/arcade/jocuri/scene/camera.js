/* Camera din drumuri: îi ține pe amândoi în cadru; pe telefonul ținut în picioare îl urmărește pe cel ales. La final se apropie de ei. */
const limita = (v, a, b) => Math.max(a, Math.min(b, v));
export class Camera {
  #loc = null; #zgaltaie = 0;
  constructor(cam) { this.cam = cam; }
  reia() { this.#loc = null; }
  zgaltaie(cat) { this.#zgaltaie = cat; }
  get x() { return this.#loc?.x ?? 0; } get y() { return this.#loc?.y ?? 0; }
  pas(dt, p, { urmareste, cine, ceata }) {
    const { cam } = this, { lat, inalt } = p.nivel, asp = cam.aspect, final = p.sfarsit === 'ajuns', [a, b] = p.eroi; let x, y, v;
    if (urmareste && asp < 1.5 && !final) { const e = p.eroi[cine]; v = asp < 1 ? 17 : 13; x = e.x + .35; y = e.y + 2; }
    else { const st = Math.min(a.x, b.x) - 5, dr = Math.max(a.x, b.x) + 5.7, jos = Math.min(a.y, b.y) - 3.2, sus = Math.max(a.y, b.y) + 5.4; v = Math.max(12, (dr - st) / asp, sus - jos); x = (st + dr) / 2; y = (jos + sus) / 2; }
    v = Math.min(v, Math.max(inalt + 1, (lat + 1) / asp)); if (final) v = Math.max(9, v * .72);
    /* nu se uită dincolo de marginile drumului */
    const jl = v * asp / 2, ji = v / 2; x = jl * 2 >= lat + 2 ? lat / 2 : limita(x, jl - 1, lat + 1 - jl); y = ji * 2 >= inalt + 1.6 ? ji - 1.6 : limita(y, ji - 1.6, inalt - ji + .6);
    const l = this.#loc ??= { x, y, v }, k = 1 - Math.exp(-dt * (final ? 1.6 : 3.4)); l.x += (x - l.x) * k; l.y += (y - l.y) * k; l.v += (v - l.v) * k;
    const d = l.v / 2 / Math.tan(cam.fov * Math.PI / 360), z = this.#zgaltaie > 0 ? (Math.random() - .5) * this.#zgaltaie * .6 : 0; this.#zgaltaie = Math.max(0, this.#zgaltaie - dt);
    cam.position.set(l.x + z, l.y + 1.3 + z, d); cam.lookAt(l.x + z, l.y, 0); ceata.near = d + 12; ceata.far = d + 130;
  }
}
