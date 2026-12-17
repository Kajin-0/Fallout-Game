'use strict';
const fs = require('node:fs'), assert = require('node:assert/strict'), crypto = require('node:crypto');
process.chdir(__dirname);

const read = f => fs.readFileSync(f, 'utf8');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

let html = read('../Last_Draw_28.html');
assert.equal(sha(html), '33a945fc1c8997c1faa2c5e44e71529628cf9b37492d7824952ef399cf1b4c64', 'Expected exact Build 28 base HTML');

function change(old, next) {
  const i = html.indexOf(old);
  assert(i >= 0 && html.indexOf(old, i + 1) === -1, 'Ambiguous or missing anchor: ' + old.slice(0, 100));
  html = html.slice(0, i) + next + html.slice(i + old.length);
}

// 1. Update title to Build 29
html = html.replace(/<title>.*?<\/title>/, s => s.replace('Build 28', 'Build 29'));

// 2. Add global Fallout 2 SFX drag-and-drop overlay styling right before last </style> in <head>
{
  const headEnd = html.indexOf('</head>');
  const styleClose = html.lastIndexOf('</style>', headEnd);
  assert(styleClose > 0 && styleClose < headEnd, 'Missing </style> in <head>');
  const dropCss = `
/* Build 29: Global Fallout 2 SFX drag-and-drop overlay */
#dropSfx29{position:fixed;inset:0;z-index:9999;display:none;place-items:center;background:#0e0c08cc;backdrop-filter:blur(2px);pointer-events:none}
#dropSfx29.show{display:grid}
#dropSfx29 .drop29-card{padding:24px 34px;border:2px solid #968156;border-radius:6px;background:linear-gradient(180deg,#2a261e,#16140f);box-shadow:0 12px 44px #000d,inset 0 0 0 2px #79ff4b33;text-align:center}
#dropSfx29 strong{display:block;font:normal 24px/1.15 Panel,sans-serif;letter-spacing:.08em;color:#88ff66;text-shadow:0 0 8px #54ff3a66;margin-bottom:8px}
#dropSfx29 span{display:block;font:normal 15px/1.3 CRT,monospace;color:#f3dc98}
`;
  html = html.slice(0, styleClose) + dropCss + html.slice(styleClose);
}

// 3. Mute synthetic 'miss' buzz when authentic Fallout 2 melee swing WAV (HMXXXXAQ/HMXXXXAR) is loaded
change(
  "if(cue!=='dodge'||!a.dodgeSfx)audio.play(cue,a.kind);",
  "if(cue!=='dodge'||!a.dodgeSfx){const skipSynthMiss=cue==='miss'&&!audio.bank?.clips.has('miss')&&!!audio.bank?.clips.has(a.kind);if(!skipSynthMiss)audio.play(cue,a.kind);}"
);

// 4. Rate-limit official multi-step HMXXXXAA gravel footsteps cleanly & halt footsteps immediately on arrive()
change(
  "const gap = player?.running ? .095 : .14;",
  "const hasBootWav = !!this.bank?.clips.has('bootStep');\n      const gap = hasBootWav ? (player?.running ? .38 : .62) : (player?.running ? .095 : .14);"
);
change(
  "function arrive(){\n  player.moving=false;player.running=false;player.step=-1;",
  "function arrive(){\n  player.moving=false;player.running=false;player.step=-1;if(typeof stopFootstep29==='function')stopFootstep29();"
);

// 5. Auto-enable audio + sync ambient wind right after picking files/folders in Esc -> Sound effects
change(
  "input.onchange = async () => { if (input.files.length) bank.load(await expandAudioInputs22(input.files), select.value, sound.ctx); };",
  "input.onchange = async () => { if (input.files.length) { startAudio(); await bank.load(await expandAudioInputs22(input.files), select.value, sound.ctx); if (typeof Ambient21 === 'object') Ambient21.sync(); } };"
);
change(
  "dirInput.onchange = async () => { if (dirInput.files.length) bank.load(await expandAudioInputs22(dirInput.files), '', sound.ctx); };",
  "dirInput.onchange = async () => { if (dirInput.files.length) { startAudio(); await bank.load(await expandAudioInputs22(dirInput.files), '', sound.ctx); if (typeof Ambient21 === 'object') Ambient21.sync(); } };"
);

// 5b. Route EffectBank.load & EffectBank.restore through window.processClip27 so Build 29's bootStep tier applies cleanly
change(
  "const channels = processClip27(id, row.rate, row.channels);",
  "const channels = window.processClip27(id, row.rate, row.channels);"
);
change(
  "const channels = processClip27(id, b.sampleRate, raw);",
  "const channels = window.processClip27(id, b.sampleRate, raw);"
);

// 6. Append Build 29 seamless audio module right before wireYardControls16()
change(
  'wireYardControls16();\nboot().catch(e=>startupProblem(e));',
  read('seamless_audio29.js') + '\nwireYardControls16();\nboot().catch(e=>startupProblem(e));'
);

// Validate every <script> block & confirm ZERO private audio embedded in public HTML
let scripts = 0;
for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
  new Function(m[1]);
  scripts++;
}
assert(!html.includes('LAST_DRAW_BAKED_SFX ='), 'Public HTML must never embed private audio');

const outFile = 'Last_Draw_29.html';
fs.writeFileSync('../' + outFile, html);
fs.writeFileSync('../' + outFile + '.sha256', sha(html) + '  ' + outFile + '\n');
console.log(outFile, 'scripts=' + scripts, 'bytes=' + Buffer.byteLength(html), 'sha256=' + sha(html));
