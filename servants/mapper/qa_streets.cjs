'use strict'
const path=require('node:path')
const {boot}=require('./checks.cjs')
const compass=require('./survey_driver.cjs')
boot(async ctx=>{
  const {pass,assert,open,snap}=ctx
  for(const [file,lane,dest,names] of [
    ['yard','square','square',['square']],['modoc','barn','barn',['barn','scale']]
  ]){
    const p=file==='yard'?ctx.p:await open({viewport:{width:1180,height:720}})
    // The second viewport needs the same edition as the first. Loading the
    // fallback here rejects an F05 save before the Modoc check can run.
    if(p!==ctx.p)await p.goto(ctx.p.url())
    const d=compass({...ctx,p})
    await d.importing(path.join(process.argv[3],file+'.frontier.json'))
    const g=await d.field()
    if(file==='yard'){
      await d.chart()
      assert.equal(await p.locator('#localWalks').count(),0)
      await d.key('F2')
      await g.exit('square','square')
      await g.exit('yard','yard')
      await g.walk(15,26)
    }
    const a=await g.read()
    await d.chart()
    await d.click('#localWalks summary')
    assert.deepEqual(await p.locator('#localWalks button').evaluateAll(bs=>bs.map(b=>b.dataset.lane)),names)
    await snap(file+'-lanes',p)
    await d.click('[data-lane="'+lane+'"]')
    await d.hide('#road')
    await g.wait(()=>player.moving)
    await g.shot(file+'-walking')
    await g.wait(id=>mapperSession.visit.here===id&&!mapperSession.busy,dest)
    const after=await g.read(),out=await d.saved()
    assert(after.minute>=a.minute+4)
    assert.equal(out.field.visit.here,dest)
    assert(!out.road.trip&&!after.errors.length)
    assert.deepEqual(a.bag,after.bag)
    assert.deepEqual(a.xp,after.xp)
    pass('Walked the actual crossing from '+file,{from:a.at,via:names,to:after.id,elapsed:after.minute-a.minute})
  }
},'frontier.html')
