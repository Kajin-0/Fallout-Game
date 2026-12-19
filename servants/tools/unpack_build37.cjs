'use strict';
// Unpacks the battle-tested Build 37 engine and art sheets from ../Last_Draw_37.html
// into the modular /servants/ directory without modifying Last_Draw_37.html.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const srcHtmlPath = path.resolve(root, '../Last_Draw_37.html');
const artDir = path.join(root, 'art');
const engineDir = path.join(root, 'engine');
const dataDir = path.join(root, 'data');

fs.mkdirSync(artDir, { recursive: true });
fs.mkdirSync(engineDir, { recursive: true });
fs.mkdirSync(dataDir, { recursive: true });

const html = fs.readFileSync(srcHtmlPath, 'utf8');

// 1. Extract all <style> blocks into engine/hud.css (HUD pixels untouched)
const styles = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(m => m[1]);
assert(styles.length >= 10, 'Expected Build 37 stylesheets');
fs.writeFileSync(path.join(engineDir, 'hud.css'), styles.join('\n\n'));

// 2. Extract all <script> blocks
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
assert.equal(scripts.length, 21, 'Expected 21 Build 37 script blocks');

// 3. Unpack lastDrawFrames (script[0]) into external art/*.webp files + compact engine/frames.js
const mFrames = scripts[0].match(/const lastDrawFrames=(\{[\s\S]*?\});/);
assert(mFrames, 'Missing lastDrawFrames in script[0]');
const frames = JSON.parse(mFrames[1]);
const frameMap = {};
let unpackedCount = 0;
for (const [key, dataUrl] of Object.entries(frames)) {
  const comma = dataUrl.indexOf(',');
  assert(comma > 0, 'Bad data URL for ' + key);
  if (key === 'cistern.webp') {
    frameMap[key] = 'art/vc_processing_annex.webp';
    continue;
  }
  if (key === 'scorpion.png') {
    // Keep scorpion.png inline so splitFrames/drawAimScan getImageData() works natively on file:// with zero CORS taint!
    frameMap[key] = dataUrl;
    continue;
  }
  const buf = Buffer.from(dataUrl.slice(comma + 1), 'base64');
  fs.writeFileSync(path.join(artDir, key), buf);
  frameMap[key] = 'art/' + key;
  unpackedCount++;
}
fs.writeFileSync(
  path.join(engineDir, 'frames.js'),
  "'use strict';\nconst lastDrawFrames = " + JSON.stringify(frameMap, null, 2) + ";\n"
);

// 3b. Unpack HUD/Inventory CSS plate images (`--panel16`, `--console16`, etc.) from tail of script[0]
const mCssSources = scripts[0].match(/const sources = (\{[\s\S]*?\});/);
assert(mCssSources, 'Missing CSS sources map in script[0]');
const cssSources = JSON.parse(mCssSources[1]);
const cssLines = [];
for (const [varName, dataUrl] of Object.entries(cssSources)) {
  const mime = dataUrl.slice(5, dataUrl.indexOf(';'));
  const ext = mime.split('/')[1].replace('svg+xml', 'svg');
  const fileName = 'ui_' + varName.replace(/^--+/, '') + '.' + ext;
  fs.writeFileSync(path.join(artDir, fileName), Buffer.from(dataUrl.slice(dataUrl.indexOf(',') + 1), 'base64'));
  cssLines.push(`document.documentElement.style.setProperty(${JSON.stringify(varName)}, 'url("' + new URL('art/${fileName}', document.baseURI).href + '")');`);
}
fs.appendFileSync(
  path.join(engineDir, 'frames.js'),
  '\n// Classic Fallout 2 HUD & Inventory plate art (externalized, zero HUD modifications)\n' + cssLines.join('\n') + '\n'
);

// 4. Write soundtrack into engine/music.js so file:// fetch(dataUrl) works with zero CORS errors
const mMusic = scripts[2].match(/window\.LAST_DRAW_MUSIC="data:audio\/mpeg;base64,([^"]+)"/);
assert(mMusic, 'Missing LAST_DRAW_MUSIC in script[2]');
fs.writeFileSync(path.join(engineDir, 'music.js'), "'use strict';\n" + scripts[2].trim() + "\n");

// 5. Combine scripts[1..19] into engine/modules.js (skipping script[2] music which lives in engine/music.js)
const moduleParts = scripts.slice(1, 20).map((s, idx) => {
  if (idx === 1) return '// Music loaded via engine/music.js';
  return s.replace("drawCast('Enclave',", "drawCast(npc.skin||'Enclave',");
});
// Keep exact lexical isolation by writing each script as a separate file or cleanly concatenated
// (Build 37 scripts share top-level const/function bindings in global scope, so concatenating
//  with stripped duplicate 'use strict' headers preserves exact global binding behavior!)
fs.writeFileSync(
  path.join(engineDir, 'modules.js'),
  "'use strict';\n" + moduleParts.map((s, i) => `// === Build 37 Module ${i + 1} ===\n` + s.replace(/^\s*'use strict';\s*/m, '')).join('\n\n')
);

// 6. Write engine/core.js (script[20]) with clean pre-boot Servants module hook
let core = scripts[20];
const bootAnchor = 'wireYardControls16();\nboot().catch(e=>startupProblem(e));';
const bootIdx = core.indexOf(bootAnchor);
assert(bootIdx > 0, 'Missing boot anchor in script[20]');
core = core.slice(0, bootIdx) +
  "if (typeof window.initServantsModule === 'function') window.initServantsModule();\n" +
  bootAnchor +
  core.slice(bootIdx + bootAnchor.length);
fs.writeFileSync(path.join(engineDir, 'core.js'), core);

// 7. Extract body HTML shell (between <body> and first <script>) and swap #plate src to vc_processing_gate.webp
const bodyStart = html.indexOf('<body>');
const firstScript = html.indexOf('<script>', bodyStart);
assert(bodyStart > 0 && firstScript > bodyStart, 'Missing <body> shell');
let bodyShell = html.slice(bodyStart + 6, firstScript);
bodyShell = bodyShell.replace(
  /<img id="plate" src="data:image\/[^"]+"/,
  '<img id="plate" src="art/vc_processing_gate.webp"'
);
bodyShell = bodyShell.replace('Pump station yard', 'Vault City — Servant Processing & The Stacks Gate');
bodyShell = bodyShell.replace('Pump Station 07 interface', 'Servants of the Gate interface');
fs.writeFileSync(path.join(engineDir, 'shell.fragment.html'), bodyShell);

// 8. Convert our two Nano Banana Vault City plates into crisp 1672x941 WebP assets
const py = '/home/User/.tmp-img-venv/bin/python';
const plates = [
  ['/home/User/.gemini/antigravity-cli/brain/386c9534-ab01-4003-b5ed-adc860fcd942/vault_city_processing_plate_vc08_1797718293611.jpg', path.join(artDir, 'vc_processing_gate.webp')],
  ['/home/User/.gemini/antigravity-cli/brain/386c9534-ab01-4003-b5ed-adc860fcd942/vault_city_servant_annex_plate_v2_1797718315223.jpg', path.join(artDir, 'vc_processing_annex.webp')]
];
for (const [src, dst] of plates) {
  execFileSync(py, ['-c', `
from PIL import Image
im = Image.open(${JSON.stringify(src)}).convert('RGB')
if im.size != (1672, 941):
    im = im.resize((1672, 941), Image.Resampling.LANCZOS)
im.save(${JSON.stringify(dst)}, 'WEBP', quality=92, method=6)
print('Saved', ${JSON.stringify(dst)}, im.size)
`], { stdio: 'inherit' });
}

// Validate syntax of all generated JS files
for (const jsFile of ['frames.js', 'modules.js', 'core.js']) {
  new Function(fs.readFileSync(path.join(engineDir, jsFile), 'utf8'));
}

console.log('Unpacked', unpackedCount, 'art files + music.mp3 + 2 Vault City plates + modular engine!');
