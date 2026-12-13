// Ce rămâne pe disc: cheile, registrul (doar se adaugă) și copia de stare
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Joc } from './joc.mjs';

const citeste = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
function scrieAtomic(f, text, mod = 0o600) { const t = `${f}.${process.pid}.tmp`; fs.writeFileSync(t, text, { mode: mod }); fs.renameSync(t, f); }

// PIN-uri și secret: o singură dată, apoi aceleași la fiecare pornire
export function cheile(dosar) {
  fs.mkdirSync(dosar, { recursive: true });
  const f = path.join(dosar, 'cheie.json'), v = citeste(f); if (v?.secret && v.pinOrganizator && v.pinStand) return v;
  const pin = () => String(crypto.randomInt(1_000_000)).padStart(6, '0'); const a = pin(); let b; do b = pin(); while (b === a);
  const c = { pinOrganizator: a, pinStand: b, secret: crypto.randomBytes(32).toString('hex') };
  scrieAtomic(f, JSON.stringify(c, null, 2)); return c;
}

export class Disc {
  constructor(dosar) { this.dosar = dosar; fs.mkdirSync(dosar, { recursive: true }); this.fStare = path.join(dosar, 'stare.json'); this.fReg = path.join(dosar, 'registru.jsonl'); this.ultimulN = 0; this.deSalvat = null; for (const f of fs.readdirSync(dosar)) if (/^stare\.json\.\d+\.tmp$/.test(f)) fs.rmSync(path.join(dosar, f), { force: true }); } // o copie începută la o oprire bruscă ar ține texte șterse între timp
  // copia de stare, apoi tot ce a intrat în registru după ea
  incarca() {
    let S = citeste(this.fStare);
    if (!S && fs.existsSync(this.fStare)) fs.renameSync(this.fStare, this.fStare.replace('.json', `-stricata-${Date.now()}.json`));
    let text = ''; try { text = fs.readFileSync(this.fReg, 'utf8'); } catch {}
    for (const l of text.split('\n')) {
      if (!l) continue; let x; try { x = JSON.parse(l); } catch { continue; } // ultimul rând poate fi tăiat de o oprire bruscă
      if (!S) { if (x.m?.tot) S = Joc.aplica(null, x); } else if (x.n > S.n) S = Joc.aplica(S, x);
    }
    this.fd = fs.openSync(this.fReg, 'a', 0o600); if (text && !text.endsWith('\n')) fs.writeSync(this.fd, '\n');
    return S;
  }
  // disc plin: jocul merge mai departe din memorie, dar spunem în terminal
  scrie(linie) { try { fs.writeSync(this.fd, JSON.stringify(linie) + '\n'); } catch (e) { console.error('NU POT SCRIE PE DISC:', e.message); } }
  salveaza(S) { if (S.n === this.ultimulN) return; scrieAtomic(this.fStare, JSON.stringify(S)); this.ultimulN = S.n; }
  inchide(S) { this.salveaza(S); fs.closeSync(this.fd); }
}
