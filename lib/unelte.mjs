// Unelte mici: erori cu mesaj pentru om, coduri care se schimbă, ora României
import crypto from 'node:crypto';

export class Eroare extends Error {
  constructor(http, cod, mesaj, extra) { super(mesaj); this.http = http; this.cod = cod; this.extra = extra; }
}

const LITERE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // fără I, L, O, 0, 1: se citesc greșit
export const litere = n => Array.from({ length: n }, () => LITERE[crypto.randomInt(LITERE.length)]).join('');
export const amprenta = s => crypto.createHash('sha256').update(String(s)).digest('hex');
// comparație în timp constant, indiferent de lungime
export const egal = (a, b) => crypto.timingSafeEqual(Buffer.from(amprenta(a)), Buffer.from(amprenta(b)));

/* ---------- codul de pe bon: id scurt + 6 cifre care se schimbă la 30 s ---------- */
export const FEREASTRA = 30_000;
const cifre = (secret, scurt, fereastra) => // „scurt” e codul bonului sau cheia cardului
  String(crypto.createHmac('sha256', secret).update(`${scurt}|${fereastra}`).digest().readUInt32BE(0) % 1_000_000).padStart(6, '0');
export const codBon = (secret, scurt, acum) => `${scurt}-${cifre(secret, scurt, Math.floor(acum / FEREASTRA))}`;
export function citesteCod(text) { const m = String(text ?? '').toUpperCase().match(/([A-Z0-9]{4})\s*-?\s*(\d{6})(?!\d)/); return m && { scurt: m[1], cifre: m[2] }; }
// valid: fereastra curentă sau cea dinainte. expirat: a fost bun în ultima oră. gresit: nu l-am dat noi.
export function stareCod(secret, scurt, c, acum) {
  const f = Math.floor(acum / FEREASTRA);
  for (let i = 0; i < 120; i++) if (egal(cifre(secret, scurt, f - i), c)) return i < 2 ? 'valid' : 'expirat';
  return 'gresit';
}

/* ---------- codul de pe cardul Nibiru: NC + 4 semne + 6 cifre. Cheia are și numărul de folosiri, deci după o încasare codul se schimbă pe loc ---------- */
export const codCard = (secret, scurt, nr, acum) => `NC-${scurt}-${cifre(secret, `card|${scurt}|${nr}`, Math.floor(acum / FEREASTRA))}`;
export const stareCard = (secret, scurt, nr, c, acum) => stareCod(secret, `card|${scurt}|${nr}`, c, acum);
export const eCard = text => /^\s*NC\s*-\s*[A-Z0-9]{4}\s*-/i.test(String(text ?? ''));
export function citesteCard(text) { const m = /^(?:NC\s*-?\s*)?([A-Z0-9]{4})\s*-?\s*(\d{6})$/.exec(String(text ?? '').toUpperCase().trim()); return m && { scurt: m[1], cifre: m[2] }; } // casierul îl poate scrie și fără NC

/* ---------- semnături pentru cookie-urile de organizator și stand ---------- */
export const semneaza = (secret, text) => crypto.createHmac('sha256', secret).update(text).digest('base64url');

/* ---------- ora României, oriunde ar rula serverul ---------- */
const F = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bucharest', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
function parti(ms) { const p = {}; for (const x of F.formatToParts(ms)) p[x.type] = x.value; return p; }
export const ora = ms => { const p = parti(ms); return `${p.hour}:${p.minute}`; };
export const zi = ms => { const p = parti(ms); return `${p.year}-${p.month}-${p.day}`; };
// miezul nopții (ora României) cu care începe ziua aaaa-ll-zz
export function inceputZi(data) {
  const [a, l, z] = data.split('-').map(Number), utc = Date.UTC(a, l - 1, z), p = parti(utc);
  const decalaj = Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute) - utc;
  return utc - decalaj;
}
export const ziPlus = (data, n) => new Date(Date.parse(data + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
// săptămâna începe luni; cheia ei e ziua de luni
export function saptamana(ms) { const d = zi(ms), w = (new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7, luni = ziPlus(d, -w); return { cheie: luni, sfarsit: inceputZi(ziPlus(luni, 7)) }; }

/* ---------- text venit de la oameni sau de la AI: o linie, fără marcaje, lungime limitată ---------- */
export function curat(v, max) {
  if (v === null || v === undefined || typeof v === 'object') return '';
  return Array.from(String(v).normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}<>]/gu, ' ').replace(/\s+/g, ' ').trim()).slice(0, max).join('').trim();
}
export const intreg = (v, min, max, implicit) => { const n = Math.round(Number(v)); return Number.isFinite(n) && v !== null && v !== '' ? Math.min(max, Math.max(min, n)) : implicit; };
export function legatura(v) { try { const u = new URL(String(v)); return u.protocol === 'https:' || u.protocol === 'http:' ? u.href.slice(0, 300) : ''; } catch { return ''; } }
