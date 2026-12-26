'use strict'
const {boot}=require('./checks.cjs')
const fs=require('node:fs')
boot(async({p,file,snap,pass,assert,engine})=>{
  const f=await engine()
  const before=await p.evaluate(()=>Object.entries(localStorage))
  await p.locator('#trial').waitFor({timeout:160000})
  await snap('trial')
  const download=p.waitForEvent('download')
  await p.getByText('Export JSON',{exact:true}).click()
  const dest=file('trial.json')
  await (await download).saveAs(dest)
  const r=JSON.parse(fs.readFileSync(dest))
  assert.deepEqual(r.errors,[])
  assert.equal(r.scenario,'dry-wells-227404')
  assert.equal(r.threshold,115)
  assert.equal(r.trips.length,16)
  assert.equal(r.map,'yard')
  const {type,tasks,t0}=r.observation
  assert(t0>0&&tasks.length<=256&&tasks.every(e=>Number.isFinite(e.ms)&&Number.isFinite(e.at)))
  assert(r.slow.every(stall=>Object.values(stall.inside).every(n=>Number.isFinite(n)&&n>=0)))
  pass('Bounded named work per slow callback and anonymous browser timing', [type,tasks.length,r.slow.length])
  assert(r.steps>=200&&r.intervals.moving.n>=200&&r.synchronous.renderScene16.n>160)
  assert(r.memory.length>=4)
  // A first visit can now hit a plate completed on approach. Check an
  // actual cold floor at boot and all first and return visits separately.
  assert.equal(r.first.map,'yard')
  assert.equal(r.first.timing.reuse,false)
  assert(r.first.timing.plate>0&&r.first.timing.compile>0)
  assert(r.warm.n>0)
  assert.equal(r.warm.n,r.trips.filter(t=>t.timing.reuse).length)
  const seen=new Set([r.first.map])
  for(const t of r.trips){
    assert.equal(t.returning,seen.has(t.to))
    seen.add(t.to)
  }
  assert.equal(seen.size,4)
  assert.equal(r.returns.n,13)
  assert(r.returns.p50>0&&r.all.n===r.trips.length)
  pass('Cold floor, on-approach completion and actual return visits',{first:r.first,prepared:r.warm.n,returns:r.returns})
  for(const k of ['actors','sources','plates']){
    const v=r.cache[k]
    assert(v&&v.hits>0&&(v.total??v.bytes)<=v.limit,k)
  }
  assert.equal(r.cache.actors.failed,0)
  assert.deepEqual(await p.evaluate(()=>Object.entries(localStorage)),before)
  assert.deepEqual(before,[])
  const comparison=await f.evaluate(()=>{
    const samples=[],cache=mapperSession.bitmaps
    function compare(im,u,v,w,h){
      const read=use=>{
        const cv=document.createElement('canvas');cv.width=w;cv.height=h
        const g=cv.getContext('2d',{willReadFrequently:true})
        const arg=[im,u,v,w,h,0,0,w,h]
        if(use){if(!cache.blit(g,...arg))throw Error('Missing hot crop '+im.src)}
        else g.drawImage(...arg)
        return g.getImageData(0,0,w,h).data
      }
      const a=read(true),b=read(false)
      let changed=0
      for(let i=0;i<a.length;i++)if(a[i]!==b[i])changed++
      samples.push([w*h,changed])
    }
    for(let r=0;r<6;r++){
      compare(art.cast.Peasant,0,r*368,320,368)
      compare(art.cast.Leather,0,r*368,320,368)
      const step=runCells.Vault.pistol[3][r]
      compare(maleMotion.runningPages('Vault','pistol')[0],...step.slice(1,5))
      const pair=cityFrames.LongHairJacket.idle[0][r]
      for(const cell of pair)compare(cityCast.page('LongHairJacket'),...cell.slice(0,4))
    }
    return {count:samples.length,pixels:samples.reduce((n,[a])=>n+a,0),changed:samples.reduce((n,[,b])=>n+b,0)}
  })
  assert.equal(comparison.count,30)
  assert.equal(comparison.changed,0)
  pass('Native idle, movement, resident and shadow RGBA',comparison)
  const fresh=await f.evaluate(()=>[mapperSession.visit.here,state.profile.level])
  pass('Bounded dry run, source and surface reuse, downloaded results, storage isolation',{fresh,steps:r.steps,transfer:r.warm})
},'game.html?benchmark=2&stall=115')
