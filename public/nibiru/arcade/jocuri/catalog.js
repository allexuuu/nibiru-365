/* Lista jocurilor. Un joc nou = un folder în jocuri/ + un rând aici.
   stele: praguri de scor pentru 1, 2, 3 stele · plata: câte puncte fac 1 Stardust · max: plafon de Stardust pe rundă
   pagina: true = jocul stă în pagină, sub bara de sus (nu pe tot ecranul) · stil: true = are stil.css în folderul lui
   scos: true = jocul nu mai e valabil: dispare din meniu, misiuni, campanii, dueluri și clasament, fără altă schimbare
   lat: eticheta de pe cartonașul mare din ecranul Jocuri
   categorii: mare (3D) · rapid · noroc (simulează jocuri de noroc, doar 18+) · copii: potrivit sub 14 ani */
const TOATE = [
  { id: 'scene', nume: 'Din Scenă în Scenă', fel: 'mare', insemn: 'MASCOTA NIBIRU', text: 'Un astronaut și un festivalier au de trecut tot festivalul, din Poartă până pe Main Stage. Îi conduci singur sau cu un prieten.', lat: 'Recomandat', stele: [1200, 2500, 3800], plata: 12, max: 900, pagina: true, stil: true, copii: true },
  { id: 'rain', nume: 'Make It Rain', fel: 'rapid', insemn: 'SELLY', text: 'Dai cu banii în sus până îți permiți bancnote mai mari, afaceri și un bodyguard care face treaba în locul tău. Ce strângi rămâne. În clasament intră RAIN RUSH, de 30s.', arta: 'selly', ton: '#1f7a4d', stele: [5000, 100000, 1000000], plata: 2500, max: 5000, pagina: true, stil: true },
  { id: 'escape', nume: 'Escape', fel: 'mare', insemn: 'SELLY · FERENTARI', text: 'Mascații sunt pe urmele lui Selly printre blocuri. Îl faci să sară, să alunece și să treacă de pe o bandă pe alta după monede, până la portalul spre NIBIRU. E un joc 3D mare, deci prima dată se încarcă într-un minut.', stele: [2000, 5000, 10000], plata: 400, max: 900, stil: true },
  { id: 'galaxy', nume: 'NIBIRU Galaxy', fel: 'noroc', insemn: 'NIBIRU · GALAXY', text: 'Cinci role cu planete. Astronautul e jokerul, planeta NIBIRU aduce rotiri gratuite și Roata NIBIRU, iar jackpoturile sunt 4. Se joacă pe fise de joacă, fără valoare.', stil: true },
  { id: 'gang', nume: '5GANG: Un altfel de răspuns', fel: 'mare', insemn: '5GANG · 7 ÎNTREBĂRI PE ZI', text: 'Alina Carafă l-a răpit pe Selly. Îl dezlegi cu răspunsuri la care nu s-a gândit nimeni: cu cât mai rar, cu atât mai multe puncte.', lat: 'Zilnic', stele: [150, 300, 480], plata: 2, max: 350, stil: true },
  { id: 'dive', nume: 'Selly: Nibiru Dive', fel: 'mare', insemn: 'SELLY · COSTINEȘTI', text: 'Selly sare de pe epavă. Te ghemuiești, faci figuri în aer din butoane și intri în apă oblic, ca el.', lat: 'Nou', stele: [2500, 7000, 13000], plata: 12, max: 1500, stil: true, copii: true },
  { id: 'planete', nume: 'Planetuțe', fel: 'rapid', insemn: 'NIBIRU · PLANETE', text: 'Pui 3 planete la fel una lângă alta. Dacă legi mai multe, ies rachete, bombe și găuri negre. Stelele aduc ajutoare.', max: 900, copii: true, stil: true },
  { id: 'racheta', nume: 'Racheta NIBIRU', fel: 'noroc', insemn: 'SELLY · NIBIRU', text: 'Racheta lui Selly urcă, iar numărul de pe planetă odată cu ea. Pui fise de joacă și le iei înapoi înmulțite, dacă apeși la timp. Fisele nu au valoare.', stil: true },
  { id: 'sky', nume: 'Astro Sky', fel: 'mare', insemn: 'MASCOTA NIBIRU', text: 'Pornești de pe poarta NIBIRU și urci sărind pe tot ce plutește. Treci de nori, de Lună și de Saturn, iar sus de tot e planeta roz.', lat: 'Urcă la nesfârșit', stele: [2000, 6000, 13000], plata: 12, max: 2500, stil: true, copii: true },
  { id: 'oneshot', nume: 'Colentina Tei: One Shot', fel: 'mare', insemn: 'PETRE ȘTEFAN · DIRECT DIN TEI', text: 'Poliția vine după tine pe blocurile și străzile din Tei, sau din încă 7 cartiere adevărate ale Bucureștiului. Vezi din spate sau POV și se aude albumul lui Petre Ștefan. Aduni bani, bei UNIT, iar la final ai cursa filmată.', lat: 'Parkour', stele: [1500, 4000, 9000], stil: true, plata: 40, max: 1500 },
  { id: 'coaster', nume: 'Astro Coaster', fel: 'mare', insemn: 'TRAVIS SCOTT · ASTROWORLD', text: 'Un roller coaster printre planete, cu Travis Scott în căști. Sari de pe o linie pe alta, aduni ce prinzi și intri în portaluri.', lat: 'Roller coaster', stele: [20000, 60000, 150000], plata: 400, max: 1500, stil: true, copii: true },
  { id: 'yeat', nume: 'YËAT 2093', fel: 'mare', insemn: 'YEAT · 2093', text: 'Un Maybach care zboară printr-un oraș scris în cod. Iei dozele de energizant și ocolești clopotele și fumul lui Yeat.', lat: 'Nou', stele: [15000, 60000, 150000], plata: 400, max: 1500, stil: true },
  { id: 'avion', nume: 'Mod Avion', fel: 'mare', insemn: '5GANG · MOD AVION', text: 'Avionul din clip zboară deasupra norilor. Ocolești telefoane uriașe care sună și aruncă bancnote de 100 de lei, apoi pornești modul avion.', lat: 'Nou', stele: [15000, 60000, 150000], plata: 400, max: 1500, stil: true, copii: true },
  /* Scoase din aplicație pe 10 decembrie 2026. Codul lor rămâne în folder; șterge „scos: true” ca să revină. */
  { id: 'astro', nume: 'Astro Jump', fel: 'rapid', text: 'Din planetă în planetă, tot mai sus.', stele: [1200, 3500, 8000], plata: 25, max: 700, ton: '#3158b8', copii: true, scos: true },
  { id: 'fish', nume: 'Travis Fish', fel: 'rapid', text: 'Pescuiești peștii cu fața lui Travis.', arta: 'travis', ton: '#0e6c94', stele: [2000, 5000, 9000], plata: 25, max: 700, copii: true, scos: true },
  { id: 'stummy', nume: 'My Stummy Hurt', fel: 'rapid', text: 'Prinzi banii, te ferești de lapte și burgeri.', arta: 'carti', ton: '#8c2438', stele: [800, 2500, 5500], plata: 25, max: 700, scos: true },
  { id: 'seaworld', nume: 'SeaWorld', fel: 'rapid', text: 'Trezește tribuna până la refren.', arta: 'fatjoe', ton: '#1576b5', stele: [1500, 3500, 6500], plata: 25, max: 700, copii: true, scos: true },
  { id: 'tracy', nume: 'Nu Sunt Tracy', fel: 'rapid', text: 'Oprește-i pe cei care greșesc numele.', arta: 'busta', ton: '#a1482a', stele: [800, 2200, 4500], plata: 25, max: 700, scos: true },
  { id: 'verzuz', nume: 'Verzuz', fel: 'rapid', text: 'Ascultă beatul și dă-l înapoi identic.', arta: 'timbaland', ton: '#5b3aa8', stele: [600, 1800, 4000], plata: 20, max: 700, copii: true, scos: true },
  { id: 'buzunar', nume: 'Buzunarul', fel: 'rapid', text: 'Scoți bancnota cât nu se uită.', arta: 'minune', ton: '#7a5a16', stele: [600, 1800, 3600], plata: 20, max: 700, scos: true },
  { id: 'frunte', nume: 'Bani pe Frunte', fel: 'rapid', text: 'Lipește bancnota pe fruntea cântărețului.', arta: 'vijelie', ton: '#8a2a73', stele: [400, 1500, 4000], plata: 20, max: 700, scos: true },
  { id: 'morenita', nume: 'Corre, Morenita', fel: 'rapid', text: 'Fugi pe plajă în ritm de latin house.', arta: 'hugel', ton: '#d0703a', stele: [1500, 4000, 9000], plata: 40, max: 700, copii: true, scos: true },
];
export const JOCURI = TOATE.filter(j => !j.scos);
const SCOASE = new Set(TOATE.filter(j => j.scos).map(j => j.id));
/* Misiunile legate de un joc scos dispar; dacă nu mai rămâne nicio misiune, se cere o rundă din orice joc. */
export const faraScoase = misiuni => { const bune = misiuni.filter(m => !SCOASE.has(m.joc)); return bune.length ? bune : [{ id: 'rush', text: 'Joacă un RAIN RUSH în Make It Rain', joc: 'rain', tinta: 1, premiu: 200 }]; };
export const joc = id => JOCURI.find(j => j.id === id);
export const steleLa = (j, scor) => (j.stele ?? []).filter(p => scor >= p).length;
export const rasplata = (j, scor) => Math.min(j.max, Math.floor(scor / j.plata)) + steleLa(j, scor) * 100;
