/**
 * A small synth made in the browser with the Web Audio API: a bass, a
 * melody and a drum machine on a 16-step loop, plus single plucked notes
 * when someone taps a line. No sound files. An analyser splits what is
 * playing into five bands, one for each staff line, and every note is
 * reported, so the picture can show it on its line.
 */

const LOOKAHEAD = 0.12;

/* D minor pentatonic, low to high. A note's line is its place in the scale */
const SCALE = [146.83, 174.61, 196.0, 220.0, 261.63, 293.66, 349.23, 392.0, 440.0, 523.25];

/* Index into SCALE, or -1 for a rest */
const MELODY = [5, -1, 7, 6, -1, 4, 5, -1, 8, -1, 7, 5, 4, -1, 2, -1];
const BASS = [73.42, 0, 0, 0, 87.31, 0, 0, 0, 65.41, 0, 0, 0, 98.0, 0, 87.31, 0];

export const DRUMS = ['kick', 'snare', 'hat', 'clap'] as const;
export type Drum = (typeof DRUMS)[number];
export type Pattern = Record<Drum, boolean[]>;

const steps = (on: number[]) => Array.from({ length: 16 }, (_, i) => on.includes(i));

export function defaultPattern(): Pattern {
  return {
    kick: steps([0, 6, 8, 11]),
    snare: steps([4, 12]),
    hat: steps([0, 2, 4, 6, 8, 10, 12, 14]),
    clap: steps([15])
  };
}

export interface NoteEvent {
  line: number;
  at: number;
  /* Where along the line the note starts, 0 to 1; sequenced notes start at 0 */
  from?: number;
}

export class Synth {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private seqBus: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private bins: Uint8Array<ArrayBuffer> | null = null;
  private noise: AudioBuffer | null = null;
  private timer = 0;
  private step = 0;
  private next = 0;
  private listeners: ((n: NoteEvent) => void)[] = [];
  private stepListeners: ((step: number) => void)[] = [];
  playing = false;
  bpm = 92;
  melody = true;
  pattern: Pattern = defaultPattern();

  /* Settings from the drum machine; they apply from the next step */
  setPattern(p: Pattern) {
    this.pattern = p;
  }

  setBpm(v: number) {
    this.bpm = v;
  }

  setMelody(on: boolean) {
    this.melody = on;
  }

  /* Returns a function that stops listening */
  onNote(fn: (n: NoteEvent) => void) {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  /* Called with the step that is sounding right now, -1 when stopped */
  onStep(fn: (step: number) => void) {
    this.stepListeners.push(fn);
    return () => {
      this.stepListeners = this.stepListeners.filter((l) => l !== fn);
    };
  }

  /* The audio graph is made on the first click, as browsers require */
  private async ensure() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.seqBus = this.ctx.createGain();
      this.seqBus.gain.value = 0;
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.analyser.smoothingTimeConstant = 0.82;
      this.bins = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
      this.seqBus.connect(this.master);
      this.master.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    await this.ctx.resume();
    return this.ctx;
  }

  async start() {
    const ctx = await this.ensure();
    const now = ctx.currentTime;
    this.seqBus!.gain.cancelScheduledValues(now);
    this.seqBus!.gain.setTargetAtTime(1, now, 0.12);
    this.next = now + 0.05;
    this.step = 0;
    this.playing = true;
    this.schedule();
  }

  stop() {
    if (!this.ctx || !this.seqBus) return;
    this.playing = false;
    window.clearTimeout(this.timer);
    this.seqBus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
    this.stepListeners.forEach((fn) => fn(-1));
  }

  /* A single note on a line, as when someone taps it */
  async pluck(line: number, from = 0) {
    const ctx = await this.ensure();
    const at = ctx.currentTime + 0.005;
    this.voice(SCALE[Math.min(SCALE.length - 1, line * 2 + 1)]!, at, 'triangle', 0.32, 1.2, 3200, this.master!);
    this.voice(SCALE[Math.min(SCALE.length - 1, line * 2 + 1)]! * 2, at, 'sine', 0.06, 0.5, 6000, this.master!);
    this.listeners.forEach((fn) => fn({ line, at, from }));
  }

  /* Five bands from low to high, each 0 to 1 */
  bands(out: Float32Array) {
    if (!this.analyser || !this.bins || this.ctx?.state !== 'running') {
      out.fill(0);
      return;
    }
    this.analyser.getByteFrequencyData(this.bins);
    const edges = [1, 4, 8, 14, 24, 40];
    for (let b = 0; b < 5; b++) {
      let sum = 0;
      for (let i = edges[b]!; i < edges[b + 1]!; i++) sum += this.bins[i]!;
      /* A curve keeps quiet bands calm and loud ones from flooding the picture */
      out[b] = Math.pow(Math.min(1, sum / (edges[b + 1]! - edges[b]!) / 255), 1.8);
    }
  }

  private schedule() {
    if (!this.ctx || !this.playing) return;
    const stepLength = 60 / this.bpm / 4;
    while (this.next < this.ctx.currentTime + LOOKAHEAD) {
      this.play(this.step % 16, this.next, stepLength);
      this.next += stepLength;
      this.step += 1;
    }
    this.timer = window.setTimeout(() => this.schedule(), 25);
  }

  private later(at: number, fn: () => void) {
    window.setTimeout(fn, Math.max(0, (at - this.ctx!.currentTime) * 1000));
  }

  private play(i: number, at: number, step: number) {
    const bus = this.seqBus!;
    this.later(at, () => this.stepListeners.forEach((fn) => fn(i)));

    if (this.melody) {
      const note = MELODY[i]!;
      if (note >= 0) {
        this.voice(SCALE[note]!, at, 'triangle', 0.16, step * 3.6, 2400, bus);
        const line = Math.min(4, Math.floor((note / SCALE.length) * 5));
        this.later(at, () => this.listeners.forEach((fn) => fn({ line, at })));
      }
      const bass = BASS[i]!;
      if (bass) this.voice(bass, at, 'sine', 0.36, step * 7, 600, bus);
    }

    if (this.pattern.kick[i]) this.kick(at);
    if (this.pattern.snare[i]) this.snare(at);
    if (this.pattern.hat[i]) this.hat(at);
    if (this.pattern.clap[i]) this.clap(at);
  }

  private voice(
    freq: number,
    at: number,
    type: OscillatorType,
    peak: number,
    length: number,
    cutoff: number,
    out: AudioNode
  ) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(peak, at + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(filter).connect(env).connect(out);
    osc.start(at);
    osc.stop(at + length + 0.05);
  }

  /* A sine that drops fast in pitch */
  private kick(at: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.frequency.setValueAtTime(150, at);
    osc.frequency.exponentialRampToValueAtTime(42, at + 0.14);
    env.gain.setValueAtTime(0.9, at);
    env.gain.exponentialRampToValueAtTime(0.0001, at + 0.4);
    osc.connect(env).connect(this.seqBus!);
    osc.start(at);
    osc.stop(at + 0.45);
  }

  private burst(at: number, length: number, type: BiquadFilterType, freq: number, peak: number) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    src.buffer = this.noise;
    filter.type = type;
    filter.frequency.value = freq;
    env.gain.setValueAtTime(peak, at);
    env.gain.exponentialRampToValueAtTime(0.0001, at + length);
    src.connect(filter).connect(env).connect(this.seqBus!);
    src.start(at, Math.random() * 0.5);
    src.stop(at + length + 0.02);
  }

  private snare(at: number) {
    this.burst(at, 0.18, 'highpass', 1400, 0.5);
    this.voice(190, at, 'triangle', 0.3, 0.1, 2000, this.seqBus!);
  }

  private hat(at: number) {
    this.burst(at, 0.05, 'highpass', 7500, 0.22);
  }

  /* Three quick bursts, like hands that do not clap quite together */
  private clap(at: number) {
    [0, 0.012, 0.024].forEach((o) => this.burst(at + o, 0.12, 'bandpass', 1500, 0.45));
  }
}
