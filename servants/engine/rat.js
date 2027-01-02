'use strict';
// A nest is part of the district NPC ledger. Only its two inhabitants can wake each other.
const rats = (() => {
  let sheet;
  async function load(){
    [sheet]=await Promise.all([loadImage('Stacks rats','art/rat.webp',60000),
      window.poseResponses?.load('Rat',ratAtlas.ppm)]);
  }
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
    return ['idle',reduced?0:Math.floor((window.fieldFidgets?.phase(t,1.96)||0)*8)];
  }
  function native(clip,key,d){
    const frames=ratAtlas.frames;
    return frames[clip]?.[key]?.[d]||(clip==='fall'&&frames.fall?.at(-1)?.[d])||
      frames.idle[0][d]||frames.idle[0][1];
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
      const mark=state.combat.action.mark||player;
      x+=(mark.x-t.x)*reach;y+=(mark.y-t.y)*reach;
    }
    if(delta){
      const a=state.combat.action;
      x+=(a.to.x-a.from.x)*delta;y+=(a.to.y-a.from.y)*delta;
    }
    const pose=clip==='idle'&&window.poseResponses?.frame('Rat',t);
    const [body,shadow]=pose?.layers||native(clip,key,d);
    function layer([u,v,w,h,ox,oy],k){
      combatPages.blit(g,pose?.page||sheet,u,v,w,h,x-ox*k,y-oy*k,w*k,h*k);
    }
    const k=scale();
    if(t.prone&&!t.dead&&window.roadModels?.response?.(t,k,x,y,g,state.combat.action,
       reduced,roadImpact.rear,g!==ctx))return;
    if(t.dead&&window.fieldMotion?.ratEnding?.(g,t,d,x,y,k))return;
    if(g===ctx){
      if(t.dead&&(t.fallT??1)>.32){
        g.save();g.globalAlpha=.79;
        const age=t.fallT??1;
        const phase=window.fieldMotion?.den?.(g,'Rat',d,x,y,k,age);
        if((phase==null||phase===4)&&ratAtlas.frames.pool?.[0]?.[d]){
          layer(ratAtlas.frames.pool[0][d][0],k*(phase===4?1:Math.min(1,(age-.32)*2.5)));
        }
        g.restore();
      }
      window.actorGround2274(g,()=>layer(shadow,k*2));
    }
    layer(body,k);
  }
  function aim(){
    const a=document.createElement('canvas');a.width=a.height=400;
    const [x,y,w,h]=native('bite',2,1)[0],k=350/w;
    a.getContext('2d').drawImage(sheet,x,y,w,h,200-w*k/2,200-h*k/2,w*k,h*k);
    return a;
  }
  function examine(t){
    update(t.dead?'A dead rat. Nothing worth taking.':
      'The rat bares its teeth over a nest of greasy rags. '+examineCondition21(t.hp,t.maxHP));
  }
  function box(t){
    const [clip,key]=sample(t);
    const [,,w,h,x,y]=native(clip,key,t.dir??1)[0],k=scale();
    return {left:-x*k-5,top:-y*k-7,w:w*k+10,h:h*k+14};
  }
  function marker(btn,t){
    const b=box(t);
    Object.assign(btn.style,{zIndex:t.dead?0:1,width:b.w+'px',height:b.h+'px',marginLeft:b.left+'px',marginTop:b.top+'px'});
  }
  function contains(t,x,y){
    const b=box(t),u=x-t.x-b.left,v=y-t.y-b.top;
    return u>=0&&v>=0&&u<=b.w&&v<=b.h;
  }
  const localNest=()=>ACTIVE_ZONE_ID==='outerCourtyard'&&state.story?.courtBuildings;
  function occupies(cell){
    return localNest()&&['scrapRat','ragRat'].some(id=>{
      const t=state.npcCombat?.[npcKey(ACTIVE_ZONE_ID,id)];
      return t&&!t.dead&&localRange(cell,t)<.5;
    });
  }
  // Nest trouble does not enter the crime ledger. A mixed incident with
  // human casualties still goes through the ordinary witness path.
  const noticed=new WeakSet();
  function incident(targets,source){
    const rat=source?.isRat ? source : targets[0];
    if(!rat?.isRat||!targets.every(t=>t.isRat||t===player))return false;
    const c=state.combat;
    if(!c.active||noticed.has(c.checkpoint))return true;
    if(c.checkpoint)noticed.add(c.checkpoint);
    const timid=getNpcCombatant('stServant2');
    if(timid&&!timid.dead&&!timid.hostile&&seesIncident(timid,rat,2.3)&&Math.random()<.48)
      seekCover(timid,rat,1);
    const runner=getNpcCombatant('vexStacks');
    if(able(runner))window.castMotion?.intervention(runner);
    if(able(runner)&&seesIncident(runner,rat,4))
      spawnFloat16(runner,'Out of the sacks!','bark');
    return true;
  }
  const able=t=>t&&!t.dead&&t.hp>0&&!t.ko&&!t.stun&&!t.escape&&!t.hostile&&!t.assaulted&&!t.blind;
  const engaged=t=>t?.isRat&&t.hostile&&!t.watch&&!t.dead&&t.hp>0;
  // A Bell runner will risk a cartridge to finish a wounded pest, but
  // never fires across the courier or another resident to do it.
  function lane(from,t,v){
    if(!seesIncident(from,t,Math.min(4,goods.pistol.weapon.range)))return false;
    const dx=t.x-from.x,dy=t.y-from.y,den=dx*dx+dy*dy;
    if(den<1)return false;
    return ![player,companionPresentHere(),...getZoneHumanCombatants()].some(b=>{
      if(!b||b===v||b===t||b.dead)return false;
      const u=limit(((b.x-from.x)*dx+(b.y-from.y)*dy)/den,0,1);
      return localRange(b,{x:from.x+dx*u,y:from.y+dy*u})<.55;
    });
  }
  // One response per enemy round. Reserve five AP for the shot and
  // spend at most two finding a safe line, even when more AP are available.
  function support(){
    const c=state.combat;
    if(!c.ratsActed||c.turn!=='enemy')return false;
    c.ratsActed=false;
    const v=getNpcCombatant('vexStacks'),enemies=getLivingHostiles();
    if(!able(v)||v.weapon!=='pistol'||v.apMax<5||!v.loot.ammo||enemies.some(t=>!t.isRat))return false;
    const mark=enemies.filter(t=>engaged(t)&&t.hp<t.maxHP&&seesIncident(v,t,4))
      .sort((a,b)=>localRange(v,a)-localRange(v,b))[0];
    if(!mark)return false;
    const steps=Math.min(2,v.apMax-5);
    const path=lane(v,mark,v)?[]:groundPaths(v,v.slow?Math.floor(steps/2):steps,
      (p,n)=>(lane(p,mark,v)?6:0)-localRange(p,mark)-.03*n);
    // A stationary worker's home may be off-grid. Walk the connecting
    // segment as a paid step instead of jumping over the nearest hex.
    if(path.length&&localRange(v,path[0])>1.05){
      path.pop();
      path.unshift({x:v.cell.x,y:v.cell.y});
    }
    return nextHelp(v,mark,path);
  }
  function nextHelp(v,mark,path){
    if(!able(v)||!engaged(mark))return false;
    if(lane(v,mark,v)){
      v.dir=toward(mark.x-v.x,mark.y-v.y);v.attackPose='shoot';
      nextAction('ratStrike',.62,{attacker:v,mark,wind:.24});
    }else{
      const to=path.shift();
      if(!to||!freeGround(to,v)||localRange(v,to)>1.05||window.traceWall(v,to))return false;
      v.moved=true;v.movingPose=1;v.dir=toward(to.x-v.x,to.y-v.y);
      const from={x:v.x,y:v.y};
      nextAction('ratStep',stepLength({from,to})/HEX_DX*.46,{attacker:v,mark,from,to,path});
    }
    syncNpcVisual(v);
    return true;
  }
  function tickHelp(a,dt){
    const {attacker:v,mark:t}=a;
    a.t+=dt;
    if(a.kind==='ratStep'){
      const u=Math.min(1,a.t/a.span);
      for(const k of ['x','y'])v[k]=a.from[k]+(a.to[k]-a.from[k])*u;
      v.movingPose=u<1?(typeof combatWalkPose==='function'?combatWalkPose(v,a,u):1+Math.floor(8*u)):0;
      syncNpcVisual(v);
      if(u<1)return;
      v.cell=activeNearest(v.x,v.y);
      if(nextHelp(v,t,a.path))return;
    }else{
      if(!a.contact&&a.t>=a.wind){
        a.contact=true;
        if(able(v)&&engaged(t)&&v.weapon==='pistol'&&v.loot.ammo&&lane(v,t,v)){
          v.loot.ammo--;
          window.castMotion?.released(a);
          audio.play(weaponSfx2274(v.weapon).fire);
          const {hit,damage}=Rules.npcAttack(v,t.ac,t,Math.random);
          spawnFloat16(t,hit?'−'+damage:'MISS',hit?'info':'miss');
          if(hit){
            t.hp=Math.max(0,t.hp-damage);t.hitT=.28;
            audio.play(t.hp>0?'bulletHit':'impact');
            if(!t.hp){
              Object.assign(t,{dead:true,hostile:false,fallT:0,attackPose:null});
              defeatReward(t,'Vex');
              syncNpcVisual(t);
            }
          }
          update(hit?'Vex shoots the rat for '+damage+'.':'Vex misses the rat.');
        }
      }
      if(a.t<a.span)return;
      v.attackPose=null;
    }
    if(!hasEngagedHostile())return leaveBattle('The sacks are quiet again.');
    finishAllies();
  }
  function turn(t){
    const c=state.combat;
    c.ratsActed=true;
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
    if(!localNest())return;
    // A pre-nest save can be standing on either spawn.
    for(const t of getZoneHumanCombatants().filter(t=>t.isRat&&!t.dead)){
      if(!inBattle()||t.watch){t.hostile=true;t.watch=true;}
      if(localRange(t,player)>.5)continue;
      const free=t.cell.near.find(p=>freeGround(p,t)&&!window.traceWall(t,p));
      if(free){Object.assign(t,{x:free.x,y:free.y,cell:free,moved:true});syncNpcVisual(t);}
    }
  }
  function disturb(){
    if(!localNest()||inBattle()||state.hp<=0||modal.open||state.ending)return false;
    const t=getZoneHumanCombatants().find(r=>r.isRat&&!r.dead&&isInMeleeReach(r)&&
      (!state.sneak||!window.fo2WithinPerception2274||window.fo2WithinPerception2274(r,player,{frontCap:4,backCap:2})));
    if(!t)return false;
    route=[];plan=null;swipe=null;maleMotion.cancelRoute();
    player.moving=false;player.step=-1;player.phase=0;
    provokeNpc(t);
    return startCombat(true,t);
  }
  return {localNest,page:()=>sheet,load,draw,aim,sample,turn,marker,contains,occupies,examine,enter,disturb,incident,support,tickHelp};
})();

// Small private sheet bank for three field actors without a deployed
// remaster. The attack clock belongs to the combat queue. No action waits
// for a decode, pose, impact callback or recovery frame.
const roadFauna=(()=>{
  const forms={
    Gecko:{contact:4,foot:6,center:8,damage:[2,5]},
    PigRat:{contact:2,foot:5,center:0,damage:[2,4]},
    Deathclaw:{contact:5,foot:9,center:10,damage:[8,16]}
  };
  const page=new Image();
  let bank={};
  // Populated by the private update builder. The sheet has transparent
  // gutters and keeps the original NE, E, SE, SW, W, NW row order.
  function install(frames,source){
    bank=frames;
    page.src=source;
  }
  const has=skin=>Object.hasOwn(forms,skin);
  const damage=t=>t.young?[3,6]:forms[t.skin].damage;
  const scale=t=>armorSize/62*(t.scale||1);
  function sample(t,paint=false){
    const a=state.combat.action;
    const clips=bank[t.skin],form=forms[t.skin];
    if(!clips||!form)return;
    const grounded=paint&&(t.dead||t.prone);
    const d=(grounded?t.downDir:null)??t.dir??1;
    let name='idle',phase=0;
    if(t.dead||t.prone){
      const age=t.fallT??1;
      name=!reduced&&age<.27&&clips.fall?'fall':'down';
      phase=name==='fall'?age/.27:0;
    }else if(!reduced){
      if(t.hitT>0){name='hit';phase=1-t.hitT/.28}
      else if(a?.attacker===t&&a.kind==='npcPunch'){
        name='attack';
        const at=form.contact/(clips.attack?.length/6||1);
        phase=a.t<a.wind?at*a.t/a.wind:at+(1-at)*(a.t-a.wind)/(a.span-a.wind);
      }else if(a?.attacker===t&&a.kind==='npcMove'){
        name='walk';phase=a.t/a.span;
      }else if(t.movingPose){name='walk';phase=(t.movingPose-1)/8}
      else phase=window.fieldFidgets?.phase(t,1.9)||0;
    }
    // Additional view strips are presentation only. The original C01
    // sample still controls hover, aim, projectile and silhouette bounds.
    if(grounded&&t.faceDown&&clips.downFront){
      name=name==='fall'&&clips.fallFront?'fallFront':'downFront';
    }
    if(paint&&!reduced&&!t.dead&&(t.skin==='Gecko'||t.skin==='Deathclaw')){
      const acting=a?.attacker===t;
      if(acting&&a.kind==='npcStand'&&clips.rise){
        name=t.faceDown&&clips.riseFront?'riseFront':'rise';phase=a.t/a.span;
      }else if(!t.prone&&name==='walk'&&t.breaking&&clips.run){
        name='run';phase=acting?a.t/a.span:((t.movingPose-1)%8)/8;
      }else if(name==='idle'&&(a?.target===t||a?.mark===t)&&a.pending?.hit===false&&clips.dodge){
        name='dodge';phase=a.t/a.span;
      }else if(name==='hit'&&clips.rear&&roadImpact.rear(t)){
        name='rear';
      }
    }
    const keys=clips[name],n=(keys?.length||0)/6;
    const i=Math.min(n-1,Math.max(0,Math.floor(phase*n)));
    // A missing direction or a shorter bank may hold a native pose only.
    // Rising keys share the standing foot registration. Key zero is
    // still the grounded pose. The unpainted target box stays unchanged.
    const rising=name==='riseFront'||name==='rise';
    const rest=(t.dead||t.prone)&&!(rising&&i>0);
    const cell=keys?.[d*n+i]||(rest&&clips.down?.[d])||clips.idle?.[d*(clips.idle.length/6)]||clips.idle?.[0];
    if(!cell)return;
    const [u,v,w,h,c,b]=cell;
    const dx=rest?0:form.center*[.5,1,.5,-.5,-1,-.5][d];
    const k=scale(t);
    return {name,i,u,v,w,h,k,left:-(c+dx)*k,top:-(rest?h*.55:b-form.foot)*k};
  }
  function draw(t,x,y,g){
    const f=sample(t,true);
    if(!f||!page.naturalWidth)return;
    if(t.skin==='Deathclaw'&&window.restoredCast?.draw(t,'Body',f.name,
      ((t.dead||t.prone)?t.downDir:null)??t.dir??1,f.i,f.k,x,y,g))return;
    if(t.skin==='Gecko'&&window.roadModels?.draw(t,f.name,f.i,f.k,x,y,g,state.combat.action,g!==ctx))return;
    g.drawImage(page,f.u,f.v,f.w,f.h,Math.round(x+f.left),Math.round(y+f.top),f.w*f.k,f.h*f.k);
  }
  function box(t){
    const f=sample(t);
    if(!f)return {left:-28,top:-48,w:56,h:56};
    return {left:f.left-3,top:f.top-3,w:f.w*f.k+6,h:f.h*f.k+6};
  }
  function marker(btn,t){
    const b=box(t);
    Object.assign(btn.style,{zIndex:t.dead?0:1,width:b.w+'px',height:b.h+'px',marginLeft:b.left+'px',marginTop:b.top+'px'});
  }
  function contains(t,x,y){
    const b=box(t),u=x-t.x-b.left,v=y-t.y-b.top;
    return u>=0&&u<=b.w&&v>=0&&v<=b.h;
  }
  function aim(t){
    const scan=document.createElement('canvas');scan.width=scan.height=400;
    const cell=bank[t.skin]?.idle?.[0];
    if(cell&&page.naturalWidth){
      const [u,v,w,h]=cell,k=350/Math.max(w,h);
      scan.getContext('2d').drawImage(page,u,v,w,h,200-w*k/2,200-h*k/2,w*k,h*k);
    }
    return scan;
  }
  return {install,has,damage,sample,draw,marker,contains,box,aim};
})();
