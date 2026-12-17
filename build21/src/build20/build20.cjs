'use strict';
// Build 20: Ports the Fallout 2 CE Remaster (mechanical HUD, 3-mode cursors, Action Drop-Down Bar,
// double-click run, Sequence initiative, critical fumbles, knockback/prone, radscorpion poison,
// real Skilldex rolls, and Fallout 2 SFX/Music auto-mapper) onto Build 19 (10mm pistol, Metal Armor,
// Silver T-51b, and Male Peasant civilian).
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8');
const sha=v=>crypto.createHash('sha256').update(v).digest('hex');

const base=read('../lastdraw-19/Last_Draw_19.html');
assert.equal(sha(base),'a47cf801ea58531db1d8fa14cf84935a32c67f4d22b42bd076dd2c89670b7bcf','Unexpected Last_Draw_19.html hash');

const lines=base.split('\n');
let s=lines.map((l,i)=>l.length>100000?'@@ASSET'+i+'@@':l).join('\n');

function patch(a,b){
  const i=s.indexOf(a);
  assert(i!==-1&&s.indexOf(a,i+1)===-1,'Missing or ambiguous anchor: '+a.slice(0,90));
  s=s.slice(0,i)+b+s.slice(i+a.length);
}
function replaceRange(startMarker,endMarker,replacement){
  const i=s.indexOf(startMarker);
  assert(i!==-1,'Missing startMarker: '+startMarker.slice(0,80));
  const j=s.indexOf(endMarker,i);
  assert(j!==-1,'Missing endMarker: '+endMarker.slice(0,80));
  s=s.slice(0,i)+replacement+s.slice(j+endMarker.length);
}

// 1. Metadata, CE stylesheet, and HUD status pills container.
patch('content="19-real"','content="20-real"');
patch('</head>','<style>\n'+read('src/ce.css')+'\n</style>\n</head>');
patch('<footer id="deck" class="hud16" aria-label="Pump Station 07 interface">',
  '<footer id="deck" class="hud16" aria-label="Pump Station 07 interface">\n <div id="status16" aria-live="polite" aria-label="Status effects"></div>');

// 2. Music gain hook + zone music sync on audio resume.
patch('level.gain.value = .18;','level.gain.value = .18; this._baseMusicGain = level;');
patch(`      if (window.LAST_DRAW_MUSIC && !this.triedMusic) {
        this.triedMusic = true;
        this._startMusic(window.LAST_DRAW_MUSIC);
      }`,`      if (window.LAST_DRAW_MUSIC && !this.triedMusic) {
        this.triedMusic = true;
        this._startMusic(window.LAST_DRAW_MUSIC);
      }
      if (typeof syncMusicZone16 === "function") syncMusicZone16();`);

// 3. Loadout fields (poison, sneak, skill uses, lockpick, persuasion) + Super Stimpak antivenom.
patch('hands:[null,null],reserved:[0,0]',
  'hands:[null,null],reserved:[0,0],poison:0,sneak:false,firstAidUses:3,doctorUses:2,picked:false,persuaded:false');
patch("if(s.hp>=s.maxHP)return 'Already at full health.';",
  "const antivenom=id==='super'&&s.poison>0;if(s.hp>=s.maxHP&&!antivenom)return 'Already at full health.';");
patch('  deduct16(s,id,slot);s.bag[id]--;',
  '  deduct16(s,id,slot);s.bag[id]--;if(antivenom)s.poison=Math.max(0,s.poison-4);');
patch("return item.name+' · +'+gain+' HP.';",
  "return item.name+' · '+(gain?'+'+gain+' HP':'')+(antivenom?(gain?' · ':'')+(s.poison?'Venom eased':'Venom purged'):'')+'.';");

// 4. Unarmed/pistol critical failure table on terrible misses (roll >= 96 + failed Luck check).
patch(`    const margin = accuracy - die(rng);
    if (margin < 0) return miss();`,`    const roll = die(rng);
    const margin = accuracy - roll;
    if (margin < 0) {
      if (roll >= 96 && die(rng, 10) > (profile.luck ?? 5)) {
        const f = die(rng);
        if (f <= 35) return { hit: false, damage: 0, critical: false, fumble: 'slip' };
        if (f <= 75) return { hit: false, damage: 0, critical: false, fumble: 'turn' };
        return { hit: false, damage: 0, critical: false, fumble: 'self', selfDamage: 1 + Math.floor(rng() * 3) };
      }
      return miss();
    }`);

// 5. Build 18 roll18() plays subtle reel tick + syncs meterPrev16.ac cleanly on completion.
patch(`  for(let i=0;i<3;i++)if(meter.children[i].textContent!==digits[i])meter.children[i].textContent=digits[i];
  meter.setAttribute('aria-label','Armor class '+g.value);`,`  let changed=false;
  for(let i=0;i<3;i++)if(meter.children[i].textContent!==digits[i]){meter.children[i].textContent=digits[i];changed=true;}
  meter.setAttribute('aria-label','Armor class '+g.value);
  meterPrev16.ac=digits;
  if(changed)audio.play('reel');`);

// 6. Cursor sync, Sneak aggro radius, Sequence ambush initiative, combat shutter close SFX + music zone sync.
replaceRange('function syncAttackMode(){',`function toggleAttackMode(){
  if(!inBattle()||!canManage()||modal.open||!hasHostile()||!(unarmed(handAction(state))||armed18()))return;
  state.combat.attackMode=!state.combat.attackMode;
  syncAttackMode();audio.play('tick');
}`,`function syncAttackMode(){
  const enabled=inBattle()&&state.combat.attackMode&&hasHostile()&&canManage()&&hasWeaponOrFist20();
  field.classList.toggle('attack-mode',enabled);
  if(inBattle()&&!enabled&&yardMode16==='attack')yardMode16='move';
  field.classList.toggle('hex-mode',yardMode16==='move');
  field.classList.toggle('cmd-mode',yardMode16==='command');
  if(inBattle())field.style.cursor='';
}
function toggleAttackMode(){
  if(!inBattle()||!canManage()||modal.open||!hasHostile()||!hasWeaponOrFist20())return;
  cycleYardMode16();
}`);

patch('if(!path.length||path.length>5)return false;','if(!path.length||path.length>sneakRange16())return false;');
patch('player.moving=false;player.step=-1;player.phase=0;','player.moving=false;player.running=false;player.step=-1;player.phase=0;');

replaceRange('function startCombat(detected=false){',`function leaveBattle(line){
  const c=state.combat;
  Object.assign(c,{active:false,action:null,queue:null,turn:'free',ap:0,guard:0,checkpoint:null,attackMode:false});
  hint('');positionFoe();update(line);
}`,`function startCombat(detected=false){
  if(state.room)return warn('No threats in the pump house.');
  if(!canManage()||modal.open)return false;
  const c=state.combat;
  if(!hasHostile())return warn('The yard is clear.');
  if(c.active)return true;
  startAudio();hint('');pointer=null;closeYardMenu16();
  const wasSneak=!!state.sneak;
  state.sneak=false;
  c.checkpoint={rounds:state.rounds,gunMode:state.gunMode,armor:state.armor,hp:state.hp,poison:state.poison||0,
    firstAidUses:state.firstAidUses??3,doctorUses:state.doctorUses??2,
    bag:{...state.bag},hands:state.hands.slice(),reserved:state.reserved.slice(),active:state.active,
    here:player.cell,dir:player.dir,row:player.row,foe:{...c.foe,loot:{...c.foe.loot}},modes:c.modes.slice(),history:state.history.length};
  const pSeq=playerSequence16(),fSeq=4;
  const ambushed=detected===true&&(fSeq+(wasSneak?0:6)+die16(10)>pSeq+die16(10));
  if(ambushed){
    Object.assign(c,{active:true,round:1,turn:'enemy',guard:0,ap:0,enemyAP:8,attacks:0,attackMode:false});
    setYardMode16('move',true);
    frameDuel();positionFoe();audio.play('engage');syncMusicZone16();
    nextAction('wait',.34);
    update('Radscorpion ambushes you! (Sequence '+fSeq+' vs '+pSeq+').');
    return true;
  }
  Object.assign(c,{active:true,round:1,turn:'player',guard:0,ap:Rules.maxAP,attackMode:hasWeaponOrFist20()});
  setYardMode16(c.attackMode?'attack':'move',true);
  frameDuel();positionFoe();audio.play('engage');syncMusicZone16();
  update(detected===true?'Radscorpion spots you, but you beat it to the draw (Sequence '+pSeq+' vs '+fSeq+'). Your turn.':'Combat started (Sequence '+pSeq+' vs '+fSeq+'). Your turn.');
  return true;
}
function endCombat(){
  if(!inBattle()||!canManage()||modal.open)return false;
  if(hasHostile())return warn('The radscorpion is still hostile.');
  leaveBattle('The yard falls quiet.');
  return true;
}
function leaveBattle(line){
  const c=state.combat;
  const wasActive=c.active;
  Object.assign(c,{active:false,action:null,queue:null,turn:'free',ap:0,guard:0,checkpoint:null,attackMode:false});
  setYardMode16('move',true);previewAP16(0);
  if(wasActive){audio.play('shutterClose');syncMusicZone16();}
  hint('');positionFoe();update(line);
}`);

patch('cancel18();state.rounds=k.rounds;state.gunMode=k.gunMode;state.hp=k.hp;',
  'cancel18();state.rounds=k.rounds;state.gunMode=k.gunMode;state.hp=k.hp;state.poison=k.poison||0;state.firstAidUses=k.firstAidUses??3;state.doctorUses=k.doctorUses??2;state.sneak=false;');

// 7. Reactive AI (prone stand-up, appendage awareness, low-HP retreat) + player poison tick at turn start.
replaceRange('function enemyAction(){',`  audio.play('ready');update('Your turn. Round '+c.round+'.');
}`,`function enemyAction(){
  const c=state.combat,f=c.foe;
  if(f.stun){f.stun=false;c.enemyAP=0;update('Radscorpion is stunned and cannot act.')}
  if(f.prone&&c.enemyAP>=2){
    c.enemyAP-=2;
    nextAction('stand',.30);
    audio.play('scuttle');
    update('Radscorpion struggles back to its feet.');
    return;
  }
  if(f.prone)c.enemyAP=0;
  if(!f.cell.near.includes(player.cell)){
    const path=closePath(f.cell,player.cell);
    const stepCost=f.slow?2:1;
    if(c.enemyAP>=stepCost&&path?.length){
      c.enemyAP-=stepCost;
      nextAction('scuttle',.25,{from:f.cell,to:path[0]});
      audio.play('scuttle');return;
    }
  }else if(f.hp<=8&&(f.tail||f.claws||f.slow||f.blind)&&!f.retreated&&c.enemyAP>=2&&c.attacks>0){
    const away=pushCell16(player.cell,f.cell,1);
    if(away.moved){
      f.retreated=true;c.enemyAP-=f.slow?2:1;
      nextAction('scuttle',.25,{from:f.cell,to:away.cell});
      audio.play('scuttle');spawnFloat16(f,'RETREAT','bark');update('Radscorpion skitters back defensively.');return;
    }
  }else if(c.enemyAP>=3&&c.attacks<2){
    let kind=(c.attacks===0)===(c.round%2===0)&&c.enemyAP>=4?'sting':'claw';
    if(f.tail&&!f.claws)kind='claw';
    else if(f.claws&&!f.tail&&c.enemyAP>=4)kind='sting';
    c.attacks++;c.enemyAP-=kind==='claw'?3:4;
    const pending=rollCounter(kind),wind=kind==='claw'?.125:.165;
    const look=player.dir>0?1+player.row:4-player.row;
    const reaction=counterReaction(pending.hit,look,strikeView());
    nextAction(kind,wind+.40,{wind,contact:false,pending,reaction});
    audio.play(kind);return;
  }
  c.action=null;c.guard=0;c.ap=Rules.maxAP;c.turn='player';c.round++;
  audio.play('ready');update('Your turn. Round '+c.round+'.');
  if(state.poison>0)tickPoison16(true);
}`);

// 8. makeImpact + battleTick: preserve 10mm pistol ammo/audio/timing/muzzle bursts + add prose log,
//    fumbles, melee knockback/wall-slam/prone, radscorpion venom, and concurrent floats.
replaceRange('function makeImpact(a){',`  if(c.turn==='enemy')enemyAction();
  else if(!c.ap)endTurn();
  else renderSlot();
}`,`function makeImpact(a){
  const c=state.combat,f=c.foe,mine=unarmed(a.kind)||a.kind==='pistol';
  if(a.kind==='pistol'){state.rounds--;audio.play('pistol18')}
  const hit=a.pending||(mine?Rules.strike(a.mode,a.part,state.profile):rollCounter(a.kind));
  a.contact=true;a.result=hit;
  const target=mine?f:player;
  const hp=mine?f:state;
  hp.hp=Math.max(0,hp.hp-hit.damage);
  const effect=mine&&hit.effect&&!f[hit.effect]?hit.effect:'';
  if(effect)f[effect]=true;
  const cue=mine?(!hit.hit?'miss':hit.critical?'critical':'impact'):
    !hit.hit?'dodge':a.reaction==='hit1'?'recoil':'brace';
  audio.play(cue,a.kind);

  let extra='';
  if(unarmed(a.kind)&&hit.hit&&f.hp>0){
    const heavy=HEAVY_MODES16.has(a.mode.name);
    if(heavy||hit.critical||hit.damage>=10){
      const push=pushCell16(player.cell,f.cell,hit.critical&&heavy?2:1);
      if(push.moved>0){
        f.kb={fx:f.x,fy:f.y,tx:push.cell.x,ty:push.cell.y,t:0,span:.22};
        f.cell=push.cell;
        audio.play('knockback');
        spawnFloat16(f,'KNOCKBACK!','knockback');
        extra+=' It is knocked back '+push.moved+' hex'+(push.moved>1?'es':'')+'!';
      }else if(push.blocked){
        const wall=Math.min(f.hp,3);
        f.hp=Math.max(0,f.hp-wall);
        if(wall>0){
          audio.play('knockback');
          spawnFloat16(f,'WALL −'+wall,'knockback');
          extra+=' It slams into the concrete for '+wall+' extra hit point'+(wall===1?'':'s')+'!';
        }
      }
      if(hit.critical&&(heavy||hit.damage>=10)&&f.hp>0){
        f.prone=true;
        extra+=' It is knocked off its feet!';
      }
    }
  }else if(mine&&!hit.hit&&hit.fumble){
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
  }

  update(formatCombatLog16(mine,a,hit,effect,extra));
  const label=hit.hit?(hit.damage?'−'+hit.damage:'BLOCK'):'MISS';
  c.notice={text:label,age:0,who:target,critical:hit.critical};
  spawnFloat16(target,label,hit.critical?'crit':!hit.hit?'miss':mine?'info':'enemy');

  if(hit.hit&&!reduced){
    const dir=facing(),h=armorSize;
    const [reach,height]=a.kind==='kick'?kickContacts[playerSkin()][strikeView()].slice(2):(playerSkin()==='Vault'?vaultFists18:fists)[strikeView()];
    const px=a.kind==='pistol'?f.x+dir*duelOffset():mine?player.x+dir*(h*reach-duelOffset()):target.x+dir*(h*.16-duelOffset());
    const py=a.kind==='pistol'?f.y-h*.23:mine?player.y-h*height:target.y-h*.36;
    for(let i=0;i<(hit.critical?15:8);i++){
      const t=i*2.4,v=70+(i*137%170);
      c.bursts.push({x:px,y:py,
        t:0,vx:Math.cos(t)*v,vy:Math.sin(t)*v-55,light:!mine||i%3===0});
    }
  }
}
function battleTick(dt){
  const c=state.combat,f=c.foe;
  if(c.notice&&(c.notice.age+=dt)>.72)c.notice=null;
  c.bursts=c.bursts.filter(b=>(b.t+=dt)<.33);
  if(f.kb){
    f.kb.t+=dt;
    const u=Math.min(1,f.kb.t/f.kb.span),e=1-(1-u)*(1-u);
    f.x=f.kb.fx+(f.kb.tx-f.kb.fx)*e;f.y=f.kb.fy+(f.kb.ty-f.kb.fy)*e;
    positionFoe();
    if(f.kb.t>=f.kb.span){f.x=f.kb.tx;f.y=f.kb.ty;f.kb=null;positionFoe();frameDuel();}
  }
  if(!c.active||player.moving)return;
  if(c.queue){beginStrike();return}
  const a=c.action;
  if(!a){if(!c.ap&&c.turn==='player')endTurn();return}
  a.t+=dt;
  if(a.kind==='scuttle'){
    const u=Math.min(a.t/a.span,1);
    f.x=a.from.x*(1-u)+a.to.x*u;f.y=a.from.y*(1-u)+a.to.y*u;
    positionFoe();frameDuel();
  }
  if(unarmed(a.kind)&&!a.foley&&a.t>=a.wind-(a.kind==='kick'?.21:.145)){
    a.pending=Rules.strike(a.mode,a.part,state.profile);
    a.foley=true;audio.play(a.kind);
  }
  if(a.kind==="kick"&&!a.contact&&a.t>=7/16)a.t=a.wind;
  if(a.wind&&!a.contact&&a.t>=a.wind){
    if(a.kind==='pistol'||a.kind==='punch')a.t=a.wind;
    makeImpact(a);
  }
  if(a.t<a.span)return;
  if(a.kind==='scuttle'){f.cell=a.to;f.phase=((f.phase||0)+4)%8;positionFoe()}
  if(a.kind==='stand'){f.prone=false}
  if(a.kind==='fall'){
    audio.play('victory');leaveBattle('Radscorpion down. Search the remains.');return;
  }
  if(a.kind==='down'){
    c.turn='down';c.action=null;
    show('Courier   /   Defeated','You fell in the yard','Try the fight again with the supplies you carried into it.',
      [['Retry fight.',restoreDuel,'gold'],['Restart shift.',restart]],'','',restoreDuel);return;
  }
  if(f.hp<=0){nextAction('fall',.75);audio.play('death');return}
  if(state.hp<=0){nextAction('down',.67);audio.play('defeat');return}
  c.action=null;
  if(c.turn==='enemy')enemyAction();
  else if(!c.ap)endTurn();
  else renderSlot();
}`);

// 9. Scorpion prone pose, keeper actorId, paintCombat (preserving flash18!), paintRoute (blocked Red X + RUN), drawCast NPC hover outline.
patch("else if(a?.kind==='fall')i=a.t<.11?8:a.t<.29?10:11;",
  "else if(a?.kind==='fall')i=a.t<.11?8:a.t<.29?10:11;\n  else if(f.prone&&a?.kind!=='stand')i=10;");
patch("if(n)return drawCast('Enclave',player.y>y+86?(player.x<x?3:2):toward(player.x-x,player.y-y),0,x,y,h);",
  "if(n)return drawCast('Enclave',player.y>y+86?(player.x<x?3:2):toward(player.x-x,player.y-y),0,x,y,h,false,'keeper');");

replaceRange('function paintCombat(){',`  ctx.restore();
}

// Shared camera pivot.`, `function paintCombat(){
  flash18(state.combat.action);
  const c=state.combat;
  for(const b of c.bursts){
    const t=b.t,x=b.x+b.vx*t,y=b.y+b.vy*t+390*t*t;
    ctx.strokeStyle=b.light?'#ffd379':'#7b361b';ctx.lineWidth=2*(1-t/.34);
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-b.vx*.034,y-(b.vy+780*t)*.034);ctx.stroke();
  }
  paintFloats16();
}
function paintRoute(){
  const c=state.combat,f=c.foe;
  if(gridOn)(state.room?house:cells).forEach(cell=>drawHex(cell,'grid'));
  const active=c.active&&c.turn==='player'&&!c.action&&!player.moving;
  let path=route;
  if(!path.length&&active&&c.attackMode&&hasWeaponOrFist20())return;
  if(!path.length&&active&&tracked==='enemy')path=armed18()?[]:(closePath(player.cell,f.cell)||[]);
  else if(!path.length&&pointer&&(!c.active||active)&&yardMode16!=='command')path=(gridOn||active)?accessiblePath(player.cell,pointer):[pointer];
  if(!path.length){
    if(yardMode16==='move'&&!tracked&&!pointer&&worldMouse16&&field.classList.contains('pointing')&&(!c.active||active)){
      ctx.save();ctx.globalAlpha=.85;drawHex(worldMouse16,'active');
      ctx.font='bold 24px CRT';ctx.textAlign='center';ctx.fillStyle='#ff6a4d';ctx.lineWidth=4;ctx.strokeStyle=hexEdge;
      ctx.strokeText('×',worldMouse16.x,worldMouse16.y+8);ctx.fillText('×',worldMouse16.x,worldMouse16.y+8);ctx.restore();
    }
    return;
  }
  ctx.save();ctx.fillStyle=hexRed;ctx.strokeStyle=hexEdge;ctx.lineWidth=1.6;
  if(gridOn||active)for(const cell of path.slice(0,-1)){ctx.beginPath();ctx.arc(cell.x,cell.y,3.3,0,6.29);ctx.fill();ctx.stroke()}
  const end=path.at(-1),over=active&&path.length>c.ap;
  drawHex(end,route.length?'destination':'active');
  if(active){
    ctx.font='bold 24px CRT';ctx.textAlign='center';ctx.fillStyle=over?'#ff895c':'#dbffa9';ctx.lineWidth=4;
    ctx.strokeText(over?'×':path.length,end.x,end.y+8);ctx.fillText(over?'×':path.length,end.x,end.y+8);
  }else if(!route.length&&(shiftPeek16||alwaysRun16)){
    ctx.font='bold 16px Panel';ctx.textAlign='center';ctx.fillStyle='#ffe28a';ctx.lineWidth=3.5;ctx.strokeStyle='#181005';
    ctx.strokeText('RUN',end.x,end.y+6);ctx.fillText('RUN',end.x,end.y+6);
  }
  ctx.restore();
}

// Shared camera pivot.`);

patch('function drawCast(skin,row,pose,x,y,h,hero=false){',
  "function drawCast(skin,row,pose,x,y,h,hero=false,actorId=''){");
patch('  castFrame(ctx,skin,row,pose,0,0,h);ctx.restore();',`  if(!hero&&actorId&&!inBattle()&&(tracked===actorId&&yardMode16==='command'||shiftPeek16)){
    ctx.save();ctx.shadowColor=shiftPeek16?'#ffd557':'#86f552';ctx.shadowBlur=3;
    for(const [dx,dy] of [[-1.6,0],[1.6,0],[0,-1.6],[0,1.6]]){ctx.shadowOffsetX=dx;ctx.shadowOffsetY=dy;castFrame(ctx,skin,row,pose,0,0,h);}
    ctx.restore();
  }else castFrame(ctx,skin,row,pose,0,0,h);ctx.restore();`);

// 10. Zone music on crossDoor, running speed, unified Fallout 2 yard controls (replacing legacy handlers).
patch("audio.play('power');\n  update(room?","audio.play('power');syncMusicZone16();\n  update(room?");
patch('moving:false,phase:0,step:-1','moving:false,running:false,phase:0,step:-1');
patch('player.moving=false;player.step=-1;','player.moving=false;player.running=false;player.step=-1;');
replaceRange("field.addEventListener('pointerdown',e=>{if(!e.target.closest('button')&&e.button===0)swipe={x:e.clientX,pan,drag:false}});",
  "field.onpointerleave=()=>{swipe=null;pointer=null;hint('')};",
  `// Yard pointer and cursor controls are wired by wireYardControls16() in src/ce.js.
$('#enemy').onclick=()=>{if(!suppressEnemyClick16)go('enemy')};
$('#enemy').onfocus=()=>{if(ready&&$('#enemy').matches(':focus-visible'))hint('enemy',true)};
$('#enemy').onblur=()=>hint('');`);
patch('let budget=dt/.32;','let budget=dt/(player.running?.18:.32);');
patch('for(let j=0;j<7;j++)','for(let j=0;j<(player.running?11:7);j++)');

// 11. renderScene16 + frame (preserving pack18, gate18, walker19 + adding floats, actorId, poison tick).
patch('paintRoute();unit(player,0);return;','paintRoute();unit(player,0);paintFloats16();return;');
patch('crew.map(t=>({y:t.feet,draw:()=>drawCast(t.skin,t.row,t.pose,t.x,t.feet,armorSize*t.scale)}))',
  'crew.map(t=>({y:t.feet,draw:()=>drawCast(t.skin,t.row,t.pose,t.x,t.feet,armorSize*t.scale,false,t.id)}))');
patch('if(!player.moving&&!state.combat.action&&!crew.some(t=>t.pose)&&!walker19.pose&&ms-previous<38)',
  'if(!player.moving&&!state.combat.action&&!state.combat.foe.kb&&!floats16.length&&!crew.some(t=>t.pose)&&!walker19.pose&&ms-previous<38)');
patch(` advance(dt);if(!state.room){battleTick((state.combat.action?.kind==='kick'||state.combat.action?.reaction==='dodge')?Math.min(dt,1/16):dt);workShift(dt)}
 renderScene16(dt);`,` advance(dt);
 if(!state.room){battleTick((state.combat.action?.kind==='kick'||state.combat.action?.reaction==='dodge')?Math.min(dt,1/16):dt);workShift(dt)}
 tickFloats16(dt);
 if(!inBattle()&&state.poison>0){poisonClock16+=dt;if(poisonClock16>=14){poisonClock16=0;tickPoison16(false)}}else poisonClock16=0;
 renderScene16(dt);`);

// 12. Mechanical HUD renderVitals, lootOpen audio on drums, upgraded real 9-row Skilldex.
replaceRange('function renderVitals(){',` $('#peace').title=hasHostile()?'Still in combat · Hostile radscorpion':'End combat (Enter)';
}`,'function renderVitals(){renderVitalsCE16()}');
patch("if(state.searched)return show('Southeast yard'",
  "audio.play('lootOpen');if(state.searched)return show('Southeast yard'");

replaceRange('function skill16(){',`$('#skill16').onclick=skill16;`,`function skill16(){
 if(!canManage()||modal.open)return;
 startAudio();audio.play('ui');
 const ratings=CharacterStats.open(state).skills;
 const get=id=>ratings.find(t=>t.id===id);
 const apTag=inBattle()?' (4 AP)':'';
 const ops=[];
 if(!inBattle()){
  const stealthHex=Math.max(2,5-Math.floor(skillVal16('sneak')/25));
  ops.push(['sneak',(state.sneak?'Stand up (end Sneak)':'Enter Sneak (X) · '+stealthHex+' hexes'),()=>{hide();toggleSneak16()}]);
 }
 ops.push(['firstAid','Treat wounds ('+(state.firstAidUses??3)+' left)'+apTag,()=>useFirstAid16()]);
 ops.push(['doctor',(state.poison?'Cure poison & heal':'Field surgery')+' ('+(state.doctorUses??2)+' left)'+apTag,()=>useDoctor16()]);
 if(!inBattle()){
  if(!state.key&&!state.picked&&!state.room)ops.push(['lockpick','Pick brass lock on doors/wheel',()=>useLockpick16('hatch')]);
  if(!state.primed||(!state.reserve&&state.tag))ops.push(['repair',state.primed?'Auto-balance regulator (6 bar)':'Bleed & prime main pump',()=>useRepairOnPump16()]);
  ops.push(['science',state.tag?'Run station diagnostics':'Pull rain-tank telemetry',()=>useScienceOnConsole16()]);
  if(!state.room)ops.push(['speech','Speak with station keeper',()=>{hide();go('keeper')}]);
 }
 ops.push(['outdoorsman','Survey station & foe',()=>{
  hide();
  if(!state.room&&hasHostile())examineTarget16('enemy');
  automap16();
 }]);
 const extra=inBattle()?[['Open medical supplies (INV)'+apTag,()=>{hide();openInventory()}]]:[];
 show('Station skills','Skilldex','',ops.map(([id,label,fn])=>{
  const skill=get(id);
  return [skill.name+' '+skill.value+'% · '+label,fn];
 }).concat(extra,[['Done.',hide,'gold']]));
}
$('#skill16').onclick=skill16;`);

// 13. Deduplicate #reticle pointer listener (handled in wireYardControls16).
replaceRange(`field.addEventListener('pointermove',e=>{
  if(!ready||e.pointerType==='touch')return;
  const rect=field.getBoundingClientRect();`,
  "window.addEventListener('blur',clearSight);",
  "function clearSight(){field.classList.remove('pointing')}");

// 14. Clean restart, hide, Nurse antivenom, Ma Tibbett Speech, Lockpick/Repair/Science station hooks, Options menu.
replaceRange('function restart(){',`  hide();resetField();initCombat();update('Dry Lake and Mercy need water. One tank left.');update('Talk to Ma Tibbett by the doors.');
}`,`function restart(){
  cancel18();
  meterArmed16=false;meterPrev16={hp:'',ac:''};wasCombat16=false;clearTimeout(shutterTimer16);shutterTimer16=null;
  floats16=[];poisonClock16=0;closeYardMenu16();
  gridOn=false;field.classList.remove('mapping','shift-peek');$('#grid').setAttribute('aria-pressed',false);
  state={...newLoadout(),key:false,tag:false,primed:false,reserve:false,bars:0,history:[],ending:''};
  hide();resetField();initCombat();setYardMode16('move',true);syncMusicZone16();
  update('Dry Lake and Mercy need water. One tank left.');update('Talk to Ma Tibbett by the doors.');
  meterArmed16=true;
}`);
patch("onExit=null;if(modal.contains(document.activeElement))document.activeElement.blur();",
  "onExit=null;closeYardMenu16();if(modal.contains(document.activeElement))document.activeElement.blur();");
patch("if(!state.antidote)opts.push(",
  "if(state.poison>0)opts.push(['Ask Nurse Ceniceros to treat the scorpion venom.',()=>{state.poison=0;hide();audio.play('skillOk');spawnFloat16(player,'CURED','heal');update('Nurse Ceniceros administers clinic antivenom. Poison cured.')},'gold']);\n    if(!state.antidote)opts.push(");
patch("['Hand me the key.',takeKey,'gold'],['Why can’t we split the tank?',talkSplit],['Why let a stranger choose?',talkReason]]);",
  "['Hand me the key.',takeKey,'gold'],...(!state.persuaded?[['[Speech '+skillVal16('speech')+'%] Ask for emergency supplies.',useSpeechKeeper16]]:[]),['Why can’t we split the tank?',talkSplit],['Why let a stranger choose?',talkReason]]);");
patch("['Tell me about the rain tank.',talkSplit],['Who needs the water more?',talkReason],['Leave.',hide]]);",
  "...(!state.persuaded?[['[Speech '+skillVal16('speech')+'%] Ask for emergency supplies.',useSpeechKeeper16]]:[]),['Tell me about the rain tank.',talkSplit],['Who needs the water more?',talkReason],['Leave.',hide]]);");
patch("if(!state.key)return show('Station 07','Locked doors','Ma Tibbett has the key. She’s standing just outside in black armor.',[['Leave.',hide]]);",
  "if(!state.key)return show('Station 07','Locked doors','Ma Tibbett has the key. She’s standing just outside in black armor.',[['[Lockpick '+skillVal16('lockpick')+'%] Pick the service door lock.',()=>useLockpick16('hatch')],['Leave.',hide]]);");
patch("if(!state.key)return show('West manifold','Locked handwheel','A brass lock holds the wheel in place. Two gauges sit above it. A water stain runs from the one marked RAIN.',[['Find the keeper.',hide]]);",
  "if(!state.key)return show('West manifold','Locked handwheel','A brass lock holds the wheel in place. Two gauges sit above it. A water stain runs from the one marked RAIN.',[['[Lockpick '+skillVal16('lockpick')+'%] Pick the brass lock.',()=>useLockpick16('pump')],['Find the keeper.',hide]]);");
patch("...(state.hp>10?[[ 'Turn by hand.  −10 HP',()=>primeMain(false),state.bag.wrench?'':'gold']]:[['Too hurt. Check your supplies.',hide]]),",
  "['[Repair '+skillVal16('repair')+'%] Bleed steam gland & prime safely.',useRepairOnPump16],\n    ...(state.hp>10?[[ 'Turn by hand.  −10 HP',()=>primeMain(false),state.bag.wrench?'':'gold']]:[['Too hurt. Check your supplies.',hide]]),");
patch("},'gold'],['Leave the settings here.',hide]",
  "},'gold'],['[Repair '+skillVal16('repair')+'%] Auto-balance 2 + 4 bar valves.',useRepairOnPump16],['Leave the settings here.',hide]");
patch("if(!state.primed)return show('East console   /   Station 07','Dispatch terminal','',[['Disconnect.',hide]],'<div class=\"tube\">NO FLOW<br>'+(state.key?'Prime the main pump at the red wheel.':'Operator key required. See station keeper.')+'</div>');",
  "if(!state.primed)return show('East console   /   Station 07','Dispatch terminal','',[...(!state.tag?[['[Science '+skillVal16('science')+'%] Pull rain-tank pressure telemetry.',useScienceOnConsole16]]:[]),['Disconnect.',hide]],'<div class=\"tube\">NO FLOW<br>'+(state.key?'Prime the main pump at the red wheel.':'Operator key required. See station keeper.')+'</div>');");
patch("...(!state.reserve?[[state.tag?'Try the reserve regulator.':'Check the rain tank inside.',()=>{hide();go(state.tag?'pump':'hatch')}]]:[]),",
  "...(!state.tag?[['[Science '+skillVal16('science')+'%] Pull rain-tank pressure telemetry.',useScienceOnConsole16]]:[]),\n    ...(!state.reserve?[[state.tag?'Try the reserve regulator.':'Check the rain tank inside.',()=>{hide();go(state.tag?'pump':'hatch')}]]:[]),");

patch("audio.trackReady?'Playing · Gold Slouch (Redding)'",
  "(musicBank16.activeLabel(audio)||audio.trackReady)?(musicBank16.activeLabel(audio)||'Playing · Gold Slouch (Redding)')");
patch("[wantSound?'Mute audio.':'Enable audio.',()=>{toggleSound();menu()}],['Sound effects.',()=>audio.openEffects(menu)]",
  "[alwaysRun16?'Always Run · On':'Always Run · Off',()=>{alwaysRun16=!alwaysRun16;renderStatus16();menu()}],[wantSound?'Mute audio.':'Enable audio.',()=>{toggleSound();menu()}],['Music tracks.',()=>musicBank16.openMusic(audio,menu)],['Sound effects.',()=>audio.openEffects(menu)]");
patch('Click to walk or interact. Right-click to examine. Drag to pan. MAP shows the station. PIP tracks your objective. Drag in INV to equip. Right-click to inspect, then hold for actions. Drop rounds onto the pistol to load.',
  'Right-click yard to cycle Move / Command / Attack cursors. Hold on objects for the Action Bar. Double-click or Shift to run. Drag in INV to equip or drop 10mm rounds onto the pistol.');
patch('G · Grid &nbsp; S · Skilldex &nbsp; Enter · End combat',
  'G · Grid &nbsp; S · Skilldex &nbsp; X · Sneak &nbsp; Home · Center<br>Enter · End combat');

// 15. Inject audio16.js + ce.js and wire yard controls before boot().
patch('boot().catch(e=>startupProblem(e));',
  read('src/audio16.js')+'\n'+read('src/ce.js')+'\nwireYardControls16();\nboot().catch(e=>startupProblem(e));');

const world=require('./src/world.cjs');
s=world.plates(lines,world(s));
const out=s.replace(/@@ASSET(\d+)@@/g,(_,i)=>lines[+i]);
fs.writeFileSync('Last_Draw_20.html',out);
const digest=sha(out);
fs.writeFileSync('Last_Draw_20.html.sha256',digest+'  Last_Draw_20.html\n');
console.log('Last_Draw_20.html',Buffer.byteLength(out),digest);
