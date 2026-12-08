# Nodelinjer

Fem nodelinjer, der bøjer sig efter musikken og bliver til rillerne på en plade, når man scroller. En lille demo af Allan Asp.

Der findes også en [Vue-version](https://github.com/allanasp/nodelinjer-vue) med Nuxt og TresJS, live på https://nodelinjer-vue.vercel.app.

- **WebGL**: én fragment shader uden bibliotek (`src/lib/shader.ts`).
- **Web Audio**: en lille synth og en analysator, der deler lyden i fem bånd (`src/lib/synth.ts`).
- **GSAP ScrollTrigger**: scrollet styrer overgangen fra nodelinjer til plade (`src/components/Stage.tsx`).
- **React Three Fiber**: pladen i 3D, der tager over fra den flade tegning og vipper ud i rummet (`src/components/Record3D.tsx`).
- **Trommemaskine**: 16 trin og fire trommer lavet af støj og oscillatorer (`src/components/DrumMachine.tsx`).
- **Next.js 16**: App Router og React 19.

Nodelinjerne er en melodi-sequencer og pladens riller en bas-sequencer. Man trykker på en linje eller en rille for at sætte en tone på et trin, og tasterne 1 til 5 spiller linjerne. Pladen drejer én omgang pr. takt.

Vil du bygge din egen version, ligger prompten i [BYG-DEN-SELV.md](BYG-DEN-SELV.md). Prompterne, der styrede arbejdet med denne version, ligger i [PROMPTS.md](PROMPTS.md). Koden er MIT-licenseret.

Lyden starter først, når man trykker. Med reduceret bevægelse følger linjerne stadig musikken, men intet driver eller drejer af sig selv.

```bash
npm install
npm run dev
```
