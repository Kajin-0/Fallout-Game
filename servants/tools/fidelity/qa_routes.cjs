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
 const report={op,errors:[],external:[],trials:[]};
 try{
  const page=await browser.newPage({offline:!online,viewport:{width:1536,height:896}});
  page.on('pageerror',e=>report.errors.push(e.message.slice(0,180)));
  await page.route(/^https?:/,r=>{
   const u=new URL(r.request().url());
   if(online&&u.origin===root.origin)return r.continue();
   report.external.push(u.origin);return r.abort();
  });
  await page.goto(url,{timeout:120000});
  await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:120000});
  await page.evaluate(()=>{
   const old=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=cb=>cb===frame?0:old(cb);
   const draw=drawCast,sound=audio.play.bind(audio),strike=makeImpact;
   drawCast=(...a)=>{if(a[6])window.lastHero=a.slice(0,6);return draw(...a)};
   audio.play=(key,...args)=>{
    if(window.audit)window.audit.cues.push([key,state.combat.action?.t]);
    return sound(key,...args);
   };
   makeImpact=a=>{
    const hp=state.hp,foe=state.combat.foe.hp;
    const answer=strike(a);
    if(window.audit)window.audit.events.push([a.kind,a.t,a.wind,hp-state.hp,foe-state.combat.foe.hp]);
    return answer;
   };
  });
  for(const actor of acts.split(',')){
   for(const id of weapons.split(',')){
    await page.evaluate(async ({actor,id})=>{await window.actorTakes?.prepare(actor,maleMotion.family(id))},{actor,id});
    for(const d of [...dirs].map(Number))for(const hz of rates.split(',').map(Number)){
     const r=await page.evaluate(({op,actor,id,d,hz,look})=>{
      const must=(v,m)=>{if(!v)throw Error(m+' '+[op,actor,id,d,hz])};
      window.audit=null;
      const miss=op==='counter',aimed=op==='fire'||op==='aim',burst=op==='burst';
      Math.random=()=>miss?.96:.12;
      restart();hide();Appearance.apply(look);setSize(148);
      const c=state.combat;
      const drops=()=>state.drops.filter(k=>k.id===id).map(k=>[k.qty,k.x,k.y,k.cellIdx]);
      const arm=actor==='Vault'?null:actor.toLowerCase();
      if(arm)state.bag[arm]=1;
      wear(state,arm);
      must(actor===playerSkin(),'wear '+playerSkin());
      const dx=t=>t.x-player.x,dy=t=>t.y-player.y;
      const norm=t=>Math.hypot(dx(t),dy(t)*2.31);
      const opts=cells.filter(t=>norm(t)>1&&toward(dx(t),dy(t))===d).sort((a,b)=>norm(a)-norm(b));
      const dest=opts.find(t=>!window.traceChannel(player,t,'interact'));
      must(dest,'missing neighbor');
      Object.assign(c.foe,{cell:dest,x:dest.x,y:dest.y,engaged:true,hp:1500});
      state.bag[id]=1;state.active=0;
      must(equip(state,id,0),'equip');must(handAction(state)===id,'hand');
      const mag=weaponState(id);
      mag.rounds=goods[id].weapon.capacity;mag.gunMode=aimed?1:burst?3:0;
      must(startCombat(false,c.foe)&&c.turn==='player','engage '+c.turn);
      const r=window.audit={actor,id,d,hz,op,poses:[],cues:[],events:[],where:[player.x,player.y,dest.x,dest.y],
       before:[c.ap,state.hp,c.foe.hp,mag.rounds],appearance:state.appearance};
      if(op==='cast'||op==='lob')r.startStack=[state.bag[id],drops()];
      if(miss){
       player.dir=d<3?1:-1;player.row=d<3?d-1:4-d;
       endTurn();
       for(let i=0;i<3*hz&&!c.action?.reaction;i++)battleTick(1/hz);
       must(c.action?.reaction==='dodge','counter '+[c.turn,c.action?.kind,c.action?.reaction,c.enemyAP,r.where]);
      }else{
       attackTarget();
       if(aimed){const part=document.querySelector('[data-part="tail"]');must(part,'aim');part.click()}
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
        if(id==='rocketLauncher'&&!miss)record.push(a.muzzlePt||null);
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
     },{op,actor,id,d,hz,look});
     report.trials.push(r);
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
      const live=op==='single'&&process.env.TAKES;
      if(live){
       assert.equal(r.before[3]-r.after[3],1);
       assert.equal(r.info[1],.372);
       assert.deepEqual(keys.map(p=>p[0]),[0,1,2,3,4].map(i=>'@smg10/Snap:'+i));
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
       const name=id==='ripper'?'knife':id==='pistol223'?'pistol':id;
       const n=name==='spear'?11:['huntingRifle','rocketLauncher'].includes(name)?8:9;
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
