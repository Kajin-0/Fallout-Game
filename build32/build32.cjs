'use strict';
const fs = require('node:fs'), assert = require('node:assert/strict'), crypto = require('node:crypto');
process.chdir(__dirname);

const read = f => fs.readFileSync(f, 'utf8');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

let html = read('../Last_Draw_31.html');
assert.equal(sha(html), '605071466168e6b7b00bfd60869550671c0fd3238459b0b92e5ac47fdce94669', 'Expected exact Build 31 base HTML');

function change(old, next) {
  const i = html.indexOf(old);
  assert(i >= 0 && html.indexOf(old, i + 1) === -1, 'Ambiguous or missing anchor: ' + old.slice(0, 100));
  html = html.slice(0, i) + next + html.slice(i + old.length);
}

// 1. Update page title to Build 32
html = html.replace(/<title>.*?<\/title>/, s => s.replace('Build 31', 'Build 32'));

// 2. Inject classic Fallout 2 center weapon box CSS (12-segment ammo gauge, red Aim reticle, unarmed brass silhouettes)
{
  const headEnd = html.indexOf('</head>');
  const styleClose = html.lastIndexOf('</style>', headEnd);
  assert(styleClose > 0 && styleClose < headEnd, 'Missing </style> in <head>');
  html = html.slice(0, styleClose) + '\n' + read('hud32.css') + '\n' + html.slice(styleClose);
}

// 3. Remove non-Fallout-2 golden spark streaks in paintCombat() and restrict floating combat popups to NPC barks in Classic HUD mode
change(
  `  for(const b of c.bursts){
    const t=b.t,x=b.x+b.vx*t,y=b.y+b.vy*t+390*t*t;
    ctx.strokeStyle=b.light?'#ffd379':'#7b361b';ctx.lineWidth=2*(1-t/.34);
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-b.vx*.034,y-(b.vy+780*t)*.034);ctx.stroke();
  }`,
  ""
);
change(
  "function spawnFloat16(who, text, kind = 'info') {\n  if (!who || !text) return;",
  "function spawnFloat16(who, text, kind = 'info') {\n  if (!who || !text) return;\n  if (window.classicHUD32 && kind !== 'bark') return;"
);
change(
  "[alwaysRun16?'Always Run · On':'Always Run · Off',()=>{alwaysRun16=!alwaysRun16;renderStatus16();menu()}],",
  "[alwaysRun16?'Always Run · On':'Always Run · Off',()=>{alwaysRun16=!alwaysRun16;renderStatus16();menu()}],\n    [window.classicHUD32?'Floating damage · Off (Classic)':'Floating damage · On',()=>{window.classicHUD32=!window.classicHUD32;floats16=[];menu()}],"
);

// 4. Classic Fallout 2 HUD: hide live enemy HP spoiler on #round shutter, use <=50%/<=25% HP odometer bands,
//    and remove non-Fallout-2 CRITICAL & CRIPPLED HUD pills (keep classic SNEAK, POISONED, LEVEL boxes)
change("'Foe ' + c.foe.hp + ' HP';", "'Round ' + c.round;");
change(
  "$('#hp').className = state.hp < state.maxHP * .25 ? 'low' : state.hp < state.maxHP * .5 ? 'warn' : '';",
  "$('#hp').className = state.hp <= state.maxHP * .25 ? 'low' : state.hp <= state.maxHP * .5 ? 'warn' : '';"
);
change(
  `  if (state.hp > 0 && state.hp < state.maxHP * 0.25) {
    pills.push('<span class="pill16 wounded" title="Health critically low"><i></i>CRITICAL</span>');
  }
  if (state.crippled) {
    pills.push('<button type="button" class="pill16 crippled21" data-status="crippled" title="Crippled ' + (state.crippled === 'arm' ? 'right arm (−20% accuracy)' : 'right leg (2 AP/hex, no running)') + '. Cure with Doctor or Nurse Ceniceros."><i></i>CRIPPLED</button>');
  }`,
  ""
);

// 5. Wire classic Fallout 2 center weapon box visuals (12-segment ammo gauge & brass unarmed punch/kick icons)
change(
  "$('#slot').classList.toggle('pistol18',armed18());",
  "$('#slot').classList.toggle('pistol18',armed18());\n if(typeof syncSlotVisuals32==='function')syncSlotVisuals32(id,attack);"
);
change(
  "$('#stack').textContent=state.rounds+'/12';",
  "$('#stack').textContent=state.rounds+'/12';\n   if(typeof syncSlotVisuals32==='function')syncSlotVisuals32('pistol',false);"
);

// 6. Exact Fallout 2 Combat Math & Traits (combat.cc, item.cc, PRO_ITEM):
// 6a. Fast Shot applies strictly to ranged weapons (not unarmed punch/kick!)
change(
  "if (!fastShot) result.push({ ...mode, aimed: true, ap: mode.ap + 1 });",
  "result.push({ ...mode, aimed: true, ap: mode.ap + 1 });"
);
change(
  "{ id: 'fastShot',    name: 'Fast Shot',    desc: 'Ranged & unarmed attacks cost 1 less AP, but you cannot make aimed shots.' },",
  "{ id: 'fastShot',    name: 'Fast Shot',    desc: 'Ranged attacks cost 1 less AP, but you cannot make aimed ranged shots.' },"
);
// 6b. Finesse adds +30% target DR (bypassed completely on armor-bypassing criticals!) + classic PRO_ITEM 10mm JHP (2x, +25% DR) / AP (0.5x, -25% DR) vs Adult Radscorpion 20% DR
change(
  "{ id: 'finesse',     name: 'Finesse',      desc: '+10% Critical Chance, but attacks deal 30% less raw damage.' },",
  "{ id: 'finesse',     name: 'Finesse',      desc: '+10% Critical Chance, but targets gain +30% DR (bypassed on armor-piercing crits).' },"
);
change(
  `const AMMO21 = {
  ammo:   { id: 'ammo',   short: '10mm JHP', acMod: 0, drMod: 25,  dmgMult: 1.15, dtDelta: 0 },
  ammoAP: { id: 'ammoAP', short: '10mm AP',  acMod: 0, drMod: -25, dmgMult: 0.85, dtDelta: -1 }
};`,
  `const AMMO21 = {
  ammo:   { id: 'ammo',   short: '10mm JHP', acMod: 0, drMod: 25,  dmgMult: 2,   dtDelta: 0 },
  ammoAP: { id: 'ammoAP', short: '10mm AP',  acMod: 0, drMod: -25, dmgMult: 0.5, dtDelta: -1 }
};`
);
change(
  `function applyAmmoAndTraitsDamage21(mode, rawDamage, baseDT, bypass, profile) {
  let raw = rawDamage;
  if (mode.id !== 'pistol' && hasTrait21('heavyHanded', profile)) raw += 4;
  if (hasTrait21('finesse', profile)) raw = Math.max(1, Math.floor(raw * 0.7));
  if (mode.id === 'pistol') {
    const ammo = AMMO21[state?.ammoType || 'ammo'] || AMMO21.ammo;
    raw = Math.max(1, Math.round(raw * ammo.dmgMult));
    const effDT = bypass ? Math.floor(baseDT / 5) : Math.max(0, baseDT + ammo.dtDelta);
    const effDR = Math.max(0, Math.min(90, ammo.drMod));
    const afterDT = Math.max(0, raw - effDT);
    return Math.max(0, afterDT - Math.floor(afterDT * effDR / 100));
  }
  const dt = mode.penetrating || bypass ? Math.floor(baseDT / 5) : baseDT;
  return Math.max(0, raw - dt);
}`,
  `function applyAmmoAndTraitsDamage21(mode, rawDamage, baseDT, bypass, profile) {
  let raw = rawDamage;
  if (mode.id !== 'pistol' && hasTrait21('heavyHanded', profile)) raw += 4;
  const baseDR = 20; // Classic Fallout 2 Adult Radscorpion Normal DR (20%)
  const finesseDR = hasTrait21('finesse', profile) ? 30 : 0;
  if (mode.id === 'pistol') {
    const ammo = AMMO21[state?.ammoType || 'ammo'] || AMMO21.ammo;
    raw = Math.max(1, Math.round(raw * ammo.dmgMult));
    const effDT = bypass ? Math.floor(baseDT / 5) : Math.max(0, baseDT + ammo.dtDelta);
    const rawDR = Math.max(0, Math.min(90, baseDR + ammo.drMod + finesseDR));
    const effDR = bypass ? Math.min(20, rawDR) : rawDR;
    const afterDT = Math.max(0, raw - effDT);
    return Math.max(0, afterDT - Math.floor(afterDT * effDR / 100));
  }
  const effDT = mode.penetrating || bypass ? Math.floor(baseDT / 5) : baseDT;
  const rawDR = Math.max(0, Math.min(90, baseDR + finesseDR));
  const effDR = bypass ? Math.min(20, rawDR) : rawDR;
  const afterDT = Math.max(0, raw - effDT);
  return Math.max(0, afterDT - Math.floor(afterDT * effDR / 100));
}`
);
// Include bypass flag on hit result & authentic Fallout 2 critical prose in formatCombatLog16
change(
  "return effect ? { hit: true, damage, critical, effect } : { hit: true, damage, critical };",
  "return { hit: true, damage, critical, ...(effect ? { effect } : {}), ...(critical && bypass ? { bypass: true } : {}) };"
);
change(
  `  const injury = {
    tail: ' Its tail is crippled!',
    claws: ' Its claws are crippled!',
    slow: ' Its legs are crippled!',
    blind: ' It is blinded!',
    stun: ' It is stunned!'
  };`,
  `  const injury = {
    tail: ' The blow cripples its venom tail!',
    claws: ' Its claws are crippled!',
    slow: ' Its legs are crippled!',
    blind: ' The blinding flash leaves it unable to see!',
    stun: ' The blow knocks it senseless!'
  };`
);
change(
  "(effect ? injury[effect] : '') + extra;",
  "(hit.bypass ? ' The strike bypassed its armor!' : '') + (effect ? injury[effect] : '') + extra;"
);

// 7. Authentic Fallout 2 audio polish:
// 7a. Action Drop-Down Menu opens with IACCUXX1.wav (game_mouse.cc L1836)
change(
  "yardMenuEl16.style.top = my + 'px';\n  audio.play('tick');",
  "yardMenuEl16.style.top = my + 'px';\n  audio.play(audio.bank?.clips.has('levelUp') ? 'levelUp' : 'tick');"
);
// 7b. Inventory pistol Load / Unload / Drag-ammo-swap uses authentic WRH1XXX1.wav ('reload18') instead of 'pickup'
change(
  "commit('pickup');\n  }));",
  "commit('reload18');\n  }));"
);
change(
  "if((id==='ammo'||id==='ammoAP')&&tgt.dataset.loot==='pistol'){if(load18(id))commit('pickup');else audio.play('denied');return}",
  "if((id==='ammo'||id==='ammoAP')&&tgt.dataset.loot==='pistol'){if(load18(id))commit('reload18');else audio.play('denied');return}"
);
// 7c. Play Radscorpion claw/sting impact WAV (MASCRPZQ / MASCP2ZQ) on enemy contact hits > 0 damage
change(
  `    if(hit.damage===0){
      audio.play('armorClang');
      extra+=' Your armor absorbs the blow.';
    }else{`,
  `    if(hit.damage===0){
      audio.play('armorClang');
      extra+=' Your armor absorbs the blow.';
    }else{
      if(typeof playExtra32==='function')playExtra32(a.kind==='sting'?'stingHit':'clawHit');`
);
// 7d. Alternate WIND1 + WIND2 outdoor wasteland wind when both are loaded
change(
  `      const bakedWind = target === 'yard' && audio.bank?.clips.has('windAmb') ? audio.bank.clips.get('windAmb') : null;
      const src = ctxA.createBufferSource();
      if (bakedWind && audio.bank.valid(bakedWind)) {
        const wb = ctxA.createBuffer(bakedWind.channels.length, bakedWind.channels[0].length, bakedWind.rate);
        bakedWind.channels.forEach((ch, idx) => wb.getChannelData(idx).set(ch));
        src.buffer = wb; src.loop = true;`,
  `      const wb32 = target === 'yard' && typeof buildWindBuffer32 === 'function' ? buildWindBuffer32(ctxA) : null;
      const src = ctxA.createBufferSource();
      if (wb32) {
        src.buffer = wb32; src.loop = true;`
);
// 7e. Tick rare classic Fallout 2 idle fidgets (HMXXXXAA / distant MASCRPAA) inside frame loop
change(
  "tickFloats16(dt);",
  "tickFloats16(dt);\n if(typeof tickIdleFidget32==='function')tickIdleFidget32(dt);"
);

// 8. Append Build 32 authenticity module right before wireYardControls16()
change(
  'wireYardControls16();\nboot().catch(e=>startupProblem(e));',
  read('audio_f2_32.js') + '\nwireYardControls16();\nboot().catch(e=>startupProblem(e));'
);

// Syntax-validate every <script> block & verify ZERO private audio embedded in public HTML
let scripts = 0;
for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
  new Function(m[1]);
  scripts++;
}
assert(!html.includes('LAST_DRAW_BAKED_SFX ='), 'Public HTML must never embed private audio');
assert(!html.includes('LAST_DRAW_BAKED_EXTRAS32 ='), 'Public HTML must never embed private extra audio');

const outFile = 'Last_Draw_32.html';
fs.writeFileSync('../' + outFile, html);
fs.writeFileSync('../' + outFile + '.sha256', sha(html) + '  ' + outFile + '\n');
console.log(outFile, 'scripts=' + scripts, 'bytes=' + Buffer.byteLength(html), 'sha256=' + sha(html));
