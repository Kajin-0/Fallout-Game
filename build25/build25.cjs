'use strict';
// Build 25: Ear-verified Fallout 2 SFX stem mappings (40/53 events across Interface, Humans,
// Radscorpion & Weapons ZIPs), separate holster/stand-up/door cues, and official Fallout 2
// desert wind ambient support. Code-only — ZERO raw audio or ZIPs committed to Git.
// Built cleanly on top of Codex's Build 24 (c99bcb4), preserving all Build 24 UI art & save fields.
const fs = require('node:fs'), crypto = require('node:crypto'), assert = require('node:assert/strict');
process.chdir(__dirname);
const read = f => fs.readFileSync(f, 'utf8');
const sha = v => crypto.createHash('sha256').update(v).digest('hex');

const base = read('../Fallout-Game/Last_Draw_24.html');
const baseSha = sha(base);
const expectedSha = read('../Fallout-Game/Last_Draw_24.html.sha256').trim().split(/\s+/)[0];
assert.equal(baseSha, expectedSha, 'Unexpected Last_Draw_24.html hash: ' + baseSha);

const lines = base.split('\n');
let s = lines.map((l, i) => l.length > 100000 ? '@@ASSET' + i + '@@' : l).join('\n');

function patch(a, b) {
  const i = s.indexOf(a);
  assert(i !== -1 && s.indexOf(a, i + 1) === -1, 'Missing or ambiguous anchor: ' + a.slice(0, 96));
  s = s.slice(0, i) + b + s.slice(i + a.length);
}

// 1. Version tag, allow 20s ambient clips (official WIND1.wav 13.7s), and preserve punchy Fallout 2 WAV headroom (.85 peak).
patch('content="23-real"', 'content="25-real"');
patch('a.length > 0 && a.length <= rate * 5 && a.every(Number.isFinite)',
  'a.length > 0 && a.length <= rate * 20 && a.every(Number.isFinite)');
patch(`          const b = await decoder.decodeAudioData(await file.arrayBuffer());
          if (b.duration > 5 || b.numberOfChannels > 2) continue;
          const channels = Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i));
          const row = { id, rate: b.sampleRate, channels };
          if (!this.valid(row)) continue;
          let peak = 0;
          for (const ch of channels) for (const v of ch) peak = Math.max(peak, Math.abs(v));
          if (peak > .55) for (const ch of channels) for (let i = 0; i < ch.length; i++) ch[i] *= .55 / peak;`,
`          const b = await decoder.decodeAudioData(await file.arrayBuffer());
          if (b.duration > 20 || b.numberOfChannels > 2) continue;
          const channels = Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i));
          const row = { id, rate: b.sampleRate, channels };
          if (!this.valid(row)) continue;
          let peak = 0;
          for (const ch of channels) for (const v of ch) peak = Math.max(peak, Math.abs(v));
          if (peak > .85) for (const ch of channels) for (let i = 0; i < ch.length; i++) ch[i] *= .85 / peak;`);

// 2. Wire separate holster18 (HMXXXXHD) vs draw18 (HMXXXXHC) and foeStand (MASCRPCJ).
patch("if(gear)audio.play('draw18');", "if(gear)audio.play(gear>0?'draw18':'holster18');");
patch("if(m.lead&&!m.stowed){m.stowed=true;audio.play('draw18')}", "if(m.lead&&!m.stowed){m.stowed=true;audio.play('holster18')}");
patch("nextAction('stand',.30);\n    audio.play('scuttle');", "nextAction('stand',.30);\n    audio.play('foeStand');");

// 3. Let Ambient21 smoothly loop official Fallout 2 desert wind (WIND1.wav -> windAmb) outdoors when loaded.
patch(`      const src = ctxA.createBufferSource();
      src.buffer = buf; src.loop = true;`,
`      const bakedWind = target === 'yard' && audio.bank?.clips.has('windAmb') ? audio.bank.clips.get('windAmb') : null;
      const src = ctxA.createBufferSource();
      if (bakedWind && audio.bank.valid(bakedWind)) {
        const wb = ctxA.createBuffer(bakedWind.channels.length, bakedWind.channels[0].length, bakedWind.rate);
        bakedWind.channels.forEach((ch, idx) => wb.getChannelData(idx).set(ch));
        src.buffer = wb; src.loop = true;
        const g = ctxA.createGain(); g.gain.value = 0.085;
        src.connect(g); g.connect(ctxA.destination);
        src.start();
        node = src; filter = null; gain = g; mode = target;
        return;
      }
      src.buffer = buf; src.loop = true;`);

// 4. Trigger optional private local baked SFX loader on audio resume (no-op in public Git HTML).
patch('      if (typeof Ambient21 === "object") Ambient21.sync();',
  '      if (typeof loadBakedSfx25 === "function") loadBakedSfx25();\n      if (typeof Ambient21 === "object") Ambient21.sync();');

// 5. Inject src/audio25.js cleanly right before wireYardControls16().
patch("wireYardControls16();\nboot().catch(e=>startupProblem(e));",
  read('src/audio25.js') + "\nwireYardControls16();\nboot().catch(e=>startupProblem(e));");

// Rehydrate asset lines & write Last_Draw_25.html.
const out = s.replace(/@@ASSET(\d+)@@/g, (_, idx) => lines[Number(idx)]);
fs.writeFileSync('Last_Draw_25.html', out);
const digest = sha(out);
fs.writeFileSync('Last_Draw_25.html.sha256', digest + '  Last_Draw_25.html\n');
console.log('Last_Draw_25.html', Buffer.byteLength(out), digest);
