/* Săritura văzută din trei locuri, încetinit, și clipul vertical de trimis prietenilor. */
import { numar } from '../../nucleu/dom.js';
import { v3, strans } from './unelte.js';
import { Intrerupt } from './scenariu.js';
import { buton, nota } from './ecrane.js';
const LAT = 720, INALT = 1280, STRIGAT = ['PE SPATE!', 'PLEOSC!', 'PE BURTĂ!', 'CA SELLY!'];

/* Pune corpul așa cum era la secunda t a săriturii. */
function laSecunda(s, t, com) { const c = s.cadre; let i = 1; while (i < c.length - 1 && c[i].t < t) i++; const a = c[i - 1], b = c[i], k = strans((t - a.t) / Math.max(1e-4, b.t - a.t)); s.corp.punStare(a.corp, b.corp, k); return com.lerpVectors(a.com, b.com, k); }

async function ruleaza(J, s, stop, laApa) {
  const { lume, regie, fir, sunet, ui } = J, film = s.cadre, apa = s.filmApa ?? film.at(-1).t, sfarsit = Math.min(film.at(-1).t, apa + (s.papusa ? 1.6 : 1)), l = s.lovit, c = v3(), a = v3(), b = v3(), i = regie.inalt, k = i ? 1 : .9; s.corp.ud(0); s.corp.expresie({ ras: .6 }); J.viu = null;
  const jos = Math.min(.8 * apa, (film.find(x => x.t > .3 && x.com.y < 5.5) ?? { t: .7 * apa }).t);
  /* de la, până la, viteza, câmpul, unde stă camera */
  const unghiuri = [[0, .5 * apa, .6, 52, () => [a.set(c.x + .5, c.y + 1.5, c.z - 2.7), b.set(c.x, c.y - .35, c.z + 1.2)]], [.3 * apa, .74 * apa, .45, 46, () => [a.set(c.x - 2.4, Math.max(.9, c.y - 3.6), c.z + 3.2), b.set(c.x, c.y + .1, c.z)]], [jos, sfarsit, .26, 46, () => [a.set(l.x - 3.9, 1.15, l.z + 3.3), b.set(l.x, Math.max(.7, .85 * c.y), l.z)]]];
  try {
    for (const [dela, pana, viteza, camp, unde] of unghiuri) {
      let t = dela, lovit = t > apa; laSecunda(s, t, c); ui.clipire(); regie.plan(unde, { camp: camp + (i ? 6 : -6) });
      const r = await fir.pana(dt => { t += dt * viteza; J.ritm = viteza; laSecunda(s, t, c); lume.loc.copy(c); if (!lovit && t >= apa) { lovit = true; s.corp.ud(1); lume.impact(l, s.forta, 14, s.ver !== 1); sunet.plescait(strans(s.forta)); laApa?.(); } return stop?.() ? 'stop' : t >= pana; }); if (r === 'stop') return;
    }
  } finally { J.ritm = 1; }
}

export async function reluare(J, s) {
  const { ui, regie, fir } = J, viu = J.viu, plan = regie.memo(); ui.ascundeHud(true); let ales = ''; const e = ui.reluare(); e.then(v => { ales = v; }, () => { ales = 'x'; });
  try { while (!ales) await ruleaza(J, s, () => ales); if (ales === 'clip') await clip(J, s); await fir.pana(() => true); } finally { ui.ascundeHud(false); J.ritm = 1; J.viu = viu; if (s.poza) s.corp.treci(s.poza, .01); regie.reia(plan); }
}

async function clip(J, s) {
  const { ui, fir, sunet, gazda } = J, p = document.createElement('canvas'); p.width = LAT; p.height = INALT; const x = p.getContext('2d'); let lovit = false, fisier = null, inreg = null; const scrie = (t, y, marime, ton = '#fff') => { x.font = `400 ${marime}px Anton`; x.fillStyle = ton; x.fillText(t, LAT / 2, y); };
  ui.seFilmeaza(true); J.cadrul([LAT, INALT]); J.dupaCadru = panza => { x.shadowBlur = 0; x.drawImage(panza, 0, 0, LAT, INALT); x.textAlign = 'center'; x.shadowColor = 'rgba(255,47,149,.9)'; x.shadowBlur = 24; scrie('SELLY: NIBIRU DIVE', 96, 46); if (lovit) { scrie(s.bomba ? 'BOMBĂĂĂ!' : STRIGAT[s.ver], 330, 104, s.ver === 3 ? '#ffe14d' : '#fff'); scrie('Scor ' + numar(s.puncte) + '', 425, 74); } };
  const tip = ['video/mp4;codecs=avc1.4d002a,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => window.MediaRecorder?.isTypeSupported(t));
  try {
    if (!tip) throw new Error('fără înregistrare'); const flux = p.captureStream(30); for (const t of sunet.flux()?.getAudioTracks() ?? []) flux.addTrack(t.clone()); inreg = new MediaRecorder(flux, { mimeType: tip, videoBitsPerSecond: 9e6 }); const bucati = [], gata = new Promise(g => { inreg.onstop = g; }); inreg.ondataavailable = e => { if (e.data.size) bucati.push(e.data); };
    inreg.start(500); await ruleaza(J, s, null, () => { lovit = true; }); await fir.stai(.5); inreg.stop(); await gata; const fel = tip.split(';')[0]; if (bucati.length) fisier = new File(bucati, 'selly-nibiru-dive.' + (fel.endsWith('mp4') ? 'mp4' : 'webm'), { type: fel });
  } catch (e) { if (e instanceof Intrerupt) throw e; console.warn('Clipul n-a ieșit:', e.message); } finally { if (inreg?.state === 'recording') inreg.stop(); inreg?.stream.getTracks().forEach(t => t.stop()); J.dupaCadru = null; ui.seFilmeaza(false); J.cadrul(null); }
  const trimite = fisier && /Android|iPhone|iPad/i.test(navigator.userAgent) && navigator.canShare?.({ files: [fisier] }), legatura = fisier && URL.createObjectURL(fisier);
  try {
    while (await ui.foaie(fisier ? 'Clipul e gata' : 'Clipul nu a ieșit', [nota(fisier ? 'Clip pe înalt, cum cer TikTok, Reels și Shorts.' : 'De aici nu se poate filma. Deschide jocul în Chrome.'), fisier && buton('ia', trimite ? 'Trimite clipul' : 'Descarcă clipul', { mare: true }), buton('', 'Înapoi')], { inapoi: false }) === 'ia') {
      if (trimite) await navigator.share({ files: [fisier] }).catch(() => {}); else { const a = document.createElement('a'); a.href = legatura; a.download = fisier.name; a.click(); gazda.mesaj('Clipul se descarcă.'); }
    }
  } finally { if (legatura) setTimeout(() => URL.revokeObjectURL(legatura), 6e4); }
}
