'use strict'
// Installed M01 only. Disposable character. Deliberately exercise dialogue
// dispatch as well as pointer approach. State fixtures are separate from film.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')

boot(async({p,assert,pass})=>{
  let d=await district(p)
  await d.pick(/^Take /)
  await d.still()
  const yard='outerCourtyard',bar='vcSpittoon'
  const choose=re=>d.pick(re)
  const text=()=>d.ev(()=>pane.innerText)
  const open=(id,z=yard)=>d.ev(([zone,id])=>{hide();runZoneAction(zone,id)},[z,id])
  const close=async()=>{await d.key('Escape');await d.still()}
  const wallet=()=>d.ev(()=>[state.hp,state.caps,state.bag.antidote||0,state.merchants?.lin?.bag.antidote||0])
  const stock=()=>d.ev(()=>[state.story.courtScraps,state.merchants.lin.bag,state.caps,state.bag.antidote,
    state.story.redThrow,state.story.redSeat,!!state.story.metToma,!!state.story.annexAccess])
  assert.deepEqual(await d.ev(()=>[ACTIVE_ZONE_ID,state.story.courtBuildings,
    SERVANTS_ZONES.outerCourtyard.zoneProps.packRail.look,!!state.story.metToma]),[yard,true,false,false])
  await d.click([10953,4384]);await d.still();await d.frames(10)
  await d.visit('followersMedic')
  await choose(/need stitches/)
  assert.match(await text(),/No holes/)
  await choose(/Thanks, Doc/)
  pass('Fresh approach, no treatment or introduction forced')
  const max=await d.ev(()=>{state.hp-=10;state.caps=95;return state.maxHP})
  const lin=()=>open('followersMedic')
  await lin();await choose(/Pay 25/)
  assert.deepEqual(await wallet(),[max,70,0,2])
  await lin();assert.doesNotMatch(await text(),/Pay 25/)
  for(const balance of [35,0]){
    await choose(/vial of Radscorpion/)
    assert.deepEqual(await wallet(),[max,balance,2-balance/35,balance/35])
    await lin()
  }
  await d.ev(()=>{state.caps=40})
  await lin()
  assert.doesNotMatch(await text(),/vial of Radscorpion/)
  await choose(/Trade for medicine/)
  assert.equal(await d.f.locator('[data-madd=antidote]').count(),0)
  await d.f.locator('#b21-done').click()
  assert.deepEqual(await wallet(),[max,40,2,0])
  pass('Treatment, finite dispensary, no duplicate cash and barter stock')
  const checks=await d.ev(()=>{
    const s=state.story,m=SERVANTS_ZONES.outerCourtyard.mapper
    const before=state.clockMin
    const at=minute=>{
      hide();state.clockMin=minute
      runZoneAction('outerCourtyard','followersMedic')
      return [!!m.closed('courtyardTrader'),!!m.closed('curtisBar'),!!m.closed('followersMedic'),
        /Trade for medicine/.test(pane.innerText),/buy medicine/.test(pane.innerText)]
    }
    const times=[at(1200),at(359),at(360)]
    hide();state.clockMin=before
    s.chemDilemma='exposed';state.hp--
    runZoneAction('outerCourtyard','followersMedic')
    times.push(!/Pay 25|Trade for medicine|vial of Radscorpion/.test(pane.innerText))
    delete s.chemDilemma
    hide()
    return times
  })
  const night=[true,true,false,false,true]
  assert.deepEqual(checks,[night,night,[false,false,false,true,false],true])
  pass('Trades close at 20 and resume at 06, clinic care stays available, Hollis refusal preserved')
  await open('curtisBar',bar);await choose(/Pour me/);await choose(/second thought/)
  assert.deepEqual(await wallet(),[max-1,40,2,0])
  await open('curtisBar',bar);await choose(/Pour me/);await choose(/Pay 20/)
  assert.deepEqual(await wallet(),[max,20,2,0])
  assert.equal(await d.ev(()=>state.bag.whiskey||0),0)
  await open('redGambler',bar);await choose(/Not feeling lucky/)
  assert.equal(await d.ev(()=>state.story.redThrow),undefined)
  await open('redGambler',bar);await choose(/Wager 15/)
  const [result,caps]=await d.ev(()=>[state.story.redThrow,state.caps])
  assert.ok(['won','lost'].includes(result))
  assert.equal(caps,result==='won'?35:5)
  await choose(/Play again/);await choose(/join the drivers/);await choose(/Fair enough/)
  await open('curtisBar',bar)
  assert.match(await text(),/Red says/)
  await close()
  pass('Drink refusal, consumption, wager settlement and social introduction',result)
  await d.ev(()=>{state.story.courtScraps={bread:true}})
  await d.key('p');await d.f.locator('[data-ptab=archives]').click()
  assert.match(await text(),/Stall Shelf — Chalk Account/)
  await d.f.locator('[data-doc-open="scrap_bread"]').click()
  assert.match(await text(),/One loaf sold/)
  await close()
  const before=await stock()
  assert.deepEqual(before.slice(-2),[false,false])
  await d.key('F6')
  await p.waitForFunction(()=>Object.keys(localStorage).some(k=>k.endsWith('.quick')))
  await d.key('F7');await p.locator('[data-load=quick]').click()
  await p.locator('#saves').waitFor({state:'hidden'})
  d=await district(p);await d.still()
  assert.deepEqual(await stock(),before)
  pass('Quick journal retains stock, social access, archives and untouched Toma')
  const restock=await d.ev(()=>{
    const s={merchants:structuredClone(state.merchants)},m=s.merchants.lin
    s.clockMin=m._lastRestockMin+4319;tickMerchantRestock2274(s)
    const n=m.bag.antidote||0
    s.clockMin++;tickMerchantRestock2274(s);tickMerchantRestock2274(s)
    return [n,m.bag.antidote]
  })
  assert.deepEqual(restock,[0,2])
  pass('Only the inherited three-day consumables tick restores the vials')
  // Alternate builds are controlled snapshots. The observation must not
  // perform treatment or decide Toma's fate from the other room.
  const advice=async(doctor,firstAid,re)=>{
    await d.ev(([doctor,firstAid])=>{
      state.story.metToma=true
      // The previous paid drink can still be lowering Perception.
      // Set the effective threshold intended by this build fixture.
      for(const [k,goal] of Object.entries({doctor,firstAid})){
        const row=CharacterStats.open(state).skills.find(r=>r.id===k)
        state.profile.skills[k]=Math.max(0,goal-row.modifier)
        if(goal&&skillVal16(k)!==goal)throw Error('Skill threshold '+k+' '+skillVal16(k))
      }
    },[doctor,firstAid])
    await lin();await choose(/about Toma/)
    assert.match(await text(),re)
    assert.deepEqual(await d.ev(()=>[!!state.story.tomaSaved,!!state.story.tomaDead,!!state.story.tomaRecovery]),[false,false,false])
  }
  await advice(30,0,/know shock/)
  await advice(0,35,/Press and hold/)
  await advice(0,0,/Get a Stimpak/)
  const repair=await d.ev(()=>{
    hide()
    state.bag.wrench=1
    const start=state.clockMin
    applyFieldSkill('repair','courtyardAutoDoc')
    const xp=state.xpEarned
    applyFieldSkill('repair','courtyardAutoDoc')
    return [state.story.courtyardAutoDocFixed,state.clockMin-start,xp===state.xpEarned]
  })
  assert.deepEqual(repair,[true,15,true])
  await d.ev(()=>{state.hp-=6})
  await open('courtyardAutoDoc')
  await choose(/automated medical patch/)
  assert.equal(await d.ev(()=>state.hp===state.maxHP),true)
  pass('Doctor and First Aid advice, fallback, wrench repair once and the working Auto-Doc')
},'frontier.html?m01=1')
