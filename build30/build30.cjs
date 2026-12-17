'use strict';
const fs = require('node:fs'), assert = require('node:assert/strict'), crypto = require('node:crypto');
process.chdir(__dirname);

const read = f => fs.readFileSync(f, 'utf8');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

let html = read('../Last_Draw_29.html');
assert.equal(sha(html), 'eff4334c9773a7bc4de75884fa37869f1fb078c796ac841b98bc6a9c24f5eff5', 'Expected exact Build 29 base HTML');

function change(old, next) {
  const i = html.indexOf(old);
  assert(i >= 0 && html.indexOf(old, i + 1) === -1, 'Ambiguous or missing anchor: ' + old.slice(0, 100));
  html = html.slice(0, i) + next + html.slice(i + old.length);
}

// 1. Update page title to Build 30
html = html.replace(/<title>.*?<\/title>/, s => s.replace('Build 29', 'Build 30'));

// 2. Classic Fallout 2 silent walking & silent hex-move clicks (fallout2-ce animation.cc / game_mouse.cc):
//    Walking and running emit ZERO footstep audio for humans and Power Armor; hex-click navigation is silent.
change(
  "player.step=foot%2;audio.play('step',player.step?'L':'R');",
  "player.step=foot%2;"
);
change(
  "audio.play('select');player.moving=true;",
  "player.moving=true;"
);
change(
  "previous=performance.now();audio.play('select');renderSlot();",
  "previous=performance.now();renderSlot();"
);

// 3. Classic Fallout 2 Encumbrance / Overloaded authenticity (fallout2-ce interface.cc L70-77, animation.cc L739 & L3338):
//    - Remove non-Fallout-2 red OVERLOADED pill above HUD (Inventory Total Wt still turns red per inventory.cc L1784).
//    - Log "You are overloaded." silently in the green monitor ONLY when explicitly attempting to run while encumbered.
change(
  `  if (isOverloaded21()) {
    pills.push('<button type="button" class="pill16 over21" data-status="over" title="Overloaded (' + totalWeight21() + '/' + carryWeight21() + ' lb) · Cannot run. Barter or drop spare gear."><i></i>OVERLOADED</button>');
  }`,
  ""
);
change(
  `    const explicitRun = !!(dbl || e.shiftKey || down.shift);
    const rawRun = state.sneak ? explicitRun : !!(explicitRun || alwaysRun16);
    const wantRun = rawRun && !isOverloaded21() && state.crippled !== 'leg';`,
  `    const explicitRun = !!(dbl || e.shiftKey || down.shift);
    const rawRun = state.sneak ? explicitRun : !!(explicitRun || alwaysRun16);
    if (explicitRun && isOverloaded21()) update('You are overloaded.');
    const wantRun = rawRun && !isOverloaded21() && state.crippled !== 'leg';`
);

// 4. Unmap HMXXXXAA (ANIM_STAND idle fidget, not footsteps) from bootStep, and map MASCP2AN (Radscorpion dodge) to 'miss'
//    (keeps EffectBank.events at 54 total and 43/54 ear-verified official Fallout 2 cues).
change(
  "bootStep: ['Boot left step',          'HMXXXXAA', 'HMXXXXAB', 'HMXXXXAT', 'boot-left']",
  "bootStep: ['Boot left step',          'HMXXXXAB', 'HMXXXXAT', 'boot-left'],\n      miss:     ['Scorpion dodge / miss',   'MASCP2AN', 'MASCRPAN']"
);

// 5. Tighten final Fallout 2 actions.cc combat timing micro-gaps:
// 5a. Fire Radscorpion injured cry (MASCRPAO) on exact impact contact (+15 ms vs +45/48 ms, per actions.cc L620/L908)
change(
  "const hurtDelay=a.kind==='pistol'?45:48;",
  "const hurtDelay=15;"
);
// 5b. Play Radscorpion dodge skitter (MASCP2AN.wav) at exact dodge onset (a.wind - 0.145) when player misses melee (actions.cc L638)
change(
  `  if(unarmed(a.kind)&&!a.foley&&(a.kind==='kick'||a.t>=a.wind-.145)){
    a.pending=Rules.strike(a.mode,a.part,state.profile);
    a.foley=true;audio.play(a.kind);
  }`,
  `  if(unarmed(a.kind)&&!a.foley&&(a.kind==='kick'||a.t>=a.wind-.145)){
    a.pending=Rules.strike(a.mode,a.part,state.profile);
    a.foley=true;audio.play(a.kind);
  }
  if(unarmed(a.kind)&&a.pending&&!a.pending.hit&&!a.foeDodgeSfx&&a.t>=a.wind-.145){
    a.foeDodgeSfx=true;
    if(audio.bank?.clips.has('miss'))audio.play('miss',a.kind);
  }`
);
change(
  "if(cue!=='dodge'||!a.dodgeSfx){const skipSynthMiss=cue==='miss'&&!audio.bank?.clips.has('miss')&&!!audio.bank?.clips.has(a.kind);if(!skipSynthMiss)audio.play(cue,a.kind);}",
  "if((cue!=='dodge'||!a.dodgeSfx)&&(cue!=='miss'||!a.foeDodgeSfx)){const skipSynthMiss=cue==='miss'&&!audio.bank?.clips.has('miss')&&!!audio.bank?.clips.has(a.kind);if(!skipSynthMiss)audio.play(cue,a.kind);}"
);
// 5c. Align HMXXXXAR.wav (kick swing, 892 ms with 120 ms quiet lead-in for 10 FPS) to our 16 FPS kick contact (406-468 ms)
//     by starting kick clips > 0.75 s at offset 0.12 s so the whip whoosh peaks right into boot contact (429 ms -> HMXXXXZR)!
change(
  `          src.onended = () => { if (sound._scuttleSrc === src) sound._scuttleSrc = null; };
        }
        src.start(c.currentTime + delay);`,
  `          src.onended = () => { if (sound._scuttleSrc === src) sound._scuttleSrc = null; };
        }
        const kickTrim = (key === 'kick' && buffer.duration > .75) ? .12 : 0;
        src.start(c.currentTime + delay, kickTrim);`
);

// Syntax-validate every <script> block & verify ZERO private audio embedded in public HTML
let scripts = 0;
for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
  new Function(m[1]);
  scripts++;
}
assert(!html.includes('LAST_DRAW_BAKED_SFX ='), 'Public HTML must never embed private audio');

const outFile = 'Last_Draw_30.html';
fs.writeFileSync('../' + outFile, html);
fs.writeFileSync('../' + outFile + '.sha256', sha(html) + '  ' + outFile + '\n');
console.log(outFile, 'scripts=' + scripts, 'bytes=' + Buffer.byteLength(html), 'sha256=' + sha(html));
