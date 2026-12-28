'use strict'
const {boot}=require('./checks.cjs')
const compass=require('./survey_driver.cjs')
const {entry}=require('./north_driver.cjs')
boot(async ctx=>{
  const {pass,assert}=ctx,d=compass(ctx)
  await d.importing(process.argv[3])
  // Original two-street landings must still work, even in a rebuilt town.
  const trials=[
    ['wells','yard',616,296,[30,19]],['wells','yard',496,336,[5,36]],
    ['modoc','supper',396,143,[5,28]],['modoc','supper',516,183,[31,36]]
  ]
  if(entry.includes('f05=1'))trials.push(
    ['modoc','supper',456,122,[13,10]],['modoc','supper',456,204,[26,36]],
    ['redding','platform',187,306,[4,28]],['redding','platform',269,306,[30,17]],
    ['gecko','meter',744,128,[6,34]],['gecko','meter',826,128,[31,18]],
    ['city','scales',745,263,[21,9]],['city','scales',663,263,[4,16]])
  for(const [site,id,x,y,cell] of trials){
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
},entry,true)
