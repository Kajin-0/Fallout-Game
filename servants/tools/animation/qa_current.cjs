'use strict';
// Headless file-origin checks against either the ordinary or private edition.
// Keep hot tile draws and source-resolution draws distinct. The game owns
// the caches, the gear clock and all accepted character art.
const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');

function inspectBank(){
  const records={};
  for(const [name,key,prop] of [['main','LAST_DRAW_BAKED_SFX','clips'],['extras','LAST_DRAW_BAKED_EXTRAS32','extras32']]){
    const expected=Object.keys(window[key]||{}).sort(),bank=audio.bank[prop]||new Map();
    const clips=[...bank].map(([id,c])=>{
      const n=c.channels?.length||0,samples=c.channels?.[0].length||0;
      let good=!!samples&&n<=2&&c.rate>0;
      for(const values of c.channels||[])good=good&&values.length===samples&&values.every(Number.isFinite);
      return {id,n,rate:c.rate,samples,good};
    });
    records[name]={expected,decoded:clips.length,ids:[...bank.keys()].sort(),clips};
  }
  return records;
}

function timing(){
  const samples={},problems=[];
  function sample(name,duration,read){
    let last=null;const keys=[];
    for(let ms=0;ms<duration-1e-5;ms++){
      const k=read(ms*.001);
      if(!k||!k.includes(':'))problems.push({name,ms,k});
      if(k!==last)keys.push([ms,k]);
      last=k;
    }
    return samples[name]={keys,duration};
  }
  for(const weapon of ['pistol','pistol223','plasmaPistol']){
    for(const high of [false,true]){
      const clock=shot26[high?'high':'low'];
      const mode={weapon};
      const energyHold=typeof energyShotLife2274==='function'?energyShotLife2274(weapon):0;
      const wind=clock.ms[clock.contact]*.001;
      const seq=sample(weapon+(high?'/High':'/Low'),clock.end,t=>shotPose26({mode,t,high,wind}));
      if(!seq.keys.every(([ms,k],i)=>clock.ms[i]===ms&&k==='pistol/'+(high?'High':'Low')+':'+i)||
         seq.keys.length!==clock.ms.length)problems.push({weapon,high,seq});
      if(energyHold>0){
        const contact=clock.ms[clock.contact],relax=clock.ms[clock.contact+2];
        const energyExtra=Math.max(0,energyHold-(relax-contact)*.001);
        sample(weapon+(high?'/HighEnergy':'/LowEnergy'),clock.end+energyExtra*1000,
               t=>shotPose26({mode,t,wind,high,energyHold,energyExtra}));
      }
    }
  }
  for(const weapon of ['huntingRifle','combatShotgun','laserRifle','smg10','spear','throwingSpear']){
    for(const high of [false,true])for(const shots of [1,3,6]){
      if(maleMotion.family(weapon)==='spear'&&(shots!==1||high))continue;
      const mode={weapon,shots,throwing:weapon==='throwingSpear'};
      const motion=maleMotion.timing(mode,high);
      const run=sample([weapon,high?'high':'normal',shots].join('/'),motion.span*1000,
        t=>maleMotion.attack({mode,t,motion,wind:motion.wind,high,thrustClip:'Thrust'}));
      run.motion=motion;
      if(mode.throwing&&!run.keys.some(([ms,pose])=>ms===450&&pose==='spear/Throw:5'))problems.push({weapon,run});
      for(const [,k] of run.keys){
        const [name,index]=k.split(':');
        if(!humanFrames.Vault[name]?.[index])problems.push({weapon,k});
      }
    }
  }
  return {samples,problems};
}

function sweep({size,packed}){
  const check=(ok,t)=>{if(!ok)throw Error(t)};
  setSize(size);player.moving=false;
  const before=combatPages.stats(),started=performance.now();
  const counts={},images=new Set(),bad=[];
  let draws=0,source=null,probe='';
  const sink={canvas:document.createElement('canvas'),save(){},restore(){},drawImage(im,sx,sy,w,h,x,y,dw,dh){
    const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height;
    if(![sx,sy,w,h,x,y,dw,dh].every(Number.isFinite)||sx<-.001||sy<-.001||
       sx+w>iw+.01||sy+h>ih+.01||Math.min(w,h,dw,dh)<=0)bad.push([probe,sx,sy,w,h,iw,ih]);
    images.add(im);draws++;source=[im,sx,sy,w,h,x,y,dw,dh];
  }};
  for(const skin of Object.keys(humanFrames)){
    const matrix=counts[skin]={};
    function cell(group,k,n){
      const m=matrix[group]??={poses:0,facings:0,sha:0,shadow:0};
      m.poses++;
      for(let d=0;d<6;d++){
        const a=draws;probe=[skin,k,d];
        castFrame(sink,skin,d,k,0,0,size);
        check(a+1===draws,'did not resolve '+probe);
        m.facings++;
        for(const v of source.slice(1))m.sha=Math.imul((m.sha^(v*1000|0)),16777619);
        if(typeof k==='string'&&maleMotion.shade(sink,skin,d,k,size))m.shadow++;
      }
    }
    for(const [key,keys] of Object.entries(humanFrames[skin])){
      if(/^(plasmaPistol|pistol223)\//.test(key))continue;
      keys.forEach((r,i)=>cell(key,key+':'+i));
    }
    for(const [name,keys] of Object.entries(runCells[skin]||{})){
      if(['plasmaPistol','pistol223'].includes(name))continue;
      keys.forEach((r,i)=>cell(name+'/Run',name+'/Run:'+i));
    }
    const vault=skin==='Vault';
    cell('free/Idle',0);
    for(let i=1;i<=(['T51b','Peasant','Enclave'].includes(skin)?8:16);i++)cell('free/Walk',i);
    if(!vault&&!['Combat','Leather','Metal','Jacket','T51b'].includes(skin))continue;
    for(let i=vault?109:110;i<=(vault?118:117);i++)cell('free/Punch',i);
    for(let i=119;i<=134;i++)cell('free/Kick',i);
    for(let i=0;i<(vault?21:13);i++)cell(i<(vault?6:4)?'free/Hit1':
        vault&&i<12?'free/Hit2':!vault&&i===4?'free/Down':i===20?'free/Recovery':'free/Dodge',200+i);
    for(let i=0;i<20;i++)cell(i<9?'free/Pickup':'free/Use',400+i);
  }
  const stats=combatPages.stats();
  const hits=stats.hits-before.hits,misses=stats.misses-before.misses;
  if(packed&&size<=164)check(hits>0,'packed tiles not used');
  if(size>164)check(hits===0,'full-size tile sampling');
  return {size,counts,draws,distinctSources:images.size,hits,misses,stats,bad,
          scope:'real castFrame and shade calls to validating draw sink',elapsed:performance.now()-started};
}

function rasterize(size){
  setSize(size);player.moving=false;player.running=false;
  const snapshots={},fails=[],counts={};
  const sample=document.createElement('canvas');
  sample.width=432;sample.height=368;
  const g=sample.getContext('2d',{willReadFrequently:true});
  const original=state.appearance;state.appearance='';
  const start=performance.now(),stats=combatPages.stats();
  const stateView=()=>JSON.stringify([state.bag,state.active,state.hp,state.combat.ap,player.x,player.y,player.dir]);
  const before=stateView();
  try{
    for(const skin of Object.keys(humanFrames)){
      const poses=[0,1,5,'pistol/Idle:0','pistol/Idle:5','pistol/High:3','pistol/Low:2','free/Run:8',
        'huntingRifle/Equip:5','huntingRifle/Idle:0','spear/Thrust:3','smg10/Fire:2','body/Prone:0'];
      if(skin==='T51b')poses.push(114,126,404,414,212);
      if(skin==='Vault')poses.push('body/Explode:8','body/Ripped:10','body/Chest:7','body/Pool:0',
          'body/Back:2','body/RiseBack:5','body/RiseChest:3',114,126,404,414,213);
      for(const pose of poses)for(let d=0;d<6;d++){
        ctx.save();
        try{
          ctx.resetTransform();ctx.clearRect(0,0,432,368);
          drawCast(skin,d,pose,216,261,size,true);
          g.clearRect(0,0,432,368);g.drawImage(ctx.canvas,0,0,432,368,0,0,432,368);
        }finally{ctx.restore()}
        const raw=g.getImageData(0,0,432,368);
        let opaque=0,sum=0;
        for(const v of new Uint32Array(raw.data.buffer)){
          if((v>>>24)>90)opaque++;
          sum=Math.imul(sum^v,16777619);
        }
        if(opaque<75)fails.push([skin,pose,d,opaque]);
        snapshots[[skin,pose,d]]=[sum,opaque];
        counts[skin]=(counts[skin]||0)+1;
      }
    }
  }finally{state.appearance=original}
  const end=combatPages.stats();
  return {size,counts,snapshots,fails,stable:before===stateView(),hits:end.hits-stats.hits,
          misses:end.misses-stats.misses,elapsed:performance.now()-start,appearance:Appearance.memory()};
}

async function main(file,out,mode){
  const required={standard:0,modular:0,private:82}[mode];
  assert(Number.isInteger(required));fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
    args:['--disable-dev-shm-usage','--allow-file-access-from-files','--autoplay-policy=user-gesture-required']});
  const result={file:path.basename(file),mode,errors:[],requests:[],sweeps:[],raster:[]};
  const save=()=>fs.writeFileSync(path.join(out,'current.json'),JSON.stringify(result,null,1));
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900},offline:true});
    const url=pathToFileURL(path.resolve(file)).href,t0=performance.now();
    page.on('pageerror',e=>result.errors.push(e.message.slice(0,140)));
    page.on('request',r=>{
      if(/^https?:/.test(r.url())||mode!=='modular'&&r.url().startsWith('file:')&&r.url()!==url)
        result.requests.push(r.url().slice(0,120));
    });
    await page.goto(url,{timeout:180000});
    await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:150000});
    result.loadMs=performance.now()-t0;
    result.bank=await page.evaluate(inspectBank);
    save();
    const banks=Object.values(result.bank);
    assert.equal(banks.reduce((r,b)=>r+b.expected.length,0),required);
    for(const b of banks){
      assert.deepEqual(b.ids,b.expected);
      assert(b.clips.every(x=>x.good));
    }
    await page.evaluate(()=>{restart();hide()});
    result.clocks=await page.evaluate(timing);save();
    for(const size of [148,214]){
      const sweepResult=await page.evaluate(sweep,{size,packed:mode!=='modular'});
      result.sweeps.push(sweepResult);save();
      console.log('routing',size,sweepResult.draws,sweepResult.hits,sweepResult.bad.length);
      const samples=await page.evaluate(rasterize,size);result.raster.push(samples);save();
      console.log('raster',size,Object.keys(samples.snapshots).length,samples.elapsed.toFixed(1),samples.fails.length);
    }
    assert.deepEqual(result.clocks.problems,[]);
    for(const r of result.sweeps)assert.deepEqual(r.bad,[]);
    for(const r of result.raster){assert.deepEqual(r.fails,[]);assert(r.stable)}
    assert.deepEqual(result.errors,[]);assert.deepEqual(result.requests,[]);
    result.passed=true;
    console.log('offline',mode,required,'cues',Object.keys(result.clocks.samples).length,'clocks',result.loadMs.toFixed(0),'ms');
  }finally{save();await browser.close()}
}
if(require.main===module)main(...process.argv.slice(2)).catch(e=>{console.error(e.stack.slice(0,960));process.exitCode=1});
