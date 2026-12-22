'use strict';
// A nest is part of the district NPC ledger. Only its two inhabitants can wake each other.
const rats = (() => {
  let sheet;
  async function load(){sheet=await loadImage('Stacks rats','art/rat.webp');}
  const stride=()=>HEX_DX/3*armorSize/148;
  const scale=()=>stride()/ratAtlas.stride.walk/ratAtlas.ppm;
  const stepLength=a=>Math.hypot(a.to.x-a.from.x,(a.to.y-a.from.y)*HEX_DX*Math.sqrt(.75)/HEX_DY);
  function sample(t){
    const a=state.combat.action;
    if(t.dead)return ['fall',Math.min(5,Math.floor((t.fallT??1)/.092))];
    if(t.hitT>0)return ['hit',Math.max(0,2-Math.ceil(t.hitT/.095)+1)];
    if(a?.attacker===t){
      if(a.kind==='npcPunch')return ['bite',a.t<.11?0:a.t<a.wind?1:a.t<.395?2:3];
      if(a.kind==='npcMove'){
        const steps=stepLength(a)*5/stride(),u=Math.min(1,a.t/a.span);
        const key=Math.round(steps*u);
        return ['walk',key%5,limit(key/steps,0,1)-u];
      }
    }
    return ['idle',reduced?0:Math.floor(now/.245+(t.id==='scrapRat'?3:0))%8];
  }
  function draw(t,x,y,g){
    if(!sheet)return;
    const [clip,key,delta]=sample(t),d=t.dir??1;
    // Travel out from the reserved hex on the bite and recover to it.
    // The body, occlusion pass and shadow share the ground displacement.
    if(clip==='bite'){
      const time=state.combat.action.t;
      const u=limit(Math.min((time-.11)/.14,(.56-time)/.25),0,1);
      const reach=u*u*(3-2*u)*limit(1-.74*scale()*ratAtlas.ppm/HEX_DX,.26,.85);
      x+=(player.x-t.x)*reach;y+=(player.y-t.y)*reach;
    }
    if(delta){
      const a=state.combat.action;
      x+=(a.to.x-a.from.x)*delta;y+=(a.to.y-a.from.y)*delta;
    }
    const [body,shadow]=ratAtlas.frames[clip][key][d];
    function layer([u,v,w,h,ox,oy],k){
      g.drawImage(sheet,u,v,w,h,x-ox*k,y-oy*k,w*k,h*k);
    }
    const k=scale();
    if(g===ctx){
      if(t.dead&&(t.fallT??1)>.32){
        g.save();g.globalAlpha=.79;
        layer(ratAtlas.frames.pool[0][d][0],k*Math.min(1,((t.fallT??1)-.32)*2.5));
        g.restore();
      }
      layer(shadow,k*2);
    }
    layer(body,k);
  }
  function aim(){
    const a=document.createElement('canvas');a.width=a.height=400;
    const [x,y,w,h]=ratAtlas.frames.bite[2][1][0],k=350/w;
    a.getContext('2d').drawImage(sheet,x,y,w,h,200-w*k/2,200-h*k/2,w*k,h*k);
    return a;
  }
  function examine(t){
    update(t.dead?'A dead rat. Nothing worth taking.':
      'The rat bares its teeth over a nest of greasy rags. '+examineCondition21(t.hp,t.maxHP));
  }
  function box(t){
    const [clip,key]=sample(t);
    const [,,w,h,x,y]=ratAtlas.frames[clip][key][t.dir??1][0],k=scale();
    return {left:-x*k-5,top:-y*k-7,w:w*k+10,h:h*k+14};
  }
  function marker(btn,t){
    const b=box(t);
    Object.assign(btn.style,{width:b.w+'px',height:b.h+'px',marginLeft:b.left+'px',marginTop:b.top+'px'});
  }
  function contains(t,x,y){
    const b=box(t),u=x-t.x-b.left,v=y-t.y-b.top;
    return u>=0&&v>=0&&u<=b.w&&v<=b.h;
  }
  function occupies(cell){
    return ACTIVE_ZONE_ID==='stacksTenements'&&['scrapRat','ragRat'].some(id=>{
      const t=state.npcCombat?.[npcKey(ACTIVE_ZONE_ID,id)];
      return t&&!t.dead&&localRange(cell,t)<.5;
    });
  }
  function turn(t){
    const c=state.combat;
    if(c.attacks||!c.enemyAP)return advanceEnemyQueue();
    if(isInMeleeReach(t)){
      if(c.enemyAP<3)return advanceEnemyQueue();
      c.attacks++;c.enemyAP-=3;
      const pending=Rules.npcAttack(t,state.ac+c.guard,state,Math.random);
      const look=player.dir>0?1+player.row:4-player.row;
      const reaction=counterReaction(pending.hit,look,toward(t.x-player.x,t.y-player.y));
      nextAction('npcPunch',.56,{attacker:t,wind:.25,contact:false,pending,reaction});
      return;
    }
    const [to]=groundPaths(t,5,(p,n)=>-localRange(p,player)-n*.03-(window.traceWall(p,player)?2:0));
    if(!to)return advanceEnemyQueue();
    c.enemyAP--;t.moved=true;
    const from={x:t.x,y:t.y};
    nextAction('npcMove',stepLength({from,to})/HEX_DX*.66,{attacker:t,from,to});
  }
  function enter(){
    if(ACTIVE_ZONE_ID!=='stacksTenements')return;
    // A pre-nest save can be standing on either spawn.
    for(const t of getZoneHumanCombatants().filter(t=>t.isRat&&!t.dead)){
      if(localRange(t,player)>.5)continue;
      const free=t.cell.near.find(p=>freeGround(p,t)&&!window.traceWall(t,p));
      if(free){Object.assign(t,{x:free.x,y:free.y,cell:free,moved:true});syncNpcVisual(t);}
    }
  }
  function disturb(){
    if(ACTIVE_ZONE_ID!=='stacksTenements'||inBattle()||state.sneak||state.hp<=0||modal.open||state.ending)return false;
    const t=getZoneHumanCombatants().find(t=>t.isRat&&!t.dead&&isInMeleeReach(t));
    if(!t)return false;
    route=[];plan=null;swipe=null;maleMotion.cancelRoute();
    player.moving=false;player.step=-1;player.phase=0;
    provokeNpc(t);
    return startCombat(false,t);
  }
  return {load,draw,aim,sample,turn,marker,contains,occupies,examine,enter,disturb};
})();
