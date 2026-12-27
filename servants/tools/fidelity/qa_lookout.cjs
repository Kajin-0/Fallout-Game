'use strict';
// Hold a real unarmed slot through the idle cue. Compare the status and
// actual paints at native frame rates. No substitute sprite renderer.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const [file,out,actors='Vault',dirs='2',rates='25']=process.argv.slice(2);
const live=!!process.env.TAKES,video=!!process.env.CAPTURE,look=process.env.LOOK||'';
const signal=!!process.env.SIGNAL;
assert(['','A','B','C','D'].includes(look));
async function main(){
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const report={rows:[],errors:[],network:[],live,video,signal};
 fs.mkdirSync(out,{recursive:true});
 try{
  const online=file.startsWith('http'),url=online?file:pathToFileURL(file).href;
  const host=new URL(url);
  if(online&&!['localhost','127.0.0.1','[::1]'].includes(host.hostname))throw Error('Use isolated loopback');
  const page=await b.newPage({offline:!online,viewport:{width:1536,height:896}});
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
   const paint=drawCast,extra=window.playExtra32;
   window.playExtra32=(key,...args)=>{
    if(window.log)log.sounds.push([log.at,key]);
    return extra(key,...args);
   };
   drawCast=(...v)=>{
    if(v[6]&&window.log&&log.paints.at(-1)?.[1]!==v[2])log.paints.push([log.at,v[2],v[0],v[1],v[3],v[4],v[5]]);
    return paint(...v);
   };
   window.sampleAt=i=>{log.at=i;frame(log.base+i*log.step)};
   window.snapshot=()=>[state.hp,state.combat.ap,player.x,player.y,player.dir,player.row,state.active,
                          state.hands.slice(),handAction(state),state.appearance];
  });
  for(const actor of actors.split(','))for(const d of [...dirs].map(Number))for(const hz of rates.split(',').map(Number)){
   const options=await page.evaluate(async({actor,d,hz,look,signal})=>{
    window.log=null;Math.random=()=>.72;
    restart();hide();Appearance.apply(look);setSize(148);
    const armor=actor==='Vault'?null:actor==='T51b'?'power':actor.toLowerCase();
    if(armor)state.bag[armor]=1;
    wear(state,armor);
    state.active=d%2;unequip(state);
    player.dir=d<3?1:-1;player.row=d<3?d-1:4-d;
    if(!unarmed(handAction(state))||actor!==playerSkin())throw Error('Loadout');
    audio.enabled=signal;
    if(signal){startAudio();if(!audio.enabled||!audio.ctx)throw Error('Sound not initialized')}
    await window.actorTakes?.prepare(actor,'free');
    const step=1000/hz,base=20000;
    // Skip only the uneventful wait before the exposure, in 200ms
    // increments. All active samples are normal frame() calls.
    for(let i=0;i<=67;i++){
     now=(base-14000+i*200)*.001;
     pose18(player,state.combat,0);
    }
    previous=base-600;
    const t=window.log={actor,d,hz,look,base,step,at:-1,sounds:[],paints:[],before:snapshot()};
    if(signal)tickIdleFidget32(24);
    const bounds=ctx.canvas.getBoundingClientRect();
    return {n:Math.round(3.2*hz),clip:{
      x:Math.round(Math.max(0,Math.min(896,bounds.x+player.x*bounds.width/ctx.canvas.width-310))),
      y:Math.round(Math.max(0,Math.min(476,bounds.y+player.y*bounds.height/ctx.canvas.height-278))),width:640,height:420}};
   },{actor,d,hz,look,signal});
   if(video){
    for(let i=0;i<options.n;i++){
     await page.evaluate(i=>sampleAt(i-13),i);
     await page.screenshot({path:path.join(out,'f'+String(i).padStart(3,'0')+'.png'),clip:options.clip});
    }
   }else await page.evaluate(n=>{for(let i=-Math.round(.52*log.hz);i<n-Math.round(.52*log.hz);i++)sampleAt(i)},options.n);
   const row=await page.evaluate(()=>{
    const t=log;
    t.after=snapshot();
    window.log=null;
    return t;
   });
   report.rows.push(row);
   assert.deepEqual(row.before,row.after);
   assert(row.paints.every(p=>p[2]===actor&&p[3]===d));
   const parts=row.paints.filter(p=>String(p[1]).startsWith('@free/Survey:'));
   assert.equal(row.paints.at(-1)?.[1],0);
   if(signal)assert.deepEqual(row.sounds.map(k=>k[1]),['idleHuman']);
   if(live)assert.deepEqual(parts.map(p=>p[1]),Array.from({length:12},(_,i)=>'@free/Survey:'+i));
   else assert.equal(parts.length,0);
  }
  assert.deepEqual(report.network,[]);assert.deepEqual(report.errors,[]);
  console.log('Lookout',report.rows.length,'cases','live',live,'human cue',signal);
  report.complete=true;
 }finally{
  fs.writeFileSync(path.join(out,'trace.json'),JSON.stringify(report,null,1));
  await b.close();
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
