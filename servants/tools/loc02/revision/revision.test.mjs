import test from 'node:test'
import assert from 'node:assert/strict'
import {command,advance,request} from '../../../mapper/loc02/actions.mjs'
import {difference,keyOf,retainLocks,transplant} from '../../../mapper/loc02/retention.mjs'
import {amend,planning,protect} from './construction.mjs'
import {detached,summarize} from './review.mjs'
import {preference} from './compare.mjs'

const spec={version:2,recipe:'town/mine',seed:271101,stage:'architecture'}
const lock={op:'lock',layer:'all',map:'inn',lot:'bar'}
function project(){
  const floor=id=>({id,title:id,hexY:0,origin:[327,3589],survey:{},terrain:{'1,1':'oak','3,4':'soil'},objects:[
    {id:'bar-counter',x:95,y:41,label:'Bar',action:{message:'Request key'}},
    {id:'bar-lamp',solid:true,x:208,y:110}],actors:[{id:'crew-bar-host',name:'Host',x:747,y:160}],
    exits:[{id:'east',to:'far'}]})
  return {format:'servants.project',location:{version:2,spec,generation:'test'},id:'old',maps:[floor('inn'),floor('far')]}
}
const page=p=>p.maps[0]
const keep=(p,layer='all')=>p.location.plan={locks:[{...lock,layer,rect:[1,1,2,3]}]}

test('Closed operations never accept paths, mutable specs or seed fallbacks',()=>{
  for(const o of [
    {op:'lock',map:'inn',layer:'doors'}, {op:'populate',file:'save'},
    {op:'district',map:'inn/../far',seed:1}, {op:'district',map:'far',seed:-1},
    {op:'connect',map:'inn',lot:'bar',other:'bar'}, {op:'age',allow:true}, {op:'shell'}
  ])assert.throws(()=>command(o))
  assert.throws(()=>request({version:1,action:'rank',spec:{...spec,seed:0xffffffff}}))
  assert.throws(()=>request({version:1,action:'rank',spec,project:project()}))
  for(const flag of ['m01','charter','survey','routes','edition']){
    assert.throws(()=>detached({...project(),[flag]:1}))
  }
  const p=project()
  page(p).survey.source='bound'
  assert.throws(()=>detached(p))
})

test('Stage preconditions and direction of history are explicit',()=>{
  assert.throws(()=>advance(spec,'populate'))
  assert.throws(()=>advance(spec,'add-floor'))
  assert.throws(()=>advance(spec,'age'))
  const furnished=advance(spec,'furnish')
  const boom=advance(furnished,'age'),late=advance(boom,'age')
  assert.deepEqual(boom,advance(late,'restore'))
  assert.throws(()=>advance(late,'age'))
  const levels=advance(late,'add-floor')
  assert.equal(advance(levels,'populate').population,38)
  assert.throws(()=>advance(levels,'restore'))
})

test('Identity, removals and insertions survive an unrelated revision in order',()=>{
  const base=project(),hand=structuredClone(base),out=structuredClone(base)
  hand.id='copy-2'
  page(hand).objects.splice(0,1,{id:'mine',x:55,y:55})
  page(hand).objects[1].x+=4
  delete page(hand).terrain['3,4']
  hand.title='Title'
  out.maps[1].actors[0].name='Keeper'
  const previous=structuredClone([base,hand,out])
  const {result,manual,delta}=transplant(base,hand,out)
  assert.equal(result.id,hand.id)
  assert.deepEqual(page(result),page(hand))
  assert.equal(result.title,'Title')
  assert.deepEqual(result.maps[1],out.maps[1])
  assert.equal(manual.length,5)
  assert.equal(delta.length,1)
  assert.deepEqual(summarize(delta).keys,[['far','actors','crew-bar-host','modified']])
  assert.deepEqual([base,hand,out],previous)
})

test('Scope includes occupied lot, remote feeder, bindings and manual tombstones',()=>{
  const inner=p=>page(p).terrain['1,1']='bricks'
  for(const [layer,mutate]of [
    ['geometry',inner], ['actors',p=>page(p).actors[0].name='Changed'],
    ['routes',p=>page(p).exits[0].to='lost'],
    ['bindings',p=>page(p).objects[0].action.message='Revoke key'],
    ['all',p=>page(p).objects.splice(1,1)]
  ]){
    const p=project();keep(p,layer)
    const next=structuredClone(p);mutate(next)
    assert.throws(()=>retainLocks(p,next),/Protected/)
    assert.throws(()=>transplant(p,p,next),/Protected/)
  }
  const base=project(),manual=structuredClone(base)
  page(manual).objects.pop()
  const members=difference(base,manual).map(keyOf)
  manual.location.plan={locks:protect([],{...lock,layer:'manual'},[1,1,2,3],members)}
  const rewrite=structuredClone(manual)
  page(rewrite).objects.push(page(base).objects[1])
  assert.throws(()=>retainLocks(manual,rewrite),/Protected/)
  const free=structuredClone(manual)
  free.maps[1].title='Other'
  retainLocks(manual,free)
})

test('Conflicts are atomic even on deletion or ambiguous ordering',()=>{
  const base=project(),manual=structuredClone(base),newPlan=structuredClone(base)
  page(manual).objects[0].x++
  page(newPlan).objects.shift()
  const before=JSON.stringify([base,manual,newPlan])
  assert.throws(()=>transplant(base,manual,newPlan),e=>e.record.id==='bar-counter'&&e.hint.includes('Keep'))
  assert.equal(JSON.stringify([base,manual,newPlan]),before)
  page(manual).objects.reverse()
  assert.throws(()=>transplant(base,manual,base),/order/)
})

test('No accidental unlock or duplicate connection on replay',()=>{
  const locks=protect([],lock,[1,1,2,3])
  assert.throws(()=>protect(locks,lock,[1,1,2,3]))
  assert.deepEqual(protect(locks,{...lock,op:'unlock'}),[])
  const o={op:'connect',map:'inn',lot:'bar',other:'hall'}
  assert.throws(()=>amend([o],{...o,lot:'hall',other:'bar'}))
  assert.deepEqual(amend([o],o),[o])
  const plan={version:1,locks,orders:[o],basis:'a'.repeat(64)}
  assert.equal(planning({plan,spec}).locks.length,1)
  assert.throws(()=>planning({spec,plan:{...plan,orders:[o,o]}}))
})

test('Rank uses mean and worst walk on the same access sample',()=>{
  assert.deepEqual(preference({manifest:{checks:[{access:{a:{into:3,delivery:9},b:{into:6,delivery:6}}}]}}),
    {mean:6,longest:9,samples:4,cost:7.5})
})

test('New object ID cannot seize the remote stop of a hand-fitted shelf',()=>{
  const base=project(),manual=structuredClone(base),next=structuredClone(base)
  page(manual).objects.push({id:'mine',x:75,y:32*8,solid:true,fitting:{base:{stops:[[84,0]]}}})
  page(next).objects.push({id:'other',x:159,y:32*8,solid:true})
  assert.throws(()=>transplant(base,manual,next),/manual contact/)
})
