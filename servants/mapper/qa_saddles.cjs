'use strict'
const {boot}=require('./checks.cjs')
const compass=require('./survey_driver.cjs')
boot(async ctx=>{
  const {assert,pass,open,url,snap}=ctx
  let d=compass(ctx)
  await d.importing(process.argv[3])
  await d.chart()
  assert.equal(await d.p.locator('#survey .saddle').count(),0)
  let n=0
  for(const [name,x,y,b,c] of [
    ['Spade Gap',316,132,388,148],['Jackknife Grade',348,284,412,308]
  ]){
    n++
    await d.tap(x,y)
    assert.equal(await d.until(),'camp')
    const a=await d.saved()
    assert.equal(a.road.survey.cuts,(1<<n)-1)
    assert.equal(await d.p.locator('#survey .saddle').count(),n)
    await d.tap(b,c,true)
    await d.frames(3)
    const label=await d.el('#reading').textContent()
    assert(label.includes(name),label)
    await snap('pass-'+n,d.p)
    await d.tap(b,c)
    await d.key('F6')
    await d.show('#coverMiles')
    const before=await d.saved()
    assert.equal(before.road.trip.walk.cuts,a.road.survey.cuts)
    const p=await open({},true)
    await p.goto(new URL('frontier.html',url).href)
    d=compass({...ctx,p})
    await d.show('#road')
    const after=await d.saved()
    assert.deepEqual(after.road,before.road)
    assert.equal(await d.until(),'camp')
    pass(name+' discovered, quoted and followed across restart',{label,minutes:after.road.trip.minutes})
  }
},'frontier.html',true)
