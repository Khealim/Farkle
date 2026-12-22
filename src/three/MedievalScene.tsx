import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { makeLeatherTexture, makeWoodTexture } from './textures';

function Candle({ position }: { position: [number, number, number] }) {
  const light = useRef<THREE.PointLight>(null!);
  const flame = useRef<THREE.Mesh>(null!);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const flicker = 1 + Math.sin(t * 13) * 0.07 + Math.sin(t * 31.7) * 0.05 + Math.sin(t * 5.3) * 0.06;
    if (light.current) light.current.intensity = 34 * flicker;
    if (flame.current) {
      flame.current.scale.set(1 - (flicker - 1) * 0.6, flicker, 1 - (flicker - 1) * 0.6);
      flame.current.rotation.z = Math.sin(t * 7) * 0.08;
    }
  });

  return (
    <group position={position}>
      {/* pewter holder */}
      <mesh position={[0, 0.04, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.46, 0.08, 24]} />
        <meshStandardMaterial color="#8c867a" metalness={0.6} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.24, 0.22, 20]} />
        <meshStandardMaterial color="#8c867a" metalness={0.6} roughness={0.5} />
      </mesh>
      {/* wax */}
      <mesh position={[0, 0.7, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.18, 0.95, 20]} />
        <meshStandardMaterial color="#e7dcbc" roughness={0.85} emissive="#6a4a1c" emissiveIntensity={0.35} />
      </mesh>
      {/* flame */}
      <mesh ref={flame} position={[0, 1.33, 0]}>
        <sphereGeometry args={[0.09, 12, 12]} />
        <meshBasicMaterial color="#ffd27a" />
      </mesh>
      <pointLight ref={light} position={[0, 1.45, 0]} color="#ffa24a" distance={18} decay={2} />
    </group>
  );
}

function Tankard({ position }: { position: [number, number, number] }) {
  const profile = useMemo(
    () =>
      [
        [0.0, 0.0],
        [0.5, 0.0],
        [0.53, 0.06],
        [0.47, 0.98],
        [0.5, 1.02],
        [0.43, 1.02],
        [0.41, 0.98],
        [0.41, 0.5],
        [0.0, 0.5],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
    [],
  );
  const pewter = <meshStandardMaterial color="#9a9486" metalness={0.65} roughness={0.42} side={THREE.DoubleSide} />;

  return (
    <group position={position} rotation={[0, 0.6, 0]}>
      <mesh castShadow receiveShadow>
        <latheGeometry args={[profile, 32]} />
        {pewter}
      </mesh>
      {/* ale */}
      <mesh position={[0, 0.86, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.41, 28]} />
        <meshStandardMaterial color="#9a5413" roughness={0.25} emissive="#5a2c05" emissiveIntensity={0.6} />
      </mesh>
      {/* handle */}
      <mesh position={[0.5, 0.52, 0]} rotation={[0, 0, -Math.PI / 2 + 0.2]} castShadow>
        <torusGeometry args={[0.28, 0.06, 10, 20, Math.PI]} />
        {pewter}
      </mesh>
    </group>
  );
}

/** Tavern table: lit by a candle, worn planks, a stitched leather mat for the dice. */
export function MedievalScene() {
  const { size } = useThree();
  const wood = useMemo(() => makeWoodTexture(5), []);
  const leather = useMemo(() => makeLeatherTexture(), []);
  const aspect = size.width / size.height;

  // wide: props on the table edge beside the mat (clear of the corner cards); tall: along the back edge
  const wide = aspect > 1.2;
  const candlePos: [number, number, number] = wide ? [-3.35, 0, -2.0] : [-2.2, 0, -4.6];
  const tankardPos: [number, number, number] = wide ? [3.35, 0, -1.9] : [2.2, 0, -4.4];

  return (
    <>
      <color attach="background" args={['#0d0703']} />
      <fog attach="fog" args={['#0d0703', 15, 42]} />

      <ambientLight intensity={0.3} color="#ffcf99" />
      <directionalLight
        position={[-5, 8, 3]}
        intensity={1.15}
        color="#ffb870"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
      />

      {/* planked table */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial map={wood} bumpMap={wood} bumpScale={1.2} roughness={0.88} />
      </mesh>

      {/* leather dice mat */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0.05]} receiveShadow>
        <circleGeometry args={[3.7, 64]} />
        <meshStandardMaterial map={leather} bumpMap={leather} bumpScale={1.4} roughness={0.92} />
      </mesh>

      <Candle position={candlePos} />
      <Tankard position={tankardPos} />
    </>
  );
}
