'use strict';
// One time source drives movement, contact, recovery and counterattacks.
// No pending timers survive a restart, modal pause, or tab switch.
function initCombat(){
  const cell=nearest(998,748);
  state.profile??={level:5,strength:8,agility:10,unarmed:75};
  state.combat={active:false,round:0,turn:'free',ap:0,guard:0,action:null,queue:null,attackMode:false,
    modes:[0,0],notice:null,bursts:[],foe:{x:cell.x,y:cell.y,cell,hp:Rules.foeHP,tail:false,claws:false,slow:false,stun:false,blind:false,loot:{tail:1}}};
  positionFoe();
}
function inBattle(){return !!state.combat?.active}
function hasHostile(){return state.combat?.foe?.hp>0}
function canManage(){
  const c=state.combat;
  return !!(ready&&state.hp>0&&!state.ending&&!player.moving&&(!c?.active||c.turn==='player'&&!c.action));
}
function syncAttackMode(){
  const enabled=inBattle()&&state.combat.attackMode&&hasHostile()&&canManage()&&unarmed(handAction(state));
  field.classList.toggle('attack-mode',enabled);
  // A hover cursor from exploration would override the combat cursor in CSS.
  if(inBattle())field.style.cursor='';
}
function toggleAttackMode(){
  if(!inBattle()||!canManage()||modal.open||!hasHostile()||!unarmed(handAction(state)))return;
  state.combat.attackMode=!state.combat.attackMode;
  syncAttackMode();audio.play('tick');
}
function warn(line){update(line);audio.play('denied');return false}
function spend(cost){
  if(!inBattle())return true;
  const c=state.combat;
  if(!canManage())return false;
  if(c.ap<cost)return warn('Need '+cost+' AP. You have '+c.ap+'.');
  c.ap-=cost;renderVitals();return true;
}
function unarmed(id){return id==='punch'||id==='kick'}
function currentMode(id=handAction(state)){
  const list=Unarmed.modes(id,state.profile);
  return list[state.combat.modes[id==='kick'?1:0]]||list[0];
}
function labelOf(id){return unarmed(id)?currentMode(id).name:goods[id].name}
function aimChance(part){return Rules.chance(currentMode(),part,state.profile)}
function accessiblePath(from,to){
  const foe=state.combat?.foe;
  return findPath(from,to,foe?.hp>0?foe.cell:null);
}
function closePath(from,to){
  // A short route to contact, biased toward a side view for readability.
  let best=null,score=Infinity;
  for(const cell of to.near){
    const path=from===cell?[]:findPath(from,cell,to);
    if(from!==cell&&!path.length)continue;
    const rank=path.length*10+(cell.y===to.y?0:cell.y>to.y?2:1);
    if(rank<score){score=rank;best=path}
  }
  return best;
}
function frameDuel(){
  const f=state.combat.foe;
  if(field.clientWidth>=1672*sceneScale)return;
  const dx=limit((f.x-player.x)/2,-field.clientWidth*.31/sceneScale,field.clientWidth*.31/sceneScale);
  pan=(836-player.x-dx)*sceneScale;fit();
}
// Keep the two silhouettes legible on one projected hex. Small figures can
// stand a little closer together so that the strikes still make contact.
function duelOffset(){
  const c=state.combat;
  if(!c.active||!c.foe.cell.near.includes(player.cell)||player.moving)return 0;
  return (armorSize*(c.foe.cell.y===player.cell.y?.63:.35)-Math.abs(c.foe.x-player.x))*.5;
}
function facing(){return state.combat.foe.x>player.x?1:-1}
// Check completed hexes, including the last one on a queued interaction.
// findPath() returns [] for an unreachable cell as well as for distance zero.
function checkHostileRange(){
  if(inBattle()||!hasHostile()||state.hp<=0||state.ending||modal.open)return false;
  const path=findPath(player.cell,state.combat.foe.cell);
  if(!path.length||path.length>5)return false;
  route=[];plan=null;swipe=null;
  player.moving=false;player.step=-1;player.phase=0;
  return startCombat(true);
}
function startCombat(detected=false){
  if(!canManage()||modal.open)return false;
  const c=state.combat;
  if(!hasHostile())return warn('The yard is clear.');
  if(c.active)return true;
  startAudio();hint('');pointer=null;
  c.checkpoint={hp:state.hp,bag:{...state.bag},hands:state.hands.slice(),active:state.active,
    here:player.cell,dir:player.dir,row:player.row,foe:{...c.foe,loot:{...c.foe.loot}},modes:c.modes.slice(),history:state.history.length};
  Object.assign(c,{active:true,round:1,turn:'player',guard:0,ap:Rules.maxAP,attackMode:true});
  frameDuel();positionFoe();audio.play('engage');
  update(detected===true?'The radscorpion spots you. Your turn.':'Your turn. Pick a target.');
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
  Object.assign(c,{active:false,action:null,queue:null,turn:'free',ap:0,guard:0,checkpoint:null,attackMode:false});
  hint('');positionFoe();update(line);
}
function restoreDuel(){
  const k=state.combat.checkpoint;
  state.hp=k.hp;state.bag=k.bag;state.hands=k.hands;state.active=k.active;state.history.length=k.history;
  Object.assign(player,{cell:k.here,x:k.here.x,y:k.here.y,row:k.row,dir:k.dir,step:-1,moving:false});
  route=[];plan=null;hide();initCombat();
  Object.assign(state.combat.foe,k.foe);state.combat.modes=k.modes;
  positionFoe();startCombat();
}
function openInventory(){
  if(!canManage()||modal.open||!spend(Rules.price('inventory')))return;
  renderSlot();inventory();
}
function targetStatus(){
  const c=state.combat,f=c.foe,id=handAction(state);
  if(!f.hp)return f.loot.tail?'Search radscorpion.':'Radscorpion · Empty.';
  if(!inBattle())return 'Radscorpion · Click to attack.';
  if(c.turn!=='player')return 'Radscorpion · '+f.hp+' HP';
  if(!unarmed(id))return 'Swap items or free a hand in INV.';
  const path=closePath(player.cell,f.cell),m=currentMode();
  return (m.aimed?'Aim '+m.name:m.name+' '+aimChance('body')+'%')+' · '+(path?.length??0)+' move + '+m.ap+' AP';
}
function aimAttack(){
  if(!canManage()||modal.open)return;
  const id=handAction(state);
  if(!unarmed(id))return warn('Free an item slot in INV first.');
  const c=state.combat,i=state.active,list=Unarmed.modes(id,state.profile);
  c.modes[i]=(c.modes[i]+1)%list.length;
  startAudio();audio.play('tick');renderSlot();
  if(tracked==='enemy')hint('enemy',true);
}
function attackTarget(forceAim=false){
  if(!canManage()||modal.open)return;
  const c=state.combat;
  if(!c.foe.hp)return;
  const id=handAction(state);
  if(!unarmed(id))return warn('Use B to swap or free a hand in INV.');
  if(!startCombat())return;
  hint('');pointer=null;
  if(forceAim===true&&!currentMode().aimed){
    const list=Unarmed.modes(id,state.profile),i=c.modes[state.active]+1;
    if(!list[i]?.aimed)return warn('Aimed attacks unavailable.');
    c.modes[state.active]=i;renderSlot();
  }
  const mode=currentMode(),steps=closePath(player.cell,c.foe.cell);
  if(steps===null)return warn('No path to target.');
  if(!mode.aimed)return requestStrike(mode,'body');
  showAim(mode,steps.length,part=>requestStrike(mode,part));
}
function requestStrike(mode,part){
  const c=state.combat,steps=closePath(player.cell,c.foe.cell);
  if(!canManage()||!c.active||steps===null||handAction(state)!==mode.id||!Rules.chance(mode,part,state.profile))return;
  if(steps.length+mode.ap>c.ap)return warn(steps.length?'Need '+steps.length+' AP to close, '+mode.ap+' to strike.':'Need '+mode.ap+' AP for '+mode.name+'.');
  c.queue={mode,part};
  if(steps.length)moveCombat(steps);
  else beginStrike();
}
function moveCombat(path){
  if(!inBattle()||!canManage()||!path.length||!spend(path.length))return;
  pointer=null;plan=null;hint('');route=path;player.moving=true;player.phase=0;
  positionFoe();
  previous=performance.now();audio.play('select');renderSlot();
}
// Calibrate against the six supplied silhouettes. The high kick is fully
// extended a frame earlier on three bearings. Distances are in suit heights.
// Each row gives the zero-based exposure, claw rise, spark reach and height.
const kickContacts=[
  [6,.246,.55,.99], [6,.165,.54,.73], [5,.034,.60,.53],
  [6,.105,.54,.62], [5,.015,.54,.51], [5,0,.58,.78]
];
function strikeView(){
  const side=Math.sign(state.combat.foe.y-player.y);
  return facing()===1?1+side:4-side;
}
function beginStrike(){
  const c=state.combat,{mode,part}=c.queue;
  c.queue=null;
  if(!player.cell.near.includes(c.foe.cell)||!spend(mode.ap))return;
  player.dir=facing();player.row=Math.sign(c.foe.y-player.y);frameDuel();
  const kick=mode.id==='kick';
  // Contact is in the center of the selected exposure.
  c.action={kind:mode.id,mode,part,t:0,wind:kick?(kickContacts[strikeView()][0]+.5)/16:4.5/15,span:kick?1:10/15,contact:false};
  renderSlot();
}
function nextAction(kind,span,extra={}){
  state.combat.action={kind,t:0,span,...extra};
}
function endTurn(){
  if(!canManage()||!inBattle()||modal.open)return;
  const c=state.combat;
  c.guard=c.ap;c.ap=0;c.turn='enemy';hint('');pointer=null;
  c.enemyAP=8;c.attacks=0;
  nextAction('wait',.32);audio.play('turn');update('Radscorpion’s turn.'+(c.guard?' +'+c.guard+' AC.':''));
}
// Six facings. Only the three sectors behind the courier use the rear hit.
function counterReaction(hit,look,incoming){
  if(!hit)return 'dodge';
  const delta=Math.abs(incoming-look);
  return delta>=2&&delta<=4?'hit2':'hit1';
}
function enemyAction(){
  const c=state.combat,f=c.foe;
  if(f.stun){f.stun=false;c.enemyAP=0;update('The radscorpion is stunned.')}
  if(!f.cell.near.includes(player.cell)){
    const path=closePath(f.cell,player.cell);
    const stepCost=f.slow?2:1;
    if(c.enemyAP>=stepCost&&path?.length){
      c.enemyAP-=stepCost;
      nextAction('scuttle',.25,{from:f.cell,to:path[0]});
      audio.play('scuttle');return;
    }
  }else if(c.enemyAP>=3&&c.attacks<2){
    const kind=(c.attacks===0)===(c.round%2===0)&&c.enemyAP>=4?'sting':'claw';
    c.attacks++;c.enemyAP-=kind==='claw'?3:4;
    const pending=rollCounter(kind),wind=kind==='claw'?.125:.165;
    const look=player.dir>0?1+player.row:4-player.row;
    const reaction=counterReaction(pending.hit,look,strikeView());
    nextAction(kind,wind+.40,{wind,contact:false,pending,reaction});
    audio.play(kind);return;
  }
  c.action=null;c.guard=0;c.ap=Rules.maxAP;c.turn='player';c.round++;
  audio.play('ready');update('Your turn. Round '+c.round+'.');
}
// Choose the defensive pose in advance, but commit health and sound at contact.
function rollCounter(kind){
  const c=state.combat,f=c.foe;
  return Rules.counter(kind,state.ac+c.guard,kind==='claw'?f.claws:f.tail,Math.random,f.blind);
}
function makeImpact(a){
  const c=state.combat,f=c.foe,mine=unarmed(a.kind);
  const hit=a.pending||(mine?Rules.strike(a.mode,a.part,state.profile):rollCounter(a.kind));
  a.contact=true;a.result=hit;
  const target=mine?f:player;
  const hp=mine?f:state;
  hp.hp=Math.max(0,hp.hp-hit.damage);
  const effect=mine&&hit.effect&&!f[hit.effect]?hit.effect:'';
  if(effect)f[effect]=true;
  const injury={tail:'Tail impaired.',claws:'Claw impaired.',slow:'Leg injured.',blind:'Blinded.',stun:'Stunned.'};
  const cue=mine?(!hit.hit?'miss':hit.critical?'critical':'impact'):
    !hit.hit?'dodge':a.reaction==='hit1'?'recoil':'brace';
  audio.play(cue,a.kind);
  const name=mine?a.mode.name+(a.part!=='body'?' · '+a.part:''):a.kind==='sting'?'Sting':'Claw';
  update(!hit.hit?name+' missed.':(hit.critical?'Critical! ':'')+name+' · '+hit.damage+' damage.'+(effect?' '+injury[effect]:''));
  c.notice={text:hit.hit?'−'+hit.damage:'MISS',age:0,who:target,critical:hit.critical};
  if(hit.hit&&!reduced){
    const dir=facing(),h=armorSize;
    const foot=a.kind==='kick'?kickContacts[strikeView()]:null;
    const px=foot?player.x+dir*(h*foot[2]-duelOffset()):
      target.x+dir*(mine?duelOffset()-h*.04:h*.16-duelOffset());
    const py=foot?player.y-h*foot[3]:mine?player.y-h*.39+(f.y-player.y)*.72:target.y-h*.36;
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
  if(a.wind&&!a.contact&&a.t>=a.wind)makeImpact(a);
  if(a.t<a.span)return;
  if(a.kind==='scuttle'){f.cell=a.to;f.phase=((f.phase||0)+4)%8;positionFoe()}
  if(a.kind==='fall'){
    audio.play('victory');leaveBattle('Radscorpion down. Right-click to search.');return;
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
}
