// Isolate the installed script's menus from art and travel. Keep the
// predicates AND the calls on the real buttons under test. qa_auction
// follows the resulting verdicts into the playable field.
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {test} from 'node:test'
import assert from 'node:assert/strict'

const source=readFileSync(new URL('../data/dialogs.js',import.meta.url),'utf8')
function section(from,to){
  const start=source.indexOf(from),end=source.indexOf(to,start)
  assert(start>=0&&end>start,from)
  return source.slice(start,end)
}
const scripts=[
  section('function willingWitness(', 'function stillInCell('),
  section('function isMarshDisgusted(', 'const gallery = zoneId'),
  section('function playback(id)', 'shiftTalk = function (id)'),
  section('function checkDay3Summons2274(', 'function daysLeftText(')
].join('\n')
function game(flags={},bag={},dead=[],petition={}){
  const s={day:1,solidarity:{bell:0},heat:0,...flags}
  const state={story:s,bag,clockMin:520}
  const log={heat:0,xp:0,events:[],calls:0}
  const menu=(title,name,text,buttons,extra,type,back)=>Object.assign(log,{name,text,buttons,back})
  const ctx={
    state,s,window:{startHostileEncounter(){log.fight=true}},zoneId:'vcCouncil',
    st:()=>s,inBattle:()=>!!state.combat,isLowInt:()=>!!state.low,
    isNpcDead:id=>dead.includes(id),life:{current:()=>({q:{sponsor:petition.sponsor},d:petition})},
    localTalk:(id,title,name,skin,...args)=>menu(title,name,...args),
    speakAs:(title,name,skin,...args)=>menu(title,name,...args),show:menu,
    hide(){log.buttons=[]},update(){},getNpcCombatant(){},audio:{play(){}},
    addHeat(n){log.heat+=n},resolveAct1Auction(id){log.outcome=id},
    awardXP21(n){log.xp+=n},addSolidarity(k,n){log.events.push([k,n])}
  }
  runInNewContext(scripts,ctx)
  function button(re){
    const match=log.buttons.find(([label])=>re.test(label))
    assert(match,String(re))
    return match[1]
  }
  function bids(){
    ctx.runLiveSecondAuction()
    if(log.buttons.some(([name])=>name.startsWith('Step forward')))button(/Step forward/)()
    return log.buttons.map(([label])=>label).join('|')
  }
  return {state,s,log,button,bids,...ctx}
}

test('Holding back, heat, casualties and the right to yield',()=>{
  const bid=/Reformist Bid/
  const g=game({heat:6})
  assert.match(g.bids(),bid)
  g.button(/Step back/)()
  assert(!g.log.outcome)
  assert.match(g.bids(),/Yield to/)
  g.button(/Yield to/)()
  assert.equal(g.log.outcome,'indentured')
  for(const who of ['fieldClerk','permitClerk','courtyardTrader','councilorMarsh','chamberMarsh'])
    assert.doesNotMatch(game({},{},[who]).bids(),bid)
  for(const f of [{heat:7},{marshAlienated:true},{chiefServant:true}])
    assert.doesNotMatch(game(f).bids(),bid)
  assert.doesNotMatch(game({}, {}, [], {sponsor:'withdraw'}).bids(),bid)
  assert.match(game({}, {}, [], {sponsor:'withdraw',callIt:true}).bids(),bid)
})
test('Paper, hash, computer, charge and stamp are independent',()=>{
  const empty=game({citizenshipAttempted:true,lowIntMercer:true,murderStage:1,vault8ArchiveRead:true,stampInspected:true},
    {connarLedger:1,connarHolotape:1,raidLedger:1}).bids()
  for(const [key,re] of [['patronCharterFound',/Estate Charter/],['citizenshipPassed',/Exam Hash/],
    ['vault8ComputerHacked',/query the Vault/],['stampLifted',/Forged Manumission/],
    ['chiefServant',/appointment as Chief/],['murderOutcome',/murder evidence/]]){
    assert.doesNotMatch(empty,re)
    assert.match(game({[key]:key==='murderOutcome'?'exposed':true}).bids(),re)
  }
  assert.doesNotMatch(game({vault8Access:true,phyllisCode:true,ardenVaultLogRead:true},
    {vault8Pass:1}).bids(),/query the Vault/)
  assert.match(game({},{patronCharter:1}).bids(),/Estate Charter/)
  assert.match(game({},{notarySeal:1}).bids(),/Forged Manumission/)
  assert.doesNotMatch(empty,/NCR Bid/)
})
test('Loss of a willing witness cannot erase independent records',()=>{
  const ncr=/NCR Bid/,freed={joraFreed:true},sold={...freed,dornResolved:'soldJora'}
  assert.match(game(freed).bids(),ncr)
  for(const f of [sold,{...freed,dellaLeft:true},{joraFreed:false}]){
    assert.doesNotMatch(game(f).bids(),ncr)
    for(const key of ['rookBriefed','raidLedgerCopied'])assert.match(game({...f,[key]:true}).bids(),ncr)
  }
  assert.doesNotMatch(game(freed,{},['prisonerJora']).bids(),ncr)
  assert.match(game({...freed,rookBriefed:true},{},['prisonerJora']).bids(),/depositions/)
  for(const id of ['deputyRook','chamberRook'])assert.doesNotMatch(game({...freed,rookBriefed:true},{},[id]).bids(),ncr)
  assert.doesNotMatch(game({...freed,chiefServant:true,raidLedgerCopied:true}).bids(),ncr)
})
test('Gate, Bell, chief and armed interruption',()=>{
  const hatch=/Vault the rear/,relay=/Trip the Council/
  assert.doesNotMatch(game({solidarity:{bell:1}}).bids(),relay)
  for(const f of [{solidarity:{bell:2}},{manifoldStatus:'sabotaged'},{bellRelayReported:true}])
    assert.match(game(f).bids(),relay)
  for(const manifoldStatus of ['mapped','tapped'])assert.doesNotMatch(game({manifoldStatus,bellRelayReported:true}).bids(),relay)
  for(const f of [{conduitOpened:true},{manifoldStatus:'mapped'}])assert.match(game(f).bids(),hatch)
  assert.match(game({},{tunnelMap:1}).bids(),hatch)
  assert.doesNotMatch(game({manifoldStatus:'sabotaged'},{tunnelMap:1}).bids(),hatch)
  const both={conduitOpened:true,bellRelayReported:true}
  assert.doesNotMatch(game(both,{},['fitter']).bids(),hatch)
  assert.doesNotMatch(game(both,{},['walker21']).bids(),relay)
  assert.doesNotMatch(game({...both,chiefServant:true}).bids(),/Vault the rear|Trip the Council/)
  const g=game()
  g.bids()
  g.button(/Draw your weapon/)()
  assert(g.log.fight&&!g.log.outcome&&g.log.heat===4)
  for(const id of ['auctionClerk','chamberCorvus'])assert.match(game(both,{},[id]).bids(),/Flee Vault/)
})
test('Overdue notice waits for freedom, explicit delay once, no call or verdict',()=>{
  for(const reason of ['fight','cell']){
    const g=game({day:3}),serve=g.checkDay3Summons2274
    g.state.clockMin=3959
    assert(!serve())
    g.state.clockMin++
    g.state.combat=reason==='fight'
    g.s.imprisoned=reason==='cell'
    assert(!serve())
    g.state.combat=g.s.imprisoned=false
    if(reason==='fight')g.state.clockMin=4380
    assert(serve())
    g.log.back()
    assert.equal(g.log.heat,0)
    const delay=g.button(/Finish my last/)
    delay();delay()
    assert(g.s.lotDelayed&&!g.s.plazaCalled&&!g.s.act1Outcome)
    assert.equal(g.log.heat,1)
    assert(!serve())
    assert(!game(structuredClone(g.s)).checkDay3Summons2274(true))
  }
})
test('Three listeners, one payment each and no automatic Commission evidence',()=>{
  const g=game({raidLedgerDelivered:true,conduitReported:true},{connarHolotape:1})
  for(const [i,id] of ['cook','fitter','walker21'].entries()){
    const play=g.playback(id)[0][1]
    play();play()
    assert.equal(g.playback(id).length,0)
    assert.equal(g.log.xp,40*(i+1))
  }
  assert.deepEqual(g.log.events,[['ledger',2],['gate',2],['bell',2]])
  assert.doesNotMatch(g.bids(),/NCR Bid/)
  assert.equal(game().playback('cook').length,0)
})
