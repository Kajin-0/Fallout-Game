'use strict'
// M01 only. Observe the final pose presented to dialogue, including when
// the character selected the same target twice or changed their mind.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
boot(async({p,assert,pass})=>{
  const d=await district(p)
  const {ev,frames,still,wait,visit,key}=d
  const button=id=>d.f.locator('[data-zone-prop="'+id+'"]')
  await d.pick(/^Modify/)
  await d.f.locator('[data-ccsex=female]').click()
  await d.f.locator('[data-ed-verb=Done]').click()
  await still()
  await ev(()=>{
    const draw=castMotion.hero
    window.openingFrames=[]
    castMotion.hero=function(...args){
      const cel=draw(...args)
      if(cel)openingFrames.push([cel.pose,cel.key,player.moving,player.running])
      return cel
    }
    window.openings=0
    new MutationObserver(records=>{
      for(const r of records)if(r.oldValue===null)openings++
    }).observe(modal,{attributeFilter:['open'],attributeOldValue:true})
  })
  const talkState=async id=>ev(id=>{
    const a=state.npcCombat[ACTIVE_ZONE_ID+':'+id]
    const view=toward(a.x-player.x,a.y-player.y)
    return {reached:localRange(player,a)<=1.7||!!SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper.atCounter(a,player),
      facing:player.row===(view<3?view-1:4-view)&&player.dir===(view<3?1:-1),
      actor:a.dir,feet:[player.x,player.y],moving:player.moving||player.running,
      pose:openingFrames.at(-1),remaining:route.length,openings}
  },id)
  const stop=async id=>{
    await wait(()=>modal.open)
    const q=await talkState(id)
    assert.equal(q.reached,true)
    assert.equal(q.facing,true)
    assert.equal(q.moving,false)
    assert.equal(q.remaining,0)
    assert.deepEqual(q.pose,['free/Idle',0,false,false])
    await frames(6)
    assert.deepEqual(await talkState(id),q)
    return q
  }
  const close=async()=>{await key('Escape');await still();await frames(4)}
  const center=async()=>{await p.mouse.move(365,890);await key('Home');await frames(4)}
  // The public console has a clear face even before the office opens.
  await visit('console');await wait(()=>modal.open)
  assert.match(await d.f.locator('#modal').innerText(),/Auction Schedule/)
  assert.equal(await ev(()=>!!state.story.annexAccess),false)
  await close()
  await center()
  const n=await ev(()=>openings)
  await visit('keeper')
  const first=await stop('keeper')
  assert.equal(first.openings,n+1)
  assert.ok(await ev(()=>openingFrames.some(c=>c[0]==='free/Run'&&c[2])))
  await close()
  assert.equal((await talkState('keeper')).actor,2)
  await button('keeper').press('Enter')
  const next=await stop('keeper')
  assert.equal(next.openings,n+2)
  assert.deepEqual(first.feet,next.feet)
  await close()
  pass('Public docket, run to Vance, stop, watch facing and adjacent keyboard talk')
  await d.click([10281,4960]);await still();await center()
  // Replace a pending conversation with a real ground click.
  await visit('keeper')
  await wait(()=>player.moving)
  const pt=await ev(()=>[offsetX+10281*sceneScale,offsetY+4960*sceneScale])
  await p.mouse.click(...pt)
  await still();await frames(8)
  assert.equal(await ev(()=>openings),n+2)
  assert.equal(await ev(()=>route.length),0)
  pass('Superseded route does not reopen talk')
  await center()
  for(const xy of [[9693,4800],[9021,4640]]){
    await d.click(xy);await still();await center()
  }
  await visit('part-survey-88652');await still();await center()
  await d.click([8349,4384]);await still();await center()
  await visit('courtyardTrader')
  await stop('courtyardTrader')
  assert.ok(await ev(()=>SERVANTS_ZONES.outerCourtyard.mapper.atCounter(
    state.npcCombat['outerCourtyard:courtyardTrader'],player)))
  await d.pick(/supplies you/i)
  await wait(()=>!!pane.querySelector('#b21-offer'))
  assert.ok(await ev(()=>state.merchants.bram.bag.shot>0))
  await d.f.locator('#b21-done').click();await still()
  pass('The real shop door and inside sales counter lead to the existing barter book')
},'frontier.html?m01=1')
