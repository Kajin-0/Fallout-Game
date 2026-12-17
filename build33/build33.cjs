'use strict';
const fs = require('node:fs'), assert = require('node:assert/strict'), crypto = require('node:crypto');
process.chdir(__dirname);

const read = f => fs.readFileSync(f, 'utf8');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

let html = read('../Last_Draw_32.html');
assert.equal(sha(html), 'c6e559576a4e8055f550c246a2cf12c0d88ab4f323b1e9c9af78445b8d376fab', 'Expected exact Build 32 base HTML');

function sub(old, next) {
  const i = html.indexOf(old);
  assert(i >= 0 && html.indexOf(old, i + 1) === -1, 'Ambiguous or missing anchor: ' + old.slice(0, 100));
  html = html.slice(0, i) + next + html.slice(i + old.length);
}

// 1. Replace Build 31 2D sprite atlas with Build 33 3D Blender Cycles Radscorpion atlas (204 frames across 6 directions)
{
  const tag = '"rad-adult.webp":"data:image/webp;base64,';
  const first = html.indexOf(tag) + tag.length;
  const last = html.indexOf('"', first);
  assert(first > tag.length && last - first > 50000, 'rad-adult.webp atlas slot missing');
  html = html.slice(0, first) + fs.readFileSync('art/adult.webp', 'base64') + html.slice(last);
}

// 2. Replace adultFrames31 frame coordinates with exact mathematically projected 3D ground pivots
{
  const tag = 'const adultFrames31=';
  const i = html.indexOf(tag);
  const j = html.indexOf(';\nconst adultScale31=', i);
  assert(i > 0 && j > i, 'adultFrames31 declaration missing');
  html = html.slice(0, i) + tag + read('art/frames.json').trim() + html.slice(j);
}

// 3. Update stingPoint31() with exact projected 3D stinger tip coordinates across all 6 directions
{
  const tips = JSON.parse(read('art/sting_tips.json'));
  assert(Array.isArray(tips) && tips.length === 6, 'sting_tips.json must have 6 directions');
  sub(
    'const [x,y]=[[62,-92],[91,-56],[12,-48],[-11,-49],[-96,-52],[-62,-76]][p.row];',
    'const [x,y]=' + JSON.stringify(tips) + '[p.row];'
  );
}

// 4. Update title to Build 33
html = html.replace(/<title>.*?<\/title>/, s => s.replace('Build 32', 'Build 33'));

// Validate every <script> block & confirm ZERO private audio embedded
let scripts = 0;
for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
  new Function(m[1]);
  scripts++;
}
assert(!html.includes('LAST_DRAW_BAKED_SFX ='), 'Public HTML must never embed private audio');
assert(!html.includes('LAST_DRAW_BAKED_EXTRAS32 ='), 'Public HTML must never embed private extra audio');

const outFile = 'Last_Draw_33.html';
fs.writeFileSync('../' + outFile, html);
fs.writeFileSync('../' + outFile + '.sha256', sha(html) + '  ' + outFile + '\n');
console.log(outFile, 'scripts=' + scripts, 'bytes=' + Buffer.byteLength(html), 'sha256=' + sha(html));
