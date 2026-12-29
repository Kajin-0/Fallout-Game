import assert from 'node:assert/strict'
import {field} from './field.mjs'

// Exercise the actual field dispatch. Dialogue and inspection are not
// substitutes for transferring the first item.
const o={id:'chest',label:'Box',container:true,lock:{key:'key'},
  contents:{bag:{soda:3},caps:11,tokens:{ticket:2},apply:{once:'first',caps:-2}}}
const state={caps:1,bag:{}},visit={rewards:{},tokens:{}}
let panel,warnings=0
const s={api:{state,item:key=>key,note(){},warn(){warnings++},
  show(){assert.fail('Storage routed through dialogue')},
  storage(object,name,stock,labels,take){panel={stock,take}}},
  visit,area:{containers:{},unlocked:{}},root:{tokens:{ticket:'Ticket'}},
  zone:{mapper:{scene:{ids:new Map([[o.id,{o}]])}}}}
const open=()=>field(s).use('part-chest',{subject:o.id})
open()
assert.equal(warnings,1)
assert(!panel)
visit.tokens.key=1
open()
assert(!panel.stock.opened)
assert(!panel.take(null)) // the box cannot pay its own prerequisite
assert.equal(state.caps,1)
state.caps++
open()
const take=(kind,key,n)=>panel.take({kind,key,n})
assert(!take('bag','soda',4))
assert(!take('bag','soda',-1))
assert(!visit.rewards.first)
assert(take('bag','soda',1))
assert.equal(state.caps,0)
assert.equal(state.bag.soda,1)
assert(visit.rewards.first)
s.area=JSON.parse(JSON.stringify(s.area))
assert(!panel.take(null)) // stale modal
open()
assert.equal(panel.stock.bag.soda,2)
assert(take('caps','caps',4))
assert(take('tokens','ticket',1))
assert.equal(visit.tokens.ticket,1)
assert(panel.take(null))
open()
assert(!panel.take(null))
assert.deepEqual(state,{caps:11,bag:{soda:3}})
assert.equal(visit.tokens.ticket,2)
for(const contents of [{},{tokens:{ticket:1}},{bag:{soda:1}},{caps:3}]){
  s.area.containers={}
  o.contents=contents
  open()
  assert.equal(panel.take(null),!!Object.keys(contents).length)
  assert(!panel.take(null))
}
assert.deepEqual(state,{caps:14,bag:{soda:4}})
assert.equal(visit.tokens.ticket,3)
