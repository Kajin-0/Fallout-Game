import assert from 'node:assert/strict'
import * as W from '../../mapper/world.mjs'
import * as P from '../../mapper/project.mjs'
import * as V from '../../mapper/vertical.mjs'
import {hash} from '../gen01/stop.mjs'
import {measure} from '../gen02/modular/native.mjs'
import {pad} from '../gen02/library.mjs'
import {shell} from '../gen02/modular/courses.mjs'
import {build,verify} from '../gen02/modular/build.mjs'
import {street} from '../gen02/modular/lots.mjs'
import {draw} from './network.mjs'
import {study,outline,routes} from './study.mjs'
import {avenue,vertical} from './block.mjs'
import './alignment.test.mjs'

const seed=271501
assert.throws(()=>draw('D',seed,0,[10,9]))
assert.throws(()=>draw('custom',seed))
const a=draw('A',seed)
assert.equal(outline(a),outline({...a,rows:a.rows.map(r=>[...r].reverse())}))
assert.equal(routes(a),routes({...a,gates:a.gates.slice().reverse()}))
const [kit,file,full]=process.argv.slice(2)
if(!kit)process.exit()
const lib=measure(kit,file),reg=lib.ctx.reg
const masks=new Set(),patterns=new Set()
let accepted=0,retries=0,edits=0,doors=0
for(const kind of ['A','B','C','D','home','shop','workshop']){
  const compound=kind.length===1
  for(let n=0;n<(full&&compound?8:1);n++){
    const opts=[lib,kind,seed+n],{root,text,metrics:q,d}=study(...opts)
    const copy=study(...opts)
    assert.equal(text,copy.text)
    assert.deepEqual(q,copy.metrics)
    assert.deepEqual(q,JSON.parse(JSON.stringify(q)))
    if(compound){
      masks.add(q.mask)
      patterns.add(q.route)
      assert.equal(d.area,147)
      assert.equal(q.log.length,14)
      assert(q.route.includes('intake-stock')&&!q.route.includes('sleep-stock'))
      if(kind==='A')assert.equal(d.links.filter(l=>l.includes('intake')).length,4)
      if(kind==='D')assert(q.route.includes('court-intake')&&q.route.includes('court-mess')&&q.route.includes('intake-mess'))
      accepted++
      retries+=q.rejected.length
    }
    assert.equal(q.proof.rooms,d.bays.length)
    assert(!q.proof.shared.length)
    const m=root.maps[0]
    doors+=q.proof.links.length
    const change=fn=>{
      const bad=structuredClone(m)
      fn(bad)
      assert.throws(()=>verify(bad,reg,d))
    }
    assert(q.proof.joins.edges>0&&q.proof.joins.leaves===q.gates.length)
    change(m=>m.objects.find(o=>o.id.startsWith('unit-jcd')).offset=[-42,0])
    if(kind==='D'&&n===0){
      // Reproduce the original gap while retaining every wall contact.
      const panel=m.objects.find(o=>o.id==='unit-jds1000-8-16')
      assert(panel)
      const wrong=lib.parts.get('JBS1000')[0].o.proto
      const copy=structuredClone(m)
      copy.objects.find(o=>o.id===panel.id).proto=wrong
      assert.throws(()=>verify(copy,reg,d),/Misaligned courtyard wall/)
    }
    change(m=>m.survey.pins.pop())
    change(m=>m.objects.splice(m.objects.findIndex(o=>o.door),1))
    change(m=>m.objects.find(o=>o.id==='unit-cap-0-0').x+=84)
    change(m=>m.objects.find(o=>o.id==='unit-entry').x+=84)
    if(q.gates.some(g=>g.id==='service'))change(m=>m.objects.find(o=>o.id==='unit-service').door.locked=false)
    const input=pad(lib.ctx,d),before=hash(input)
    for(const mod of [{mirror:true},{rotation:1},{scale:2},{links:[]},{gates:d.gates.slice(1)}])
      assert.throws(()=>shell(lib,input,{...d,...mod}))
    const lock=structuredClone(input)
    lock.landscapeInput.routes=[[[...W.tileAt(m,m.objects[0])]].map(p=>{
      const h=W.hexAt(m,W.project(m,...p))
      return [h.col,h.row]
    })]
    const prev=hash(lock)
    assert.throws(()=>build(lib,d,lock),/substrate/)
    assert.equal(hash(lock),prev)
    assert.equal(hash(input),before)
    for(const [i,o] of m.objects.filter(o=>o.fitting).entries()){
      const p=W.hex(m,...q.proof.faces[i])
      o.fitting.override={faces:[[p.x-o.x,p.y-o.y]]}
      edits++
    }
    const edited=P.decode(P.encode(root,reg),reg)
    for(const o of edited.maps[0].objects)if(o.fitting)delete o.fitting.override
    assert.equal(P.encode(edited,reg),text)
  }
}
assert(masks.size>=3&&patterns.size>=3)
const base=pad(lib.ctx,{ref:'Lots',width:48,height:20}),before=hash(base)
const proposal={d:a,origin:[38,38]}
assert.throws(()=>street(lib,base,[proposal,{...proposal,origin:[56,38]}]),/Repeated adjacent/)
assert.throws(()=>street(lib,base,[proposal,{d:draw('B',seed),origin:[45,38]}]),/Intersecting/)
assert.equal(before,hash(base))
const row=avenue(lib,seed)
const lane=P.encode(row.root,reg)
assert.equal(P.encode(P.decode(lane,reg),reg),lane)
assert.equal(P.encode(avenue(lib,seed).root,reg),lane)
for(const type of ['ladder','stairs']){
  const {root}=vertical(lib,seed,type),text=P.encode(root,reg)
  assert.equal(P.encode(vertical(lib,seed,type).root,reg),text)
  const scenes=P.decode(text,reg).maps.map(m=>W.compilePlay(m,reg))
  for(const [i,s] of scenes.entries())for(const e of s.map.exits){
    const next=scenes[1-i],{p,q}=V.landing(next,e,new Set())
    assert.notEqual(p,q)
    for(const c of [p,q])assert.equal(V.landing(next,e,new Set([c])),null)
    const use=V.approach(s,e,new Set())
    assert(use&&!V.approach(s,e,new Set([use])))
    assert.equal(e.when?.flags.unbarred,e.id==='lane'?true:undefined)
  }
}
console.log({accepted,retries,masks:masks.size,patterns:patterns.size,edits,doors})
