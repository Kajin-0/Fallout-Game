'use strict';
// Full static drawCast audit in a disposable, offline file context. Use the
// real compositor, including cached shadows. Route-dependent offsets are
// measured separately by the gait harness. No player commands or saves.
const {chromium}=require('playwright');
const {readFileSync,writeFileSync,mkdirSync,renameSync}=require('node:fs');
const {join,resolve,basename}=require('node:path');
const {pathToFileURL}=require('node:url');
const {performance}=require('node:perf_hooks');
const assert=require('node:assert/strict');

function plan(size){
  restart();hide();setSize(size);player.moving=false;player.running=false;
  const tasks={};
  for(const actor of Object.keys(humanFrames)){
    const jobs=tasks[actor]=[];
    for(const [key,rows] of Object.entries(humanFrames[actor])){
      if(/^(plasmaPistol|pistol223)\//.test(key))continue;
      for(let i=0;i<rows.length;i++)jobs.push([key,key+':'+i]);
    }
    for(const [key,rows] of Object.entries(runCells[actor]||{})){
      if(['plasmaPistol','pistol223'].includes(key))continue;
      for(let i=0;i<rows.length;i++)jobs.push([key+'/Run',key+'/Run:'+i]);
    }
    const vault=actor==='Vault';
    jobs.push(['free/Idle',0]);
    for(let i=1;i<=(['T51b','Peasant','Enclave'].includes(actor)?8:16);i++)jobs.push(['free/Walk',i]);
    if(!vault&&!['Combat','Leather','Metal','Jacket','T51b'].includes(actor))continue;
    for(let i=vault?109:110;i<=(vault?118:117);i++)jobs.push(['free/Punch',i]);
    for(let i=119;i<=134;i++)jobs.push(['free/Kick',i]);
    for(let i=0;i<(vault?21:13);i++)jobs.push([i<(vault?6:4)?'free/Hit1':
      vault&&i<12?'free/Hit2':!vault&&i===4?'free/Down':i===20?'free/Recovery':'free/Dodge',200+i]);
    for(let i=0;i<20;i++)jobs.push([i<9?'free/Pickup':'free/Use',400+i]);
  }
  return {tasks,canvas:[ctx.canvas.width,ctx.canvas.height],tiles:combatPages.stats()};
}

function frames({actor,jobs,size,wide}){
  const W=wide?(size===148?536:724):(size===148?352:490);
  const H=wide?(size===148?448:616):(size===148?282:394);
  const columns=Math.min(3,Math.floor(ctx.canvas.width/W));
  const rows=Math.min(2,Math.floor(ctx.canvas.height/H));
  const width=columns*W,height=rows*H,batch=rows*columns;
  if(!columns||!rows)throw Error('Viewport too small for sample');
  const layer=document.createElement('canvas');
  layer.width=W;layer.height=H;
  const shadow=layer.getContext('2d',{willReadFrequently:true});
  shadow.translate(W/2,H*.7);
  const data=[],original=state.appearance,start=performance.now();
  const sample=document.createElement('canvas');sample.width=width;sample.height=height;
  const g=sample.getContext('2d',{willReadFrequently:true});
  const stable=()=>JSON.stringify([state.hp,state.combat.ap,state.bag,state.active,player.x,player.y,player.dir]);
  const before=stable();
  ctx.save();ctx.resetTransform();state.appearance='';
  try{
    for(const [group,key] of jobs){
      const block=[];
      for(let b=0;b<6;b+=batch){
        ctx.clearRect(0,0,width,height);
        for(let i=0;i<batch&&i+b<6;i++){
          const x=(i%columns)*W,y=Math.floor(i/columns)*H;
          ctx.save();
          try{
            ctx.beginPath();ctx.rect(x,y,W,H);ctx.clip();
            drawCast(actor,b+i,key,x+W/2,y+Math.floor(H*.70),size,true);
          }finally{ctx.restore()}
        }
        g.clearRect(0,0,width,height);g.drawImage(ctx.canvas,0,0,width,height,0,0,width,height);
        const raw=new Uint32Array(g.getImageData(0,0,width,height).data.buffer);
        for(let i=0;i<batch&&i+b<6;i++){
          const x=(i%columns)*W,y=Math.floor(i/columns)*H;
          let opaque=0,hash=0,hash2=0,edge=0;
          for(let row=0;row<H;row++){
            let n=(row+y)*width+x;
            for(let col=0;col<W;col++,n++){
              const c=raw[n];if(!c)continue;
              if((c>>>24)>90)opaque++;
              if((c>>>24)>8&&(row===0||col===0||row===H-1||col===W-1))edge++;
              hash=Math.imul(hash^c,16777619);
              hash2=Math.imul(hash2+(c^(row*W+col)),0x9e3779b1);
            }
          }
          // Each cast already includes the actual rendered shadow. Here also
          // validate the separate shadow lookup used by the bank sweep.
          const hasShade=typeof key==='string'&&maleMotion.shade(shadow,actor,b+i,key,size);
          block.push([hash,hash2,opaque,edge,hasShade?1:0]);
        }
      }
      data.push([group,key,block]);
    }
  }finally{state.appearance=original;ctx.restore()}
  if(before!==stable())throw Error('Draw changed gameplay state');
  return {data,elapsed:performance.now()-start,rect:[W,H],batch};
}

async function main(file,out,spec){
  mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
    args:['--disable-dev-shm-usage','--allow-file-access-from-files','--autoplay-policy=user-gesture-required']});
  const report={file:basename(file),errors:[],memory:[],localWebP:{requested:0,loaded:0,types:{}},sizes:{},
      method:'Two non-cryptographic pixel checksums, coverage and edge flags, six static drawCast calls per distinct bank index. Browser-only Linux PSS samples, not a continuous peak.'};
  const save=()=>{
    writeFileSync(join(out,'partial'),JSON.stringify(report));
    renameSync(join(out,'partial'),join(out,'coverage.json'));
  };
  const start=performance.now();
  const cdp=await browser.newBrowserCDPSession();
  let phase='launch',active=false;
  // Process enumeration is restricted to the fresh Chromium instance.
  const memory=async()=>{
    if(active)return;
    active=true;
    try{
      const {processInfo}=await cdp.send('SystemInfo.getProcessInfo');
      let pss=0,renderer=0,read=0;
      for(const proc of processInfo){
        try{
          const data=readFileSync('/proc/'+proc.id+'/smaps_rollup','utf8');
          const n=Number(data.match(/^Pss:\s+(\d+) kB/m)[1]);
          pss+=n;read++;if(proc.type==='renderer')renderer+=n;
        }catch{} // a process may finish during the query
      }
      report.memory.push({ms:Math.round(performance.now()-start),phase,pssKiB:pss,rendererKiB:renderer,read,seen:processInfo.length});
    }catch(e){if(phase!=='done')report.errors.push('memory '+e.message.slice(0,90))}
    finally{active=false}
  };
  const timer=setInterval(memory,2600);
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900},offline:true});
    const url=pathToFileURL(resolve(file)).href;
    page.on('pageerror',e=>report.errors.push(e.message.slice(0,135)));
    // modules.js decodes embedded tile bytes into local WebP object URLs.
    // Require image requests from this document, with an actual WebP response.
    const localTile=r=>r.resourceType()==='image'&&r.url().startsWith('blob:')&&
      new URL(r.url()).origin==='null'&&r.frame()===page.mainFrame();
    page.on('request',r=>{
      if(r.url()===url)return;
      if(localTile(r)){report.localWebP.requested++;return}
      report.errors.push('unexpected '+r.url().split(':')[0]+' '+r.resourceType());
    });
    page.on('response',r=>{
      if(!localTile(r.request()))return;
      const type=r.headers()['content-type'];
      report.localWebP.types[type]=(report.localWebP.types[type]||0)+1;
      if(type==='image/webp'&&r.status()===200)report.localWebP.loaded++;
      else report.errors.push('bad tile response '+r.status()+' '+type);
    });
    await memory();phase='load';
    const t0=performance.now();
    await page.goto(url,{timeout:180000});
    await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:150000});
    report.loadMs=performance.now()-t0;
    phase='ready';await memory();save();
    console.log('ready',report.file,Math.round(report.loadMs),'ms',report.localWebP,report.errors.slice(0,3));
    assert.deepEqual(report.errors,[]);
    for(const size of spec.split(',').map(Number)){
      assert([148,214].includes(size));
      const {tasks,canvas,tiles}=await page.evaluate(plan,size);
      const sample=report.sizes[size]={canvas,tiles,counts:{},signatures:{}};
      for(const [actor,jobs] of Object.entries(tasks)){
        phase=size+'/'+actor;
        const data=sample.signatures[actor]=[];
        const t=performance.now();
        for(let i=0;i<jobs.length;i+=32){
          const part=await page.evaluate(frames,{actor,jobs:jobs.slice(i,i+32),size,wide:false});
          data.push(...part.data);sample.rect=part.rect;sample.batch=part.batch;
          assert(part.data.every(r=>r[2].length===6));
        }
        // Include every spear exposure in the wide set so even a changed
        // outline uses identical rectangles in the two independent builds.
        const more=data.reduce((v,row,i)=>{
          if(row[0].startsWith('spear/')||row[2].some(x=>x[3]))v.push(i);
          return v;
        },[]);
        for(let i=0;i<more.length;i+=18){
          const indices=more.slice(i,i+18);
          const part=await page.evaluate(frames,{actor,jobs:indices.map(n=>jobs[n]),size,wide:true});
          part.data.forEach((v,j)=>{data[indices[j]]=[...v,'wide']});
          sample.wideRect=part.rect;
        }
        const list=data.flatMap(a=>a[2]);
        sample.counts[actor]={draws:list.length,empty:list.filter(v=>!v[2]).length,
          edges:list.filter(v=>v[3]>0).length,shadows:list.reduce((s,v)=>s+v[4],0),ms:Math.round(performance.now()-t)};
        console.log(phase,JSON.stringify(sample.counts[actor]));
        await memory();save();
      }
      sample.end=await page.evaluate(()=>({tiles:combatPages.stats(),appearance:Appearance.memory()}));
      sample.total=Object.values(sample.counts).reduce((s,r)=>s+r.draws,0);
      sample.shadows=Object.values(sample.counts).reduce((s,r)=>s+r.shadows,0);
      assert.equal(sample.total,25524);
      assert.equal(sample.shadows,3942);
      assert.equal(sample.total+sample.shadows,29466);
      assert.equal(Object.values(sample.counts).reduce((n,r)=>n+r.edges+r.empty,0),0);
      save();
    }
    assert.deepEqual(report.errors,[]);
    assert.equal(report.localWebP.loaded,report.localWebP.requested);
    report.complete=true;
  }finally{
    phase='done';clearInterval(timer);save();await browser.close();
  }
}
if(require.main===module)main(...process.argv.slice(2)).catch(e=>{console.error(e.stack.slice(0,550));process.exitCode=1});
