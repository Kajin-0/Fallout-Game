'use strict';
// Deliberately copy individual runtime files. Never export private history,
// recordings, deployment configuration, source sheets or bundled releases.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const target = path.join(root, 'release');
fs.mkdirSync(target, { recursive: true });
const out = fs.mkdtempSync(path.join(target, 'public-'));
const include = [
  'package.json', 'README.md', 'docs/ART.md', 'docs/SPRITES.md',
  'tools/build.cjs', 'tools/export.cjs',
  'test/engine.test.cjs', 'test/items.test.cjs', 'test/encounter.test.cjs',
  ...['index.html','style.css','sound.js','hud.js','field.js','items.js','game.js'].map(s => 'dist/' + s),
  ...['T-51b.webp','Enclave.webp','walk.png','side.png','rear.png','station.png',
      'metal.png','gear.png','supplies.png','crt.ttf','panel.ttf',
      'LICENSE-Barlow.txt','LICENSE-DM-Mono.txt'].map(s => 'dist/art/' + s)
];
for (const file of include) {
  const src = path.join(root, file), dst = path.join(out, file);
  if (!fs.lstatSync(src).isFile()) throw Error('Expected a regular file ' + file);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  if (file === 'dist/index.html') {
    const html = fs.readFileSync(src, 'utf8').replace('<script src="audio/music.js"></script>\n','');
    if (/audio\/|data:audio|\.mp3/i.test(html)) throw Error('Review private audio configuration');
    fs.writeFileSync(dst, html);
  } else fs.copyFileSync(src, dst);
}
fs.writeFileSync(path.join(out,'.gitignore'),"/node_modules/\n/release/\n/coverage/\n.DS_Store\n*.log\n.env\n.env.*\n/.openai/\n/dist/audio/\n/references/\n*.mp3\n*.gif\n*.psd\n*.blend\n");
console.log(out);
