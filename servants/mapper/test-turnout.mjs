// Run with node servants/mapper/test-turnout.mjs /path/to/installed/kit.
// Complete one actual graph edge at a time. Browser checks cover the
// interpolated positions and the real campaign serializer.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {compile,hex,prototypes} from './world.mjs'
import {edition} from './survey/edition.mjs'
import {cityEdges,sections} from './borders.mjs'
import {streetMap} from './frontier/districts/work-street.mjs'
import {courtPlan,rooms} from './frontier/districts/buildings.mjs'
import {workday} from './frontier/districts/workday.mjs'
import {rounds} from './frontier/districts/rounds.mjs'
import {errands,installTurnout,residentKey} from './frontier/districts/turnout.mjs'

const read=id=>JSON.parse(readFileSync(join(process.argv[2],id+'.json')))
const kit=read('catalog'),reg=prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})
const root=edition(read('charter-'+kit.charterHash),reg,read('survey/bound'))
const yard='outerCourtyard',field='vcOrchard'
const zone=id=>{
  const map=root.maps.find(m=>m.id===id)
  const scene=compile(id==='outer-court'?courtPlan(streetMap(map)):map,reg)
  const target=id==='outer-court'?field:yard
  const link=map.exits.find(e=>e.to===(id==='outer-court'?'diversion':'outer-court'))
  const gates=new Map([[target,{col:link.cell[0],row:link.cell[1]}]])
  const exits=sections(scene,cityEdges(map,[{to:target,kind:'town',id:link.id}],gates))
  return {id:map.district,zoneActors:[],exits,mapper:{scene,siteAt:id==='outer-court'?rooms(scene):()=>{}}}
}
const court=zone('outer-court'),orchard=zone('diversion')
const home={yardRes1:[109,133],yardRes2:[134,149],yardServ1:[128,164],yardCaravan2:[119,155]}
const floor=court.mapper.scene
for(const [id,book] of Object.entries(rounds)){
  let previous=-1
  for(const [minute,...jobs] of book){
    assert.ok(minute>previous&&minute<1440,id)
    previous=minute
    for(const job of jobs)if(job){
      const c=floor.at(hex(floor.map,job.x,job.y))
      assert.ok(c?.near.length,id+' unreachable work face')
      assert.notEqual(court.mapper.siteAt(c),'processingAnnex')
    }
  }
}
for(const [id,p] of Object.entries(home)){
  const {x,y}=hex(floor.map,...p)
  court.zoneActors.push({id,x,y,_homeX:x,_homeY:y})
}
Object.assign(globalThis,{window:{refreshZoneMarkers(){}},toward:()=>2,player:{x:-100,y:-100}})
installTurnout(court,orchard,orchard.mapper.scene)
const lane=court.turnout
for(const z of [court,orchard]){
  z.mapper.actors=()=>z.zoneActors.filter(a=>!a.hiddenWhen()).map(a=>state.npcCombat[yard+':'+a.id]||a)
  z.mapper.workday=workday(z,z.mapper)
}
const inside=(id,z)=>!z.zoneActors.find(a=>a.id===id).hiddenWhen()
for(const [id,[depart,back,goal]] of Object.entries(errands)){
  const a=court.zoneActors.find(a=>a.id===id)
  const key=yard+':'+id
  let t={id,key,zoneId:yard,x:a.x,y:a.y,hp:22,loot:{caps:4}}
  globalThis.state={story:{day:1,courtBuildings:true},npcCombat:{[key]:t},clockMin:depart-1}
  const pulse=(z,dt)=>{window.ACTIVE_ZONE_ID=z.id;lane.advance(z.id,dt)}
  pulse(court,1);assert.ok(!t.journey)
  assert.ok(residentKey(key,t,false))
  assert.ok(!residentKey(field+':'+id,{...t,zoneId:field},true))
  state.clockMin++
  for(const k of ['dead','hostile','prone','moved','ko']){
    t[k]=true;pulse(court,1);delete t[k]
    assert.ok(!t.journey)
  }
  state.story.courtBuildings=false;pulse(court,1);assert.ok(!t.journey)
  state.story.courtBuildings=true
  state.story.vcLockdown=true;pulse(court,1);assert.ok(!t.journey)
  state.story.vcLockdown=false
  state.story.imprisoned=true;pulse(court,1);assert.ok(!t.journey)
  state.story.imprisoned=false
  pulse(court,1)
  function reload(){
    state.npcCombat[key]=t=JSON.parse(JSON.stringify(t,(k,v)=>k==='cell'?undefined:v))
    assert.ok(residentKey(key,t,true))
    assert.ok(!residentKey(field+':'+id,t,true))
    assert.ok(!residentKey(key,{...t,journey:{...t.journey,to:'vcDowntown'}},true))
    assert.ok(!residentKey(key,{...t,journey:{...t.journey,left:-1,to:t.zoneId===yard?field:yard}},true))
    assert.equal(t.loot.caps,4)
  }
  function walk(z,stop){
    const local=z.zoneActors.find(a=>a.id===id),{scene,workday}=z.mapper
    assert.ok(inside(id,z))
    assert.notEqual(inside(id,court),inside(id,orchard))
    const strip=lane.lanes(z.id,scene).blocked
    let n=0
    for(let i=0;i<170&&!stop();i++){
      pulse(z,1)
      const next=workday.tick(local,t,1,false,player,c=>strip.has(c))
      if(!next)continue
      const [x,y]=next,c=scene.at({x,y})
      assert.ok(scene.at(t).near.includes(c))
      assert.ok(!scene.trace(t,c,'move'))
      if(++n===3)reload()
      Object.assign(t,{x,y});Object.assign(local,{x,y})
      delete t.workOrder.next
    }
    assert.ok(stop(),id+' stalled')
    if(t.journey.to)assert.ok(strip.has(scene.at(t)))
    return n
  }
  const outbound=walk(court,()=>!!t.journey.to)
  reload()
  assert.ok(!inside(id,court)&&!inside(id,orchard))
  pulse(orchard,4);assert.equal(t.journey.left,6)
  const m=orchard.mapper,actors=m.actors
  m.actors=()=>[...actors(),...lane.lanes(field,m.scene).blocked]
  pulse(orchard,6);assert.equal(t.journey.left,0)
  assert.ok(!inside(id,orchard))
  m.actors=actors;pulse(orchard,1)
  const inward=walk(orchard,()=>t.journey.served)
  assert.deepEqual(t.workOrder.at,goal)
  reload()
  state.clockMin=back
  const homeward=walk(orchard,()=>!!t.journey.to)
  reload()
  pulse(court,11)
  assert.ok(!t.journey&&inside(id,court)&&!inside(id,orchard))
  assert.equal(t.key,key);assert.equal(t.loot.caps,4)
  assert.equal(Object.keys(state.npcCombat).length,1)
  state.clockMin=1440+depart;pulse(court,1)
  assert.equal(t.turnoutDay,1)
  // The second morning starts on the home strip. Spend a short interval
  // offscreen, then enough to reach the work face. Rest cannot pay out a
  // second copy of the trip when the player returns later that same day.
  pulse(orchard,1)
  assert.equal(t.journey.to,field)
  state.clockMin+=3
  pulse(court,1)
  assert.ok(inside(id,orchard)&&!inside(id,court))
  assert.equal(t.journey.phase,'work')
  assert.ok(!t.journey.served)
  reload()
  state.clockMin+=25
  pulse(court,1)
  assert.ok(t.journey.served)
  assert.deepEqual(t.workOrder.at,goal)
  state.clockMin=1440+back+30
  pulse(court,1)
  assert.ok(!t.journey&&inside(id,court)&&!inside(id,orchard))
  pulse(court,1)
  assert.ok(!t.journey)
  assert.equal(t.loot.caps,4)
  console.log('PASS',id,'gate, job, reverse',outbound,inward,homeward)
}
