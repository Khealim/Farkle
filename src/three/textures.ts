import * as THREE from 'three';

/** Small seeded PRNG so textures look identical on every load. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return [canvas, canvas.getContext('2d')!];
}

function finish(canvas: HTMLCanvasElement, repeat?: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
  }
  return tex;
}

const PLANK_COLORS = ['#5e4024', '#523720', '#6a4a2a', '#4d331d', '#684628', '#58391f'];

/** Worn tavern-table planks: grain, knots, gaps, ring stains and scratches. */
export function makeWoodTexture(repeat: number): THREE.CanvasTexture {
  const size = 2048;
  const [canvas, ctx] = makeCanvas(size);
  const rand = mulberry32(1403);
  const planks = 8;
  const h = size / planks;

  for (let p = 0; p < planks; p++) {
    const y0 = p * h;
    ctx.fillStyle = PLANK_COLORS[Math.floor(rand() * PLANK_COLORS.length)];
    ctx.fillRect(0, y0, size, h);

    // butt joint: one or two board ends per plank row
    const cuts = [rand() * size];
    if (rand() > 0.5) cuts.push(rand() * size);
    let segStart = 0;
    for (const cut of [...cuts.sort((a, b) => a - b), size]) {
      const shade = (rand() - 0.5) * 34;
      ctx.fillStyle = shade > 0 ? `rgba(255,214,160,${shade / 255})` : `rgba(0,0,0,${-shade / 255})`;
      ctx.fillRect(segStart, y0, cut - segStart, h);

      // grain
      const lines = 70;
      for (let i = 0; i < lines; i++) {
        const y = y0 + rand() * h;
        const amp = 1 + rand() * 4;
        const freq = 0.002 + rand() * 0.006;
        const phase = rand() * 6.28;
        ctx.strokeStyle =
          rand() > 0.35
            ? `rgba(26,14,6,${0.07 + rand() * 0.2})`
            : `rgba(190,140,90,${0.05 + rand() * 0.09})`;
        ctx.lineWidth = 0.6 + rand() * 2.2;
        ctx.beginPath();
        for (let x = segStart; x <= cut; x += 24) {
          const yy = y + Math.sin(x * freq + phase) * amp;
          if (x === segStart) ctx.moveTo(x, yy);
          else ctx.lineTo(x, yy);
        }
        ctx.stroke();
      }

      // gap between board ends
      if (cut < size) {
        ctx.fillStyle = 'rgba(8,4,1,0.85)';
        ctx.fillRect(cut - 3, y0, 6, h);
      }
      segStart = cut;
    }

    // knots
    const knots = Math.floor(rand() * 3);
    for (let k = 0; k < knots; k++) {
      const kx = rand() * size;
      const ky = y0 + h * (0.25 + rand() * 0.5);
      for (let r = 5; r < 34; r += 4) {
        ctx.strokeStyle = `rgba(20,10,4,${0.5 - r / 90})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(kx, ky, r * 1.7, r * 0.85, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(14,7,2,0.7)';
      ctx.beginPath();
      ctx.ellipse(kx, ky, 6, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // plank edges: dark seam with a worn highlight beneath
    ctx.fillStyle = 'rgba(6,3,1,0.9)';
    ctx.fillRect(0, y0, size, 4);
    ctx.fillStyle = 'rgba(210,160,100,0.22)';
    ctx.fillRect(0, y0 + 4, size, 2);
  }

  // ale/wine ring stains
  for (let i = 0; i < 9; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 50 + rand() * 40;
    ctx.strokeStyle = `rgba(12,6,2,${0.1 + rand() * 0.12})`;
    ctx.lineWidth = 4 + rand() * 5;
    ctx.beginPath();
    ctx.arc(x, y, r, rand() * 2, 4 + rand() * 2.2);
    ctx.stroke();
  }

  // knife scratches
  for (let i = 0; i < 160; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 20 + rand() * 120;
    const ang = rand() * Math.PI;
    ctx.strokeStyle = `rgba(215,170,115,${0.07 + rand() * 0.14})`;
    ctx.lineWidth = 0.7 + rand();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  // fine grit
  for (let i = 0; i < 26000; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.1)' : 'rgba(255,220,170,0.06)';
    ctx.fillRect(rand() * size, rand() * size, 1 + rand() * 2, 1 + rand() * 2);
  }

  return finish(canvas, repeat);
}

/** Dark stitched leather dice mat (a circle inscribed in the square canvas). */
export function makeLeatherTexture(): THREE.CanvasTexture {
  const size = 1024;
  const [canvas, ctx] = makeCanvas(size);
  const rand = mulberry32(77);
  const c = size / 2;

  const base = ctx.createRadialGradient(c, c, 40, c, c, c);
  base.addColorStop(0, '#3d2814');
  base.addColorStop(0.75, '#33200f');
  base.addColorStop(1, '#241408');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // pebbled hide grain
  for (let i = 0; i < 40000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 2.6;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(0,0,0,0.16)' : 'rgba(220,170,110,0.07)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // creases
  for (let i = 0; i < 40; i++) {
    ctx.strokeStyle = `rgba(0,0,0,${0.1 + rand() * 0.15})`;
    ctx.lineWidth = 1 + rand() * 2;
    ctx.beginPath();
    const x = rand() * size;
    const y = rand() * size;
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (rand() - 0.5) * 220, y + (rand() - 0.5) * 220, x + (rand() - 0.5) * 300, y + (rand() - 0.5) * 300);
    ctx.stroke();
  }

  // border band and stitching
  ctx.strokeStyle = 'rgba(8,4,1,0.75)';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(c, c, c - 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([16, 12]);
  ctx.strokeStyle = '#c4a574';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(c, c, c - 48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  return finish(canvas);
}

/** One bone-die face; pips are hand-bored, slightly off-centre and ink-black. */
export function makeBoneFace(n: number, pips: [number, number][]): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size);
  const rand = mulberry32(900 + n * 31);

  const base = ctx.createRadialGradient(size / 2, size / 2, 20, size / 2, size / 2, 190);
  base.addColorStop(0, '#efe2c2');
  base.addColorStop(0.7, '#dccaa0');
  base.addColorStop(1, '#bba577');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // yellowed stains and pores
  for (let i = 0; i < 5; i++) {
    const g = ctx.createRadialGradient(rand() * size, rand() * size, 4, rand() * size, rand() * size, 60 + rand() * 50);
    g.addColorStop(0, `rgba(150,110,50,${0.1 + rand() * 0.12})`);
    g.addColorStop(1, 'rgba(150,110,50,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  for (let i = 0; i < 700; i++) {
    ctx.fillStyle = `rgba(90,62,28,${0.06 + rand() * 0.14})`;
    ctx.fillRect(rand() * size, rand() * size, 1 + rand() * 1.5, 1 + rand() * 1.5);
  }
  // hairline cracks
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = `rgba(70,46,20,${0.2 + rand() * 0.2})`;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 6; s++) {
      x += (rand() - 0.5) * 40;
      y += (rand() - 0.3) * 40;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // worn, rounded edge
  ctx.strokeStyle = 'rgba(80,56,26,0.45)';
  ctx.lineWidth = 20;
  ctx.strokeRect(2, 2, size - 4, size - 4);

  // pips
  const c = size / 2;
  const step = 64;
  for (const [gx, gy] of pips) {
    const x = c + gx * step + (rand() - 0.5) * 7;
    const y = c + gy * step + (rand() - 0.5) * 7;
    const rx = 21 + rand() * 4;
    const ry = 21 + rand() * 4;
    // lit rim on the far lip of the hole
    ctx.fillStyle = 'rgba(255,245,220,0.55)';
    ctx.beginPath();
    ctx.ellipse(x + 1.5, y + 2.5, rx + 1.5, ry + 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const hole = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, rx);
    hole.addColorStop(0, '#0e0804');
    hole.addColorStop(1, '#2a1a0c');
    ctx.fillStyle = hole;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  return finish(canvas);
}
