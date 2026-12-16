'use strict';
// Optional read-only check. From the repository root with Node 22 or later:
//   npm install --no-save --package-lock=false sharp@0.35.6
//   node rig/audit-motion.cjs
const path = require('node:path');
const sharp = require('sharp');

const width = 448, height = 336, columns = 8, rows = 5;
const threshold = 150;
const guard = 35;
const endpoints = [9, 18, 19, 34];

// Preserve the shared floor pivot. Cropping or aligning silhouettes before
// comparison would hide displacement as the action enters or leaves guard.
function mask(alpha, cell) {
  const left = (cell % columns) * width;
  const top = Math.floor(cell / columns) * height;
  const pixels = new Uint8Array(width * height);
  let count = 0;
  for (let y = 0; y < height; y++) {
    const row = (top + y) * columns * width + left;
    for (let x = 0; x < width; x++) {
      if (alpha[row + x] >= threshold) {
        pixels[y * width + x] = 1;
        count++;
      }
    }
  }
  if (!count) throw new Error(`Empty silhouette in cell ${cell}`);
  return { pixels, count };
}

function iou(a, b) {
  let overlap = 0;
  for (let i = 0; i < a.pixels.length; i++) overlap += a.pixels[i] & b.pixels[i];
  return overlap / (a.count + b.count - overlap);
}

async function audit() {
  console.log(`Silhouette intersection over union, alpha >= ${threshold}/255, guard cell ${guard} (zero-based)`);
  console.log('View  Punch 09  Punch 18   Kick 19   Kick 34');
  const punches = [], kicks = [];
  for (const view of ['ne', 'e', 'se', 'sw', 'w', 'nw']) {
    const file = path.join(__dirname, '..', 'dist', 'art', `courier-${view}.webp`);
    const { data, info } = await sharp(file).extractChannel('alpha').raw()
      .toBuffer({ resolveWithObject: true });
    if (info.width !== width * columns || info.height !== height * rows || info.channels !== 1) {
      throw new Error(`Unexpected atlas dimensions or channels in ${file}`);
    }
    const held = mask(data, guard);
    const scores = endpoints.map(cell => iou(held, mask(data, cell)));
    punches.push(scores[0], scores[1]);
    kicks.push(scores[2], scores[3]);
    console.log(view.toUpperCase().padEnd(4) + scores.map(n => n.toFixed(6).padStart(10)).join(''));
  }
  for (const [name, values] of [['Punch', punches], ['Kick', kicks]]) {
    console.log(`${name} range ${Math.min(...values).toFixed(6)} to ${Math.max(...values).toFixed(6)}`);
  }
}

audit().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
