// Zodiacul: de distracție. Nu se amestecă nicăieri cu planetele și nu pleacă de pe telefon.
// Semn: [nume, perioada, element, stelele, liniile, ce aduce în gașcă]
const S = [
  ['Berbec', '21 martie – 20 aprilie', 'foc', [[12, 64], [40, 40], [70, 38], [88, 50]], '0-1-2-3', 'pornește primul, apoi întreabă încotro'],
  ['Taur', '21 aprilie – 21 mai', 'pamant', [[10, 16], [42, 48], [52, 62], [60, 48], [88, 12], [68, 76], [82, 88]], '0-1-2-3-4 2-5-6', 'știe unde se mănâncă bine'],
  ['Gemeni', '22 mai – 21 iunie', 'aer', [[28, 12], [32, 46], [26, 86], [58, 14], [60, 48], [66, 88], [12, 52], [80, 44]], '0-1-2 3-4-5 6-1-4-7', 'povestește și partea pe care n-a văzut-o'],
  ['Rac', '22 iunie – 22 iulie', 'apa', [[50, 12], [50, 48], [22, 82], [80, 78]], '0-1-2 1-3', 'are gustări pentru toți'],
  ['Leu', '23 iulie – 22 august', 'foc', [[34, 12], [18, 22], [20, 40], [36, 48], [36, 70], [78, 66], [92, 84], [72, 46]], '0-1-2-3-4-5-6 5-7-3', 'iese bine în toate pozele'],
  ['Fecioară', '23 august – 22 septembrie', 'pamant', [[10, 26], [32, 34], [52, 46], [72, 34], [56, 70], [38, 86], [82, 74], [90, 14]], '0-1-2-3-7 2-4-5 4-6', 'are listă, și lista e bună'],
  ['Balanță', '23 septembrie – 22 octombrie', 'aer', [[50, 12], [22, 42], [76, 40], [28, 84], [82, 82]], '3-1-0-2-4 1-2', 'cântărește tot, inclusiv la shaorma'],
  ['Scorpion', '23 octombrie – 21 noiembrie', 'apa', [[18, 12], [12, 28], [18, 46], [36, 36], [50, 54], [56, 74], [68, 88], [86, 86], [90, 70]], '0-3-1 2-3-4-5-6-7-8', 'știe, dar nu zice'],
  ['Săgetător', '22 noiembrie – 21 decembrie', 'foc', [[22, 46], [44, 28], [64, 40], [68, 70], [30, 72], [84, 24], [90, 56], [8, 62]], '0-1-2-3-4-0-7 2-5 2-6-3', 'a greșit drumul și a ieșit mai bine'],
  ['Capricorn', '22 decembrie – 20 ianuarie', 'pamant', [[8, 24], [48, 40], [92, 20], [74, 60], [46, 84], [24, 54]], '0-1-2-3-4-5-0', 'ajunge cu zece minute mai devreme'],
  ['Vărsător', '21 ianuarie – 19 februarie', 'aer', [[8, 42], [28, 30], [46, 40], [62, 24], [76, 44], [60, 60], [78, 76], [94, 86]], '0-1-2-3-4-5-6-7', 'are o idee care încă nu are nume'],
  ['Pești', '20 februarie – 20 martie', 'apa', [[10, 22], [20, 10], [32, 18], [24, 32], [42, 62], [60, 88], [74, 54], [84, 28], [96, 34], [90, 48]], '3-0-1-2-3-4-5-6-7-8-9-6', 'visează cu ochii deschiși, la refren']
];
export const SEMNE = S.map(([nume, perioada, element, stele, linii, aduce]) => ({ nume, perioada, element, stele, linii: linii.split(' ').map(l => l.split('-').map(Number)), aduce }));
const GANDURI = [
  'Azi ai chef de drum. Ia-l pe cel lung, dar anunță pe cineva.', 'Cineva îți va cere încărcătorul. Dă-i-l, dar ține minte cui.', 'Nu tot ce e urgent e și al tău.', 'Prima idee de azi e bună. A doua e mai amuzantă.',
  'Ascultă o piesă pe care ai sărit-o mereu. Poate aștepta momentul.', 'Azi câștigi dacă pleci cu zece minute mai devreme.', 'O să râzi de ceva ce ieri te enerva.', 'Spune „da” la prima invitație cu mâncare.',
  'Scrie-i cuiva cu care n-ai mai vorbit din vară.', 'Ai răbdare la coadă. Acolo se spun cele mai bune povești.', 'Azi e zi de ascultat, nu de explicat.', 'Pune telefonul jos la o singură melodie. Se simte altfel.',
  'O glumă proastă, spusă la timp, salvează seara.', 'Cineva te ia drept exemplu. Măcar la ora asta.', 'Nu căuta semne. Ăsta a fost singurul.', 'Fă ordine într-un singur sertar. Restul poate aștepta.',
  'Azi ești persoana care știe unde e ieșirea.', 'Schimbă drumul spre casă. Doar ca să vezi ce e acolo.', 'Cere ajutor o dată. Se oferă mai mulți decât crezi.', 'Un „mulțumesc” spus azi se întoarce până vineri.',
  'Ce cauți e în buzunarul celălalt.', 'Azi cânți refrenul greșit și nimeni nu observă.', 'Începe cu partea ușoară. Și aia contează.', 'Seara de azi e mai lungă decât pare. Ia o haină.',
  'Nu ești în întârziere. Ești în culise.', 'Lasă pe altcineva să aleagă muzica. O singură dată.', 'O întrebare bună face azi cât zece răspunsuri.', 'Fă o poză doar pentru tine. Nu o trimite nimănui.'
];
export const CULORI = ['verde', 'auriu', 'portocaliu', 'albastru', 'roz', 'alb', 'mov', 'turcoaz', 'roșu'];
const ziua = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
export const gandul = (i, d) => ({ text: GANDURI[(ziua(d) * 5 + i * 9) % GANDURI.length], culoare: CULORI[(ziua(d) * 4 + i * 7) % CULORI.length] });
const PERECHI = {
  'foc foc': 'Doi oameni, trei planuri și niciun loc de stat jos.', 'foc pamant': 'Unul aprinde, celălalt știe unde e extinctorul.', 'aer foc': 'Unul are ideea, celălalt a plecat deja s-o facă.', 'apa foc': 'Iese abur. Adică spectacol.',
  'pamant pamant': 'Ajungeți amândoi la timp și vă felicitați.', 'aer pamant': 'Unul zboară, celălalt ține sfoara.', 'apa pamant': 'Serile voastre au pătură, ceai și zero grabă.',
  'aer aer': 'Vorbiți până se strânge scena. Apoi încă puțin.', 'aer apa': 'Unul întreabă de ce, celălalt simte de ce.', 'apa apa': 'Vă înțelegeți din priviri. Restul grupului cere traducere.'
};
export function gluma(a, b) {
  const x = SEMNE[a], y = SEMNE[b];
  return { text: PERECHI[[x.element, y.element].sort().join(' ')], aduc: a === b ? `Despre amândoi se zice la fel: ${x.aduce}.` : `${x.nume} ${x.aduce}. ${y.nume} ${y.aduce}.` };
}
