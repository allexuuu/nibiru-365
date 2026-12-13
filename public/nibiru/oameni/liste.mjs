// Ce se poate alege pe fișa din „Cu cine mergi?”. Aceleași liste pe telefon și pe server; pe server stau doar codurile.
const L = o => Object.entries(o).map(([cod, nume]) => ({ cod, nume }));
export const FESTIVALURI = [{ cod: 'beach', nume: 'Beach, Please! 2027', scurt: 'Beach, Please!' }, { cod: 'nibiru', nume: 'Nibiru 2027', scurt: 'Nibiru' }];
export const CAUT = L({ prieteni: 'Prieteni', drum: 'Drum împreună', grup: 'Grup la concerte' });
export const LIMBI = L({ ro: 'română', en: 'engleză', fr: 'franceză', de: 'germană', it: 'italiană', es: 'spaniolă', hu: 'maghiară', uk: 'ucraineană', ru: 'rusă', bg: 'bulgară', pl: 'poloneză', pt: 'portugheză' });
export const SEMNE = L({ singur: 'Încă nu am grup', grup: 'Am deja un grup', prima: 'Prima dată la festival', masina: 'Vin cu mașina', avion: 'Vin cu avionul', tren: 'Vin cu trenul', cort: 'Stau la cort', hotel: 'Stau la hotel' });
export const MOTIVE = L({ mesaje: 'Mesaje nepotrivite', bani: 'Cere bani', minor: 'Pare sub 18 ani', altcineva: 'Se dă drept altcineva', altceva: 'Altceva' });
export const MAX_SEMNE = 3, MAX_TEXT = 500, NUME_MIN = 2, NUME_MAX = 16;
export const numeDin = (lista, cod) => lista.find(x => x.cod === cod)?.nume ?? '';

// nume care s-ar da drept noi: aceleași litere, fără semne, spații și înlocuiri (ı, l în loc de i)
const DE_LA_NOI = /nibiru|organi[zs]at|organizer|admin|moderator|oficia[il]|beachp[il]ea|нибиру|организат|админ|модератор/u, MESERII = /^(staff|suport|support|securitatea?|politia|jandarmeria|echipa|sistem|system|exemp[il]u)$/u;
const oase = t => t.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[ıl]/g, 'i').replace(/ø/g, 'o').replace(/đ/g, 'd');
const seDaDreptNoi = n => DE_LA_NOI.test(oase(n).replace(/[ -]/g, '')) || n.split(/[ -]/).some(c => MESERII.test(oase(c)) || MESERII.test(c.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()));
// un singur alfabet (altfel „А” chirilic trece drept „A”) și fără literele fonetice care imită altele
const ALFABETE = [/\p{Script=Latin}/u, /\p{Script=Cyrillic}/u, /\p{Script=Greek}/u], FONETICE = /[\u0250-\u0258\u025a-\u02ff\u1d00-\u1dbf\u2c60-\u2c7f\ua720-\ua7ff\uab30-\uab6f]/u;

// numele de pe cartonaș: 2–16 litere, cu spațiu sau cratimă între ele. Întoarce numele curat sau '' dacă nu e bun
export function numeBun(v) {
  if (typeof v !== 'string' || v.length > 80) return ''; const n = v.normalize('NFKC').replace(/\s+/g, ' ').trim(), cate = [...n].length;
  return cate >= NUME_MIN && cate <= NUME_MAX && /^\p{L}\p{M}?(?:[ -]?\p{L}\p{M}?)*$/u.test(n) && !/[ᅟᅠㅤﾠ]|www|https?|insta|snap|telegram|whats ?app|tik ?tok|only ?fans|facebook|discord|gmail|yahoo|revolut|paypal/iu.test(n) && !FONETICE.test(n) && ALFABETE.filter(a => a.test(n)).length < 2 && !seDaDreptNoi(n) ? n : '';
}
