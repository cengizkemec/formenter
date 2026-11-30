/*
 * Generates Formenter's PNG icons from an original vector-style design.
 * No external dependencies; uses zlib + a tiny PNG encoder.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const OUT_DIR = path.join(__dirname, '..', 'icons');
const SIZES = [16, 32, 48, 96, 128];
const SS = 4;

function crc32(buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) {
    c ^= buffer[i];
    for (let j = 0; j < 8; j++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }

  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSq = dx * dx + dy * dy;
  let t = lengthSq ? ((px - ax) * dx + (py - ay) * dy) / lengthSq : 0;
  t = Math.max(0, Math.min(1, t));
  const x = ax + t * dx;
  const y = ay + t * dy;
  return Math.hypot(px - x, py - y);
}

function insideRoundedRect(px, py, cx, cy, halfW, halfH, radius) {
  const qx = Math.abs(px - cx) - (halfW - radius);
  const qy = Math.abs(py - cy) - (halfH - radius);
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return outside + inside - radius < 0;
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function render(size) {
  const output = Buffer.alloc(size * size * 4);
  const s = size;
  const half = s / 2;
  const inset = s * 0.035;
  const halfSize = half - inset;
  const radius = s * 0.22;

  const chevron = s * 0.0475;
  const ax = s * 0.29;
  const ay = s * 0.43;
  const bx = s * 0.5;
  const by = s * 0.64;
  const cx = s * 0.71;
  const cy = s * 0.43;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let sumA = 0;
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;

      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const px = x + (sx + 0.5) / SS;
          const py = y + (sy + 0.5) / SS;

          if (!insideRoundedRect(px, py, half, half, halfSize, halfSize, radius)) continue;

          const t = py / s;
          let r = Math.round(mix(64, 30, t));
          let g = Math.round(mix(145, 99, t));
          let b = Math.round(mix(250, 213, t));

          const onChevron =
            distToSegment(px, py, ax, ay, bx, by) < chevron ||
            distToSegment(px, py, bx, by, cx, cy) < chevron;
          const onUnderline = insideRoundedRect(
            px,
            py,
            s * 0.5,
            s * 0.79,
            s * 0.225,
            s * 0.032,
            s * 0.032
          );

          if (onChevron || onUnderline) {
            r = 255;
            g = 255;
            b = 255;
          }

          sumA += 1;
          sumR += r;
          sumG += g;
          sumB += b;
        }
      }

      const samples = SS * SS;
      const alpha = Math.round((sumA / samples) * 255);
      if (!alpha) continue;

      const index = (y * size + x) * 4;
      output[index] = Math.round(sumR / sumA);
      output[index + 1] = Math.round(sumG / sumA);
      output[index + 2] = Math.round(sumB / sumA);
      output[index + 3] = alpha;
    }
  }

  return output;
}

fs.mkdirSync(OUT_DIR, { recursive: true });

for (const size of SIZES) {
  const rgba = render(size);
  const png = encodePng(size, size, rgba);
  const file = path.join(OUT_DIR, `icon${size}.png`);
  fs.writeFileSync(file, png);

  // Basic sanity check.
  if (png.readUInt32BE(16) !== size || png.readUInt32BE(20) !== size) {
    throw new Error(`Bad PNG header for ${file}`);
  }
  console.log(`wrote ${path.relative(process.cwd(), file)} (${png.length} bytes)`);
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128" role="img" aria-label="Formenter">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#4090fa"/>
      <stop offset="1" stop-color="#1e63d5"/>
    </linearGradient>
  </defs>
  <rect x="4.5" y="4.5" width="119" height="119" rx="28" fill="url(#g)"/>
  <path d="M64 55v27M47 69l17 17 17-17" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M35 101h58" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round"/>
</svg>
`;

fs.writeFileSync(path.join(OUT_DIR, 'icon.svg'), svg);
console.log(`wrote ${path.relative(process.cwd(), path.join(OUT_DIR, 'icon.svg'))}`);
