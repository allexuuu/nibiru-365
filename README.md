# NIBIRU Upgrade 2.0 (Nibiru 365)

**Nibiru e deschis 74 de zile pe an. Noi construim restul de 291.**

Echipa Starmakers, HACKSTAGE 2026. **Demo live:** https://nibiru.upscaleinnovation.com

## Ce face
- **Jocuri** tot anul. Dau **Stardust**: scor pentru clasamentul cu premii, fără valoare în bani. Din fiecare joc contează doar cel mai bun scor al zilei, cu plafon pe server.
- **Nibiru Coin:** 10 Coin = 1 leu. Vine din cumpărături la parteneri și din campanii, niciodată din jocuri.
- **Orbita:** clasamentul sezonului, pentru oameni și clanuri.
- **Prieteni:** prin cod; de la 18 ani găsești oameni din orașul sau țara ta care merg la același festival.
- **Story la parteneri:** pui un story cu Coca-Cola sau Takis, încarci captura și primești 50 Nibiru Coin, o singură dată la fiecare campanie. Îi plătește partenerul.
- **Campanii cu AI:** AI-ul propune, un om aprobă, sala joacă, codul se scanează o singură dată.
- **Vârste:** sub 14, 14-17 și 18+ văd lucruri diferite. Sub 18 ani nu apare nicio marcă.

## Pornire

Ai nevoie de **Node.js 24 sau mai nou**.

```sh
npm install
npm start
```

Deschide [aplicația locală](http://localhost:8790/nibiru/) în browser. Dacă ai setat variabila `PORT`, înlocuiește `8790` cu portul ales.

## Teste

Poți rula testele într-un alt terminal, din rădăcina proiectului.

```sh
npm test
```

## Cum e făcut
- `server.mjs` și `lib/`: serverul, în Node, fără framework. Regulile monedelor: `lib/joc.mjs`; partenerii: `lib/parteneri.mjs`; clasamentul: `lib/orbita.mjs`.
- `public/nibiru/`: aplicația, în HTML, CSS și JavaScript; jocurile 3D folosesc three.js.
- `date/`: întrebări, premii și parteneri de exemplu. `test/`: testele.

## De știut
- Muzica și modelele 3D nu sunt în depozit; se văd și se aud în demo-ul live.
- Mărcile, artiștii, partenerii și premiile sunt folosite ca demonstrație, nu ca parteneriate semnate.
