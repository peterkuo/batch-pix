// Original BatchPix lightning-bolt icon artwork (electric orange gradient on rounded square).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function clamp(v, lo = 0, hi = 1) {
  return Math.max(lo, Math.min(hi, v));
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

// Point-in-polygon winding/even-odd test with simple supersampling for smooth edges.
const BOLT = [
  [0.54, 0.16],
  [0.24, 0.56],
  [0.48, 0.56],
  [0.44, 0.84],
  [0.76, 0.44],
  [0.52, 0.44]
];

function inPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = ((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

// Rounded rectangle coverage for subtle dark framing or full bleed orange icon.
function sampleColor(u, v) {
  const t = clamp(u * 0.45 + v * 0.65);
  // Gradient #FB923C -> #F97316 -> #EA580C
  let r = mix(251, 234, t);
  let g = mix(146, 88, t);
  let b = mix(60, 12, t);

  // Subtle corner vignette for industrial depth
  const dx = u - 0.5, dy = v - 0.5;
  const dist = Math.hypot(dx, dy);
  const dark = clamp((dist - 0.36) * 0.45, 0, 0.18);
  r = mix(r, 17, dark);
  g = mix(g, 19, dark);
  b = mix(b, 24, dark);

  // Soft frame border lines suggesting batch photo stack
  const outerBox = (u > 0.13 && u < 0.87 && v > 0.13 && v < 0.87);
  const innerBox = (u > 0.155 && u < 0.845 && v > 0.155 && v < 0.845);
  if (outerBox && !innerBox) {
    const corner = Math.min(Math.abs(u - 0.13), Math.abs(u - 0.87), Math.abs(v - 0.13), Math.abs(v - 0.87));
    if (corner < 0.03 && (Math.abs(u - 0.5) > 0.2 || Math.abs(v - 0.5) > 0.2)) {
      r = mix(r, 255, 0.28);
      g = mix(g, 255, 0.28);
      b = mix(b, 255, 0.28);
    }
  }

  // Lightning bolt foreground
  if (inPoly(u, v, BOLT)) {
    return [255, 255, 255];
  }
  return [r, g, b];
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const samples = n >= 512 ? 2 : 3;
  const inv = 1 / samples;
  for (let y = 0; y < n; y++) {
    const rowOffset = y * (n * 3 + 1);
    data[rowOffset] = 0;
    for (let x = 0; x < n; x++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const u = (x + (sx + 0.5) * inv) / n;
          const v = (y + (sy + 0.5) * inv) / n;
          const c = sampleColor(u, v);
          r += c[0];
          g += c[1];
          b += c[2];
        }
      }
      const count = samples * samples;
      const idx = rowOffset + 1 + x * 3;
      data[idx] = Math.round(r / count);
      data[idx + 1] = Math.round(g / count);
      data[idx + 2] = Math.round(b / count);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated BatchPix icons (180, 192, 512)');
