// Run with the installed M01 kit. Test the surveyed graph twice, including
// the shutters and narrow approaches that an all-open town audit misses.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from './world.mjs'
import {edition} from './survey/edition.mjs'
import {downtown,furnish,population,migrate,service,work} from './frontier/districts/citizens.mjs'
import {fitCourtyard,validCourtyard,trackDepositDelta} from './frontier/districts/courtyard.mjs'
import {downtownStorage} from './frontier/districts/citizen-storage.mjs'
import {roofAt} from './render.mjs'
import {workday} from './frontier/districts/workday.mjs'

const read=id=>JSON.parse(readFileSync(join(process.argv[2],id+'.json')))
const kit=read('catalog'),reg=W.prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})
const {maps}=edition(read('charter-'+kit.charterHash),reg,read('survey/bound'))
const map=maps.find(downtown)
const wards=Object.fromEntries(maps.map(m=>[m.district,{zoneActors:m.actors}]))
const former='vcAmenities:shops-bar',current='vcDowntown:shops-bar'
globalThis.state={story:{},clockMin:510,npcCombat:{[former]:{hp:0,dead:true}},merchants:{
  'booth-shops-bar':{actorKey:former,bag:{soda:1}}}}
furnish(map,maps)
const z={id:'vcDowntown',zoneProps:{},zoneActors:map.actors.map(a=>({...a,id:a.script}))}
z.zoneActors.push({id:'civicCourier',x:11793,y:6752})
population(z,map,wards)
migrate(z)
assert.equal(state.npcCombat[former],undefined)
assert(state.npcCombat[current].dead)
assert.deepEqual(state.merchants['booth-shops-bar'],{actorKey:current,bag:{soda:1}})
state.npcCombat[current].x=321
migrate(z)
assert.equal(state.npcCombat[current].x,321)
delete state.npcCombat[current]
assert.equal(new Set(z.zoneActors.map(t=>t.id)).size,52)
assert(wards.vcGarden.zoneActors.every(t=>t.hiddenWhen()))
assert.equal(map.objects.filter(o=>o.door).length,25)
for(const [host,id] of [['shops','serve-cold'],['assignments','box'],['gardens','watering']]){
  const before=maps.find(m=>m.id===host).objects.find(o=>o.id===id)
  assert(before.action.apply.once)
  assert.deepEqual(map.objects.find(o=>o.id===id).action,before.action)
}
const closed=W.compile(map,reg)
const s=W.compile({...map,objects:map.objects.map(o=>o.door?{...o,door:{...o.door,open:true}}:o)},reg)
const at=(sc,x,y)=>sc.at(W.hex(map,x,y))
const staff=W.occupancy(s,z.zoneActors)
assert.equal(staff.size,52)
const {cost}=W.paths(s.start,{occupied:staff})
const m={scene:s,actors:()=>z.zoneActors,trace:s.trace,talk:(t,p)=>W.approach(s,t,p,staff)}
service(m)
fitCourtyard(z,m)
assert.deepEqual(s.at(s.ids.get('at-maintenance-door').o),at(s,136,171))
assert.equal(downtownStorage.size,31)
assert.equal(new Set([...downtownStorage.values()].map(o=>o.key)).size,31)
for(const [id,u] of downtownStorage){
  const prop=z.zoneProps['part-'+id]
  assert.equal(prop?.courtyard,u.key,id)
  const dest=m.approach(prop,s.start)
  assert(cost.has(dest)&&m.closeTo(prop,{cell:dest}),id)
  assert(!m.closeTo(prop,{cell:s.start}),id)
  assert(validCourtyard({[u.key]:{bag:{},caps:0}},{}))
}
assert(!validCourtyard({'citizens/0/survey-68172':{bag:{},caps:0}},{}))
const deposits={},coin={kind:'caps',n:1}
for(const [deposit,theft]of [[true,false],[false,false],[false,true]])
  assert.equal(trackDepositDelta(deposits,coin,{},deposit),theft)
for(const id of ['see-office','see-retained','see-prize','see-grounder','at-corrections-armory','at-patron-registry']){
  assert(s.ids.has(id)&&!z.zoneProps['part-'+id]?.courtyard,id)
}
for(const [minute,store,tap] of [[120,false,false],[540,true,false],[720,true,true],[1140,false,true],[1380,false,false]]){
  state.clockMin=minute
  for(const id of ['shops-clerk','shops-starch','shops-bar'])assert.equal(!m.shopOpen(id),id==='shops-bar'?tap:store)
}
state.clockMin=720
state.story.vcLockdown=true
assert(m.shopOpen('shops-bar'))
state.story.vcLockdown=false
let stops=0
for(const a of z.zoneActors){
  assert(cost.has(m.talk(a,s.start)),a.id)
  const targets=new Set()
  for(let i=0;i<1440;i++)for(const t of work.order(a.id,i)?.slice(1)||[])targets.add(t)
  for(const target of targets){
    stops++
    for(const sc of [s,closed]){
      const from=sc.at(a),taken=W.occupancy(sc,z.zoneActors)
      taken.delete(from)
      const publicDoor={scene:sc,roomAt:p=>[...roofAt(sc,p)][0]}
      const goal=work.passage(publicDoor,a,target)
      const to=at(sc,goal.x,goal.y)
      assert(to&&W.route(from,to,{occupied:taken,limit:110}),a.id+' '+goal.x+' '+goal.y)
      if(goal!==target){
        let door
        work.passage({...publicDoor,openPublic:id=>door=id},{...a,x:to.x,y:to.y},target)
        assert(['survey-263696','survey-252464'].includes(door))
        assert(!sc.ids.get(door).o.door.locked)
      }
    }
  }
}
console.log({roster:z.zoneActors.length,rounds:work.ids.length,stops,units:downtownStorage.size,reachable:cost.size})

// Resolve one graph edge per tick, as in test-workday. Start with shut
// doors and no permission to toggle a private or security leaf.
globalThis.toward=(x,y)=>Math.atan2(y,x)
state.story.day=1
for(const a of z.zoneActors){
  a._homeX=a.x
  a._homeY=a.y
  a.hp=20
  state.npcCombat[z.id+':'+a.id]=a
}
let jobs
const opened=new Set(),moved=new Set(),stopped=new Set()
const plan=scene=>workday(z,{scene,actors:m.actors,roomAt:p=>[...roofAt(scene,p)][0],
  openPublic(id){
    assert(['survey-263696','survey-252464'].includes(id))
    opened.add(id)
    live=W.changeDoor(scene,id,true,z.zoneActors)
    jobs=plan(live)
  }},work)
let live=closed
jobs=plan(live)
for(const minute of [300,540,720,750,990,1100,1200,1260,1410,120]){
  if(minute===120)state.story.day++
  state.clockMin=minute
  for(let n=0;n<95;n++)for(const a of z.zoneActors){
    if(!jobs.has(a.id))continue
    const start=live.at(a),p=jobs.tick(a,a,1,false,live.start,()=>false)
    if(a.workOrder.at)stopped.add(a.id+'/'+a.workOrder.at)
    if(!p)continue
    const end=live.at({x:p[0],y:p[1]})
    assert(start.near.includes(end)&&!live.trace(start,end,'move'),a.id+' crossed a wall')
    assert(!z.zoneActors.some(q=>q!==a&&live.at(q)===end),a.id+' occupied post')
    moved.add(a.id)
    ;[a.x,a.y]=p
    delete a.workOrder.next
  }
}
assert.equal(opened.size,2)
assert(stopped.has('dtCitizen1/138,194')&&stopped.has('tapHand/144,191'))
assert(!moved.has('prisonerJora'))
assert.equal(moved.size,work.ids.length)
console.log({moved:moved.size,stopped:stopped.size,opened:[...opened]})
