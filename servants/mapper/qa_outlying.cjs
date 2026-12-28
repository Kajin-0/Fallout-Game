'use strict'
// Use real F6 exports (e.g. yard and after-vote from qa_frontier).
// The coordinates tap empty ground on an unrevealed plate.
const {boot}=require('./checks.cjs')
const {entry}=require('./north_driver.cjs')
const compass=require('./survey_driver.cjs')
const circuits={
  east:[['ladle',610,228,/Bury/,'cover'],['sail',647,86,/Make a still/,'rig'],
    ['echo',865,268,/Open the valves/,'warn'],['chairs',669,357,/Try the foot/,'sit'],
    ['glass',644,489,/Find a pitch/,'tune'],['lash',515,212,/Score the true/,'cut']],
  west:[['ring',295,90,/Fine it/,'fine'],['wheel',239,220,/Pull the hinge/,'spill'],
    ['char',153,259,/Pack mud/,'clay'],['knot',108,352,/Ease it/,'down'],
    ['blue',314,430,/Borrow/,'rest'],['tin',419,294,/Cut the cord/,'cord']]
}
boot(async ctx=>{
  const {p,assert,pass,snap,open,url}=ctx
  const dealt=new Set()
  async function take(g,title){
    const id=(await g.read()).id.slice('trail-'.length)
    assert(!dealt.has(id))
    await g.use('part-story-trace')
    await g.shot('decision-'+id)
    await g.pick(/^1/)
    await g.shot('reply-'+id)
    await g.pick(/Leave/)
    await g.idle()
    const choice=(await g.read()).flags['stop-'+id]
    assert(choice)
    await g.click('part-left-marker')
    await d.show('#leaveStop')
    dealt.add(id)
    pass('Resolve an environmental interruption and walk back to the road',{id,title,choice})
  }
  ctx.stops=new Map(['Late edition','Service stripe','Natural causes','A strip of black','Fresh paint','The blue seam',
    'A hard frost','Cool change','One shade lighter','Crosswind','Small weather','Road ration','Last rung','On the house',
    'Salt lick','The clean side','One warm place','The right scent'].map(t=>[t,take]))
  let d=compass(ctx)
  await d.importing(process.argv[3])
  const trip=circuits[process.argv[4]]
  await d.chart()
  const before=await d.saved()
  assert(entry.includes('f05=1')&&trip.every(([id])=>!before.road.known[id]))
  for(const [id,x,y,choice,result] of trip){
    await d.chart()
    if(!await d.el(d.post(id)).count()){
      await d.tap(x,y)
      assert.equal(await d.until(id),'sight',id)
    }
    const seen=await d.saved()
    assert(seen.road.survey.seen[id]&&seen.road.known[id]&&!seen.road.visits[id])
    await snap('sighted-'+id,d.p)
    await d.go(id)
    assert.equal(await d.until(),'land',id)
    const h=await d.field()
    assert.equal((await h.read()).id,'spur-'+id)
    await h.frames(12)
    await h.shot(id+'-arrival')
    await h.use('part-touch')
    await h.shot(id+'-before')
    await h.pick(choice)
    await h.shot(id+'-outcome')
    await h.pick(/Leave/)
    await h.idle()
    const s=await d.saved(),claim='turn-'+id
    assert.equal(s.road.at,id)
    assert.equal(s.field.visit.flags[claim],result)
    assert.equal(s.field.visit.flags[claim+'-'+result],true)
    assert.equal(s.field.visit.rewards[claim],true)
    if(trip[2][0]===id){
      const fresh=await open({},true)
      await fresh.goto(new URL(entry,url).href)
      d=compass({...ctx,p:fresh})
      await d.field()
      const resume=await d.saved()
      assert.deepEqual(resume.road,s.road)
      assert.equal(resume.state.clockMin,s.state.clockMin)
    }
    const again=await d.field()
    await again.use('part-touch')
    assert.deepEqual((await again.read()).options,['1Leave.'])
    await again.pick(/Leave/)
    const confirm=await d.saved()
    for(const k of ['caps','xp','bag','clockMin','hp'])assert.deepEqual(confirm.state[k],s.state[k])
    pass('New landing retained, second claim closed',{id,result,minute:s.state.clockMin})
  }
  await d.chart()
  await d.go('wells')
  assert.equal(await d.until(),'land')
  const last=await d.saved()
  for(const [id,,,,result] of trip)assert.equal(last.field.visit.flags['turn-'+id],result)
  for(const id of dealt)assert(last.road.events['passed-'+id])
  pass('One clock after six discoveries, restart and return',last.state.clockMin-before.state.clockMin)
},entry,true)
