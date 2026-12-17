'use strict';
const fs = require('node:fs'), assert = require('node:assert/strict'), crypto = require('node:crypto');
process.chdir(__dirname);

const read = f => fs.readFileSync(f, 'utf8');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

let html = read('../Last_Draw_26.html');
assert.equal(sha(html), '03dad03b44fe3e22b163a192da61b806169181ab7780f608b3a2e1b119ea3cab', 'Expected exact Build 26 base HTML');

function change(old, next) {
  const i = html.indexOf(old);
  assert(i >= 0 && html.indexOf(old, i + 1) === -1, 'Ambiguous or missing anchor: ' + old.slice(0, 100));
  html = html.slice(0, i) + next + html.slice(i + old.length);
}

// 1. Update page title to Build 27
html = html.replace(/<title>.*?<\/title>/, s => s.replace('Build 26', 'Build 27'));

// 2. Inject Fallout 2 unified SVG cursor CSS & 300ms combat shutter transition right before last </style> in <head>
{
  const headEnd = html.indexOf('</head>');
  const styleClose = html.lastIndexOf('</style>', headEnd);
  assert(styleClose > 0 && styleClose < headEnd, 'Missing </style> in <head>');
  html = html.slice(0, styleClose) + '\n' + read('cursors27.css') + '\n' + html.slice(styleClose);
}

// 3. Remove permanent red hexagon underneath the main character (authentic Fallout 2: red hex is cursor only)
change('if(hero)drawHex({x:0,y:0});', '');

// 4. Eliminate every JS & CSS native browser cursor leak across #field, #enemy, #monitor, and edge-panning
change('#field.hex-mode.pointing #enemy{cursor:pointer}', '#field.hex-mode.pointing #enemy{cursor:none!important}');
change("el.style.cursor=f.hp?'':'pointer';", "el.style.cursor='';");
change("field.style.cursor = yardMode16 === 'move' && r.id ? 'pointer' : '';", "field.style.cursor = '';");
change(
  "$('#monitor').onpointermove=e=>$('#monitor').style.cursor=scrollDir16(e)>0?'n-resize':'s-resize';",
  "$('#monitor').onpointermove=e=>{$('#monitor').dataset.scrollDir=scrollDir16(e)>0?'up':'down'};$('#monitor').onpointerleave=()=>{delete $('#monitor').dataset.scrollDir};"
);

// 5. Upgrade playfield cursor handling:
//    - In Move mode hovering an interactive target (r.id), show Fallout 2 Gold Arrow (#cursor16) + badge instead of browser hand
//    - Clear DOM cursors cleanly on clearSight(), motion20/gate18, drag-pan, Action Drop-Down Bar hover, and edge-pan
change(
  "function clearSight(){field.classList.remove('pointing')}",
  "function clearSight(){field.classList.remove('pointing','target-hover','menu-hover','dragging27')}"
);
change(
  "if (!ready || motion20) return;",
  "if (!ready || motion20 || gate18) { clearSight(); return; }\n    if (e.target.closest('#yardMenu16') && !swipe?.held) { field.classList.add('menu-hover'); return; }\n    field.classList.remove('menu-hover');"
);
change(
  "clearTimeout(yardHold16);swipe.drag=true;",
  "clearTimeout(yardHold16);swipe.drag=true;field.classList.add('dragging27');"
);
change(
  "if(down.drag){\n      suppressEnemyClick16=true;setTimeout(()=>{suppressEnemyClick16=false},0);return;\n    }",
  "if(down.drag){\n      field.classList.remove('dragging27');suppressEnemyClick16=true;setTimeout(()=>{suppressEnemyClick16=false},0);return;\n    }"
);
change(
  `  if (yardMode16 === 'command') {
    if (hit.id) {
      badge.textContent = hit.id === 'enemy' ? (hasHostile() ? 'EXAMINE' : 'LOOT') :
        ['keeper', 'cook', 'fitter', 'clerk', 'walker21'].includes(hit.id) ? 'TALK' : hit.id.startsWith('__drop:') ? 'PICK UP' : 'USE';
    } else badge.textContent = '';
  } else {
    badge.textContent = '';
  }`,
  `  field.classList.toggle('target-hover', yardMode16 === 'move' && !!hit.id);
  if (yardMode16 === 'command' || (yardMode16 === 'move' && hit.id)) {
    if (hit.id) {
      badge.textContent = hit.id === 'enemy' ? (hasHostile() ? (yardMode16 === 'command' ? 'EXAMINE' : 'ATTACK') : 'LOOT') :
        ['keeper', 'cook', 'fitter', 'clerk', 'walker21'].includes(hit.id) ? 'TALK' : (hit.id.startsWith('__drop:') || hit.id === 'dose') ? 'PICK UP' : 'USE';
    } else badge.textContent = '';
  } else {
    badge.textContent = '';
  }`
);
// Skip drawing hover hex while canned animations (drums/pickup/draw) are playing
change(
  "else if(!path.length&&pointer&&(!c.active||active)&&yardMode16!=='command')",
  "else if(!path.length&&pointer&&!motion20&&!gate18&&(!c.active||active)&&yardMode16!=='command')"
);

// Wire Fallout 2 directional edge-scroll arrows onto camera.js (Build 26)
change(
  "function stopPan26(){edge26=null;keys26.clear();prevPan26=0}",
  "function setPanEdge27(hx,vy){if(!hx&&!vy){delete field.dataset.panEdge;return}field.dataset.panEdge=(vy<0?'n':vy>0?'s':'')+(hx<0?'w':hx>0?'e':'');clearSight()}\nfunction stopPan26(){edge26=null;keys26.clear();prevPan26=0;delete field.dataset.panEdge}"
);
change(
  "if(e.buttons||e.pointerType!=='mouse'||!panAllowed26()){edge26=null;return}",
  "if(e.buttons||e.pointerType!=='mouse'||!panAllowed26()){edge26=null;delete field.dataset.panEdge;return}"
);
change(
  "if((!hx&&!vy)||(y>r.bottom&&!vy)){edge26=null;return}",
  "if((!hx&&!vy)||(y>r.bottom&&!vy)){edge26=null;delete field.dataset.panEdge;return}"
);
change(
  "if(edge26?.x!==hx||edge26?.y!==vy)edge26={x:hx,y:vy,after:performance.now()+130};",
  "if(edge26?.x!==hx||edge26?.y!==vy){edge26={x:hx,y:vy,after:performance.now()+130};setPanEdge27(hx,vy);}"
);
change(
  "document.documentElement.addEventListener('pointerleave',()=>{edge26=null});",
  "document.documentElement.addEventListener('pointerleave',()=>{edge26=null;delete field.dataset.panEdge});"
);

// 6. Soundscape dry bus (bypassing 132ms concrete slapback delay) + scuttle anti-overlap debounce
change(
  "this.mix.connect(this.out).connect(c.destination);",
  "this.mix.connect(this.out).connect(c.destination);\n    this.dry = c.createGain();\n    this.dry.gain.value = .94;\n    this.dry.connect(this.out);"
);
change(
  "this.ctx = this.noise = this.mix = this.out = null;",
  "this.ctx = this.noise = this.mix = this.dry = this.out = null;\n    this._scuttleSrc = null;"
);
change(
  "if (now - this.last[id] < (id === 'step' ? .14 : id === 'tick' ? .055 : .075)) return;",
  "if (now - this.last[id] < (id === 'scuttle' ? .58 : id === 'step' ? .14 : id === 'tick' ? .055 : .075)) return;"
);

// 7. Ambient21 official desert wind gain & routing through audio.out (WIND1.wav now normalized to 0.10 active RMS)
change(
  "const g = ctxA.createGain(); g.gain.value = 0.085;\n        src.connect(g); g.connect(ctxA.destination);",
  "const g = ctxA.createGain(); g.gain.value = 0.24;\n        src.connect(g); g.connect(audio.out || ctxA.destination);"
);

// 8. Wire crossDoor() to authentic Fallout 2 door sound (WINDDOOR.wav) instead of generator 'power'
change("audio.play('power');syncMusicZone16();", "audio.play('door');syncMusicZone16();");

// 9. Authentic Fallout 2 combat sound & animation timing fixes:
// 9a. Kick swing (HMXXXXAR.wav, peak 568ms) fires at t=0 (actions.cc L742-744); punch stays at wind - 0.145
// 9b. Dodge SFX (HMXXXXAN.wav) fires at dodge pose onset (wind - 0.125) instead of 125ms late
// 9c. Radscorpion death collapse timer (f.fallT) advances immediately from killing contact concurrently with recoil
// 9d. Remove duplicate ICIBCXX1 ('victory' + 'shutterClose') on fall completion
// 9e. Extend player defeat collapse 'down' (0.67s -> 1.12s matching HMXXXXBA.wav 1109ms)
// 9f. Handle clean enemy->player 'handoff' beat (240ms) before ICOMBAT2 ('ready')
change(
  `  if(unarmed(a.kind)&&!a.foley&&a.t>=a.wind-(a.kind==='kick'?.21:.145)){
    a.pending=Rules.strike(a.mode,a.part,state.profile);
    a.foley=true;audio.play(a.kind);
  }`,
  `  if(f.hp<=0&&f.fallT!=null&&a.kind!=='fall')f.fallT+=dt;
  if(a.reaction==='dodge'&&!a.dodgeSfx&&a.t>=a.wind-.125){
    a.dodgeSfx=true;audio.play('dodge',a.kind);
  }
  if(unarmed(a.kind)&&!a.foley&&(a.kind==='kick'||a.t>=a.wind-.145)){
    a.pending=Rules.strike(a.mode,a.part,state.profile);
    a.foley=true;audio.play(a.kind);
  }`
);
change(
  `  if(a.kind==='fall'){
    audio.play('victory');leaveBattle('Radscorpion down. Search the remains.');return;
  }`,
  `  if(a.kind==='handoff'){
    c.action=null;c.guard=0;c.ap=Rules.maxAP;c.turn='player';c.round++;
    audio.play('ready');update('Your turn. Round '+c.round+'.');
    if(state.poison>0)tickPoison16(true);
    renderSlot();return;
  }
  if(a.kind==='fall'){
    leaveBattle('Radscorpion down. Search the remains.');return;
  }`
);
change(
  `  if(f.hp<=0){nextAction('fall',.75);audio.play('death');return}
  if(state.hp<=0){nextAction('down',.67);audio.play('defeat');return}`,
  `  if(f.hp<=0){
    const elapsed=f.fallT??0;
    if(f.fallT==null){f.fallT=0;audio.play('death');}
    nextAction('fall',Math.max(.18,.75-elapsed),{offset:elapsed});return;
  }
  if(state.hp<=0){nextAction('down',1.12);audio.play('defeat');return}`
);

// Clean up f.fallT when exiting combat
change(
  "Object.assign(c,{active:false,action:null,queue:null,turn:'free',ap:0,guard:0,checkpoint:null,attackMode:false});",
  "if(c.foe)delete c.foe.fallT;\n  Object.assign(c,{active:false,action:null,queue:null,turn:'free',ap:0,guard:0,checkpoint:null,attackMode:false});"
);

// 9g. Authentic Fallout 2 10mm pistol hit audio (actions.cc L750-895: no loud WH41FXX1 knife-stab drowning out WAH1XXX1 + MASCRPAO)
//     and avoid double-firing dodge SFX when already triggered at dodge pose onset
change(
  `  if(a.kind==='pistol'){
    state.rounds--;
    audio.play('pistol18');
    if(hit.hit){
      setTimeout(()=>{if(state===owner&&audio.enabled)audio.play(hit.critical?'critical':'bulletHit','pistol')},42);
    }
  }else{
    const cue=mine?(!hit.hit?'miss':hit.critical?'critical':'impact'):
      !hit.hit?'dodge':a.reaction==='hit1'?'recoil':'brace';
    audio.play(cue,a.kind);
  }`,
  `  if(a.kind==='pistol'){
    state.rounds--;
    audio.play('pistol18');
    if(hit.hit){
      if(hit.damage===0){
        setTimeout(()=>{if(state===owner&&audio.enabled)audio.play('armorClang')},36);
      }else if(f.hp>0&&!(audio.bank?.clips.has('pistol18')&&audio.bank?.clips.has('foeHit'))){
        setTimeout(()=>{if(state===owner&&audio.enabled)audio.play(hit.critical?'critical':'bulletHit','pistol')},42);
      }
    }
  }else{
    const cue=mine?(!hit.hit?'miss':hit.critical?'critical':'impact'):
      !hit.hit?'dodge':a.reaction==='hit1'?'recoil':'brace';
    if(cue!=='dodge'||!a.dodgeSfx)audio.play(cue,a.kind);
  }`
);

// Tighten Radscorpion injured cry latency on 10mm pistol hit (74ms -> 45ms)
change(
  `  if(mine&&hit.hit&&hit.damage>0&&f.hp>0){
    const hurtDelay=a.kind==='pistol'?74:54;
    setTimeout(()=>{if(state===owner&&audio.enabled)audio.play('foeHit',hit.critical?'heavy':'normal')},hurtDelay);
  }`,
  `  if(mine&&hit.hit&&hit.damage>0&&f.hp>0){
    const hurtDelay=a.kind==='pistol'?45:48;
    setTimeout(()=>{if(state===owner&&audio.enabled)audio.play('foeHit',hit.critical?'heavy':'normal')},hurtDelay);
  }`
);

// Start Radscorpion death collapse & MASCRPBA.wav cry IMMEDIATELY on killing contact (actions.cc L908 _show_damage)
change(
  `  if(mine&&hit.hit&&f.hp===0){
    f.deathRow=toward(player.x-f.x,player.y-f.y);`,
  `  if(mine&&hit.hit&&f.hp===0){
    f.deathRow=toward(player.x-f.x,player.y-f.y);
    f.fallT=0;
    audio.play('death');`
);

// Render immediate Radscorpion death collapse smoothly across contact -> recoil -> fall finish
change(
  `  else if(a?.kind==='fall'){
    // Settle the temporary melee spacing before the final frame.
    x+=(f.x-x)*Math.min(1,a.t/.29);
    i=a.t<.11?8:a.t<.29?10:11;
  }`,
  `  else if(!f.hp&&(f.fallT!=null||a?.kind==='fall')){
    // Immediate Fallout 2 _show_damage collapse, settling melee spacing onto the death hex.
    const ft=a?.kind==='fall'?(a.offset||0)+a.t:f.fallT;
    x+=(f.x-x)*Math.min(1,ft/.32);
    i=ft<.12?8:ft<.32?10:11;
  }`
);

// Fix Radscorpion hit-flinch 105ms delay on 10mm pistol shots (only punch holds 105ms contact)
change(
  `      const start=a.kind==='kick'?.025:.105;
      x-=dir*h*.078*Math.sin((a.t-a.wind-start)*Math.PI/(.26-start));`,
  `      const start=a.kind==='punch'?.105:.02;
      const elapsed=Math.max(0,a.t-a.wind-start);
      x-=dir*h*.078*Math.sin(elapsed*Math.PI/(.26-start));`
);

// 10. Turn handoff pacing (endTurn 0.32s -> 0.50s for ICOMBAT1; enemy->player 240ms handoff beat for ICOMBAT2),
//     Radscorpion scuttle stride (0.25s -> 0.31s/hex), and claw/sting windup+span aligned with MASCRPAQ/MASCP2AQ
change("nextAction('wait',.32);audio.play('turn');", "nextAction('wait',.50);audio.play('turn');");
change("nextAction('scuttle',.25,{from:f.cell,to:path[0]});", "nextAction('scuttle',.31,{from:f.cell,to:path[0]});");
change("nextAction('scuttle',.25,{from:f.cell,to:away.cell});", "nextAction('scuttle',.31,{from:f.cell,to:away.cell});");
change("const pending=rollCounter(kind),wind=kind==='claw'?.125:.165;", "const pending=rollCounter(kind),wind=kind==='claw'?.16:.25;");
change("nextAction(kind,wind+.40,{wind,contact:false,pending,reaction});", "nextAction(kind,wind+.46,{wind,contact:false,pending,reaction});");
change(
  `  c.action=null;c.guard=0;c.ap=Rules.maxAP;c.turn='player';c.round++;
  audio.play('ready');update('Your turn. Round '+c.round+'.');
  if(state.poison>0)tickPoison16(true);`,
  `  if(c.attacks>0||c.enemyAP<8){nextAction('handoff',.24);return;}
  c.action=null;c.guard=0;c.ap=Rules.maxAP;c.turn='player';c.round++;
  audio.play('ready');update('Your turn. Round '+c.round+'.');
  if(state.poison>0)tickPoison16(true);`
);

// 11. Tactile 10mm reload action lock in combat (0.52s matching WRH1XXX1.wav 665ms so shots cannot overlap reload)
change(
  "startAudio();load18();audio.play('reload18');state.gunMode=0;",
  "startAudio();load18();audio.play('reload18');state.gunMode=0;if(inBattle())nextAction('reload',.52);"
);

// 12. Authentic Fallout 2 Sneak-Run rule (animation.cc L671):
//     Always Run quietly walks while Sneak is active; explicit Shift-click or double-click sprints and breaks Sneak
change(
  `    const rawRun = !!(dbl || e.shiftKey || down.shift || alwaysRun16);
    const wantRun = rawRun && !isOverloaded21() && state.crippled !== 'leg';`,
  `    const explicitRun = !!(dbl || e.shiftKey || down.shift);
    const rawRun = state.sneak ? explicitRun : !!(explicitRun || alwaysRun16);
    const wantRun = rawRun && !isOverloaded21() && state.crippled !== 'leg';
    if (wantRun && state.sneak) {
      state.sneak = false;
      renderStatus16();
      update('Running broke your Sneak.');
    }`
);

// 13. Append Build 27 audio & cursor polish runtime right before wireYardControls16()
change(
  'wireYardControls16();',
  read('audio_timing27.js') + '\nwireYardControls16();'
);

// Syntax-validate every <script> block in the generated standalone HTML
let scriptCount = 0;
for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
  new Function(m[1]);
  scriptCount++;
}
assert(!html.includes('LAST_DRAW_BAKED_SFX ='), 'Public HTML must never embed private audio');

const outFile = 'Last_Draw_27.html';
fs.writeFileSync('../' + outFile, html);
fs.writeFileSync('../' + outFile + '.sha256', sha(html) + '  ' + outFile + '\n');
console.log(outFile, 'scripts=' + scriptCount, 'bytes=' + Buffer.byteLength(html), 'sha256=' + sha(html));
