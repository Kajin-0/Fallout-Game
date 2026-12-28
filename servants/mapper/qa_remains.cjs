'use strict'
const {entry}=require('./north_driver.cjs')
const {boot}=require('./checks.cjs')
const compass=require('./survey_driver.cjs')
const east=[
  ['vane',875,108,'pole-unit','forecast-speaker',/Put the mast/,'all'],
  ['sleeper',743,416,'west-bed','clerk-radio',/Dial nine/,'nine'],
  ['plunge',535,392,'heart-desk','water-valve',/Set it to four/,'cold']]
const west=[
  ['grade',332,221,'lost-seal','office-speaker',/Bridge the switch/,'listen'],
  ['reelhouse',125,119,'candy-till','beam-box',/Switch to the back/,'back'],
  ['recruit',162,474,'track-clock','screen-monitor',/Strike lane/,'excuse']]

boot(async ctx=>{
  const {p,assert,pass,snap,open,url}=ctx
  let d=compass(ctx)
  const legs=process.argv[4]==='east'?east:west
  await d.importing(process.argv[3])
  assert(entry.includes('f05=1'))
  const first=await d.saved()
  for(const [id,x,y,part,key,choice,answer] of legs){
    await d.chart()
    console.log('Check approach',id)
    if(!await d.el(d.post(id)).count()){
      // Aim within a tile. A neighbouring exposed cliff at (127,120)
      // is a legal refusal, even inside the drive-in's sighting radius.
      await d.tap(Math.floor(x/8)*8+4,Math.floor(y/8)*8+4)
      assert.equal(await d.until(id),'sight')
    }
    const seen=await d.saved()
    assert(seen.road.survey.seen[id]&&!seen.road.visits[id])
    await snap('sighted-'+id,d.p)
    await d.go(id)
    assert.equal(await d.until(),'land')
    const g=await d.field(),map='lost-'+id
    assert.equal((await g.read()).id,map)
    await g.frames(20)
    await g.shot(id+'-outside')
    const show=async k=>{
      // A companion's occupied cells include the next step. Give them
      // time to cross, then require a real clear path through the door.
      await g.wait(()=>!mapperSession.zone.mapper.actors().some(a=>a.nextCell),null,25000)
      await g.inside(k.split('-')[0]+'-roof1')
    }
    await show(key)
    await g.use('part-'+key)
    assert(!(await g.read()).options.some(t=>choice.test(t)))
    await g.pick(/Walk away/)
    await show(part)
    await g.click('part-'+part)
    await g.wait(flag=>!!mapperSession.visit.flags[flag],map+'-'+part)
    await g.idle()
    await g.shot(id+'-clue')
    await show(key)
    await g.use('part-'+key)
    assert((await g.read()).options.some(t=>choice.test(t)))
    await g.shot(id+'-choice')
    await g.pick(choice)
    await g.shot(id+'-reply')
    await g.pick(/Leave/)
    await g.idle()
    const s=await d.saved()
    assert.equal(s.road.at,id)
    assert.equal(s.field.visit.flags[map],answer)
    assert(s.field.visit.flags[map+'-'+answer])
    if(id===legs[1][0]){
      const fresh=await open({},true)
      await fresh.goto(new URL(entry,url).href)
      d=compass({...ctx,p:fresh})
      await d.field()
      const loaded=await d.saved()
      assert.deepEqual(loaded.road,s.road)
      assert.equal(loaded.state.clockMin,s.state.clockMin)
    }
    const again=await d.field()
    await again.use('part-'+key)
    assert.deepEqual((await again.read()).options,['1Leave.'])
    await again.pick(/Leave/)
    const after=await d.saved()
    for(const k of ['caps','xp','xpEarned','clockMin','bag','hp'])assert.deepEqual(after.state[k],s.state[k])
    await again.click('part-road')
    await d.show('#road')
    pass('Walk both interiors, unlock a response, decline a repeated award and leave',{map,answer})
  }
  await d.go('wells')
  assert.equal(await d.until(),'land')
  const last=await d.saved()
  for(const [id,,,,,,answer] of legs)assert.equal(last.field.visit.flags['lost-'+id],answer)
  pass('Return to Dry Wells with the results',last.state.clockMin-first.state.clockMin)
},entry,true)
