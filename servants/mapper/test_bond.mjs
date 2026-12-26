import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {apply,entry,matches} from './ledger.mjs'
import {origins,outcomes,newRoad} from './frontier/records.mjs'
import {rulings,leavesCity,appealEffect} from './frontier/bond.mjs'
import {compose} from './frontier/world.mjs'
import {checkCalendar} from './frontier/almanac.mjs'
import {status} from './frontier/roads.mjs'
const reg=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json','utf8')))
const root=compose(X.decode(readFileSync(new URL('dry-wells.json',import.meta.url),'utf8'),reg),reg)
assert.deepEqual(X.audit(root,reg).errors,[])
assert.deepEqual(Object.keys(rulings),outcomes)
const cases=new Set()
function fixture(id,origin,dead,method,intellect=7,waiting=false){
  const r=newRoad(380)
  const v={flags:{},tokens:{},rewards:{},journal:{},standing:{},minute:4110,here:id==='indentured'?'chain':'scales'}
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
    api.time(6)
    v.here='scales'
    leavesCity(f,r)
    assert(!v.tokens.chain)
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
    const item=root.dialogues['early-copy'].nodes.start.choices[0]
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
