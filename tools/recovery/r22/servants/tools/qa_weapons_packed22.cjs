'use strict';
// Cold browser attestation. Hash bytes from the loaded standalone, then
// exercise the actual canvas renderer. No server and no network access.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const spec=require('./male/r22/registry22.json');

async function verify(spec){
  const check=(v,m)=>{if(!v)throw Error(m)};
  const report={pages:0,streams:0,crops:0,negative:0,looks:0,items:{},roles:{}};
  const sha=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),n=>n.toString(16).padStart(2,'0')).join('');
  const encoded=s=>sha(new TextEncoder().encode(s));
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const signature=async table=>{
    const rows=[];
    for(const k of Object.keys(table).sort()){
      table[k].forEach((dirs,i)=>{
        check(dirs.length===6,k+' missing a direction');
        dirs.forEach((row,d)=>rows.push(k+':'+i+'.'+d+' '+row.map(n=>typeof n==='string'?n:Math.round(n*1e4)).join(',')));
      });
    }
    return encoded(rows.join('\n')+'\n');
  };
  const digest=async url=>{
    check(typeof url==='string'&&url.startsWith('data:image/webp;base64,'),'missing inline WebP');
    return sha(await (await fetch(url)).arrayBuffer());
  };
  const page=async (url,hash,tag)=>{
    check(typeof hash==='string'&&await digest(url)===hash,'changed page '+tag);
    report.pages++;
  };
  const pages=async (a,b,k)=>{
    check(a.length===b.length,k+' page count');
    for(let i=0;i<a.length;i++)await page(a[i],b[i],k+'/'+i);
  };
  await pages(humanSheets,spec.hashes.human,'human');
  await pages(runSheets,spec.hashes.run,'run');
  await pages(identitySources,spec.hashes.looks,'head');
  for(const [n,a]of Object.entries(spec.hashes.back))await pages(identityUnderlays[n],a,'under/'+n);
  for(const [name,hash] of Object.entries(spec.hashes.classic))await page(lastDrawFrames[name],hash,name);

  check(!Object.keys(lastDrawFrames).some(k=>k.startsWith('gun-')),'obsolete numeric gun page');
  check(eq(gunSlots22,spec.slots)&&gunSlots22.length===33,'gun fallback mapping');
  check(eq(phases22,spec.phases),'wrong intermediate schedule');
  check(eq(knuckles22,spec.knuckles),'punch marker table');
  check(eq(spearFlight,spec.throw),'incorrect projectile crop');
  check(eq(thrustClock22,spec.thrust)&&eq(punchClock22,spec.punch)&&eq(walkArc22,spec.stride),'motion clocks');
  report.knuckles=0;report.handoffs=0;
  const listed=Object.keys(goods).filter(id=>goods[id].weapon&&maleMotion.authored(id)).sort();
  check(eq(listed,Object.keys(spec.aliases).sort()),'weapon aliases '+listed);
  for(const [id,w] of Object.entries(spec.aliases)){
    check(goods[id]?.weapon&&maleMotion.family(id)===w,'incorrect member '+id);
    check(maleMotion.frame(id,'Run',3)===w+'/Run:3','run fallback '+id);
    report.items[id]={visual:w,faces:spec.models[w].triangles,hashes:spec.models[w].hashes};
  }
  const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
  ctx.canvas.width=512;ctx.canvas.height=456;
  const x=256,y=302,h=139.12;
  const render=(n,d,key,id='')=>{
    ctx.clearRect(0,0,512,456);
    castFrame(ctx,n,d,key,x,y,h,id);
    const p=ctx.getImageData(0,0,512,456).data;
    check(p.some((v,i)=>i%4===3&&v>=128),'empty '+[n,d,key,id]);
    report.crops++;
    return sha(p);
  };
  const roles=Object.keys(spec.actors);
  check(roles.length===7&&eq(Object.keys(humanFrames).sort(),roles.slice().sort()),'missing actor');
  for(const n of roles){
    const t=humanFrames[n],r=runCells[n],ref=spec.actors[n];
    report.roles[n]={};
    for(let d=0;d<6;d++){
      const held=t['spear/Throw'][4][d];
      const span=spec.shaft[d],scale=n==='T51b'?164/170:1;
      for(let j=0;j<2;j++){
        check(Math.abs(held[7+j]-held[9+j]-scale*span[j])<.00012,'spear release '+n+' '+d);
      }
      report.handoffs++;
      const who='ABCD'[d%4];
      await render(n,d,113,who);
      const [u,v]=knuckles22[n][d];
      const point=ctx.getImageData(Math.floor(x+u*h/232.5)-1,Math.floor(y+v*h/232.5)-1,3,3).data;
      check(point.some((value,i)=>i%4===3&&value>165),'punch marker in air '+n+' '+d);
      report.knuckles++;
    }
    for(const [w,meta] of Object.entries(ref.frames)){
      const table=Object.fromEntries(Object.entries(t).filter(([k])=>k.startsWith(w+'/')));
      if(r[w])table[w+'/Run']=r[w];
      check(await signature(table)===meta.stream,'stale frame stream '+n+' '+w);
      report.streams++;
      if(!(w in spec.models))continue;
      // An incorrect page digest and an incorrect marker/crop must
      // independently fail even if they have a valid atlas layout.
      const run=r[w];
      const candidate=structuredClone(run);
      candidate[1][3][2]++;
      check(await signature({...table,[w+'/Run']:candidate})!==meta.stream,'stale crop accepted');
      const other=r[w==='spear'?'pistol':'spear'][1][3][0];
      check(spec.hashes.run[other]!==spec.hashes.run[run[1][3][0]],'substituted page accepted');
      report.negative+=2;
      report.roles[n][w]=[meta.visibleSource,meta.maxLocalM];
      const ids=Object.keys(spec.aliases).filter(id=>spec.aliases[id]===w);
      for(const id of ids){
        if(id!=='pistol223'&&id!=='plasmaPistol')continue;
        check(eq(r[id],run),'different run alias '+n+'/'+id);
        for(const [k,take]of Object.entries(table)){
          if(!k.endsWith('/Run'))check(eq(t[id+k.slice(w.length)],take),'different alias '+n+'/'+id+'/'+k);
        }
      }
      const shots=w==='spear'?['Ready:0','Thrust:3','Throw:4']:w==='pistol'?['Idle:0','High:3','Low:2']:['Idle:0','Fire:1','FireHigh:1'];
      for(const pose of ['Run:5','Walk:2','Equip:'+(w==='spear'?5:3),...shots]){
        const [clip,j]=pose.split(':');
        for(let d=0;d<6;d++){
          const key=w+'/'+pose;
          const original=await render(n,d,key);
          for(const id of ids){
            const mapped=maleMotion.frame(id,clip,+j);
            check(mapped===key,'alias route '+id);
            if(id!==w){
              check(await render(n,d,id+'/'+pose)===original,'legacy pixels '+[n,id,pose,d]);
              const look='ABCD'[d%4];
              check(await render(n,d,id+'/'+pose,look)===await render(n,d,key,look),'look alias '+[n,id,pose,d,look]);
              report.looks++;
            }
          }
        }
      }
    }
    const classic=Object.fromEntries(Object.entries(classic22[n]).map(([k,v])=>[k,[v]]));
    check(await signature(classic)===ref.classic,'changed numeric frames '+n);
    for(let i=0;i<33;i++)for(let d=0;d<6;d++){
      const key=gunSlots22[i];
      check(await render(n,d,300+i)===await render(n,d,key),'numeric gun '+[n,d,i]);
      if(n!=='T51b'){
        check(eq(identityIndex[n][300+i],identityIndex[n][key]),'mismatched mask '+[n,d,i]);
        if(!(i%6)){
          const id='ABCD'[(d+i)%4];
          check(await render(n,d,300+i,id)===await render(n,d,key,id),'numeric look '+[n,id,d,i]);
          report.looks++;
        }
      }
    }
  }
  return report;
}
(async()=>{
  const [target,log]=process.argv.slice(2);
  assert(target,'pass an offline HTML file');
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']});
  try {
    const p=await browser.newPage({offline:true,viewport:{width:1440,height:900}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
    await p.goto(pathToFileURL(path.resolve(target)).href,{timeout:120000});
    await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:120000});
    const report=await p.evaluate(verify,spec);
    assert.deepEqual(errors,[]);
    if(log)fs.writeFileSync(log,JSON.stringify(report,null,2)+'\n');
    console.log('PASS',report.pages,'pages',report.streams,'streams',report.crops,'canvas checks',report.negative,'stale substitutions refused',report.looks,'look comparisons');
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,1800));process.exitCode=1});
