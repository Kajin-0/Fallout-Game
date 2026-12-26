import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as W from './world.mjs'
import * as D from './drafting.mjs'
import * as B from './construction.mjs'
import {extended,gradeRoad} from './fit-out.mjs'
import * as X from './project.mjs'

const kit=process.argv[2]
const reg=W.prototypes(JSON.parse(readFileSync(kit+'/catalog.json','utf8')))
const pass=(name,details='')=>console.log('PASS',name,JSON.stringify(details))
const plain=()=>({...W.blank(reg,2100,1360),origin:[480,548],spawn:[3,14],spatial:1})
const m=plain(),root=X.create('junction','Junction 7',m)
const a=root.maps[0], b=X.addMap(root,reg,'lower','Drain',1740,1080,-1)
const [e,f]=X.link(root,{map:a.id,id:'down',cell:[13,8]},{map:b.id,id:'up',cell:[7,7]})
assert.equal(X.landing(root,f).map,a)
assert.deepEqual(X.landing(root,e).point,W.hex(b,7,7))
const text=X.encode(root,reg)
assert.deepEqual(X.decode(text,reg),root)
assert.equal(X.audit(root,reg).errors.length,0)
const invalid=fn=>{const copy=structuredClone(root);fn(copy);return copy}
for(const copy of [
  invalid(r=>r.maps[1].exits[0].target='gap'),
  invalid(r=>r.maps[1].exits[0].arrival=[123,130]),
  invalid(r=>r.maps[0].objects.push({proto:'truck',id:'van',...W.hex(a,...e.cell)})),
  invalid(r=>X.unlink(r,r.maps[0],'down'))
])assert(X.audit(copy,reg).errors.length)
for(const change of [
  r=>r.maps[0].id='lower',r=>r.version=1000,r=>r.entry='unknown',r=>r.title='<bad>',
  r=>r.prototypes.oil={art:'other'},r=>r.prototypes.lamp={channels:{sight:42}},
  r=>r.prototypes.radio={pivot:[1,3]},r=>r.maps[0].actors=[{name:'No ID'}]
])assert.throws(()=>X.validate(invalid(change),reg))
assert.throws(()=>X.decode('{"__proto__":{"oops":1}}',reg))
assert.equal(X.encode(root,reg),text)
pass('Project round trip, two-way travel, bad destinations, blocked arrivals, reserved and invalid attributes')
const work=invalid(r=>r.prototypes.oil={channels:{move:false},pivot:[.2,.9],foot:[32,15],approved:true})
const custom=X.registry(reg,work)
assert.notEqual(custom.get('oil'),reg.get('oil'))
assert.deepEqual(W.describe({x:512,y:270,proto:'oil'},custom).pivot,[.2,.9])
const over=W.describe({x:512,y:270,proto:'oil',pivot:[.44,.93],solid:true},custom)
assert.deepEqual(over.pivot,[.44,.93]);assert(over.solid)
assert.equal(reg.get('oil').pivot[0],.5)
pass('Prototype changes propagate without mutating the kit or overwriting instance choices')

const q=(u,v)=>W.project(m,u,v)
assert.equal(B.area(m,'rectangle',[q(.2,.2),q(3.1,1.8)]).size,8)
assert.equal(B.area(m,'line',[q(.2,.2),q(5,.5)],3).size,18)
const poly=B.area(m,'polygon',[[0,0],[4,0],[4,2],[2,2],[2,3],[0,3]].map(x=>q(...x)))
assert.equal(poly.size,10)
for(const [k] of poly)m.terrain[k]='cement'
assert.equal(B.area(m,'fill',[q(1,1)]).size,10)
assert.equal(B.area(m,'fill',[q(-1,2)]).size,Object.keys(m.terrain).length-10)
assert.equal(B.cover(m,reg,poly,'rib','treatment').length,10)
assert.equal(B.cover(m,reg,poly,'zinc','treatment').length,10)
assert.equal(m.objects.length,10)
const s=W.compile(m,reg)
const scatter=seed=>B.scatter(s,'rock',q(7,5),q(11,6),seed,7)
assert(scatter(71).length>=5)
assert.deepEqual(scatter(71),scatter(71));assert.notDeepEqual(scatter(71),scatter(12))
assert(scatter(71).every(o=>!s.roofCells.has(W.address(m,o))))
pass('Concave roof and override, surface fill, wide straight line, repeatable separated scatter')
const wall=plain()
D.stamps(wall,reg,reg.get('tin'),[q(0,1),q(1,1),q(2,1),q(3,1)],{})
B.insertPanel(wall,reg,'tin-1','frame',true)
B.insertPanel(wall,reg,'tin-3','lattice')
assert.equal(wall.objects.length,2)
assert.equal(wall.objects[0].door.open,false)
assert.throws(()=>B.insertPanel(wall,reg,'tin-1','arch-v'))
assert.equal(W.turn(wall.objects[0],reg).proto,'door-return')
pass('Door and window insertion consume exact joints, mismatched axis rejected')

const built=B.library(reg)
assert(built.length>=12)
const sets=built.concat(extended(reg))
for(const part of sets){
  assert(!part.objects.some(o=>reg.get(o.proto).legacyIssue),'Compatibility asset in '+part.id)
  const test=plain()
  const r=B.instance(test,reg,part,q(0,0))
  assert.equal(r.ids.size,part.objects.length)
  const report=X.audit(test,reg)
  assert.deepEqual(report.errors,[])
  if(part.size)assert(report.maps[0].portals.length&&report.maps[0].rooms.length)
  assert(test.objects.every(o=>o.prefab.instance===part.id&&o.bundle===part.id))
  const captured=B.capture(test,test.objects,'second','Refit',true,reg)
  assert.deepEqual(captured.objects.map(o=>o.id),part.objects.map(o=>o.id))
  assert.equal(captured.floor.length,part.floor?.length||0)
}
pass('All reusable assemblies compile and their portals and storage have approach cells',sets.map(x=>x.id))

const group=plain()
const people=[{id:'switch',proto:'lever',x:721,y:512,target:'door',behind:['door'],action:{target:'door',do:[{object:'door'}]}},
  {id:'door',proto:'frame',x:921,y:512,door:{open:false}}]
group.objects=structuredClone(people)
const ids=D.duplicate(group,reg,people)
const saved=B.capture(group,group.objects.slice(2),'links','Linked gate',false,reg)
const first=B.instance(group,reg,saved,q(7,4)),second=B.instance(group,reg,saved,q(2,6))
for(const [switchID,doorID] of [ids,[...first.ids.values()],[...second.ids.values()]]){
  const ref=group.objects.find(o=>o.id===switchID)
  assert.deepEqual(ref.behind,[doorID]);assert.equal(ref.target,doorID)
  assert.equal(ref.action.target,doorID);assert.equal(ref.action.do[0].object,doorID)
}
assert.deepEqual(group.objects.slice(0,2),people)
const home=plain()
const building=B.instance(home,reg,sets.find(s=>s.id==='flat'),q(0,0))
const driveway=gradeRoad(home,reg,[q(-2,1),q(7,1),q(7,5)],{kind:'paved'})
assert.equal(driveway.tiles.get('7,5'),'stripe-v')
assert.equal(driveway.tiles.get('1,1'),undefined)
assert(driveway.skip.has('1,1'))
const after=structuredClone(home)
for(const o of after.objects){o.x+=96;o.y-=24}
B.moveFloor(home,after,reg)
assert.equal(after.terrain['0,0'],'loam');assert.equal(after.terrain['4,0'],'boards-floor')
assert.equal(home.terrain['0,0'],'boards-floor')
assert.equal(home.terrain['4,0'],'loam')
assert(D.lockedChange(home,after,reg,new Set(['terrain'])))
assert.equal(W.compile(after,reg).roofs.length,16)
assert.throws(()=>B.instance(home,reg,sets.find(s=>s.id==='flat'),q(0,0)))
pass('Paste, capture and duplicate remap behavior, ordering and switch targets. Foundation move, lock and overlap')
for(const name of ['mile-nine','mile-nine-a','mile-nine-b']){
  const doc=JSON.parse(readFileSync(new URL('./'+name+'.json',import.meta.url)))
  assert.deepEqual(X.decode(X.encode(doc,reg),reg),doc)
  assert(!X.audit(doc,reg).errors.length)
  assert.equal(doc.spatial,undefined)
}
pass('Original and revised version-one documents stay standalone')

{
  const tested=plain()
  const c=W.project(tested,1,1)
  const duct={id:'stack',proto:'chimney',onRoof:true,group:'house',x:c.x+80,y:c.y+12}
  const roof={id:'tile',proto:'rib',group:'house',x:c.x,y:c.y}
  tested.objects.push(roof,duct)
  const draft=X.create('vents','Vents',tested)
  const scene=W.compile(tested,reg)
  const fit=scene.ids.get(duct.id)
  assert.equal(scene.fittings.length,1)
  assert.equal(fit.rect.y,W.describe({...duct,onRoof:false},reg).rect.y-W.ROOF)
  assert(!scene.groundObjects.includes(fit))
  assert(!fit.solid&&!fit.sight&&!fit.shapes.length)
  assert.equal(scene.pickIndex(fit.anchor.x,fit.anchor.y-W.ROOF).at(-1),fit)
  assert.deepEqual(X.audit(draft,reg).errors,[])
  const drag=D.recenter(fit,{x:duct.x,y:duct.y-W.ROOF})
  assert.equal(drag.y,duct.y)
  const town=structuredClone(tested)
  D.duplicate(town,reg,town.objects)
  assert.equal(town.objects[2].group,town.objects[3].group)
  assert.notEqual(town.objects[2].group,'house')
  draft.maps[0].objects[1].group='missing'
  assert(X.audit(draft,reg).errors.some(e=>e.includes('Fitting')))
  assert.throws(()=>W.validate({...tested,objects:[{...duct,container:true}]},reg))
  pass('Roof fittings follow their own room, elevation and copy without adding obstacles or remote access')
}
