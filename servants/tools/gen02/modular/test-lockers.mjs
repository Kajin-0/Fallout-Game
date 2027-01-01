// Private P10 inputs. Test the reopened walk graph independently of
// placement scores, including the case where no matching wall remains.
import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import * as P from '../../../mapper/project.mjs'
import {destination} from '../../../mapper/zone.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {defaults,workSide,stops} from '../../../mapper/survey/furniture.mjs'
import {measure} from './native.mjs'
import {pad} from '../library.mjs'
import {shell} from './courses.mjs'
import {build,draw} from './build.mjs'
import {furnish} from './furnish.mjs'
import {study} from '../../plan01/study.mjs'
import {avenue,vertical} from '../../plan01/block.mjs'

const p={survey:true},o={id:'rack',x:0,y:0,action:{verb:'Inspect '},fitting:defaults('rack',[])}
assert.equal(destination({o,p}).fitting,undefined)
o.fitting.base.faces=[[-42,32]]
const goal=destination({o,p})
assert(workSide(goal,{x:-42,y:32})&&!workSide(goal,{x:42,y:-32}))
o.fitting.override={faces:[[-84,0]]}
assert(!workSide(goal,{x:-42,y:32})&&workSide(goal,{x:-84,y:0}))
if(process.argv.length===2){
  console.log('PASS directional reach, local edits and legacy defaults. Supply KIT and MANIFEST for generated rooms.')
  process.exit()
}
const lib=measure(...process.argv.slice(2,4)),{reg}=lib.ctx
const sources=structuredClone(lib.parts.get('LOCKER6'))
const results=[]
function verify(root,scenario,seed,expected='right wall'){
  const text=P.encode(root,reg),copy=P.decode(text,reg)
  assert.equal(P.encode(copy,reg),text)
  const start=results.length
  for(const m of copy.maps){
    const doors=m.objects.filter(o=>o.door)
    let s=W.compilePlay(m,reg)
    for(const door of doors){
      if(door.door.locked)continue
      s=W.changeDoor(s,door.id,true)
    }
    for(const o of m.objects.filter(o=>reg.get(o.proto).label==='LOCKER6')){
      const goal=destination(s.ids.get(o.id))
      assert(o.solid&&o.action&&o.fitting.orientation===0)
      assert.deepEqual(stops(o),[])
      const at=(dx,dy)=>s.byHex.get(String(pair(W.hexAt(m,{x:o.x+dx,y:o.y+dy}))))
      const face=at(-42,32),flank=at(-84,0)
      assert(!at(0,0)&&face&&flank&&face.near.includes(flank))
      for(const door of doors)for(const p of [o,face,flank])assert(W.hexDistance(p,door)>1)
      assert(workSide(goal,face)&&!workSide(goal,flank))
      assert.equal(W.approach(s,goal,s.start),face)
      assert(!W.approach(s,goal,s.start,new Set([face])))
      assert(W.route(s.start,face).length&&W.route(face,s.start).length)
      const wall=[[42,-32],[84,0]].map(([x,y])=>m.objects.filter(w=>w.x===o.x+x&&w.y===o.y+y&&w.solid)
        .map(w=>reg.get(w.proto).label)).flat().sort().join('/')
      if(expected==='right wall')assert(['JBS1000/JBS1002','JDS1000/JDS1001'].includes(wall),wall)
      else assert(!wall&&at(42,-32)&&at(84,0))
      results.push({scenario,seed,id:o.id,map:m.id,wall,face:pair(face),path:W.route(s.start,face).length})
    }
  }
  assert.equal(results.length-start,scenario==='street'||root.maps.length===2?2:1)
}
for(const brief of ['shop','workshop'])for(let seed=271501;seed<=271508;seed++){
  for(const type of ['bays','plan']){
    const {root,metrics}=type==='bays'?build(lib,draw(brief,seed)):study(lib,brief,seed)
    verify(root,type+'/'+brief,seed)
    assert.equal(metrics.log.find(r=>r.label==='LOCKER6').mount,'right wall')
  }
}
for(const seed of [271501,271502]){
  verify(avenue(lib,seed).root,'street',seed)
  for(const kind of ['stairs','ladder'])verify(vertical(lib,seed,kind).root,kind,seed)
}
const seed=271501,d=draw('shop',seed),origin=[38,38]
const input=()=>shell(lib,pad(lib.ctx,d),d,origin)
const cursor=input(),m=cursor.m
const keep=new Set(m.objects.filter(o=>/^J[BD]S/.test(reg.get(o.proto).label))
  .map(o=>String(pair(W.hexAt(m,{x:o.x-84,y:o.y})))))
const log=furnish(lib,cursor,d,origin,keep)
assert.equal(log.find(e=>e.label==='LOCKER6').mount,'freestanding')
verify(P.create('gen02-fallback','Fallback',m),'fallback',seed,'freestanding')
const missing={...lib,parts:new Map(lib.parts)}
missing.parts.set('LOCKER6',sources.filter(({o})=>o.fitting.base.stops.length))
const padIn=pad(lib.ctx,d),before=structuredClone(padIn)
assert.throws(()=>build(missing,d,padIn),/Missing donor LOCKER6/)
assert.deepEqual(padIn,before)
assert.deepEqual(lib.parts.get('LOCKER6'),sources)
// A previous six-sided fitting retains its placement and reach behavior.
const old=structuredClone(sources[0].o)
old.action={verb:'Inspect '}
assert.equal(destination({o:old,p:reg.get(old.proto)}).fitting,undefined)
console.log(JSON.stringify(results,null,2))
