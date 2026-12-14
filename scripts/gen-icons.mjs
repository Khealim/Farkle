// Generates public/icons/icon-192.png and icon-512.png — a five-pip die on wood.
import { PNG } from 'pngjs';
import { createWriteStream, mkdirSync } from 'node:fs';

const WOOD = [36, 23, 9];
const IVORY = [232, 217, 181];
const IVORY_EDGE = [168, 148, 104];
const PIP = [43, 29, 16];

function dist(x, y, cx, cy) {
  return Math.hypot(x - cx, y - cy);
}

/** Signed distance to a rounded rect centered at c with half-size h and radius r. */
function roundedRect(x, y, c, h, r) {
  const qx = Math.abs(x - c) - (h - r);
  const qy = Math.abs(y - c) - (h - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function generate(size, path) {
  const png = new PNG({ width: size, height: size });
  const c = size / 2;
  const dieHalf = size * 0.33;
  const dieR = size * 0.07;
  const pipR = size * 0.062;
  const pipOff = size * 0.17;
  const pips = [
    [c, c],
    [c - pipOff, c - pipOff],
    [c + pipOff, c - pipOff],
    [c - pipOff, c + pipOff],
    [c + pipOff, c + pipOff],
  ];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let col = WOOD;
      const d = roundedRect(x, y, c, dieHalf, dieR);
      if (d < 0) {
        col = d > -size * 0.015 ? IVORY_EDGE : IVORY;
        for (const [px, py] of pips) {
          if (dist(x, y, px, py) < pipR) col = PIP;
        }
      }
      const i = (size * y + x) << 2;
      png.data[i] = col[0];
      png.data[i + 1] = col[1];
      png.data[i + 2] = col[2];
      png.data[i + 3] = 255;
    }
  }
  png.pack().pipe(createWriteStream(path));
  console.log('wrote', path);
}

mkdirSync('public/icons', { recursive: true });
generate(192, 'public/icons/icon-192.png');
generate(512, 'public/icons/icon-512.png');
