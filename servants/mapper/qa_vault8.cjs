'use strict'
// Installed access and save fixtures. Seed a disposable patient, then use
// actual world clicks and the transfer controls. No player profile needed.
const {boot}=require('./checks.cjs')
const {district}=require('./district_driver.cjs')
const {north}=require('./north_driver.cjs')
boot(async ctx=>{
  const {p,assert,pass}=ctx
  let d=await district(p)
  await d.pick(/^Take /)
  await d.still()
  const level='vcVault8',key='medbay/0/survey-167692'
  const ev=(fn,arg)=>d.ev(fn,arg)
  const visit=async id=>{
    await d.key('Home');await d.frames(3);await d.visit(id)
    await d.wait(()=>modal.open&&!modal.classList.contains('opening2274'))
    assert(!(await ev(()=>player.moving)))
  }
  const stage=async(z,at)=>{
    await ev(([z,at])=>{travelToZone(z,at,true);setYardMode16('move',true)},[z,at])
    await d.still();await d.frames(3)
  }
  const restart=async()=>{
    await north(ctx).quick()
    await p.reload();d=await district(p);await d.still()
    assert.equal(await ev(()=>ACTIVE_ZONE_ID),level)
  }
  const access=await ev(()=>{
    state.bag.downtownPass=1
    travelToZone('vcDowntown',null,true)
    const s=state.story,allowed=()=>{const ok=checkZoneExitAccess({to:'vcVault8'});hide();return !!ok}
    s.phyllisCode=s.ardenVaultLogRead=true
    const r=[allowed()]
    for(const flag of ['citizenshipPassed','marshVault8Writ','vault8Access','vault8ComputerHacked']){
      s[flag]=true;r.push(allowed());s[flag]=false
    }
    s.phyllisCode=s.ardenVaultLogRead=false
    state.bag.vault8Pass=1
    r.push(allowed())
    return r
  })
  assert.deepEqual(access,[false,true,true,true,true,true])
  pass('D15 authority is independent of an archive read',access)
  await stage(level,[10407,4672])
  const roster=()=>ev(()=>SERVANTS_ZONES.vcVault8.mapper.actors().map(a=>a.id).sort())
  const people=await roster()
  assert.deepEqual(people,['citizenPhyllis','drTroy','v8Citizen1','v8Seal','v8Sterile','wardOrderly'])
  const open=async()=>{
    await visit('part-survey-167692')
    assert(await ev(()=>modal.classList.contains('loot22')))
  }
  const done=async()=>{await d.f.locator('.loot22 .done').click();await d.still();await d.frames(10)}
  const stock=()=>ev(k=>state.story.courtyardStorage?.[k],key)
  const move=async side=>{
    await d.f.locator('.loot22 [data-side="'+side+'"][data-loot=soda]').click()
    await d.frames(6)
  }
  await open()
  assert.deepEqual(await stock(),{bag:{soda:1},caps:0})
  await done()
  assert(!await ev(k=>state.story.courtyardTheft?.[k],key))
  await open()
  await move(1)
  const after=await ev(()=>[state.bag.soda,state.story.heat])
  // A transfer materializes both item-copy dictionaries, even for soda.
  const copies={weapons:{},extraLoads:{}}
  assert.deepEqual(await stock(),{bag:{},caps:0,...copies})
  await move(0)
  await done()
  await restart()
  assert.deepEqual(await stock(),{bag:{soda:1},caps:0,...copies})
  await open();await move(1);await done()
  assert.deepEqual(await ev(()=>[state.bag.soda,state.story.heat]),after)
  await stage('vcDowntown',null);await stage(level,[10407,4672])
  await open();assert.deepEqual(await stock(),{bag:{},caps:0,...copies});await done()
  assert.deepEqual(await roster(),people)
  pass('Search, cancel, take, deposit, reload, retrieve, re-enter without restocking',after)
  await ev(()=>{state.hp=11;state.story.murderStage=1;state.bag.probateBadge=1})
  await stage(level,[10533,3936])
  await visit('intake')
  assert(await ev(()=>modal.classList.contains('terminal')&&pane.innerText.includes('11 /')))
  await d.pick(/Disconnect/)
  await visit('drTroy');await d.pick(/patch me up/);await d.pick(/Thank you/)
  const before=await ev(()=>state.xpEarned||0)
  await visit('drTroy');await d.pick(/bloodless/);await d.pick(/Thank you/)
  const xp=await ev(()=>state.xpEarned)
  assert.equal(xp,before+45)
  await restart()
  assert(await ev(()=>state.hp===state.maxHP&&state.story.murderClues.autopsy))
  await visit('drTroy')
  assert.doesNotMatch(await ev(()=>pane.innerText),/bloodless|patch me up/)
  await d.pick(/Take care/)
  assert.equal(await ev(()=>state.xpEarned),xp)
  pass('Chart and treatment, durable autopsy and no second payment')
  await stage(level,[11079,3840])
  await visit('vault8Computer');await d.pick(/2272/);await d.pick(/Disconnect/)
  await restart()
  assert(await ev(()=>state.story.ardenVaultLogRead&&!state.story.vault8ComputerHacked))
  assert.equal(await ev(()=>state.xpEarned),xp+50)
  await visit('vault8Computer');await d.pick(/2272/);await d.pick(/Disconnect/)
  assert.equal(await ev(()=>state.xpEarned),xp+50)
  pass('Archive 2272 persists and pays once without live authority')
},'frontier.html?m01=1')
