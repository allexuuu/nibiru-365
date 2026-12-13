// Partea de web: fișiere statice, antete de siguranță, limite, citirea cererii
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
import { Eroare } from './unelte.mjs';
const gzip = promisify(zlib.gzip);

const TIPURI = {
  html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8', txt: 'text/plain; charset=utf-8', md: 'text/plain; charset=utf-8',
  svg: 'image/svg+xml', webmanifest: 'application/manifest+json', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', ico: 'image/x-icon',
  woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg', mp4: 'video/mp4', webm: 'video/webm',
  glb: 'model/gltf-binary', gltf: 'model/gltf+json', wasm: 'application/wasm', hdr: 'application/octet-stream', tflite: 'application/octet-stream', bin: 'application/octet-stream'
};
const TEXT = new Set(['html', 'css', 'js', 'mjs', 'json', 'txt', 'md', 'svg', 'webmanifest', 'gltf', 'glb', 'wasm']); // se trimit strânse; modelele 3D scad cu o treime, WebAssembly la o treime
const PROASPETE = new Set(['html', 'css', 'js', 'mjs', 'json', 'webmanifest']); // se întreabă mereu dacă s-au schimbat

/* ---------- antete ---------- */
const csp = x => Object.entries({ 'default-src': "'self'", 'script-src': "'self' 'unsafe-inline'", 'style-src': "'self' 'unsafe-inline'", 'img-src': "'self' data: blob:", 'font-src': "'self' data:", 'media-src': "'self' blob: data:", 'connect-src': "'self'", 'worker-src': "'self' blob:", 'frame-src': "'self'", 'object-src': "'none'", 'base-uri': "'self'", 'form-action': "'self'", 'frame-ancestors': "'self'", ...x }).map(([k, v]) => `${k} ${v}`).join('; ');
const CSP = csp({});
// arhiva are nevoie de mai mult: modelele 3D se despachetează cu WebAssembly, jocurile au muzică de pe YouTube și Spotify, oglinda cere MediaPipe
const YT = 'https://www.youtube.com https://www.youtube-nocookie.com https://open.spotify.com';
const CSP_NIBIRU = csp({
  'script-src': `'self' 'unsafe-inline' 'wasm-unsafe-eval' blob: https://cdn.jsdelivr.net ${YT} https://s.ytimg.com https://embed-cdn.spotifycdn.com`, 'style-src': "'self' 'unsafe-inline' https://fonts.googleapis.com", 'font-src': "'self' data: https://fonts.gstatic.com",
  'img-src': "'self' data: blob: https:", 'connect-src': "'self' data: blob: https://cdn.jsdelivr.net", 'frame-src': `'self' ${YT}`
});
export function antete(cale) {
  const nibiru = cale.startsWith('/nibiru'), camera = nibiru || ['/stand', '/stand.html', '/casa', '/casa.html'].includes(cale);
  return {
    'content-security-policy': nibiru ? CSP_NIBIRU : CSP, 'x-content-type-options': 'nosniff', 'x-frame-options': 'SAMEORIGIN', 'referrer-policy': 'strict-origin-when-cross-origin',
    'permissions-policy': `camera=(${camera ? 'self' : ''}), microphone=(), geolocation=(), payment=()`
  };
}

/* ---------- fișiere statice ---------- */
export class Fisiere {
  constructor(radacina) { this.radacina = fs.realpathSync(radacina); this.cache = new Map(); this.ocupat = 0; }
  async gaseste(cale) {
    let c; try { c = decodeURIComponent(cale); } catch { return null; }
    if (/[\0\\]/.test(c) || c.split('/').some(p => p.startsWith('.'))) return null; // fără .., fără fișiere ascunse
    const f = path.join(this.radacina, c); let real, st;
    try { real = await fs.promises.realpath(f); st = await fs.promises.stat(real); } catch { return null; }
    if (real !== this.radacina && !real.startsWith(this.radacina + path.sep)) return null;
    if (st.isDirectory()) { if (!c.endsWith('/')) return fs.existsSync(path.join(real, 'index.html')) ? { mutat: cale + '/' } : null; return this.gaseste(cale + 'index.html'); }
    return st.isFile() && !c.endsWith('/') ? { f: real, st } : null;
  }
  // ține în memorie ce e cerut de toată sala deodată; gzip se face o singură dată
  corp(f, st, strans) {
    const k = `${f}|${st.mtimeMs}|${st.size}|${strans}`; let p = this.cache.get(k);
    if (!p) {
      if (this.ocupat > 250e6) { this.cache.clear(); this.ocupat = 0; } this.ocupat += st.size;
      p = fs.promises.readFile(f).then(b => (strans ? gzip(b, { level: 8 }) : b)); p.catch(() => this.cache.delete(k)); this.cache.set(k, p);
    }
    return p;
  }
  async trimite(req, res, cale, anteteCale = cale) {
    const g = await this.gaseste(cale); if (!g) return false;
    if (g.mutat) { res.writeHead(301, { location: g.mutat }).end(); return true; }
    const { f, st } = g, ext = path.extname(f).slice(1).toLowerCase(), h = { ...antete(anteteCale), 'content-type': TIPURI[ext] ?? 'application/octet-stream', 'cache-control': PROASPETE.has(ext) ? 'no-cache' : 'public, max-age=3600' };
    const strans = TEXT.has(ext) && st.size > 1000 && st.size < 20e6 && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '');
    if (TEXT.has(ext)) h.vary = 'accept-encoding'; else h['accept-ranges'] = 'bytes';
    h.etag = `"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}${strans ? '-g' : ''}"`;
    const are = (req.headers['if-none-match'] ?? '').split(',').map(x => x.trim().replace(/^W\//, ''));
    if (are.includes(h.etag)) { res.writeHead(304, h).end(); return true; }
    // Safari pe iPhone cere sunetul pe bucăți
    const m = !TEXT.has(ext) && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? ''); let a = 0, b = st.size - 1;
    if (m && (m[1] || m[2])) {
      if (m[1]) { a = +m[1]; if (m[2]) b = Math.min(b, +m[2]); } else a = Math.max(0, st.size - +m[2]);
      if (a > b) { res.writeHead(416, { ...h, 'content-range': `bytes */${st.size}` }).end(); return true; }
      res.writeHead(206, { ...h, 'content-range': `bytes ${a}-${b}/${st.size}`, 'content-length': b - a + 1 });
      if (req.method === 'HEAD') res.end(); else fs.createReadStream(f, { start: a, end: b }).on('error', () => res.destroy()).pipe(res); return true;
    }
    if (st.size < 20e6) { const corp = await this.corp(f, st, strans); if (strans) h['content-encoding'] = 'gzip'; res.writeHead(200, { ...h, 'content-length': corp.length }); res.end(req.method === 'HEAD' ? undefined : corp); return true; }
    res.writeHead(200, { ...h, 'content-length': st.size }); if (req.method === 'HEAD') res.end(); else fs.createReadStream(f).on('error', () => res.destroy()).pipe(res); return true;
  }
}

/* ---------- limite: o găleată cu jetoane pe cheie ---------- */
export class Limita {
  constructor(plin, peSecunda) { this.plin = plin; this.v = peSecunda; this.m = new Map(); setInterval(() => { const t = Date.now(); for (const [k, x] of this.m) if (t - x.la > 600_000) this.m.delete(k); }, 60_000).unref(); }
  ia(k, n = 1) { const t = Date.now(), x = this.m.get(k) ?? { j: this.plin, la: t }; x.j = Math.min(this.plin, x.j + ((t - x.la) / 1000) * this.v); x.la = t; this.m.set(k, x); if (x.j < n) return false; x.j -= n; return true; }
}

// În spatele unui tunel toată lumea pare să vină de pe laptop. Adresa adevărată e în antet,
// dar o credem doar când legătura chiar vine de pe acest calculator.
export function adresaReala(deLa, antet) {
  const a = String(deLa ?? '').replace(/^::ffff:/, ''), local = a === '127.0.0.1' || a === '::1', cf = String(antet['cf-connecting-ip'] ?? '').trim();
  return local && net.isIP(cf) ? cf : a;
}

export const MAX_CORP = 10 * 1024;
export async function citesteCorp(req, max = MAX_CORP) { // max: doar adresele care primesc o poză cer mai mult
  const prea = () => new Eroare(413, 'prea_mare', 'Cererea e prea mare.');
  if (+req.headers['content-length'] > max) throw prea();
  const buc = []; let n = 0; for await (const b of req.iterator({ destroyOnReturn: false })) { if ((n += b.length) > max) throw prea(); buc.push(b); }
  if (!n) return {};
  if (!/^application\/json\b/i.test(req.headers['content-type'] ?? '')) throw new Eroare(415, 'tip', 'Trimite datele ca JSON.');
  let d; try { d = JSON.parse(Buffer.concat(buc).toString('utf8')); } catch { throw new Eroare(400, 'json', 'Cererea nu se poate citi.'); }
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Eroare(400, 'json', 'Cererea nu se poate citi.');
  return d;
}
export function cookie(req, nume) { for (const p of (req.headers.cookie ?? '').split(';')) { const i = p.indexOf('='); if (i > 0 && p.slice(0, i).trim() === nume) return p.slice(i + 1).trim(); } return ''; }
export function json(res, cod, corp, h = {}) { const b = Buffer.from(JSON.stringify(corp)); res.writeHead(cod, { 'content-type': 'application/json; charset=utf-8', 'content-length': b.length, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...h }); res.end(b); }
