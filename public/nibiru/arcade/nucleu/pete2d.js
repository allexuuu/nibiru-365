/* Petele de lumină și trecerile de culoare, folosite de jocurile care desenează pe pânză.
   Trecerile se scriu pe un rând: loc, culoare, loc, culoare… */
export function panzaGoala(lat, inalt = lat) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(lat));
  c.height = Math.max(1, Math.round(inalt));
  return c;
}

export function treceri(gradient, ...rand) {
  for (let i = 0; i < rand.length; i += 2) gradient.addColorStop(rand[i], rand[i + 1]);
  return gradient;
}

/* Un pătrat cu o pată rotundă în mijloc, stinsă spre margini. */
export function pataRotunda(latura, ...rand) {
  const c = panzaGoala(latura), g = c.getContext('2d'), mijloc = latura / 2;
  g.fillStyle = treceri(g.createRadialGradient(mijloc, mijloc, 0, mijloc, mijloc, mijloc), ...rand);
  g.fillRect(0, 0, latura, latura);
  return c;
}

/* O fâșie luminată pe mijloc. „d” arată încotro se stinge: [x1, y1, x2, y2]. */
export function fasie(g, d, margine, centru) {
  return treceri(g.createLinearGradient(...d), 0, margine, .5, centru, 1, margine);
}

/* Următoarele litere se scriu centrate pe punctul dat, pe lat și pe înalt. */
export function centrat(g) {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
}
