'use strict';
const fs=require('fs'),crypto=require('crypto'),assert=require('assert/strict');
process.chdir(__dirname);
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const src=n=>fs.readFileSync('src/'+n,'utf8');
const url=n=>'data:image/webp;base64,'+fs.readFileSync('art/'+n+'.webp').toString('base64');
const base=fs.readFileSync('../lastdraw-15-build/Last_Draw_15.html');
assert.equal(hash(base),'a11dff1c8cc91f3872cda15e9e0123c6755cbcbca566e7364ea4a4fdb3955a7c');
const l=base.toString().split('\n');
function change(i,from,to){
 assert(l[i].includes(from),'Missing anchor at '+i+' '+from);
 l[i]=l[i].replace(from,()=>to);
}
function block(i,last,value){l.fill('',i,last+1);l[i]=value}
const frames=JSON.parse(l[1060].slice(l[1060].indexOf('{'),-1));
for(const n in frames)if(/^(courier-|react-|strike-)/.test(n))delete frames[n];
const hero=['T51b','Vault','Leather','Jacket','Combat'];
for(const skin of hero)for(const prefix of ['punch','kick','react']){
 const n=prefix+'-'+skin;frames[n+'.webp']=url(n);
}
frames['shift-Leather.webp']=url('shift-Leather');
l[1060]='<script>const lastDrawFrames='+JSON.stringify(frames)+';';
const css=Object.fromEntries([
 ['--panel16',url('panel')],['--console16',url('console')],
 ['--shutter16',url('shutter')],['--power16',url('power-icon')]
]);
change(1062,'const sources = {','const sources = {'+JSON.stringify(css).slice(1,-1)+',');
change(1071,'15-real','16-real');
l[1071]+='\n<style>'+src('deck.css')+'\n'+src('pack.css')+'\n'+src('ce.css')+'</style>';
change(1099,'v9','16');
block(1101,1141,src('deck.html'));
// Expose base music gain for zone crossfades and trigger zone music sync on audio resume.
change(1539,'level.gain.value = .18;','level.gain.value = .18; this._baseMusicGain = level;');
change(1559,'      }','      }\n      if (typeof syncMusicZone16 === "function") syncMusicZone16();');
change(1945,'hands:[null,null]','hands:[null,null],reserved:[0,0],poison:0,sneak:false,firstAidUses:3,doctorUses:2,picked:false,persuaded:false');
change(1970,'s.hands[1-index]=null','{s.hands[1-index]=null;if(s.reserved)s.reserved[1-index]=0}');
l[1971]+=' if(s.reserved)s.reserved[index]=s.bag[id];';
l[1977]+=' if(s.reserved)s.reserved[index]=0;';
change(1982,'consume(s,id)','consume(s,id,slot=s.hands.indexOf(id))');
change(1986,"if(s.hp>=s.maxHP)return 'Already at full health.';","const antivenom=id==='super'&&s.poison>0;if(s.hp>=s.maxHP&&!antivenom)return 'Already at full health.';");
l[1989]='  deduct16(s,id,slot);s.bag[id]--;if(antivenom)s.poison=Math.max(0,s.poison-4);';
block(1990,1993,'  if(s.bag[id]===0){for(let h=0;h<s.hands.length;h++)if(s.hands[h]===id){s.hands[h]=null;if(s.reserved)s.reserved[h]=0}}');
change(1994,"return item.name+' · +'+gain+' HP.';","return item.name+' · '+(gain?'+'+gain+' HP':'')+(antivenom?(gain?' · ':'')+(s.poison?'Venom eased':'Venom purged'):'')+'.';");

// Unarmed critical failure (fumble) table on bad misses (fallout2-ce combat.cc attack_crit_failure).
block(2136,2137,`    const roll = die(rng);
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

// Cursor sync with Fallout 2 3-mode yard cursor state.
block(2195,2205,`function syncAttackMode(){
  const enabled=inBattle()&&state.combat.attackMode&&hasHostile()&&canManage()&&unarmed(handAction(state));
  field.classList.toggle('attack-mode',enabled);
  if(inBattle()&&!enabled&&yardMode16==='attack')yardMode16='move';
  field.classList.toggle('hex-mode',yardMode16==='move');
  field.classList.toggle('cmd-mode',yardMode16==='command');
  if(inBattle())field.style.cursor='';
}
function toggleAttackMode(){
  if(!inBattle()||!canManage()||modal.open||!hasHostile()||!unarmed(handAction(state)))return;
  cycleYardMode16();
}`);

// Sneak-aware hostile detection range + Sequence initiative on enemy ambush.
change(2255,'path.length>5','path.length>sneakRange16()');
change(2257,'player.moving=false;player.step=-1;player.phase=0;','player.moving=false;player.running=false;player.step=-1;player.phase=0;');
block(2260,2284,`function startCombat(detected=false){
  if(state.room)return warn('No threats in the pump house.');
  if(!canManage()||modal.open)return false;
  const c=state.combat;
  if(!hasHostile())return warn('The yard is clear.');
  if(c.active)return true;
  startAudio();hint('');pointer=null;closeYardMenu16();
  const wasSneak=!!state.sneak;
  state.sneak=false;
  c.checkpoint={armor:state.armor,hp:state.hp,poison:state.poison||0,firstAidUses:state.firstAidUses??3,doctorUses:state.doctorUses??2,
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
  Object.assign(c,{active:true,round:1,turn:'player',guard:0,ap:Rules.maxAP,attackMode:unarmed(handAction(state))});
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
change(2287,'state.hands=k.hands;','state.hands=k.hands;state.reserved=k.reserved.slice();state.poison=k.poison||0;state.firstAidUses=k.firstAidUses??3;state.doctorUses=k.doctorUses??2;state.sneak=false;');
change(2295,'renderSlot();inventory();','audio.play(\'ui\');renderSlot();inventory();');
change(3278,"'×'+state.bag[id]","'×'+amount16(state,state.active)");
change(3302,'consume(state,id)','consume(state,id,state.active)');
change(3322,"if(state.searched)return show('Southeast yard'","audio.play('lootOpen');if(state.searched)return show('Southeast yard'");

const contact={};
for(const k of hero){
 const bones=JSON.parse(fs.readFileSync('proof/'+k+'-bones.json')).kick6;
 const [x,y,z]=bones['foot.R'].map((v,i)=>(v+bones['toe.R'][i])/2);
 const zoom=k==='T51b'?164/310:170*.94/310;
 contact[k]=[150,90,30,-30,-90,-150].map((a,i)=>{
  const rad=a*Math.PI/180,s=Math.sin(rad),c=Math.cos(rad);
  const X=Math.abs(zoom*(y*s-x*c)),Y=zoom*(z*Math.cos(Math.PI/8)-(x*s+y*c)*Math.sin(Math.PI/8));
  return [6,+(Y-[.135,.16,.18,.18,.16,.135][i]).toFixed(4),+X.toFixed(4),+Y.toFixed(4)];
 });
}
block(2348,2351,'const kickContacts='+JSON.stringify(contact)+';');
change(2364,'kickContacts[','kickContacts[playerSkin()][');
// Do not debit the idle interval before a newly triggered animation.
l[2364]+=' if(kick)previous=performance.now();';

// Reactive AI (prone stand-up, appendage awareness, low-HP retreat) + player poison tick at turn start.
block(2383,2405,`function enemyAction(){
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

// Fallout 2 prose log, critical misses, knockback/wall-slam, prone knockdown, radscorpion poison, concurrent floats.
block(2411,2475,`function makeImpact(a){
  const c=state.combat,f=c.foe,mine=unarmed(a.kind);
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
  if(mine&&hit.hit&&f.hp>0){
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
    const [reach,height]=a.kind==='kick'?kickContacts[playerSkin()][strikeView()].slice(2):fists[strikeView()];
    const px=mine?player.x+dir*(h*reach-duelOffset()):target.x+dir*(h*.16-duelOffset());
    const py=mine?player.y-h*height:target.y-h*.36;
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
    // Start the scorpion's evade with the swing. Never reroll at contact.
    a.pending=Rules.strike(a.mode,a.part,state.profile);
    a.foley=true;audio.play(a.kind);
  }
  if(a.kind==="kick"&&!a.contact&&a.t>=7/16)a.t=a.wind;
  if(a.wind&&!a.contact&&a.t>=a.wind)makeImpact(a);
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

change(2540,'206','204');
change(2543,'[204,205,205,205,204,204,0,0][index-38]','205+index-38');
block(2546,2566,`function playerCell(skin,index){return skin==='T51b'&&index<=8?index:humanCell(index)}
function drawSuit(g,row,index,x,y,h){
 const skin=playerSkin();return castFrame(g,skin,row,playerCell(skin,index),x,y,h);
}`);
block(2574,2587,`  if(n)return drawCast('Enclave',player.y>y+86?(player.x<x?3:2):toward(player.x-x,player.y-y),0,x,y,h,false,'keeper');
  const skin=playerSkin();
  const pose=p.moving&&skin!=='T51b'?1+Math.min(15,Math.floor(p.phase*16)):playerCell(skin,index);
  return drawCast(skin,row,pose,x,y,h*(skin==='T51b'?1:.94),true);`);
change(2616,"else if(a?.kind==='fall')i=a.t<.11?8:a.t<.29?10:11;","else if(a?.kind==='fall')i=a.t<.11?8:a.t<.29?10:11;\n  else if(f.prone&&a?.kind!=='stand')i=10;");
block(2633,2638,`    const [,rise,reach]=kickContacts[playerSkin()][view];
    lift=h*rise*arc;
    // Put the advancing carapace at the projected boot on exposure seven.
    const targetX=player.x+dir*duelOffset()-dir*h*(reach+(view%3===1?.154:.092));
    x+=(targetX-x)*arc;
    if(!reduced&&age>.025&&a.result?.hit)x-=dir*h*.078*Math.sin((age-.025)*Math.PI/.235);
    y+=(player.y-f.y)*arc;`);

// Concurrent floating overhead text + blocked-hex Red X cursor in move mode.
block(2681,2715,`function paintCombat(){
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
  if(!path.length&&active&&c.attackMode&&unarmed(handAction(state)))return;
  if(!path.length&&active&&tracked==='enemy')path=closePath(player.cell,f.cell)||[];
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
}`);

block(2719,2733,`  if(pose>=200){
    const i=pose-200,z=h/310;
    return g.drawImage(art.reactions[skin],i*320,row*300,320,300,
      x-256*z,y-(i===4?315:378)*z,512*z,480*z);
  }
  if(pose>=119){
    const z=h/310;
    return g.drawImage(art.kicks[skin],(pose-119)*320,row*300,320,300,
      x-256*z,y-378*z,512*z,480*z);
  }
  if(pose>=110&&pose<=117){
    const z=h/310;
    return g.drawImage(art.strikes[skin],(pose-110)*320,row*260,320,260,
      x-256*z,y-350*z,512*z,416*z);
  }
  if(pose>=100)pose=0;`);
change(2742,'function drawCast(skin,row,pose,x,y,h,hero=false){','function drawCast(skin,row,pose,x,y,h,hero=false,actorId=\'\'){');
change(2746,'height=156','height=180');
change(2748,'131.25','141.75');
change(2749,'fillRect(0,0,192,156)','fillRect(0,0,192,180)');
change(2754,'-350*h/310,512*h/310,416*h/310','-378*h/310,512*h/310,480*h/310');
change(2758,'castFrame(ctx,skin,row,pose,0,0,h);ctx.restore();',`if(!hero&&actorId&&!inBattle()&&(tracked===actorId&&yardMode16==='command'||shiftPeek16)){
    ctx.save();ctx.shadowColor=shiftPeek16?'#ffd557':'#86f552';ctx.shadowBlur=3;
    for(const [dx,dy] of [[-1.6,0],[1.6,0],[0,-1.6],[0,1.6]]){ctx.shadowOffsetX=dx;ctx.shadowOffsetY=dy;castFrame(ctx,skin,row,pose,0,0,h);}
    ctx.restore();
  }else castFrame(ctx,skin,row,pose,0,0,h);ctx.restore();`);

change(2891,"audio.play('power');","audio.play('power');syncMusicZone16();");
change(2910,'moving:false,phase:0,step:-1','moving:false,running:false,phase:0,step:-1');
change(2941,'fit();positionFoe();','fit();positionFoe();if(ready)renderScene16();');
change(2982,'player.moving=false;player.step=-1;','player.moving=false;player.running=false;player.step=-1;');
// Replace legacy plain pointer handlers on #field with Fallout 2 gmouse controller in src/ce.js.
block(3020,3050,'// Yard pointer and cursor controls are wired by wireYardControls16() in src/ce.js.');
change(3051,"$('#enemy').onclick=()=>go('enemy');","$('#enemy').onclick=()=>{if(!suppressEnemyClick16)go('enemy')};");
block(3054,3055,'');
// Double-click / Shift / Always-Run speed in advance(dt).
change(3060,'let budget=dt/.32;','let budget=dt/(player.running?.18:.32);');
change(3077,'for(let j=0;j<7;j++)','for(let j=0;j<(player.running?11:7);j++)');

// Factor static scene drawing out of frame() so armor swaps, scale changes, grid toggles and
// modal dismissal repaint immediately without advancing simulation time while paused.
block(3126,3160,`function renderScene16(dt=0){
 if(!art.cast||!state.combat||!player)return;
 ctx.clearRect(0,0,1672,941);
 ctx.imageSmoothingQuality="high";
 if(state.room){
   ctx.globalCompositeOperation='lighter';
   glow(1301,323,65,'#81fe52',.17+.04*Math.sin(now*9));
   if(state.reserve)glow(312,318,45,'#95ff54',.3);
   ctx.globalCompositeOperation='source-over';
   paintRoute();unit(player,0);paintFloats16();return;
 }
 ctx.globalCompositeOperation='lighter';
 glow(1034,159,58,'#ff910c',.37+.04*Math.cos(now*8));glow(1482,414,76,'#75ff38',.17+.04*Math.sin(now*13));
 if(state.primed)glow(373,418,48,'#ffe548',.2+.12*Math.sin(now*3));
 ctx.globalCompositeOperation='source-over';
 if(!reduced){
  for(let n=0;n<78;n++){
    const x=(n*551+now*(14+n%9*1.5))%1760-50,y=(n*197)%862+25+Math.sin(now+n)*6;
    ctx.fillStyle='rgba(255,233,171,'+(.22+.16*Math.cos(n+now*1.7))+')';ctx.fillRect(x,y,1.9,1.5);
  }
  if(dt>0)particles=particles.filter(a=>(a.t+=dt)<.57);
  for(let a of particles){if(dt>0){a.x+=dt*a.vx;a.y+=dt*a.vy}glow(a.x,a.y,12+a.t*28,'#fbd8a6',.26*(1-a.t/.57))}
 }
 paintRoute();
 const f=state.combat.foe;
 const actors=[...crew.map(t=>({y:t.feet,draw:()=>drawCast(t.skin,t.row,t.pose,t.x,t.feet,armorSize*t.scale,false,t.id)})),{y:npc.y,draw:()=>unit(npc,1)},{y:player.y,draw:()=>unit(player,0)},
   {y:!f.hp&&!inBattle()?-1:f.y-2,draw:scorpion}];
 actors.sort((a,b)=>a.y-b.y).forEach(actor=>actor.draw());
 paintCombat();
}
function frame(ms){
 if(document.hidden||$('#modal').open){previous=ms;requestAnimationFrame(frame);return}
 if(!player.moving&&!state.combat.action&&!state.combat.foe.kb&&!floats16.length&&!crew.some(t=>t.pose)&&ms-previous<38){requestAnimationFrame(frame);return}
 now=ms*.001;const dt=Math.min(.075,Math.max(0,(ms-previous)/1000));previous=ms;
 advance(dt);
 if(!state.room){battleTick((state.combat.action?.kind==='kick'||state.combat.action?.reaction==='dodge')?Math.min(dt,1/16):dt);workShift(dt)}
 tickFloats16(dt);
 if(!inBattle()&&state.poison>0){poisonClock16+=dt;if(poisonClock16>=14){poisonClock16=0;tickPoison16(false)}}else poisonClock16=0;
 renderScene16(dt);
 requestAnimationFrame(frame);
}`);
block(3172,3190,'');
for(const i of [3203,3204])change(i,',22)',',28)');
block(3210,3214,`  const players=['T51b','Vault','Leather','Jacket','Combat'];
  const [yard,faces,creature,room,rad,...cast]=await Promise.all([
    background,asset('shift-faces.webp'),asset('scorpion.png'),asset('cistern.webp'),asset('rad-adult.webp'),
    ...skins.map(k=>asset('shift-'+k+'.webp')),
    ...['punch','kick','react'].flatMap(kind=>players.map(k=>asset(kind+'-'+k+'.webp')))
  ].map(p=>p.then(done)));`);
l[3220]=`  const bank=i=>Object.fromEntries(players.map((k,j)=>[k,cast[skins.length+i*players.length+j]]));
  art.faces=faces;art.yard={src:yard.src};art.room=room;art.rad=rad;
  art.strikes=bank(0);art.kicks=bank(1);art.reactions=bank(2);`;
l[3222]=l[3228]='';
block(3245,3268,'function renderVitals(){renderVitalsCE16()}');
l[3283]+=' actionArt16(id);';
l[3336]=src('deck.js');
block(3341,3570,src('pack.js'));
for(const i of [4066,4067])change(i,'art.sheets[row]','playerSkin()');
change(4069,'224,307,244','224,300,227');
change(4197,"'T-51b Power Armor'",'outfit()');
// Keep #reticle and clearSight() but avoid duplicate pointermove listeners (handled in wireYardControls16).
block(4287,4301,'function clearSight(){field.classList.remove(\'pointing\')}');
change(4335,"audio.play('tick')}","audio.play('tick');if(ready)renderScene16()}");
block(4336,4340,`function restart(){
  meterArmed16=false;meterPrev16={hp:'',ac:''};wasCombat16=false;clearTimeout(shutterTimer16);shutterTimer16=null;
  floats16=[];poisonClock16=0;closeYardMenu16();
  gridOn=false;field.classList.remove('mapping','shift-peek');$('#grid').setAttribute('aria-pressed',false);
  state={...newLoadout(),key:false,tag:false,primed:false,reserve:false,bars:0,history:[],ending:''};
  hide();resetField();initCombat();setYardMode16('move',true);syncMusicZone16();
  update('Dry Lake and Mercy need water. One tank left.');update('Talk to Ma Tibbett by the doors.');
  meterArmed16=true;
}`);
change(4355,";$('#event').textContent=line",';latest16()');
block(4356,4357,'');
change(4362,"onExit=null;if(modal.open)modal.close();hint('');pointer=null;","onExit=null;closeYardMenu16();if(modal.contains(document.activeElement))document.activeElement.blur();if(modal.open)modal.close();hint('');pointer=null;if(ready)renderScene16();");
change(4391,"state.hands=state.hands.map(k=>k==='soda'?null:k);","state.hands=state.hands.map((k,i)=>{if(k==='soda'){if(state.reserved)state.reserved[i]=0;return null}return k});");
// Nurse Ceniceros treats radscorpion poison for free!
change(4403,"if(!state.antidote)opts.push(","if(state.poison>0)opts.push(['Ask Nurse Ceniceros to treat the scorpion venom.',()=>{state.poison=0;hide();audio.play('skillOk');spawnFloat16(player,'CURED','heal');update('Nurse Ceniceros administers clinic antivenom. Poison cured.')},'gold']);\n    if(!state.antidote)opts.push(");
// Ma Tibbett Speech check for spare Stimpak.
change(4430,"['Hand me the key.',takeKey,'gold'],['Why can’t we split the tank?',talkSplit],['Why let a stranger choose?',talkReason]]);",
  "['Hand me the key.',takeKey,'gold'],...(!state.persuaded?[['[Speech '+skillVal16('speech')+'%] Ask for emergency supplies.',useSpeechKeeper16]]:[]),['Why can’t we split the tank?',talkSplit],['Why let a stranger choose?',talkReason]]);");
change(4432,"['Tell me about the rain tank.',talkSplit],['Who needs the water more?',talkReason],['Leave.',hide]]);",
  "...(!state.persuaded?[['[Speech '+skillVal16('speech')+'%] Ask for emergency supplies.',useSpeechKeeper16]]:[]),['Tell me about the rain tank.',talkSplit],['Who needs the water more?',talkReason],['Leave.',hide]]);");
// Lockpick option on locked pump house doors and main wheel; Repair on pump & regulator; Science on terminal.
change(4445,"if(!state.key)return show('Station 07','Locked doors','Ma Tibbett has the key. She’s standing just outside in black armor.',[['Leave.',hide]]);",
  "if(!state.key)return show('Station 07','Locked doors','Ma Tibbett has the key. She’s standing just outside in black armor.',[['[Lockpick '+skillVal16('lockpick')+'%] Pick the service door lock.',()=>useLockpick16('hatch')],['Leave.',hide]]);");
change(4458,"if(!state.key)return show('West manifold','Locked handwheel','A brass lock holds the wheel in place. Two gauges sit above it. A water stain runs from the one marked RAIN.',[['Find the keeper.',hide]]);",
  "if(!state.key)return show('West manifold','Locked handwheel','A brass lock holds the wheel in place. Two gauges sit above it. A water stain runs from the one marked RAIN.',[['[Lockpick '+skillVal16('lockpick')+'%] Pick the brass lock.',()=>useLockpick16('pump')],['Find the keeper.',hide]]);");
change(4461,"...(state.hp>10?[[ 'Turn by hand.  −10 HP',()=>primeMain(false),state.bag.wrench?'':'gold']]:[['Too hurt. Check your supplies.',hide]]),",
  "['[Repair '+skillVal16('repair')+'%] Bleed steam gland & prime safely.',useRepairOnPump16],\n    ...(state.hp>10?[[ 'Turn by hand.  −10 HP',()=>primeMain(false),state.bag.wrench?'':'gold']]:[['Too hurt. Check your supplies.',hide]]),");
change(4473,"},'gold'],['Leave the settings here.',hide]",
  "},'gold'],['[Repair '+skillVal16('repair')+'%] Auto-balance 2 + 4 bar valves.',useRepairOnPump16],['Leave the settings here.',hide]");
change(4489,"if(!state.primed)return show('East console   /   Station 07','Dispatch terminal','',[['Disconnect.',hide]],'<div class=\"tube\">NO FLOW<br>'+(state.key?'Prime the main pump at the red wheel.':'Operator key required. See station keeper.')+'</div>');",
  "if(!state.primed)return show('East console   /   Station 07','Dispatch terminal','',[...(!state.tag?[['[Science '+skillVal16('science')+'%] Pull rain-tank pressure telemetry.',useScienceOnConsole16]]:[]),['Disconnect.',hide]],'<div class=\"tube\">NO FLOW<br>'+(state.key?'Prime the main pump at the red wheel.':'Operator key required. See station keeper.')+'</div>');");
change(4494,"...(!state.reserve?[[state.tag?'Try the reserve regulator.':'Check the rain tank inside.',()=>{hide();go(state.tag?'pump':'hatch')}]]:[]),",
  "...(!state.tag?[['[Science '+skillVal16('science')+'%] Pull rain-tank pressure telemetry.',useScienceOnConsole16]]:[]),\n    ...(!state.reserve?[[state.tag?'Try the reserve regulator.':'Check the rain tank inside.',()=>{hide();go(state.tag?'pump':'hatch')}]]:[]),");

// Options menu: Always Run toggle, Fallout 2 Music tracks importer, and updated controls legend.
change(4522,"audio.trackReady?'Playing · Gold Slouch (Redding)'","(musicBank16.activeLabel(audio)||audio.trackReady)?(musicBank16.activeLabel(audio)||'Playing · Gold Slouch (Redding)')");
change(4525,"['Sound effects.'","[alwaysRun16?'Always Run · On':'Always Run · Off',()=>{alwaysRun16=!alwaysRun16;renderStatus16();menu()}],[wantSound?'Mute audio.':'Enable audio.',()=>{toggleSound();menu()}],['Music tracks.',()=>musicBank16.openMusic(audio,menu)],['Sound effects.'");
change(4526,'MAP shows the grid. LOG tracks your objective.','Right-click yard to cycle Move / Command / Attack cursors. Hold on objects for the Action Bar. Double-click or Shift to run.');
change(4528,'G · Map &nbsp; L · Log &nbsp; M · Sound','G · Grid &nbsp; S · Skilldex &nbsp; X · Sneak &nbsp; Home · Center<br>Enter · End combat &nbsp; L · Log &nbsp; M · Sound');
change(4532,"if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)leave()","if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom){if(modal.classList.contains('inventory'))$('.bag16')?.dismissPopup16?.();else leave()}");
change(4533,'onclick=toggleGrid','onclick=automap16');
change(4535,"audio.play('ui');fn()","if(id!=='pack')audio.play('ui');fn()");
change(4552,'if(modal.open){',"if(modal.open){if(modal.classList.contains('inventory')){const bag=$('.bag16');if(bag&&!bag.contains(e.target))bag.onkeydown(e);return;}");
l[4554]+=" if(k==='s')skill16();";
change(4559,'boot().catch(e=>startupProblem(e));',src('audio16.js')+'\n'+src('ce.js')+'\nwireYardControls16();\nboot().catch(e=>startupProblem(e));');

const html=l.join('\n');
assert(!html.includes('art.sheets')&&!html.includes('courier-se.webp'));
fs.writeFileSync('Last_Draw_16.html',html);
console.log('Last_Draw_16.html',Buffer.byteLength(html),hash(html));
