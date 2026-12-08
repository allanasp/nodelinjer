'use client';

/* Three.js objects (camera, uniforms) are meant to be changed every frame in useFrame */
/* eslint-disable react-hooks/immutability */

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { grooveFragment, grooveVertex } from '@/lib/grooves';
import type { Synth } from '@/lib/synth';

/**
 * The record as a real object: vinyl with grooves that follow the music, a
 * blue label, a platter and a tonearm that swings onto the record when the
 * music plays. The scroll tilts the camera from straight above, where it
 * looks like the flat record, to a view across the room.
 */

interface Props {
  synth: Synth;
  playing: boolean;
  progress: React.RefObject<number>;
  reduced: boolean;
}

const GROOVE_RADII = [0.42, 0.54, 0.66, 0.78, 0.9];

/* Each melody note becomes a small light that rides its groove round */
function Notes({ synth }: { synth: Synth }) {
  const group = useRef<THREE.Group>(null);
  const notes = useRef(Array.from({ length: 8 }, () => ({ p: 0, line: 0, a: 0 })));

  useEffect(
    () =>
      synth.onNote(({ line }) => {
        const list = notes.current;
        const slot = list.reduce((low, n) => (n.a < low.a ? n : low), list[0]!);
        slot.p = 0;
        slot.line = line;
        slot.a = 1;
      }),
    [synth]
  );

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    notes.current.forEach((n, i) => {
      const mesh = g.children[i] as THREE.Mesh;
      if (n.a > 0) {
        n.p += dt / 2.6;
        if (n.p > 0.8) n.a = Math.max(0, n.a - dt * 2.5);
        if (n.p >= 1) n.a = 0;
      }
      /* The group already turns with the record, so the angle is the note's own */
      const ang = n.p * Math.PI * 2;
      const r = GROOVE_RADII[n.line]!;
      mesh.position.set(Math.cos(ang) * r, 0.02, -Math.sin(ang) * r);
      mesh.scale.setScalar(0.6 + n.a * 0.6);
      (mesh.material as THREE.MeshBasicMaterial).opacity = n.a;
      mesh.visible = n.a > 0.01;
    });
  });

  return (
    <group ref={group}>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} visible={false}>
          <sphereGeometry args={[0.022, 16, 16]} />
          <meshBasicMaterial color="#8fb2ff" transparent toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function Scene({ synth, playing, progress, reduced }: Props) {
  const record = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const spin = useRef(0);
  const energy = useRef(0);
  const bands = useMemo(() => new Float32Array(5), []);
  const target = useMemo(() => new Float32Array(5), []);
  const { camera, size } = useThree();

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: grooveVertex,
        fragmentShader: grooveFragment,
        uniforms: {
          uTime: { value: 0 },
          uBands: { value: new Float32Array(5) },
          uLight: { value: new THREE.Vector3(0.8, 0, 0) }
        }
      }),
    []
  );

  useEffect(() => () => material.dispose(), [material]);

  /* Camera offsets from the point it looks at: straight above, then across the room */
  const top = useMemo(() => new THREE.Vector3(0, 4.8, 0.001), []);
  const side = useMemo(() => new THREE.Vector3(0.6, 2.2, 3.9), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const offset = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, rawDt) => {
    const dt = Math.min(0.05, rawDt);
    synth.bands(target);
    energy.current += ((playing ? 1 : 0) - energy.current) * Math.min(1, dt * 2);
    for (let i = 0; i < 5; i++) bands[i] = bands[i]! + ((target[i]! || 0.02) - bands[i]!) * Math.min(1, dt * 12);

    /* 33 rpm when playing, standing still otherwise or with reduced motion */
    if (!reduced) spin.current += dt * 3.46 * energy.current;
    if (record.current) record.current.rotation.y = spin.current;

    const u = material.uniforms;
    u.uTime!.value += reduced ? 0 : dt * (0.35 + 0.65 * energy.current);
    (u.uBands!.value as Float32Array).set(bands);
    u.uLight!.value.x = -spin.current + 0.8;

    /* The tonearm swings in over the record while it plays */
    if (arm.current) {
      const to = playing ? -0.42 : 0;
      arm.current.rotation.y += (to - arm.current.rotation.y) * Math.min(1, dt * (reduced ? 30 : 2.5));
    }

    /* From straight above to a view across the room, eased with the scroll */
    const t = THREE.MathUtils.smoothstep(progress.current ?? 0, 0, 1);
    /* Like the flat record: right of the text on wide screens, lower on phones */
    const wide = size.width / size.height > 1.2;
    if (wide) look.set(-0.85, 0, 0);
    else look.set(0, 0, -0.75 * (1 - t) - 0.35 * t);
    offset.lerpVectors(top, side, t);
    camera.position.copy(look).add(offset);
    camera.lookAt(look);
  });

  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[2.5, 4, 2]} intensity={1.6} />
      <pointLight position={[-1.2, 0.5, 0.8]} intensity={1.2} color="#6b99ff" distance={3} />

      {/* Platter and plinth */}
      <mesh position={[0, -0.05, 0]}>
        <cylinderGeometry args={[1.06, 1.06, 0.06, 96]} />
        <meshStandardMaterial color="#1b1b1d" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0.3, -0.16, 0]}>
        <boxGeometry args={[3.1, 0.16, 2.5]} />
        <meshStandardMaterial color="#0f0e0d" roughness={0.9} />
      </mesh>

      <group ref={record}>
        {/* Vinyl, label and spindle */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={material}>
          <ringGeometry args={[0.3, 1, 256, 1]} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
          <circleGeometry args={[0.3, 96]} />
          <meshStandardMaterial color="#1450aa" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.06, 24]} />
          <meshStandardMaterial color="#c9c3b4" metalness={0.9} roughness={0.2} />
        </mesh>
        <Notes synth={synth} />
      </group>

      {/* Tonearm: pivot, arm and headshell */}
      <group ref={arm} position={[1.35, 0.06, -0.85]}>
        <mesh>
          <cylinderGeometry args={[0.07, 0.09, 0.12, 32]} />
          <meshStandardMaterial color="#9a9486" metalness={0.9} roughness={0.25} />
        </mesh>
        <mesh position={[-0.55, 0.05, 0.55]} rotation={[0, Math.PI / 4, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 1.55, 16]} />
          <meshStandardMaterial color="#c9c3b4" metalness={0.95} roughness={0.15} />
        </mesh>
        <mesh position={[-1.1, 0.04, 1.1]} rotation={[0, Math.PI / 4, 0]}>
          <boxGeometry args={[0.16, 0.03, 0.08]} />
          <meshStandardMaterial color="#2a2a2c" metalness={0.5} roughness={0.4} />
        </mesh>
      </group>
    </>
  );
}

export default function Record3D(props: Props) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 3.4, 0.001], fov: 35, near: 0.1, far: 50 }}
      gl={{ antialias: true, powerPreference: 'low-power' }}
      onCreated={({ gl }) => gl.setClearColor('#0a0a09')}
      aria-hidden="true"
    >
      <Scene {...props} />
    </Canvas>
  );
}
