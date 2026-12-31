'use strict';
// Inspect actual visible draws and source cells, with real saved data and dialogue.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
function install(previous){
 const check=(p,m)=>{if(!p)throw Error(m)};
 const next=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=f=>f===frame?0:next(f);
 const {cast,faces}=art;
 check(!!cast.Resident===previous,'unexpected registration');
 check(cast.Vault.naturalWidth===5440&&cast.Vault.naturalHeight===2208,'Vault dimensions');
 const draw=CanvasRenderingContext2D.prototype.drawImage,base=castFrame,unitDraw=drawCast;
 let live,actor,portrait,seen=[],previews=null;
 const digest=img=>{
  const bytes=img.getContext('2d').getImageData(0,0,img.width,img.height).data;
  let v=2166136261;
  for(const b of bytes)v=Math.imul(v^b,16777619);
  return v>>>0;
 };
 drawCast=(...a)=>{
  actor=a[6]?'player':a[7];
  try{return unitDraw(...a)}finally{actor=null}
 };
 castFrame=(...a)=>{
  const [g,skin,row,pose,x,y,h,id]=a;
  if(previews && g!==ctx)previews.push([skin,row,pose,id||""]);
  const zone=SERVANTS_ZONES[ACTIVE_ZONE_ID];
  const who=actor||zone.zoneActors?.find(t=>t.x===x&&t.y===y)?.id;
  if(g===ctx&&who)live={who,skin,row,pose,x,y,h,id:id||''};
  try{return base(...a)}finally{live=null}
 };
 const source=[];
 // Record source rectangles before the optional native-page bitmap cache
 // converts coordinates. Continue checking visible composites below.
 if(!previous){
  const drawSource=combatPages.blit;
  combatPages.blit=function(g,img,...args){
   if(img===cast.Vault&&g!==ctx&&args[2]===320&&args[3]===368)source.push(args.slice(0,4));
   return drawSource(g,img,...args);
  };
 }
 CanvasRenderingContext2D.prototype.drawImage=function(img,...a){
  if(img===faces)portrait=a[0]/480;
  if(previous&&img===cast.Vault&&this!==ctx&&a[2]===320&&a[3]===368)source.push(a.slice(0,4));
  if(live&&this===ctx){
   const t=this.getTransform(),[sx,sy,w,h,x,y,dw,dh]=a.length===4?[0,0,img.width,img.height,...a]:a;
   const id=Object.keys(cast).find(k=>cast[k]===img);
   const layer=!id&&img instanceof HTMLCanvasElement;
   const v={...live,image:id||'composite',width:img.width,height:img.height,sx,sy,w,srcH:h,
     cx:t.e+x+dw*.5,cy:t.f+y+dh*((layer?12:0)+326)/(layer?392:368),
     ratio:dh*310/live.h/(layer?392:368),stamp:layer?digest(img):0};
   seen.push(v);
  }
  return draw.call(this,img,...a);
 };
 window.readCast=(id,appearance,move)=>{
  Appearance.apply(appearance);
  const zone=SERVANTS_ZONES[ACTIVE_ZONE_ID],gate=id==='clerk';
  const target=gate?crew.find(t=>t.id===id):zone.zoneActors.find(t=>t.id===id);
  const person=gate?'C':id==='fieldClerk'||id==='chamberCorvus'?'B':id==='auctionClerk'?'A':'';
  const skin=previous?'Resident':person?'Vault':'Skirt';
  if(move){target.wait=0;workShift(.04)}
  seen=[];renderScene16();
  const a=seen.find(v=>v.who===id),hero=seen.find(v=>v.who==='player');
  check(a&&hero,'missing actor '+id+' '+JSON.stringify(seen));
  check(hero.skin==='Vault'&&hero.id===appearance&&hero.image===(appearance?'composite':'Vault'),'hero leak');
  check(a.skin===skin&&a.id===(previous?'':person),'cast '+JSON.stringify(a));
  check(a.row===(gate?target.row:target.dir)&&a.pose===(gate?target.pose:0),'pose routing');
  check(Math.abs(a.cx-(gate?Math.round(target.x):target.x))<.1&&Math.abs(a.cy-(gate?target.feet:target.y))<.1,'boot registration '+JSON.stringify(a));
  check(Math.abs(a.h-armorSize*target.scale)<.01&&Math.abs(a.ratio-(skin==='Skirt'?.955:1))<.001,'scale '+JSON.stringify([a,armorSize,target.scale]));
  if(!previous&&person){
   check(a.image==='composite'&&a.width===344&&a.height===392,'wrong identity canvas');
   const g={drawImage(img){check(a.stamp===digest(img),'wrong cached identity')}};
   base(g,'Vault',a.row,a.pose,0,0,148,person);
   if(gate)check(shiftShadows.has(person+':Vault:'+a.row+':'+a.pose),'wrong shadow');
  }else check(a.image===skin,'wrong donor');
  const box=canvas.getBoundingClientRect(),px=box.left+a.cx*box.width/canvas.width,py=box.top+a.cy*box.height/canvas.height;
  return {a,hero:hero.id,size:armorSize,px,py};
 };
 window.auditCast=(who,cmd)=>{
  if(cmd==='start'){
   if(modal.open)hide();
   restart();wear(state,null);tracked='';gridOn=false;
   const zone=who==='clerk'?'processingGate':who==='fieldClerk'?'outerCourtyard':who==='councilorMarsh'?'vcCouncil':'vcCouncilChamber';
   if(zone!=='processingGate'){
    const dest=SERVANTS_ZONES[zone].zoneActors.find(t=>t.id===who);
    // Render from a saved visit. Story clearance is exercised by qa_servants.
    check(travelToZone(zone,dest.anchor,true)&&ACTIVE_ZONE_ID===zone,'zone '+zone);
   }
   for(let i=0;i<25;i++)renderScene16(.07);
   return ACTIVE_ZONE_ID;
  }
  if(cmd==='save'){
   check(saveSlot21(5),'save');return readSlot21(5);
  }
  if(cmd==='talk'){
   portrait=null;
   if(who==='clerk')shiftTalk(who);else runZoneAction(ACTIVE_ZONE_ID,who);
   check(modal.open&&portrait===(['councilorMarsh','chamberMarsh'].includes(who)?3:previous?1:who==='clerk'?6:who==='auctionClerk'?4:5),'portrait '+portrait);
   return portrait;
  }
  if(cmd==='swap'){
   hide();Appearance.apply('A');restart();check(loadSlot21(5),'reload');
   for(let i=0;i<25;i++)renderScene16(.07);
   return state.appearance;
  }
  if(cmd==='other'){
   check(new Set(source.filter(a=>a[0]>0).map(a=>a[0])).size===16,'walk source');
   for(const j of [1,4])for(let i=1;i<=16;i++)check(source.some(([x,y])=>x===320*i&&y===368*j),'source '+i+'/'+j);
   restart();Appearance.apply('');renderScene16();
   previews=[];
   loot22('clerk','Test',{});
   check(previews.some(a=>a.join()==='Vault,3,0,C'),'loot portrait '+JSON.stringify(previews));
   hide();
   for(const id of ['','B'])for(const [index,skin] of ['Combat','Vault','Jacket','Metal','Leather'].entries()){
    for(const side of index===4?[0]:[0,1]){
    previews=[];
    wardrobe(()=>{},index,side,id);
    check(previews.some(a=>a.join()===[skin,side?5:2,0,id].join()),'wardrobe '+index);
    const el=pane.querySelector('.look');
    check(el.firstChild instanceof HTMLCanvasElement&&getComputedStyle(el).backgroundImage==='none','style');
    hide();
    }
   }
   previews=null;
   return {source,skins:Object.keys(cast)};
  }
 };
}
async function run(){
 const [page,dir,oldfile]=process.argv.slice(2);
 fs.mkdirSync(dir,{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage','--allow-file-access-from-files']});
 const errors=[],saves={},report={};
 try{
  for(const label of oldfile?['R20','R21']:['R21']){
   const previous=label==='R20';
   const p=await b.newPage({offline:true,viewport:{width:1600,height:900}});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network')});
   await p.goto(pathToFileURL(path.resolve(previous?oldfile:page)).href,{timeout:120000});
   await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:90000});
   await p.evaluate(install,previous);
   const results=report[label]={};
   const actors=['clerk','fieldClerk','councilorMarsh'];
   if(!previous)actors.push('auctionClerk','chamberMarsh','chamberCorvus');
   for(const id of actors){
    const cmd=k=>p.evaluate(([id,k])=>auditCast(id,k),[id,k]);
    const read=(appearance,move=false)=>p.evaluate(a=>readCast(...a),[id,appearance,move]);
    const snap=key=>p.screenshot({path:path.join(dir,label+'-'+id+'-'+key+'.jpg'),quality:96});
    const zone=await cmd('start'),looks=[];
    for(const a of ['','A','B','C','D'])looks.push(await read(a));
    assert.equal(new Set(looks.map(l=>l.a.stamp)).size,1);
    await snap('zone');
    const save=await cmd('save');
    if(previous)saves[id]=save;
    const portrait=await cmd('talk');
    const box=await p.locator('.th-stage .th-world').boundingBox();
    assert(box&&box.width>0&&box.height>0);await snap('dialogue');
    assert.equal(await cmd('swap'),'D');
    const again=await read('D');
    assert.equal(again.a.stamp,looks[0].a.stamp);
    if(!previous&&saves[id]){
     await p.evaluate(data=>{
      localStorage.setItem(SAVE_PREFIX21+4,JSON.stringify(data));
      openSaveLoad21('load');
      if(pane.querySelectorAll('.save21-slot')[4].querySelector('img'))throw Error('old thumbnail');
      hide();if(!loadSlot21(4))throw Error('legacy restore');
      for(let j=0;j<25;j++)renderScene16(.07);
     },saves[id]);
     assert.equal((await read('A')).a.stamp,looks[0].a.stamp);
    }
    const gait=[];
    if(id==='clerk'){
     await cmd('start');
     for(let j=0;j<32;j++){
      const v=await read('A',true);gait.push(v);
      if([3,11,20,28].includes(j))await snap('walk'+j);
     }
     assert.equal(new Set(gait.map(v=>v.a.pose+'/'+v.a.row)).size,32);
    }
    results[id]={zone,looks,portrait,box,gait,again};
    console.log(label,id,zone,looks[0].a.skin,looks[0].a.id,portrait,gait.length);
   }
   if(!previous)results.sources=await p.evaluate(()=>auditCast('','other'));
   await p.close();
  }
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(dir,'cast.json'),JSON.stringify(report,null,1));
  console.log('PASS visible NPCs, movement, exact identity, source cells, wardrobe, dialogue, save/reload and restart');
 }finally{await b.close()}
}
run().catch(e=>{console.error(e.stack.slice(0,1200));process.exitCode=1});
