// Revision 15 continuity checks. Run without private assets or a browser:
// node --test servants/mapper/test_story_bible.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {fixture} from './civic_driver.mjs'
import {pressure} from './frontier/gecko/pressure.mjs'
import {glasshouse} from './frontier/workarounds.mjs'
import {household} from './frontier/modoc/household.mjs'
import {leavesCity} from './frontier/bond.mjs'
import {reconcileHandoff,redeemInspection} from './frontier/continuity.mjs'
import {responses} from './frontier/clearance.mjs'
import {newRoad} from './frontier/records.mjs'
import {outage} from './frontier/almanac.mjs'

const root={format:'servants.project',tokens:{cylinder:'Cylinder'},quests:{'early-grave':{title:'Fitch'}},dialogues:{},maps:[{id:'scales',actors:[]}]}
pressure(root)
household(root)
const heard={martaHeardTape:true,pellHeardTape:true,kessHeardTape:true}
function depart(story={},state={}){
  const d=fixture(root,{here:'scales',story:{...heard,...story}})
  d.r=newRoad(42)
  Object.assign(d.s,state)
  // Use the departure transaction with its own road and no district callback.
  leavesCity({...d.session,applied:undefined},d.r)
  return d
}
test('Act I and companion rules · the three tape listeners must be alive and willing at departure',()=>{
  assert(depart().r.events.delegation)
  for(const key of Object.keys(heard))assert(!depart({[key]:false}).r.events.delegation)
  for(const id of ['cook','walker21','fitter']){
    assert(!depart({},{npcCombat:{['processingGate:'+id]:{dead:true}}}).r.events.delegation)
  }
  for(const story of [{chiefServant:true},{dornResolved:'soldJora'},{soldHands:true}]){
    const {r}=depart(story)
    assert(!r.events.delegation&&!r.events['aid-city'])
  }
  assert(!depart({},{companion:{id:'kess',dead:true}}).r.events.delegation)
})
test('Later betrayal removes the watch without revoking an unrelated escort or a completed order',()=>{
  for(const source of [{},{releaseCount:2},{'hand-1':'free'}]){
    const {s,r}=depart()
    const app={active:{road:r},live:{state:s,location:'outerCourtyard',engaged:()=>false},free:()=>true}
    Object.assign(r.events,source,{survey:true})
    r.orders.stacks='evacuated'
    const offered=()=>responses(app,'outer').map(x=>x.act)
    assert(offered().includes('stand'))
    s.story.dornResolved='soldJora'
    assert(!offered().includes('stand'))
    assert.equal(offered().includes('crew'),Object.keys(source).length>0)
    assert.equal(r.orders.stacks,'evacuated')
  }
})
test('Act III · either delivery grants one credential, with separate fees and no repeated sale',()=>{
  for(const first of ['gecko','modoc']){
    const d=fixture(root,{here:'scales',story:heard,caps:0})
    Object.assign(d.v.flags,{'g-letter':true,'g-title':'empty','g-reactor':'scram','m-dawn':true})
    Object.assign(d.r.events,{delegation:true,'aid-city':true,cass:true})
    const orders=[['g-line','Hand over',600],['m-red','Sell their',240]]
    if(first==='modoc')orders.reverse()
    for(const [id,label,cost] of orders){
      const before=d.s.caps
      d.select(id,label)
      assert.equal(d.s.caps,before+cost)
      assert.equal(d.v.tokens.writ,1)
      assert(d.s.story.brokerWrit&&d.s.story.soldHands&&d.r.events.trafficker)
      assert(!d.r.events.cass&&!d.r.events.delegation&&!d.r.events['aid-city'])
      assert(!d.offered(id,label))
    }
  }
})
test('Older saves · restore missing evidence without repeating a transaction or granting credit for housing alone',()=>{
  const {r,s,v}=depart()
  v.flags['g-title']='empty'
  reconcileHandoff(r,s,v)
  assert(!s.story.brokerWrit&&!v.tokens.writ)
  const caps=s.caps
  v.flags['g-leased']='sold'
  reconcileHandoff(r,s,v)
  const once=structuredClone({r,s,v})
  reconcileHandoff(r,s,v)
  assert.deepEqual({r,s,v},once)
  assert.equal(s.caps,caps)
  assert(s.story.brokerWrit&&!r.events.delegation)
  assert.equal(v.tokens.writ,1)
})
test('Act I · Crate 409 survives handoff without opening Vault 26 or revealing Broken Hills',()=>{
  const {s,r,v}=depart({waterChipsFound:true})
  assert(r.events.relic)
  delete r.events.relic
  reconcileHandoff(r,s,v)
  assert(r.events.relic)
  assert(!r.known.vault&&!r.known.hills)
  assert(!depart().r.events.relic)
  assert(!redeemInspection(r,s,'city'))
  assert(!redeemInspection(r,s,'vault'))
  r.at='vault'
  assert(!redeemInspection(r,s,'vault'))
  s.bag.waterChipRelic=1
  assert(redeemInspection(r,s,'vault'))
  reconcileHandoff(r,s,v)
  assert(!redeemInspection(r,s,'vault'))
  assert.equal(s.bag.waterChipRelic,1)
})
test('Road book · the vote stays fixed while all four outages buy at most twelve days',()=>{
  for(const [act1Outcome,base] of [['scandal',55],['charter',60]]){
    const {s,r}=depart({act1Outcome})
    for(const key of ['gecko','klamath','den','uplink','gecko'])outage(r,s.clockMin,key)
    assert.equal(r.base,base)
    assert.equal(r.deadline,base+12)
  }
})

test('Gecko · both bypasses require Dottie and permanently sacrifice the survey head',()=>{
  const local=structuredClone(root)
  local.dialogues['g-shift']={nodes:{night:{choices:[]}}}
  glasshouse(local.dialogues)
  for(const [skill,threshold,label] of [['science',80,'Cross-feed'],['energyWeapons',56,'Jump the leads']]){
    for(const score of [threshold-1,threshold]){
      const d=fixture(local,{here:'scales',skills:{[skill]:score},bag:{smallCell:6}})
      Object.assign(d.v.flags,{'work-gecko':true,'g-glass':true})
      assert(!d.offered('g-emergency',label))
      d.v.flags['g-traced']=true
      assert.equal(d.offered('g-emergency',label),score===threshold)
      if(score<threshold)continue
      d.select('g-emergency',label)
      assert.equal(d.s.story.gecko_reactor_outcome,'bypass')
      assert(d.s.story.tap1_fried)
      assert.equal(d.v.tokens['map-one'],1)
      assert.equal(d.r.deadline,60)
      assert(!d.offered('g-brass','Send occupied'))
      assert.equal(d.s.hp,skill==='science'?50:41)
      assert.equal(d.s.bag.smallCell||0,skill==='science'?6:0)
    }
  }
})
