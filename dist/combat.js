'use strict';
// One time source drives movement, contact, recovery and counterattacks.
// No pending timers survive a restart, modal pause, or tab switch.
function initCombat(){
  const cell=nearest(998,748);
  state.combat={active:false,round:0,turn:'free',ap:0,guard:0,action:null,queue:null,
    aim:false,notice:null,bursts:[],foe:{x:cell.x,y:cell.y,cell,hp:Rules.foeHP,tail:false,claws:false}};
  positionFoe();
}
function inBattle(){return !!state.combat?.active}
function canManage(){
  const c=state.combat;
  return !!(ready&&!state.ending&&!player.moving&&(!c?.active||c.turn==='player'&&!c.action));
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
function labelOf(id){return unarmed(id)?(id==='punch'?'Punch':'Kick'):goods[id].name}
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
  return (armorSize*.63-Math.abs(c.foe.x-player.x))*.5;
}
function facing(){return state.combat.foe.x>player.x?1:-1}
function startCombat(){
  if(!canManage()||modal.open)return false;
  const c=state.combat;
  if(!c.foe.hp)return warn('The yard is clear.');
  if(c.active)return true;
  startAudio();hint('');pointer=null;
  c.checkpoint={hp:state.hp,bag:{...state.bag},hands:state.hands.slice(),active:state.active,
    here:player.cell,there:c.foe.cell,enHP:c.foe.hp,tail:c.foe.tail,claws:c.foe.claws,history:state.history.length};
  Object.assign(c,{active:true,round:1,turn:'player',guard:0,ap:Rules.maxAP,aim:false});
  player.dir=c.foe.x>=player.x?1:-1;
  frameDuel();positionFoe();audio.play('engage');update('Your turn. Pick a target.');
  return true;
}
function endCombat(){
  if(!inBattle()||!canManage()||modal.open)return;
  const c=state.combat;
  if(findPath(player.cell,c.foe.cell).length<6){
    warn('Still in reach. Get 6 hexes away.');return;
  }
  leaveBattle('You broke contact. The yard falls quiet.');
}
function leaveBattle(line){
  const c=state.combat;
  Object.assign(c,{active:false,action:null,queue:null,turn:'free',ap:0,guard:0,aim:false,checkpoint:null});
  player.row=1;hint('');positionFoe();update(line);
}
function restoreDuel(){
  const k=state.combat.checkpoint;
  state.hp=k.hp;state.bag=k.bag;state.hands=k.hands;state.active=k.active;state.history.length=k.history;
  Object.assign(player,{cell:k.here,x:k.here.x,y:k.here.y,row:1,dir:1,step:-1,moving:false});
  route=[];plan=null;hide();initCombat();
  Object.assign(state.combat.foe,{cell:k.there,x:k.there.x,y:k.there.y,hp:k.enHP,tail:k.tail,claws:k.claws});
  positionFoe();startCombat();
}
function openInventory(){
  if(!canManage()||modal.open||!spend(Rules.price('inventory')))return;
  if(inBattle())state.combat.aim=false;
  renderSlot();inventory();
}
function attackCost(id,part){return Rules.price(id,part!=='body')}
function targetStatus(){
  const c=state.combat,f=c.foe,id=handAction(state);
  if(!f.hp)return 'Dead radscorpion.';
  if(!inBattle())return 'Radscorpion · Click to attack.';
  if(c.turn!=='player')return 'Radscorpion · '+f.hp+' HP';
  if(!unarmed(id))return 'Swap items or free a hand in INV.';
  const path=closePath(player.cell,f.cell);
  return (c.aim?'Aim':labelOf(id)+' '+Rules.chance(id)+'%')+' · '+(path?.length??0)+' move + '+Rules.price(id,c.aim)+' AP';
}
function aimAttack(){
  if(!canManage()||modal.open)return;
  if(!unarmed(handAction(state)))return warn('Free an item slot in INV first.');
  if(!startCombat())return;
  const c=state.combat;c.aim=!c.aim;
  update(c.aim?'Select the scorpion to aim.':'Normal attack selected.');
}
function attackTarget(){
  if(!canManage()||modal.open)return;
  const c=state.combat;
  if(!c.foe.hp)return;
  const id=handAction(state);
  if(!unarmed(id))return warn('Use B to swap or free a hand in INV.');
  if(!startCombat())return;
  hint('');pointer=null;
  if(!c.aim)return requestStrike(id,'body');
  const opts=['claws','tail','body'].map(part=>{
    const name={claws:'Claws',tail:'Tail',body:'Body'}[part];
    const effect=part==='body'?'':c.foe[part]?' · impaired':' · weaken '+(part==='tail'?'sting':'claw');
    return [name+' · '+Rules.chance(id,part)+'% · '+attackCost(id,part)+' AP'+effect,
      ()=>{hide();requestStrike(id,part)}];
  });
  show('Targeted attack   /   '+labelOf(id),'Radscorpion','A hit to the claws or tail weakens that attack for the rest of the fight.',
    [...opts,['Cancel.',hide]],'<div class="tube">TARGET   '+c.foe.hp+' / '+Rules.foeHP+' HP</div>');
}
function requestStrike(id,part){
  const c=state.combat,steps=closePath(player.cell,c.foe.cell);
  if(!canManage()||!c.active||steps===null||!unarmed(id)||handAction(state)!==id)return;
  const cost=attackCost(id,part);
  if(steps.length+cost>c.ap)return warn('Need '+steps.length+' AP to close, '+cost+' to strike.');
  c.aim=false;c.queue={id,part};
  if(steps.length)moveCombat(steps);
  else beginStrike();
}
function moveCombat(path){
  if(!inBattle()||!canManage()||!path.length||!spend(path.length))return;
  pointer=null;plan=null;hint('');route=path;player.moving=true;player.phase=0;
  positionFoe();
  previous=performance.now();audio.play('select');renderSlot();
}
function beginStrike(){
  const c=state.combat,{id,part}=c.queue;
  c.queue=null;
  if(!player.cell.near.includes(c.foe.cell)||!spend(attackCost(id,part)))return;
  player.dir=facing();frameDuel();
  const kick=id==='kick';
  c.action={kind:id,part,t:0,wind:kick?.21:.145,span:kick?.57:.46,contact:false};
  audio.play(id);renderSlot();
}
function nextAction(kind,span,extra={}){
  state.combat.action={kind,t:0,span,...extra};
}
function endTurn(){
  if(!canManage()||!inBattle()||modal.open)return;
  const c=state.combat;
  c.guard=c.ap;c.ap=0;c.turn='enemy';c.aim=false;hint('');pointer=null;
  c.enemyAP=8;c.attacks=0;
  nextAction('wait',.32);audio.play('turn');update('Radscorpion’s turn.'+(c.guard?' +'+c.guard+' AC.':''));
}
function enemyAction(){
  const c=state.combat,f=c.foe;
  if(!f.cell.near.includes(player.cell)){
    const path=closePath(f.cell,player.cell);
    if(c.enemyAP>=1&&path?.length){
      c.enemyAP--;
      nextAction('scuttle',.185,{from:f.cell,to:path[0]});
      audio.play('scuttle');return;
    }
  }else if(c.enemyAP>=3&&c.attacks<2){
    const kind=(c.attacks===0)===(c.round%2===0)&&c.enemyAP>=4?'sting':'claw';
    c.attacks++;c.enemyAP-=kind==='claw'?3:4;
    nextAction(kind,.53,{wind:kind==='claw'?.125:.165,contact:false});
    audio.play(kind);return;
  }
  c.action=null;c.guard=0;c.ap=Rules.maxAP;c.turn='player';c.round++;
  audio.play('turn');update('Your turn. Round '+c.round+'.');
}
function makeImpact(a){
  const c=state.combat,f=c.foe,mine=unarmed(a.kind);
  const hit=mine?Rules.strike(a.kind,a.part):
    Rules.counter(a.kind,state.ac+c.guard,a.kind==='claw'?f.claws:f.tail);
  a.contact=true;a.result=hit;
  const target=mine?f:player;
  const hp=mine?f:state;
  hp.hp=Math.max(0,hp.hp-hit.damage);
  const impaired=mine&&hit.hit&&a.part!=='body'&&!f[a.part];
  if(impaired)f[a.part]=true;
  audio.play(!hit.hit?'miss':mine?(hit.critical?'critical':'impact'):'armorHit');
  const name=mine?labelOf(a.kind):a.kind==='sting'?'Sting':'Claw';
  update(!hit.hit?name+' missed.':(hit.critical?'Critical! ':'')+name+' · '+hit.damage+' damage.'+(impaired?' '+(a.part==='tail'?'Tail':'Claws')+' impaired.':''));
  c.notice={text:hit.hit?'−'+hit.damage:'MISS',age:0,who:target,critical:hit.critical};
  if(hit.hit&&!reduced){
    const dir=facing(),h=armorSize;
    const px=target.x+dir*(mine?duelOffset()-h*(a.kind==='kick'?.10:.04):h*.16-duelOffset());
    const py=target.y-h*(mine?(a.kind==='kick'?.58:.62):.36)+(mine?(player.y-f.y)*.23:0);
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
  if(a.wind&&!a.contact&&a.t>=a.wind)makeImpact(a);
  if(a.t<a.span)return;
  if(a.kind==='scuttle'){f.cell=a.to;positionFoe()}
  if(a.kind==='fall'){
    audio.play('victory');leaveBattle('Radscorpion defeated. The yard is clear.');return;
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
