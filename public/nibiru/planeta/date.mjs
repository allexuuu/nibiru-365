// SISTEMUL FINAL. Axe: L lume, P plan, E energie, N nou, G grijă
export const AX=['L','P','E','N','G'];
export const GEN=['Rock','Electronică','Hip-hop și trap','Liniștită','Pop','Ceva nou'];
export const FE=['Avalanșa','Neon','Bas','Răsărit','Refren','Cometa'];
export const INT=['dans','concerte mici','film','gătit','sport','munte','jocuri video','fotografie','desen','cafea bună','călătorii','citit','făcut muzică','haine și stil','mașini','animale'];
const A=(t,ax,f={})=>({t,ax,f});
export const Q=[
 {t:'Sâmbătă, ora 10. Mesaj în grup: „Hai la mare. Plecăm în 20 de minute.”',v:[
  A('„Sunt deja jos.”',{P:-2,E:1}),A('„Cine conduce și unde dormim?”',{P:2,G:1}),A('„Stați, mai luăm pe cineva.”',{L:2,P:-1,G:1}),A('„Mergeți voi. Vreau poze.”',{E:-2,L:-1,P:1})]},
 {t:'Coada la apă. 30 de oameni în fața ta.',v:[
  A('Până ajung, știu toată coada.',{L:2,N:1},{Bas:1}),A('Țin rând și pentru ai mei.',{G:2,P:1},{Refren:1}),A('Căști în urechi. E pauza mea.',{L:-2,E:-1},{'Răsărit':1}),A('Plec. Sigur e una mai scurtă.',{N:1,P:-1,G:-1},{Cometa:1})]},
 {t:'Câți oameni intră în poza perfectă?',v:[
  A('Doi',{L:-2,G:1},{'Răsărit':1}),A('Cinci',{L:-1,N:-1,G:1},{'Avalanșa':1}),A('Zece',{L:1,E:1},{Bas:1}),A('Toată plaja',{L:2,N:1,G:-1},{Refren:1})]},
 {t:'Un prieten s-a pierdut și nu răspunde la telefon.',v:[
  A('Stau la locul de întâlnire. De-aia avem unul.',{P:2,E:-1}),A('Mă duc după el.',{G:2,E:1}),A('Întreb lumea din jur.',{L:2,N:1}),A('Apare el. Apare mereu.',{P:-2,G:-2})]},
 {t:'Mai ai 3 % baterie. Pe ce o dai?',v:[
  A('Un mesaj: „ne vedem la ieșire”',{P:2,G:1}),A('O poză cu ai mei',{L:1,N:-1,G:1},{Bas:1}),A('Filmez refrenul',{E:1,N:-1,G:-1},{Refren:2}),A('Îl închid. În sfârșit.',{L:-1,P:-1,N:1},{'Răsărit':1,Neon:1})]},
 {t:'Începe concertul. Unde ești?',v:[
  A('La gard, în față de tot',{E:2,N:-1,G:-1},{'Avalanșa':2,Refren:1}),A('La mijloc, unde se sare',{E:1,L:1},{Bas:1,'Avalanșa':1}),A('În spate, unde e loc de dans',{E:-2,P:1},{Neon:1,'Răsărit':1}),A('Între scene. Plec după a doua piesă.',{N:2,P:-1},{Cometa:1})]},
 {t:'Ce muzică te ridică de pe scaun? Alege două.',muz:true,v:[
  A('Rock',{E:1}),A('Electronică',{E:1}),A('Hip-hop și trap',{L:1}),A('Ceva liniștit',{E:-1}),A('Pop, cântat în gura mare',{N:-1}),A('Ceva ce n-am mai auzit',{N:1})]},
 {t:'Răsare soarele pe plajă. Tu ce faci?',v:[
  A('Încă dansez.',{E:2,P:-1},{Neon:2}),A('Stau pe pătură cu un om drag.',{L:-1,E:-1,G:1},{'Răsărit':1}),A('Dorm. Mâine am program.',{P:2,N:-1},{'Avalanșa':1,Refren:1}),A('Râd cu niște oameni cunoscuți azi.',{L:1,N:2},{Cometa:1,Bas:1})]},
 {t:'Sâmbătă de noiembrie. Plouă. Niciun festival.',v:[
  A('Gătesc, desenez, repar ceva.',{L:-1,E:-1,N:1},{'Răsărit':1,Neon:1}),A('Sală, fotbal, munte. Orice, dar mă mișc.',{E:2,P:1,G:-1},{'Avalanșa':1}),A('Iau trenul spre un oraș nou.',{N:2,P:-1},{Cometa:1}),A('Vin toți la mine.',{L:1,N:-2,G:1},{Refren:1,Bas:1})]},
 {t:'Șase ore cu autocarul spre casă. Lângă cine stai?',v:[
  A('Cine mă face să râd',{L:1,E:1},{Bas:1,Refren:1}),A('Cine știe să tacă',{L:-1,E:-1},{'Răsărit':1,Neon:1}),A('Cine știe ce eu nu știu',{N:1,G:-1},{Cometa:1}),A('Cine nu m-a lăsat baltă niciodată',{P:1,N:-1,G:1},{'Avalanșa':1})]},
];
export const CAUT=[{L:1,E:1},{L:-1,E:-1},{N:1},{P:1,G:1}];
export const ZI={'Zarva':{L:2,E:1},'Busola':{P:2,G:1.5},'Furtuna':{E:2,P:-1.5},'Hoinara':{N:2,P:-1,G:-1},'Vatra':{G:2,N:-1.5,L:.5},'Tihna':{E:-2,L:-1,G:.5},'Taina':{L:-1.5,N:1.5,G:-.5},'Săgeata':{P:1.5,G:-1.5,L:-.5,E:.5}};
