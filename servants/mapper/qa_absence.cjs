'use strict'
// Matched histories. Stage only the events in the left column and a death
// in the combat ledger. Read the journal, offers and actual epilogue.
const {boot}=require('./checks.cjs')
const {north,entry}=require('./north_driver.cjs')
const fs=require('node:fs')
const cases=[
  ['cook','processingGate',{raidLedgerDelivered:true,sealDelivered:true},'Tessa read the names'],
  ['tessaStacks','stacksTenements',{raidLedgerDelivered:true},'Tessa’s place by the fire'],
  ['tunnelRunner','maintenanceTunnels',{manifoldStatus:'mapped'},'Without Trix'],
  ['vexStacks','stacksTenements',{manifoldStatus:'sabotaged'},'put out the lamps for Vex'],
  ['walker21','processingGate',{manifoldStatus:'sabotaged'},'waited for Roxy’s whistle','Bell Blackout'],
  ['fitter','processingGate',{manifoldStatus:'mapped'},'runners scattered','Maintenance Escape'],
  ['joraStacks','stacksTenements',{joraFreed:true},'scratched out VOLUNTARY','NCR Bid'],
  ['followersMedic','outerCourtyard',{chemDilemma:'delivered'},'read the dosage marks'],
  ['permitClerk','vcDowntown',{chemDilemma:'blackmailed'},'key to the drug store','Reformist Bid'],
  ['proconsulExam','vcCouncil',{citizenshipPassed:true},'buried Mercer'],
  ['drTroy','vcVault8',{vault8ImplantDone:true},'Troy’s pulse stopped'],
  ['curtisBar','vcSpittoon',{metCass:true},'nobody left to make change'],
  ['cassVisitor','vcSpittoon',{metCass:true},'bottle down by the door'],
  ['chamberCorvus','vcCouncilChamber',{murderOutcome:'blackmailed'},'two keys and an empty','Reformist Bid'],
  ['deputyRook','vcDowntown',{rookBriefed:true},null,'NCR Bid'],
  ['councilorMarsh','vcCouncil',{},null,'Reformist Bid'],
  ['auctionClerk','vcCouncilChamber',{},'Blood on the Council Floor','Reformist Bid'],
  ['courtyardTrader','outerCourtyard',{},null,'Reformist Bid'],
  ['fieldClerk','outerCourtyard',{},null,'Reformist Bid'],
  ['clerk','processingGate',{},'My number is still on the block'],
  ['tomaStacks','stacksTenements',{metToma:true,tomaSaved:true},'He died in the Stacks'],
  ['stServant2','stacksTenements',{districtLife:{version:1,acts:{pillow:1},meetings:{},outcomes:{bed:'wringer'}}},'bedding went back']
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
    press(blood?/Flee Vault City/:/Estate Charter/)
    let text=log+pane.textContent
    for(let j=0;j<2;j++){press(/Next Slide/);text+=pane.textContent}
    return {offers,text,ending:state.story.act1Outcome}
  },{id,zone,history,lost,start})
  const tested=[]
  for(const row of cases){
    const [id,,,word,bid]=row
    const a=await read(row,false),b=await read(row,true)
    if(bid)assert(a.offers.includes(bid)&&!b.offers.includes(bid),id+' '+bid)
    if(word)assert(!a.text.includes(word)&&b.text.includes(word),id+' '+word)
    assert.equal(a.ending,'charter')
    assert.equal(b.ending,['auctionClerk','chamberCorvus'].includes(id)?'outlaw':'charter')
    if(id==='joraStacks')await n.show('missing-witness')
    tested.push({id,word,bid})
  }
  fs.writeFileSync(ctx.file('losses.json'),JSON.stringify(tested,null,2))
  pass('Paired losses through restore, log, Auction and epilogue',tested.length)
},entry)
