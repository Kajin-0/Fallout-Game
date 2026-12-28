// The game owns input, clock, gait events, route, position, AP and saves.
// The adapter reads the current hex and selects a pre-rendered full-body view.
window.PumpRig=(()=>{
 const R=Rig02,lib=R.library(rigIndex,rigArt),modes=R.suits;
 let chosen=1,selecting=1,owner,step,lastBearing=2,side=0,gather=320,carry=0,done=0,drawn={},badge;
 const suit=()=>modes[chosen],key=(name,q)=>name+'/'+q.id;
 function reset(){
   owner=player;step=null;ending=false;landed=0;lastBearing=heading(player.dir,player.row);side=done=carry=0;gather=320;
 }
 // A fresh click while the previous arrival is still loaded continues
 // that same foot. v9 resets its sound clock on a new navigation command.
 let landed=0,ending=false;
 const resume=()=>!done&&!step&&gather<=210.00001;
 const launch=()=>done?'w':resume()?(gather>=59.99999?'r':'w'):'s';
 function ahead(name=suit()){
   if(name==='v9'||!player)return [];
   const h=armorSize;
   let from=player.cell,d=lastBearing,i=resume()?landed:side;
   const list=[R.idle(h,d)];
   for(const pt of route.slice(0,3)){
     const e=R.bearing(from,pt);
     const motion=from===player.cell?(step?.mode||launch()):'w';
     list.push(R.clip(motion,h,d,e,i,0));
     if(motion==='r')list.push(R.clip('w',h,d,e,i,0));
     i=1-i;d=e;from=pt;
     list.push(R.clip('w',h,e,e,i,0),R.clip('e',h,e,e,i,0),R.idle(h,e));
   }
   if(!route.length)list.push(R.clip('e',h,d,d,i,0));
   return list;
 }
 const load=(name,q)=>lib.index[key(name,q)]?lib.load(key(name,q)):null;
 function starts(h,d){
    return Array.from({length:6},(_,e)=>R.clip('s',h,d,e,0,0));
 }
 function prepare(name,h,d){
    if(name==='v9')return [];
    return [R.idle(h,d),...starts(h,d)].map(q=>load(name,q));
 }
 function prepareLanding(name,h,d,foot,full=true){
   if(name==='v9')return;
   // Request short pickups first. A canceled path can be followed by a
   // fresh command as soon as the next frame, even on entering combat.
   for(const mode of full?['r','w']:['r'])for(let k=0;k<6;k++)load(name,R.clip(mode,h,d,(d+k)%6,foot,0));
 }
 function warm(){
   if(!player||!ready)return;
   if(owner!==player)reset();
   if(!step&&!player.moving&&!route.length&&gather>=320)lastBearing=heading(player.dir,player.row);
   const name=suit();if(name==='v9')return;
   for(const q of ahead(name))load(name,q);
   if(!route.length)prepare(name,armorSize,lastBearing);
 }
 function before(dt){
   if(player!==owner)reset();
   carry=dt*1000;
 }
 function enter(dest){
   if(step)return;
   const mode=launch();
   if(resume()){side=landed;done=1}
   ending=false;
   const out=R.bearing(player.cell,dest);
   step=R.clip(mode,armorSize,lastBearing,out,side,0);
   step.start=player.cell;step.end=dest;
   gather=320;warm();
 }
 function exit(extra){
   lastBearing=step.out;side=1-side;done++;step=null;
   gather=0;carry=Math.max(0,extra*320);
 }
 function after(){
   if(player.moving){
     if(!step&&route.length)enter(route[0]);
     if(step)step.ms=Math.max(0,320*(1-dist(player.x-step.end.x,player.y-step.end.y)/dist(step.start.x-step.end.x,step.start.y-step.end.y)));
     // Any cell might end the walk. Begin the six small decodes while
     // still on approach. Leave longer steps to the known route.
     if(step&&!ending&&step.ms>95&&suit()!=='v9'){
        ending=true;
        prepareLanding(suit(),armorSize,step.out,1-side,route.length===1);
        for(const q of ahead())load(suit(),q);
     }
   }else{
     if(step){lastBearing=step.out;step=null;gather=0}
     if(done){
        // Hostile range can clear an unfinished route. The last queued
        // step never ran, so its normal advance preparation was skipped.
        prepareLanding(suit(),armorSize,lastBearing,landed);
        done=0;side=0;prepare(suit(),armorSize,lastBearing);
     }
     gather=Math.min(320,gather+carry);
     // The game explicitly turns to the encounter target for a player
     // action. Carry this heading out of the labeled v9 animation. During
     // a reaction v9 preserves the previous facing, so leave it alone.
     const a=state.combat.action;
     if(a&&(a.kind==='punch'||a.kind==='kick')){
        const dir=heading(player.dir,player.row);
        if(dir!==lastBearing){lastBearing=dir;prepare(suit(),armorSize,dir)}
     }
   }
   // Keep the accessible target on the same bearing as the render,
   // including the final fraction of a scuttle or approach.
   if(chosen&&state.combat.active)positionFoe();
 }
 // Distribute v9's existing close-range screen space on the advancing
 // creature. Never move a stationary hero or its red hex away from its cell.
 // Interpolate from the same endpoints used by the game. Impact spacing
 // and AP coordinates stay exactly as they were in v9.
 function offset(from,to){
    if(!from||!to||!to.near.includes(from))return 0;
    const width=armorSize*(to.y===from.y?.63:.35);
    return Math.sign(to.x-from.x)*(width-Math.abs(to.x-from.x));
 }
 function enemyShift(){
    const c=state.combat;
    if(!c?.active)return 0;
    if(!chosen)return facing()*duelOffset();
    const a=c.action,f=c.foe.cell,p=player.cell;
    const mix=(x,y,u)=>x+(y-x)*Math.max(0,Math.min(1,u));
    if(a?.kind==='scuttle')return mix(offset(p,a.from),offset(p,a.to),a.t/a.span);
    if(player.moving&&route.length){
       const to=route[0];
       const k=dist(player.x-p.x,player.y-p.y)/dist(to.x-p.x,to.y-p.y);
       return mix(offset(p,f),offset(to,f),k);
    }
    return offset(p,f);
 }
 function heroShift(){return chosen?0:-facing()*duelOffset()}
 function land(extra){exit(extra);landed=side}
 function current(){
   const h=armorSize;
   if(step)return {...step,h,id:R.key(step.mode,h,step.inc,step.out,step.side)};
   if(gather<320)return R.clip('e',h,lastBearing,lastBearing,landed,gather);
   return R.idle(h,lastBearing);
 }
 function label(msg){
    if(!badge){
      badge=document.createElement('small');badge.id='rig-fallback';badge.setAttribute('role','status');
      badge.style.cssText='position:fixed;top:8px;right:12px;z-index:80;color:#eed198;font:bold 12px monospace;background:#181510e0;padding:5px 9px;border:1px solid #735937;pointer-events:none';
      document.body.append(badge);
    }
    if(badge.textContent!==msg)badge.textContent=msg;badge.hidden=!msg;
 }
 function paint(g,p,h,index,row){
   const q=current(),name=suit(),shift=0;
   if(chosen===0||index>8){
     const fallback=chosen!==0&&index>8;
     label(fallback?'v9 · armor action':'');
     drawn={id:'v9/'+R.dirs[row]+'/'+index,fallback,chosen:name};
     return false;
   }
   let r=lib.lookup(name,q);
   if(!r.bmp&&q.mode==='s'&&r.p.ms===0){
     const first=lib.lookup(name,R.idle(h,q.inc));
     if(first.bmp)r={...first,p:r.p};
   }
   if(!r.bmp){
     lib.stats.misses++;lib.load(r.id);
     const substitute=lib.lookup(name,R.idle(h,q.inc));
     if(!substitute.bmp){
        lib.load(substitute.id);label('v9 · loading');
        drawn={id:'v9/loading',fallback:true,missing:r.id};return false;
     }
     drawn={id:substitute.id+'@0',missing:r.id};r=substitute;label('Loading step');
   }else{
     label('');
     drawn={id:r.id+'@'+r.p.ms,ms:q.ms,side:q.side,offset:[r.p.dx,r.p.dy],shift};
   }
   R.draw(g,r,p.x+shift,p.y,h,()=>drawHex({x:0,y:0}));return true;
 }
 async function choose(which){
   const name=modes[which];selecting=which;
   if(name!=='v9')await Promise.all([...([current(),...ahead(name)].map(q=>load(name,q))),...(!player.moving?prepare(name,armorSize,lastBearing):[])]);
   if(selecting===which){chosen=which;warm();positionFoe()}
 }
 function menuLooks(){
   show('Pump Station 07   /   Local study','Field appearance',
     '1 · v9    /    2 · T-51b    /    3 · Blue 13. Change on the field or here.',
     R.names.map((name,j)=>[name,()=>{choose(j);hide()},j===chosen?'gold':'']),
     '<p class="sub">The new rig covers standing, walking and turning. Attacks and reactions use v9 armor, marked during playback. The character sheet still shows the v9 art.</p>','',menu);
 }
 async function prime(){
   // This idle is visible immediately, including when the user switches looks.
   await Promise.all([...prepare('armor',214,2),load('blue',R.idle(214,2))]);
 }
 return {warm,before,enter,land,after,paint,prime,reset,choose,menuLooks,current,
    active:()=>gather<320,heroShift,enemyShift,
    stats:lib.stats,snapshot:()=>({...drawn,chosen:suit(),misses:lib.stats.misses}),lib};
})();
