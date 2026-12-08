'use client';

import { useEffect, useRef, useState } from 'react';
import { DRUMS, type Drum, defaultPattern } from '@/lib/synth';
import { usePlayer } from './Player';
import styles from './DrumMachine.module.css';

/**
 * A 16-step drum machine for the same synth. Each pad switches a drum on
 * or off on one step; the column that is playing lights up. The grid is one
 * tab stop, and the arrow keys move between pads, like in a spreadsheet.
 */

const NAMES: Record<Drum, string> = {
  kick: 'Stortromme',
  snare: 'Lilletromme',
  hat: 'Hihat',
  clap: 'Klap'
};

export function DrumMachine() {
  const { synth, playing, toggle } = usePlayer();
  const [pattern, setPattern] = useState(() => synth.pattern);
  const [step, setStep] = useState(-1);
  const [bpm, setBpm] = useState(synth.bpm);
  const [melody, setMelody] = useState(synth.melody);
  const [focus, setFocus] = useState({ row: 0, col: 0 });
  const pads = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => synth.onStep(setStep), [synth]);

  function flip(drum: Drum, i: number) {
    const next = { ...pattern, [drum]: pattern[drum].map((on, s) => (s === i ? !on : on)) };
    synth.setPattern(next);
    setPattern(next);
  }

  function replace(next: typeof pattern) {
    synth.setPattern(next);
    setPattern(next);
  }

  function onKey(e: React.KeyboardEvent, row: number, col: number) {
    const moves: Record<string, [number, number]> = {
      ArrowRight: [0, 1],
      ArrowLeft: [0, -1],
      ArrowDown: [1, 0],
      ArrowUp: [-1, 0]
    };
    const m = moves[e.key];
    if (!m) return;
    e.preventDefault();
    const r = (row + m[0] + DRUMS.length) % DRUMS.length;
    const c = (col + m[1] + 16) % 16;
    setFocus({ row: r, col: c });
    pads.current[r * 16 + c]?.focus();
  }

  return (
    <section className={styles.machine} aria-labelledby="drums-title" data-no-pluck>
      <div className={styles.head}>
        <div>
          <h2 id="drums-title" className={styles.heading}>
            Trommemaskinen
          </h2>
          <p className={styles.intro}>
            Tænd og sluk trommerne trin for trin. Linjerne nederst slår med stortrommen, de øverste
            med hihatten.
          </p>
        </div>
        <button type="button" className={styles.play} aria-pressed={playing} onClick={toggle}>
          {playing ? 'Stop' : 'Start'}
        </button>
      </div>

      <div className={styles.grid} role="grid" aria-label="Trommemønster, 16 trin">
        {DRUMS.map((drum, row) => (
          <div key={drum} className={styles.row} role="row">
            <span className={styles.name} role="rowheader">
              {NAMES[drum]}
            </span>
            {pattern[drum].map((on, col) => (
              <span key={col} role="gridcell" className={styles.cell}>
                <button
                  ref={(el) => {
                    pads.current[row * 16 + col] = el;
                  }}
                  type="button"
                  className={`${styles.pad} ${col % 4 === 0 ? styles.beat : ''} ${
                    step === col ? styles.now : ''
                  }`}
                  aria-pressed={on}
                  aria-label={`${NAMES[drum]}, trin ${col + 1}`}
                  tabIndex={focus.row === row && focus.col === col ? 0 : -1}
                  onClick={() => {
                    setFocus({ row, col });
                    flip(drum, col);
                  }}
                  onKeyDown={(e) => onKey(e, row, col)}
                />
              </span>
            ))}
          </div>
        ))}
      </div>

      <div className={styles.controls}>
        <label className={styles.tempo}>
          <span>
            Tempo <span className={styles.bpm}>{bpm} BPM</span>
          </span>
          <input
            type="range"
            min={70}
            max={150}
            value={bpm}
            onChange={(e) => {
              const v = Number(e.target.value);
              synth.setBpm(v);
              setBpm(v);
            }}
          />
        </label>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={melody}
            onChange={(e) => {
              synth.setMelody(e.target.checked);
              setMelody(e.target.checked);
            }}
          />
          <span>Melodi og bas</span>
        </label>
        <button
          type="button"
          className={styles.link}
          onClick={() => replace(Object.fromEntries(DRUMS.map((d) => [d, Array(16).fill(false)])) as typeof pattern)}
        >
          Ryd
        </button>
        <button type="button" className={styles.link} onClick={() => replace(defaultPattern())}>
          Start forfra
        </button>
      </div>
    </section>
  );
}
