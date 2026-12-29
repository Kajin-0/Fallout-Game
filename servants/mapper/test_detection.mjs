import test from 'node:test'
import assert from 'node:assert/strict'
import {bestTracker,notice,reserve,spottingXP,validNotice} from './frontier/detection.mjs'
import {deal} from './frontier/deck.mjs'
import {inspectStops} from './frontier/stops.mjs'
import {newRoad} from './frontier/records.mjs'

// Independent expectations from the CE check. Last success and XP at all
// 100 possible inclusive draws, including equality, negative and capped cases.
test('notice boundaries, equipment before cap and difficulty after cap',()=>{
  for(const [skill,sensor,tile,last,xp] of [
    [0,false,0,0,0],[1,false,0,0,0],[2,false,0,1,98],[15,false,0,14,85],
    [36,false,0,35,64],[40,false,0,39,60],[70,false,0,69,30],[95,false,0,94,5],
    [200,false,0,94,5],[50,true,0,69,30],[90,true,-20,74,25],[160,false,-70,24,75],
    [10,true,-70,0,0],[95,false,10,100,0]
  ])for(let roll=1;roll<=100;roll++){
    const result=notice(skill,roll,{sensor,tile})
    assert.equal(result.detected,roll<=last)
    assert.equal(result.xp,roll<=last?xp:0)
  }
  const a={skill:99,skills:{outdoorsman:63}}
  assert.equal(bestTracker({companion:a},15),63)
  for(const patch of [{dead:true},{waitingZone:'city'},{hidden:true},{skills:{}}])
    assert.equal(bestTracker({companion:{...a,...patch}},15),15)
})

const root={encounters:['inspection','poster','courier'].map(id=>({id,kinds:['ridge'],weight:1,danger:true}))}
const t={id:1,from:'city',to:'gecko',mode:'foot',minutes:1200,kind:'ridge',risk:100}
test('a dispatched consequence is different from an ordinary table entry',()=>{
  for(const [event,id] of [['audit','inspection'],['report','courier'],['rider','courier']]){
    const r=newRoad(314)
    r.events[event]=true
    const calls=deal(root.encounters,{...t,mode:'freight'},r,{sneak:true,story:{}},140)
    assert.equal(calls[0].id,id)
    assert.equal(calls[0].detection.kind,'dispatch')
    assert(!calls[0].bypass)
    assert.equal(calls.length,2)
    assert.equal(calls[1].detection.kind,'roll')
    assert.notEqual(calls[1].id,id)
    assert.equal(spottingXP({...calls[0],state:'warned'}),0)
  }
  const duty=reserve({state:'warned',id:'ambush',reason:false},'1/mile/420',0,true)
  assert(duty.bypass)
  assert.equal(spottingXP(duty),0)
})
test('booking, reload, refusal and partial saves',()=>{
  const r=newRoad(227612)
  r.serial=1
  const c=reserve({id:'inspection',state:'ahead',reason:false,east:true,due:31},'227612/leg/1',95)
  r.trip={...t,calls:[c],done:0}
  const check=()=>inspectStops(root,{road:structuredClone(r)})
  check()
  assert.equal(spottingXP(c),0)
  assert(c.bypass)
  for(const patch of [{paid:true},{skill:96},{roll:0},{stamp:'3/leg/1'},{kind:'dispatch'}]){
    const bad={...c,detection:{...c.detection,...patch}}
    assert(!validNotice(r,bad))
  }
  assert(!validNotice(r,{...c,detection:null}))
  assert(!validNotice(r,{...c,bypass:false}))
  c.state='warned';r.trip.done=c.due
  assert.equal(spottingXP(c),5)
  assert.equal(spottingXP(structuredClone(c)),0)
  check()
  c.state='past';check()
  delete c.detection
  check()
  assert.equal(spottingXP(c),0)
})

test('missed contact cannot be circled, declined, advanced or redirected',async()=>{
  const {readTrail,takeTrail,tripController}=await import('./frontier/stops.mjs')
  const {advance}=await import('./frontier/roads.mjs')
  const {halt}=await import('./frontier/explore.mjs')
  const r=newRoad(21),s={clockMin:720}
  const c=reserve({id:'inspection',state:'warned',reason:false,east:true,due:42},'21/mile/420',1)
  r.trip={...t,walk:{},calls:[c],done:c.due}
  const ctrl=tripController({active:{road:r},live:{state:s},root})
  const before=structuredClone(r)
  const tick=n=>s.clockMin+=n
  assert.equal(advance(r,s,100,tick),0)
  assert.throws(()=>halt({},r))
  assert.equal(readTrail(r,175),null)
  for(const how of ['blind','circle'])assert.throws(()=>takeTrail(r,s,175,how,tick))
  assert.throws(()=>ctrl.leaveEdge(c))
  assert.throws(()=>ctrl.leaveEdge({...c,bypass:true}))
  assert(!ctrl.advisory(c).match(/enterStop|passStop|takeFlank|falseTrail|inspection/))
  assert.equal(s.clockMin,720)
  assert.deepEqual(r,before)
})

test('a second pending interception cannot be retired as an ordinary decline',()=>{
  const r=newRoad(141)
  r.events.rider=true
  for(const id of ['inspection','poster']){
    r.events.audit=id==='inspection'
    r.events.wanted=id==='poster'
    const deck=root.encounters.filter(c=>[id,'courier'].includes(c.id))
    const calls=deal(deck,t,r,{story:{}},120)
    assert.deepEqual(calls.map(c=>c.id),['courier',id])
    assert(calls.every(c=>!c.bypass&&c.detection.kind==='dispatch'))
  }
  r.events.rider=false
  assert.equal(deal(root.encounters,t,r,{story:{}},0)[0].id,'poster')
})
