# Nodelinjer

Fem nodelinjer, der bøjer sig efter musikken og bliver til rillerne på en plade, når man scroller. En lille demo af Allan Asp.

- **WebGL**: én fragment shader uden bibliotek (`src/lib/shader.ts`).
- **Web Audio**: en lille synth og en analysator, der deler lyden i fem bånd (`src/lib/synth.ts`).
- **GSAP ScrollTrigger**: scrollet styrer overgangen fra nodelinjer til plade (`src/components/Stage.tsx`).
- **React Three Fiber**: pladen i 3D med en rilleshader (`src/components/Record3D.tsx`).
- **Trommemaskine**: 16 trin og fire trommer lavet af støj og oscillatorer (`src/components/DrumMachine.tsx`).
- **Next.js 16**: App Router og React 19.

Man kan trykke på linjerne for at spille dem, eller bruge tasterne 1 til 5.

Prompterne, der styrede arbejdet, ligger i [PROMPTS.md](PROMPTS.md). Koden er MIT-licenseret.

Lyden starter først, når man trykker. Med reduceret bevægelse følger linjerne stadig musikken, men intet driver eller drejer af sig selv.

```bash
npm install
npm run dev
```
