import { Player } from '@/components/Player';
import { PlayButton } from '@/components/PlayButton';
import { DrumMachine } from '@/components/DrumMachine';
import { RecordLayer, TiltTrack } from '@/components/RecordLayer';
import { Reveal } from '@/components/Reveal';
import { BuildPrompt } from '@/components/BuildPrompt';
import { Stage } from '@/components/Stage';
import styles from './page.module.css';

export default function Home() {
  return (
    <Player>
      <Stage />
      <RecordLayer />
      <Reveal />
      <PlayButton size="small" />

      <main className={styles.main}>
        <section className={styles.intro} aria-labelledby="title">
          <p className={styles.kicker}>
            Lab · Allan Asp · React-versionen.{' '}
            <a href="https://nodelinjer-vue.vercel.app">Se Vue-versionen</a>
          </p>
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

        <BuildPrompt />
      </main>
    </Player>
  );
}
