import { Player } from '@/components/Player';
import { PlayButton } from '@/components/PlayButton';
import { DrumMachine } from '@/components/DrumMachine';
import { RecordLayer, TiltTrack } from '@/components/RecordLayer';
import { Reveal } from '@/components/Reveal';
import { Stage } from '@/components/Stage';
import styles from './page.module.css';

const STACK = [
  {
    name: 'WebGL-shader',
    text: 'Nodelinjerne er én fragment shader uden bibliotek. Hver pixel måler afstanden til fem linjer, både som nodelinjer og som riller, og blander de to.'
  },
  {
    name: 'React Three Fiber',
    text: 'Pladen er Three.js som React-komponenter. Den tager over fra den flade tegning set ovenfra og vipper ud i rummet med scrollet. Rillerne er en shader på vinylen.'
  },
  {
    name: 'Tre sequencere',
    text: 'Melodien ligger på nodelinjerne, bassen i pladens riller og trommerne i trommemaskinen. De deler én løkke på 16 trin, og pladen drejer én omgang pr. takt.'
  },
  {
    name: 'Web Audio',
    text: 'Alt lyd laves af oscillatorer og støj i browseren. En analysator deler lyden i fem bånd, ét for hver linje.'
  },
  {
    name: 'GSAP ScrollTrigger',
    text: 'Scrollet styrer, hvornår nodelinjerne bliver til en plade, og hvor langt pladen vipper.'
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
      <RecordLayer />
      <Reveal />
      <PlayButton size="small" />

      <main className={styles.main}>
        <section className={styles.intro} aria-labelledby="title">
          <p className={styles.kicker}>Lab · Allan Asp</p>
          <h1 id="title" className={styles.title}>
            Nodelinjer
          </h1>
          <p className={styles.lead}>
            Skriv melodien på linjerne og bassen i pladen. Scroll, og linjerne bliver til en plade.
          </p>
          <div className={styles.actions}>
            <PlayButton />
            <p className={styles.note}>
              Tryk på en linje for at sætte en tone. Lyden laves i browseren, uden cookies.
            </p>
          </div>
        </section>

        <section id="linjer" className={styles.panel} aria-labelledby="lines-title">
          <h2 id="lines-title" className={styles.heading} data-reveal>
            Nodelinjerne er melodien
          </h2>
          <p className={styles.text} data-reveal>
            Linjerne er delt i 16 trin fra venstre mod højre. Tryk på en linje for at sætte en tone på
            det trin, og tryk igen for at fjerne den. En blå streg viser, hvor musikken er, og den tone,
            den rammer, lyser op.
          </p>
        </section>

        <DrumMachine />

        <section id="rille" className={styles.panel} aria-labelledby="groove-title">
          <h2 id="groove-title" className={styles.heading} data-reveal>
            Fra node til rille
          </h2>
          <p className={styles.text} data-reveal>
            De samme fem linjer bøjer sig rundt til en plade, og pladen er bassen. Den drejer én
            omgang pr. takt, og en bastone spiller, når den passerer den blå streg øverst. Tryk på en
            rille for at sætte en tone. Scroll videre, og pladen vipper ud i rummet.
          </p>
        </section>

        <TiltTrack />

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
            Med reduceret bevægelse slået til følger linjerne stadig musikken, men intet driver af sig
            selv. Pladen drejer kun, mens musikken spiller, fordi den er en del af sequenceren.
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
