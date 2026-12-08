'use client';

import { usePlayer } from './Player';
import styles from './PlayButton.module.css';

/* Start or stop the music; the large one opens the page, the small one stays */
export function PlayButton({ size = 'large' }: { size?: 'large' | 'small' }) {
  const { playing, toggle } = usePlayer();

  return (
    <button
      type="button"
      className={`${styles.button} ${size === 'small' ? styles.small : ''}`}
      aria-pressed={playing}
      onClick={toggle}
    >
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        {playing ? (
          <path d="M5 3.5v9M11 3.5v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        ) : (
          <path d="M5 3.2v9.6L12.5 8 5 3.2Z" fill="currentColor" />
        )}
      </svg>
      {playing ? 'Pause' : 'Spil'}
      {size === 'small' && <span className={styles.hint}>{playing ? 'Lyden spiller' : 'Lyden er slået fra'}</span>}
    </button>
  );
}
