'use strict'
const {boot}=require('./checks.cjs')
const compass=require('./survey_driver.cjs')
boot(async ctx=>{
  const {pass,assert}=ctx,d=compass(ctx)
  await d.importing(process.argv[3])
  for(const [site,id,x,y,cell] of [
    ['wells','yard',616,296,[30,19]],['wells','yard',496,336,[5,36]],
    ['modoc','supper',396,143,[5,28]],['modoc','supper',516,183,[31,36]]
  ]){
    await d.chart()
    await d.tap(x,y)
    assert.equal(await d.until(),'camp')
    const before=await d.saved()
    assert(before.road.known[site])
    await d.go(site)
    assert.equal(await d.until(),'land')
    const g=await d.field()
    const a=await g.read()
    assert.equal(a.id,id)
    assert.deepEqual(a.at,cell)
    assert(!a.group&&!a.errors.length)
    const now=await d.saved()
    assert.deepEqual(now.field.at.cell,cell)
    assert.equal(now.road.at,site)
    assert(!now.road.trip)
    await g.shot(site+'-'+cell[0])
    pass('Walked into '+site,{from:before.road.survey.camp,cell,minutes:a.minute-before.state.clockMin})
  }
},'frontier.html',true)
