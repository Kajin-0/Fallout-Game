'use strict'
// Stage the parties and a legal retreat position. Use the real challenge,
// end combat, change district, make terms, return and test the guards again.
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
const {life}=require('../tools/life_fixture.cjs')
const {address}=require('../tools/opportunity_fixture.cjs')
boot(async ctx=>{
  const {assert,pass}=ctx,n=north(ctx),d=await n.desk()
  await d.pick(/^Modify /)
  await d.f.locator('[data-ed-verb=Done]').click()
  await d.still()
  await d.ev(()=>{
    state.profile.perception=10
    state.story.ridgeTracked=state.story.tunnelsDiscovered=state.story.ridgeDiscovered=true
    state.caps=65;state.bag.whiskey=1
  })
  const talk=id=>d.ev(([id,z])=>{
    hide()
    if(ACTIVE_ZONE_ID!==z)travelToZone(z,undefined,true)
    if(z==='processingGate')shiftTalk(id)
    else runZoneAction(z,id)
  },[id,address(id)])
  for(const [id,start,remedy,word] of [
    ['tunnelLurker',/Thief. I’ll go/,'toolBond',/Keep your distance/],
    ['redGambler',/those bone dice/,'chalkPeace',/Not feeling lucky/],
    ['haleEnclave',/Step away from that bunker/,'callBack',/Back away slowly/]
  ]){
    const r=life.rows.get(remedy)
    await talk(id)
    await d.pick(start)
    if(id==='redGambler')await d.pick(/No deal\. Curtis/)
    if(id!=='haleEnclave')await d.pick(/^Back away/)
    // With mixed initiative a hostile speaker can own the opening turn.
    // Let it finish before exercising the player-only disengage action.
    if(id==='haleEnclave')await d.wait(()=>inBattle()&&state.combat.turn==='player'&&!gate18&&!state.combat.action)
    const ret=await d.ev(id=>{
      const t=getNpcCombatant(id)
      if(id!=='haleEnclave'){
        const z=ACTIVE_ZONE_ID
        runZoneAction(z,id==='redGambler'?'spittoonExitDoor':'stacksLadder')
        return {withdrawn:z!==ACTIVE_ZONE_ID,watch:t.watch&&t.hostile,intact:t.hp===t.maxHP}
      }
      const c=state.combat
      if(!inBattle()||!t.hostile||c.turn!=='player')return {battle:inBattle(),hostile:t.hostile,turn:c.turn}
      const ground=activeGrid().filter(a=>player.cell===a||accessiblePath(player.cell,a).length)
      const cell=ground.find(a=>localRange(t,a)>10||localRange(t,a)>3&&!seesIncident(t,a,10))
      if(!cell)return {error:'no withdrawal',tiles:ground.length,max:Math.max(...ground.map(a=>localRange(t,a)))}
      Object.assign(player,{x:cell.x,y:cell.y,cell})
      const withdrawn=endCombat()
      return {withdrawn,watch:t.watch,intact:t.hp===t.maxHP}
    },id)
    console.log(id,ret)
    assert(ret.withdrawn&&ret.watch&&ret.intact)
    await talk(r.who)
    for(let i=0;i<5;i++){
      const labels=d.f.locator('.choices button span:last-child')
      if(await labels.filter({hasText:r.ask}).count())break
      await d.pick(/Can we talk about something else|^“Something else\./)
    }
    await d.pick(r.ask)
    await n.show('terms-'+remedy)
    assert.equal(await d.ev(k=>state.story.districtLife.acts[k],remedy),1)
    await d.ev(()=>hide())
    const before=await n.quick()
    assert(before.state.story.districtLife.acts[remedy])
    await talk(id)
    assert(!await d.ev(id=>inBattle()||getNpcCombatant(id).hostile||getNpcCombatant(id).watch,id))
    await d.pick(word)
    pass('Contested, disengaged, compensated and returned to talk',id)
  }
  await d.ev(()=>{hide();state.story.rep.caravan=-4;travelToZone('outerCourtyard',undefined,true)})
  async function quote(score){
    return d.ev(n=>{
      if(n==null)delete state.story.rep.caravan
      else state.story.rep.caravan=n
      return merchantBuyPrice21('antidote',46,'caravanDay2')
    },score)
  }
  const low=await quote(-4), neutral=await quote(0), legacy=await quote(null), liked=await quote(6)
  assert(low>neutral&&liked<neutral&&legacy===neutral)
  await quote(-4)
  await talk('courtyardTrader');await d.pick(/off the manifest/)
  assert.match(await d.f.locator('.choices').innerText(),/All right/)
  pass('Freight quote and refused private stock, with no-reputation legacy parity',{low,neutral,legacy,liked})
},entry)
