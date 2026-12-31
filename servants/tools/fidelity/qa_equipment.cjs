'use strict';
// Test actual paints. In particular no manual renderScene16 between calls
// to frame, which would disguise dropped keys in the inventory redraw loop.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const look=process.env.LOOK||'';assert(['','A','B','C','D'].includes(look));
const [file,out,actors='Vault',weapons='pistol,spear,huntingRifle,smg10',dirs='1',rates='25']=process.argv.slice(2);
const cycles={smg10:10,pistol:10,pistol223:10,plasmaPistol:10,huntingRifle:9,laserRifle:9,combatShotgun:9,spear:9,throwingSpear:9,ripper:5,rocketLauncher:11,flamer:12,m60:12};
const idle={spear:12,smg10:16,rocketLauncher:10,flamer:11,m60:11};
const drawing=!!process.env.DRAW,brow=!!process.env.BROW;
const live=!!process.env.TAKES,video=!!process.env.CAPTURE;
async function check(){
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const report={rows:[],errors:[],network:[],live,video};
 fs.mkdirSync(out,{recursive:true});
 try{
  const online=file.startsWith('http'),url=online?file:pathToFileURL(file).href;
  const host=new URL(url);
  if(online&&!['localhost','127.0.0.1','[::1]'].includes(host.hostname))throw Error('Use isolated loopback');
  const page=await browser.newPage({offline:!online,viewport:{width:1536,height:896}});
  page.on('pageerror',e=>report.errors.push(e.message.slice(0,160)));
  await page.route(/^https?:/,r=>{
   const u=new URL(r.request().url());
   if(online&&u.origin===host.origin)return r.continue();
   report.network.push(u.origin);return r.abort();
  });
  await page.goto(url,{timeout:120000});
  await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:120000});
  await page.evaluate(()=>{
   const raf=requestAnimationFrame.bind(window);
   window.requestAnimationFrame=f=>f===frame?0:raf(f);
   const paint=drawCast,play=audio.play.bind(audio);
   drawCast=(...v)=>{
    if(v[6]&&window.checkpoint){
     const rows=checkpoint.paints;
     if(rows.at(-1)?.[1]!==v[2])rows.push([checkpoint.at,v[2],v[0],v[1],v[3],v[4],v[5]]);
    }
    return paint(...v);
   };
   audio.play=(cue,...args)=>{if(window.checkpoint)checkpoint.sound.push([checkpoint.at,cue]);return play(cue,...args)};
   window.advanceSample=i=>{
    const t=checkpoint;
    t.at=i;
    if(i===t.swap){
     document.querySelector('#swap').click();
     if(!gate18?.gear)throw Error('Unreachable swap');
     t.gate=[gate18.out,gate18.duration,gate18.was,gate18.next];
     t.base=gate18.last-i*t.step;
    }
    if(i!==t.swap)frame(t.base+i*t.step);
    if(i>=t.swap&&t.completed===undefined&&!gate18)t.completed=i;
   };
   window.statusSnapshot=()=>[state.active,state.hp,state.combat.ap,player.x,player.y,player.dir,player.row,
                               handAction(state),state.bag[checkpoint.id],weaponState(checkpoint.id).rounds];
  });
  for(const actor of actors.split(','))for(const id of weapons.split(',')){
   for(const d of [...dirs].map(Number))for(const hz of rates.split(',').map(Number)){
    const config=await page.evaluate(async ({actor,id,d,hz,live,drawing,look,brow})=>{
     window.checkpoint=null;Math.random=()=>.37;
     restart();hide();Appearance.apply(look);setSize(148);
     const wearId=actor==='Vault'?null:actor==='T51b'?'power':actor.toLowerCase();
     if(wearId)state.bag[wearId]=1;
     wear(state,wearId);
     player.dir=d<3?1:-1;player.row=d<3?d-1:4-d;
     state.bag[id]=1;state.active=0;
     if(!equip(state,id,0)||playerSkin()!==actor)throw Error('Suit or equipment mismatch');
     weaponState(id).rounds=goods[id].weapon.capacity;if(drawing)state.active=1;renderSlot();
     if(live&&!window.actorTakes)throw Error('Missing private overlay');
     await window.actorTakes?.prepare(actor,id);
     const step=1000/hz,swap=Math.round(2.64*hz),start=(brow?7245:11270)*3-360;
     const t=window.checkpoint={actor,id,d,hz,step,swap,base:start,paints:[],sound:[]};
     // Exercise the real scheduler with one eligible actor before sampling.
     // Advance past its maximum cooldown between independent fixtures.
     if(live&&!drawing&&id==='smg10'&&window.fieldFidgets){
      const clock=window.fieldFidgets;
      const time=t.base=window.smgFixtureTime=(window.smgFixtureTime||start)+20000;
      clock.begin(time,state,window.ACTIVE_ZONE_ID,true,{left:0,top:0,right:100,bottom:100});
      clock.see(player,50,90,80);
      if(clock.finish()!==player)throw Error('Missing inspection cue');
     }
     t.before=statusSnapshot();
     previous=t.base-step;now=previous*.001;
     const r=ctx.canvas.getBoundingClientRect();
     return {swap,frames:swap+Math.round(1.2*hz),clip:{
       x:Math.round(Math.max(0,Math.min(896,r.x+player.x*r.width/ctx.canvas.width-310))),
       y:Math.round(Math.max(0,Math.min(476,r.y+player.y*r.height/ctx.canvas.height-278))),width:640,height:420}};
    },{actor,id,d,hz,live,drawing,look,brow});
    if(video){
     for(let i=0;i<config.frames;i++){
      await page.evaluate(i=>advanceSample(i),i);
      await page.screenshot({path:path.join(out,'f'+String(i).padStart(3,'0')+'.png'),clip:config.clip});
     }
    }else await page.evaluate(n=>{for(let i=0;i<n;i++)advanceSample(i)},config.frames);
    const row=await page.evaluate(()=>{
     const t=window.checkpoint;
     delete t.base;t.after=statusSnapshot();window.checkpoint=null;return t;
    });
    report.rows.push(row);
    const held=['flamer','m60'].includes(id)?'heavy':id;
    const poses=row.paints.map(p=>p[1]);
    const stow=poses.filter(k=>String(k).includes('/Unequip:'));
    const survey=poses.filter(k=>/^@(spear\/Idle|smg10\/Inspect):/.test(k));
    if(['rocketLauncher','flamer','m60'].includes(id)){
     // The zero key doubles as the neutral hold before and after inspection.
     const inspect=poses.filter(k=>String(k).startsWith('@'+held+'/Idle:'));
     if(inspect.length>1&&inspect.at(-1)==='@'+held+'/Idle:0')inspect.pop();
     survey.push(...inspect);
    }
    const ms=row.gate[1];
    assert.deepEqual(row.paints.map(p=>p[2]).filter(a=>a!==actor),[]);
    assert(row.paints.every(p=>p[3]===d));
    assert.equal(row.gate[drawing?3:2],id);
    assert.equal(ms,id.toLowerCase().includes('spear')?800:480);
    assert.equal(row.gate[0],drawing?0:ms);
    assert(Math.abs((row.completed-row.swap)*row.step-ms)<=row.step+.001);
    assert.equal(row.after[0],drawing?0:1);
    assert.deepEqual(row.before.slice(1,7),row.after.slice(1,7));
    assert.deepEqual(row.before.slice(8),row.after.slice(8));
    if(live&&drawing){
     const draw=poses.filter(k=>String(k).startsWith('@huntingRifle/Draw:'));
     if(['rocketLauncher','flamer','m60'].includes(id)){
      const carry=poses.filter(k=>String(k).startsWith('@'+held+'/Equip:'));
      assert.deepEqual(carry,Array.from({length:cycles[id]},(_,i)=>'@'+held+'/Equip:'+i));
     }
     if(['huntingRifle','laserRifle','combatShotgun'].includes(id)){
      assert.deepEqual(draw,Array.from({length:actor==='T51b'?10:9},(_,i)=>'@huntingRifle/Draw:'+i));
     }
    }
    if(live&&!drawing){
     // Armored strips 143-48,55,63,72 have different stow lengths.
     const plated={pistol:11,pistol223:11,plasmaPistol:11,smg10:6,spear:10,huntingRifle:9};
     const length=actor==='T51b'&&plated[id]||cycles[id];
     for(const [capture,count] of [[stow,length],[survey,idle[id]]]){
      if(count)assert.deepEqual(capture.map(k=>Number(k.split(':')[1])),Array.from({length:count},(_,i)=>i));
     }
    }
    if(live&&brow){
     const seen=poses.filter(k=>String(k).startsWith('@pistol/Brow:'));
     if(actor==='Combat'){
      assert.deepEqual(seen,Array.from({length:9},(_,i)=>'@pistol/Brow:'+(i+1)));
     }else assert.equal(seen.length,0);
    }
    if(video)console.log('paints',poses.join(' '));
   }
   console.log(actor,id,report.rows.length,'checked');
  }
  assert.deepEqual(report.network,[]);assert.deepEqual(report.errors,[]);
  report.complete=true;
 }finally{
  fs.writeFileSync(path.join(out,'equipment.json'),JSON.stringify(report,null,1)+'\n');
  await browser.close();
 }
}
check().catch(e=>{console.error(e);process.exitCode=1});
