import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import { useLayoutEffect } from 'react';
import * as THREE from 'three';
import type { Die } from '../engine/types';
import type { Theme } from '../ui/settings';
import { Die3D } from './Die3D';
import { MedievalScene } from './MedievalScene';

interface Props {
  dice: Die[];
  theme: Theme;
  rolling: boolean;
  rollId: number;
  onTap: (id: number) => void;
}

/** Backs the camera off until the full width of the tray (dice + kept rail) fits. */
function ResponsiveCamera() {
  const { camera, size } = useThree();
  useLayoutEffect(() => {
    const aspect = size.width / size.height;
    const halfTan = Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov) / 2);
    const HALF_WIDTH = 2.9; // world units from center to the outer edge of the rail
    const fitWidth = HALF_WIDTH / (halfTan * aspect) / 1.03;
    const dist = Math.max(7, fitWidth);
    camera.position.set(0, dist * 0.82, dist * 0.62);
    // wide screens keep two button stacks in the bottom corners, so frame the dice a bit higher
    camera.lookAt(0, 0, aspect > 1.2 ? 0.05 : -0.4);
    camera.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

function RegularScene() {
  return (
    <>
      <ambientLight intensity={0.55} color="#ffe8c9" />
      <directionalLight
        position={[4, 8, 3]}
        intensity={1.6}
        color="#ffdfae"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
      />
      <pointLight position={[-4, 5, -3]} intensity={0.4} color="#ff9d5c" />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#4a3321" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0.1]} receiveShadow>
        <circleGeometry args={[3.4, 48]} />
        <meshStandardMaterial color="#5c4328" roughness={1} />
      </mesh>
    </>
  );
}

export function DiceTray({ dice, theme, rolling, rollId, onTap }: Props) {
  return (
    <Canvas
      // a fresh GL scene per theme avoids stale lights/fog bleeding between themes
      key={theme}
      shadows
      dpr={[1, 2]}
      camera={{ fov: 42, near: 0.5, far: 60 }}
      gl={{ antialias: true }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
      }}
    >
      <ResponsiveCamera />
      {theme === 'medieval' ? <MedievalScene /> : <RegularScene />}

      <ContactShadows
        position={[0, 0.02, 0]}
        opacity={theme === 'medieval' ? 0.65 : 0.5}
        scale={12}
        blur={2.2}
        far={2}
      />

      {dice.map((d) => (
        <Die3D key={d.id} die={d} theme={theme} rolling={rolling} rollId={rollId} onTap={onTap} />
      ))}
    </Canvas>
  );
}
