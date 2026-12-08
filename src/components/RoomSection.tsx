'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { usePlayer } from './Player';
import styles from './RoomSection.module.css';

/* Three.js only loads when the section comes near, and never on the server */
const Record3D = dynamic(() => import('./Record3D'), { ssr: false });

/**
 * A tall section with the 3D record pinned in view. Scrolling through it
 * tilts the camera from above to across the room. It covers the flat
 * picture behind it, so only one of them is in view at a time.
 */
export function RoomSection() {
  const { synth, playing } = usePlayer();
  const section = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [near, setNear] = useState(false);
  /* Only read in the browser: the 3D scene never renders on the server */
  const [reduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const el = section.current;
    if (!el) return;

    const io = new IntersectionObserver(([entry]) => entry?.isIntersecting && setNear(true), {
      rootMargin: '100% 0px'
    });
    io.observe(el);

    gsap.registerPlugin(ScrollTrigger);
    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      scrub: reduced ? false : 0.8,
      onUpdate: (self) => {
        progress.current = self.progress;
      }
    });

    return () => {
      io.disconnect();
      trigger.kill();
    };
  }, [reduced]);

  return (
    <section ref={section} className={styles.room} aria-labelledby="room-title" data-no-pluck>
      <div className={styles.sticky}>
        <div className={styles.canvas}>
          {near && <Record3D synth={synth} playing={playing} progress={progress} reduced={reduced} />}
        </div>
        <div className={styles.copy}>
          <h2 id="room-title" className={styles.heading}>
            Pladen i rummet
          </h2>
          <p className={styles.text}>
            Ovenfra er det den samme plade. Scroll, og kameraet vipper ned, så den bliver en ting med
            vægt, lys og en pickuparm, der lægger sig på, når musikken spiller.
          </p>
        </div>
      </div>
    </section>
  );
}
