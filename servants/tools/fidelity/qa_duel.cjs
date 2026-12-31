'use strict';
// Offline comparison fixture. Only starting inventory, opponent position,
// animation frame inputs and the random source are controlled. Use the real
// selection, hit roll, damage, audio, contact callback and paint routines.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const counter=process.env.COUNTER==='1';
const look=process.env.LOOK||'';assert(['','A','B','C','D'].includes(look));
const [file,dir,id='ripper',armor='',aim='0',roll='0.12']=process.argv.slice(2);
fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage','--no-default-browser-check','--autoplay-policy=no-user-gesture-required']});
 let start=Date.now();
 try{
 const online=file.startsWith('http');
 const p=await b.newPage({offline:!online,viewport:{width:1536,height:896},deviceScaleFactor:1});
 const errors=[],network=[];
 p.on('pageerror',e=>{errors.push(e.message.slice(0,250));console.error('script',errors.at(-1))});
 p.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(0,160))});
 await p.route(/^https?:/,r=>{const u=new URL(r.request().url());if(online&&u.origin===new URL(file).origin)return r.continue();network.push(u.origin);return r.abort()});
 await p.goto(online?file:pathToFileURL(file).href,{timeout:120000});
 await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:120000});
 const load=Date.now()-start;console.log('loaded',load,file.split('/').at(-1));
 const range=Number(process.env.RANGE||1);
 const info=await p.evaluate(({id,armor,roll,range,look})=>{
  const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>f===frame?0:raf(f);
  if(window.GateMotionLab||maleMotion.demo)throw Error('lab');
  Math.random=()=>+roll;restart();hide();Appearance.apply(look);setSize(148);
  if(armor){state.bag[armor]=1;wear(state,armor)}else wear(state,null);
  const t=cells.find(t=>t.y===player.y&&t.x===player.x+84*range);
  if(!t)throw Error('no cell');
  Object.assign(state.combat.foe,{cell:t,x:t.x,y:t.y,engaged:true,hp:1500});
  const log=window.pilot={trigger:20,sounds:[],impact:[],start:[player.x,player.y,t.x,t.y],hero:null};
  const old=drawCast,hit=makeImpact,sound=audio.play.bind(audio);
  drawCast=(...a)=>{if(a[6])log.hero=a.slice(0,6);return old(...a)};
  makeImpact=a=>{const before=state.combat.foe.hp;const res=hit(a);log.impact.push([a.kind,a.t,a.wind,before,state.combat.foe.hp]);return res};
  audio.play=(key,...args)=>{log.sounds.push(key);return sound(key,...args)};
  if(unarmed(id)){
   state.active=id==='punch'?0:1;
   unequip(state);
   if(handAction(state)!==id)throw Error('Unexpected active hand');
   renderSlot();renderScene16();
  }else{
   state.bag[id]=1;state.active=0;
   const pack=startPack18();if(!equip(state,id,0))throw Error('equip');
   weaponState().rounds=magazineCapacity18(goods[id].weapon);pack18=null;
   transition18(pack.ac,pack.armed,false);if(gate18?.duration>=760)log.trigger=Math.ceil(gate18.duration/40)+2;renderSlot();renderScene16();
  }
  const rect=ctx.canvas.getBoundingClientRect();
  return {id,skin:playerSkin(),mode:currentMode(id,state.combat.foe),appearance:state.appearance,hand:handAction(state),start:log.start,hero:log.hero,view:[rect.x,rect.y,rect.width,rect.height,ctx.canvas.width,ctx.canvas.height],gear:gate18?.duration};
 },{id,armor,roll,range,look});
 console.log('fixture',JSON.stringify(info));
 if(process.env.WARM){
  await p.evaluate(async id=>{await window.actorTakes?.prepare(playerSkin(),unarmed(id)?'free':id)},id);
 }
 await p.waitForTimeout(120);
 const rows=[];
 for(let i=0;i<80;i++){
  let row=await p.evaluate(({i,aim,counter,fixed})=>{
   const c=state.combat;
   // A pair can load several seconds apart. A common replay epoch
   // prevents that difference from selecting another idle fidget.
   if(i===0){
    previous=fixed?12000:performance.now();
    if(fixed)now=previous*.001;
    if(gate18){gate18.elapsed=0;gate18.last=previous}
   }
   const trigger=window.pilot.trigger;
   const stow=['combatShotgun','laserRifle','huntingRifle'].includes(handAction(state))?61:52;
   if(i===trigger){
    if(!startCombat(false,c.foe)||c.turn!=='player')throw Error('start combat');
    if(![0,1,3].includes(+aim))throw Error('invalid firing mode');
    if(!unarmed(handAction(state)))weaponState().gunMode=+aim;
    window.pilot.ap=c.ap;
    if(counter)endTurn();else attackTarget();
    if(!counter&&+aim===1)document.querySelector('[data-part="tail"]').click();
    if(+aim===3&&!c.action?.mode?.burst)throw Error('expected burst');
    if(!c.action)throw Error('no action '+JSON.stringify([handAction(state),c.turn,c.ap,player.moving]));
    window.pilot.action=[c.action.kind,c.action.wind,c.action.span,c.action.part,c.action.mode?.weapon];
   }
   if(!counter&&i===stow&&!c.action&&!unarmed(handAction(state))){
    const pack=startPack18();unequip(state);pack18=null;transition18(pack.ac,pack.armed,false);
   }
   if(i===stow&&gate18)previous=gate18.last;
   if(i!==0&&i!==trigger&&(i!==stow||counter))frame(previous+40);
   renderScene16();return [i,now,window.pilot.hero,c.ap,c.action?.t,c.action?.contact,gate18?.elapsed]
  },{i,aim,counter,fixed:!!process.env.FIXED_EPOCH});
  rows.push(row);
  if(!process.env.NO_FRAMES){
   const [x,y,w,h,vw,vh]=info.view,[px,py]=info.start;
   const clip={x:Math.max(0,Math.min(1536-640,Math.round(x+px*w/vw-265))),y:Math.max(0,Math.min(896-420,Math.round(y+py*h/vh-280))),width:640,height:420};
   await p.screenshot({path:path.join(dir,'f'+String(i).padStart(3,'0')+'.png'),clip,timeout:15000});
  }
 }
 const stats=await p.evaluate(()=>window.pilot);
 const report={info,warm:!!process.env.WARM,counter,hz:25,roll,errors,network,load,rows,stats,elapsed:Date.now()-start};
 fs.writeFileSync(path.join(dir,'pilot.json'),JSON.stringify(report,null,1));
 console.log('actual game',JSON.stringify(stats),'poses',JSON.stringify([...new Set(rows.map(r=>r[2][2]))]));
 if(counter){
  assert(stats.impact.length>=1);
  for(const [kind,t,w] of stats.impact){
   assert(['claw','sting'].includes(kind));
   assert(t>=w&&t-w<.040001);
  }
  if(process.env.RECEIVE){
   assert(!stats.sounds.includes('dodge'));
   assert(stats.sounds.some(s=>['recoil','brace','armorClang'].includes(s)));
  }else assert(stats.sounds.includes('dodge'));
  if(process.env.EXPECT_DODGE){
   const keys=[...new Set(rows.map(r=>r[2][2]).filter(v=>String(v).includes('/Dodge:')))];
   assert.equal(keys.length,Number(process.env.EXPECT_DODGE));
  }
 }else if(id==='punch'||id==='kick'){
  const kick=id==='kick',wind=kick?6.5/16:4.5/15;
  assert.deepEqual(stats.action.slice(0,3),[id,wind,kick?1:10/15]);
  assert.equal(stats.impact.length,1);
  assert.equal(stats.impact[0][0],id);
  assert.equal(stats.impact[0][2],wind);
  assert(Math.abs(stats.impact[0][1]-wind)<(kick?1/16:1e-8));
  assert.equal(info.hand,id);
  assert.equal(stats.ap-rows[20][3],info.mode.ap);
  if(process.env.EXPECT_HAND){
   const name=kick?'Kick':'Punch';
   const keys=rows.map(row=>row[2][2]).filter(k=>String(k).startsWith('@free/'));
   assert.deepEqual([...new Set(keys)],Array.from({length:kick?16:10},(_,i)=>'@free/'+name+':'+i));
   assert.equal(rows.find(r=>r[5])[2][2],'@free/'+name+':'+(kick?6:4));
  }
 }else{
  assert.equal(stats.impact.length,1);assert.equal(stats.impact[0][1],stats.impact[0][2]);
 }
 if(!counter&&id==='ripper'){
  assert.equal(stats.action[4],id);
  assert.equal(info.mode.thrust,true);
  assert.equal(info.mode.throwing,false);
  if(process.env.EXPECT_BLADE){
   const poses=rows.map(r=>r[2][2]);
   assert(!poses.some(p=>String(p).includes('Slash')||String(p).includes('Throw')));
   assert.deepEqual([...new Set(poses.slice(20,49).filter(p=>String(p).startsWith('@knife/Thrust')))],
    Array.from({length:10},(_,i)=>'@knife/Thrust:'+i));
   const first=rows.find(r=>r[5]);
   assert.equal(first[2][2],'@knife/Thrust:4');
   for(const k of ['Equip','Unequip'])assert(poses.includes('@knife/'+k+':4'));
  }
  assert.equal(stats.ap-rows[20][3],+aim?5:4);
  assert.equal(stats.action[1],+aim?.355:.29);
  assert.equal(stats.action[2],+aim?1.01:.875);
  assert.equal(rows.at(-1)[2][2],0);
 }
 assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
