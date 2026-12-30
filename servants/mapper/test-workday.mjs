// Run against an installed survey kit. Each tick below completes at most
// one real graph edge. Browser checks exercise interpolation and the HUD.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {compile,hex,prototypes} from './world.mjs'
import {edition} from './survey/edition.mjs'
import {streetMap} from './frontier/districts/work-street.mjs'
import {courtPlan,rooms} from './frontier/districts/buildings.mjs'
import {workday,exchange} from './frontier/districts/workday.mjs'

const read=id=>JSON.parse(readFileSync(join(process.argv[2],id+'.json')))
const kit=read('catalog'),reg=prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})
const original=edition(read('charter-'+kit.charterHash),reg,read('survey/bound'))
const plan=courtPlan(streetMap(original.maps.find(m=>m.id==='outer-court')))
const closed=compile(plan,reg)
const open=compile({...plan,objects:plan.objects.map(o=>o.id==='survey-151148'?
  {...o,door:{...o.door,open:true}}:o)},reg)
globalThis.state={story:{day:1},npcCombat:{},clockMin:510}
globalThis.toward=(x,y)=>Math.atan2(y,x)
const z={id:'outerCourtyard',zoneActors:[]}
const population={washHand:[126,157],stackPorter:[107,177],yardServ1:[128,166],
  yardGuard1:[128,177],gatePetitioner:[99,122],yardRes1:[110,134],yardRes2:[135,150],
  freightRunner:[134,199],barracksServant:[125,160],courtyardTrader:[104,147],
  keeper:[118,167],barPatron1:[141,145],innerGateGuard:[100,117]}
const point=([col,row])=>hex(plan,col,row)
for(const [id,coords] of Object.entries(population)){
  const {x,y}=point(coords)
  const a={id,x,y,hp:30,_homeX:x,_homeY:y,_homeDir:1}
  z.zoneActors.push(a)
  state.npcCombat[z.id+':'+id]=a
}
const player=point([121,155])
const live=scene=>({scene,actors:()=>z.zoneActors,siteAt:rooms(scene)})
let m=live(closed),jobs=workday(z,m)
const actor=id=>state.npcCombat[z.id+':'+id]
const pos=a=>[a.x,a.y]
const seen=new Set()
function walk(id,count=1){
  const a=actor(id)
  for(let i=0;i<count;i++){
    const step=jobs.tick(a,a,1,false,player,()=>false)
    if(a.workOrder.at)seen.add(id+'/'+a.workOrder.at)
    if(!step)continue
    const from=m.scene.at(a),to=m.scene.at({x:step[0],y:step[1]})
    assert(from.near.includes(to),id+' jumped')
    assert(!m.scene.trace(from,to,'move'))
    assert.notEqual(m.siteAt(to),'processingAnnex')
    assert(![[124,151],[125,152],[124,152],[117,167],[123,173],[124,172]]
      .some(([x,y])=>x===to.col&&y===to.row))
    ;[a.x,a.y]=step
    delete a.workOrder.next
  }
}
const workers=Object.keys(population).filter(jobs.has)
for(let i=0;i<150;i++)for(const id of workers)walk(id)
for(const visit of ['washHand/125,159','washHand/123,151','stackPorter/121,165','stackPorter/121,166',
  'stackPorter/107,177','yardServ1/121,164','yardGuard1/121,168','yardGuard1/134,176',
  'yardRes1/105,145','yardRes2/125,146','gatePetitioner/100,119','freightRunner/119,172'])
  assert(seen.has(visit),visit)
const guard=actor('yardGuard1'),at=pos(guard)
for(const reason of ['moved','ko','prone','dead','hostile','downed']){
  guard[reason]=true
  walk(guard.id,12)
  delete guard[reason]
}
state.story.imprisoned=true
walk(guard.id,12)
state.story.imprisoned=false
assert.deepEqual(pos(guard),at)
state.clockMin=990
walk('yardRes2',50)
const guest=actor('yardRes2')
assert.deepEqual(guest.workOrder.at,[136,153])
m=live(open)
jobs=workday(z,m)
walk(guest.id,40)
assert.equal(m.siteAt(open.at(guest)),'vcSpittoon')
state.clockMin=1260
walk(guest.id,40)
assert.deepEqual(pos(guest),[guest._homeX,guest._homeY])
state.story.vcLockdown=true
walk(guard.id,50)
assert.equal(guard.workOrder.shift,4)
const lines=(overrides,absent,period=0)=>exchange({...state.story,...overrides},period,false,
  ()=>true,id=>id===absent).map(l=>l[0])
assert(lines({tomaSaved:true}).includes('dry'))
assert(!lines({tomaSaved:true},'tomaStacks').includes('dry'))
assert(lines({tomaDead:true}).includes('fold'))
assert(lines({},'barracksServant').includes('short'))
assert(!lines({tomaSaved:true},null,4).includes('dry'))
console.log('PASS',workers.length,'residents, both door states, public approaches, absence and custody')

// Readiness, distance and sight must still hold for a reply. A save can
// retain the heard topic without serializing the speaker or the reply.
Object.assign(globalThis,{sceneScale:.75,offsetX:768-player.x*.75,offsetY:380-player.y*.75,
  field:{clientWidth:1536,clientHeight:760}})
state.story={day:1}
state.clockMin=510
const hand=actor('washHand'),nadia=actor('barracksServant'),spoken=[]
const floor=live(closed)
floor.hidden=t=>!!t.covered
Object.assign(hand,point([125,159]),{workOrder:{at:[125,159]}})
const here={...player,cell:closed.at(player)}
let talk=workday(z,floor).talk
const listen=(dt,blocked=false)=>talk(dt,here,blocked,t=>spoken.push(t.id))
nadia.covered=true
listen(20)
nadia.covered=false
listen(20,true)
offsetX-=1600
listen(20)
offsetX+=1600
assert.deepEqual(spoken,[])
listen(1)
listen(2)
assert.deepEqual(spoken,['washHand'])
nadia.dead=true
listen(1)
nadia.dead=false
talk=workday(z,floor).talk
listen(20)
assert.deepEqual(spoken,['washHand'])
assert.deepEqual(hand.overheard,['count'])
delete hand.overheard
listen(20)
listen(3)
assert.deepEqual(spoken,['washHand','washHand','barracksServant'])
const order=structuredClone(hand.workOrder)
jobs.tick(hand,hand,1,true,player,()=>false)
assert.deepEqual(hand.workOrder,order)
console.log('PASS offscreen, occupied channel, concealed or dead speaker, reply, heard topic and hold')

// A changing clue gets the same topic budget. A reading taken between
// speakers must retire a stale answer even when the topic ID survives.
const topic=(id,s={},period=0,absent=()=>false)=>exchange({day:1,...s},period,
  id==='dam',()=>true,absent).find(row=>row[0]===id)
assert.match(topic('count')[4],/grate/)
assert.match(topic('count',{gaugeSeen:true})[4],/rinse tank/)
assert.equal(topic('count',{gaugeSeen:true,returnGauge:true}),undefined)
assert.match(topic('count',{conduitOpened:true})[4],/seam/)
assert.equal(topic('count',{chiefServant:true}),undefined)
assert.equal(topic('queue',{act1Outcome:'gate'}),undefined)
assert.equal(topic('badges',{},4),undefined)
assert.match(topic('price')[4],/wire/)
assert.match(topic('price',{bramRestockedDay2:true})[4],/Medicine/)
assert.equal(topic('price',{},0,id=>id==='caravanMira'),undefined)
assert.match(topic('dam')[4],/selling wire/)
assert.equal(topic('dam',{day:2}),undefined)
assert.equal(topic('dam',{act1Outcome:'gate'}),undefined)
delete hand.overheard
talk=workday(z,floor).talk
spoken.length=0
listen(20)
state.story.gaugeSeen=true
listen(3)
listen(20)
assert.deepEqual(spoken,['washHand'])
assert.deepEqual(hand.overheard,['count'])
console.log('PASS same topic budget, changed reading, earned repair, late freight and retired news')

// Exercise the same work faces as the connected build, including vacancies
// and a second customer. Valid floor coordinates alone cannot pass.
const {posts,station,service,reviewOccupations,reviewHandoff}=await import('./frontier/districts/occupations.mjs')
const whole=compile({...plan,objects:plan.objects.map(o=>o.door?
  {...o,door:{...o.door,open:true}}:o)},reg)
const desk=Object.keys(posts).map(id=>({id,...station(plan,id)}))
const test=(people=desk,hour=8,away=new Set(),book=posts)=>reviewOccupations(whole,people,book,hour*60,away)
assert.deepEqual(test(),[])
for(const [id,xy] of [['curtisBar',[140,141]],['courtyardTrader',[104,147]]]){
  const staff=desk.find(t=>t.id===id),others=desk.filter(t=>t!==staff)
  assert.match(test([...others,{...staff,...point(xy)}]).join(),/working side/)
  assert.match(test([...others,{...staff,dir:5}]).join(),/faces away/)
  assert.match(test([...desk,staff]).join(),/multiple/)
  assert.match(test([...desk,{id:'patron',...point(posts[id].customers[0])}]).join(),/blocked public/)
  assert.match(test(others).join(),/working side/)
  assert.deepEqual(test(others,20),[])
  assert.deepEqual(test(others,8,new Set([id])),[])
  assert.match(test(desk,8,new Set(),{[id]:{...posts[id],fixture:'cot-c'}}).join(),/support/)
}
// C01 is a real shop. Neither the old queue nor a cell on the
// staff side can serve. Both public cells must cross the desk only.
const bram=desk.find(t=>t.id==='courtyardTrader')
const store=scene=>{
  const m={scene,actors:()=>desk}
  service(m)
  return m
}
const sales=store(whole),shut=store(closed)
assert.equal(shut.talk(bram,closed.start),undefined)
assert.equal(sales.atCounter(bram,{cell:whole.at(point([105,145]))}),false)
assert.equal(sales.atCounter(bram,{cell:whole.at(bram)}),false)
for(const xy of [[99,136],[99,137]]){
  const cell=whole.at(point(xy))
  assert.equal(sales.talk(bram,cell),cell)
  assert.ok(sales.atCounter(bram,{cell}))
  assert.equal(whole.trace(cell,bram,'interact').id,'survey-72492')
  assert.ok(!whole.trace(cell,bram,'sight'))
}
const blocked=whole.at(point([99,136]))
sales.actors=()=>[...desk,blocked]
assert.equal(sales.talk(bram,whole.start),whole.at(point([99,137])))
assert.ok(!sales.atCounter({...bram,dead:true},{cell:blocked}))
assert.ok(!sales.atCounter({...bram,moved:true},{cell:blocked}))
assert.equal(whole.ids.get('public-docket').o.proto,'comm-box')
assert.notEqual(whole.ids.get('public-docket').o,whole.ids.get('intake').o)
console.log('PASS C01 closed shop, two sides, occupied queue, public and secure terminals')

const id='tomaStacks',body='Jacket'
const step=(xy,skin=body)=>({actors:[{id,skin,...point(xy)}],drawn:true})
const bed=step([125,151]),rise=step([124,151]),home=step([103,171])
const check=(...frames)=>reviewHandoff(whole,id,body,frames)
assert.deepEqual(check(bed,rise,{...rise,drawn:false,covered:true}),[])
assert.deepEqual(check({absent:true,actors:[]}),[])
assert.match(check(bed,{actors:[]}).join(),/lost/)
assert.match(check(bed,home).join(),/skipped/)
assert.match(check(bed,step([103,171],'Peasant')).join(),/changed body/)
assert.match(check(bed,{...rise,drawn:false}).join(),/missing/)
assert.match(check(bed,{actors:rise.actors.concat(home.actors)}).join(),/duplicated/)
console.log('PASS working sides, public access, shifts, vacancies, support and body continuity')

// Keep the handoff test coupled to the real movement planner. Simulate one
// finished edge at a time, with a door graph replacement and a saved edge.
const street={id:'outerCourtyard',zoneActors:[]}
const post=(id,x,y)=>{
  const h=point([x,y]),t={id,x:h.x,y:h.y,_homeX:h.x,_homeY:h.y,_homeDir:2,hp:30}
  street.zoneActors.push(t)
  state.npcCombat[street.id+':'+id]=t
  return t
}
state.story={day:1,tomaSaved:true,tomaRecovery:{phase:'waiting',age:0}}
state.clockMin=510
state.npcCombat={}
const patient=post('tomaStacks',103,171)
patient.skin='Jacket'
const barkeep=post('curtisBar',140,138),guestDriver=post('barCaravan1',137,143)
const trader=post('courtyardTrader',...posts.courtyardTrader.staff),clerk=post('fieldClerk',140,172)
const relief=post('yardGuard2',138,194),mira=post('caravanMira',120,157)
const room=scene=>({scene,siteAt:rooms(scene),actors:()=>street.zoneActors})
let planner=workday(street,room(closed))
globalThis.window={refreshZoneMarkers(){}}
planner.beginRescue()
const history=[]
function sample(){
  history.push({actors:[{...patient}],drawn:true})
}
sample()
let knock=0
const cross=room(closed)
cross.openBunks=()=>knock++
planner=workday(street,cross)
const tick=t=>{
  const next=planner.tick(t,t,1,false,player,()=>false)
  if(!next)return
  ;[t.x,t.y]=next
  delete t.workOrder.next
  if(t===patient&&state.story.tomaRecovery.phase==='bed')state.story.tomaRecovery.phase='walking'
}
for(let i=0;i<100;i++){tick(patient);sample()}
assert.ok(knock>0)
assert.equal(cross.siteAt(closed.at(patient)),undefined)
assert.equal(state.story.tomaRecovery.phase,'walking')
planner=workday(street,room(whole))
for(let i=0;i<30&&state.story.tomaRecovery;i++){
  if(i===4){
    patient.workOrder=structuredClone(patient.workOrder)
    planner=workday(street,room(whole))
  }
  tick(patient);sample()
}
assert.equal(state.story.tomaRecovery,undefined)
assert.deepEqual(pos(patient),pos(point([103,171])))
assert.deepEqual(check(...history),[])
const shifts=(time,steps)=>{
  state.clockMin=time
  for(let j=0;j<steps;j++)for(const t of [barkeep,guestDriver,trader,clerk,relief,mira])tick(t)
}
// Walk the morning handoff with the player on the wash apron.
const morning=new Set()
for(let i=0;i<180;i++){
  const start=whole.at(mira)
  tick(mira)
  const finish=whole.at(mira)
  assert.ok(start===finish||start.near.includes(finish))
  if(start!==finish)assert.ok(!whole.trace(start,finish,'move'))
  if(mira.workOrder.at)morning.add(mira.workOrder.at.join(','))
}
assert.deepEqual([...morning],['118,170','109,146','120,157'])
assert.deepEqual(pos(mira),[mira._homeX,mira._homeY])
console.log('PASS Mira reaches hitch, awning and open lane on foot')
shifts(1199,1)
const oldPos=pos(barkeep)
shifts(1200,0)
assert.deepEqual(pos(barkeep),oldPos)
shifts(1200,80)
assert.deepEqual(barkeep.workOrder.at,[142,136])
assert.deepEqual(trader.workOrder.at,[100,132])
assert.deepEqual(clerk.workOrder.at,[140,171])
assert.equal(rooms(whole)(whole.at(guestDriver)),undefined)
assert.equal(relief.workOrder.shift,3)
Object.assign(state.story,{day:2,bramRestockedDay2:true})
shifts(1440,10)
assert.deepEqual(barkeep.workOrder.at,[142,136])
let delivery=false
for(let i=0;i<60;i++){
  shifts(1800,1)
  if(mira.workOrder.at?.join(',')==='109,146')delivery=true
}
assert.ok(delivery)
shifts(1800,70)
for(const t of [barkeep,guestDriver,trader,clerk,mira])assert.deepEqual(pos(t),[t._homeX,t._homeY])
console.log('PASS rescue, blocked leaf, handoff, closing, relief, midnight and next shipment')

// The classic v21 loader runs before travel selects the connected roster.
// Exercise that pass with the original clinic position still in memory.
const loader=readFileSync(new URL('../engine/core.js',import.meta.url),'utf8')
const loadStart=loader.indexOf('  for (const nt of Object.values(state.npcCombat || {}))',loader.indexOf('function loadSlot21('))
const restore=loader.slice(loadStart,loader.indexOf('  window.travelToZone(zoneId, stranded',loadStart))
assert.ok(restore.includes('Object.assign(nt'))
const {runInNewContext}=await import('node:vm')
function restorePost(story,post,properties={}){
  const a={id:post,...point([121,126]),skin:'Skirt'}
  const nt={id:a.id,zoneId:street.id,...station(plan,post),skin:a.skin,...properties}
  const zoneActors=[a]
  runInNewContext(restore,{window:{SERVANTS_ZONES:{outerCourtyard:{zoneActors}}},
    state:{story,npcCombat:{fixture:nt}},cityCast:new Set()})
  return pos(nt)
}
const migrated={courtBuildings:true,courtPosts:true}
assert.deepEqual(restorePost(migrated,'followersMedic'),pos(point([125,127])))
assert.deepEqual(restorePost(migrated,'fieldClerk',point([140,171])),pos(point([140,171])))
assert.deepEqual(restorePost({},'followersMedic'),pos(point([121,126])))
assert.deepEqual(restorePost({},'followersMedic',{dead:true}),pos(point([125,127])))
console.log('PASS classic restore before connected roster selection, duty and legacy positions')
