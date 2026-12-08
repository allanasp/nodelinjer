import { Player } from '@/components/Player';
import { PlayButton } from '@/components/PlayButton';
import { DrumMachine } from '@/components/DrumMachine';
import { Reveal } from '@/components/Reveal';
import { RoomSection } from '@/components/RoomSection';
import { Stage } from '@/components/Stage';
import styles from './page.module.css';

const STACK = [
  {
    name: 'WebGL-shader',
    text: 'Linjerne er én fragment shader uden bibliotek. Hver pixel måler afstanden til fem linjer, både som nodelinjer og som riller, og blander de to.'
  },
  {
    name: 'Web Audio',
    text: 'Musikken laves af oscillatorer i browseren. En analysator deler lyden i fem bånd, ét for hver linje, og hver tone bliver en prik på sin linje.'
  },
  {
    name: 'React Three Fiber',
    text: 'Pladen i rummet er Three.js som React-komponenter. Rillerne er en shader på vinylen, der bruger de samme fem bånd, og kameraet vipper med scrollet.'
  },
  {
    name: 'Trommemaskine',
    text: 'Seksten trin og fire trommer, lavet af støj og oscillatorer. Gitteret er ét tabstop, og piletasterne flytter rundt mellem felterne.'
  },
  {
    name: 'GSAP ScrollTrigger',
    text: 'Scrollet styrer, hvor langt nodelinjerne er nået mod pladen, og teksten glider på plads, når den kommer frem.'
  },
  {
    name: 'Next.js',
    text: 'App Router og React 19. Siden er statisk, og lyden starter først, når du trykker.'
  }
];

export default function Home() {
  return (
    <Player>
      <Stage />
      <Reveal />
      <PlayButton size="small" />

      <main className={styles.main}>
        <section className={styles.intro} aria-labelledby="title">
          <p className={styles.kicker}>Lab · Allan Asp</p>
          <h1 id="title" className={styles.title}>
            Nodelinjer
          </h1>
          <p className={styles.lead}>
            Fem nodelinjer, der bøjer sig efter musikken og bliver til rillerne på en plade, når du
            scroller.
          </p>
          <div className={styles.actions}>
            <PlayButton />
            <p className={styles.note}>
              Tryk på en linje for at spille den, eller brug tasterne 1 til 5. Lyden laves i
              browseren, uden lydfiler og cookies.
            </p>
          </div>
        </section>

        <section id="linjer" className={styles.panel} aria-labelledby="lines-title">
          <h2 id="lines-title" className={styles.heading} data-reveal>
            Fem linjer, fem bånd
          </h2>
          <p className={styles.text} data-reveal>
            Den nederste linje følger bassen, den øverste de lyse toner. Hver gang melodien spiller en
            tone, løber en blå prik ud ad den linje, tonen hører til.
          </p>
        </section>

        <DrumMachine />

        <section id="rille" className={styles.panel} aria-labelledby="groove-title">
          <h2 id="groove-title" className={styles.heading} data-reveal>
            Fra node til rille
          </h2>
          <p className={styles.text} data-reveal>
            Scroll videre, og de samme fem linjer bøjer sig rundt til en plade, der drejer, når
            musikken spiller. Det er ikke en ny tegning, men den samme matematik målt rundt om et
            centrum.
          </p>
        </section>

        <section className={styles.spacer} aria-hidden="true" />

        <RoomSection />

        <section className={styles.made} aria-labelledby="made-title" data-no-pluck>
          <h2 id="made-title" className={styles.heading} data-reveal>
            Sådan er den lavet
          </h2>
          <ul className={styles.stack}>
            {STACK.map((s) => (
              <li key={s.name} className={styles.stackItem} data-reveal>
                <h3 className={styles.stackName}>{s.name}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ul>
          <p className={styles.text} data-reveal>
            Med reduceret bevægelse slået til følger linjerne stadig musikken, men intet driver eller
            drejer af sig selv.
          </p>
          <p className={styles.by} data-reveal>
            Lavet af <a href="https://www.allanasp.dk">Allan Asp</a>, frontendudvikler i København.
            Koden ligger på <a href="https://github.com/allanasp/nodelinjer">GitHub</a>.
          </p>
        </section>
      </main>
    </Player>
  );
}
