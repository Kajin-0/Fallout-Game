import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {apply,entry,matches} from './ledger.mjs'
import {origins,outcomes,newRoad} from './frontier/records.mjs'
import {rulings,leavesCity,appealEffect} from './frontier/bond.mjs'
import {compose} from './frontier/world.mjs'
import {checkCalendar} from './frontier/almanac.mjs'
import {roadFacts,consequences} from './frontier/stops.mjs'
import {claims} from './frontier/pursuit.mjs'
import {status} from './frontier/roads.mjs'
const reg=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json','utf8')))
const root=compose(X.decode(readFileSync(new URL('dry-wells.json',import.meta.url),'utf8'),reg),reg)
assert.deepEqual(X.audit(root,reg).errors,[])
assert.deepEqual(Object.keys(rulings),outcomes)
const cases=new Set()
function fixture(id,origin,dead,method,intellect=7,waiting=false){
  const r=newRoad(380)
  const v={deaths:{},flags:{},tokens:{},rewards:{},journal:{},standing:{},minute:4110,here:id==='indentured'?'chain':'scales'}
  const story={origin,act1Outcome:id,chiefServant:id==='chiefServant',conduitOpened:true,
    kessHeardTape:true,martaHeardTape:true,pellHeardTape:true}
  const s={story,npcCombat:dead?{'processingGate:fitter':{dead:true},'vcCouncilChamber:chamberCorvus':{dead:true}}:{},
    companion:{id:'bex',hp:dead?0:10,dead,waitingZone:waiting?'vcCistern':null},clockMin:v.minute,caps:84,xp:0,hp:60,bag:{shovel:1,tunnelMap:1},hands:[null,null]}
  const api={state:s,stat:k=>k==='intelligence'?intellect:7,skill:()=>50,note(){},warn(){},xp:n=>s.xp+=n,item:k=>k,
    hurt:n=>s.hp-=n,time:n=>{v.minute+=n;s.clockMin+=n}}
  const f={api,root,visit:v,applied:e=>appealEffect({active:{road:r}},f,e)}
  leavesCity(f,r)
  if(id==='indentured'){
    assert.equal(r.filed,undefined)
    assert.equal(!!v.flags['hand-pin'],!dead&&!waiting)
    assert.equal(!!v.flags['hand-hiss'],!dead)
    const action=Object.values(root.dialogues).flatMap(d=>d.nodes.start.choices)
      .find(c=>c.apply?.set?.['chain-method']===method)
    assert(action&&matches(f,action.when))
    assert(apply(f,action.apply)&&!apply(f,action.apply))
    assert.equal(!!s.bag.shovel,method!=='timber')
    assert.equal(s.hp,method==='blind'?55:60)
    assert.equal(v.journal['work-detail'].ending,method)
    assert(!r.events['aid-city'])
    api.time(6)
    v.here='scales'
    leavesCity(f,r)
    assert(!v.tokens.chain)
    assert.equal(r.events.releaseCount,['timber','pin','mist'].includes(method)?3:0)
  }
  assert.equal(r.events.sponsor,rulings[id][0])
  assert.equal(s.bag.tunnelMap,1)
  assert.equal(r.filed,v.minute)
  assert.equal(v.tokens.cylinder,1)
  assert.equal(s.caps,id==='ncr'?102:84)
  assert.equal(!!r.events.delegation,!dead&&id!=='chiefServant')
  assert.equal(r.deadline,id==='scandal'?55:60)
  if(dead)assert.equal(status(s,r),'Wanted')
  const old=structuredClone({v,r,s})
  leavesCity(f,r)
  assert.deepEqual({v,r,s},old)
  checkCalendar(r,s)
  cases.add([id,origin,dead,method,intellect,waiting].join('-'))
  return {r,f,v,s}
}
for(const origin of origins)for(const id of outcomes)for(const dead of [false,true]){
  for(const method of id!=='indentured'?['free']:dead?['trade','blind','idle','timber']:['trade','blind','idle','timber','pin','mist']){
    const {f,v,r}=fixture(id,origin,dead,method)
    const loss=X.page(root,'scales').actors.find(a=>a.id==='fitch').onDeath
    assert(apply(f,loss))
    assert.equal(r.events.fitch,'dead')
    assert.equal(v.journal['early-grave'].ending,'dead')
    const item=root.dialogues['early-copy'].nodes.start.choices.find(c=>c.apply?.once==='certificate')
    assert(matches(f,item.when))
    assert(apply(f,item.apply)&&!apply(f,item.apply))
    assert.equal(v.tokens.carbon,1)
  }
}
fixture('indentured','raided',false,'timber',7,true)
for(const score of [2,3,4,5,6,9]){
  const {f}=fixture('charter','unverified',false,'free',score)
  const d=root.dialogues.fitch
  const available=d.nodes[entry(f,d)].choices.filter(c=>matches(f,c.when)).map(c=>c.label).join(' ')
  assert.equal(available.includes('Come back then'),score<4)
  assert.equal(available.includes('dead twice'),score>=6)
}
console.log('PASS',cases.size,'ruling, survival, worker and intelligence cases. Single crossing and certificate fallback.')
const courier=X.page(root,'trail-courier')
const scene=W.compile(courier,reg)
assert.deepEqual(Object.keys(claims),outcomes)
let walked=0
for(const id of outcomes)for(const pick of [0,1]){
  const {r,f,s,v}=fixture(id,'voluntary',false,'timber',8)
  const alive=f.root.dialogues['early-copy'].nodes.start.choices.find(c=>c.apply?.set?.['fitch-left']==='lift')
  assert(!matches(f,alive.when))
  s.sneak=true
  assert(matches(f,alive.when))
  assert(apply(f,alive.apply))
  assert(!matches(f,alive.when))
  assert.equal(v.tokens.carbon,1)
  s.sneak=false
  const app={active:{road:r},checkpoint(){}}
  v.here=courier.id
  roadFacts(app,f)
  const attendees=courier.actors.filter(a=>matches(f,a.when))
  assert.equal(attendees.length,id==='reformist'?3:2)
  const speakers=attendees.filter(a=>a.dialogue==='tail')
  assert.equal(speakers.length,1)
  for(const start of courier.trailEnds){
    const p=W.hex(courier,...start)
    const goal=scene.at(speakers[0])
    const occupied=W.occupancy(scene,attendees)
    assert(goal.near.some(cell=>!occupied.has(cell)&&W.route(scene.at(p),cell,{occupied})&&
      !scene.trace(cell,goal,'interact')),id)
    walked++
  }
  const d=root.dialogues.tail
  assert.equal(entry(f,d),id.toLowerCase())
  const answer=d.nodes[entry(f,d)].choices[pick]
  if(id==='citizenExam'&&!pick){
    assert(!matches(f,answer.when))
    const original=f.api.stat
    f.api.stat=k=>k==='perception'?8:original(k)
  }
  assert(matches(f,answer.when),id)
  f.applied=e=>consequences(app,f,e)
  const time=s.clockMin,caps=s.caps
  assert(apply(f,answer.apply)&&!apply(f,answer.apply))
  assert.equal(s.clockMin,time+(answer.apply.minutes||0))
  assert.equal(s.caps,caps+(answer.apply.caps||0))
  assert.equal(r.events.tailResult,pick?'pass':'scout')
  assert(r.events[pick?'road-cleared':'scout'])
  assert.equal(entry(f,d),'settled')
}
console.log('PASS',walked,'ruling × reply × approach cases. Active identity, matching credentials, time, cash, no second pass.')
for(const node of ['start','reach','wrong'])for(const stampFirst of [true,false]){
  const {v,f,s}=fixture('charter','unverified',false,'free',node==='start'?3:7)
  const take=root.dialogues.fitch.nodes[node].choices.find(c=>c.apply?.once==='hearing')
  const imprint=root.dialogues['early-copy'].nodes.start.choices.find(c=>c.apply?.once==='certificate')
  assert(take&&matches(f,take.when))
  const before=s.xp
  for(const c of stampFirst?[imprint,take]:[take,imprint]){
    assert(matches(f,c.when)&&apply(f,c.apply))
    assert.equal(v.tokens.carbon,1)
    assert(!apply(f,c.apply))
  }
  assert.equal(s.xp-before,54)
  assert(!matches(f,imprint.when))
}
for(const bad of [{issue:'no-such-document',once:'tag'},{issue:'carbon'},{issue:'carbon',tokens:{carbon:1},once:'tag'}]){
  const copy=structuredClone(root)
  copy.dialogues['early-copy'].nodes.start.choices[0].apply=bad
  assert.throws(()=>X.validate(copy,reg),/issue|unique claim/)
}
console.log('PASS talk, bolt and table tip before or after imprint, one document and at most one of each award')
for(const paid of [false,true])for(const slip of [false,true]){
  const {r,f,s,v}=fixture('ncr','outsideBorn',false,'free',6)
  const d=root.dialogues.fitch
  const depart=slip?root.dialogues.gallery.nodes.start.choices.find(c=>c.apply?.once==='hearing'):
    d.nodes.wrong.choices.find(c=>c.next==='out')
  assert(apply(f,depart.apply))
  assert.equal(v.tokens.carbon||0,slip?0:1)
  assert.equal(entry(f,d),'later')
  assert(apply(f,{set:{'g-letter':true}}))
  assert.equal(entry(f,d),slip?'pocket':'coffee')
  const depose=d.nodes.stack.choices.find(x=>x.next==='depose')
  assert(!matches(f,depose.when))
  for(const key of ['inhalation','rail']){
    const c=d.nodes.stack.choices.find(x=>x.next===key)
    if(key==='rail'){
      assert(!matches(f,c.when))
      // An untouched desk needs two originals. The signed carbon
      // counts as the first death when the examiner handed it over.
      assert.equal(matches(f,depose.when),!slip)
      assert.equal(!!s.story.fitchContradictions,!slip)
      apply(f,{set:{'r-bell':'hand'}})
    }
    assert(matches(f,c.when))
    const take=d.nodes[key].choices[0]
    assert(apply(f,take.apply)&&!apply(f,take.apply))
    assert(!matches(f,c.when))
  }
  assert(matches(f,depose.when))
  assert.equal(s.story.fitchContradictions,true)
  const cash=s.caps
  const grant=(paid?d.nodes.stack:d.nodes.depose).choices.find(c=>c.apply?.once==='last-run')
  assert(matches(f,grant.when)&&apply(f,grant.apply)&&!apply(f,grant.apply))
  assert.equal(s.caps,cash-(paid?20:0))
  assert.equal(entry(f,d),'through')
  assert.equal(s.story.fitchWitness,!paid)
  v.deaths.fitch=true
  apply(f,X.page(root,'scales').actors.find(a=>a.id==='fitch').onDeath)
  assert(!s.story.fitchWitness&&s.story.fitchContradictions)
}
console.log('PASS Signed originals require completed work, payment or deposition once, testimony requires a living witness.')
