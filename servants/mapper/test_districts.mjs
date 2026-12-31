import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {compose} from './frontier/world.mjs'
import {settlements} from './frontier/districts/settlements.mjs'
import {streets,checkTown} from './frontier/districts/passages.mjs'
import {shift,surveyTown,migrateLot} from './frontier/districts/doors.mjs'

// Run against the screened kit. Names are runtime IDs, not labels or
// districts inferred from size. The old expansions remain in the graph.
const base=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json')))
if(!base.has('tied-track'))throw Error('The complete regional kit is required')
const dry=X.decode(readFileSync(new URL('./dry-wells.json',import.meta.url),'utf8'),base)
const old=compose(dry,base)
const root=settlements(structuredClone(old),base)
const reg=X.registry(base,root)
const cities=[
  Object.values(streets),
  'fork minutes harp dressings heaps sort apron gallery meter return hall white'.split(' '),
  'supper porches brush pens soak acres ghost cellars barn'.split(' '),
  'downtown tables arcade sheriff heights offices headframe drift hoof siding beds platform'.split(' ')]
const pages=cities.flat()
assert.deepEqual(cities.map(x=>x.length),[17,12,9,12])
assert.equal(new Set(pages).size,50)
assert(!pages.includes("stacks")&&!root.maps.some(m=>m.id==="stacks"||m.exits.some(e=>e.to==="stacks")))
assert.equal(X.page(root,"outer-court").exits.find(e=>e.to==="mains").host,"cellarHatch")
assert.equal(X.page(root,"mains").exits.find(e=>e.to==="outer-court").host,"stacksLadder")
for(const m of old.maps){
  const fresh=X.page(root,m.id)
  assert(fresh,m.id)
  for(const e of m.exits)assert.deepEqual(fresh.exits.find(t=>t.id===e.id),e)
  for(const o of m.objects)assert(fresh.objects.find(x=>x.id===o.id),m.id+'/'+o.id)
}
const results=X.audit(root,base)
assert.deepEqual(results.errors,[])
const raw=JSON.stringify(root)
const opened=X.decode(raw,base)
assert(JSON.stringify(opened)===raw,'District export lost document data')
const summary={maps:root.maps.length,bytes:raw.length,pages:pages.length,rooms:0,posts:0,desks:0,small:0,
  patrolLegs:0,migrations:0,doors:0,exits:0,actors:0,work:0}
const report=()=>console.log(JSON.stringify(summary))
const vc=opened.maps.filter(m=>m.district)
const index=surveyTown(vc,reg,SERVANTS_ZONES,DistrictDetails)
assert.equal(index.size,17)
const pt=([x,y])=>({x,y})
for(const [id,{m,s,posts,refs,signs,add}] of index){
  summary.posts+=posts.size;summary.desks+=refs.size;summary.small+=signs.size
  for(const a of posts.values()){
    const loop=shift(s,a)
    if(!loop)continue
    for(const [i,x] of loop.entries()){
      assert(!s.trace(pt(x),pt(loop[(i+1)%loop.length]),'move'),id+' '+a.id+' patrol')
      summary.patrolLegs++
    }
  }
  for(const e of add){
    const target=index.get(e.to)
    const u=target.s.at(pt(e.spawn))
    assert(target.s.cells.includes(u)&&!W.occupancy(target.s,target.m.actors).has(u))
    assert(!target.add.some(f=>Math.hypot(u.x-f.x,u.y-f.y)<f.radius+10))
  }
  const trial=s.denied[Math.floor(s.denied.length/2)]||{x:0,y:0}
  const misplaced={x:trial.x,y:trial.y,zoneId:id}
  const state={story:{heat:7,passRevoked:true},npcCombat:{},drops:[{...misplaced,id:'shot',qty:2}],
    traps:[{...misplaced,id:'mine',armed:true}],companion:{...misplaced,id:'hire',waitingZone:id}}
  const victim=posts.values().next().value?.script||'prior'
  state.npcCombat[victim]={...misplaced,id:victim,dead:true,hp:0,loot:{wrench:1}}
  assert.equal(migrateLot(state,id,s).length,4,id)
  for(const t of [state.companion,...state.drops,...state.traps,state.npcCombat[victim]])
    assert(s.cells.includes(s.at(t))&&!W.blocker(s.solids,t),id)
  assert.equal(state.companion.waitingZone,id)
  assert.equal(state.npcCombat[victim].loot.wrench,1)
  assert(state.traps[0].armed&&state.story.passRevoked&&state.story.heat===7)
  if(id==='outerCourtyard'){
    const cast=[...posts.values()].slice(0,2).map(p=>({id:p.script,x:p.x,y:p.y,dir:p.dir}))
    const before=structuredClone(cast)
    const verdicts=[{id:cast[0].id,zoneId:id,hp:0,dead:true,loot:{wrench:1},reported:2},
      {id:cast[1].id,zoneId:id,hp:9,dead:false,moved:true,hostile:true,dir:5},
      {id:'notShown',zoneId:id,hp:0,dead:true}]
    const guarded={story:{districtGrid:{[id]:true}},npcCombat:{}}
    for(const t of verdicts)guarded.npcCombat[id+':'+t.id]={...t}
    for(let n=0;n<2;++n){
      migrateLot(guarded,id,s,s.cells,cast)
      assert.deepEqual(cast,before)
      assert.equal(Object.keys(guarded.npcCombat).length,3)
      for(const [i,t] of Object.values(guarded.npcCombat).entries()){
        const a=cast[i]
        assert.deepEqual(t,a?{...verdicts[i],x:a.x,y:a.y,dir:verdicts[i].dir??a.dir??2}:verdicts[i])
        if(a)assert(s.cells.includes(s.at(t)))
      }
    }
    state.dog={...misplaced,isNpc:true,isDog:true,step:{x:-90,y:-99},hp:9}
    assert.deepEqual(migrateLot(state,id,s),['dog'])
    assert.equal(state.dog.step,null)
    assert.deepEqual(JSON.parse(JSON.stringify(state.dog)),state.dog)
  }
  const after=structuredClone(state)
  assert.deepEqual(migrateLot(state,id,s),[])
  assert.deepEqual(state,after)
  summary.migrations+=4
}
assert.equal(summary.small,182)
assert.equal(summary.small+DistrictDetails.places.get("stacksTenements").length,202)
const pair=structuredClone(vc)
pair[0].exits[0].to='yard'
assert.throws(()=>checkTown(pair),/link/)
const lost=structuredClone(vc)
delete lost[0].objects.find(o=>o.detail).detail
assert.throws(()=>surveyTown(lost,reg,SERVANTS_ZONES,DistrictDetails),/examination/)
// Reposition an entire protected carpet. Its return point must move as
// well. This still points at the customs dispatcher in campaign play.
const move=structuredClone(vc),yard=move.find(m=>m.district==='processingGate')
const crossing=yard.exits.find(e=>e.to==='outer-court')
const grid=index.get('processingGate').s
const near=grid.cells.find(c=>c.x>700&&c.y>716&&c.near.length>=5)
Object.assign(crossing,{cell:[near.col,near.row],moved:true})
const built=surveyTown(move,reg,SERVANTS_ZONES,DistrictDetails)
const shiftTo=built.get('processingGate').placements.get('outerCourtyard')
const spawn=built.get('outerCourtyard').placements.get('processingGate').spawn
assert.deepEqual([shiftTo.x,shiftTo.y],[near.x,near.y])
assert(grid.cells.includes(grid.at(pt(spawn))))
assert(Math.hypot(spawn[0]-near.x,spawn[1]-near.y)<255)
assert(!index.get('processingGate').placements.size)
const forged=structuredClone(root)
X.page(forged,'fork').exits[0].to='lab'
assert.throws(()=>X.validate(forged,base),/permissions/)
const trap=structuredClone(vc)
trap.find(m=>m.id==='citizens').exits.find(e=>e.to==='medbay').host='patronRegistry'
assert.throws(()=>checkTown(trap),/link/)
const attendance=new Set()
for(const ids of cities){
  const seen=new Set([ids[0]])
  for(const id of seen){
    const m=X.page(root,id)
    assert(m,id)
    for(const e of m.exits){
      const dst=X.page(root,e.to)
      if((m.district&&dst.district)||(m.site&&dst.site===m.site))seen.add(dst.id)
    }
  }
  for(const id of ids)assert(seen.has(id),id)
  for(const id of seen)attendance.add(id)
}
for(const id of attendance){
  const m=X.page(root,id)
  const s=W.compile(m,reg)
  assert(s.start&&s.cells.length>30&&m.objects.length>15&&m.exits.length,id)
  const occupied=W.occupancy(s,m.actors)
  summary.actors+=m.actors.length
  assert(m.actors.length||m.objects.some(o=>o.counter||o.action),id)
  const open=new Set(s.cells)
  for(const e of m.exits){
    const c=s.at(W.hex(m,...e.cell))
    assert(c&&open.has(c)&&!occupied.has(c),id+' '+e.id)
    const back=X.page(root,e.to).exits.find(t=>t.id===e.target)
    assert.equal(back?.target,e.id)
    assert.equal(back?.to,id)
    summary.exits++
  }
  for(const o of m.objects){
    if(o.door)summary.doors++
    const k=m.id+'-'+o.id
    if(o.action?.apply?.once===k){
      assert(W.approach(s,o,s.start,occupied),k)
      assert(m.objects.some(t=>t.effectFlag===k),k)
      summary.work++
    }
  }
  summary.rooms+=new Set(s.roofCells.values()).size
}
assert(summary.work>=26)
console.log('PASS All four connected district graphs, upgraded civic posts, examination bindings, migration and original IDs.')
report()
