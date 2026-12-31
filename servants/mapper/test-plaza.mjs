// Run with the installed kit. Use the live door graph, not the room labels
// or painted roof shapes, to check both watches and every assigned post.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {compile,hex,prototypes,paths,changeDoor,occupancy} from './world.mjs'
import {unlocked} from './project.mjs'
import {edition} from './survey/edition.mjs'
import {households,rounds,populate,migrate,service,work,matches,delegation,courtWork} from './frontier/districts/plaza.mjs'

const read=id=>JSON.parse(readFileSync(join(process.argv[2],id+'.json')))
const kit=read('catalog')
const reg=prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})
const plan=edition(read('charter-'+kit.charterHash),reg,read('survey/bound')).maps.find(matches)
assert(plan)
const scene=compile(unlocked(plan),reg)
const cell=(x,y)=>scene.at(hex(plan,x,y))
const jobs=Object.values(households).flat()
assert.deepEqual(Object.values(households).map(a=>a.length),[10,9,9,5,5,6])
assert.equal(new Set(jobs.map(a=>a[0])).size,44)
const z={id:'vcCouncil',zoneActors:jobs.filter(a=>!a[4]).map(([id])=>({id}))}
populate(z,plan)
assert.equal(z.zoneActors.length,44)
const actor=id=>z.zoneActors.find(a=>a.id===id)
globalThis.state={story:{},npcCombat:{}}
for(const id of work.ids)assert(actor(id),id)
const entrance=cell(150,205),all=paths(entrance).cost
const hours=new Set([0,540,720,880,1080,1315,1439,...Object.values(rounds).flat().map(a=>a[0])])
const desk=scene.ids.get('survey-84524').o
assert.equal(desk.counter,'auctionPodium')
assert(!scene.ids.has('at-auction-podium'))
const gallery=cell(95,145)
assert(scene.at(desk)===cell(94,144))
const live={scene,actors:()=>z.zoneActors,talk:()=>null}
service(live)
const host=actor('cnHost')
const reception=live.talk(host,cell(112,184))
assert(reception&&live.atCounter(host,{cell:reception}))
for(const x of [117,118])assert(live.atCounter(host,{cell:cell(x,179)}))
assert(!live.atCounter(host,{cell:entrance}))
const closable=changeDoor(scene,'survey-97644',false)
assert(!paths(closable.at(entrance)).cost.has(closable.at(gallery)))
changeDoor(closable,'survey-97644',true)
for(const minute of hours){
  state.clockMin=minute
  const busy=new Map()
  for(const a of z.zoneActors){
    const goal=rounds[a.id]&&work.goal(a)
    const c=goal?cell(goal.x,goal.y):scene.at(a)
    assert(all.has(c),minute+' unreachable '+a.id)
    assert(!busy.has(c),minute+' '+busy.get(c)+' conflicts with '+a.id)
    busy.set(c,a.id)
  }
}
const occupied=occupancy(scene,z.zoneActors)
const publicWalk=paths(entrance,{occupied}).cost
assert(publicWalk.has(gallery)&&publicWalk.has(reception))
for(const id of ['proconsulExam','councilorMarsh','cnHost']){
  assert(scene.at(actor(id)).near.some(c=>publicWalk.has(c)),id+' boxed in')
}
const grave={hp:0,dead:true,x:1,y:2}
state.npcCombat['vcCouncil:cnGuard1']=grave
migrate(z)
assert.deepEqual(grave,{hp:0,dead:true,x:1,y:2})
assert.equal(state.story.day3Summoned,undefined)
console.log('Council posts',jobs.length,'schedules',work.ids.length,'change points and checks',hours.size)

// Exercise the whole seating plan on the original live collision graph.
// Every desk must have a path beside it even with an escort at the front.
const {hearing,stations,workers,duty,sitting,chatter,guests}=await import('./frontier/districts/docket.mjs')
const places=Object.values(stations).flat()
assert.equal(places.length,hearing.length)
for(const [minute,n] of [[345,0],[480,4],[550,12],[739,0],[925,12],[1060,0]]){
  state.clockMin=minute
  const posts=workers.map(id=>duty(id,minute,state.story)).filter(Boolean)
  assert.equal(posts.length,n)
  if(sitting(minute)){
    assert.equal(chatter(()=>false).length,0)
    assert(chatter(()=>true).length>=2)
  }
}
for(const called of [false,true]){
  state.story.plazaCalled=called
  for(const minute of [550,933]){
    state.clockMin=minute
    const crowd=workers.map(id=>[id,duty(id,minute,state.story)]).filter(pair=>pair[1])
    const block=new Set(crowd.map(([,p])=>cell(p[1],p[2])))
    assert.equal(block.size,called?14:12)
    for(const c of block)assert(all.has(c))
    for(const escort of [[],[cell(95,147),cell(94,146)]]){
      const cost=paths(entrance,{occupied:new Set([...block,...escort])}).cost
      for(const pt of [[95,145],[101,147],[100,149],[104,165],[97,144]])assert(cost.has(cell(...pt)),pt.join(','))
      for(const [id,[,x,y]] of crowd)assert(cell(x,y).near.some(q=>cost.has(q)),id)
    }
  }
}
assert.deepEqual(duty('cnDuster',1080,state.story),[1499,105,169])
assert.equal(chatter(()=>true).length,0)
state.story.vcLockdown=true
assert(!duty('cnReader',540,state.story))
assert.equal(chatter(()=>true).length,0)
console.log('Both sittings and the called floor retain doors, panel, lectern and rear route with escorts.')

// Test full-day combinations too. A morning cleaner sharing a witness
// station would be invisible to a noon or a day-three alarm snapshot.
delegation(z,plan,{zoneActors:Object.keys(guests).map(id=>({id,dir:1}))})
assert.equal(z.zoneActors.length,48)
for(const plazaCalled of [false,true])for(const vcLockdown of [false,true]){
  state.story={plazaCalled,vcLockdown}
  for(let i=0;i<1440;i++){
    state.clockMin=i
    const busy=new Map()
    for(const a of z.zoneActors){
      if(a.showWhen&&!a.showWhen()||!vcLockdown&&a.id.startsWith('cnLockdown'))continue
      const goal=courtWork.ids.includes(a.id)&&courtWork.goal(a)
      const c=goal?cell(goal.x,goal.y):scene.at(a)
      assert(all.has(c),a.id)
      assert(!busy.has(c),i+' '+a.id+' shares a post with '+busy.get(c))
      busy.set(c,a.id)
    }
    assert.equal(busy.size,42+4*plazaCalled+2*vcLockdown)
  }
}

// Head-on counterflow observed after a time skip and a mid-arrival load.
const at=p=>cell(...p)
for(const [pad,door] of [[[111,155],[111,154]],[[101,147],[101,148]],[[102,148],[101,148]]]){
  const busy=new Set([at(door)])
  const giveWay=()=>courtWork.yieldDoor(at(pad),at,busy,c=>c===at(door))
  assert.equal(courtWork.yieldDoor(at(pad),at,busy,()=>false),undefined)
  const first=giveWay()
  assert(first&&at(pad).near.includes(first)&&!busy.has(first))
  busy.add(first)
  assert.notEqual(giveWay(),first)
  for(const c of at(pad).near)busy.add(c)
  assert.equal(giveWay(),undefined)
}
for(const [next,other] of [[cell(101,160),cell(103,159)],[cell(103,159),cell(101,160)]]){
  for(const row of [159,160]){
    const inside=cell(102,row)
    assert(!courtWork.holdSeat(next,at,new Set([other])))
    assert(!courtWork.holdSeat(next,at,new Set([inside])))
    assert(courtWork.holdSeat(next,at,new Set([inside,other])))
  }
}
