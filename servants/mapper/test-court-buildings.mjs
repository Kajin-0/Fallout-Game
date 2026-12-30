// Run with the installed historical kit. Compile both editions independently.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from './world.mjs'
import {edition} from './survey/edition.mjs'
import {fitCourtyard} from './frontier/districts/courtyard.mjs'
import {streetMap,door} from "./frontier/districts/work-street.mjs"

const read=id=>JSON.parse(readFileSync(join(process.argv[2],id+'.json')))
const kit=read('catalog'),reg=W.prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})
const root=edition(read('charter-'+kit.charterHash),reg,read('survey/bound'))
import {courtPlan,rooms,bunkDoor,movePosts} from './frontier/districts/buildings.mjs'
import {roofAt} from './render.mjs'
const map=root.maps.find(m=>m.id==='outer-court')
const street=streetMap(map),snapshot=JSON.stringify(street)
const plan=courtPlan(street)
assert.equal(JSON.stringify(street),snapshot)
assert.equal(plan.objects.filter(t=>t.id==='chain').length,1)
assert.equal(new Set(plan.objects.map(t=>t.id)).size,plan.objects.length)
const cells=[
  [door,[117,167],[116,164],'processingAnnex'],
  ['survey-151148',[141,151],[141,147],'vcSpittoon'],
  ['survey-156964',[144,153],[146,149],'vcSpittoon'],
  [bunkDoor,[107,174],[105,172],'stacksTenements']
]
const empty={zoneActors:[]}
const yard={id:'outerCourtyard',zoneActors:[]}
globalThis.SERVANTS_ZONES={vcSpittoon:empty,stacksTenements:empty}
for(const [name,ids] of [['vcSpittoon','curtisBar cassVisitor redGambler oldSkeev dornBounty pitPromoter barPatron1 barPatron2 barCaravan1'],
  ['stacksTenements','tessaStacks ricoStacks vexStacks joraStacks tomaStacks stServant1 stServant2 stServant3 stServant4 washHand lineMender stackPorter scrapRat ragRat']])
  SERVANTS_ZONES[name]={zoneActors:ids.split(' ').map(id=>({id}))}
movePosts(yard,map)
yard.selectRoster(true)
assert.equal(yard.zoneActors.length,23)
const closed=W.compile(plan,reg)
const point=(s,xy)=>s.at(W.hex(plan,...xy))
for(const [id,out,inside,name] of cells){
  const a=point(closed,out),b=point(closed,inside)
  assert.ok(closed.cells.includes(a)&&closed.islands.includes(b),name)
  assert.ok(!W.route(a,b))
  const current=W.compile({...plan,objects:plan.objects.map(o=>o.id===id?{...o,door:{open:true}}:o)},reg)
  const site=rooms(current),start=point(current,out),dest=point(current,inside)
  assert.equal(site(start),undefined)
  assert.equal(site(dest),name)
  assert.equal(roofAt(current,dest).size,1)
  const occupied=W.occupancy(current,[...yard.zoneActors,W.hex(plan,118,167)])
  const path=(from,to)=>W.route(from,to,{occupied})
  assert.ok(path(start,dest)?.includes(current.at(current.ids.get(id).o)),id)
  assert.ok(path(dest,start))
  const z={id:yard.id,zoneProps:{}},m={scene:current,trace:current.trace,actors:()=>yard.zoneActors}
  fitCourtyard(z,m)
  const stores=Object.values(z.zoneProps).filter(t=>t.courtyard)
  assert.equal(new Set(stores.map(t=>t.courtyard)).size,19)
  for(const t of stores.filter(t=>['shared','survey-145928'].includes(t.subject)&&site(current.at(t.goal))===name))
    assert.ok(m.approach(t,dest))
  if(id===door)for(const id of ['property','intake','bond','shaft']){
    const obj=current.ids.get(id).o
    const c=W.approach(current,obj,dest,occupied)
    assert.equal(site(c),name,id)
    assert.ok(!current.trace(c,obj,'interact',id))
  }
  if(id===bunkDoor)assert.ok(m.approach(z.zoneProps['part-shared'],dest))
  console.log('PASS',name,id,'steps',path(start,dest).length,path(dest,start).length)
}
const open=W.compile({...plan,objects:plan.objects.map(o=>o.door?{...o,door:{open:true}}:o)},reg)
for(const a of yard.zoneActors)assert.ok(open.cells.includes(open.at(a)),a.id)
assert.equal(new Set(yard.zoneActors.map(a=>open.at(a))).size,23)
yard.selectRoster(false)
assert.equal(yard.zoneActors.length,0)
