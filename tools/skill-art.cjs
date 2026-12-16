'use strict';
// From the repository root, run node tools/skill-art.cjs with sharp 0.35.6.
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

const source = path.join(__dirname, '../references/cards');
const output = path.join(__dirname, '../dist/art/skill-art.webp');
const tile = 256, pad = 12, edge = tile * 6;
// Measured centers of the white gutters. An exact thirds cut would remove
// the bowling ball's motion marks and the tip of the magician's hat.
const sheets = [
  ['field',   [409, 793], [407, 815]],
  ['trade',   [409, 831], [418, 840]],
  ['special', [424, 805], [394, 824]]
];
const manual = [
  '015-wanderer', '016-terminal', '082-medical', '085-assembly',
  '115-shield', '119-combat', '127-range', '138-thumbs-up', '151-walking'
];
const gray = (data, width, height) => sharp(data, { raw: { width, height, channels: 1 } });
const read = name => sharp(path.join(source, name + '.png')).flatten({ background: 'white' }).greyscale();

async function draw(atlas, i, image) {
  const { data, info: { width: w, height: h } } = await image.raw().toBuffer({ resolveWithObject: true });
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  // Remove off-white paper grain before finding the outermost ink. Include
  // disconnected details such as motion marks and the dots over the IV.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      data[p] = Math.max(0, Math.min(255, Math.round((data[p] - 12) * 255 / 224)));
      if (data[p] === 255) continue;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
  }
  const room = Math.min(x0, y0, w - x1 - 1, h - y1 - 1);
  if (x1 < x0 || y1 < y0 || room < 2) throw Error('Empty or clipped source for card ' + i);
  // Keep two white pixels around the bounds for the resampling kernel.
  const size = tile - 2 * pad;
  const { data: ink, info: { width, height } } = await gray(data, w, h)
    .extract({ left: x0 - 2, top: y0 - 2, width: x1 - x0 + 5, height: y1 - y0 + 5 })
    .resize(size, size, { fit: 'inside', kernel: 'lanczos3' })
    .greyscale().raw().toBuffer({ resolveWithObject: true });
  const left = i % 6 * tile + Math.floor((tile - width) / 2);
  const top = Math.floor(i / 6) * tile + Math.floor((tile - height) / 2);
  for (let y = 0; y < height; y++) {
    ink.copy(atlas, (top + y) * edge + left, y * width, (y + 1) * width);
  }
}

async function main() {
  const atlas = Buffer.alloc(edge * edge, 255);
  let index = 0;
  for (const [name, x, y] of sheets) {
    const page = read(name);
    const { width, height } = await page.metadata();
    if (width !== 1254 || height !== 1254) throw Error('Check gutter coordinates for ' + name);
    const xs = [0, ...x, width], ys = [0, ...y, height];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const left = xs[col], top = ys[row];
        const frame = page.clone().extract({ left, top, width: xs[col + 1] - left, height: ys[row + 1] - top });
        await draw(atlas, index, index === 11 ? read('traps-ink') : frame);
        index++;
      }
    }
  }
  for (const name of manual) await draw(atlas, index++, read('manual-' + name));
  const encoded = await gray(atlas, edge, edge).webp({ lossless: true, effort: 5 }).toBuffer();
  const pixels = await sharp(encoded).extractChannel('red').raw().toBuffer();
  if (index !== 36 || !pixels.equals(atlas)) throw Error('Atlas verification failed');
  await fs.writeFile(output, encoded);
  console.log(index, 'cards,', edge + ' × ' + edge, 'px,', encoded.length, 'bytes');
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
