// Authoring only. Replay the same local changes against the immutable
// assembly before comparing an edited project with its reservations.
import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {stops,validateFitting} from '../../../mapper/survey/furniture.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {roofAt} from '../../../mapper/render.mjs'

const operations={move:['to'],copy:['to','as'],delete:[],override:['bounds'],reset:[]}
export function applyFitting(map,reg,units,request){
  const {id,op,to,as,orientation=0}=request
  assert(Object.hasOwn(operations,op)&&Object.keys(request).every(k=>
    ['id','op','orientation',...operations[op]].includes(k)),'Unknown fitting operation')
  assert(orientation===0,'The requested orientation has no certified artwork')
  const index=map.objects.findIndex(o=>o.id===id),old=map.objects[index]
  assert(old?.fitting&&map.streetBounds&&!map.survey.source,'Use an intrinsic detached fitting')
  const unit=units.find(u=>u.members.includes(id))
  assert(unit,'Unknown assembly')
  const o=structuredClone(old)
  if(op==='delete'){
    assert(unit.receiver!==id,'Required receiver')
    unit.members.splice(unit.members.indexOf(id),1)
    map.objects.splice(index,1)
  }else{
    if(op==='copy'){
      assert(W.validId(as)&&!map.objects.some(o=>o.id===as),'Invalid or duplicate ID')
      o.id=as
      unit.members.push(as)
    }
    if(op==='override'){
      assert(request.bounds&&Object.keys(request.bounds).length,'Empty override')
      o.fitting.override=structuredClone(request.bounds)
    }
    if(op==='reset')delete o.fitting.override
    if(op==='move'||op==='copy'){
      assert(Array.isArray(to)&&to.length===2&&to.every(Number.isInteger),'Expected a native hex')
      const {x,y}=W.hex(map,...to)
      Object.assign(o,{x,y})
    }
    validateFitting(o,reg.get(o.proto),map)
    const sc=W.compilePlay(map,reg)
    const owned=new Set([pair(W.hexAt(map,old)),...stops(old)].map(String))
    const reserved=new Set(map.survey.pins.map(String))
    for(const other of map.objects)if(other!==old||op==='copy'){
      if(other.solid||other.door)reserved.add(String(pair(W.hexAt(map,other))))
      for(const h of stops(other))reserved.add(String(h))
    }
    for(const h of [map.spawn,...map.landscapeInput.routes.flat(),...map.landscapeInput.work,
      ...map.landscapeInput.keep,...map.exits.flatMap(e=>e.cells)])reserved.add(String(h))
    for(const h of [pair(W.hexAt(map,o)),...stops(o)]){
      if(op!=='copy'&&owned.has(String(h)))continue
      const c=sc.byHex.get(String(h))
      assert(c&&!reserved.has(String(h))&&roofAt(sc,c).has(unit.id),'Blocked or outside original room')
      assert(!map.landscapeInput.brushLocks?.includes(W.address(map,c)),'Locked destination')
    }
    map.objects.splice(index,op==='copy'?0:1,o)
  }
  const edits=map.furnishingEdits??=[]
  assert(edits.length<128,'Edit list full')
  edits.push(structuredClone(request))
}

export function editedFrame(ctx,frame,map){
  if(!map.furnishingEdits)return frame
  const f=structuredClone(frame)
  for(const command of map.furnishingEdits)applyFitting(f.fixed,ctx.reg,f.units,command)
  return f
}
