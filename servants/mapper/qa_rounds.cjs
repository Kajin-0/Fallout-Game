'use strict'
const {cases,patient}=require('../tools/test_rounds.cjs')
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
// Independent case histories. Target with the regular skill drawer, walk
// up, reach and ask permission. Let the ordinary roll decide the result.
boot(async ctx=>{
  const {assert,pass}=ctx,n=north(ctx),d=await n.desk(),records=[],fail=[]
  await d.pick(/^Modify /)
  await d.f.locator('[data-ed-verb=Done]').click()
  await d.still()
  const initial=await d.ev(()=>state.story)
  const filter=process.env.GATE_ONLY?.split(',')
  for(const h of cases.values()){
    if(filter&&!filter.includes(h.id))continue
    const {t,zone}=patient(h)
    const start=await d.ev(({story,who,zone,initial})=>{
      hide()
      Object.assign(state,{story:{...initial,...story},treatmentHistory:{},firstAidUses:3,doctorUses:3,clockMin:580,npcCombat:{}})
      // The tenants now live in the shared Courtyard. Keep their actual
      // residence and use the same local clock and Skilldex reach rules.
      if(zone==='stacksTenements'&&window.SERVANTS_TENANTS){
        state.story.courtBuildings=state.story.workStreet=true
        zone='outerCourtyard'
      }
      if(ACTIVE_ZONE_ID!==zone)travelToZone(zone,undefined,true)
      const actor=getNpcCombatant(who)
      if(!actor||actor.dead||actor.hostile)throw Error('No patient at '+zone+' '+who)
      const close=activeGrid().filter(c=>!window.exitAtPoint2274(c)&&localRange(c,actor)>1.6&&localRange(c,actor)<3.4)
      // Start a local approach on the patient's side of the bunk door.
      // A path from another district's arrival pad can cross a closed leaf.
      const seat=activeNearest(actor.x,actor.y)
      const cell=close.find(c=>freeGround(c,player)&&!traceChannel(c,actor,'interact')&&
        closePath(c,seat)?.length>0)||close.find(c=>freeGround(c,player)&&accessiblePath(player.cell,c).length)
      if(!cell)throw Error('No approach to '+who+' in '+zone+' at '+actor.x+','+actor.y)
      Object.assign(player,{x:cell.x,y:cell.y,cell})
      holdNpcPatrol2274(who,5)
      skill16({id:who,actor,label:actor.name,zoneId:zone})
      return {x:cell.x,y:cell.y}
    },{story:t.s,initial,who:h.who,zone})
    if(!start){fail.push([h.id,'position']);continue}
    const btn=h.skill==='doctor'?6:5
    const charge=h.skill+'Uses'
    await d.f.locator('[aria-keyshortcuts="'+btn+'"]').click()
    await d.frames(4)
    await d.f.waitForFunction(()=>modal.open||(!player.moving&&!motion20&&!gate18),null,{timeout:12000})
    const before=await d.ev(key=>({left:state[key],x:player.x,y:player.y,clock:state.clockMin,
      text:modal.open?pane.innerText:state.history.at(-1)}),charge)
    if(!before.text?.includes(h.ask)){fail.push([h.id,before.text?.slice(0,90)]);continue}
    assert.equal(before.left,3)
    if(['sickDesk','loopGrip','lastBlock'].includes(h.id))await n.show('visit-'+h.id)
    await d.f.locator('.choices button').first().click()
    const check=await d.ev(({id,key})=>{
      const result=pane.innerText
      hide()
      if(!saveSlot21(3)||!loadSlot21(3))return {}
      return {id,result,flag:state.story.districtLife.acts[id],clock:state.clockMin,left:state[key]}
    },{id:h.id,key:charge})
    assert.equal(check.clock-before.clock,h.minutes,h.id)
    assert.equal(check.left,before.left-1)
    assert([1,-1].includes(check.flag))
    assert(check.result.includes(check.flag>0?h.ok:h.no))
    records.push({...check,walk:Math.round(Math.hypot(start.x-before.x,start.y-before.y))})
  }
  require('node:fs').writeFileSync(ctx.file('rounds.json'),JSON.stringify({records,fail},null,2))
  console.log('Rounds',records.length,fail)
  assert.equal(fail.length,0)
  pass('Skilldex cases, one charge, reach and reload',{cases:records.length,walks:records.filter(c=>c.walk).length,unsuccessful:records.filter(c=>c.flag<0).length})
},entry)
