// Run against the two archived primary projects in the disposable release.
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import * as X from '../../../mapper/project.mjs'
import {effective,stops,validateFitting} from '../../../mapper/survey/furniture.mjs'
import {graph,editFurniture,revise,scaffold} from './city.mjs'
import {library} from './shell.mjs'

const [kit,dir,out]=process.argv.slice(2),ctx=library(kit),{reg}=ctx
for(const [place,i,extra,copy] of [['hamlet',0,[-42,-32],[42,-96]],['mine',2,[-42,32],[-42,32]]]){
  const g=graph(place,271101),f=scaffold(ctx,g)
  const read=()=>readFileSync(join(dir,'271101',place,'project.json'),'utf8')
  const initial=X.decode(read(),reg),map=initial.maps[i],ward=map.id
  const id=f.frames[i].units[0].receiver
  const entry=(root,k=id)=>root.maps[i].objects.find(o=>o.id===k)
  const original=entry(initial)
  const to=([dx,dy])=>{
    const h=W.hexAt(map,{x:original.x+dx,y:original.y+dy})
    return [h.col,h.row]
  }
  const update=(root,command)=>{
    const r=editFurniture(ctx,g,root,ward,{id,...command},f)
    assert(r.ok,r.reason)
    assert.equal(r.undo,root)
    assert.deepEqual(root.maps[i].survey.pins,r.root.maps[i].survey.pins)
    return r.root
  }
  const bad=cmd=>{
    const r=editFurniture(ctx,g,initial,ward,{id,...cmd},f)
    assert(!r.ok)
    assert.equal(r.root,initial)
    console.log('Rejected',r.reason)
  }
  bad({op:'move',to:map.spawn})
  bad({op:'delete'})
  bad({op:'copy',as:'duplicate',to:to([0,0])})
  bad({op:'move',to:to([-42,-32]),orientation:1})
  const base=original.fitting.base
  for(const bounds of [{stops:[]},{stops:[...base.stops,[1,0]]},{faces:[]},{bearing:[0,0]},{faces:[[84,0],[84,0]]}]){
    const o=structuredClone(original)
    o.fitting.override=bounds
    assert.throws(()=>validateFitting(o,reg.get(o.proto),map),/Furnishing/)
  }
  const moved=update(initial,{op:'move',to:to([-42,-32])})
  const bounds={stops:[...base.stops,extra],faces:[[84,0]]}
  const edited=update(moved,{op:'override',bounds})
  const reset=update(edited,{op:'reset'})
  assert.deepEqual(entry(moved),entry(reset))
  const text=X.encode(edited,reg)
  if(out)writeFileSync(join(out,place+'.json'),text,{mode:0o600})
  const opened=X.decode(out?readFileSync(join(out,place+'.json'),'utf8'):text,reg)
  assert.deepEqual(effective(entry(opened)),{...base,...bounds})
  const again=revise(ctx,g,opened,ward,271102)
  assert(again.ok,again.reason)
  assert.deepEqual(entry(again.root),entry(opened))
  const addition=update(initial,{op:'copy',as:'extra',to:to(copy)})
  assert.deepEqual(effective(entry(addition,'extra')),base)
  assert.equal(stops(entry(addition,'extra')).length,base.stops.length)
  const removed=update(addition,{op:'delete',id:'extra'})
  assert.deepEqual(removed.maps[i].objects,map.objects)
  assert.equal(X.encode(initial,reg),read())
  console.log(place,ward,id,'move, override, reset, undo, reopen, revise, copy, delete')
}
