'use strict';
// One courtyard animal for wandering, interactions and encounters. The save contains only coordinates and cycle state,
// never a reference into the district's disposable hex graph.
const yardDog = (() => {
  let sheet,waitingFor=null;
  async function load() {
    [sheet] = await Promise.all([loadImage('Courtyard dog','art/dog.webp',60000),
      window.poseResponses?.load('Dog',dogAtlas.ppm)]);
  }

  const same = (p,q) => p.x === q.x && p.y === q.y;
  const distance = (p,q) => dist(p.x-q.x,p.y-q.y);
  const scale = () => HEX_DX / dogAtlas.stride.walk * armorSize / 148;
  const home = () => SERVANTS_ZONES[ACTIVE_ZONE_ID]?.dogStops;

  const here=()=>home()&&state?.dog||null;
  const occupies=c=>{const d=here();return d&&!d.dead&&distance(c,d)<46};
  function enter() {
    const stops = home();
    waitingFor=null;
    if (!stops) return;
    const start = activeNearest(...stops[0]);
    const d = state.dog ??= {
      x:start.x, y:start.y, dir:0, clip:'idle', phase:0, wait:1.3, stop:1, step:null
    };
    if(!d.isDog)Object.assign(d,{id:'yardDog',isDog:true,isNpc:true,skin:'Dog',
      key:npcKey(ACTIVE_ZONE_ID,'yardDog'),zoneId:ACTIVE_ZONE_ID,name:'Courtyard dog',
      hp:17,maxHP:17,ac:12,dt:0,dr:0,faction:'caravan',loot:{},dead:false});
    if(d.dead)return;
    // A map arrival or legacy save may place the player on a resting spot.
    if (distance(player,d)<48) {
      const cell = activeNearest(d.x,d.y).near.find(safe);
      if (cell) Object.assign(d,{x:cell.x,y:cell.y,step:null,wait:.7,clip:'idle',phase:0});
    }
  }

  function safe(cell) {
    if (companionPresentHere()&&distance(cell,state.companion)<54)return false;
    if (distance(cell,player)<70 || (player.moving && route.slice(0,3).includes(cell))) return false;
    return !Object.values(state.npcCombat || {}).some(a =>
      a.zoneId===ACTIVE_ZONE_ID && !a.dead && distance(cell,a)<58);
  }

  function begin(d,cell,clip) {
    const dx = cell.x-d.x, dy = cell.y-d.y;
    const dir = toward(dx,dy);
    if (d.clip!==clip || d.dir!==dir) d.phase=0;
    d.dir=dir;
    d.clip=clip;
    d.step={x:cell.x,y:cell.y,dx,dy,t:0};
  }

  function react(hit){
    const d=here();
    waitingFor=null;
    d.step=null;d.phase=0;d.clip='idle';d.wait=3;
    d.fleeSteps=d.hp>0?3:0;
    if(d.hp>0){
      if(hit&&typeof audio==='object')audio.play('recoil');
      spawnFloat16(d,hit?'Yelp!':'Ruff!','bark');
    }
  }

  function stay(seconds){waitingFor={dog:here(),until:now+seconds};}
  function interact(){
    waitingFor=null;
    const d=here();
    if(!d)return;
    if(d.dead)return examine();
    if(distance(player,d)>154||window.traceWall(player,d))return warn('The dog has moved away.');
    d.dir=toward(player.x-d.x,player.y-d.y);
    d.wait=2.5;
    update(d.assaulted?'The dog backs away, ears flat.':'A cold nose brushes your palm. The dog sniffs, then looks up.');
  }
  function examine(){
    const d=here();
    if(d)update(d.dead?'The courtyard dog lies still. Nothing to take.':
      'A wiry courtyard dog. '+(d.hp<d.maxHP?'Wounded and skittish.':'Alert, watching the crowd.'));
  }

  function tick(dt) {
    const stops=home(), d=state.dog;
    if (!stops || !d || d.dead || dt<=0) return;
    if(d.fleeSteps){
      // One short reaction after impact. No independent hostile queue entry.
      if(state.combat.action&&!state.combat.action.contact)return;
      if(d.step&&!safe(d.step))d.step=null;
      if(!d.step){
        const [to]=groundPaths(d,d.fleeSteps,(p,n)=>localRange(p,player)-.08*n);
        if(!to){d.fleeSteps=0;return;}
        begin(d,to,'run');
      }
    }else if(inBattle()||(waitingFor?.dog===d&&waitingFor.until>now))return;
    const at=activeNearest(d.x,d.y);
    const yieldPath=player.moving && (route.slice(0,3).includes(at) ||
      (d.step && route.slice(0,3).some(c=>same(c,d.step))));
    if (!d.fleeSteps&&(yieldPath || distance(player,d)<53 || (d.step && !safe(d.step)))) {
      // Yield before the player's next step. The animal never consumes an AP
      // or reserves an exit or a conversation anchor.
      const away=at.near.filter(c=>safe(c) && distance(c,d)<112 &&
        !window.isLosBlocked(d.x,d.y,c.x,c.y)).sort((a,b)=>distance(b,player)-distance(a,player))[0];
      if (away && (!d.step || !same(away,d.step))) {
        begin(d,away,'run');
        d.wait=.8;
      }
    }
    if (!d.step) {
      const stop=stops[d.stop];
      const goal=activeNearest(stop[0],stop[1]);
      if (at===goal) {
        d.stop=(d.stop+1)%stops.length;
        d.wait=stop[2];
      }
      if (d.wait<=0 && at!==goal) {
        const path=findPath(at,goal,player.cell);
        if (path.length && safe(path[0])) {
          const running=stop[3] && path.length>1 && d.clip!=='idle';
          begin(d,path[0],running?'run':'walk');
        } else {
          d.wait=.9;
          if (goal===player.cell) d.stop=(d.stop+1)%stops.length;
        }
      }
      if (!d.step) {
        if (d.clip!=='idle') d.phase=0;
        d.clip='idle';
        d.wait=Math.max(0,d.wait-dt);
        d.phase=(d.phase+dt/2.75)%1;
        return;
      }
    }
    const s=d.step;
    // One hex laterally and one diagonal represent the same ground distance.
    // Key progression follows distance, including through manual scale changes.
    const length=Math.hypot(s.dx,s.dy*HEX_DX*Math.sqrt(.75)/HEX_DY);
    const cycle=scale()*dogAtlas.stride[d.clip];
    const f=Math.min(1-s.t,dt*cycle/length/(d.clip==='walk'?.72:.425));
    s.t+=f;
    d.phase=(d.phase+length*f/cycle)%1;
    d.x+=s.dx*f;d.y+=s.dy*f;
    if (s.t>=1-1e-8) {
      d.x=s.x;d.y=s.y;d.step=null;
      if(d.fleeSteps&&!--d.fleeSteps){d.clip='idle';d.phase=0;}
    }
  }

  // Road animals retreat on the existing bystander turn, which owns
  // location and AP. Key the native eight poses to distance like the
  // courtyard animal. Never change a movingPose, collision or save.
  const flights=new WeakMap();
  function flight(d,a,u,distance,retreat){
    if(!retreat||reduced||d.dead||d.ko||d.slow||d.downed||d.prone){
      flights.delete(d);
      return;
    }
    const prev=flights.get(d);
    const turn=prev?.a===a?prev.u:0;
    const cycles=distance/(scale()*dogAtlas.stride.run);
    const phase=((prev?.phase||0)+Math.max(0,u-turn)*cycles)%1;
    const key=Math.round(phase*8);
    const delta=limit((key/8-phase)/Math.max(cycles,.001),-u,1-u);
    flights.set(d,{a,u,phase,key:key%8,dx:(a.to.x-a.from.x)*delta,dy:(a.to.y-a.from.y)*delta});
  }
  function sample(d,footprint=false) {
    // A road animal uses its own combatant and grid, never the save slot
    // of the Courtyard dog. Share the original atlas and physical scale.
    if(d.roadDog){
      // Keep the approved run fallback if the optional bite is unavailable.
      const a=state.combat.action;
      if(!footprint&&!d.dead&&!reduced&&a?.kind==='npcPunch'&&a.attacker===d)
        return ['run',Math.min(7,Math.floor(8*a.t/a.span)),d.x,d.y];
      const moving=d.movingPose&&!d.dead;
      const run=flights.get(d);
      if(run&&!d.dead&&!footprint&&!reduced&&!(d.hitT>0)&&
         (run.a===state.combat.action||run.a===d.escape?.seg)){
        return ['run',run.key,d.x+run.dx,d.y+run.dy];
      }
      return [moving?'walk':'idle',moving?(d.movingPose-1)%8:d.dead||reduced?0:Math.floor((window.fieldFidgets?.phase(d,2)||0)*8),d.x,d.y]
    }
    if (d.dead || (inBattle()&&!d.fleeSteps) || (reduced && d.clip==='idle')) return ['idle',0,d.x,d.y];
    if(d.clip==='idle'&&!d.step)return ['idle',Math.floor((window.fieldFidgets?.phase(d,2.75)||0)*8),d.x,d.y];
    const key=Math.round(d.phase*8);
    let x=d.x,y=d.y;
    if (d.step) {
      // Register the body at the sampled instant, so a planted pad is stationary
      // during the hold between sprite keys. Clamp at either end of the segment.
      const s=d.step;
      const length=Math.hypot(s.dx,s.dy*HEX_DX*Math.sqrt(.75)/HEX_DY);
      const delta=limit((key/8-d.phase)*scale()*dogAtlas.stride[d.clip]/length,-s.t,1-s.t);
      x+=s.dx*delta;y+=s.dy*delta;
    }
    return [d.clip,key%8,x,y];
  }

  function native(clip,key,d){
    const frames=dogAtlas.frames;
    return frames[clip]?.[key]?.[d]||frames.idle[0][d]||frames.idle[0][1];
  }
  function silhouette(g,ax,ay,d=here()){
    if(d?.roadDog&&!reduced&&window.roadModels?.draw(d,'bite',0,scale()/dogAtlas.ppm,
       256+d.x-ax,350+d.y-ay,g,state.combat.action,true))return;
    if(d?.roadDog&&window.roadModels?.response?.(d,scale()/dogAtlas.ppm,
       256+d.x-ax,350+d.y-ay,g,state.combat.action,reduced,roadImpact.rear,true))return;
    if(d?.roadDog&&window.sheetCast?.uses(d)&&sheetCast.draw(d,256+d.x-ax,350+d.y-ay,g))return;
    const [clip,key,x,y]=sample(d), k=scale()/dogAtlas.ppm;
    const pose=window.fieldMotion?.dogRest?.(d)||window.poseResponses?.frame('Dog',d);
    const [u,v,w,h,ox,oy]=(pose?.layers||native(clip,key,d.dir))[0];
    combatPages.blit(g,pose?.page||sheet,u,v,w,h,256+x-ax-ox*k,350+y-ay-oy*k,w*k,h*k);
  }
  function bounds(d=here()){
    if(!d)return;
    const [clip,key,x,y]=sample(d,true), k=scale()/dogAtlas.ppm;
    const [,,w,h,ox,oy]=native(clip,key,d.dir)[0];
    return d.dead?[x-w*k/2,y-h*k*.55,w*k,h*k*.8]:[x-ox*k,y-oy*k,w*k,h*k];
  }
  function marker(btn,d){
    const rect=bounds(d);
    if(!rect||!btn)return;
    const x=Math.round(rect[0]),y=Math.round(rect[1]),w=Math.round(rect[2]),h=Math.round(rect[3]);
    if(btn._dx===x&&btn._dy===y&&btn._dw===w&&btn._dh===h)return;
    btn._dx=x;btn._dy=y;btn._dw=w;btn._dh=h;
    btn.style.left=x+'px';btn.style.top=y+'px';btn.style.margin='0';btn.style.width=w+'px';btn.style.height=h+'px';
  }
  function aim(){
    const g=document.createElement('canvas');g.width=g.height=400;
    const [u,v,w,h]=dogAtlas.frames.idle[0][1][0], k=350/Math.max(w,h);
    g.getContext('2d').drawImage(sheet,u,v,w,h,200-w*k/2,200-h*k/2,w*k,h*k);
    return g;
  }
  function enqueue(list,d=here()) {
    if (!d || !sheet) return;
    const [clip,key,x,y]=sample(d);
    const pose=window.fieldMotion?.dogRest?.(d)||window.poseResponses?.frame('Dog',d);
    const [coat,ground]=pose?.layers||native(clip,key,d.dir);
    const draw=([u,v,w,h,ox,oy],k)=>combatPages.blit(ctx,pose?.page||sheet,u,v,w,h,x-ox*k,y-oy*k,w*k,h*k);
    list.push({y,actor:d.roadDog?d:undefined,draw:()=>{
      window.fieldFidgets?.see(d,x,y,armorSize*.6);
      if(d.roadDog&&!reduced&&window.roadModels?.draw(d,'bite',0,scale()/dogAtlas.ppm,x,y,ctx,state.combat.action))return;
      if(d.roadDog&&window.roadModels?.response?.(d,scale()/dogAtlas.ppm,
         x,y,ctx,state.combat.action,reduced,roadImpact.rear))return;
      if(d.roadDog&&window.sheetCast?.uses(d)&&sheetCast.draw(d,x,y,ctx))return;
      const k=scale()/dogAtlas.ppm;
      if(d.dead&&pose?.pose==='Back'&&window.fieldMotion?.den){
        ctx.save();ctx.globalAlpha*=.79;
        window.fieldMotion.den(ctx,'Dog',d.dir??1,x,y,k,d.fallT);
        ctx.restore();
      }
      window.actorGround2274(ctx,()=>draw(ground,2*k));
      ctx.save();
      if(d.dead&&!pose){
        const [u,v,w,h]=coat;
        ctx.translate(x,y-h*k*.19);ctx.rotate(Math.PI+.16);
        combatPages.blit(ctx,sheet,u,v,w,h,-w*k/2,-h*k*.41,w*k,h*k);
      }else{
        if(!d.dead&&tracked==='zactor:'+(d.roadDog?d.id:'yardDog')){ctx.shadowColor=yardMode16==='attack'?(d.hostile?'#ff3029':'#ffdc39'):'#c8ff74';ctx.shadowBlur=6;}
        draw(coat,k);
      }
      ctx.restore();
    }});
  }
  return {load,page:()=>sheet,enter,tick,enqueue,sample,flight,here,moving:()=>!!(here()?.step),occupies,react,stay,interact,examine,silhouette,marker,bounds,aim};
})();
