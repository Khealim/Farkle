import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Die } from '../engine/types';
import type { Theme } from '../ui/settings';
import { dieMaterials, orientationFor } from './faces';

const DIE_SIZE = 0.92;
const TRAY_SLOTS: [number, number][] = [
  [-1.5, 0.75],
  [0, 0.75],
  [1.5, 0.75],
  [-1.5, -0.75],
  [0, -0.75],
  [1.5, -0.75],
];
const KEPT_Z = -2.45;
const KEPT_SCALE = 0.55;

interface Props {
  die: Die;
  theme: Theme;
  rolling: boolean;
  rollId: number;
  onTap: (id: number) => void;
}

interface Anim {
  rollId: number;
  start: number; // ms timestamp, set on first frame
  duration: number;
  fromX: number;
  fromZ: number;
  spin: THREE.Vector3; // tumble angular velocity
  active: boolean;
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

export function Die3D({ die, theme, rolling, rollId, onTap }: Props) {
  const group = useRef<THREE.Group>(null!);
  // the spinner holds the die's rotation; the selection ring stays flat on the outer group
  const spinner = useRef<THREE.Group>(null!);
  const materials = useMemo(() => dieMaterials(theme, die.special), [theme, die.special]);
  const geometry = useMemo(
    () =>
      theme === 'medieval'
        ? new RoundedBoxGeometry(DIE_SIZE, DIE_SIZE, DIE_SIZE, 4, 0.09)
        : new THREE.BoxGeometry(DIE_SIZE, DIE_SIZE, DIE_SIZE),
    [theme],
  );
  const anim = useRef<Anim>({
    rollId: -1,
    start: 0,
    duration: 1,
    fromX: 0,
    fromZ: 0,
    spin: new THREE.Vector3(),
    active: false,
  });

  const [slotX, slotZ] = TRAY_SLOTS[die.id];
  const targetQuat = useMemo(() => {
    const yaw = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(0, ((die.id * 137 + die.value * 53) % 360) * (Math.PI / 180) * 0.15, 0),
    );
    return yaw.multiply(orientationFor(die.value));
  }, [die.value, die.id]);

  // (Re)start the tumble when a new roll happens and this die participates.
  if (rolling && !die.kept && anim.current.rollId !== rollId) {
    anim.current = {
      rollId,
      start: 0,
      duration: 0.85 + die.id * 0.07,
      fromX: slotX + (Math.random() - 0.5) * 1.2,
      fromZ: slotZ + (Math.random() - 0.5) * 1.2,
      spin: new THREE.Vector3(
        6 + Math.random() * 6,
        4 + Math.random() * 4,
        6 + Math.random() * 6,
      ),
      active: true,
    };
  }

  useFrame((state, delta) => {
    const g = group.current;
    const r = spinner.current;
    if (!g || !r) return;
    const a = anim.current;

    const restY = die.kept
      ? (DIE_SIZE * KEPT_SCALE) / 2
      : DIE_SIZE / 2 + (die.selected ? 0.45 : 0);
    const targetX = die.kept ? -2.1 + die.id * 0.85 : slotX;
    const targetZ = die.kept ? KEPT_Z : slotZ;
    const targetScale = die.kept ? KEPT_SCALE : 1;

    if (a.active) {
      if (a.start === 0) a.start = state.clock.elapsedTime;
      const t = Math.min((state.clock.elapsedTime - a.start) / a.duration, 1);
      const e = easeOutCubic(t);

      // fall from above with a dampened bounce
      const h = 3.2 * (1 - e);
      const bounce = Math.abs(Math.sin(t * Math.PI * 2.2)) * 0.5 * (1 - t);
      g.position.set(
        THREE.MathUtils.lerp(a.fromX, targetX, e),
        DIE_SIZE / 2 + h + bounce,
        THREE.MathUtils.lerp(a.fromZ, targetZ, e),
      );

      if (t < 0.62) {
        // free tumble with decaying angular velocity
        const damp = 1 - t * 0.8;
        r.rotation.x += a.spin.x * damp * delta;
        r.rotation.y += a.spin.y * damp * delta;
        r.rotation.z += a.spin.z * damp * delta;
      } else {
        // settle onto the final face
        const k = (t - 0.62) / 0.38;
        r.quaternion.slerp(targetQuat, easeOutCubic(k) * 0.6 + 0.12);
      }

      if (t >= 1) {
        a.active = false;
        r.quaternion.copy(targetQuat);
        g.position.set(targetX, DIE_SIZE / 2, targetZ);
      }
      return;
    }

    // idle: ease toward rest pose (selection lift, kept rail slide)
    g.position.x = THREE.MathUtils.damp(g.position.x, targetX, 10, delta);
    g.position.y = THREE.MathUtils.damp(g.position.y, restY, 12, delta);
    g.position.z = THREE.MathUtils.damp(g.position.z, targetZ, 10, delta);
    const s = THREE.MathUtils.damp(g.scale.x, targetScale, 10, delta);
    g.scale.setScalar(s);
    r.quaternion.slerp(targetQuat, Math.min(1, 12 * delta));
  });

  return (
    <group ref={group} position={[slotX, DIE_SIZE / 2, slotZ]}>
      <group ref={spinner}>
        <mesh
          castShadow
          receiveShadow
          geometry={geometry}
          material={materials}
          onPointerDown={(e) => {
            e.stopPropagation();
            onTap(die.id);
          }}
        />
      </group>
      {die.selected && !die.kept && (
        <mesh position={[0, -DIE_SIZE / 2 + 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.62, 0.78, 32]} />
          <meshBasicMaterial color="#e8b84b" transparent opacity={0.9} />
        </mesh>
      )}
    </group>
  );
}
