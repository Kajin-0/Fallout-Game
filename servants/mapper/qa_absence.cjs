'use strict'
// Matched histories. Stage only the events in the left column and a death
// in the combat ledger. Read the journal and offers, then verify the playable city-only result.
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
const fs=require('node:fs')
const cases=[
  ['cook','processingGate',{raidLedgerDelivered:true,sealDelivered:true}],
  ['tessaStacks','stacksTenements',{raidLedgerDelivered:true}],
  ['tunnelRunner','maintenanceTunnels',{manifoldStatus:'mapped'}],
  ['vexStacks','stacksTenements',{manifoldStatus:'sabotaged'}],
  ['walker21','processingGate',{manifoldStatus:'sabotaged'},'Bell Blackout'],
  ['fitter','processingGate',{manifoldStatus:'mapped'},'Maintenance Escape'],
  ['joraStacks','stacksTenements',{joraFreed:true},'NCR Bid'],
  ['followersMedic','outerCourtyard',{chemDilemma:'delivered'}],
  ['permitClerk','vcDowntown',{chemDilemma:'blackmailed'},'Reformist Bid'],
  ['proconsulExam','vcCouncil',{citizenshipPassed:true}],
  ['drTroy','vcVault8',{vault8ImplantDone:true}],
  ['curtisBar','vcSpittoon',{metCass:true}],
  ['cassVisitor','vcSpittoon',{metCass:true}],
  ['chamberCorvus','vcCouncilChamber',{murderOutcome:'blackmailed'},'Reformist Bid'],
  ['deputyRook','vcDowntown',{rookBriefed:true},'NCR Bid'],
  ['councilorMarsh','vcCouncil',{},'Reformist Bid'],
  ['auctionClerk','vcCouncilChamber',{},'Reformist Bid'],
  ['courtyardTrader','outerCourtyard',{},'Reformist Bid'],
  ['fieldClerk','outerCourtyard',{},'Reformist Bid'],
  ['clerk','processingGate',{}],
  ['tomaStacks','stacksTenements',{metToma:true,tomaSaved:true}],
  ['stServant2','stacksTenements',{districtLife:{version:1,acts:{pillow:1},meetings:{},outcomes:{bed:'wringer'}}}]
]
boot(async ctx=>{
  const {assert,pass}=ctx,n=north(ctx),d=await n.desk()
  await d.pick(/^Take /);await d.still()
  const start=await d.ev(()=>JSON.stringify({story:state.story,bag:state.bag}))
  const read=async([id,zone,history],lost)=>d.ev(({id,zone,history,lost,start})=>{
    hide()
    const {story,bag}=JSON.parse(start)
    Object.assign(story,history,{day:3,day3Summoned:true,downtownCleared:true,origin:'raided',patronCharterFound:true})
    Object.assign(state,{story,bag,clockMin:4000,npcCombat:{},xpEarned:0})
    if(ACTIVE_ZONE_ID!=='vcCouncilChamber')travelToZone('vcCouncilChamber',[940,530],true)
    const a=getNpcCombatant(id,zone)
    if(!a)throw Error('Missing actor '+id)
    if(lost){
      Object.assign(a,{dead:true,hp:0})
      syncSharedPersona2274(a)
      if(!saveSlot21(3)||!loadSlot21(3)||!isNpcDead(id,zone))throw Error('Restore '+id)
    }
    openPipBoy21('status')
    const log=pane.textContent
    hide()
    const press=pattern=>{
      const b=[...pane.querySelectorAll('.choices button')].find(b=>pattern.test(b.textContent))
      if(!b)throw Error(id+' lacks '+pattern+' in '+pane.textContent.slice(-280))
      b.click()
    }
    runZoneAction('vcCouncilChamber','auctionLectern')
    const blood=lost&&['auctionClerk','chamberCorvus'].includes(id)
    if(!blood)press(/Step forward/)
    const offers=pane.querySelector('.choices').textContent
    // Isolate the standalone city. qa_auction exercises the installed road.
    const exit=window.frontierExit
    try{
      window.frontierExit=null
      press(blood?/Flee Vault City/:/Estate Charter/)
      if(modal.open||!state.story.act1Outcome)throw Error('Blocked after '+id)
      const earned=state.xpEarned
      runZoneAction('vcCouncilChamber','auctionLectern')
      if(modal.open||state.xpEarned!==earned)throw Error('Repeated verdict for '+id)
      return {offers,log,dead:isNpcDead(id,zone),earned,ending:state.story.act1Outcome}
    }finally{window.frontierExit=exit}
  },{id,zone,history,lost,start})
  const tested=[]
  for(const row of cases){
    const [id,,,bid]=row
    const a=await read(row,false),b=await read(row,true)
    if(bid)assert(a.offers.includes(bid)&&!b.offers.includes(bid),id+' '+bid)
    assert(!a.dead&&b.dead,id+' death carried through ruling')
    assert(a.earned>=250&&b.earned>=250)
    if(id==='clerk')assert(!a.log.includes('The clerk is dead')&&b.log.includes('The clerk is dead'))
    assert.equal(a.ending,'charter')
    assert.equal(b.ending,['auctionClerk','chamberCorvus'].includes(id)?'outlaw':'charter')
    if(id==='joraStacks')await n.show('missing-witness')
    tested.push({id,bid})
  }
  fs.writeFileSync(ctx.file('losses.json'),JSON.stringify(tested,null,2))
  pass('Paired losses through restore, log, Auction and standalone play',tested.length)
},entry)
