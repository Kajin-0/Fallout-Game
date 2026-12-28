'use strict';
// Capture the normal game at 16 fps. Use the real inventory drop targets,
// clock, movement, combat resolution, shadow and overlay calls. No lab.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const file=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]),film=process.argv.includes('--film');
fs.mkdirSync(out,{recursive:true});
function setup(){
 if(window.GateMotionLab||maleMotion.demo||location.search)throw Error('lab active');
 const next=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=f=>f===frame?0:next(f);
 const draw=drawCast,paint=ctx.drawImage.bind(ctx);
 let seen,stamp,base,imgCount=0,active=false;
 drawCast=(...args)=>{
  if(args[6]){
   seen=args.slice(0,6);
   if(typeof args[2]==='string'){
    const [k,i]=args[2].split(':');
    base=humanFrames[args[0]][k][i][args[1]];
    active=true;
   }
  }
  const r=draw(...args);active=false;return r;
 };
 ctx.drawImage=(image,...a)=>{
  if(active&&base.slice(1,5).every((v,j)=>v===a[j])){
   const [skin,row,pose,x,y,h]=seen;
   const scale=h/232.5/(skin==='Vault'?1.5:1);
   const expected=[-base[5],-base[6],base[3],base[4]];
   if(expected.some((v,j)=>Math.abs(a[j+4]-scale*v)>.001))throw Error('density or pivot '+pose);
   imgCount++;stamp=base.slice(0,7);
  }
  return paint(image,...a);
 };
 Math.random=()=>.21;restart();setSize(214);wear(state,null);
 Object.assign(state.bag,{pistol:1,jacket:1});state.rounds=12;state.active=0;player.dir=1;player.row=1;renderSlot();renderScene16();
 // Verify the actual C composite, including its world registration.
 let npc=0;
 const cast=castFrame,track=ctx.drawImage;
 let checking=false;
 castFrame=(g,skin,row,pose,x,y,h,id)=>{
  checking=g===ctx&&skin==='Vault'&&id==='C';
  try{return cast(g,skin,row,pose,x,y,h,id)}finally{checking=false}
 };
 ctx.drawImage=(img,...a)=>{
  if(checking&&img instanceof HTMLCanvasElement&&img.width===344&&img.height===392)npc++;
  return track(img,...a);
 };
 try{renderScene16()}finally{ctx.drawImage=track;castFrame=cast}
 if(!npc||art.cast.Resident||art.cast.Vault.naturalWidth!==5440)throw Error('current clerk composite');
 const zero=7245*Math.ceil((performance.now()+5000)/7245)-2010;
 const east=n=>cells.find(t=>t.y===player.y&&t.x===player.x+84*n);
 previous=zero-62.5;
 window.live9=(j,cmd)=>{
  if(typeof cmd==='number'){
   player.dir=cmd<3?1:-1;player.row=cmd<3?cmd-1:4-cmd;
  }
  if(cmd==='walk')navigate(east(2));
  if(cmd==='end')endTurn();
  if(cmd==='aim'){
   if(!canManage()||state.combat.turn!=='player')throw Error('still in recovery');
   attackTarget(true);
   const target=document.querySelector('[data-part="tail"]');
   if(!target)throw Error('aim selection unavailable');
   target.click();
   if(!state.combat.action?.high)throw Error('high shot');
  }
  if(cmd==='shot'){
   const cell=east(3),c=state.combat;
   Object.assign(c.foe,{cell,x:cell.x,y:cell.y,hp:900});
   if(!startCombat()||c.turn!=='player')throw Error('no player turn');
   attackTarget();
   if(!c.action)throw Error('no shot');
  }
  stamp=seen=null;
  frame(zero+62.5*j);
  if(!seen)renderScene16();
  if(!seen||maleMotion.demo)throw Error('missing normal scene');
  const [skin,row,pose,x,y,h]=seen;
  if(typeof pose==='string'&&!stamp)throw Error('missing crop '+pose);
  return {j,npc,skin,row,pose,stamp,x,y,h,imgCount,rounds:state.rounds,inventory:modal.open};
 };
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']});
 let pipe,done;
 const errors=[],rows=[];
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1536,height:896}});
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network')});
  await p.goto(pathToFileURL(file).href,{timeout:100000});
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:80000});
  await p.evaluate(setup);await p.waitForTimeout(210);
  if(film){
   pipe=spawn(process.env.FFMPEG,['-y','-loglevel','error','-f','image2pipe','-r','16','-vcodec','mjpeg','-i','-','-vcodec','libx264','-threads','2','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'game.mp4')],{stdio:['pipe','ignore','inherit']});
   done=once(pipe,'close');
  }
  const capture=async n=>{
   if(!film)return;
   const jpeg=await p.screenshot({type:'jpeg',quality:96});
   for(let i=0;i<n;i++)if(!pipe.stdin.write(jpeg))await once(pipe.stdin,'drain');
  };
  const run=async(n,cmd)=>{
   for(let i=0;i<n;i++){
    const row=await p.evaluate(([j,key])=>live9(j,key),[rows.length,i?null:cmd]);
    rows.push(row);await capture(1);
    if(film&&([0,36,40,113,165,216].includes(row.j)||(['pistol/High:3','pistol/Low:2'].includes(row.pose)&&rows.at(-2)?.pose!==row.pose)))await p.screenshot({path:path.join(out,'field-'+row.j+'.png')});
   }
  };
  const drop=async(from,to)=>{
   await p.keyboard.press('i');
   await p.waitForFunction(()=>modal.open&&modal.classList.contains('inventory'),null,{timeout:4000});
   const point=async selector=>{
    const target=p.locator(selector).first();
    await target.evaluate(el=>el.scrollIntoView({block:'nearest'}));
    const r=await target.boundingBox();return [r.x+r.width/2,r.y+r.height/2];
   };
   const a=await point(from),z=await point(to);
   await p.mouse.move(...a);await capture(4);
   await p.mouse.down();await p.mouse.move(...z,{steps:7});await p.mouse.up();
   await p.mouse.move(1210,715);await capture(6);
   await p.locator('.inv-done').click();
   await p.mouse.move(3,3);
  };
  await run(7);
  await drop('.inv-pack [data-loot="pistol"]','[data-hand="0"]');
  await run(16,3);
  await run(35,3);
  for(const d of [2,1,0,5,4])await run(9,d);
  await run(43,'walk');
  await drop('.inv-pack [data-loot="jacket"]','.inv-armor');
  await run(21,2);
  await drop('.inv-armor','.inv-pack');
  await run(24,2);
  await run(42,'shot');
  await run(80,'end');
  await run(52,'aim');
  // The local idle starts at the actual end of the inventory draw.
  // At 16 fps this capture samples every second rendered wipe pose.
  const equip=rows.findIndex(r=>String(r.pose).startsWith('pistol/Equip:'));
  const start=rows.findIndex((r,i)=>i>equip&&r.pose==='pistol/Idle:0');
  assert(equip>=0&&start>equip&&start+20<=58);
  const wipe=rows.slice(start,start+20);
  assert(wipe.every(r=>r.skin==='Vault'&&r.row===3&&!r.inventory));
  assert.deepEqual(wipe.map(r=>r.pose),Array.from({length:20},(_,j)=>{
   const i=Math.floor(j/16*36/1.155);
   return i>0&&i<36?'pistol/Wipe:'+(i-1):'pistol/Idle:0';
  }));
  if(pipe){pipe.stdin.end();assert.equal((await done)[0],0);pipe=null;}
  const distinct=key=>[...new Set(rows.map(r=>r[key]))];
  console.log(distinct('skin'),distinct('pose'));
  assert.deepEqual(errors,[]);
  const is=(r,k)=>String(r.pose).startsWith('pistol/'+k);
  for(const k of ['Equip','Walk','Stop','Low:2','High:3'])assert(rows.some(r=>is(r,k)),k);
  assert.equal(new Set(rows.filter(r=>is(r,'Idle:0')&&r.skin==='Vault').map(r=>r.row)).size,6);
  assert(rows.some(r=>r.skin==='Jacket')&&rows.at(-1).skin==='Vault');
  assert.equal(rows.at(-1).rounds,rows[0].rounds-2);
  assert(is(rows.at(-1),'Idle'));
  fs.writeFileSync(path.join(out,'game.json'),JSON.stringify({file:path.basename(file),errors,rows}));
  console.log('PASS live turns, walk, inventory, wipe, both shots and return',rows.length);
 }finally{if(pipe)pipe.stdin.end();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
