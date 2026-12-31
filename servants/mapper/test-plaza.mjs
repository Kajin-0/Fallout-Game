// Run with the installed kit. Use the live door graph, not the room labels
// or painted roof shapes, to check both watches and every assigned post.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {compile,hex,prototypes,paths,changeDoor,occupancy} from './world.mjs'
import {unlocked} from './project.mjs'
import {edition} from './survey/edition.mjs'
import {households,rounds,populate,migrate,service,work,matches} from './frontier/districts/plaza.mjs'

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
