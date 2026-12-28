'use strict'
// Start with an unmodified, filed road export. Follow only the hidden
// trailheads present in the installed region. No docket or position writes.
const {boot}=require('./checks.cjs')
const compass=require('./survey_driver.cjs')
boot(async ctx=>{
  const {p,snap,pass,assert}=ctx,d=compass(ctx)
  await d.importing(process.argv[3])
  const spurs=await p.evaluate(async()=>{
    const get=k=>fetch('kit/'+k+'.json').then(r=>r.json())
    const patch=await get('survey/bound'),factory=await get('charter-'+patch.stock)
    return (patch.paths||[]).map(({parent,path})=>{
      const site=factory.maps.find(m=>m.id===parent).site
      const {x,y}=factory.routes.sites[site]
      const lower=patch.added.find(m=>m.id===path.to)
      const branch=lower.exits.find(e=>e.to!==parent)
      return {parent,path,site,x,y,branch}
    })
  })
  const order=process.argv.slice(4)
  assert(spurs.length)
  for(const key of order.length?order:spurs.map(s=>s.site)){
    const {x,y,parent,site,path,branch}=spurs.find(s=>s.site===key)
    await d.chart()
    let arrived=false
    if(!await d.el(d.post(site)).isVisible()){
      await d.tap(x,y)
      arrived=await d.until(site)==='land'
    }
    if(!arrived){
      await d.go(site)
      assert.equal(await d.until(),'land')
    }
    const g=await d.field()
    assert.equal((await g.read()).id,parent)
    await snap(site+'-street')
    const before=await d.saved()
    assert.equal(before.road.at,site)
    assert(before.road.known[site])
    await g.exit(path.id,path.to)
    const below=await d.saved()
    assert.equal(below.road.at,site)
    assert.equal(below.field.visit.here,path.to)
    assert(below.state.clockMin>=before.state.clockMin+path.minutes)
    await snap(site+'-below')
    if(branch){
      await g.exit(branch.id,branch.to)
      await snap(site+'-deep')
      await g.exit(branch.target,path.to)
    }
    await g.exit(path.target,parent)
    const back=await d.saved()
    assert.equal(back.field.visit.here,parent)
    assert.equal(back.road.at,site)
    assert.deepEqual(back.state.bag,before.state.bag)
    assert.equal(back.state.xpEarned,before.state.xpEarned)
    assert(back.state.clockMin>=before.state.clockMin+path.minutes*2)
    pass('Walked the marked passage in both directions',{site,entry:parent,leaf:path.to,deep:branch?.to,
      minutes:back.state.clockMin-before.state.clockMin})
  }
},'frontier.html?m01=1',true)
