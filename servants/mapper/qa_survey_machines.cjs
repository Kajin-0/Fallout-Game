'use strict'
// Rehearsal only. Observe the source rectangles sent to the game canvas
// and exercise a local power failure without writing a campaign record.
const {boot}=require('./checks.cjs')
boot(async({p,pass,assert,snap})=>{
  const f=await p.waitForFunction(()=>window.session&&!session.hidden&&starting.hidden,null,{timeout:55000})
  await f.dispose()
  const frame=p.frames().find(v=>v.url().includes('playtest.html'))
  const stage=await frame.evaluate(()=>{
    const {visit,zone}=mapperSession
    const fixtures=zone.mapper.scene.entries.filter(e=>e.p.loop?.outage)
    const e=fixtures.find(e=>e.p.coat)
    if(!e)throw Error('Missing machine')
    const b=field.getBoundingClientRect()
    panBy26(offsetX+e.o.x*sceneScale-b.width/2,offsetY+(e.o.y-100)*sceneScale-b.height/2)
    const draw=CanvasRenderingContext2D.prototype.drawImage
    const off=e.p.loop.outage
    window.powerBench={off,ticks:0,frames:{},cut(on){
      visit.flags[off]=on
      this.ticks=0
      this.frames={}
      renderScene16(0)
    }}
    CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
      if(this===ctx){
        if(image.src?.includes('/survey/cycles/')){
          const source=image.src.split('/').at(-1)
          const sample=powerBench.frames[source]??=[]
          if(sample.length<48)sample.push([args[0]/args[2],Math.round(performance.now())])
        }
        powerBench.ticks++
      }
      return draw.call(this,image,...args)
    }
    return {id:mapperSession.map.id,count:fixtures.length,off}
  })
  const moving=()=>frame.waitForFunction(()=>Object.values(powerBench.frames).some(t=>new Set(t.map(r=>r[0])).size>=3),null,{timeout:9000})
  await moving()
  const count=await frame.evaluate(()=>Object.values(powerBench.frames).map(r=>[...new Set(r.map(([n])=>n))]))
  await snap('power-on')
  await frame.evaluate(()=>powerBench.cut(true))
  await frame.evaluate(()=>{for(let n=0;n<5;n++)renderScene16(.04)})
  const cut=await frame.evaluate(()=>[powerBench.ticks,Object.keys(powerBench.frames)])
  assert(cut[0]>0)
  assert.deepEqual(cut[1],[])
  await snap('power-off')
  await frame.evaluate(()=>powerBench.cut(false))
  await moving()
  pass('Live fixtures respect the service cut and restart',{stage,count,cut})
  await p.keyboard.press('F5')
  await p.waitForFunction(()=>session.hidden)
  assert.equal(await p.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('servants.frontier.'))),false)
},'?edit=m01&map=gallery&rehearse=1')
