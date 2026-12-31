// Exercise actual reply callbacks without a UI, save or art archive.
import assert from 'node:assert/strict'
import {options,counterGoods} from './frontier/districts/everyday.mjs'
import {powered} from './frontier/districts/citizens.mjs'
const s={bag:{},caps:0,hp:15,maxHP:19,clockMin:800,story:{}}
const stock={bag:{soda:1},caps:20}
let choices,reply,experienced=false,space=false
const ctx={s,shop:()=>stock,low:true,blue:true,skill:()=>experienced,stat:()=>false,soda:5,
  say:(text,opts)=>{reply=text;choices=opts},close:()=>{},minutes:n=>{s.clockMin+=n},
  carry:()=>space,refresh:()=>{}}
function select(pattern){
  const choice=choices.find(([text])=>pattern.test(text))
  assert(choice,String(pattern)+' missing from '+choices.map(([k])=>k))
  choice[1]()
}
function talk(id,...patterns){
  choices=options({...ctx,id})
  for(const p of patterns)select(p)
  return choices
}
const notes=()=>s.story.citizenNotes
talk('shops-starch',/sleeve/,/3 caps/)
assert(!notes().hem)
s.caps=12
talk('tailor',/cuff/,/Remember/)
talk('shops-starch',/sleeve/,/1 caps?/)
assert(notes().hem&&s.caps===11&&!s.story.vault8Access)
talk('shops-bar',/Pop/,/Pour/)
assert.deepEqual([s.hp,s.caps,stock.caps,stock.bag.soda],[19,6,25,0])
assert(!talk('shops-bar',/Pop/).some(([label])=>label.includes('Pour')))
talk('tapBuyer',/road/)
assert.match(reply,/hat/)
talk('gardens-fruit',/Fruit/,/Take the/)
assert(!notes().fruit)
space=true
talk('gardens-fruit',/Fruit/,/Take the/)
assert.equal(s.bag.mutatedFruit,1)
assert(!talk('gardens-fruit').some(([t])=>t.includes('Fallen')))
talk('assignments-coat',/Last Personal/,/carry/)
assert.equal(notes().coat,'held')
talk('waitingDetail',/thread/,/sealed/)
assert.equal(notes().coat,'returned')
talk('assignments-coat',/grey coat/)
assert.match(reply,/twice/)
talk('maintTerminal',/orders/,/bench test/)
assert(notes().scan)
talk('valerieMech',/Maintenance/,/wash boiler/,/Pay four/)
assert.equal(notes().repair,'wash')
assert.equal(s.caps,2)
assert.equal(s.clockMin,825)
assert(!s.story.valerieTrust&&!s.story.chemDilemma)
assert(!talk('valerieMech').some(([label])=>label.includes('Preventive')))
s.story={};experienced=true;s.clockMin=720
talk('maintTerminal',/traces/,/Isolate/)
talk('valerieMech',/Maintenance/,/garden order/,/Fit the/)
assert.equal(s.caps,2)
assert.equal(s.clockMin,735)
assert.equal(notes().repair,'beds')
talk('gardens-fruit',/Fruit/,/kitchen/)
talk('familyCook',/pot/)
assert.match(reply,/pudding/)
talk('permitClerk',/Medicine here/,/cold seal/)
assert(!s.story.vault8Access&&!s.bag.vault8Pass)
s.clockMin=120
assert.equal(talk('shops-bar').length,0)
s.story.imprisoned=true
assert.equal(talk('gardens-fruit').length,0)
assert(powered({imprisoned:true,joraFreed:true})&&powered({})&&!powered({joraFreed:true}))
const gordon={id:'shops-starch',work:{}}
counterGoods(gordon)
assert.deepEqual(gordon.work.shop.bag,{jacket:1})
console.log('PASS Downtown choices, capacity, hours, refusals, costs, consumables, guards and alternative repairs')
