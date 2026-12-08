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
    const offNote = synth.onNote(({ line }) => {
      const slot = notes.reduce((low, n) => (n.a < low.a ? n : low), notes[0]!);
      slot.p = 0;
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
      const aspect = el!.width / el!.height;
      if (aspect > 1.2) {
        gl!.uniform2f(uCenter, Math.min(0.45, aspect * 0.18), 0);
        gl!.uniform1f(uScale, 1);
      } else {
        gl!.uniform2f(uCenter, 0, -0.18);
        gl!.uniform1f(uScale, Math.min(1, aspect / 0.95));
      }
      gl!.uniform1fv(uBands, bands);
      gl!.uniform3fv(uNotes, noteData);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      offNote();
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
