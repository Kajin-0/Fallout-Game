'use strict';
// Controlled 16 Hz game capture. Uses the existing renderer, clock and attack code.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path'),{spawn}=require('node:child_process');
const {once}=require('node:events');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']});
 const errors=[],steps=[],out=process.argv[3];
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1536,height:896}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(process.argv[2])).href+'?motionLab=1',{timeout:90000});
  await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:60000});
  await page.evaluate(()=>{
   const send=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=f=>f===frame?0:send(f);
   const old=drawCast;
   drawCast=(...a)=>{if(a[6])window.observed=a.slice(0,3);return old(...a)};
   Math.random=()=>.24;
  });
  await page.waitForTimeout(250);
  const pipe=spawn(process.env.FFMPEG,['-y','-loglevel','error','-f','image2pipe','-r','16','-vcodec','mjpeg','-i','-','-vcodec','libx264','-threads','2','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'game.mp4')],{stdio:['pipe','ignore','inherit']});
  const close=once(pipe,'close');
  for(const [id,mode] of [['pickup'],['use'],['punch'],['kick'],['hit1'],['hit2'],['dodge'],['pistol'],['pistol223'],['plasmaPistol'],['smg10',3],['huntingRifle'],['laserRifle'],['combatShotgun',3],['spear'],['spear',3],['Climb'],['Back'],['Forward'],['carryRifle'],['carrySMG'],['carrySpear'],['sharedSwap'],['laserSwap']]){
   const [route,len]=await page.evaluate(([id,mode])=>{
    restart();window.touches=0;
    if(id.startsWith('carry')){
     const item={carryRifle:'huntingRifle',carrySpear:'spear',carrySMG:'smg10'}[id];
     state.bag[item]=1;equip(state,item);renderSlot();setSize(214);
     const a=player.cell.near.find(t=>t.x>player.x&&t.y===player.y);
     const b=a.near.find(t=>t.x>a.x&&t.y>a.y);
     const c=b.near.find(t=>t.x>b.x&&t.y===b.y);
     route=[a,b,c];player.moving=true;player.phase=0;plan=null;
     return ['walk',24];
    }
    if(id.endsWith('Swap')){
     const items=id==='sharedSwap'?['huntingRifle','combatShotgun']:['combatShotgun','laserRifle'];
     state.bag[items[0]]=1;state.bag[items[1]]=1;equip(state,items[0]);renderSlot();
     const pack=startPack18();equip(state,items[1]);pack18=null;transition18(pack.ac,pack.armed,false);renderSlot();
     if(!gate18)throw Error('swap');return ['swap',20];
    }
    if(['pickup','use'].includes(id)){
     if(!playMotion37(id,()=>window.touches++))throw Error('interaction');
     return ['interaction',19];
    }
    if(['Climb','Back','Forward'].includes(id)){
     if(!GateMotionLab.play(id,'Vault',id==='Climb'?0:id==='Back'?5:1))throw Error('lab');
     return ['lab',Math.ceil(maleMotion.demo.sequence.length*.095*16)];
    }
    const react=['hit1','hit2','dodge'].includes(id),melee=react||['punch','kick'].includes(id);
    state.active=id==='kick'?1:0;
    if(!melee){
     state.bag[id]=1;equip(state,id);weaponState().rounds=goods[id].weapon.capacity??0;weaponState().gunMode=mode??0;
    }
    const dist=melee?1:id==='spear'&&!mode?2:4;
    const target=cells.find(t=>t.y===player.y&&t.x===player.x+84*dist);
    if(!target)throw Error('target');
    Object.assign(state.combat.foe,{cell:target,x:target.x,y:target.y,hp:2000});
    renderSlot();if(!startCombat())throw Error('combat');
    state.combat.ap=10;
    if(react){
     nextAction('claw',.84,{reaction:id,wind:.25,contact:true});
     return ['reaction',12];
    }
    attackTarget();
    if(!state.combat.action)throw Error('missing strike '+id);
    return ['attack',Math.ceil((state.combat.action.span+.22)*16)];
   },[id,mode]);
   for(let i=0;i<len;i++){
    const pose=await page.evaluate(([route,i])=>{
     window.observed=null;
     if(i)for(let tick=0;tick<4;tick++){
      const dt=1/64;
      now+=dt;
      if(route==='interaction'&&motion20)step20(dt);
      if(route==='walk')advance(dt);
      if(route==='swap'&&gate18)roll18(gate18.last+dt*1000);
      if(route==='lab')maleMotion.tick(dt);
      if(route==='reaction')state.combat.action.t+=dt;
      if(route==='attack'&&state.combat.action)battleTick(dt);
     }
     renderScene16();
     return window.observed;
    },[route,i]);
    steps.push([steps.length,id,mode??0,route,pose]);
    const buf=await page.screenshot({type:'jpeg',quality:95});
    if(!pipe.stdin.write(buf))await once(pipe.stdin,'drain');
   }
   if(route==='interaction')assert.equal(await page.evaluate(()=>window.touches),1);
  }
  pipe.stdin.end();assert.equal((await close)[0],0);assert.deepEqual(errors,[]);
  for(const label of ['carryRifle','carrySMG','carrySpear']){
   const poses=steps.filter(r=>r[1]===label).map(r=>r[4]?.[2]);
   assert.ok(poses.some(k=>String(k).includes('/Stop'))&&poses.some(k=>String(k).includes('/Walk')));
  }
  for(const label of ['sharedSwap','laserSwap'])assert.ok(steps.some(r=>r[1]===label&&r[4]?.[2]==='huntingRifle/Equip:3'));
  assert.ok(steps.every(row=>Array.isArray(row[4])));
  fs.writeFileSync(path.join(out,'game.json'),JSON.stringify(steps));
  console.log('PASS native playback',steps.length,'frames');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
