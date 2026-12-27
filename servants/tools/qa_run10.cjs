'use strict';
// Offline controls and renderer proof. Frame time is deterministic for the film.
// Leave the browser audio clock running and use a separate real-time trial.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const file=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]);
const film=process.argv.includes('--film'),minimal=process.argv.includes('--reduced');
fs.mkdirSync(out,{recursive:true});
function setup(){
 if(window.GateMotionLab||maleMotion.demo||location.search)throw Error('lab');
 const next=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=f=>f===frame?0:next(f);
 const draw=drawCast,paint=ctx.drawImage.bind(ctx),play=audio.play.bind(audio),bank=audio.bank.play.bind(audio.bank);
 let last,active,stamp,counter=0,t=70000;
 // R10 contacts remain measurable independently of the sound bank.
 // The Build 30 playback rule requires silence even with audio enabled.
 const cues=[],sounds=[],sources=[],requested=[];
 const step=maleMotion.runStep;
 maleMotion.runStep=(...v)=>{
  const c=step(...v);
  if(c)for(let n=0;n<c.count;n++)cues.push([(c.first+n)%2?'L':'R',now,player.x,player.y,player.running]);
  return c;
 };
 const src=AudioBufferSourceNode.prototype.start;
 let foot=null;
 AudioBufferSourceNode.prototype.start=function(...args){
  if(foot&&this.buffer){
   const samples=this.buffer.getChannelData(0);
   sources.push([foot,this.context.currentTime,this.buffer.duration,samples.reduce((v,k)=>Math.max(v,Math.abs(k)),0)]);
  }
  return src.apply(this,args);
 };
 audio.play=(id,side)=>{
  if(['step','stepAlt','bootStep','bootStepAlt'].includes(id)){
   requested.push([id,side]);foot=side||id;
  }
  try{return play(id,side)}finally{foot=null}
 };
 audio.bank.play=(s,k,a)=>{
  const ok=bank(s,k,a);
  if(['bootStep','bootStepAlt','step','stepAlt'].includes(k))sounds.push([k,a,ok,s.ctx.currentTime]);
  return ok;
 };
 drawCast=(...args)=>{
  if(args[6]){
   last=args.slice(0,6);stamp=null;
   if(String(args[2]).includes('/Run:')){
    const [w,i]=args[2].split('/Run:');
    active=runCells[args[0]][w][i][args[1]];
   }
  }
  const r=draw(...args);active=null;return r;
 };
 ctx.drawImage=(image,...a)=>{
  if(active&&active.slice(1,5).every((v,j)=>v===a[j])){
   const [skin,row,pose,x,y,h]=last,s=h/232.5/(skin==='Vault'?1.5:1);
   const dest=[-active[5],-active[6],active[3],active[4]];
   if(dest.some((v,j)=>Math.abs(a[j+4]-v*s)>.001))throw Error('pivot or density '+pose);
   stamp=active[0];counter++;
  }
  return paint(image,...a);
 };
 window.fresh=()=>{
  restart();setSize(214);wear(state,null);
  Object.assign(state.bag,{pistol:1,jacket:1});state.rounds=12;state.active=0;
  lastClick16.t=-1000;Math.random=()=>.247;
  renderSlot();renderScene16();requested.length=sources.length=cues.length=sounds.length=0;
 };
 window.syncClock=()=>{previous=t};
 window.inspectRun=()=>({last,x:player.x,y:player.y,n:route.length,run:player.running,move:player.moving,step:player.step,
  skin:playerSkin(),hand:maleMotion.held(),sneak:state.sneak,over:isOverloaded21(),ap:state.combat.ap,cues:cues.length,
  stamp,counter,shift:maleMotion.runShift(last[1]),modal:modal.open,gear:!!gate18});
 window.tickRun=(dt=1000/30)=>{
  if(previous<69000||previous>t)previous=t;
  t+=dt;frame(t);
  const r=inspectRun();
  if(String(r.last[2]).includes('/Run:')&&r.stamp===null)throw Error('missing plate');
  return r;
 };
 window.pointRun=([x,y])=>{
  const b=field.getBoundingClientRect();
  return [b.left+offsetX+x*sceneScale,b.top+offsetY+y*sceneScale];
 };
 window.audioRun=()=>({cues,sounds,sources,requested,enabled:audio.enabled,context:audio.ctx?.state});
 fresh();
}
function atlas(){
 const seen=new Set(),images=new Map(),g=document.createElement('canvas').getContext('2d');
 g.canvas.width=512;g.canvas.height=400;
 const probe={drawImage(img,x,y,w,h,...dest){
  const id=record[0];
  if(images.has(id)&&images.get(id)!==img)throw Error('page changed');
  images.set(id,img);
  if(!img.complete||x<4||y<4||w<1||h<1||x+w+4>img.naturalWidth||y+h+4>img.naturalHeight)throw Error('bounds');
  if([x,y,w,h].some((v,i)=>record[i+1]!==v))throw Error('rect');
  seen.add([id,x,y].join('/'));
  g.drawImage(img,x,y,w,h,...dest);
 }};
 let record;
 for(const [skin,kits] of Object.entries(runCells))for(const [w,frames] of Object.entries(kits)){
  if(frames.length!==(w==='free'?24:20))throw Error('count');
  frames.forEach((rows,k)=>rows.forEach((r,d)=>{
   record=r;
   if(!r.every(Number.isFinite)||r.length!==(w==='free'?7:13))throw Error('socket');
   maleMotion.draw(probe,skin,d,w+'/Run:'+k,256,308,200);
  }));
 }
 return [images.size,seen.size];
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 let pipe,done;
 const errors=[],rows=[],tests={},evlog={};
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1536,height:896},reducedMotion:minimal?'reduce':'no-preference'});
  p.on('pageerror',e=>{errors.push(e.message.slice(0,200));console.error(errors.at(-1))});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external')});
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,140))});
  await p.goto(pathToFileURL(file).href,{timeout:115000});
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:80000});
  const ev=(f,arg)=>p.evaluate(f,arg),key=s=>p.keyboard.press(s),look=()=>ev(()=>inspectRun());
  await ev(setup);await p.waitForTimeout(175);
  const press=async(x,y,mode='shift')=>{
   const pt=await ev(xy=>pointRun(xy),[x,y]);
   if(mode==='shift')await p.keyboard.down('Shift');
   await p.mouse.click(...pt,{clickCount:mode==='double'?2:1});
   if(mode==='shift')await p.keyboard.up('Shift');
   await ev(()=>syncClock());
   const r=await look();if(!r.move)throw Error('no path '+[x,y,mode,JSON.stringify(r)]);
   return r;
  };
  async function runFrames(n,tag,record=false){
   const list=[];
   for(let j=0;j<n;j++){
    const r=await ev(()=>tickRun());list.push(r);
    if(record){rows.push({...r,tag});await grab(1)}
   }
   return list;
  }
  const grab=async n=>{
   if(!pipe)return;
   const jpeg=await p.screenshot({type:'jpeg',quality:96});
   for(let i=0;i<n;i++)if(!pipe.stdin.write(jpeg))await once(pipe.stdin,'drain');
  };
  async function ride(x,y,mode,tag,run=true){
   const initial=await press(x,y,mode);assert.equal(initial.run,run,tag);
   const length=Math.ceil(initial.n*(run?.18:.32)*30-1e-6);
   const list=await runFrames(length+10,tag,true);
   const idx=list.findIndex(r=>!r.move);assert(Math.abs((idx+1)/30-initial.n*(run?.18:.32))<=1/30+.00001,tag+JSON.stringify([idx,length,list[0],list.at(-1)]));
   assert(list.slice(0,idx).every(r=>String(r.last[2]).includes('/Run:')===run),tag);
   assert.deepEqual([list.at(-1).x,list.at(-1).y],[x,y]);
   assert(!String(list.at(-1).last[2]).includes('/Run:'));
   tests[tag]=[initial.n,idx+1,Array.from(new Set(list.slice(0,idx).map(r=>r.last[1]))),list[idx].last[2]];
   console.log(tag,tests[tag]);
   return list;
  }
  const drop=async(from,to)=>{
   await key('i');await p.waitForSelector('.inv-pack',{timeout:3500});
   const point=async selector=>{
    const l=p.locator(selector).first();await l.evaluate(e=>e.scrollIntoView({block:'nearest'}));
    const r=await l.boundingBox();return [r.x+r.width/2,r.y+r.height/2];
   };
   const a=await point(from),z=await point(to);
   await p.mouse.move(...a);await grab(10);await p.mouse.down();
   await p.mouse.move(...z,{steps:8});await p.mouse.up();await grab(14);
   await p.locator('.inv-done').click();await p.mouse.move(1,1);
   await ev(()=>syncClock());
   await runFrames(23,'change',true);
  };
  if(film){
   pipe=spawn(process.env.FFMPEG,['-y','-loglevel','error','-f','image2pipe','-r','30','-vcodec','mjpeg','-i','-','-vcodec','libx264','-threads','2','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'game.mp4')],{stdio:['pipe','ignore','inherit']});
   done=once(pipe,'close');
  }
  await runFrames(12,'start',true);
  // Gate spawn is (747,640) on the 84 × 32 map. Keep targets clear of the roaming actors.
  await ride(327,640,'click','walk',false);
  await ride(1083,640,'shift','east');
  await ride(663,640,'double','west');
  await ride(831,512,'shift','northeast');
  await ride(1083,704,'shift','southeast');
  await ride(873,544,'shift','northwest');
  await ride(621,736,'shift','southwest');
  await drop('.inv-pack [data-loot="pistol"]','[data-hand="0"]');
  assert.equal((await look()).hand,'pistol');
  await ride(1125,736,'shift','pistol');
  await drop('.inv-pack [data-loot="jacket"]','.inv-armor');
  assert.equal((await look()).skin,'Jacket');
  await ride(663,640,'shift','jacket');
  await runFrames(18,'finish',true);
  if(pipe){pipe.stdin.end();assert.equal((await done)[0],0);pipe=null}
  assert.equal(new Set(rows.filter(r=>r.run).map(r=>r.last[1])).size,6);
  assert(rows.some(r=>r.skin==='Jacket'&&String(r.last[2]).startsWith('pistol/Run:')));
  evlog.routes=await ev(()=>audioRun().cues);
  const travel=await ev(()=>audioRun());
  assert.deepEqual(travel.requested,[]);
  assert.deepEqual(travel.sounds,[]);
  assert.deepEqual(travel.sources,[]);
  await key('F6');await press(915,640);await runFrames(3);await key('F7');
  const after=await look();
  assert.deepEqual([after.move,after.run,after.x,after.skin,after.hand],[false,false,663,'Jacket','pistol']);
  tests.reload=true;
  await ev(()=>fresh());await key('o');await p.getByText('Always Run · Off',{exact:true}).click();await p.getByText('Resume.',{exact:true}).click();
  await ride(831,640,'click','one');
  await key('x');await ride(747,640,'click','sneak',false);
  await ride(915,640,'shift','breakSneak');assert.equal((await look()).sneak,false);
  await p.locator('[data-status="run"]').click();
  await ev(()=>{state.crippled='leg'});
  await ride(747,640,'shift','leg',false);
  await ev(()=>{state.crippled=null;state.bag.power=80});
  assert((await look()).over);
  await ride(915,640,'shift','weight',false);
  await ev(()=>fresh());
  await press(1083,640,'click');await runFrames(3);
  await press(999,576);const fast=await runFrames(7);
  await press(663,640,'click');const slow=await runFrames(4);
  assert(fast.every(r=>String(r.last[2]).includes('/Run:'))&&slow.every(r=>typeof r.last[2]==='number'));
  tests.redirect=true;
  await ev(()=>{fresh();startCombat();state.combat.ap=3;setYardMode16('move',true)});
  const battle=await press(1083,640);assert.equal(battle.n,3);
  await runFrames(18);
  tests.battle=await look();assert.equal(tests.battle.ap,0);assert.equal(tests.battle.x,999);
  tests.route=await ev(()=>{
   const verify=(ok,m)=>{if(!ok)throw Error(m)};
   const stats=[];
   for(const size of [214,96])for(const d of [0,1,2,3,4,5]){
    fresh();setSize(size);state.combat.foe.hp=0;
    const dx=[42,84,42,-42,-84,-42][d],dy=[-32,0,32,32,0,-32][d];
    let lane;
    for(const c of cells){
     // The new western exit transfers a route to the Stacks mid-stride.
     if(c.y>800||c.x<260)continue;
     const row=[c];
     for(let i=0;i<12;i++){
      const z=row.at(-1),n=z.near.find(a=>a.x===z.x+dx&&a.y===z.y+dy);
      if(!n||n.y>800||n.x<260)break;
      row.push(n);
     }
     if(!lane||row.length>lane.length)lane=row;
    }
    const [c,...r]=lane;
    verify(r.length>=4,'lane');
    Object.assign(player,{x:c.x,y:c.y,cell:c,running:true});
    navigate(r.at(-1));
    verify(route.length===r.length,'straight');
    const n=route.length,interval=size*.94*127.5/232.5*runPace.Vault;
    let max=0,t=0;
    const patches=new Map(),indices=new Set();
    while(player.moving&&t<5){
     const dt=1/120;t+=dt;advance(dt);
     if(!player.moving)break;
     const distance=Math.hypot(player.x-c.x,(player.y-c.y)*2.31);
     const phase=1+distance/interval;
     const k=Math.round(phase*2)/2,pose=pose18(player,state.combat,1);
     verify(pose==='free/Run:'+k*2%20,'phase '+phase+' '+pose);
     verify(heading(player.dir,player.row)===d,'heading');
     indices.add(pose);
     const u=(k+2)%5-2;
     if(u>2||u< -1)continue;
     const [a,b]=maleMotion.runShift(d),anchor=k-u;
     const point=[player.x+a-dx/84*u*interval,player.y+b-Math.sign(dy)*.33141357*u*interval];
     if(!patches.has(anchor))patches.set(anchor,point);
     const [x,y]=patches.get(anchor);max=Math.max(max,Math.hypot(point[0]-x,point[1]-y));
    }
    verify(max<.001&&Math.abs(t-n*.18)<.009,'anchor '+[max,n,t,size,d,player.x,player.y,route.length,player.running]);
    const count=1+Math.floor((2+n*Math.hypot(dx,dy*2.31)/interval)/5);
    verify(audioRun().cues.length===count,'contact count');
    stats.push({size,d,n,indices:indices.size,drift:max,cues:count});
   }
   return stats;
  });
  tests.carry=await ev(()=>{
   let paths=0;
   for(const armor of [null,'metal','leather','combat','jacket','power'])for(const id of [null,'pistol','pistol223','plasmaPistol','smg10','spear','huntingRifle','laserRifle','combatShotgun']){
    fresh();
    if(armor){state.bag[armor]=1;if(!wear(state,armor))throw Error(armor)}
    if(id){state.bag[id]=1;if(!equip(state,id,0))throw Error(id)}
    player.running=true;navigate(cells.find(t=>t.x===1083&&t.y===640));
    let distance=0;
    for(const dt of [.016,.046,.211,.035,.34]){
     const before=player.x;advance(dt);distance+=player.x-before;unit(player,false);
     const s=inspectRun(),k=Math.round(2*(1+distance/(214*(armor==='power'?123:127.5*.94)/232.5*runPace[s.skin])))%20;
     if(s.last[2]!==maleMotion.frame(id||'free','Run',k)||s.stamp===null)throw Error('carry '+[s.skin,id,k,s.last]);
    }
    advance(.15);
    if(player.moving||player.running)throw Error('stop');
    const a=audioRun().cues;
    if(a.some(([side],i)=>side!==(i%2?'L':'R')))throw Error('doubled footfall');
    paths++;
   }
   return paths;
  });
  await ev(()=>{fresh();player.running=true;navigate(cells.find(t=>t.x===999&&t.y===640));advance(.04);state.story.annexAccess=true;crossDoor(true)});
  const reset=await look();assert(!reset.run&&!reset.move);assert.equal(await ev(()=>ACTIVE_ZONE_ID),"processingAnnex");tests.door=true;
  assert.deepEqual(tests.bank=await ev(atlas),[50,6048]);
  for(const power of [false,true]){
   await ev(heavy=>{fresh();if(heavy){state.bag.power=1;wear(state,'power')}},power);
   await p.waitForTimeout(380);
   await press(327,640);
   const sample=await ev(async()=>{
    let last=performance.now();
    while(player.moving){
     await new Promise(resolve=>setTimeout(resolve,15));
     const t=performance.now();tickRun(t-last);last=t;
    }
    return audioRun();
   });
   evlog[power?'power':'live']=sample;
   const {sounds,cues,sources}=sample;
   console.log('live',power,sounds.map(a=>a.slice(0,3)),sources.map(a=>a[0]));
   const sequence=['R','L','R','L'];
   assert.deepEqual(cues.map(a=>a[0]),sequence);
   assert(sample.enabled);
   assert.equal(sample.context,'running');
   assert.deepEqual(sample.requested,[]);
   assert.deepEqual(sounds,[]);
   assert.deepEqual(sources,[]);
  }
  const priv=file.includes('Private');
  tests.decoded=await ev(()=>audio.bank.clips.size+(audio.bank.extras32?.size||0));
  if(process.argv.includes('--private-sfx')){
   await require('./coverage/supplied.cjs').supplied(p);
   assert.equal(tests.decoded,82);
  }else assert.equal(tests.decoded,priv?75:0);
  if(minimal)assert.equal(tests.one[3],0);
  tests.exit=await ev(()=>{
   fresh();player.running=true;
   // Use the current courtyard carpet. The old (820,865) is outside its polygon.
   const exit=SERVANTS_ZONES.processingGate.exits.find(e=>e.to==='outerCourtyard');
   navigate(nearest(exit.x,exit.y));
   for(let i=0;i<60&&player.moving;i++)advance(.05);
   return [window.ACTIVE_ZONE_ID,player.moving,player.running,route.length,maleMotion.runPose(null)];
  });
  assert.deepEqual(tests.exit,['outerCourtyard',false,false,0,null]);
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,minimal?'reduced.json':'run.json'),JSON.stringify({file:path.basename(file),errors,tests,evlog,rows}));
  console.log('PASS',path.basename(file),tests.bank,tests.carry,tests.decoded,rows.length,minimal);
 }finally{if(pipe)pipe.stdin.end();await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
