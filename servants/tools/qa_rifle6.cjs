'use strict';
// Sample the normal player draw call at a deterministic clock. No lab or pose overrides.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const file=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]),film=process.argv.includes('--film');
fs.mkdirSync(out,{recursive:true});
function setup(){
 if(window.GateMotionLab||maleMotion.demo||location.search)throw Error('lab active');
 const next=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=f=>f===frame?0:next(f);
 let seen,zero;
 const draw=drawCast;
 drawCast=(...a)=>{if(a[6])seen=a.slice(0,6);return draw(...a)};
 window.prepareRifle=({id,battle})=>{
  Math.random=()=>.21;restart();setSize(214);wear(state,null);
  state.bag[id]=1;state.active=0;
  if(!equip(state,id,0))throw Error('equip');
  const mag=weaponState();mag.rounds=goods[id].weapon.capacity;mag.gunMode=0;
  player.dir=1;player.row=0;
  const c=state.combat,east=n=>cells.find(t=>t.y===player.y&&t.x===player.x+84*n);
  const cell=east(4);
  Object.assign(c.foe,{cell,x:cell.x,y:cell.y,hp:1500});
  renderSlot();
  if(battle){
   if(!startCombat()||c.turn!=='player')throw Error('combat entry');
   attackTarget();
  }else navigate(east(1));
  zero=11270*Math.ceil((performance.now()+6000)/11270);
  previous=zero-3062.5;
  return reduced;
 };
 window.inspectRifle=j=>{
  seen=null;frame(zero-3000+j*62.5);
  if(!seen||maleMotion.demo)throw Error('missing live draw');
  const [skin,d,pose,x,y,h]=seen;
  return {j,skin,d,pose,x,y,h,id:maleMotion.held(),inCombat:!!inBattle(),rounds:weaponState().rounds};
 };
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']});
 const errors=[],cases=[];
 let pipe;
 try{
  for(const reduced of [false,true]){
   const p=await browser.newPage({offline:true,reducedMotion:reduced?'reduce':'no-preference',viewport:{width:1536,height:896}});
   p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network')});
   await p.goto(pathToFileURL(file).href,{timeout:100000});
   await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:80000});
   await p.evaluate(setup);
   await p.waitForTimeout(210);
   for(const id of ['huntingRifle','combatShotgun','laserRifle'])for(const battle of [false,true]){
    assert.equal(await p.evaluate(spec=>prepareRifle(spec),{id,battle}),reduced);
    const capture=film&&!reduced&&!battle&&id==='huntingRifle';
    let rows=[];
    if(capture){
     pipe=spawn(process.env.FFMPEG,['-y','-loglevel','error','-f','image2pipe','-r','16','-vcodec','mjpeg','-i','-','-vcodec','libx264','-threads','2','-crf','15','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'rifle-game.mp4')],{stdio:['pipe','ignore','inherit']});
     const done=once(pipe,'close');
     for(let j=0;j<190;j++){
      rows.push(await p.evaluate(n=>inspectRifle(n),j));
      const buf=await p.screenshot({type:'jpeg',quality:96});
      if(!pipe.stdin.write(buf))await once(pipe.stdin,'drain');
     }
     pipe.stdin.end();assert.equal((await done)[0],0);pipe=null;
     fs.writeFileSync(path.join(out,'rifle-game.json'),JSON.stringify(rows));
    }else rows=await p.evaluate(()=>Array.from({length:88},(_,j)=>inspectRifle(j)));
    const changes=arr=>arr.map(r=>r.pose).filter((pose,i)=>!i||pose!==arr[i-1].pose);
    const poses=changes(rows),idle=changes(rows.slice(48));
    console.log(id,battle,reduced,poses.join(' '));
    assert.deepEqual(idle,(reduced?[0]:[...Array(15).keys(),0]).map(i=>'huntingRifle/Idle:'+i));
    assert(rows.every(r=>r.id===id&&r.inCombat===battle&&r.skin==='Vault'));
    if(battle){
     assert(poses.some(p=>p.startsWith('huntingRifle/Fire:')));
     assert(rows.at(-1).rounds<rows[0].rounds);
    }else{
     assert(poses.some(p=>p.startsWith('huntingRifle/Walk:')));
     assert(poses.some(p=>p.startsWith('huntingRifle/Stop')));
    }
    cases.push({id,battle,reduced,poses,idle});
   }
   await p.close();
  }
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'rifle.json'),JSON.stringify({file:path.basename(file),cases,errors},null,1));
  console.log('PASS live long guns',cases.length);
 }finally{if(pipe)pipe.stdin.end();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
