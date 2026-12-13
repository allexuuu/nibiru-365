const p=(fraza,trasaturi,culori,aspect,ora)=>({fraza,trasaturi,culori,aspect,...(ora?{ora}:{})});
export const PLANETE={
'Zarva':p('Te duci după apă și te întorci cu patru oameni.',['vorbăreț','cald','greu de ignorat'],['#FF2E9A','#FF8A3D','#3B0A45'],'Glob roz-portocaliu lucios, cu zeci de luni mici care tresar când îl atingi'),
'Busola':p('Fără tine, grupul era încă în parcare.',['organizat','de încredere','atent la toți'],['#FFC83D','#2AD4C8','#10223F'],'Glob albastru-închis, inel auriu subțire, un vârf de lumină care arată mereu în sus'),
'Furtuna':p('Ai zis da. Abia apoi ai întrebat la ce.',['spontan','rapid','fără frână'],['#F8FF3D','#7A3CFF','#12061F'],'Glob aproape negru cu vine galbene; la câteva secunde îl străbate un fulger'),
'Hoinara':p('Te-ai rătăcit și ai găsit cel mai bun loc.',['curios','liber','mereu în altă parte'],['#2EE6A8','#1B6BFF','#0A1B2E'],'Planetă verde-albăstruie cu dâră lungă de praf; alunecă încet prin cadru'),
'Vatra':p('La tine se termină toate serile bune.',['grijuliu','fidel','gazdă bună'],['#FF6B2C','#FFB36B','#3A0F12'],'Glob de jar care respiră, cu lumini mici ca niște ferestre aprinse'),
'Tihna':p('Vorbești puțin. Se ține minte tot.',['calm','bun ascultător','fără grabă'],['#A7C7FF','#7D6BFF','#141230'],'Glob mat, albastru-lila; când îl atingi pornesc cercuri, ca pe apă'),
'Taina':p('Vezi tot. Spui jumătate.',['visător','independent','profund'],['#5B2BFF','#FF5FD2','#07040F'],'Jumătate întuneric, jumătate auroră mov-roz; când îl rotești apar desene luminoase'),
'Săgeata':p('Știi ce vrei. Restul e zgomot.',['clar','hotărât','precis'],['#E8F4FF','#57C7FF','#1A1F3B'],'Cristal rotund, aproape transparent, tăiat de o singură dungă de lumină')};
export const FESTIVAL={
'Avalanșa':p('Ai venit cu voce. Pleci fără.',['la gard','intens','până la capăt'],['#FF3B30','#C9CED6','#1C0A0E'],'Rocă roșu-închis care se rupe și se strânge la loc pe ritm','21:40'),
'Neon':p('Ultima piesă? Care ultimă piesă?',['de cursă lungă','hipnotic','fără oboseală'],['#00F0FF','#8A2BFF','#05060F'],'Glob din linii luminoase, gol pe dinăuntru; liniile aleargă pe tact','02:30'),
'Bas':p('Unde ești tu, tremură podeaua.',['sigur pe tine','de gașcă','greu de oprit'],['#E8108C','#FFB800','#160B1F'],'Glob negru lucios cu centură roz; la fiecare bas se adâncește ca o boxă','23:50'),
'Răsărit':p('Cel mai bun moment a fost când s-a făcut liniște.',['liniștit','apropiat','răbdător'],['#FFB199','#FFD86B','#3A1E5C'],'Planetă în fața soarelui ei; un arc de lumină piersică îi crește pe margine','05:32'),
'Refren':p('Știi toate versurile. Acum le știe și vecinul.',['vocal','emoție pe față','pentru toți'],['#FF7AD9','#FFE45C','#4A1270'],'Glob roz-galben cu mii de luminițe de telefon care se aprind în val','22:30'),
'Cometa':p('Îl știai când la scenă erați patruzeci.',['descoperitor','neastâmpărat','cu un pas înainte'],['#7CFFCB','#4D7CFF','#0C1030'],'Planetă mică și rapidă, cu coadă verde-albastră; iese din cadru și revine','18:20')};
const z=(t,v)=>({t,v:v.map(([t,ax])=>({t,ax}))});
export const ZILNICE=[
z('Plouă în mijlocul concertului.',[['Abia acum dansez',{E:.1}],['Am pelerină, normal',{P:.1}],['Sub cort, cu oameni noi',{L:.1}],['Plec la căldură',{E:-.1}]]),
z('Ce pui primul în rucsac?',[['Bateria externă',{P:.1}],['Apă și plasturi pentru toți',{G:.1}],['Un tricou și atât',{P:-.1}],['O boxă',{L:.1}]]),
z('Te sună cineva, fără mesaj înainte.',[['Răspund pe loc',{L:.1}],['Îi scriu eu după',{L:-.1}]]),
z('Ai un minut pe scena mare.',[['Cânt',{E:.1}],['Fac lumea să strige',{L:.1}],['Îi chem pe ai mei sus',{G:.1}],['Nu, mersi',{E:-.1}]]),
z('A zecea oară artistul tău sau unul de care n-ai auzit?',[['A zecea oară',{N:-.1}],['Cel nou',{N:.1}]]),
z('Cine ține banii grupului?',[['Eu. Am și tabel.',{P:.1}],['Oricine, numai eu nu',{P:-.1}],['Plătesc eu, vedem după',{G:.1}],['Fiecare cu ai lui',{G:-.1}]]),
z('Duminică, ora 10.',[['În pat',{E:-.1}],['La sport',{E:.1}],['La masă, la bunici',{G:.1}],['Pe drum spre undeva',{N:.1}]]),
z('Ultima felie de pizza.',[['Întreb cine o vrea',{G:.1}],['Era a mea din start',{G:-.1}]]),
z('Trei ore singur la festival.',[['Ce bine',{L:-.1}],['Îmi fac prieteni în zece minute',{L:.1}],['Scena la care nu voia nimeni',{N:.1}],['Îi caut pe ai mei',{N:-.1}]]),
z('Vara ta, într-un cuvânt.',[['Tare',{E:.1}],['Liniștită',{E:-.1}],['Neplanificată',{P:-.1}],['Împreună',{G:.1}]])];
