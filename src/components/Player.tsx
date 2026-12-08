'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Synth } from '@/lib/synth';

/**
 * Holds the one synth for the page and whether it is playing, so the
 * buttons and the picture agree. Sound only ever starts on a click; the
 * synth makes no audio context until then, so it is safe to create early.
 */

interface PlayerState {
  synth: Synth;
  playing: boolean;
  toggle: () => void;
}

const PlayerContext = createContext<PlayerState | null>(null);

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used inside Player');
  return ctx;
}

export function Player({ children }: { children: React.ReactNode }) {
  const [synth] = useState(() => new Synth());
  const [playing, setPlaying] = useState(false);

  /* Stop on leave, and pause when the tab is hidden, so it never plays to an empty room */
  useEffect(() => {
    const onHide = () => {
      if (document.hidden && synth.playing) {
        synth.stop();
        setPlaying(false);
      }
    };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      synth.stop();
    };
  }, [synth]);

  const toggle = useCallback(() => {
    if (synth.playing) {
      synth.stop();
      setPlaying(false);
    } else {
      void synth.start().then(() => setPlaying(true));
    }
  }, [synth]);

  const value = useMemo(() => ({ synth, playing, toggle }), [synth, playing, toggle]);

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}
