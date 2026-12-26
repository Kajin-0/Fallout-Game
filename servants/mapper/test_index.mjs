import assert from 'node:assert/strict'
import {load} from './civic_driver.mjs'
import * as I from './edit-index.mjs'
import * as X from './project.mjs'
const {root,reg}=load()
const snapshot=JSON.stringify(root)
const list=I.index(root,reg)
const people=root.maps.flatMap(m=>m.actors||[])
assert.equal(I.search(list,'','people').length,people.length)
const sockets=I.search(list,'socket','people','yard')
assert.deepEqual(sockets.map(x=>x.id),['dw-socket','dw-grease'])
assert.equal(sockets.filter(x=>x.title==='Socket').length,1)
assert(X.page(root,'yard').actors.find(a=>a.id==='dw-grease').friends.includes('dw-socket'))
assert.deepEqual(I.search([...list].reverse(),'Socket','people','yard'),sockets)
assert.deepEqual(I.search(list,'grease','people','yard').map(x=>x.id),['dw-grease','dw-socket'])
assert.deepEqual(I.search(list,'grease socket','people').map(x=>x.id),['dw-socket','dw-grease'])
assert(I.search(list,'socket','dialogues').length>0)
assert(I.search(list,'','exits').every(h=>root.maps.some(m=>m.id===h.to)))
assert(I.search(list,'','terrain').some(h=>h.count>1))
const uses=list.filter(r=>r.asset==='grit')
const amount=uses.reduce((t,r)=>t+r.count,0)
const spec={from:'grit',to:'scree'}
const analysis=I.examineSwap(root,reg,spec)
assert.equal(analysis.changes.length,amount)
assert(amount>10)
assert.deepEqual(analysis.errors,[])
assert.equal(JSON.stringify(root),snapshot)
console.log('PASS index',list.length,people.length,'residents, untouched preview',amount)
const revised=structuredClone(root)
const changes=I.replaceIn(revised,reg,spec)
assert.deepEqual(changes,analysis.changes)
assert.equal(I.index(revised,reg).filter(r=>r.asset==='grit').length,0)
const refs=I.comparison(root,revised)
assert(refs.length>4&&new Set(refs.map(x=>x.map)).size>1)
assert(refs.every(r=>['terrain','objects','assemblies'].includes(r.kind)))
assert(!I.compatible(reg.get('sand'),reg.get('stool')))
assert(!I.compatible(reg.get('pump'),reg.get('cistern')))
assert(!I.compatible(reg.get('frame'),reg.get('door-return')))
assert.throws(()=>I.replaceIn(root,reg,{from:'grit',to:'pump'}))
assert.throws(()=>I.replaceIn(root,reg,{...spec,map:'nevermind'}))
const limited=structuredClone(root),one=uses.find(r=>r.map).map
assert(I.replaceIn(limited,reg,{...spec,map:one}).length<amount)
assert(I.comparison(root,limited).every(r=>r.map===one))
assert.equal(JSON.stringify(root),snapshot)
console.log('PASS reversible multi-map edit, incompatible guard, local scope',refs.length)
const draft=structuredClone(root),m=X.page(draft,'yard')
m.spawn=m.exits[0].cell
m.actors[0].x=1
const {errors}=X.audit(draft,reg)
assert(errors.some(e=>I.locate(draft,e)?.id===m.actors[0].id))
const door=I.index(draft,reg).find(r=>r.slot==='leaf')
assert(door?.asset&&door.map)
const a=m.actors[0]
draft.dialogues.socket.nodes.start.text='Morning.'
draft.routes.sites.city.x++
const delta=I.comparison(root,draft)
assert(delta.some(r=>r.kind==='dialogues'&&r.id==='socket')&&delta.some(r=>r.kind==='project'&&r.id==='routes'))
assert(delta.some(r=>r.kind==='people'&&r.id===a.id&&r.attrs.includes('x')))
console.log('PASS findings locate IDs, derived doors, quest and road revision details')
