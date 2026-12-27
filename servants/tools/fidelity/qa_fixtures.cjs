'use strict';
// The same district marker that dispatches after walking. Set up a
// restored visit at its actual approach cell and run the ordinary loop.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [file,out,ids,actors='Vault',items='empty',rates='25']=process.argv.slice(2);
const live=process.env.CANDIDATE==='1',video=process.env.CAPTURE==='1';
const sample=process.env.PROBE==='1',view=process.env.VIEW==='1';
const approach=process.env.APPROACH==='1';
const test={live,video,approach,rows:[],errors:[],network:[]};

function hook(){
 const raf=requestAnimationFrame.bind(window);
 window.requestAnimationFrame=fn=>fn===frame?0:raf(fn);
 const native=window.runZoneAction,draw=drawCast,play=audio.play.bind(audio);
 window.runZoneAction=(zone,id,...args)=>{
  const r=window.place;
  if(r)r.report.calls.push([r.n,id,zone,motion20?.pose,motion20?.contact,motion20?.clock]);
  return native(zone,id,...args);
 };
 audio.play=(name,...args)=>{
  if(window.place)place.report.audio.push([place.n,name]);
  return play(name,...args);
 };
 drawCast=(...args)=>{
  const r=window.place;
  if(r&&args[6]){
   const key=args[2];
   if(key!==r.report.draws.at(-1)?.[1])r.report.draws.push([r.n,key,args[1],...args.slice(3,6)]);
  }
  return draw(...args);
 };
 window.restorePlace=async({id,skin,item,hz,look,approach})=>{
  window.place=null;
  restart();hide();Appearance.apply(look);
  const arm=skin==='Vault'?null:skin.toLowerCase();
  if(arm)state.bag[arm]=1;
  wear(state,arm);unequip(state);state.active=0;
  if(item!=='empty'){
   state.bag[item]=1;
   if(!equip(state,item,0))throw Error('Cannot equip '+item);
   await window.actorTakes?.prepare(skin,item);
  }
  if(playerSkin()!==skin||item==='empty'&&maleMotion.held())throw Error('Wrong loadout');
  const [zone,z]=Object.entries(SERVANTS_ZONES).find(([,v])=>v.zoneProps?.[id]);
  const o=z.zoneProps[id];
  if(!travelToZone(zone,o.anchor,true)&&ACTIVE_ZONE_ID!==zone)throw Error('Unloaded zone');
  hide();renderSlot();renderScene16();
  const tile=document.querySelector('[data-zone-prop="'+id+'"]');
  if(!tile||player.cell!==nearest(...o.anchor))throw Error('Missing stationary approach '+id);
  const dest=player.cell;
  if(approach){
   const from=dest.near.filter(t=>accessiblePath(t,dest).length===1)
    .sort((a,b)=>Math.hypot(b.x-o.x,b.y-o.y)-Math.hypot(a.x-o.x,a.y-o.y))[0];
   if(!from)throw Error('Unreachable approach');
   travelToZone(zone,[from.x,from.y],true);hide();renderSlot();renderScene16();
   if(player.cell.x!==from.x||player.cell.y!==from.y)throw Error('Approach start changed');
  }
  const bg=document.getElementById('plate');
  if(!bg.complete)await bg.decode();
  renderScene16();
  const rect=ctx.canvas.getBoundingClientRect();
  const box={x:Math.max(0,Math.min(896,Math.round(rect.x+player.x*rect.width/ctx.canvas.width-320))),
   y:Math.max(0,Math.min(476,Math.round(rect.y+player.y*rect.height/ctx.canvas.height-245))),width:640,height:420};
  const status=()=>({zone:ACTIVE_ZONE_ID,hp:state.hp,xp:state.xpEarned,bag:{...state.bag},hands:[...state.hands],
   active:state.active,x:player.x,y:player.y,clock:state.clockMin,moving:player.moving,ap:state.combat.ap,
   armor:state.armor,story:JSON.stringify(state.story),rounds:state.rounds});
  const report={id,skin,item,hz,look,zone,point:[o.x,o.y],anchor:o.anchor,before:status(),
   at:[dest.x,dest.y],height:armorSize,box,draws:[],calls:[],audio:[]};
  window.place={id,report,n:-1,t:6000,hz,status};
  return box;
 };
 window.stepPlace=n=>{
  const r=window.place;r.n=n;
  if(!n){
   document.querySelector('[data-zone-prop="'+r.id+'"]').click();
   previous=r.t;
   r.report.motion=null; r.report.delay=0; r.report.walking=!!player.moving;
  }else if(!modal.open)frame(r.t+1000*n/r.hz);
  if(motion20&&!r.report.motion){
   r.report.motion=motion20.id;
   r.report.start=n;
   r.report.delay=motion20.lead||0;
   r.report.busySave=saveSlot21(3,'fixture in progress');
   triggerZonePropClick(r.id);
  }
  if(modal.open&&r.report.opened===undefined)r.report.opened=n;
  return modal.open;
 };
 window.finishPlace=()=>{
  const r=window.place;
  const disk=serializeGame21('fixture complete',false);
  const result={...r.report,after:r.status(),save:[disk.zoneId,disk.state.xpEarned,disk.state.hands,disk.state.armor],
   choices:[...pane.querySelectorAll('.choices button')].map(v=>v.textContent),
   heading:heading(player.dir,player.row),modal:modal.open,finished:!motion20};
  window.place=null;
  return result;
 };
}

async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']});
 try{
  fs.mkdirSync(out,{recursive:true});
  const url=file.startsWith('http')?new URL(file):pathToFileURL(file),local=url.protocol==='file:';
  if(!local&&!['localhost','127.0.0.1','[::1]'].includes(url.hostname))throw Error('Use loopback');
  const p=await browser.newPage({offline:local,viewport:{width:1536,height:896}});
  p.on('pageerror',e=>test.errors.push(e.message.slice(0,140)));
  await p.route(/^https?:/,r=>{
   if(!local&&url.origin===new URL(r.request().url()).origin)return r.continue();
   test.network.push(r.request().url().split('/')[2]);return r.abort();
  });
  await p.goto(url.href,{timeout:120000});
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:120000});
  await p.evaluate(hook);
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  for(const id of ids.split(','))for(const skin of actors.split(',')){
   for(const item of items.split(','))for(const hz of rates.split(',').map(Number)){
    const prefix=[id,skin,item,hz].join('-'),look=process.env.LOOK||'';
    const clip=await p.evaluate(row=>restorePlace(row),{id,skin,item,hz,look,approach});
    if(view)await p.screenshot({clip,path:path.join(out,prefix+'-start.png')});
    if(video||view){
     const lead=video?Math.round(hz*.2):0;
     const limit=Math.ceil(hz*(approach?3.4:3));
     for(let j=-lead;j<limit;j++){
      const complete=j<0?false:await p.evaluate(n=>stepPlace(n),j);
      if(video){
       assert.equal(test.rows.length,0);
       await p.screenshot({clip,path:path.join(out,'f'+String(j+lead).padStart(3,'0')+'.png')});
      }else if(complete)break;
      else if(await p.evaluate(()=>[404,414].includes(motion20?.pose))){
       await p.screenshot({clip,path:path.join(out,prefix+'-hand.png')});
      }
     }
    }else await p.evaluate(hz=>{
     for(let i=0;i<Math.ceil(hz*3.5);i++)if(stepPlace(i))return;
    },hz);
    const r=await p.evaluate(()=>finishPlace());
    test.rows.push(r);
    console.log(prefix,r.motion,r.opened,r.heading,r.calls.length,r.before.x,r.before.y,r.point.join(','));
    if(sample)continue;
    assert(r.modal&&r.finished);
    assert.equal(r.calls.length,1);
    assert.deepEqual(r.calls[0].slice(1,3),[id,r.zone]);
    for(const k of ['zone','armor','moving','hands','active','ap','rounds','clock'])assert.deepEqual(r.before[k],r.after[k]);
    assert.equal(r.walking,approach);
    assert.deepEqual([r.after.x,r.after.y],r.at);
    assert.deepEqual(r.save,[r.zone,r.after.xp,r.after.hands,r.after.armor]);
    if(!live){assert(approach?r.opened>0:r.opened===0);continue}
    assert.equal(r.busySave,false);
    const low=r.motion==='pickup';
    assert(low||r.motion==='use');
    const expected=Array.from({length:low?9:11},(_,i)=>i+(low?400:409));
    const samples=r.draws.filter(([,k])=>Number.isInteger(k)&&k>=400&&k<=419);
    assert.deepEqual(samples.map(d=>d[1]),expected);
    assert(samples.every(([,key,d,x,y])=>d===r.heading&&x===r.at[0]&&y===r.at[1]));
    const stop=r.calls[0];
    assert(stop[4]&&stop[3]===(low?404:414));
    assert.equal(stop[0],samples[low?4:5][0]);
    const delta=stop[5]-r.delay-(low?4:5)/11;
    assert(delta>=-1e-6&&delta<=1/hz+.00001);
    assert.deepEqual(r.audio.map(t=>t[1]).filter(q=>q==='holster18'||q==='draw18'),
     item==='empty'?[]:['holster18','draw18']);
   }
  }
  assert.deepEqual(test.errors.concat(test.network),[]);
  test.complete=true;
 }finally{
  fs.writeFileSync(path.join(out,'trace.json'),JSON.stringify(test));
  await browser.close();
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
