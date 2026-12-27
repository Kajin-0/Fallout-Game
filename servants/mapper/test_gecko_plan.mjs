// Structural recognition gates. Signatures in a project don't certify the
// proposed sight lines. Check actual images as well as running this fixture.
import assert from 'node:assert/strict'
import {load} from './civic_driver.mjs'
import * as W from './world.mjs'
import * as X from './project.mjs'
const {root,reg}=load()
const edges=[
  ['meter','harp',4],['harp','school',2],['harp','return',4],['return','fringe',6],
  ['return','hall',4],['hall','white',4],['white','sector',4],['return','sector',7]
]
assert.equal(root.routes.sites.gecko.map,'meter')
const map=id=>X.page(root,id)
let checked=0
for(const id of new Set(edges.flatMap(a=>a.slice(0,2)))){
  const m=map(id),scene=W.compile(m,reg),occupied=W.occupancy(scene,m.actors)
  const exits=edges.filter(a=>a.includes(id)).map(a=>[a[0]===id?a[1]:a[0],a[2]])
  assert.deepEqual(m.exits.map(e=>[e.to,e.minutes]).sort(),exits.sort(),id)
  for(const e of m.exits){
    const land=X.landing(root,e)
    assert.equal(land.dest.target,e.id)
    const cell=scene.byHex.get(e.cell.join(','))
    assert(!occupied.has(cell)&&scene.cells.includes(cell))
    for(const f of m.exits){
      if(e===f)continue
      assert(W.route(cell,scene.byHex.get(f.cell.join(',')),{occupied})?.length)
      checked++
    }
  }
}
console.log('PASS 8 streets, 16 checked ends and',checked,'through walks past the actual shift')
function part(m,id){const o=m.objects.find(q=>q.id===id);assert(o,id);return o}
const meter=map('meter'),harp=map('harp'),yard=map('return')
assert.equal(part(meter,'bath-first').proto,'shower')
assert.equal(part(meter,'taps').proto,'foot-tap')
assert(part(meter,'wicket').action)
for(const id of ['care-sign','harp-bottles','wash-0-store','wash-1-store','wash-2-store'])part(harp,id)
assert(harp.actors.some(a=>a.id==='g-lenny'&&a.shop))
assert(harp.actors.some(a=>a.id==='g-mort'))
assert(part(yard,'brake-stand').action)
assert.equal(part(yard,'skid').proto,'engine-cover')
assert.notEqual(part(yard,'lead-bank').x,part(yard,'brake-stand').x)
console.log('PASS inhabited approach, clinic, freight and three households before the salvage fork')
function power(hall){
  const a=part(hall,'near-form'),b=part(hall,'far-form'),tap=part(hall,'tape')
  assert.equal(a.proto,'turbine')
  assert.equal(b.proto,'turbine')
  assert(a.x<tap.x&&tap.x<b.x&&b.x-a.x>480,'Keep both shells in the cold-side line')
  assert(hall.objects.filter(o=>o.proto==='feed-pipe').length>=6)
}
power(map('hall'))
const bad=structuredClone(map('hall'))
part(bad,'far-form').x=part(bad,'near-form').x
assert.throws(()=>power(bad),/both shells/)
const sector=map('sector')
assert(part(sector,'wheel').action&&part(sector,'tap').action)
assert.notEqual(part(sector,'wheel').action.dialogue,part(sector,'tap').action.dialogue)
assert(sector.actors.some(a=>a.id==='g-mina'))
assert(map('white').steam)
console.log('PASS machine spacing, steam way, separate lock and tap, merged silhouette rejected')
