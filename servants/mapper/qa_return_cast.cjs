'use strict'
// Supply a genuine pipeline record, e.g. carbon.frontier.json from qa_frontier.
// Exercise F7, F2 and the real city controls. Instrument source rectangles
// without rendering them a second time until after the timed crossing.
const {boot}=require('./checks.cjs')
const {north}=require('./north_driver.cjs')
const fs=require('node:fs')
const local=process.argv.includes('--local')
const options=new URLSearchParams({profile:1})
if(local)options.set('prefetch','local')
if(process.argv.includes('--compact'))options.set('quality','compact')
if(process.argv.includes('--pilot'))options.set('pilot',1)
boot(async ctx=>{
  const {p,file,pass,assert}=ctx,n=north(ctx)
  const settled=()=>p.locator('#starting').waitFor({state:'hidden',timeout:65000})
  await settled()
  assert(!await p.evaluate(()=>!!window.frontierTrial))
  await n.key('F7')
  await p.locator('#source').setInputFiles(process.argv[3])
  await p.locator('#saves').waitFor({state:'hidden'})
  await settled()
  const io=await n.field()
  await io.idle()
  const before=await n.quick()
  assert.equal(before.field.visit.here,'scales')
  await n.key('F2')
  await p.locator('#returnCity').waitFor()
  const f=io.f
  const prep=await f.evaluate(()=>{
    const shelf=window.mapperDistrict?.pages
    const meter=window.returnRead={blits:0,rects:new Map()}
    if(shelf){
      const blit=shelf.blit
      shelf.blit=function(g,img,u,v,w,h,...args){
        if(!blit.call(this,g,img,u,v,w,h,...args))return false
        if(!window.mapperSession){
          meter.blits++
          const file=img.src.split('/').pop()
          meter.rects.set([file,u,v,w,h].join('/'),{img,file,u,v,w,h})
        }
        return true
      }
    }
    const load=window.loadSlot21
    window.loadSlot21=function(...a){
      const t=performance.now()
      const result=load.apply(this,a)
      meter.load=performance.now()-t
      meter.first=meter.blits
      return result
    }
    return shelf?.stats()
  })
  const begin=Date.now()
  await n.click('#returnCity')
  await p.locator('#road').waitFor({state:'hidden'})
  await f.waitForFunction(()=>ACTIVE_ZONE_ID==='outerCourtyard'&&!window.mapperSession)
  const landed=Date.now()
  await f.evaluate(async()=>{
    await document.getElementById('plate').decode()
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  })
  const settledMs=Date.now()-begin
  const after=await n.quick()
  assert.equal(after.location,'city')
  for(const k of ['bag','armor','hands','rounds','xpEarned','profile','clockMin','caps','hp']){
    assert.deepEqual(after.state[k],before.state[k],k)
  }
  assert.equal(after.state.companion?.id,before.state.companion?.id)
  assert.deepEqual(before.field.visit.tokens,after.field.visit.tokens)
  await n.show('arrival')
  const [download]=await Promise.all([p.waitForEvent('download'),n.key('F9')])
  await download.saveAs(file('timing.json'))
  const report=JSON.parse(fs.readFileSync(file('timing.json')))
  const ms=report.events.find(e=>e.what==='return to city').ms
  assert(report.active.map==='outerCourtyard'&&report.active.errors.length===0)
  const time=await f.evaluate(()=>({restore:Math.round(returnRead.load),first:returnRead.first}))
  const timing={local,ms,clickToLand:landed-begin,settledMs,...time}
  pass('Record, plate and same hire across district return',timing)
  if(!local)await f.waitForFunction(()=>window.mapperDistrict&&!mapperDistrict.pending)
  const check=await f.evaluate(()=>{
    const shelf=window.mapperDistrict?.pages,rows=[]
    for(const {img,file,u,v,w,h} of returnRead.rects.values()){
      const frame=document.createElement('canvas')
      frame.width=w;frame.height=h
      const g=frame.getContext('2d',{willReadFrequently:true})
      g.imageSmoothingEnabled=false
      g.drawImage(img,u,v,w,h,0,0,w,h)
      const raw=g.getImageData(0,0,w,h).data
      g.clearRect(0,0,w,h)
      if(!shelf.blit(g,img,u,v,w,h,0,0,w,h))throw Error('Prepared frame missing '+file)
      const crop=g.getImageData(0,0,w,h).data
      let changed=0,painted=0
      for(let j=0;j<raw.length;j+=4){
        if(raw[j+3])painted++
        if(raw[j]!==crop[j]||raw[j+1]!==crop[j+1]||raw[j+2]!==crop[j+2]||raw[j+3]!==crop[j+3])changed++
      }
      rows.push({file,u,v,w,h,changed,painted})
      frame.width=0
    }
    return {rows,stats:shelf?.stats(),blits:returnRead.blits}
  })
  fs.writeFileSync(file('return.json'),JSON.stringify({timing,prep,...check},null,2))
  if(local){
    assert(!prep&&!check.stats&&!check.blits)
    return pass('Original district sources with adjacent preparation off')
  }
  const names=[...new Set(check.rows.map(r=>r.file))]
  assert(check.stats.total<=check.stats.limit&&check.stats.failed===0)
  assert(check.rows.length&&check.rows.every(r=>!r.changed))
  assert(names.includes('dog.webp')&&names.includes('Vault13Female.webp'),names)
  pass('Original RGBA for drawn rectangles, including the dog and workwear',
    {names,pixels:check.rows.reduce((n,r)=>n+r.w*r.h,0),shelf:check.stats.total,limit:check.stats.limit})
},'frontier.html?'+options)
