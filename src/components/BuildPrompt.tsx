'use client';

import { useRef, useState } from 'react';
import { BUILD_PROMPT } from '@/lib/buildPrompt';
import styles from './BuildPrompt.module.css';

/* The prompt to build this page yourself, with a button that copies it */
export function BuildPrompt() {
  const [status, setStatus] = useState('');
  const pre = useRef<HTMLPreElement>(null);

  /* The clipboard API first; where it is blocked, select the text and copy it the old way */
  async function copy() {
    try {
      await navigator.clipboard.writeText(BUILD_PROMPT);
      setStatus('Prompten er kopieret.');
      return;
    } catch {
      /* Falls through to the selection below */
    }
    const el = pre.current;
    const selection = window.getSelection();
    if (el && selection) {
      const range = document.createRange();
      range.selectNodeContents(el);
      selection.removeAllRanges();
      selection.addRange(range);
      const ok = document.execCommand('copy');
      setStatus(ok ? 'Prompten er kopieret.' : 'Teksten er markeret. Kopiér den med Cmd+C eller Ctrl+C.');
    }
  }

  return (
    <section className={styles.build} aria-labelledby="build-title" data-no-pluck>
      <div className={styles.head}>
        <div>
          <h2 id="build-title" className={styles.heading} data-reveal>
            Byg den selv
          </h2>
          <p className={styles.intro} data-reveal>
            Giv denne prompt til en AI-kodeagent, og byg din egen version. Hvad siden er lavet af,
            står på <a href="https://github.com/allanasp/nodelinjer">GitHub</a>.
          </p>
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.copy} onClick={copy}>
            Kopiér prompten
          </button>
          <p className={styles.status} role="status">
            {status}
          </p>
        </div>
      </div>

      <pre ref={pre} className={styles.prompt} tabIndex={0} aria-label="Prompten">
        {BUILD_PROMPT}
      </pre>

      <p className={styles.by}>
        Lavet af <a href="https://www.allanasp.dk">Allan Asp</a>, frontendudvikler i København.
      </p>
    </section>
  );
}
