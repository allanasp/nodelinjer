'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { scene } from '@/lib/scene';
import { usePlayer } from './Player';
import styles from './RecordLayer.module.css';

/* Three.js only loads when the record is near, and never on the server */
const Record3D = dynamic(() => import('./Record3D'), { ssr: false });

/**
 * The 3D record, as a layer over the flat drawing. It loads as the staff
 * starts to turn into a record, fades in as the flat one fades out, and is
 * always the same one record on screen.
 */
export function RecordLayer() {
  const { synth, playing } = usePlayer();
  const layer = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [reduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const target = document.getElementById('rille');
    if (!target) return;
    const io = new IntersectionObserver(([entry]) => entry?.isIntersecting && setNear(true), {
      rootMargin: '100% 0px'
    });
    io.observe(target);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={layer} className={styles.layer} aria-hidden="true">
      {near && <Record3D synth={synth} playing={playing} reduced={reduced} layer={layer} />}
    </div>
  );
}

/**
 * Room to scroll after the record has formed: scrolling through it tilts
 * the record from straight above out into the room.
 */
export function TiltTrack() {
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    gsap.registerPlugin(ScrollTrigger);
    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top 60%',
      end: 'bottom bottom',
      scrub: reduced ? false : 0.8,
      onUpdate: (self) => {
        scene.tilt = self.progress;
      }
    });
    return () => trigger.kill();
  }, []);

  return <div ref={track} className={styles.track} aria-hidden="true" />;
}
