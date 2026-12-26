'use strict'
const {boot}=require('./checks.cjs'),{controls}=require('./field_driver.cjs')
boot(async({p,engine,snap,pass,assert})=>{
  const io=await controls(p,engine,snap)
  const {room,f,read,shot,press,exit,pick,idle,frames,use}=io
  const center=async()=>{await press('Home');await frames(4)}
  async function waitClock(shift,hours){
    const before=await read()
    await press('l');await pick('Rest here');await pick(shift+' hour')
    await idle()
    await f.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.effect?.target.id==='clockCurtain21').map(a=>a.finished))})
    assert.equal((await read()).minute-before.minute,60*hours)
  }
  async function observe(){
    await center()
    return f.evaluate(()=>{
      const {e,f}=ctx.getTransform()
      const a=ctx.getImageData(player.x+e-330,player.y+f-80,660,190).data
      const sum=[0,0,0,0]
      for(let i=0;i<a.length;i+=4)for(let k=0;k<4;k++)sum[k]+=a[i+k]
      return {time:state.clockMin,color:sum.map(v=>+(v*4/a.length).toFixed(2)),sky:+document.getElementById('sky21').style.opacity}
    })
  }
  // Read back the actual drawing mask. The diagnostic copy is never installed.
  async function circuits(){
    return f.evaluate(async()=>{
      const m=mapperSession.zone.mapper,{scene}=m
      const {illuminate}=await import('./mapper/lighting.mjs')
      const canvas=document.createElement('canvas')
      canvas.width=scene.map.width;canvas.height=scene.map.height
      const g=canvas.getContext('2d',{willReadFrequently:true})
      const result=[]
      for(const flags of [{},{'dark-ward':true},{blackout:true}]){
        g.clearRect(0,0,canvas.width,canvas.height)
        illuminate(g,scene,m.reveal,1320,flags)
        result.push(['clinic-lamp','light','end'].map(key=>{
          const e=scene.ids.get(key),r=e.rect,[u,v]=e.o.lamp.source
          return [...g.getImageData(r.x+u*r.w,r.y+v*r.h,1,1).data]
        }))
      }
      return result
    })
  }
  const noon=await observe();await shot('01-day')
  await waitClock('Eight',8);await waitClock('One',1)
  const dusk=await observe();await shot('02-dusk')
  await waitClock('Four',4)
  const night=await observe();await shot('03-night')
  for(const s of [noon,dusk,night])assert.equal(s.sky,0)
  assert(night.color[3]>noon.color[3]+45)
  assert(night.color[2]>night.color[0]&&dusk.color[0]>dusk.color[2])
  pass('Day, warm dusk and cool night from actual clock and player view, single tint',{noon,dusk,night})
  await room('bay',11,22);await center();await shot('04-bay')
  await exit('square','square');await shot('05-lane')
  const closed=await circuits()
  assert.deepEqual(closed[0][0],closed[1][0])
  await room('clinic',9,20);await center();await shot('06-ward')
  const open=await circuits()
  assert(open[0][0][0]>open[1][0][0]+70)
  assert.deepEqual(open[0].slice(1),open[1].slice(1))
  assert(open[0][2][0]>open[2][2][0]+55)
  pass('The ward circuit affects its own lamp behind a revealed roof. Street lights stay on.',{closed,open})
  await room('saloon',22,11);await center();await shot('07-bar')
  await exit('works','works');await shot('08-plant')
  await room('pump',9,20);await center();await shot('09-lift')
  await exit('lift','under');await shot('10-stairs')
  await use('part-split');await pick('Count');await pick('Step away')
  const late=await observe();await shot('11-meters')
  await waitClock('Eight',8);await waitClock('Four',4)
  const early=await observe()
  assert.equal(late.sky,0);assert.equal(early.sky,0)
  assert(Math.abs(late.color[3]-early.color[3])<8)
  assert(early.time>24*60)
  pass('Underground light after midnight',{late,early})
},'game.html')
