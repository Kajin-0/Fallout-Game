'use strict'
const {boot}=require('./checks.cjs')
const compass=require('./survey_driver.cjs')
boot(async ctx=>{
  const {p,assert,pass,snap,open,url}=ctx
  let d=compass(ctx)
  await d.importing(process.argv[3])
  const leaves=[
    ['party',771,316,'exchange',[/Bridge/],'valley-wire','public'],
    ['linen',819,182,'boiler',[/Blow the scale/],'linen','clear'],
    ['shore',558,114,'guard',[/Blow once/,/Answer twice/],'pool-bell',true],
    ['pear',414,112,'trunk',[/Take a fruit/],'pear','fruit'],
    ['summit',312,303,'slate',[/No hoofprints/],'school',true],
    ['fair',217,393,'plate',[/Trace the wire/,/Stand on it/],'bell-win','ring']
  ]
  await d.chart()
  const first=await d.saved()
  const result=[]
  assert(leaves.every(([id])=>!first.road.known[id]))
  assert.equal(await d.el('#survey').locator('.spotted').count(),0)
  for(const [id,x,y,part,choices,claim,value] of leaves){
    await d.chart()
    console.log('find',id)
    if(!await d.el(d.post(id)).count()){
      await d.tap(x,y)
      assert.equal(await d.until(id),'sight')
    }
    const seen=await d.saved()
    assert(seen.road.survey.seen[id]&&seen.road.known[id]&&!seen.road.visits[id])
    await snap('bearing-'+id,d.p)
    await d.go(id)
    assert.equal(await d.until(),'land')
    const h=await d.field()
    assert.equal((await h.read()).id,'spur-'+id)
    await h.frames(32) // Field fade on arrival.
    await h.shot('arrival-'+id)
    if(id==='summit'){
      await h.use('part-slate')
      assert(!(await h.read()).options.some(o=>/No hoofprints/.test(o)))
      await h.pick(/Walk away/)
      await h.use('part-copy');await h.pick(/Copy/);await h.pick(/Leave/)
    }
    await h.use('part-'+part)
    await h.shot('question-'+id)
    for(const choice of choices)await h.pick(choice)
    await h.shot('answer-'+id)
    await h.pick(/Leave/)
    await h.idle()
    const s=await d.saved()
    assert.equal(s.road.at,id)
    assert.equal(s.field.visit.flags[claim],value)
    assert.equal(s.field.visit.rewards[claim],true)
    if(id==='party'){
      const fresh=await open({},true)
      await fresh.goto(new URL('frontier.html',url).href)
      const calls=d.calls
      d=compass({...ctx,p:fresh})
      d.calls.push(...calls)
      await d.field()
      const loaded=await d.saved()
      assert.deepEqual(loaded.road,s.road)
      assert.deepEqual(loaded.field.visit.flags,s.field.visit.flags)
      assert.equal(loaded.state.clockMin,s.state.clockMin)
    }
    const check=await d.field()
    await check.use('part-'+part)
    assert.deepEqual((await check.read()).options,['1Leave.'])
    await check.pick(/Leave/)
    const confirm=await d.saved()
    for(const key of ['caps','xp','bag','clockMin'])assert.deepEqual(confirm.state[key],s.state[key])
    result.push({id,claim,value,minute:s.state.clockMin})
    pass('Sighting, approach, interaction and refusal of a second payout',result.at(-1))
  }
  await d.chart()
  await d.go('city')
  assert.equal(await d.until(),'land')
  const g=await d.field()
  assert.equal((await g.read()).id,'scales')
  const last=await d.saved()
  for(const {claim,value} of result)assert.equal(last.field.visit.flags[claim],value)
  pass('Crossings and discoveries share one road book over a restart and return to Vault City',
    {total:last.state.clockMin-first.state.clockMin,calls:d.calls,records:result.length})
},'frontier.html',true)
