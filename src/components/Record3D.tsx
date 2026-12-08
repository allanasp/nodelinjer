'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { grooveFragment, grooveVertex } from '@/lib/grooves';
import { handover, placement, scene } from '@/lib/scene';
import type { Synth } from '@/lib/synth';

/**
 * The one record. It takes over from the flat drawing seen from straight
 * above, then tilts out into the room as you scroll. It is also the bass
 * sequencer: five grooves are five bass notes, the record turns once per
 * bar, and a note sounds as its mark passes the pickup at the top.
 */

interface Props {
  synth: Synth;
  playing: boolean;
  reduced: boolean;
  layer: React.RefObject<HTMLDivElement | null>;
}

const GROOVES = [0.42, 0.54, 0.66, 0.78, 0.9];
const TAU = Math.PI * 2;
const FOV = 35;

/* Local position on the record for a groove and an angle; angle 90° is the pickup */
function onRecord(groove: number, angle: number, out: THREE.Vector3) {
  const r = GROOVES[groove]!;
  return out.set(Math.cos(angle) * r, 0.012, -Math.sin(angle) * r);
}

/* A mark for each bass note; the one under the pickup lights up blue */
function BassMarks({ synth }: { synth: Synth }) {
  const group = useRef<THREE.Group>(null);
  const v = useMemo(() => new THREE.Vector3(), []);
  const ink = useMemo(() => new THREE.Color('#f2ede0'), []);
  const blue = useMemo(() => new THREE.Color('#8fb2ff'), []);

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const now = Math.floor(synth.position());
    synth.bass.forEach((groove, s) => {
      const mesh = g.children[s] as THREE.Mesh;
      mesh.visible = groove >= 0;
      if (groove < 0) return;
      mesh.position.copy(onRecord(groove, Math.PI / 2 + (s / 16) * TAU, v));
      const lit = now === s;
      (mesh.material as THREE.MeshBasicMaterial).color.copy(lit ? blue : ink);
      mesh.scale.setScalar(lit ? 1.5 : 1);
    });
  });

  return (
    <group ref={group}>
      {Array.from({ length: 16 }, (_, i) => (
        <mesh key={i} visible={false}>
          <sphereGeometry args={[0.026, 16, 12]} />
          <meshBasicMaterial toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function Scene({ synth, playing, reduced, layer }: Props) {
  const record = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const energy = useRef(0);
  const bar = useRef(0);
  const bands = useMemo(() => new Float32Array(5), []);
  const target = useMemo(() => new Float32Array(5), []);
  const { camera, size, gl } = useThree();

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

  /* The record is ready: the flat drawing may hand over to it */
  useEffect(() => {
    scene.ready = true;
    return () => {
      scene.ready = false;
    };
  }, []);

  /* Tap a groove to put a bass note on that step, or take it off */
  useEffect(() => {
    const ray = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPoint = new THREE.Vector3();
    const ndc = new THREE.Vector2();
    const interactive = 'a, button, input, select, textarea, label, [data-no-pluck]';

    function onDown(e: PointerEvent) {
      if (handover(scene.morph) < 0.5) return;
      if ((e.target as Element).closest?.(interactive)) return;
      const rect = gl.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      if (!ray.ray.intersectPlane(plane, hitPoint)) return;
      const r = Math.hypot(hitPoint.x, hitPoint.z);
      let groove = -1;
      let best = 0.05;
      GROOVES.forEach((g, i) => {
        if (Math.abs(r - g) < best) [groove, best] = [i, Math.abs(r - g)];
      });
      if (groove < 0) return;
      /* Undo the record's turn to find the step under the tap */
      const local = Math.atan2(-hitPoint.z, hitPoint.x) + bar.current;
      const step = ((Math.round(((local - Math.PI / 2) / TAU) * 16) % 16) + 16) % 16;
      if (synth.toggleBass(step, groove)) void synth.pluckBass(groove);
    }

    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [camera, gl, synth]);

  /* Camera offsets from the point it looks at: straight above, then across the room */
  const side = useMemo(() => new THREE.Vector3(0.6, 2.2, 3.9), []);
  const top = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);
  const offset = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, rawDt) => {
    const dt = Math.min(0.05, rawDt);
    synth.bands(target);
    energy.current += ((playing ? 1 : 0) - energy.current) * Math.min(1, dt * 2);
    for (let i = 0; i < 5; i++) bands[i] = bands[i]! + ((target[i]! || 0.02) - bands[i]!) * Math.min(1, dt * 12);

    /* One turn per bar, clockwise from above, in step with the music */
    const pos = synth.position();
    if (pos >= 0) bar.current = (pos / 16) * TAU;
    if (record.current) record.current.rotation.y = -bar.current;

    const u = material.uniforms;
    u.uTime!.value += reduced ? 0 : dt * (0.35 + 0.65 * energy.current);
    (u.uBands!.value as Float32Array).set(bands);
    u.uLight!.value.x = bar.current + 0.8;

    if (arm.current) {
      const to = playing ? -0.42 : 0;
      arm.current.rotation.y += (to - arm.current.rotation.y) * Math.min(1, dt * (reduced ? 30 : 2.5));
    }

    /*
     * Straight above, the record matches the flat drawing in size and place:
     * its outer groove spans 0.35 of the screen height, like the flat one.
     */
    const aspect = size.width / size.height;
    const place = placement(aspect);
    const fit = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const height = GROOVES[4]! / (0.35 * place.scale * fit);
    const unit = height * fit;
    top.set(0, height, 0.001);
    const t = THREE.MathUtils.smoothstep(scene.tilt, 0, 1);
    look.set(-place.cx * unit, 0, place.cy * unit);
    /* Narrow screens need the camera further back to keep the whole record in view */
    offset.copy(side).multiplyScalar(Math.pow(1 / place.scale, 0.8));
    offset.lerpVectors(top, offset, t);
    camera.position.copy(look).add(offset);
    camera.lookAt(look);

    if (layer.current) layer.current.style.opacity = String(handover(scene.morph));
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
        <BassMarks synth={synth} />
      </group>

      {/* The pickup line at the top, where bass notes sound; it does not turn */}
      <mesh position={[0, 0.014, -0.66]}>
        <boxGeometry args={[0.006, 0.002, 0.68]} />
        <meshBasicMaterial color="#6b99ff" transparent opacity={0.6} toneMapped={false} />
      </mesh>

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
      camera={{ position: [0, 4, 0.001], fov: FOV, near: 0.1, far: 50 }}
      gl={{ antialias: true, powerPreference: 'low-power', alpha: true }}
      aria-hidden="true"
    >
      <Scene {...props} />
    </Canvas>
  );
}
