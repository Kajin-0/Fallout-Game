'use strict'
// Private installed M01. Open the already authored Passenger layout in a
// throwaway browser. No NPC definition, inventory or saved ticket changes.
const fs=require('node:fs'),path=require('node:path')
const {boot}=require('./checks.cjs'),{district}=require('./district_driver.cjs')
async function check106(rows){
  const check=(condition,msg)=>{if(!condition)throw Error(msg)}
  const t=getZoneHumanCombatants().find(x=>x.skin==='RoadLocal')
  check(t?.name==='Passenger'&&t.scale===.94&&armorSize===197,'registration')
  const keep=window.restoredCast,prior=keep.active().filter(k=>k.startsWith('RoadLocal/')).sort()
  const stateOf=()=>JSON.stringify([t.x,t.y,t.hp,t.dir,t.scale,t.weapon,state.combat.ap,state.hp,player.x,player.y])
  const before=stateOf(),b=sheetCast.box(t)
  const {restoredCast}=await import('/mapper/restored.mjs')
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const g=canvas.getContext('2d',{willReadFrequently:true})
  const draw=g.drawImage,live=[],unavailable=restoredCast(undefined,async()=>{throw Error('unavailable')})
  g.drawImage=function(im,...v){live.push([im.src?.split('/').pop(),...v]);draw.call(this,im,...v)}
  ;(await unavailable.prepare([t]))()
  check(!unavailable.active().length&&prior.length===4,'landing')
  const report={actions:prior,count:0,original:0,scale:sceneScale,box:b,headings:[],latency:[]}
  const original=async()=>{
    const audit=[]
    for(let d=0;d<6;d++)for(const row of rows)for(let i=0;i<row.times.length;i++){
      const pose=['Body',row.name,row.times[i]/row.keys],subject={...t,dir:d}
      const f=sheetCast.sample(subject,pose)
      check(f.name===row.name&&f.block===row.block,'native key')
      live.length=0
      check(sheetCast.draw(subject,256,315,g,pose)&&live.length===1,'paint')
      const [page,...p]=live[0]
      const [x,y,w,h,u,v]=row.frames[d][i],k=f.k/2
      if(window.restoredCast===keep){
        check(page===row.page&&p.join()===[x,y,w,h,Math.round(256-u*k),Math.round(315-v*k),w*k,h*k].join(),'model '+[row.name,d,i])
        check(p[4]>0&&p[5]>0&&p[4]+p[6]<512&&p[5]+p[7]<512,'overflow')
        report.count++
      }else{
        check(page==='106-Body-0.webp'&&p.slice(0,4).join()===[f.sx,f.sy,f.w,f.h].join(),'own fallback')
        report.original++
      }
      audit.push([f.name,f.key,f.contact,f.k])
    }
    return JSON.stringify(audit)
  }
  try{
    const first=await original()
    window.restoredCast=unavailable
    check(await original()===first&&JSON.stringify(sheetCast.box(t))===JSON.stringify(b),'fallback timing or box')
    window.restoredCast=keep
    for(const name of ['Down','Rise','RearHit','Dodge']){
      live.length=0;sheetCast.draw(t,256,315,g,['Body',name,0])
      check(live[0][0]==='106-Body-0.webp','unsupported '+name)
    }
    const real=ctx.drawImage
    // Confirm a real field blit splits body and floor. Test the same blit
    // under the world canvas composite modes with opaque foreground ink.
    try{
      let paints
      ctx.drawImage=function(im,...a){paints.push([this.globalCompositeOperation,im,...a]);real.call(this,im,...a)}
      ctx.save()
      for(let d=0;d<6;d++){
        const unit={...t,dir:d}
        paints=[]
        ctx.resetTransform()
        ctx.fillStyle='#35669a';ctx.fillRect(0,0,512,512)
        sheetCast.draw(unit,256,315,ctx,['Body','Idle',0])
        check(paints.length===2&&paints[0][0]==='destination-over'&&paints[1][0]==='source-over','planes '+d)
        const read=([mode,image,...args])=>{
          g.clearRect(0,0,512,512);draw.call(g,image,...args)
          return g.getImageData(0,0,512,512).data
        }
        const floor=read(paints[0]),ink=read(paints[1]),mix=ctx.getImageData(0,0,512,512).data
        let area=0,support=0,left=512,top=512,right=0,foot=0
        for(let j=0;j<ink.length;j+=4){
          if(ink[j+3]>126){
            const x=j/4%512,y=Math.floor(j/2048)
            left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);foot=Math.max(foot,y);area++
          }
          if(floor[j+3]>24&&ink[j+3]===0){
            check(mix[j]===53&&mix[j+1]===102&&mix[j+2]===154,'shadow over solid')
            support++
          }
        }
        check(area>1100&&support>5,'empty body or ground')
        report.headings.push({d,area,support,left,right,top,foot})
      }
    }finally{ctx.restore();ctx.drawImage=real;renderScene16()}
    // Include the real scene composition, split ground and atlas cache.
    for(let i=0;i<100;i++){
      const start=performance.now();renderScene16()
      report.latency.push(performance.now()-start)
    }
    check(before===stateOf(),'simulation changed')
    return report
  }finally{window.restoredCast=keep}
}
boot(async({p,engine,pass,file,assert})=>{
  const d=await district(p)
  await d.pick(/^Take /);await d.still()
  await d.ev(()=>{state.story.act1Outcome='scandal'})
  await p.evaluate(async()=>{
    const a=frontierTrial,id='trail-range-ford-0-dressings'
    await a.testWire()
    if(a.field)await a.field.fromRoad(id,(await import('./project.mjs')).page(a.root,id).spawn)
    else await a.enter(id,'city')
    a.field.advance=()=>{}
  })
  const text=fs.readFileSync(path.join(process.env.GATE_M01,'servants/mapper/restored.mjs'),'utf8')
  const rows=JSON.parse(text.split('const installed = ')[1].split('\n')[0]).RoadLocal
  const f=await engine(p)
  const res=await f.evaluate(check106,rows)
  const walk=rows.find(row=>row.name==='Walk')
  const ce=walk.page.startsWith('106-Walk-J15-')||walk.page.startsWith('106-Walk-R01-')
  if(walk.page.startsWith('106-Walk-R01-')){
    assert.equal(walk.supports.length,6)
    assert.ok(walk.supports.every(line=>line.length===810))
  }
  if(ce)assert.deepEqual(walk.times,Array.from({length:13},(_,i)=>i))
  assert.equal(res.count,ce?606:648);assert.equal(res.original,res.count)
  fs.writeFileSync(file('passenger.json'),JSON.stringify(res))
  pass('Passenger native and restored blits, landing, bounds and split ground',res.count)
},'frontier.html?m01=1&dev=1')
