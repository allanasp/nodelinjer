# Prompterne bag Nodelinjer

Nodelinjer er bygget med Claude Code. Her er de prompter, der styrede arbejdet, i den rækkefølge de blev skrevet, og hvad de førte til. Prompterne er på dansk, ligesom de blev skrevet.

Pointen er at vise, hvordan arbejdet faktisk foregik: korte prompter, en tydelig retning og en gennemgang af hvert resultat i browseren, før det blev committet.

## 1. Idéen

Udgangspunktet var et forslag om én lille kreativ demo i stedet for flere ord: nodelinjerne fra forsiden af allanasp.dk lavet om til en WebGL-shader i Next.js med GSAP til scroll, som reagerer på lyd.

> Ja, byg demoen

Det førte til:

- én fragment shader uden bibliotek, hvor fem nodelinjer bøjer sig efter hvert sit frekvensbånd
- en synth lavet med Web Audio, så der ikke er nogen lydfiler
- GSAP ScrollTrigger, som bøjer nodelinjerne rundt til rillerne på en plade

## 2. Tre dimensioner

> kan vi på en måde tilføje tresjs?

TresJS er Vue, og demoen er React. Svaret var React Three Fiber, som er det samme i React.

> Byg 3D-scenen med React Three Fiber

Det førte til "Pladen i rummet": en 3D-plade med en rilleshader, der bruger de samme fem bånd, lys på rillerne, en pickuparm, der lægger sig på, når musikken spiller, og et kamera, der vipper fra lige ovenfra til hen over rummet.

## 3. Interaktion og trommer

> og kan vi gøre det mere interaktivt når man f.eks. trykker på en streng
>
> måske have en trommemaskine på med sequencer
>
> og lad os open source denne prompt og bygge den under sequencer.allanasp.dk

Det førte til:

- linjer, man kan trykke på, eller spille med tasterne 1 til 5
- en trommemaskine med 16 trin, hvor gitteret er ét tabstop og piletasterne flytter rundt
- denne fil og en MIT-licens

## 4. To versioner

> faktisk kunne jeg godt tænke mig at hoste på den react version og vue version

React-versionen er denne. Vue-versionen bygges med Nuxt og TresJS ud fra den samme kode.

## Det, der blev rettet undervejs

Hver ændring blev set i browseren på desktop og mobil, før den blev committet. Undervejs blev følgende rettet:

- teksten lå oven på linjerne
- bassen glødede som en hvid klat
- pladen var bredere end en mobilskærm
- kolofonen lå oven på pladen
- 3D-kameraet kom for tæt på
