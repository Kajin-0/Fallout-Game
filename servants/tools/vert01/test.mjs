import assert from 'node:assert/strict'
import * as W from '../../mapper/world.mjs'
import * as X from '../../mapper/project.mjs'
import {passingPlace} from '../../mapper/zone.mjs'
import * as V from '../../mapper/vertical.mjs'
import {measure} from '../gen02/modular/native.mjs'
import {generate} from './workshop.mjs'

assert.equal(V.refusal({active:false,ap:0}),null)
assert.match(V.refusal({active:true,ap:2}),/action points/)
assert.match(V.refusal({active:true,ap:3}),/combat/)
const [kit,file]=process.argv.slice(2)
const lib=measure(kit,file),{reg}=lib.ctx
let links=0,edits=0,bad=0
for(const seed of [271501,271502])for(const kind of ['ladder','stairs']){
  const {text,root,proof}=generate(lib,seed,kind)
  assert.equal(text,generate(lib,seed,kind).text)
  const maps=root.maps,scenes=maps.map(m=>W.compilePlay(m,reg))
  assert.deepEqual(maps[1].objects.filter(o=>o.lamp).map(o=>reg.get(o.proto).label),['FLAMP7','FLAMP7'])
  for(const id of ['main-fixture','yard-fixture']){
    const [a,b]=maps.map(m=>m.objects.find(o=>o.id===id))
    assert.deepEqual([b.x-a.x,b.y-a.y],kind==='stairs'&&id==='main-fixture'?[-336,128]:[0,0])
  }
  const invalid=structuredClone(root)
  delete invalid.maps[1].exits[1].vertical.stack
  assert.throws(()=>V.validateFloors(invalid,reg),/Misaligned/)
  for(const [i,m] of maps.entries()){
    const sc=scenes[i],next=scenes[1-i]
    for(const e of m.exits){
      const v=e.vertical,face=V.approach(sc,e,new Set())
      assert(face)
      assert.equal(V.approach(sc,e,new Set([face])),null)
      const {p,q}=V.landing(next,e,new Set())
      // A follower that stopped in front of the ladder can yield a
      // real neighbor. Until the step completes the face remains occupied.
      const start=V.approach(next,next.map.exits.find(x=>x.id===e.target))
      const other=passingPlace(next)(start,p,2,c=>c!==p,W.hexDistance,()=>[start])
      assert(other&&start.near.includes(other)&&other!==p)
      assert(!next.map.exits.some(x=>V.approach(next,x)===other))
      assert.equal(V.landing(next,e,new Set([p])),null)
      assert.equal(V.landing(next,e,new Set([q])),null)
      assert.equal(next.at(X.landing(root,e).point),p)
      assert(!next.map.exits.some(x=>V.approach(next,x)===p))
      assert.equal(V.verticalItem(sc,e).subject,v.fixture)
      assert.equal(e.when?.flags.unbarred,e.id==='lane'?true:undefined)
      if(v.method==='up'){
        const o=V.face(m,e)
        assert.equal(face.x-o.x,42)
        assert.equal(face.y-o.y,32)
      }
      links++
    }
    for(const [j,o] of m.objects.filter(o=>o.fitting).entries()){
      const c=W.hex(m,...proof.floors[i].faces[j])
      o.fitting.override={faces:[[c.x-o.x,c.y-o.y]]}
      edits++
    }
  }
  const copy=X.decode(X.encode(root,reg),reg)
  for(const m of copy.maps)for(const o of m.objects)if(o.fitting)delete o.fitting.override
  assert.equal(X.encode(copy,reg),text)
  for(const breakIt of [
    (e,m)=>m.survey.pins.push(e.cell),
    (e,m,n)=>n.survey.pins.push(e.arrival),
    e=>e.vertical.party=e.arrival,
    e=>e.vertical.fixture='unit-entry',
    e=>e.target='missing',
    e=>e.step=true,
    e=>e.arrival=[1,1],
    e=>e.vertical.method='fly',
    (e,m)=>m.survey.pins=[],
    (e,m)=>m.floorRole='underground',
    (e,m)=>m.objects.find(o=>o.id===e.vertical.fixture).proto='sv-s143-139',
    (e,m,n)=>n.exits.pop(),
    (e,m,n)=>{const h=n.exits[1];h.cell=proof.floors[1].lane.partner}
  ]){
    const [m,n]=structuredClone(copy.maps)
    breakIt(m.exits[0],m,n)
    assert.throws(()=>X.encode({...copy,maps:[m,n]},reg))
    bad++
  }
  console.log('PASS',kind,seed,proof.sha)
}
assert.equal(links,16)
assert.throws(()=>generate(lib,-1,'ladder'))
assert.throws(()=>generate(lib,271501,'lift'))
console.log({links,edits,bad})
