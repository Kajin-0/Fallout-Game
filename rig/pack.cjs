'use strict';
// Run from rig/ after illustrate.cjs. Both commands honor OUTPUT relative to the cwd.
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

const source = path.resolve(process.env.OUTPUT || 'paint');
const art = path.resolve(__dirname, '../dist/art');
const headings = ['ne', 'e', 'se', 'sw', 'w', 'nw'];
const count = 38, columns = 8, rows = 5;
const w = 448, h = 336, width = columns * w, height = rows * h;

async function pack(direction, start) {
  // Preserve the camera origin in every cell, including the transparent margins.
  const pixels = Buffer.alloc(width * height * 4);
  let clearance = Infinity;
  const clips = [];
  for (let i = 0; i < count; i++) {
    const name = String(start + i).padStart(4, '0') + '.png';
    const { data, info } = await sharp(path.join(source, name)).raw().toBuffer({ resolveWithObject: true });
    if (info.width !== w || info.height !== h || info.channels !== 4) {
      throw new Error(name + ' must be a ' + w + ' × ' + h + ' RGBA image');
    }
    const left = (i % columns) * w, top = Math.floor(i / columns) * h;
    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let y = 0; y < h; y++) {
      const row = 4 * w * y;
      data.copy(pixels, 4 * ((top + y) * width + left), row, row + 4 * w);
      for (let x = 0; x < w; x++) {
        if (data[row + x * 4 + 3] === 0) continue;
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
    if (maxX < 0) clips.push(name + ' is blank');
    else {
      const margin = Math.min(minX, minY, w - 1 - maxX, h - 1 - maxY);
      if (!margin) clips.push(name + ' touches an edge at bounds ' + [minX, minY, maxX, maxY]);
      clearance = Math.min(clearance, margin);
    }
  }
  if (clips.length) throw new Error(clips.join('\n'));

  const bytes = await sharp(pixels, { raw: { width, height, channels: 4 } })
    .webp({ quality: 94, alphaQuality: 100, smartSubsample: true }).toBuffer();
  // Verify every alpha value after encoding, including the two unused cells.
  const { data: alpha, info } = await sharp(bytes).extractChannel('alpha').raw()
    .toBuffer({ resolveWithObject: true });
  if (info.width !== width || info.height !== height) throw new Error('Wrong atlas size for ' + direction);
  for (let i = 0; i < alpha.length; i++) {
    if (alpha[i] !== pixels[4 * i + 3]) throw new Error('Alpha changed for ' + direction + ' at pixel ' + i);
  }
  const file = 'courier-' + direction + '.webp';
  console.log(file, start + '–' + (start + count - 1), clearance + ' px minimum margin', bytes.length + ' bytes');
  return { file, bytes };
}

async function main() {
  // Finish validating the entire set before replacing any playable sheets.
  const sheets = [], issues = [];
  for (const [index, direction] of headings.entries()) {
    try {
      sheets.push(await pack(direction, 1 + index * count));
    } catch (error) {
      issues.push(direction + ' ' + error.message);
    }
  }
  if (issues.length) throw new Error(issues.join('\n'));
  for (const { file, bytes } of sheets) await fs.writeFile(path.join(art, file), bytes);
  console.log(headings.length * count, 'frames verified in', sheets.length, width + ' × ' + height, 'atlases');
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
