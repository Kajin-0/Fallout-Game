'use strict'
// Isolated skill probes. Fix only the transfer roll and starting proximity.
// Acquisition still goes through the actual transfer, amount and stock code.
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
const {life}=require('../tools/life_fixture.cjs')
const {address}=require('../tools/opportunity_fixture.cjs')
boot(async ctx=>{
  const {assert,pass}=ctx,n=north(ctx),d=await n.desk()
  await d.pick(/^Modify /)
  await d.f.locator('[data-ed-verb=Done]').click()
  await d.still()
  const go=(id,restore=true,z=address(id))=>d.ev(([id,z,restore])=>{
    hide()
    if(ACTIVE_ZONE_ID!==z&&!travelToZone(z,undefined,restore)&&ACTIVE_ZONE_ID!==z)throw Error('entry '+z)
    runZoneAction(z,id)
  },[id,z,restore])
  async function use(label) {
    for(let i=0;i<6;i++){
      const all=d.f.locator('.choices button span:last-child')
      const option=all.filter({hasText:label})
      if(await option.count())return option.first().click()
      const turn=all.filter({hasText:/Can we talk about something else|^“Something else\./})
      if(!await turn.count())break
      await turn.first().click()
    }
    throw Error('Missing '+label+' '+(await d.f.locator('.choices').innerText()).slice(0,335))
  }
  const act=async id=>{
    const r=life.rows.get(id)
    await go(r.who)
    await use(r.ask)
    assert.equal(await d.ev(k=>state.story.districtLife.acts[k],id),1,id)
  }
  await d.ev(()=>{
    Object.assign(state.profile.skills,{steal:55,lockpick:57,barter:49,science:44,speech:50})
    state.clockMin+=1440;state.story.day=2;state.story.downtownCleared=state.story.vault8Access=true
    state.caps=110
  })
  for(const [id,npc,item,send] of [
    ['nightDose','followersMedic','shot','washDose'],['testRound','courtyardTrader','fmj223','dummyRound'],
    ['tallBottle','cassVisitor','whiskey','wrongCow'],['castKey','correctionsGuard','cellKey','cutMate'],
    ['blueGlass','valerieMech','opticKit','billEye']
  ]){
    await act(id)
    const picked=await d.ev(([id,npc,item,z])=>{
      // Use the current physical floor for a connected street interior.
      z=deskZone2274(z,npc)
      hide()
      if(ACTIVE_ZONE_ID!==z)travelToZone(z,undefined,true)
      const victim=getNpcCombatant(npc)
      const before=[victim.loot[item],state.bag[item]||0]
      Object.assign(player,{x:victim.x-65,y:victim.y+43})
      pockets22(victim)
      const prev=skillRoll16
      const rolls=[]
      try{
        skillRoll16=(k,mod)=>{rolls.push([k,mod]);return {ok:true,roll:4,val:55}}
        const b=pane.querySelector('[data-side="1"][data-loot="'+item+'"]')
        if(!b)throw Error('No pocket '+npc+' '+JSON.stringify(victim.loot))
        b.click()
        pane.querySelectorAll('.amount button')[1]?.click()
        const m=state.story.districtLife
        return {before,rolls,after:[victim.loot[item]||0,state.bag[item]],flag:m.pockets?.[id]}
      }finally{skillRoll16=prev}
    },[id,npc,item,address(npc)])
    assert.equal(picked.flag,'held',id)
    assert.equal(picked.rolls.length,1)
    assert.equal(picked.rolls[0][0],'steal')
    assert.deepEqual(picked.after,[picked.before[0]-1,picked.before[1]+1])
    if(item==='cellKey')await n.show('guard-pocket')
    await d.f.locator('.loot22 .done').click()
    await act(send)
    const spent=await d.ev(([id,item])=>[state.story.districtLife.pockets[id],state.bag[item]||0],[id,item])
    assert.deepEqual(spent,['spent',picked.before[1]])
    pass('One live pocket and one use, '+id,picked)
  }
  await n.show('finder')
  await d.ev(()=>{hide();advanceClock21(250)})
  await go('valerieMech',false)
  assert(await d.ev(()=>state.story.districtLife.acts.brokenCase))
  await n.show('valerie-knows')
  await d.ev(()=>{state.bag.wrench=state.bag.pistol=state.bag.huntingRifle=1;state.caps=370})
  await act('pinFile')
  await act('barStock')
  await go('valerieMech')
  await use(/Tune 10mm Pistol.*110 caps/)
  assert.equal(await d.ev(()=>state.caps),260)
  await go('valerieMech')
  await use(/Scoped Optics.*220 caps/)
  assert.deepEqual(await d.ev(()=>[state.caps,state.story.weaponMods,state.story.districtLife.labour]),[40,{pistol:true,huntingRifle:true},0])
  pass('Labour credit spent on one of two upgrades only')
  await act('strapVial')
  await act('fileBite')
  await act('clinicStamp')
  await d.ev(()=>{hide();advanceClock21(121);state.caps=136})
  await go('valerieMech')
  await go('vault8AutoDoc',false)
  await use(/Optical Retinal Calibration.*135 caps/)
  assert.deepEqual(await d.ev(()=>[state.caps,state.story.vault8ImplantDone]),[1,true])
  pass('Return visit activates fee reduction')
  await d.ev(()=>{hide();travelToZone('vcSpittoon',undefined,true)
    const ct=getNpcCombatant('barPatron1');ct.witnessedCrime=2
    runZoneAction('vcSpittoon','barPatron1')
  })
  assert.equal(await d.ev(()=>modal.open),false)
  pass('Witness does not invite the killer to sit down')
},entry)
