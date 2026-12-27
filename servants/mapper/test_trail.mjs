import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as X from './project.mjs'
import * as W from './world.mjs'
import {compose} from './frontier/world.mjs'
import {newRoad} from './frontier/records.mjs'
import {docket,DAY,sync} from './frontier/almanac.mjs'
import {quote} from './frontier/roads.mjs'
import {deal} from './frontier/deck.mjs'
import {upgradeStops} from './frontier/shoulders.mjs'
import {biomes} from './frontier/wilds.mjs'
import {apply,matches} from './ledger.mjs'
const reg=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json','utf8')))
const dry=X.decode(readFileSync(new URL('dry-wells.json',import.meta.url),'utf8'),reg)
const root=compose(dry,reg)
const {errors}=X.audit(root,reg)
assert.deepEqual(errors,[])
const cards=root.encounters
const seen=new Set(),reports={}
let vergeCases=0,otherCases=0
let exits=0,clear=0,exposed=0,noncombat=0
for(const c of cards){
  const m=X.page(root,c.map),scene=W.compile(m,reg)
  // The opening shipment had the same approaches, residents and routes.
  // Test every displaced start as a player and as a resident.
  if(m.banks){
    const before={...m,objects:m.objects.filter(o=>!o.verge)}
    const prior=W.compile(before,reg)
    assert(m.objects.some(o=>o.verge&&o.examine),c.id)
    assert(m.objects.filter(o=>o.proto==='camp-coals').length<=1)
    for(const cell of prior.cells){
      if(scene.at(cell))continue
      const area={actors:{}}
      const f={at:{cell:[cell.col,cell.row]},visit:{here:m.id,regions:{[m.id]:area}}}
      const check=()=>upgradeStops(f,[before],[m],reg)
      assert.equal(check(),1)
      const target=W.hex(m,...f.at.cell)
      assert(scene.at(target))
      assert(W.route(cell,prior.at(target)).length<=3)
      assert.equal(check(),0)
      area.actors.waiting={x:cell.x,y:cell.y,hp:17}
      assert.equal(check(),1)
      const q=area.actors.waiting
      assert.equal(q.hp,17)
      assert(scene.at(q)&&scene.at(q)!==scene.at(target))
      assert.equal(check(),0)
      vergeCases++
    }
    const bad=structuredClone(m)
    bad.banks[Object.keys(bad.banks)[0]]=['bogus',1.1]
    assert.throws(()=>W.validate(bad,reg),/ground blend/)
    otherCases++
  }
  const occupied=W.occupancy(scene,m.actors)
  const ends=m.trailEnds.map(point=>scene.at(W.hex(m,...point)))
  assert.notEqual(...ends)
  for(const start of ends){
    assert(start&&!occupied.has(start),m.id)
    const path=W.route(start,ends.find(k=>k!==start),{occupied})
    assert(path?.length,'No through road '+c.id)
    assert(path.every(k=>!occupied.has(k)),c.id)
    assert(m.objects.filter(o=>o.action?.regional).some(o=>W.approach(scene,o,start,occupied)))
    exits++
    for(const a of m.actors||[]){
      const d=Math.hypot(a.x-start.x,(a.y-start.y)*1.32)/84
      if(a.ai==='hostile'){
        assert(d>(a.reach??4)||scene.trace(a,start,'sight'),c.id+' immediate attack from '+a.id+' at '+d.toFixed(2))
        if(scene.trace(a,start,'shot'))clear++
        else exposed++
      }
    }
  }
  const dialogue=root.dialogues['choice-'+c.id]
  if(!dialogue)continue
  for(const option of dialogue.nodes.start.choices){
    if(!option.apply||option.fight)continue
    let minutes=0
    const api={state:{caps:600,bag:new Proxy({},{get:(bag,k)=>bag[k]??5}),hands:[null,null]},item:k=>k,
      xp(){},time(n){minutes+=n},warn(){},note(){},hurt(){},skill:()=>100,stat:()=>10}
    const visit={flags:{'road-chip':true,'road-authority':true},standing:{},tokens:{},rewards:{}}
    const session={visit,root,api,alarm(){}}
    if(!matches(session,option.when))continue
    assert(apply(session,option.apply))
    const cash=api.state.caps
    assert(!apply(session,option.apply))
    assert.equal(api.state.caps,cash)
    assert.equal(minutes,option.apply.minutes||0)
    noncombat++
  }
}
if(reg.has('tied-track')){
  assert(vergeCases>0)
  assert.equal(otherCases,cards.length)
  console.log('PASS',vergeCases,'pre-verge addresses, reserved neighbor and player relocation,',otherCases,'invalid blend rejections')
}
assert.deepEqual(new Set(cards.map(c=>c.land)),new Set(Object.keys(biomes)))
assert(clear>0&&exposed>0,'Expected both covered and exposed starts')
console.log('PASS',cards.length,'stories,',Object.keys(biomes).length,'terrain families,',exits,'occupied escape paths,',noncombat,'noncombat choices with rejected repeats.',clear,'occluded and',exposed,'open lanes to hostiles.')
let quiet=0,multiple=0,legs=0
for(let i=0;i<384;i++){
  for(const [origin,to] of [['city','gecko'],['city','wells'],['city','modoc'],['wells','modoc'],['modoc','redding']]){
    const s={clockMin:345+i*37,story:{act1Outcome:i%4===0?'bell':'mainframe'},sneak:i%15===0}
    const r=newRoad(i)
    docket(r,s)
    r.at=origin;s.clockMin+=(i%62)*DAY
    sync(r,s.clockMin)
    const t={...quote(root.routes,r,s,to,i%3?'foot':'freight'),id:i+1}
    const list=deal(cards,t,r,s)
    legs++
    assert.deepEqual(list,deal(cards,t,structuredClone(r),s))
    if(!list.length)quiet++
    if(list.length===2){
      assert(list[0].reason&&list[0].due<list[1].due&&list[0].id!==list[1].id)
      multiple++
    }
    for(const c of list){
      r.events['passed-'+c.id]=true
      seen.add(c.id)
      reports[c.id]=(reports[c.id]||0)+1
    }
    const again=deal(cards,t,r,s)
    assert(!list.some(q=>again.some(v=>q.id===v.id)),'Retired scene offered twice')
  }
}
assert(quiet>0&&multiple>0)
const booked=cards.filter(c=>!c.cross)
assert.equal(booked.length,21)
assert.deepEqual(seen,new Set(booked.map(c=>c.id)))
console.log('PASS',legs,'priced legs,',quiet,'empty,',multiple,'two stops, deterministic draws and retirement',reports)
