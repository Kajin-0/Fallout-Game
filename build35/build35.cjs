'use strict';
const fs = require('node:fs'), assert = require('node:assert/strict'), crypto = require('node:crypto');
process.chdir(__dirname);

const read = f => fs.readFileSync(f, 'utf8');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

let html = read('../Last_Draw_34.html');
assert.equal(sha(html), 'b129352030b2f70927d4ca07f5264a657e76037b3be8b1e6ce924be563799d67', 'Expected exact Build 34 base HTML');

function change(old, next) {
  const i = html.indexOf(old);
  assert(i >= 0 && html.indexOf(old, i + 1) === -1, 'Ambiguous or missing anchor: ' + old.slice(0, 100));
  html = html.slice(0, i) + next + html.slice(i + old.length);
}

// 0. Update title to Build 35
html = html.replace(/<title>.*?<\/title>/, s => s.replace('Build 34', 'Build 35'));

// 1. Instant AC Odometer Roll on End Turn & Player Turn Start (combat.cc / interface.cc)
change(
  `  nextAction('wait',.50);audio.play('turn');update('Radscorpion’s turn.'+(c.guard?' +'+c.guard+' AC.':''));
}`,
  `  renderVitals();nextAction('wait',.50);audio.play('turn');update('Radscorpion’s turn.'+(c.guard?' +'+c.guard+' AC.':''));
}`
);
change(
  `  c.action=null;c.guard=0;c.ap=Rules.maxAP;c.turn='player';c.round++;
  audio.play('ready');update('Your turn. Round '+c.round+'.');`,
  `  c.action=null;c.guard=0;c.ap=Rules.maxAP;c.turn='player';c.round++;
  renderVitals();audio.play('ready');update('Your turn. Round '+c.round+'.');`
);

// 2. Classic Fallout 2 Muscle-Memory Hotkeys (N, P, O, F4, F5, and 1-8 Skilldex shortcuts + F1 Help)
change(
  ` if(k==='escape'){e.preventDefault();menu();return}
 if(k==='3'){pick22();return}
 if(k==='g')toggleGrid(); if(k==='s')skill16();
 if(k==='a'){startCombat();return}
 if(k==='r'&&armed18()){reload18();return}
 if(k==='d'){aimAttack();return}
 const b={l:'log',i:'pack',c:'suit',u:'slot',b:'swap',q:'swap'}[k];if(b)$('#'+b).click();`,
  ` if(k==='escape'||k==='o'){e.preventDefault();menu();return}
 if(k==='1'&&!inBattle()){toggleSneak16();return}
 if(k==='2'&&!inBattle()&&!state.room){useLockpick16('hatch');return}
 if(k==='3'){pick22();return}
 if(k==='5'){useFirstAid16();return}
 if(k==='6'){useDoctor16();return}
 if(k==='7'&&!inBattle()){useScienceOnConsole16();return}
 if(k==='8'&&!inBattle()){useRepairOnPump16();return}
 if(k==='g')toggleGrid(); if(k==='s')skill16();
 if(k==='a'){startCombat();return}
 if(k==='r'&&armed18()){reload18();return}
 if(k==='d'||k==='n'){aimAttack();return}
 const b={l:'log',p:'log',i:'pack',c:'suit',u:'slot',b:'swap',q:'swap'}[k];if(b)$('#'+b).click();`
);
change(
  `  } else if (e.key === 'F6' && !modal.open) {`,
  `  } else if (e.key === 'F4' && !modal.open) {
    e.preventDefault(); e.stopImmediatePropagation();
    openSaveLoad21('save');
  } else if (e.key === 'F5' && !modal.open) {
    e.preventDefault(); e.stopImmediatePropagation();
    openSaveLoad21('load');
  } else if (e.key === 'F6' && !modal.open) {`
);
change(
  `            <dt>Home / F</dt><dd>Recenter / Fullscreen</dd><dt>3</dt><dd>Steal or plant an item</dd>`,
  `            <dt>Home / F</dt><dd>Recenter / Fullscreen</dd><dt>1–8</dt><dd>Skilldex (1 Sneak · 2 Lock · 3 Steal · 5–8)</dd>`
);
change(
  `            <dt>D / Right-Click Slot</dt><dd>Cycle Shoot / Aim / Reload / Melee</dd>`,
  `            <dt>N / D / Right-Click</dt><dd>Cycle Shoot / Aim / Reload / Melee</dd>`
);
change(
  `            <dt>L / PIP</dt><dd>Pip-Boy 2000 (Quests, Map, Rest)</dd>
            <dt>F6 / F7</dt><dd>Quick Save / Quick Load</dd>
            <dt>Esc / M</dt><dd>Options (Save, Load, SFX, Music) / Mute</dd>`,
  `            <dt>P / L / PIP</dt><dd>Pip-Boy 2000 (Quests, Map, Rest)</dd>
            <dt>F4 / F5 · F6 / F7</dt><dd>Save / Load · Quick Save / Quick Load</dd>
            <dt>O / Esc · M</dt><dd>Options Menu · Mute Audio</dd>`
);

// 3. Authentic Fallout 2 Message Monitor Phrasing (combat.cc)
change(
  "if(!state.rounds){audio.play('dryFire');return warn('Click — magazine empty. Press R to reload.');}",
  "if(!state.rounds){audio.play('dryFire');return warn('Out of ammo.');}"
);
change(
  "if(c.ap<cost)return warn('Need '+cost+' AP. You have '+c.ap+'.');",
  "if(c.ap<cost)return warn('Not enough Action Points.');"
);
change(
  `    audio.play('death');
    if(hasTrait21('bloodyMess'))extra+=' Chitin and ichor burst across the cracked concrete!';`,
  `    audio.play('death');
    extra+=' Radscorpion was killed.';
    if(hasTrait21('bloodyMess'))extra+=' Chitin and ichor burst across the cracked concrete!';`
);

// 4. Classic Fallout 2 Examine Health Condition Format (protinst.cc / proto.msg)
change(
  "  if (ratio >= 1) return 'It is unhurt.';",
  "  if (ratio >= 1) return 'It is uninjured.';"
);
change(
  "    update('You see: Dusty, a wasteland drifter from Redding. He is unhurt.');",
  "    update('You see: Dusty, a wasteland drifter from Redding. He is uninjured.');"
);
change(
  "  update('You see: ' + (NAMES16[id] || targets[id]?.name || id) + '. ' + text);",
  "  const npcCond35 = { keeper: ' She is uninjured.', cook: ' He is uninjured.', fitter: ' He is uninjured.', clerk: ' She is uninjured.' }[id] || '';\n  update('You see: ' + (NAMES16[id] || targets[id]?.name || id) + '. ' + text + npcCond35);"
);

// 5. Out-of-Combat Darkened AP Bulbs & Exact 300ms Shutter Sync (interface.cc)
change(
  `    shutterTimer16 = setTimeout(() => { if (!inBattle()) $('#round').hidden = true; shutterTimer16 = null; }, 250);`,
  `    shutterTimer16 = setTimeout(() => { if (!inBattle()) $('#round').hidden = true; shutterTimer16 = null; }, 300);`
);
change(
  `  if (!active) { hoverAP16 = 0; return; }`,
  `  if (!active) { hoverAP16 = 0; $('#points').innerHTML = Array.from({ length: Rules.maxAP }, () => '<i></i>').join(''); $('#ap').textContent = ''; return; }`
);

// Validate every <script> block & verify ZERO private audio embedded in public HTML
let scripts = 0;
for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
  new Function(m[1]);
  scripts++;
}
assert(!html.includes('LAST_DRAW_BAKED_SFX ='), 'Public HTML must never embed private audio');
assert(!html.includes('LAST_DRAW_BAKED_EXTRAS32 ='), 'Public HTML must never embed private extra audio');

const outFile = 'Last_Draw_35.html';
fs.writeFileSync('../' + outFile, html);
fs.writeFileSync('../' + outFile + '.sha256', sha(html) + '  ' + outFile + '\n');
console.log(outFile, 'scripts=' + scripts, 'bytes=' + Buffer.byteLength(html), 'sha256=' + sha(html));
