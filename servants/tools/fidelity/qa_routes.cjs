'use strict';
// Exercise the real attack command, inventory path, counter roll, game clock
// and draw call. Inputs differ only in loadout, opponent and elapsed time.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const look=process.env.LOOK||'';assert(['','A','B','C','D'].includes(look));
const [file,out,op='fire',acts='Vault',weapons='pistol',dirs='1',rates='25']=process.argv.slice(2);

async function run(){
 const online=file.startsWith('http'),url=online?file:pathToFileURL(file).href;
 const root=new URL(url);
 if(online&&!['localhost','127.0.0.1','[::1]'].includes(root.hostname))throw Error('Use isolated loopback');
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const trained=process.env.TRAINED==='1';
 const report={op,trained,errors:[],external:[],trials:[]};
 try{
  const page=await browser.newPage({offline:!online,viewport:{width:1536,height:896}});
  page.on('pageerror',e=>report.errors.push(e.message.slice(0,180)));
  await page.route(/^https?:/,r=>{
   const u=new URL(r.request().url());
   if(online&&u.origin===root.origin)return r.continue();
   report.external.push(u.origin);return r.abort();
  });
  if(process.env.M01_FIXTURE==='1'){
   assert.equal(new URL(url).pathname,'/playtest.html');
   await page.addInitScript(()=>window.__mapperFixture=true);
  }
  await page.goto(url,{timeout:120000});
  await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:120000});
  await page.evaluate(()=>{
   const old=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=cb=>cb===frame?0:old(cb);
   const draw=drawCast,sound=audio.play.bind(audio),strike=makeImpact;
   // Record the actual class delivered to the rasterizer after the
   // logical pose has passed through its controller and appearance.
   const frameDraw=maleMotion.draw;
   let hero=false;
   maleMotion.draw=(...a)=>{
    if(hero)window.visibleFrame=a[3];
    return frameDraw(...a);
   };
   drawCast=(...a)=>{
    if(a[6]){window.lastHero=a.slice(0,6);window.visibleFrame=null;hero=true}
    try{return draw(...a)}finally{if(a[6])hero=false}
   };
   audio.play=(key,...args)=>{
    if(window.audit)window.audit.cues.push([key,state.combat.action?.t]);
    return sound(key,...args);
   };
   // Delayed rockets commit through release. Log that clock explicitly,
   // not the later blast or a fumble delegated to makeImpact.
   if(typeof rocketFire==='function'){
    const launch=rocketFire;
    rocketFire=(a,...args)=>{
     const result=launch(a,...args);
     if(window.audit)window.audit.events.push(['rocketRelease',a.t,a.wind,0,0]);
     return result;
    };
   }
   makeImpact=a=>{
    const hp=state.hp,foe=state.combat.foe.hp;
    const answer=strike(a);
    if(window.audit)window.audit.events.push([a.kind,a.t,a.wind,hp-state.hp,foe-state.combat.foe.hp]);
    return answer;
   };
  });
  const selection=op==='primary'&&weapons==='all'
   ?await page.evaluate(()=>Object.keys(goods).filter(id=>goods[id].weapon&&goods[id].equippable!==false))
   :weapons.split(',');
  assert(selection.length);
  for(const actor of acts.split(',')){
   for(const id of selection){
    await page.evaluate(async ({actor,id})=>{await window.actorTakes?.prepare(actor,id)},{actor,id});
    for(const d of [...dirs].map(Number))for(const hz of rates.split(',').map(Number)){
     const r=await page.evaluate(({op,actor,id,d,hz,look,trained})=>{
      const must=(v,m)=>{if(!v)throw Error(m+' '+[op,actor,id,d,hz])};
      window.audit=null;
      const receive=op==='hit1'||op==='hit2';
      const miss=op==='counter',aimed=op==='fire'||op==='aim'||op==='reachAim',burst=op==='burst';
      Math.random=()=>miss?.96:.12;
      restart();hide();Appearance.apply(look);setSize(148);
      const skill=goods[id].weapon.skill;
      if(trained)state.profile.skills={...state.profile.skills,[skill]:100};
      const c=state.combat;
      const drops=()=>state.drops.filter(k=>k.id===id).map(k=>[k.qty,k.x,k.y,k.cellIdx]);
      const arm=actor==='Vault'?null:actor==='T51b'?'power':actor.toLowerCase();
      if(arm)state.bag[arm]=1;
      wear(state,arm);
      must(actor===playerSkin(),'wear '+playerSkin());
      const dx=t=>t.x-player.x,dy=t=>t.y-player.y;
      const norm=t=>Math.hypot(dx(t),dy(t)*2.31);
      const incoming=op==='hit2'?(d+3)%6:d;
      const opts=cells.filter(t=>norm(t)>1&&toward(dx(t),dy(t))===incoming).sort((a,b)=>norm(a)-norm(b));
      let dest=opts.find(t=>!window.traceChannel(player,t,'interact'));
      // Use a clear lane beyond the blast radius. An adjacent grenade
      // can legitimately interrupt the throw with the actor's own fall.
      const area=goods[id].weapon.aoe;
      if(op==='primary'&&area&&!goods[id].weapon.cone){
       const next=u=>u?.near.find(t=>toward(t.x-u.x,t.y-u.y)===d&&!window.traceWall(u,t));
       for(const from of [player.cell,...cells]){
        let target=from;
        for(let i=0;i<area+2;i++)target=next(target);
        if(!target||window.traceChannel(from,target,'interact'))continue;
        Object.assign(player,{cell:from,x:from.x,y:from.y});
        dest=target;
        break;
       }
      }
      if(op==='reach'||op==='reachAim'){
       must(['spear','sharpenedSpear'].includes(id),'unsupported reach');
       const next=u=>u?.near.find(t=>toward(t.x-u.x,t.y-u.y)===d&&!window.traceWall(u,t));
       const from=[player.cell,...cells].find(u=>next(next(u))&&!window.traceChannel(u,next(next(u)),'interact'));
       must(from,'missing extended lane');
       dest=next(next(from));
       Object.assign(player,{cell:from,x:from.x,y:from.y});
      }
      let arrival=null;
      if(op==='walk'){
       // Locate a connected strip with two open cells and an enemy
       // standing on the next one. Navigate through the real route owner.
       const starts=[player.cell,...cells.slice().sort((a,b)=>norm(a)-norm(b))];
       const next=u=>u?.near.find(t=>toward(t.x-u.x,t.y-u.y)===d&&!window.traceWall(u,t));
       for(const from of starts){
        const first=next(from),end=next(first),target=next(end);
        if(!target||window.traceChannel(end,target,'interact'))continue;
        const free=findPath(from,end,target);
        if(free.length!==2||free[0]!==first)continue;
        Object.assign(player,{cell:from,x:from.x,y:from.y});
        arrival=end;dest=target;break;
       }
       must(arrival,'no open path');
      }
      must(dest,'missing neighbor');
      Object.assign(c.foe,{cell:dest,x:dest.x,y:dest.y,engaged:true,hp:1500});
      state.bag[id]=1;state.active=0;
      must(equip(state,id,0),'equip');must(handAction(state)===id,'hand');
      const mag=weaponState(id);
      mag.rounds=magazineCapacity18(goods[id].weapon);mag.gunMode=op==='primary'?modes18(id)[0]:aimed?1:burst?3:0;
      must(startCombat(false,c.foe)&&c.turn==='player','engage '+c.turn);
      const r=window.audit={actor,id,d,hz,op,poses:[],cues:[],events:[],where:[player.x,player.y,dest.x,dest.y],
       before:[c.ap,state.hp,c.foe.hp,mag.rounds],appearance:state.appearance};
      if(arrival){
       const stateOf=()=>[player.x,player.y,player.dir,player.row,player.phase,
                            player.step,player.moving,c.ap,c.freeMoveAP,mag.rounds];
       navigate(arrival);
       must(player.moving&&route.length===2,'route failed');
       r.steps=[];r.movement=[];
       const count=armorSize===96?16:8;
       for(let j=0;j<2*hz&&player.moving;j++){
        advance(1/hz);
        r.steps.push(stateOf());
        if(!player.moving)break;
        const index=Math.floor(player.phase*count)%8;
        if(index===r.movement.at(-1)?.[0])continue;
        renderScene16();
        const hero=window.lastHero;
        must(hero[0]===actor&&hero[1]===d,'unexpected view '+hero);
        r.movement.push([index,hero[2],hero.slice(3)]);
       }
       must(!player.moving&&player.cell===arrival,'missed destination');
       must(c.ap===r.before[0]-2,'changed cost '+c.ap);
      }
      if(op==='cast'||op==='lob')r.startStack=[state.bag[id],drops()];
      if(miss||receive){
       player.dir=d<3?1:-1;player.row=d<3?d-1:4-d;
       endTurn();
       for(let i=0;i<3*hz&&!c.action?.reaction;i++)battleTick(1/hz);
       must(c.action?.reaction===(receive?op:'dodge'),'counter '+[c.turn,c.action?.kind,c.action?.reaction,c.enemyAP,r.where]);
      }else{
       attackTarget();
       if(aimed){const part=document.querySelector('[data-part="tail"]');must(part&&!part.disabled,'aim');part.click()}
      }
      const a=c.action;
      must(a&&a.wind,'strike '+JSON.stringify([c.queue?.id,c.turn,c.ap,c.action?.kind,r.where]));
      r.info=[a.kind,a.wind,a.span,a.high,a.mode?.name,a.mode?.weapon,a.reaction];
      let last=null;
      for(let i=0;i<2.5*hz&&c.action===a;i++){
       if(op==='cast'&&!r.release&&a.t>=a.motion.release){
        r.release=[a.motion.release,a.t,a.contact,state.bag[id],drops()];
       }
       const pose=pose18(player,c,playerCell(actor,poseFor(player,c)));
       if(last!==pose){
        renderScene16();const hero=window.lastHero;
        must(hero&&hero[0]===actor&&hero[1]===d&&hero[2]===pose,'paint '+[hero,pose,d]);
        const record=[pose,a.t,a.contact,hero.slice(3)];
        if(['rocketLauncher','flamer'].includes(id)&&!miss)record.push(a.muzzlePt||null);
        if(['huntingRifle','laserRifle','combatShotgun'].includes(id)&&!miss){
         record.push(window.visibleFrame);
        }
        r.poses.push(record);last=pose;
       }
       battleTick(1/hz);
      }
      must(a.contact&&r.events.length===1,'contact '+JSON.stringify(r.events));
      if(op==='lob'||id==='rocketLauncher')r.blasts=(c.blasts||[]).map(b=>[b.x,b.y,b.r,b.fire]);
      if(op==='cast'||op==='lob')r.endStack=[state.bag[id]||0,drops()];
      r.after=[c.ap,state.hp,c.foe.hp,mag.rounds,player.x,player.y,handAction(state)];
      window.audit=null;
      return r;
     },{op,actor,id,d,hz,look,trained});
     report.trials.push(r);
     if(op==='primary'){
      // Cross-family smoke check. The named operations below additionally
      // pin variant-specific release, exposure and ammunition behavior.
      assert(r.poses.length);
      assert.equal(r.events.length,1);
      assert.equal(r.events[0][1],r.info[1]);
      assert(r.after[0]<r.before[0]);
      continue;
     }
     if(op==='hit1'||op==='hit2'){
      assert.equal(r.info.at(-1),op);
      assert.equal(r.events.length,1);
      assert.equal(r.events[0][4],0);
      assert.equal(r.before[3],r.after[3]);
      assert(r.poses.some(p=>p[2]));
      const family=({pistol223:'pistol',plasmaPistol:'pistol',sharpenedSpear:'spear',throwingSpear:'spear',
       ripper:'knife',m60:'heavy',flamer:'heavy',vindicatorMinigun:'minigun',laserRifle:'huntingRifle',combatShotgun:'huntingRifle'})[id]||id;
      const prior=actor==='Combat'&&['pistol','spear','huntingRifle','smg10'].includes(family);
      const offset=op==='hit1'?0:actor==='Vault'?6:2;
      const order=actor==='Vault'?[0,1,2,3,4,5]:[0,1,0];
      const names=order.map(x=>process.env.TAKES&&!prior?'@'+family+'/React:'+(offset+x):
                             prior?family+'/React:'+(offset+x):200+offset+x);
      if(actor==='T51b'&&family==='huntingRifle'&&process.env.POWER_BASE){
       assert(!process.env.TAKES);
       assert.deepEqual(r.poses.filter(p=>p[2]).slice(0,3).map(p=>p[0]),
                        order.map(x=>'@huntingRifle/React:'+(offset+x)));
       continue;
      }
      if(process.env.TAKES&&process.env.FULL_HIT&&['Combat','Metal','Leather','Jacket','T51b'].includes(actor)){
       const base=op==='hit1'?0:5;
       const idle=family==='knife'?'@knife/Thrust:0':family==='spear'?'spear/Ready:0':
        (['heavy','minigun','rocketLauncher'].includes(family)?'@':'')+family+'/Idle:0';
       const expected=[0,1,2,3,4].map(i=>'@'+family+'/Reel:'+(base+i)).concat(idle);
       const contact=r.poses.filter(p=>p[2]);
       assert.deepEqual(contact.slice(0,6).map(p=>p[0]),expected);
       assert.equal(contact[0][1],r.events[0][1]);
       continue;
      }
      const received=r.poses.filter(p=>p[2]).slice(0,names.length);
      assert.deepEqual(received.map(p=>p[0]),names);
      assert.equal(received[0][1],r.events[0][1]);
      continue;
     }
     if(op==='walk'){
      assert.equal(r.movement.length,8);
      assert.deepEqual(r.movement.map(x=>x[0]),[0,1,2,3,4,5,6,7]);
      if(process.env.TAKES&&['m60','flamer','rocketLauncher','ripper'].includes(id)){
       const family=id==='ripper'?'knife':['flamer','m60'].includes(id)?'heavy':id;
       assert.deepEqual(r.movement.map(x=>x[1]),r.movement.map(x=>'@'+family+'/Walk:'+x[0]));
      }
     }
     if(['spear','sharpenedSpear'].includes(id)&&op!=='counter'){
      const long=op==='reach'||op==='reachAim';
      const aimed=op==='aim'||op==='fire'||op==='reachAim';
      const name=r.poses[0][0].split(':')[0];
      const prefix=process.env.TAKES?'@':'';
      assert(['Low','Thrust','Near'].some(k=>name===prefix+'spear/'+k));
      assert.deepEqual(r.info.slice(0,3),['punch',.3,.9]);
      assert.deepEqual(r.poses.map(p=>p[0]),Array.from({length:9},(_,i)=>name+':'+i));
      assert.equal(r.poses[3][1],r.events[0][1]);
      assert.equal(r.poses[3][2],true);
      assert.equal(r.before[0]-r.after[0],4+Number(aimed)+(op==='walk'?2:0));
      if(long)assert(Math.hypot(r.where[2]-r.where[0],(r.where[3]-r.where[1])*2.31)>125);
     }
     if(['huntingRifle','laserRifle','combatShotgun'].includes(id)&&op!=='counter'){
      const high=op==='fire'||op==='aim',burst=op==='burst';
      assert.equal(r.events[0][1],5*(high?.085:.076));
      assert.equal(r.before[3]-r.after[3],burst?3:1);
      const name='huntingRifle',up=name+(high?'/RaiseHigh:':'/Raise:'),shot=name+(high?'/FireHigh:':'/Fire:');
      const order=[0,1,2,3,4].map(i=>up+i);
      const fired=(burst?[0,1,2,3,4,5,6,7]:[0,1,6,7]).map(i=>shot+i);
      const lower=process.env.RETURNS&&!high?
       Array.from({length:actor==='Vault'?6:5},(_,i)=>'@huntingRifle/Lower:'+i):order.slice().reverse();
      const series=[...order,...fired,...lower];
      assert.deepEqual(r.poses.map(t=>t[0]),series);
      const prefix=process.env.TAKES&&actor==='Vault'?'@':'';
      assert.deepEqual(r.poses.map(t=>t[4]),series.map(k=>k.startsWith('@')?k:prefix+k));
      assert.equal(r.poses[5][1],r.events[0][1]);
      if(op==='walk')assert(r.movement.every(([,pose])=>pose.startsWith(name+'/Walk:')||pose.startsWith(name+'/Stop')));
     }
     if(['m60','flamer'].includes(id)&&op!=='counter'){
      const high=op==='fire'||op==='aim',burst=op==='burst';
      assert.equal(r.events[0][1],high?.355:.29);
      assert.equal(r.before[3]-r.after[3],burst?10:1);
      if(process.env.TAKES){
       const name=id==='flamer'?'Flame':burst?'Burst':'Single';
       const expect=[['Raise',5],[name,burst?7:4],['Lower',6]].flatMap(([key,n])=>
        Array.from({length:n},(_,i)=>'@heavy/'+key+':'+i));
       assert.deepEqual(r.poses.map(p=>p[0]),expect);
       assert.equal(r.poses[5][1],r.events[0][1]);
       assert.equal(r.poses[5][2],true);
       if(id==='flamer'){
        const p=r.poses[5][4];
        assert(p?.length===2&&p.every(Number.isFinite));
        assert.deepEqual(r.poses[6][4],p);
       }
       if(burst){
        for(const k of [0,2,4]){
         const start=r.poses[5+k][1]-r.events[0][1];
         const end=r.poses[6+k][1]-r.events[0][1];
         const cue=.065*k;
         // Check the visible flash at the actual tick delivering the sound.
         const tick=Math.ceil(cue*hz-1e-6)/hz;
         assert(start<=tick+1e-6&&end>=tick-1e-6);
         assert(Math.abs(start-cue)<=.040001);
        }
       }
      }
     }
     if(id==='rocketLauncher'&&op!=='counter'){
      const high=op==='fire'||op==='aim';
      assert.equal(r.events[0][1],high?.355:.29);
      assert.equal(r.before[3]-r.after[3],1);
      assert.equal(r.cues.filter(p=>p[0]==='explosion').length,1);
      if(process.env.TAKES){
       const expect=[['Raise',5],['Launch',7],['Lower',6]].flatMap(([key,n])=>
        Array.from({length:n},(_,i)=>'@rocketLauncher/'+key+':'+i));
       assert.deepEqual(r.poses.map(p=>p[0]),expect);
       assert.equal(r.poses[6][1],r.events[0][1]);
       assert.equal(r.poses[6][2],true);
       const muzzle=r.poses[6][4];
       assert(muzzle?.length===2&&muzzle.every(Number.isFinite));
       assert.deepEqual(r.poses[7][4],muzzle);
      }
     }
     if(id==='ripper'&&op!=='counter'){
      const aimed=op==='fire'||op==='aim';
      assert.deepEqual(r.info.slice(0,3),['punch',aimed?.355:.29,aimed?1.01:.875]);
      assert.equal(r.info[5],id);
      assert.equal(r.events[0][1],r.info[1]);
      assert.equal(r.before[0]-r.after[0],(aimed?5:4)+(op==='walk'?2:0));
      assert(!r.poses.some(p=>/Slash|Throw/.test(p[0])));
      if(process.env.TAKES){
       assert.deepEqual(r.poses.map(p=>p[0]),Array.from({length:10},(_,i)=>'@knife/Thrust:'+i));
       assert.equal(r.poses.find(p=>p[2])[0],'@knife/Thrust:4');
      }
     }
     if(op==='fire'&&['pistol','pistol223'].includes(id)){
      assert.equal(r.events[0][1],.355);
      if(process.env.TAKES){
       const mapped=r.poses.filter(p=>String(p[0]).startsWith('@pistol/Fire'));
       assert.deepEqual(mapped.map(p=>p[0]),[0,1,2,3,4].map(i=>'@pistol/Fire:'+i));
       assert.equal(mapped[1][1],.355);assert.equal(mapped[1][2],true);
       assert.equal(mapped[0][2],false);
      }
     }
     if(op==='lob'){
      assert.deepEqual(r.info.slice(0,3),['punch',.32,.58]);
      assert.equal(r.info[4],'Throw');
      assert.equal(r.events[0][1],.32);
      assert.equal(r.endStack[0],0);
      assert.deepEqual(r.startStack[1],r.endStack[1]);
      assert.equal(r.cues.filter(c=>c[0]==='explosion').length,id==='flare'?0:1);
      if(process.env.TAKES){
       assert.deepEqual(r.poses.map(t=>t[0]),Array.from({length:12},(_,i)=>'@free/Throw:'+i));
       assert(!r.poses[4][2]);
      }
     }
     if(id==='smg10'&&['single','fire','burst'].includes(op)){
      const keys=r.poses.filter(p=>String(p[0]).startsWith('@smg10/Snap'));
      const count=actor==='Vault'?4:['Metal','Leather'].includes(actor)?2:3;
      const returns=r.poses.filter(p=>String(p[0]).startsWith('@smg10/Lower:'));
      const n=process.env.RETURNS&&op!=='fire'?count:0;
      assert.deepEqual(returns.map(p=>p[0]),Array.from({length:n},(_,i)=>'@smg10/Lower:'+i));
      const high=op==='fire';
      const live=(op==='single'||high)&&process.env.TAKES;
      if(live){
       assert.equal(r.before[3]-r.after[3],1);
       assert.equal(r.info[3],high);
       assert.equal(r.info[1],high?4*.085+.068:.372);
       const shot=high?'@smg10/SnapHigh:':'@smg10/Snap:';
       assert.deepEqual(keys.map(p=>p[0]),[0,1,2,3,4].map(i=>shot+i));
       assert.equal(keys[1][1],r.info[1]);
       assert.equal(keys[1][2],true);assert.equal(keys[0][2],false);
      }else assert.equal(keys.length,0);
     }
     if(op==='cast'){
      // Sample the first draw on or beyond the immutable release mark.
      // At 60 Hz F04 reaches 0.44999999999999996 one tick beforehand.
      assert.equal(r.release[0],.45);
      assert(r.release[1]>=.45&&r.release[1]-.45<=1/hz+1e-8);
      assert.deepEqual(r.release.slice(2),[false,1,r.startStack[1]]);
      assert.equal(r.events[0][1],.68);
      assert.equal(r.endStack[0],0);
      assert.equal(r.endStack[1].length,r.startStack[1].length+1);
      if(process.env.TAKES){
       assert.deepEqual(r.poses.map(k=>k[0]),Array.from({length:15},(_,i)=>'@spear/Cast:'+i));
       assert.equal(r.poses[8][1],r.release[1]);
      }
     }
     if(op==='counter'){
      assert.equal(r.events[0][3],0);
      assert.equal(r.info.at(-1),'dodge');
      assert(r.cues.some(p=>p[0]==='dodge'));
      if(process.env.TAKES&&process.env.DEFEND){
       const parts=r.poses.filter(p=>String(p[0]).includes('/Dodge:'));
       const name=id==='vindicatorMinigun'?'minigun':id==='ripper'?'knife':['pistol223','plasmaPistol'].includes(id)?'pistol':
        ['m60','flamer'].includes(id)?'heavy':['combatShotgun','laserRifle'].includes(id)?'huntingRifle':id;
       const n=name==='minigun'?7:name==='spear'?11:actor==='T51b'&&['smg10','pistol'].includes(name)?8:
        ['huntingRifle','rocketLauncher'].includes(name)?8:9;
       assert.deepEqual(parts.map(p=>p[0]),Array.from({length:n},(_,i)=>'@'+name+'/Dodge:'+i));
      }
     }
     if(op==='low'&&id==='pistol')assert(!r.poses.some(p=>String(p[0]).startsWith('@pistol/Fire')));
    }
    console.log(op,actor,id,report.trials.length);
   }
  }
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.external,[]);
  report.complete=true;
 }finally{
  fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.writeFileSync(out,JSON.stringify(report,null,1)+'\n');
  await browser.close();
 }
}
run().catch(e=>{console.error(e);process.exitCode=1});
