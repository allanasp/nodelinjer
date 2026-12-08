'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { fragmentSource, vertexSource } from '@/lib/shader';
import { usePlayer } from './Player';
import styles from './Stage.module.css';

/**
 * The full-screen picture behind the page. It draws the shader every frame,
 * feeds it the five frequency bands and the notes that are playing, and lets
 * the scroll position turn the staff into a record. With reduced motion the
 * lines still follow the music, but nothing drifts or spins on its own.
 */

interface Note {
  p: number;
  line: number;
  a: number;
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
  return s;
}

export function Stage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { synth, playing } = usePlayer();
  const playingRef = useRef(playing);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  useEffect(() => {
    const el = canvas.current;
    if (!el || !synth) return;
    const gl = el.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) {
      setFailed(true);
      return;
    }

    let program: WebGLProgram;
    try {
      program = gl.createProgram()!;
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertexSource));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragmentSource));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('link');
    } catch {
      setFailed(true);
      return;
    }
    gl.useProgram(program);

    /* One triangle that covers the screen */
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (name: string) => gl.getUniformLocation(program, name);
    const uRes = u('u_res');
    const uDpr = u('u_dpr');
    const uTime = u('u_time');
    const uSpin = u('u_spin');
    const uMorph = u('u_morph');
    const uCenter = u('u_center');
    const uScale = u('u_scale');
    const uBands = u('u_bands');
    const uNotes = u('u_notes');

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let dpr = 1;

    function resize() {
      const cap = window.innerWidth < 700 ? 1.5 : 2;
      dpr = Math.min(window.devicePixelRatio || 1, cap);
      el!.width = Math.round(el!.clientWidth * dpr);
      el!.height = Math.round(el!.clientHeight * dpr);
      gl!.viewport(0, 0, el!.width, el!.height);
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    /* Each melody note becomes a dot that travels along its line */
    const notes: Note[] = Array.from({ length: 8 }, () => ({ p: 0, line: 0, a: 0 }));
    const kicks = new Float32Array(5);
    const offNote = synth.onNote(({ line, from }) => {
      const slot = notes.reduce((low, n) => (n.a < low.a ? n : low), notes[0]!);
      slot.p = from ?? 0;
      /* Only plucked notes carry a start point; they make their line ring */
      if (from !== undefined) kicks[line] = 1;
      slot.line = line;
      slot.a = 1;
    });

    /* Scroll turns the staff into a record, scrubbed with the scrollbar */
    gsap.registerPlugin(ScrollTrigger);
    const state = { morph: 0 };
    const trigger = ScrollTrigger.create({
      trigger: '#rille',
      start: 'top 85%',
      end: 'top 15%',
      scrub: reduced.matches ? false : 0.6,
      onUpdate: (self) => {
        state.morph = reduced.matches ? (self.progress > 0.5 ? 1 : 0) : self.progress;
      }
    });

    /* Where the record sits; the same numbers go to the shader */
    function placement(aspect: number) {
      return aspect > 1.2
        ? { cx: Math.min(0.45, aspect * 0.18), cy: 0, scale: 1 }
        : { cx: 0, cy: -0.18, scale: Math.min(1, aspect / 0.95) };
    }

    /* Which line, if any, is under a point on the screen, and where along it */
    function hit(clientX: number, clientY: number) {
      const w = el!.clientWidth;
      const h = el!.clientHeight;
      const x = (clientX - w / 2) / h;
      const y = (h / 2 - clientY) / h;
      const halfW = w / 2 / h;
      let best = -1;
      let bestD = 1;
      let from = 0;
      if (state.morph < 0.5) {
        for (let i = 0; i < 5; i++) {
          const d = Math.abs(y - ((i - 2) * 0.07 - 0.27));
          if (d < bestD) [best, bestD] = [i, d];
        }
        from = Math.min(1, Math.max(0, (x + halfW * 0.85) / (halfW * 1.7)));
        return bestD < 0.03 ? { line: best, from } : null;
      }
      const p = placement(w / h);
      const rx = (x - p.cx) / p.scale;
      const ry = (y - p.cy) / p.scale;
      const r = Math.hypot(rx, ry);
      for (let i = 0; i < 5; i++) {
        const d = Math.abs(r - (0.15 + i * 0.05));
        if (d < bestD) [best, bestD] = [i, d];
      }
      const ang = Math.atan2(ry, rx) - spin;
      from = (((ang / (Math.PI * 2)) % 1) + 1) % 1;
      return bestD < 0.022 ? { line: best, from } : null;
    }

    /* Tap or click a line to play it; links, buttons and panels keep their clicks */
    const interactive = 'a, button, input, select, textarea, label, [data-no-pluck]';
    function onDown(e: PointerEvent) {
      if ((e.target as Element).closest(interactive)) return;
      const h = hit(e.clientX, e.clientY);
      if (h) void synth!.pluck(h.line, h.from);
    }
    function onMove(e: PointerEvent) {
      if (e.pointerType !== 'mouse') return;
      const over = !(e.target as Element).closest(interactive) && hit(e.clientX, e.clientY);
      document.documentElement.style.cursor = over ? 'pointer' : '';
    }
    /* Keys 1 to 5 play the lines from the bottom up, for those without a mouse */
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as Element).closest('input, textarea, select')) return;
      const n = Number(e.key);
      if (n >= 1 && n <= 5) void synth!.pluck(n - 1, 0);
    }
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('keydown', onKey);

    const target = new Float32Array(5);
    const bands = new Float32Array(5);
    const noteData = new Float32Array(24);
    let time = 0;
    let spin = 0;
    let energy = 0;
    let last = performance.now();
    let raf = 0;

    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const still = reduced.matches;

      synth!.bands(target);
      energy += ((playingRef.current ? 1 : 0) - energy) * Math.min(1, dt * 2);
      for (let i = 0; i < 5; i++) {
        bands[i] = bands[i]! + ((target[i]! || 0.02) - bands[i]!) * Math.min(1, dt * 12);
        /* A plucked line rings for a moment, even when nothing else plays */
        kicks[i] = Math.max(0, kicks[i]! - dt * 2.2);
        bands[i] = Math.min(1, bands[i]! + kicks[i]! * 0.5);
      }
      if (!still) {
        time += dt * (0.35 + 0.65 * energy);
        spin += dt * (0.08 + 0.55 * energy);
      }

      notes.forEach((n, i) => {
        if (n.a > 0) {
          n.p += dt / 2.6;
          if (n.p > 0.8) n.a = Math.max(0, n.a - dt * 2.5);
          if (n.p >= 1) n.a = 0;
        }
        noteData[i * 3] = n.p;
        noteData[i * 3 + 1] = n.line;
        noteData[i * 3 + 2] = n.a;
      });

      gl!.uniform2f(uRes, el!.width, el!.height);
      gl!.uniform1f(uDpr, dpr);
      gl!.uniform1f(uTime, time);
      gl!.uniform1f(uSpin, spin);
      gl!.uniform1f(uMorph, state.morph);
      /* Wide screens: the record moves right of the text. Phones: smaller and lower */
      const place = placement(el!.width / el!.height);
      gl!.uniform2f(uCenter, place.cx, place.cy);
      gl!.uniform1f(uScale, place.scale);
      gl!.uniform1fv(uBands, bands);
      gl!.uniform3fv(uNotes, noteData);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      offNote();
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('keydown', onKey);
      document.documentElement.style.cursor = '';
      ro.disconnect();
      trigger.kill();
    };
  }, [synth]);

  return (
    <>
      <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
      {failed && (
        <p className={styles.fallback} role="status">
          Din browser kan ikke tegne WebGL, så du ser ikke linjerne. Lyden virker stadig.
        </p>
      )}
    </>
  );
}
