// node test-council-services.mjs <installed kit>. Only read the kit.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {runInNewContext} from 'node:vm'
runInNewContext(readFileSync(new URL('../data/life.js',import.meta.url),'utf8'),{window:globalThis})
import {compile,hex,prototypes,paths,occupancy} from './world.mjs'
import {edition} from './survey/edition.mjs'
import {matches,households,populate} from './frontier/districts/plaza.mjs'
import {councilFixtures,councilKeys} from './frontier/districts/council-storage.mjs'
import {fitCourtyard,validCourtyard,applyCourtyardWitness} from './frontier/districts/courtyard.mjs'
import {notice,councilOptions,closed} from './frontier/districts/council-services.mjs'

const read=id=>JSON.parse(readFileSync(join(process.argv[2],id+'.json')))
const kit=read('catalog'),reg=prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})
const floor=edition(read('charter-'+kit.charterHash),reg,read('survey/bound')).maps.find(matches)
const z={id:'vcCouncil',zoneProps:{},zoneActors:Object.values(households).flat().filter(a=>!a[4]).map(([id])=>({id}))}
populate(z,floor)
assert.equal(z.zoneActors.length,44)
assert.equal(councilKeys.size,20)
assert.equal(councilFixtures.size,26)
for(const opened of [false,true]){
  const s=compile({...floor,objects:floor.objects.map(o=>o.door?{...o,door:{...o.door,open:opened}}:o)},reg)
  const m={scene:s,trace:s.trace,actors:()=>z.zoneActors}
  z.zoneProps={}
  fitCourtyard(z,m)
  const start=s.at(hex(floor,150,205))
  const {cost}=paths(start,{occupied:occupancy(s,z.zoneActors)})
  let served=0
  for(const [id,u] of councilFixtures){
    const t=z.zoneProps['part-'+id]
    assert(t,id)
    assert.equal(t.courtyard,u.key)
    assert.equal(t.councilReader,u.reader)
    assert(!m.closeTo(t,{cell:start}))
    const c=m.approach(t,start)
    if(c){
      assert(cost.has(c)&&m.closeTo(t,{cell:c}),id)
      served++
    }
    if(u.key)assert(validCourtyard({[u.key]:{bag:{},caps:0}},{}))
    if(u.end)assert(!z.zoneProps['part-'+u.end[0]]?.courtyard)
    if(opened)assert(c,'Blocked '+id)
  }
  if(!opened)assert.equal(served,0)
  console.log('Doors',opened,'reachable',served)
}
assert(!validCourtyard({'plaza/0/see-wash-tub':{bag:{},caps:0}},{}))
assert.equal(councilFixtures.get('see-wash-tub').key,'plaza/0/survey-123288')
const state=globalThis.state={story:{heat:0},clockMin:540,bag:{},merchants:{},hp:1,maxHP:20,caps:0}
globalThis.player={}
globalThis.goods={soda:{heal:5},meatJerky:{heal:4}}
const host={id:'cnHost',hp:10},m={actors:()=>[host],atCounter:()=>true}
const answers=[]
const make=()=>councilOptions(m,{s:state,id:'cnHost',skill:()=>false,refresh(){},close(){},say:l=>answers.push(l)},
  (key,stock)=>state.merchants[key]??=stock())
const till=()=>state.merchants['booth-cnHost']
make()[0][1]()
assert.equal(till().bag.soda,3)
assert.equal(state.hp,1)
state.caps=10
make()[0][1]()
assert.deepEqual([state.caps,state.hp,till().caps,till().bag.soda],[5,6,53,2])
state.clockMin=1410
assert.equal(make().length,0)
state.clockMin=390
assert(!closed(m,state))
host.dead=true
assert.equal(make().length,0)
host.dead=false
m.atCounter=()=>false
assert(closed(m,state))
state.story.vcLockdown=true
assert.equal(make().length,0)
assert.match(notice(state,()=>false).session,/suspended/)
delete state.story.vcLockdown
assert.match(notice(state,()=>false).exam,/unavailable/)
for(const [key,word] of [['day3Summoned','served'],['plazaCalled','called'],['act1Outcome','Decision']]){
  state.story[key]=true
  const copy=structuredClone(state)
  assert(notice(state,()=>true).caseFile.includes(word))
  assert.deepEqual(state,copy)
}
const resident={id:'cnParent',hp:12,x:5,y:1}
const shelf=councilFixtures.get('survey-194856')
const family=()=>applyCourtyardWitness(z,m,shelf,shelf.key,{x:0,y:1})
m.actors=()=>[resident]
m.hidden=()=>true
assert(!family())
m.hidden=()=>false
resident.dead=true
assert(!family())
resident.dead=false
assert.equal(family(),resident)
assert(!family())
assert.equal(state.story.heat,1)
state.story.heat=0
const guard={id:'cnSergeant',hp:32,x:5,y:1,faction:'vcSecurity'}
const item=councilFixtures.get('survey-238348')
const take=()=>applyCourtyardWitness(z,m,item,item.key,{x:0,y:1})
assert(!take())
m.actors=()=>[guard]
m.trace=()=>true
assert(!take())
m.trace=()=>false
assert.equal(take(),guard)
assert(!take())
assert.equal(state.story.heat,2)
guard.dead=true
assert(!applyCourtyardWitness(z,m,item,'plaza/0/survey-237096',{}))
assert.equal(state.story.heat,2)
console.log('Council notices, service, custody and save keys passed')

// Public information is read-only. A late applicant can still consult
// the wall reader. The posted shift belongs to the assistant, not Mercer.
const examiner={id:'proconsulExam',hp:32}
const office={actors:()=>[examiner]}
const desk={story:{},bag:{downtownPass:1},clockMin:450}
const consult=(id='cnExam')=>councilOptions(office,{id,s:desk,say:l=>answers.push(l)},null)
const index=()=>notice(desk,()=>!examiner.dead)
for(const t of [449,777,823,1031,1439]){
  desk.clockMin=t
  assert.equal(consult().length,0)
  assert.match(index().exam,/One attempt/)
}
for(const t of [450,776,824,1030]){
  desk.clockMin=t
  assert(consult().length)
}
assert.match(index().pass,/Visitor pass only/)
desk.clockMin=540
for(const [story,pattern] of [
  [{},/One attempt/],[{citizenshipPaper:2},/Resume part 2/],
  [{citizenshipAttempted:true},/No second/],[{citizenshipPassed:true},/west lectern/],
  [{citizenshipPassed:true,act1Outcome:'citizenExam'},/concluded/]
]){
  desk.story=story
  const copy=structuredClone(desk)
  consult()[0][1]()
  assert.equal(answers.at(-1),index().exam)
  assert.match(index().exam,pattern)
  assert.deepEqual(desk,copy)
}
assert.doesNotMatch(index().caseFile,/admissible/)
desk.story={citizenshipPassed:true}
assert.match(index().caseFile,/hash admissible/)
consult('cnLegal').at(-1)[1]()
assert.match(answers.at(-1),/Swanson/)
desk.story={citizenshipAttempted:true}
consult('cnLegal').at(-1)[1]()
assert.match(answers.at(-1),/Marsh/)
desk.story={}
examiner.dead=true
consult()[0][1]()
assert.match(answers.at(-1),/unavailable/)
examiner.dead=false
desk.story.vcLockdown=true
assert.equal(consult().length,0)
assert.match(index().exam,/unavailable/)
desk.story={}
desk.rads=66
consult()[0][1]()
assert.match(answers.at(-1),/radiation sickness/)
assert.equal(index().exam,answers.at(-1))
desk.rads=65
desk.chems={addicted:{jet:true}}
assert.match(index().exam,/dependency/)
delete desk.chems.addicted.jet
assert.match(index().exam,/One attempt/)
console.log('Council examination hours, medical holds, office and docket parity passed')

// The low-IN pencil scene can also spend an attempt. It has to respect
// both the current scan and the paper already sitting on Mercer's desk.
runInNewContext(readFileSync(new URL('../data/squares.js',import.meta.url),'utf8'),{window:globalThis})
const {eligible,rows}=globalThis.DistrictLife
const pencil=()=>eligible({s:desk.story,p:desk,low:true,d:{},book:{threads:{smartPaper:'foldPaper'}}},rows.get('cheatPaper'))
assert(pencil())
desk.rads=66
assert(!pencil())
desk.rads=0
desk.chems.addicted.jet=true
assert(!pencil())
delete desk.chems.addicted.jet
for(const key of ['citizenshipPaper','citizenshipAttempted','citizenshipPassed']){
  desk.story={[key]:1}
  assert(!pencil())
}
