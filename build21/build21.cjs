'use strict';
// Build 21: Authentic Fallout 2 systems layer built cleanly on top of Build 20
// (Codex Pickup/Use animations + fitted armors + Build 18/19/20 HUD & Audio).
// Every change is cross-checked against alexbatalov/fallout2-ce.
const fs = require('node:fs'), crypto = require('node:crypto'), assert = require('node:assert/strict');
process.chdir(__dirname);
const read = f => fs.readFileSync(f, 'utf8');
const sha = v => crypto.createHash('sha256').update(v).digest('hex');

const base = read('../lastdraw-20/Last_Draw_20.html');
assert.equal(sha(base), '2ebb38aa216b7af3c7685b8409662f674b42d709c1117c41c395d13b5d551d07', 'Unexpected Last_Draw_20.html hash');

const lines = base.split('\n');
let s = lines.map((l, i) => l.length > 100000 ? '@@ASSET' + i + '@@' : l).join('\n');

function patch(a, b) {
  const i = s.indexOf(a);
  assert(i !== -1 && s.indexOf(a, i + 1) === -1, 'Missing or ambiguous anchor: ' + a.slice(0, 96));
  s = s.slice(0, i) + b + s.slice(i + a.length);
}
function replaceRange(startMarker, endMarker, replacement) {
  const i = s.indexOf(startMarker);
  assert(i !== -1, 'Missing startMarker: ' + startMarker.slice(0, 80));
  const j = s.indexOf(endMarker, i);
  assert(j !== -1, 'Missing endMarker: ' + endMarker.slice(0, 80));
  s = s.slice(0, i) + replacement + s.slice(j + endMarker.length);
}

// 1. Metadata & Build 21 stylesheet.
patch('content="20-real"', 'content="21-real"');
patch('</head>', '<style>\n' + read('src/f2.css') + '\n</style>\n</head>');

// 2. Loadout fields (caps, ammoType, crippled, clockMin, xpEarned, levelUps, traits, drops, cacheBag, merchants) + goods metadata & 10mm AP.
patch("pistol:{name:'10mm pistol',kind:'Small Guns',verb:'SHOOT',description:'8–14 damage. Range 25. Press D for aimed fire or reload. R reloads directly.'},",
  "pistol:{name:'10mm pistol',kind:'Small Guns',verb:'SHOOT',weight:3,value:250,minST:3,description:'Colt 6520 10mm autoloader. Dmg 8–14, Rng 25, Min ST 3. Press D for aimed fire or reload. R reloads directly.'},");
patch("ammo:{name:'10mm rounds',kind:'Ammo',equippable:false,description:'Drag onto the pistol to refill its 12-round magazine.'},",
  "ammo:{name:'10mm JHP rounds',kind:'Ammo',weight:0,value:3,equippable:false,description:'Jacketed hollow-point 10mm rounds (+25% target DR mod, higher flesh damage). Drag onto pistol to load.'},\n" +
  "  ammoAP:{name:'10mm AP rounds',kind:'Ammo',weight:0,value:5,equippable:false,description:'Armor-piercing 10mm rounds (−25% target DR mod, −1 DT). Drag onto pistol to swap ammo.'},");
patch("power: {name:'T-51b power armor',kind:'Armor',skin:'T51b',ac:25,dt:12,dr:40,st:3,equippable:false,",
  "power: {name:'T-51b power armor',kind:'Armor',skin:'T51b',weight:85,value:4500,ac:25,dt:12,dr:40,st:3,equippable:false,");
patch("leather: {name:'Leather armor Mk I',kind:'Armor',skin:'Leather',ac:15,dt:2,dr:25,st:0,equippable:false,",
  "leather: {name:'Leather armor Mk I',kind:'Armor',skin:'Leather',weight:8,value:700,ac:15,dt:2,dr:25,st:0,equippable:false,");
patch("jacket: {name:'Leather jacket',kind:'Armor',skin:'Jacket',ac:8,dt:0,dr:20,st:0,equippable:false,",
  "jacket: {name:'Leather jacket',kind:'Armor',skin:'Jacket',weight:5,value:250,ac:8,dt:0,dr:20,st:0,equippable:false,");
patch("combat: {name:'Combat armor',kind:'Armor',skin:'Combat',ac:20,dt:5,dr:40,st:0,equippable:false,",
  "combat: {name:'Combat armor',kind:'Armor',skin:'Combat',weight:20,value:2500,ac:20,dt:5,dr:40,st:0,equippable:false,");

patch('active:0,rounds:12,gunMode:0,',
  "active:0,rounds:12,ammoType:'ammo',gunMode:0,caps:150,crippled:null,clockMin:360,xpEarned:0,levelUps:0,foeXP:false,traits:[],drops:[],cacheBag:null,merchants:null,");

patch("const weights16={metal:goods.metal.weight,pistol:3,ammo:0,",
  "const weights16={metal:goods.metal.weight,pistol:3,ammo:0,ammoAP:0,");
patch("if(id==='ammo')return '<span class=\"lootArt ammo18\" aria-hidden=\"true\"><i></i><i></i><i></i><i></i><i></i></span>';",
  "if(id==='ammo')return '<span class=\"lootArt ammo18\" aria-hidden=\"true\"><i></i><i></i><i></i><i></i><i></i></span>';\n" +
  " if(id==='ammoAP')return '<span class=\"lootArt ammo18 ammoAP21\" aria-hidden=\"true\"><i></i><i></i><i></i><i></i><i></i></span>';");

// 3. 10mm JHP / AP ammo loading, dry-fire click, Fast Shot trait support.
replaceRange('function load18(){', 'function reload18(){', `function load18(prefer){
 const curType=state.ammoType||'ammo';
 const want=prefer||((state.bag[curType]||0)>0?curType:((state.bag.ammo||0)>0?'ammo':((state.bag.ammoAP||0)>0?'ammoAP':curType)));
 if(want!==curType&&state.rounds>0){
  if(!(state.bag[want]>0))return false;
  state.bag[curType]=(state.bag[curType]||0)+state.rounds;
  state.rounds=0;
 }
 const n=Math.min(12-state.rounds,state.bag[want]||0);
 if(n<=0)return false;
 state.ammoType=want;
 state.rounds+=n;state.bag[want]-=n;return true;
}
function reload18(){`);

patch("if(!state.bag.ammo)return warn('No 10mm rounds left.');",
  "if(!(state.bag.ammo>0||state.bag.ammoAP>0))return warn('No 10mm rounds left.');");
patch("update('10mm pistol loaded. '+state.bag.ammo+' rounds in reserve.');",
  "update((AMMO21[state.ammoType||'ammo']?.short||'10mm')+' loaded. '+(state.bag[state.ammoType||'ammo']||0)+' rounds in reserve.');");

patch(`function mode18(){
 const aimed=state.gunMode===1,reload=state.gunMode===2;
 return {id:'pistol',name:reload?'Reload':aimed?'Aim':'Shoot',ap:reload?2:aimed?6:5,
  aimed,reload,minDamage:8,maxDamage:14,critical:0,range:range18()};
}`,`function mode18(){
 const fast=hasTrait21('fastShot');
 const aimed=!fast&&state.gunMode===1,reload=state.gunMode===2;
 const baseAP=fast?4:5;
 return {id:'pistol',name:reload?'Reload':aimed?'Aim':'Shoot',ap:reload?2:aimed?baseAP+1:baseAP,
  aimed,reload,minDamage:8,maxDamage:14,critical:0,range:range18()};
}`);

patch("if(!state.rounds)return warn('Empty. Press R to reload.');",
  "if(!state.rounds){audio.play('dryFire');return warn('Click — magazine empty. Press R to reload.');}");
patch("if(forceAim){state.gunMode=1;renderSlot()}",
  "if(forceAim&&!hasTrait21('fastShot')){state.gunMode=1;renderSlot()}");

patch("$('#itemname').textContent='10mm';",
  "$('#itemname').textContent=state.ammoType==='ammoAP'?'10mm AP':'10mm';");
patch("$('#slot').title=m.name+' · D cycles fire, aim and reload · R reloads · '+state.bag.ammo+' spare';",
  "$('#slot').title=m.name+' ('+(AMMO21[state.ammoType||'ammo']?.short||'10mm')+') · D cycles · R reloads · '+(state.bag[state.ammoType||'ammo']||0)+' spare';");

// 4. Authentic fallout2-ce Rules.chance (PE + distance + LOF + Min ST + full ranged aim penalty) & Rules.strike (firearm jam/misfire + ammo/traits).
replaceRange("  function chance(mode, part = 'body', profile = {}) {", "  function severity(rng, better) {",
`  function chance(mode, part = 'body', profile = {}) {
    if (mode?.id === 'pistol' && Object.hasOwn(penalty, part)) {
      return rangedChance21(mode, part, profile, penalty);
    }
    if (!['punch', 'kick'].includes(mode?.id) || !Object.hasOwn(penalty, part)) return 0;
    const armMod = state?.crippled === 'arm' ? -20 : 0;
    // The full location adjustment matters for criticals, only half for melee/unarmed contact.
    return clamp((profile.unarmed ?? 74) + foe.sizeBonus - foe.ac + armMod - penalty[part] / 2);
  }

  function severity(rng, better) {`);

patch("    const score = die(rng) + (better ? 20 : 0);",
  "    const score = die(rng) + (better ? 20 : 0) - (hasTrait21('heavyHanded') ? 30 : 0);");

patch(`      if (roll >= 96 && die(rng, 10) > (profile.luck ?? 5)) {
        const f = die(rng);
        if (f <= 35) return { hit: false, damage: 0, critical: false, fumble: 'slip' };
        if (f <= 75) return { hit: false, damage: 0, critical: false, fumble: 'turn' };
        return { hit: false, damage: 0, critical: false, fumble: 'self', selfDamage: 1 + Math.floor(rng() * 3) };
      }`,`      if (roll >= 96 && die(rng, 10) > (profile.luck ?? 5)) {
        const f = die(rng);
        if (mode.id === 'pistol') {
          // fallout2-ce combat.cc _cf_table row 2: DAM_LOSE_AMMO (jam) or DAM_LOSE_TURN (misfire)
          if (f <= 55) return { hit: false, damage: 0, critical: false, fumble: 'jam' };
          return { hit: false, damage: 0, critical: false, fumble: 'misfire' };
        }
        if (f <= 35) return { hit: false, damage: 0, critical: false, fumble: 'slip' };
        if (f <= 75) return { hit: false, damage: 0, critical: false, fumble: 'turn' };
        return { hit: false, damage: 0, critical: false, fumble: 'self', selfDamage: 1 + Math.floor(rng() * 3) };
      }`);

patch(`    const raw = mode.minDamage - 1 + die(rng, mode.maxDamage - mode.minDamage + 1);
    const dt = mode.penetrating || bypass ? Math.floor(foe.threshold / 5) : foe.threshold;
    const damage = Math.max(0, Math.floor(raw * multiplier) - dt);`,
  `    const raw = mode.minDamage - 1 + die(rng, mode.maxDamage - mode.minDamage + 1);
    const damage = applyAmmoAndTraitsDamage21(mode, Math.floor(raw * multiplier), foe.threshold, bypass, profile);`);

// 5. Combat depth: firearm jam/misfire, armor absorb clang, player crippled limbs, XP on kill, crippled-leg 2 AP move, Sneak Sequence bonus, Bloody Mess.
patch("const ambushed=detected===true&&(fSeq+(wasSneak?0:6)+die16(10)>pSeq+die16(10));",
  "const ambushed=detected===true&&(fSeq+6+die16(10)>pSeq+(wasSneak?6:0)+die16(10));");

patch("function moveCombat(path){\n  if(!inBattle()||!canManage()||!path.length||!spend(path.length))return;",
  "function moveCombat(path){\n  const cost=state.crippled==='leg'?path.length*2:path.length;\n  if(!inBattle()||!canManage()||!path.length||!spend(cost))return;");

patch(`  }else if(mine&&!hit.hit&&hit.fumble){
    audio.play('fumble');
    spawnFloat16(player,'FUMBLE!','fumble');
    if(hit.fumble==='slip')c.ap=Math.max(0,c.ap-2);
    else if(hit.fumble==='turn')c.ap=0;
    else if(hit.fumble==='self'){
      const selfDmg=Math.min(state.hp-1,hit.selfDamage||1);
      if(selfDmg>0){state.hp-=selfDmg;spawnFloat16(player,'−'+selfDmg,'fumble')}
    }
  }else if(!mine&&a.kind==='sting'&&hit.hit&&hit.damage>0){
    if(applyPoison16(hit.critical?4:2))extra+=' You feel poison coursing through your veins.';
  }`,`  }else if(mine&&!hit.hit&&hit.fumble){
    if(hit.fumble==='jam'){
      state.rounds=0;audio.play('jam');
      spawnFloat16(player,'JAMMED!','fumble');
    }else if(hit.fumble==='misfire'){
      c.ap=0;audio.play('jam');
      spawnFloat16(player,'MISFIRE!','fumble');
    }else{
      audio.play('fumble');
      spawnFloat16(player,'FUMBLE!','fumble');
      if(hit.fumble==='slip')c.ap=Math.max(0,c.ap-2);
      else if(hit.fumble==='turn')c.ap=0;
      else if(hit.fumble==='self'){
        const selfDmg=Math.min(state.hp-1,hit.selfDamage||1);
        if(selfDmg>0){state.hp-=selfDmg;spawnFloat16(player,'−'+selfDmg,'fumble')}
      }
    }
  }else if(!mine&&hit.hit){
    if(hit.damage===0){
      audio.play('armorClang');
      extra+=' Your armor absorbs the blow.';
    }else{
      if(a.kind==='sting'&&applyPoison16(hit.critical?4:2))extra+=' You feel poison coursing through your veins.';
      if(hit.critical&&hit.damage>=6&&!state.crippled&&Math.random()<.5){
        state.crippled=Math.random()<.5?'arm':'leg';
        spawnFloat16(player,'CRIPPLED!','fumble');
        extra+=' Your '+(state.crippled==='arm'?'right arm':'right leg')+' is crippled!';
        renderStatus16();
      }
    }
  }
  if(mine&&hit.hit&&f.hp===0){
    if(hasTrait21('bloodyMess'))extra+=' Chitin and ichor burst across the cracked concrete!';
    if(!state.foeXP){state.foeXP=true;awardXP21(110,'defeating the radscorpion');}
  }else if(mine&&hit.critical&&hit.damage>0&&hasTrait21('bloodyMess')){
    extra+=' The blow tears cleanly through its carapace!';
  }`);

patch("if (!hit.damage) return 'Radscorpion ' + verb + ' you for no damage.';",
  "if (!hit.damage) return 'Radscorpion ' + verb + ' you for no damage.' + extra;");
patch("if (hit.fumble === 'self') return 'You critically missed and hurt yourself for ' + hit.selfDamage + ' hit point' + (hit.selfDamage === 1 ? '' : 's') + '.';",
  "if (hit.fumble === 'jam') return 'Your 10mm pistol jams and dumps the remaining rounds from the magazine!';\n" +
  "      if (hit.fumble === 'misfire') return 'Your 10mm pistol misfires and you lose the rest of your turn.';\n" +
  "      if (hit.fumble === 'self') return 'You critically missed and hurt yourself for ' + hit.selfDamage + ' hit point' + (hit.selfDamage === 1 ? '' : 's') + '.';");

// 6. Sneak translucency (OBJECT_TRANS_GLASS) & HUD status pills (OVERLOADED, CRIPPLED, LEVEL UP) & 5-tier Examine.
patch("  }else castFrame(ctx,skin,row,pose,0,0,h);ctx.restore();",
  "  }else{if(hero&&state?.sneak)ctx.globalAlpha=.62;castFrame(ctx,skin,row,pose,0,0,h);}ctx.restore();");
patch("function paintWalker19(){\n const t=walker19;\n drawCast(t.skin,t.row,t.pose,t.x,t.feet,armorSize*t.scale);\n}",
  "function paintWalker19(){\n const t=walker19;\n drawCast(t.skin,t.row,t.pose,t.x,t.feet,armorSize*t.scale,false,'walker21');\n}");

patch(`  if (alwaysRun16) {
    pills.push('<button type="button" class="pill16 run" data-status="run" title="Always Run enabled · Click to toggle"><i></i>RUN</button>');
  }`,`  if (state.crippled) {
    pills.push('<button type="button" class="pill16 crippled21" data-status="crippled" title="Crippled ' + (state.crippled === 'arm' ? 'right arm (−20% accuracy)' : 'right leg (2 AP/hex, no running)') + '. Cure with Doctor or Nurse Ceniceros."><i></i>CRIPPLED</button>');
  }
  if (isOverloaded21()) {
    pills.push('<button type="button" class="pill16 over21" data-status="over" title="Overloaded (' + totalWeight21() + '/' + carryWeight21() + ' lb) · Cannot run. Barter or drop spare gear."><i></i>OVERLOADED</button>');
  }
  if ((state.levelUps || 0) > 0 && (state.profile?.skillPoints || 0) > 0) {
    pills.push('<button type="button" class="pill16 level21" data-status="level" title="Unspent skill points from Level Up · Click to open Character Sheet (C)"><i></i>LEVEL UP</button>');
  }
  if (alwaysRun16) {
    pills.push('<button type="button" class="pill16 run" data-status="run" title="Always Run enabled · Click to toggle"><i></i>RUN</button>');
  }`);

patch("else if (s === 'poison') skill16();",
  "else if (s === 'poison' || s === 'crippled') skill16();\n      else if (s === 'over') openInventory();\n      else if (s === 'level') character();");

replaceRange('function examineTarget16(id) {', 'function targetSkillAction16(id) {', `function examineTarget16(id) {
  startAudio(); hint(''); audio.play('tick');
  if (id === 'enemy') {
    const f = state.combat.foe;
    const cond = examineCondition21(f.hp, Rules.foeHP);
    if (!f.hp) { update('You see: Dead adult radscorpion. ' + (f.loot.tail ? 'Its venom tail is intact.' : 'Its tail has been removed.')); return; }
    const inj = [f.tail && 'crippled tail', f.claws && 'crippled claws', f.slow && 'crippled legs', f.blind && 'blinded', f.prone && 'knocked down'].filter(Boolean);
    update('You see: Adult Radscorpion. ' + cond + (inj.length ? ' Status: ' + inj.join(', ') + '.' : ''));
    return;
  }
  if (id === 'walker21') {
    update('You see: Dusty, a wasteland drifter from Redding. He is unhurt.');
    return;
  }
  if (id.startsWith('__drop:')) {
    const dr = state.drops?.[Number(id.slice(7))];
    if (dr && goods[dr.id]) update('You see: ' + goods[dr.id].name + (dr.qty > 1 ? ' ×' + dr.qty : '') + ' lying in the dust.');
    return;
  }
  const text = state.room ? targets[id].examine :
    id === 'cache' && state.searched ? 'Only an old bottle cap remains.' :
    id === 'pump' && state.primed ? 'The main pressure gauge is steady.' : targets[id].examine;
  update('You see: ' + (NAMES16[id] || targets[id]?.name || id) + '. ' + text);
}

function targetSkillAction16(id) {`);

// 7. Skilldex: Doctor cures crippled limbs + XP rewards across skills + Nurse Ceniceros & Ma Tibbett Barter.
patch("if (state.hp >= state.maxHP && !state.poison) { hide(); return update('No wounds or venom to treat.'); }",
  "if (state.hp >= state.maxHP && !state.poison && !state.crippled) { hide(); return update('No wounds, venom, or crippled limbs to treat.'); }");
patch("const r = skillRoll16('doctor', state.poison ? 15 : 0);",
  "const r = skillRoll16('doctor', (state.poison || state.crippled) ? 15 : 0);");
patch(`    const cured = state.poison > 0;
    state.poison = 0;
    const gain = Math.min(state.maxHP - state.hp, 6 + Math.floor(r.val / 10));
    state.hp += gain;
    audio.play('skillOk');
    spawnFloat16(player, cured ? 'CURED' : '+' + gain + ' HP', 'heal');
    update('Doctor (' + r.val + '%): ' + (cured ? 'Venom purged' + (gain ? ' and +' + gain + ' HP.' : '.') : 'You mend ' + gain + ' hit points.'));`,`    const cured = state.poison > 0, mended = !!state.crippled;
    state.poison = 0; state.crippled = null;
    const gain = Math.min(state.maxHP - state.hp, 6 + Math.floor(r.val / 10));
    state.hp += gain;
    audio.play('skillOk');
    spawnFloat16(player, (cured || mended) ? 'CURED' : '+' + gain + ' HP', 'heal');
    const parts = [cured && 'venom purged', mended && 'crippled limb splinted', gain && ('+' + gain + ' HP')].filter(Boolean).join(', ');
    update('Doctor (' + r.val + '%): ' + parts + '.');
    awardXP21(25);`);

patch("update('First Aid (' + r.val + '%): You heal ' + gain + ' hit points.');",
  "update('First Aid (' + r.val + '%): You heal ' + gain + ' hit points.');\n    awardXP21(25);");
patch("update('Repair (' + r.val + '%): You bleed the steam gland and prime the main pump safely.');",
  "update('Repair (' + r.val + '%): You bleed the steam gland and prime the main pump safely.');\n      awardXP21(50, 'priming the main pump');");
patch("update('Repair (' + r.val + '%): You balance the 2 and 4 bar valves. Both tanks ready.');",
  "update('Repair (' + r.val + '%): You balance the 2 and 4 bar valves. Both tanks ready.');\n      awardXP21(50, 'balancing the reserve tank');");
patch("update('Science (' + r.val + '%): You extract the rain-tank telemetry — regulator setpoint is 6 bar (2 + 4).');",
  "update('Science (' + r.val + '%): You extract the rain-tank telemetry — regulator setpoint is 6 bar (2 + 4).');\n      awardXP21(25);");
patch("update('Lockpick (' + r.val + '%): The brass tumblers click open without Ma Tibbett’s key.');",
  "update('Lockpick (' + r.val + '%): The brass tumblers click open without Ma Tibbett’s key.');\n    awardXP21(25, 'picking the brass lock');");

// Barter button on Ma Tibbett & Nurse Ceniceros (plus crippled limb clinic cure).
patch("['Why can’t we split the tank?',talkSplit],['Why let a stranger choose?',talkReason]]);",
  "['Barter for station supplies.',()=>openBarter21('keeper',talk)],['Why can’t we split the tank?',talkSplit],['Why let a stranger choose?',talkReason]]);");
patch("['Tell me about the rain tank.',talkSplit],['Who needs the water more?',talkReason],['Leave.',hide]]);",
  "['Barter for station supplies.',()=>openBarter21('keeper',talk)],['Tell me about the rain tank.',talkSplit],['Who needs the water more?',talkReason],['Leave.',hide]]);");
patch("if(state.poison>0)opts.push(['Ask Nurse Ceniceros to treat the scorpion venom.',()=>{state.poison=0;hide();audio.play('skillOk');spawnFloat16(player,'CURED','heal');update('Nurse Ceniceros administers clinic antivenom. Poison cured.')},'gold']);",
  "if(state.poison>0||state.crippled)opts.push(['Ask Nurse Ceniceros to treat your injuries.',()=>{state.poison=0;state.crippled=null;hide();audio.play('skillOk');spawnFloat16(player,'CURED','heal');update('Nurse Ceniceros treats your venom and splints any crippled limbs.');renderStatus16()},'gold']);\n" +
  "   opts.push(['Barter for medical supplies.',()=>openBarter21('clerk',()=>shiftTalk('clerk'))]);");

// 8. Inventory: red overweight readout, ammoAP drag/swap, Drop to ground, standardized Examine cards.
patch("  screen.innerHTML='<h3>Courier</h3><hr><div class=\"read16\">'+d.special.map(({code,value},i)=>\n   '<span>'+code+'</span><span>'+value+'</span><span class=\"'+(i>=2?'rating':'')+'\">'+values[i][0]+'</span><span class=\"num\">'+values[i][1]+'</span>').join('')+\n   '</div>'+hands+'<div class=\"weight16\">Total Wt '+weight()+'/'+d.derived.find(o=>o.id==='carryWeight').value+'</div>';",
  "  const _cw=carryWeight21(),_w=weight();\n  screen.innerHTML='<h3>Courier</h3><hr><div class=\"read16\">'+d.special.map(({code,value},i)=>\n   '<span>'+code+'</span><span>'+value+'</span><span class=\"'+(i>=2?'rating':'')+'\">'+values[i][0]+'</span><span class=\"num\">'+values[i][1]+'</span>').join('')+\n   '</div>'+hands+'<div class=\"weight16'+(_w>_cw?' over21':'')+'\">Total Wt '+_w+'/'+_cw+'</div>';");

patch(`  if(id==='pistol')return [action(state.rounds?'Unload':'Load',()=>{
    if(state.rounds){state.bag.ammo+=state.rounds;state.rounds=0}
    else if(!load18())return audio.play('denied');
    commit('pickup');
  })];
  if(item.verb&&id!=='tail'&&!inBattle())return [action(item.verb,()=>exitPack(()=>useItem(id)))];
  return [];`,`  const list=[];
  if(item.heal)list.push(action('Use on self',()=>self(src)));
  else if(id==='pistol')list.push(action(state.rounds?'Unload':'Load',()=>{
    if(state.rounds){const k=state.ammoType||'ammo';state.bag[k]=(state.bag[k]||0)+state.rounds;state.rounds=0}
    else if(!load18())return audio.play('denied');
    commit('pickup');
  }));
  else if(item.verb&&id!=='tail'&&!inBattle())list.push(action(item.verb,()=>exitPack(()=>useItem(id))));
  if(!state.room&&src.dataset.bin!=='armor'&&id!=='key'&&id!=='tag'){
    const fromSlot=src.dataset.bin==='pack'?-1:Number(src.dataset.bin);
    list.push(action('Drop',()=>{if(dropItem21(id,1,fromSlot))commit('drop')}));
  }
  return list;`);
patch("  if(item.heal)return [action('Use on self',()=>self(src))];\n  const list=[];", "  const list=[];");

patch("if(src.dataset.loot==='ammo'&&tgt.dataset.loot==='pistol')return true;",
  "if((src.dataset.loot==='ammo'||src.dataset.loot==='ammoAP')&&tgt.dataset.loot==='pistol')return true;");
patch("if(id==='ammo'&&tgt.dataset.loot==='pistol'){if(load18())commit('pickup');else audio.play('denied');return}",
  "if((id==='ammo'||id==='ammoAP')&&tgt.dataset.loot==='pistol'){if(load18(id))commit('pickup');else audio.play('denied');return}");

patch("if(id==='pistol')screen.lastChild.innerHTML=stat('10mm',state.rounds+'/12')+stat('In pack',state.bag.ammo);",
  "if(id==='pistol')screen.lastChild.innerHTML=stat(AMMO21[state.ammoType||'ammo']?.short||'10mm',state.rounds+'/12')+stat('Min ST','3')+stat('Value','250');");
patch("if(id==='ammo')screen.lastChild.innerHTML=stat('In pistol',state.rounds+'/12');",
  "if(id==='ammo'||id==='ammoAP')screen.lastChild.innerHTML=stat('In pistol',state.rounds+'/12 ('+(AMMO21[state.ammoType||'ammo']?.short||'10mm')+')');");

// 9. CharacterStats: fix stale skill descriptions, Small Frame carry weight, live XP + Character Sheet conditions & Traits button.
patch("['sneak', 'Sneak', 5, 3, ['AG'], 'Moving quietly and keeping out of sight. The yard still uses a fixed detection distance.'],",
  "['sneak', 'Sneak', 5, 3, ['AG'], 'Moving quietly and keeping out of sight. Press X to enter Sneak and shrink radscorpion detection range.'],");
patch("['lockpick', 'Lockpick', 10, 1, ['PE','AG'], 'A talent for stubborn locks. The station pump still needs the keeper’s key.'],",
  "['lockpick', 'Lockpick', 10, 1, ['PE','AG'], 'A talent for stubborn locks. Pick the brass lock on the pump doors and handwheel via Skilldex or hold-click.'],");
patch("['repair', 'Repair', 0, 3, ['IN'], 'Practical knowledge of broken machinery. A wrench still protects your hands at the pump.'],",
  "['repair', 'Repair', 0, 3, ['IN'], 'Practical knowledge of broken machinery. Bleed the steam gland and balance the 6-bar reserve regulator via Skilldex.'],");
patch("['carryWeight', 'Carry Weight', 25 * (p.strength + 1), 'Carrying capacity in pounds. This trip has no encumbrance penalty.'],",
  "['carryWeight', 'Carry Weight', 25 + (hasTrait21('smallFrame', p) ? 15 : 25) * p.strength, 'Carrying capacity in pounds. Exceeding it marks you Overloaded and prevents running.'],");
patch("['poisonResistance', 'Poison Res.', 5 * p.endurance + '%', 'Natural poison resistance. The station encounter tracks damage without a poison meter.'],",
  "['poisonResistance', 'Poison Res.', 5 * p.endurance + '%', 'Natural resistance against radscorpion venom. Cure active poison with Doctor, Super Stimpak, or Nurse Ceniceros.'],");
patch("['sequence', 'Sequence', 2 * p.perception, 'Initiative in a group encounter. The courier takes the first turn in the yard.'],",
  "['sequence', 'Sequence', 2 * p.perception, 'Initiative rating (2 × PE). Determines who acts first during ambush combat encounters.'],");
patch("['healingRate', 'Healing Rate', Math.max(1, Math.floor(p.endurance / 3)), 'Natural recovery while resting. The courier relies on supplies during this shift.'],",
  "['healingRate', 'Healing Rate', Math.max(1, Math.floor(p.endurance / 3)), 'Hit points recovered per 3 hours rested via the Pip-Boy 2000 alarm clock (L / PIP).'],");
patch("get xp() { return xp(); }", "get xp() { return xp() + (state.xpEarned || 0); }");

patch("[['Traits','None'],['Perks','None']",
  "[['Traits',...(state.traits?.length?state.traits.map(id=>TRAITS21.find(t=>t.id===id)?.name||id):['None'])],['Perks','None']");
patch("conditions.map((s,i)=>button('condition'+i,s,'dim')).join('')",
  "conditions.map((s,i)=>{const active=(i===0&&state.poison>0)||(i===3&&state.crippled==='arm')||(i===5&&state.crippled==='leg');return button('condition'+i,s,active?'cr-cond active21':'dim')}).join('')");
patch("['Print','Done','Cancel']", "['Traits','Print','Done','Cancel']");
patch("if(a.verb==='Print')return print();", "if(a.verb==='Traits')return openTraits21(record);\n      if(a.verb==='Print')return print();");

// 10. Pip-Boy 2000 (log), Supply Drums Split Loot (inspectCache), Options Save/Load/Help + cleaned copy, Ambient audio.
replaceRange('function log(){', 'function syncTrack(){',
`function log(){openPipBoy21('status')}
function syncTrack(){`);

patch("function inspectCache(){\n audio.play('lootOpen');if(state.searched)return show('Southeast yard','Empty drums','Nothing left but a bottle cap.',[['Leave.',hide]]);",
  "function inspectCache(){return openCacheLoot21()}\nfunction _legacyCacheUnused(){if(state.searched)return show('Southeast yard','Empty drums','Nothing left but a bottle cap.',[['Leave.',hide]]);");

replaceRange('function menu(){', "['Restart.',restart,'gold'],['Cancel.',menu]],'','',menu)]],",
`function menu(){
  show('Last Draw   /   Pump Station 07','Field menu','',[
    ['Resume.',hide,'gold'],
    ['Save game.',()=>openSaveLoad21('save',menu)],
    ['Load game.',()=>openSaveLoad21('load',menu)],
    ['Character sheet.',()=>character(menu)],
    [alwaysRun16?'Always Run · On':'Always Run · Off',()=>{alwaysRun16=!alwaysRun16;renderStatus16();menu()}],
    [wantSound?'Mute audio.':'Enable audio.',()=>{toggleSound();menu()}],
    ['Music tracks.',()=>musicBank16.openMusic(audio,menu)],
    ['Sound effects.',()=>audio.openEffects(menu)],
    ['Controls help (F1).',()=>{hide();toggleHelp21(true)}],
    ['Restart shift.',()=>show('Last Draw','Restart shift?','This clears the current trip. Discovered endings stay on this device.',[['Restart.',restart,'gold'],['Cancel.',menu]],'','',menu)]],`);

replaceRange("'<p>Right-click yard to cycle Move / Command / Attack cursors.", "Each unused AP adds 1 AC for the enemy turn.</p>'+",
  "'<p>Right-click yard to cycle Move / Command / Attack cursors. Hold on targets for the Action Bar. Double-click or Shift to run (blocked if Overloaded). Drag in INV to equip or swap 10mm JHP / AP rounds. Barter with Ma Tibbett or Nurse Ceniceros.</p>'+");
patch("L · Log &nbsp; M · Sound</div>", "L · Pip-Boy &nbsp; F6/F7 · Save/Load &nbsp; F1 · Help &nbsp; M · Sound</div>");

// 11. Interactive Peasant (Dusty) & Ground Drops in locate(), go(), arrive(), openYardMenu16(), wireYardControls16().
patch("  if(!state.room&&e.target.closest('#enemy'))return {id:'enemy'};",
  "  if(!state.room&&e.target.closest('#enemy'))return {id:'enemy'};\n" +
  "  if(!inBattle()&&!state.room){const _di=hitDrop21(x,y);if(_di>=0)return {id:'__drop:'+_di};}");
patch("  const cell=state.room?indoors(x,y):nearest(x,y);",
  "  if(!inBattle()&&!state.room&&hitWalker21(x,y))return {id:'walker21'};\n  const cell=state.room?indoors(x,y):nearest(x,y);");

patch("function go(id){\n  if(motion20||gate18||(id==='dose'&&state.tookDose))return;",
  "function go(id){\n  if(motion20||gate18||(id==='dose'&&state.tookDose))return;\n" +
  "  if(id==='walker21')return talkWalker21();\n" +
  "  if(id.startsWith('__drop:'))return pickupDrop21(Number(id.slice(7)));");

patch("  if(plan){\n    const t=targets[plan];",
  "  if(typeof plan==='string'&&plan.startsWith('__drop:')){\n    const idx=Number(plan.slice(7));plan=null;pickupDrop21(idx);return;\n  }\n  if(plan){\n    const t=targets[plan];");

patch("  const isNPC = ['keeper', 'cook', 'fitter', 'clerk'].includes(id);",
  "  const isNPC = ['keeper', 'cook', 'fitter', 'clerk', 'walker21'].includes(id);");
patch("  const title = NAMES16[id] || targets[id]?.name || targets[id]?.label || id;",
  "  const title = id === 'walker21' ? 'Dusty' : id.startsWith('__drop:') ? (goods[state.drops?.[Number(id.slice(7))]?.id]?.name || 'Dropped item') : (NAMES16[id] || targets[id]?.name || targets[id]?.label || id);");
patch("  } else {\n    acts.push({ icon: 'use', label: id === 'dose' ? 'Pick up' : id === 'hatch' ? 'Open' : 'Use', fn: () => go(id) });\n  }",
  "  } else {\n    acts.push({ icon: 'use', label: (id === 'dose' || id.startsWith('__drop:')) ? 'Pick up' : id === 'hatch' ? 'Open' : 'Use', fn: () => go(id) });\n  }");
patch("  if (['cook', 'fitter', 'clerk'].includes(id) && !inBattle()) {\n    acts.push({ icon: 'push', label: 'Push', fn: () => pushWorker16(id) });\n  }",
  "  if (['cook', 'fitter', 'clerk'].includes(id) && !inBattle()) {\n    acts.push({ icon: 'push', label: 'Push', fn: () => pushWorker16(id) });\n  } else if (id === 'walker21' && !inBattle()) {\n    acts.push({ icon: 'push', label: 'Push', fn: () => pushWalker21() });\n  }");

patch("    const wantRun = !!(dbl || e.shiftKey || down.shift || alwaysRun16);",
  "    const rawRun = !!(dbl || e.shiftKey || down.shift || alwaysRun16);\n" +
  "    const wantRun = rawRun && !isOverloaded21() && state.crippled !== 'leg';");

patch("      badge.textContent = hit.id === 'enemy' ? (hasHostile() ? 'EXAMINE' : 'LOOT') :\n        ['keeper', 'cook', 'fitter', 'clerk'].includes(hit.id) ? 'TALK' : 'USE';",
  "      badge.textContent = hit.id === 'enemy' ? (hasHostile() ? 'EXAMINE' : 'LOOT') :\n        ['keeper', 'cook', 'fitter', 'clerk', 'walker21'].includes(hit.id) ? 'TALK' : hit.id.startsWith('__drop:') ? 'PICK UP' : 'USE';");

patch("line.textContent=id==='enemy'?targetStatus():targets[id].label;",
  "line.textContent=id==='enemy'?targetStatus():id==='walker21'?'Talk to Dusty':id.startsWith('__drop:')?('Pick up '+(goods[state.drops?.[Number(id.slice(7))]?.id]?.name||'item')):targets[id].label;");

// 12. Reset hooks, ambient audio sync, and inject src/f2.js.
patch("$('#enemy').style.display=room?'none':'';syncDose20();",
  "$('#enemy').style.display=room?'none':'';syncDose20();renderDrops21();syncSky21();Ambient21.sync();");
patch("function syncAudio(b){\n  wantSound=b;$('#sound').setAttribute('aria-pressed',b);\n  $('#sound use').setAttribute('href',b?'#i-volume':'#i-mute');syncTrack();\n}",
  "function syncAudio(b){\n  wantSound=b;$('#sound').setAttribute('aria-pressed',b);\n  $('#sound use').setAttribute('href',b?'#i-volume':'#i-mute');syncTrack();Ambient21.sync();\n}");
patch("      if (typeof syncMusicZone16 === \"function\") syncMusicZone16();",
  "      if (typeof syncMusicZone16 === \"function\") syncMusicZone16();\n      if (typeof Ambient21 === \"object\") Ambient21.sync();");

// Idle barks for Dusty too!
patch("    [npc, state.primed ? 'Terminal’s waiting on you.' : 'One tank left.'],",
  "    [npc, state.primed ? 'Terminal’s waiting on you.' : 'One tank left.'],\n    ...(typeof walker19 === 'object' ? [[walker19, 'Long dry walk from Redding…']] : []),");

patch("wireYardControls16();\nboot().catch(e=>startupProblem(e));",
  read('src/f2.js') + "\nwireYardControls16();\nboot().catch(e=>startupProblem(e));");

// Rehydrate asset lines & write output.
const out = s.replace(/@@ASSET(\d+)@@/g, (_, idx) => lines[Number(idx)]);
fs.writeFileSync('Last_Draw_21.html', out);
const digest = sha(out);
fs.writeFileSync('Last_Draw_21.html.sha256', digest + '  Last_Draw_21.html\n');
console.log('Last_Draw_21.html', Buffer.byteLength(out), digest);
