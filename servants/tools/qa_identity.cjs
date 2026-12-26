'use strict';
// Offline regression for the normal game, both actor sizes and all registered head banks.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const file=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]),short=process.argv.includes('--quick');
fs.mkdirSync(out,{recursive:true});
function validate(){
 const ok=(v,msg)=>{if(!v)throw Error(msg)};
 const report={indexed:0,composites:0,angles:new Set(),sizes:[148,420],directions:6,helmets:0};
 const roles=['Vault','Metal','Jacket','Leather','Combat'];
 for(const [skin,poses] of Object.entries(identityIndex)){
  if(skin!=='Peasant'){
   for(const [k,take] of Object.entries(humanFrames[skin]))for(let j=0;j<take.length;j++)
    ok(poses[k+':'+j],skin+' '+k+' '+j);
   for(const [k,take] of Object.entries(runCells[skin]))for(let j=0;j<take.length;j++)
    ok(poses[k+'/Run:'+j],skin+' '+k+' '+j);
  }
  for(const [k,rec] of Object.entries(poses)){
   ok(rec.length===12,'Incomplete headings '+k);
   for(let j=0;j<6;j++){
    const n=rec[2*j];report.angles.add(n);
    for(const list of identityRects)ok(list[n]?.length===6,'No view '+n);
    report.indexed++;
   }
  }
 }
 report.angles=report.angles.size;
 const before=CanvasRenderingContext2D.prototype.drawImage;
 let seen=null;
 const g=document.createElement('canvas').getContext('2d');g.canvas.width=g.canvas.height=760;
 // Evict the gate clerk's cached C portrait before tracing head-source blits.
 for(let i=2;i<10;i++)for(let d=0;d<6;d++)castFrame(g,'Vault',d,i,380,530,148,'A');
 CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
  if(seen&&image instanceof HTMLImageElement){
   const k=identitySources.indexOf(image.getAttribute('src'));
   if(k>=0){
    const {id,skin,pose,d}=seen,idx=identityIndex[skin][pose][2*d];
    ok(k===id&&identityRects[k][idx].slice(0,4).every((v,j)=>v===args[j]),'Source mismatch '+JSON.stringify(seen));
    seen.hit=true;
   }
  }
  return before.call(this,image,...args);
 };
 try{
  const keys=[0,1,12,111,125,201,404,'pistol/Equip:3','pistol/Idle:0','pistol/Idle:4','pistol/Idle:6','pistol/Walk:3',
   'free/Run:5','pistol/Run:13','pistol/High:4','pistol/Low:3','huntingRifle/Fire:1','huntingRifle/FireHigh:1','smg10/Fire:1','spear/Thrust:3',
   'body/Climb:1','body/Back:2','body/Forward:3','body/Prone:0','body/Supine:0','body/RiseChest:4','body/RiseBack:4',
   'body/Chest:10','body/Chunk:14'];
  // Keep adjacent samples on one decoded source page for bounded Chromium memory.
  for(const h of report.sizes)for(const skin of roles){
   for(const pose of skin==='Vault'?keys:[0,1,111,125,201,404,'pistol/Idle:4','free/Run:5','huntingRifle/Fire:1','huntingRifle/FireHigh:1','body/Prone:0','body/Chunk:14'])for(let id=0;id<4;id++)for(let d=0;d<6;d++){
    seen={skin,pose,id,d,hit:false};
    castFrame(g,skin,d,pose,380,530,h,'ABCD'[id]);
    if(skin==='Combat'){ok(!seen.hit,'Helmet breach');report.helmets++}
    else{ok(seen.hit,'No head '+JSON.stringify(seen));report.composites++}
   }
   if(skin==='Vault')for(let id=0;id<4;id++)for(let d=0;d<6;d++){
    seen={skin:'T51b',hit:false};castFrame(g,'T51b',d,'free/Run:5',380,530,h,'ABCD'[id]);
    ok(!seen.hit,'Power armor breach');report.helmets++;
   }
  }
 }finally{CanvasRenderingContext2D.prototype.drawImage=before}
 report.memory=Appearance.memory();return report;
}
async function main(){
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']});
 const errors=[],report={};
 try{
  const p=await b.newPage({offline:true,viewport:{width:1440,height:900}});
  p.setDefaultTimeout(9000);
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')});
  p.on('pageerror',e=>errors.push(String(e).slice(0,160)));
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,140))});
  const ev=(fn,arg)=>p.evaluate(fn,arg);
  const boot=async()=>{
   await p.goto(pathToFileURL(file).href,{timeout:120000});
   await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:60000});
  };
  await boot();
  await p.locator('.choices button span:last-child').filter({hasText:/^Take /}).first().click();
  await p.waitForFunction(()=>!modal.open);
  const value=()=>ev(()=>state.appearance);
  const stats=()=>ev(()=>[state.hp,state.ac,state.dt,state.dr,state.profile.strength,state.combat.ap,state.story.origin]);
  const screen=name=>p.screenshot({path:path.join(out,name+'.png')});
  // Appearance moved from the sheet to the pre-game editor. Use the same
  // archetype throughout so changing a look cannot change starting stats.
  const preset=await stats();
  const choose=async(i,apply=true)=>{
   const before=await stats(),old=await value();
   await p.locator('#menu').click();
   await p.getByText('New Character / Character Selection.',{exact:true}).click();
   await p.locator('.choices button span:last-child').filter({hasText:/^Modify /}).first().click();
   const next=p.locator('[data-cclook-step="1"]');
   const preview=()=>p.locator('#cc22-canvas').screenshot().then(x=>x.toString("base64"));
   const original=await preview();
   for(let n=0;n<i;n++)await next.click();
   assert.equal((await preview())!==original,i>0);
   assert.equal(await value(),old);
   assert.deepEqual(await stats(),before);
   if(i===2&&!short)await screen('choice');
   await p.locator('[data-ed-verb="'+(apply?'Done':'Cancel')+'"]').click();
   if(!apply)await p.keyboard.press('Escape');
   await p.waitForFunction(()=>!modal.open);
   assert.equal(await value(),apply?['','A','B','C','D'][i]:old);
   assert.deepEqual(await stats(),apply?preset:before);
  };
  assert.equal(await value(),'');
  if(!short){report.draws=await ev(validate);console.log('Draws',report.draws)}
  await choose(1,false);assert.equal(await value(),'');
  report.zones=await ev(()=>Object.keys(SERVANTS_ZONES).sort());
  assert.deepEqual(report.zones,["maintenanceTunnels", "outerCourtyard", "processingAnnex", "processingGate", "stacksTenements", "vcCouncil", "vcCouncilChamber", "vcDowntown", "vcMaintenance", "vcOverflowCistern", "vcPerimeterRidge", "vcSpittoon", "vcVault8"]);
  for(const id of 'ABCD'){
   await choose('ABCD'.indexOf(id)+1);assert.equal(await value(),id);
   const result=await ev(id=>{
    const ok=(v,m)=>{if(!v)throw Error(m)};
    const count={armor:0,weapons:0,zones:0};
    shiftTalk('cook');renderScene16();ok(modal.open&&state.appearance===id,'dialogue');hide();
    for(const k of ['jacket','metal','leather','combat','power',null]){
     if(k)state.bag[k]=1;
     ok(wear(state,k)&&state.appearance===id,'wear '+k);
     renderScene16();count.armor++;
    }
    for(const k of ['pistol','huntingRifle','smg10','spear']){
     state.bag[k]=1;
     ok(equip(state,k,0)&&state.appearance===id,'weapon '+k);renderScene16();count.weapons++;
    }
    unequip(state,0);
    for(const z of Object.keys(SERVANTS_ZONES)){
     ok(travelToZone(z,null,true)&&ACTIVE_ZONE_ID===z,'visit '+z);ok(saveSlot21(3),'save');
     state.appearance='';travelToZone(z==='processingGate'?'outerCourtyard':'processingGate');
     ok(loadSlot21(3)&&ACTIVE_ZONE_ID===z&&state.appearance===id,'restore '+z);count.zones++;
    }
    restart();ok(state.appearance===id,'restart');
    return count;
   },id);
   report[id]=result;
   assert.deepEqual(result,{armor:6,weapons:4,zones:13});
   if(!short)await screen('gate-'+id);
  }
  await boot();assert.equal(await value(),'D');await ev(()=>restart());
  report.npc=await ev(()=>{
   // Start with the resident behind the Field Post roof. Render from the
   // actual interaction anchor, then exercise a temporary second assignment.
   const court=SERVANTS_ZONES.outerCourtyard,tunnel=SERVANTS_ZONES.maintenanceTunnels;
   const clerk=court.zoneActors.find(a=>a.id==='fieldClerk');
   const neighbor=court.zoneActors.find(a=>a.id==='yardRes1');
   const trader=court.zoneActors.find(a=>a.id==='courtyardTrader');
   const runner=tunnel.zoneActors.find(a=>a.id==='tunnelRunner');
   if(clerk.skin!=='Vault'||clerk.appearance!=='B')throw Error('Expected fixed Field Post identity');
   const original=castFrame,blit=ctx.drawImage;
   const frames=[];
   let active,visible,resident;
   const read=()=>{
    for(let i=0;i<20;i++)renderScene16(.07);
    visible=new Set();resident=false;
    renderScene16(.07);frames.push({actors:[...visible].sort(),resident});visible=null;
   };
   castFrame=(...args)=>{
    const [,skin,,,x,y,,id]=args;
    active=[clerk,trader,runner,neighbor].find(a=>a.x===x&&a.y===y);
    if(visible&&(active||id))visible.add([active?.id||'player',skin,id||''].join('/'));
    try{return original(...args)}finally{active=null}
   };
   ctx.drawImage=function(img,...args){
    if(active===clerk){
     if(!(img instanceof HTMLCanvasElement)||img.width!==344||img.height!==392)throw Error('Wrong clerk composite');
     resident=true;
    }
    return blit.call(this,img,...args);
   };
   try{
    Appearance.apply('A');
    travelToZone(court.id,clerk.anchor);read();
    clerk.skin='Vault';clerk.appearance='C';read();
    clerk.skin='Vault';clerk.appearance='B';read();
    travelToZone(tunnel.id,runner.anchor,true);read();
   }finally{
    clerk.skin='Vault';clerk.appearance='B';castFrame=original;ctx.drawImage=blit;
    Appearance.apply('D');restart();
   }
   return {anchor:clerk.anchor,frames};
  });
  const native={actors:['courtyardTrader/Peasant/D','fieldClerk/Vault/B','player/Vault/A','yardRes1/Peasant/A'],resident:true};
  assert.deepEqual(report.npc.frames,[native,
   {actors:['courtyardTrader/Peasant/D','fieldClerk/Vault/C','player/Vault/A','yardRes1/Peasant/A'],resident:true},
   native,{actors:['player/Vault/A','tunnelRunner/Jacket/B'],resident:false}]);
  const legacyStats=await stats();
  const old=await ev(()=>{
   const data=serializeGame21('Legacy');delete data.state.appearance;delete data.zoneId;
   localStorage.setItem(SAVE_PREFIX21+2,JSON.stringify(data));
   if(!loadSlot21(2))throw Error('legacy');
   return [state.appearance,playerSkin(),ACTIVE_ZONE_ID,Appearance.preference()];
  });
  assert.deepEqual(old,['','Vault','processingGate','']);
  assert.deepEqual(await stats(),legacyStats);
  await choose(2);await choose(0);assert.equal(await value(),'');
  report.audio=await ev(()=>audio.bank.clips.size);
  report.errors=errors;assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'identity.json'),JSON.stringify(report,null,2));
  console.log('PASS selections, Cancel, equipment, thirteen zones, reload, legacy, NPC separation',report.audio);
 }finally{await b.close()}
}
main().catch(e=>{console.error(String(e.stack).slice(0,1350));process.exitCode=1});
