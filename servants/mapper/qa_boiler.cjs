'use strict'
// Stage only the arrival and time of day. Take the ordinary washing yard
// and mine actions. Read actual flame colours over the copper apron.
const {boot}=require('./checks.cjs')
const {entry,studio}=require('./settlement_driver.cjs')
boot(async ctx=>{
  const {snap,pass,assert}=ctx
  const {site,read,resume}=await studio(ctx)
  let io=await site('beds','redding',{minute:3*1440+21*60})
  const choose=async (id,...steps)=>{
    await io.use(id)
    for(const k of steps)await io.pick(k)
    await io.idle()
  }
  const atFire=async tag=>{
    await io.idle()
    await io.f.evaluate(()=>{
      const {x,y}=mapperSession.zone.mapper.scene.ids.get('fire').o
      const r=field.getBoundingClientRect()
      panBy26(x*sceneScale+offsetX-r.width/2,y*sceneScale+offsetY-r.height/2)
    })
    await io.frames(8);await snap(tag)
    const pixels=await io.f.evaluate(()=>{
      const {x,y}=mapperSession.zone.mapper.scene.ids.get('fire').o
      // Read back the same world rectangle on the translated viewport.
      // getImageData ignores the Canvas transform.
      const {e,f}=ctx.getTransform()
      const {data}=ctx.getImageData(x+e-23,y+f-25,46,31)
      let hot=0
      for(let i=0;i<data.length;i+=4)
        if(data[i]>157&&data[i]>data[i+2]+62&&data[i+1]>65)hot++
      return hot
    })
    return pixels
  }
  const fire=await atFire('open')
  assert(fire>18,'No glow at the wash copper · '+fire)
  await choose('part-copper','Remember the cut','Walk away')
  await io.exit('pens','hoof')
  await io.exit('spur','siding')
  await choose('part-bell','broken end','Leave')
  const before=await io.read()
  await choose('part-bell','wash wire','Leave')
  assert.equal((await io.read()).minute-before.minute,60)
  await io.exit('south','platform')
  await io.exit('beds','beds')
  const quenched=await atFire('cold')
  assert(quenched<fire*.15,'Unexpected fire · '+quenched)
  const s=await read()
  assert(s.field.visit.flags['r-cold'])
  assert.equal(s.state.story.redding_bell,'dry')
  pass('Took the cut line from the wash house and restored the warning bell',{fire,quenched})
  io=await resume(s)
  const loaded=await atFire('return')
  assert(loaded<fire*.15)
  await choose('part-copper','Leave')
  const r=await read()
  assert.equal(r.field.visit.journal.shift.ending,'dry')
  assert.equal(r.state.xpEarned,s.state.xpEarned)
  pass('Cold on reload, no second payment',{loaded})
},entry,true)
