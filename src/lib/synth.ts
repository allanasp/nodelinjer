/**
 * A small synth made in the browser with the Web Audio API: a bass, a
 * melody and a soft tick, on a 16-step loop. No sound files. An analyser
 * splits what is playing into five bands, one for each staff line, and every
 * melody note is reported, so the picture can show it on its line.
 */

const BPM = 92;
const STEP = 60 / BPM / 2;
const LOOKAHEAD = 0.12;

/* D minor pentatonic, low to high. A note's line is its place in the scale */
const SCALE = [146.83, 174.61, 196.0, 220.0, 261.63, 293.66, 349.23, 392.0, 440.0, 523.25];

/* Index into SCALE, or -1 for a rest */
const MELODY = [5, -1, 7, 6, -1, 4, 5, -1, 8, -1, 7, 5, 4, -1, 2, -1];
const BASS = [73.42, 0, 0, 0, 87.31, 0, 0, 0, 65.41, 0, 0, 0, 98.0, 0, 87.31, 0];

export interface NoteEvent {
  line: number;
  at: number;
}

export class Synth {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private bins: Uint8Array<ArrayBuffer> | null = null;
  private timer = 0;
  private step = 0;
  private next = 0;
  private listeners: ((n: NoteEvent) => void)[] = [];
  playing = false;

  /* Returns a function that stops listening */
  onNote(fn: (n: NoteEvent) => void) {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  async start() {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0;
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.analyser.smoothingTimeConstant = 0.82;
      this.bins = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));
      this.master.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    await this.ctx.resume();
    const now = this.ctx.currentTime;
    this.master!.gain.cancelScheduledValues(now);
    this.master!.gain.setTargetAtTime(0.5, now, 0.15);
    this.next = now + 0.05;
    this.playing = true;
    this.schedule();
  }

  stop() {
    if (!this.ctx || !this.master) return;
    this.playing = false;
    window.clearTimeout(this.timer);
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
  }

  /* Five bands from low to high, each 0 to 1 */
  bands(out: Float32Array) {
    if (!this.analyser || !this.bins || !this.playing) {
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
    while (this.next < this.ctx.currentTime + LOOKAHEAD) {
      this.play(this.step % 16, this.next);
      this.next += STEP;
      this.step += 1;
    }
    this.timer = window.setTimeout(() => this.schedule(), 25);
  }

  private play(i: number, at: number) {
    const note = MELODY[i]!;
    if (note >= 0) {
      this.voice(SCALE[note]!, at, 'triangle', 0.18, STEP * 1.8, 2400);
      const line = Math.min(4, Math.floor((note / SCALE.length) * 5));
      const delay = Math.max(0, (at - this.ctx!.currentTime) * 1000);
      window.setTimeout(() => this.listeners.forEach((fn) => fn({ line, at })), delay);
    }
    const bass = BASS[i]!;
    if (bass) this.voice(bass, at, 'sine', 0.42, STEP * 3.5, 600);
    if (i % 2 === 0) this.voice(i % 4 === 0 ? 2200 : 3100, at, 'square', 0.015, 0.03, 8000);
  }

  private voice(freq: number, at: number, type: OscillatorType, peak: number, length: number, cutoff: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(peak, at + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(filter).connect(env).connect(this.master!);
    osc.start(at);
    osc.stop(at + length + 0.05);
  }
}
