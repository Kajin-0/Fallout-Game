'use strict'
// Read six actual fields from one regional expedition, in comparable daylight.
// Use the six-hour wait in the road book when the march ends after dark.
const {boot}=require('./checks.cjs')
const compass=require('./survey_driver.cjs')
const ground=[
  ['wash',764,205],['scree',871,194],['salt',645,300],['sage',617,218],['farm',439,112],['pine',383,80]
]
boot(async ctx=>{
  const {snap,assert,pass,p}=ctx,d=compass(ctx)
  await d.importing(process.argv[3])
  const ids=new Set(),changes=[]
  for(const [surface,x,y] of ground){
    await d.chart()
    await d.tap(x,y)
    assert.equal(await d.until(),'camp')
    let rec=await d.saved()
    const at=rec.road.survey.camp
    assert(Math.hypot(at[0]-x,at[1]-y)<2)
    for(let i=0;i<3;i++){
      const t=rec.state.clockMin%1440
      if(t>=460&&t<=1030)break
      await d.click('#roadLog');await d.click('#roadWait')
      await d.click('#roadLog')
      const prior=rec
      rec=await d.saved()
      assert.equal(rec.state.clockMin-prior.state.clockMin,360)
      assert.deepEqual(rec.road.survey.camp,at)
    }
    await d.click('#goOutside')
    const g=await d.field(),a=await g.read()
    assert(a.id.startsWith('outcrop-'+surface+'-'),a.id+' for '+surface)
    assert(!ids.has(a.id))
    ids.add(a.id)
    await g.frames(38)
    await snap(surface+'-near',p)
    await g.click('part-pointer')
    await g.wait(id=>mapperSession.visit.regions[id].fixtures?.pointer,a.id)
    await g.idle()
    const end=await g.read()
    assert(!end.combat&&!end.errors.length)
    assert.deepEqual(end.bag,a.bag)
    assert.equal(end.xp,a.xp)
    await snap(surface+'-ford',p)
    await g.click('part-far')
    await d.show('#road')
    const out=await d.saved()
    assert.deepEqual(out.road.survey.camp,at)
    changes.push(a.id)
    for(const id of changes)assert.equal(out.field.visit.regions[id].fixtures.pointer,true)
    pass('Traversed '+surface+' and retained all local changes',{at,id:a.id,minute:a.minute,changes:changes.length})
  }
  assert.equal(ids.size,6)
  await d.go('city')
  assert.equal(await d.until(),'land')
  const h=await d.field()
  assert.equal((await h.read()).id,'scales')
  pass('One trip returned from all six surfaces',d.calls)
},require('./north_driver.cjs').entry,true)
