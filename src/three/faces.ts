import * as THREE from 'three';
import type { Face, SpecialKind } from '../engine/types';
import { SPECIALS } from '../engine/specials';
import type { Theme } from '../ui/settings';
import { makeBoneFace } from './textures';

/** Pip positions on a 256x256 face, in grid units of 64 from center. */
const PIPS: Record<Face, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};

function makeFaceTexture(n: Face): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // ivory bone base with subtle vignette
  const grad = ctx.createRadialGradient(size / 2, size / 2, 40, size / 2, size / 2, 190);
  grad.addColorStop(0, '#f3ead6');
  grad.addColorStop(1, '#d9cba8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // worn edge
  ctx.strokeStyle = 'rgba(90, 70, 40, 0.35)';
  ctx.lineWidth = 14;
  ctx.strokeRect(4, 4, size - 8, size - 8);

  // pips
  const c = size / 2;
  const step = 64;
  for (const [gx, gy] of PIPS[n]) {
    const x = c + gx * step;
    const y = c + gy * step;
    const pip = ctx.createRadialGradient(x - 5, y - 5, 2, x, y, 24);
    pip.addColorStop(0, '#5a4632');
    pip.addColorStop(1, '#2b1d10');
    ctx.fillStyle = pip;
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const cachedMaterials: Record<string, THREE.MeshStandardMaterial[]> = {};

/**
 * Materials in BoxGeometry order [+x, -x, +y, -y, +z, -z]
 * mapped to faces [3, 4, 1, 6, 2, 5] (opposite faces sum to 7).
 * Special dice reuse the base textures with a tint and a faint glow.
 */
export function dieMaterials(theme: Theme, special?: SpecialKind): THREE.MeshStandardMaterial[] {
  const key = `${theme}:${special ?? 'plain'}`;
  let mats = cachedMaterials[key];
  if (mats) return mats;

  if (special) {
    const tint = new THREE.Color(SPECIALS[special].tint);
    mats = dieMaterials(theme).map((base) => {
      const m = base.clone();
      m.color.copy(tint);
      m.emissive.copy(tint);
      m.emissiveIntensity = 0.16;
      return m;
    });
  } else {
    const order: Face[] = [3, 4, 1, 6, 2, 5];
    mats = order.map((face) => {
      if (theme === 'medieval') {
        const map = makeBoneFace(face, PIPS[face]);
        return new THREE.MeshStandardMaterial({
          map,
          bumpMap: map,
          bumpScale: 1.4,
          roughness: 0.82,
          metalness: 0,
        });
      }
      return new THREE.MeshStandardMaterial({
        map: makeFaceTexture(face),
        roughness: 0.55,
        metalness: 0.05,
      });
    });
  }
  cachedMaterials[key] = mats;
  return mats;
}

/** Quaternion that puts `value` on top (+y). */
export function orientationFor(value: Face): THREE.Quaternion {
  const e = new THREE.Euler();
  switch (value) {
    case 1:
      break;
    case 2:
      e.set(-Math.PI / 2, 0, 0);
      break;
    case 3:
      e.set(0, 0, Math.PI / 2);
      break;
    case 4:
      e.set(0, 0, -Math.PI / 2);
      break;
    case 5:
      e.set(Math.PI / 2, 0, 0);
      break;
    case 6:
      e.set(Math.PI, 0, 0);
      break;
  }
  return new THREE.Quaternion().setFromEuler(e);
}
