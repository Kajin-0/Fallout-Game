// Detached authoring. Inherit the R02 local stops and pivot from the part.
// Contact cells are recomputed from the actual walk mesh after placement.
import * as W from '../world.mjs'
import {effective,stops,validateFitting} from '../survey/furniture.mjs'
import {roofAt} from '../render.mjs'
import {pair} from '../environment/plan.mjs'

const require=(ok,msg)=>{if(!ok)throw Error(msg)}
const same=(a,b)=>String(a)===String(b)
const valid=h=>Array.isArray(h)&&h.length===2&&h.every(Number.isSafeInteger)
const coord=(m,o)=>pair(W.hexAt(m,o))
const shape=(m,o)=>[coord(m,o),...stops(o)]
const at=(sc,h)=>sc.byHex.get(String(h))
const comparable=o=>[o.x,o.y,JSON.stringify(o.fitting)].join('/')

export function bearing(sc,id){
  const entry=sc.ids.get(id)
  require(entry?.o.fitting,'Choose a signed fitting.')
  const {o,flags,p}=entry
  const {faces,bearing}=effective(o)
  const point=([x,y])=>coord(sc.map,{x:o.x+x,y:o.y+y})
  const solid=shape(sc.map,o)
  const approach=faces.map(point).filter(h=>at(sc,h)&&!W.blocker(sc.layers.interact,at(sc,h),o,o.id))
  return {id,art:p.label,solid,bearing:bearing&&point(bearing),faces:faces.map(point),approach,
    channels:{move:flags.move,interact:flags.interact,sight:flags.sight,shot:flags.shot,light:flags.light,cover:flags.cover}}
}
export function register(sc){
  return sc.map.objects.filter(o=>o.fitting).map(o=>bearing(sc,o.id))
}

function labels(sc){
  const result=new Map()
  for(const [key,c]of sc.byHex){
    if(result.has(key))continue
    const group=new Set([c])
    for(const p of group){
      result.set(String(pair(p)),key)
      for(const n of p.near)group.add(n)
    }
  }
  return result
}
// Compare the partition on every retained cell. This detects a split or
// bypass even when a second change cancels the total component count.
function sameRooms(a,b){
  const matching=(left,right)=>{
    const seen=new Map()
    for(const [key,x]of left){
      const y=right.get(key)
      if(y===undefined)continue
      require(!seen.has(x)||seen.get(x)===y,'This move splits a route or opens a bypass.')
      seen.set(x,y)
    }
    require(seen.size===new Set(left.values()).size,'Lost or isolated work space.')
    return seen
  }
  matching(b,a)
  return matching(a,b)
}
function preserved(m){
  const p=m.landscapeInput||{},keys=[m.spawn,...(m.survey.pins||[]),...(p.keep||[]),...(p.work||[]),
    ...(p.routes||[]).flat(),...m.exits.flatMap(e=>[e.cell,...(e.cells||[])]),
    ...m.actors.map(a=>a.cell||coord(m,a)),...(m.reservedWork||[])]
  return new Set(keys.filter(Boolean).map(String))
}
export function checkMove(before,map,reg){
  require(before.map.id===map.id&&map.survey&&!map.survey.source,'Use a detached native plan.')
  const moved=map.objects.filter(o=>o.fitting&&before.ids.get(o.id)?.o.fitting&&
    comparable(o)!==comparable(before.ids.get(o.id).o))
  if(!moved.length)return
  const avoid=preserved(map)
  const doors=map.objects.filter(o=>o.door)
  const fixed=map.objects.filter(o=>!moved.includes(o)&&o.solid)
  for(const o of fixed)for(const h of shape(map,o))avoid.add(String(h))
  for(const o of moved)validateFitting(o,reg.get(o.proto),map)
  const after=W.compilePlay(map,reg)
  const a=labels(before),b=labels(after),rooms=sameRooms(a,b)
  for(const o of moved){
    const old=before.ids.get(o.id).o
    const oldWork=bearing(before,o.id).approach
    require(oldWork.length,'No prior working side. Undo the obstruction first.')
    const room=a.get(String(oldWork[0]))
    const existing=shape(map,old).map(String)
    const next=bearing(after,o.id)
    require(next.approach.some(h=>b.get(String(h))===rooms.get(room)),'No legal approach in this room.')
    const group=roofAt(before,at(before,oldWork[0]))
    for(const h of next.solid){
      const key=String(h)
      if(!existing.includes(key)){
        const c=at(before,h)
        require(c&&!avoid.has(key)&&a.get(key)===room&&
          [...group].every(id=>roofAt(before,c).has(id)),'Blocked, reserved or outside this room.')
        for(const set of ['lock','brushLocks'])require(!map.landscapeInput?.[set]?.includes(W.address(map,c)),'Locked floor.')
        require(doors.every(d=>W.hexDistance(d,c)>1),'Leave the doorway clear.')
      }
      avoid.add(key)
    }
  }
  for(const item of register(after)){
    const old=before.ids.get(item.id)
    if(!old?.o.fitting)continue
    const w=bearing(before,item.id)
    if(w.approach.length)require(item.approach.length,'No usable face for '+item.id)
  }
  return after
}

// This command prepares a copy. The editor adds exactly one undo record after
// it and all the other authoring checks succeed.
export function changeFitting(m,request){
  const {id,op,cell}=request
  const o=m.objects.find(o=>o.id===id)
  require(o?.fitting&&m.survey&&!m.survey.source&&
    ['move','use','extend','reset'].includes(op),'Invalid fitting command.')
  require(Object.keys(request).every(k=>['id','op'].includes(k)||k==='cell'&&op!=='reset'),'Unknown key.')
  if(op==='reset'){delete o.fitting.override;return}
  require(valid(cell),'Choose a native hex.')
  const {x,y}=W.hex(m,...cell)
  if(op==='move'){Object.assign(o,{x,y});return}
  const delta=[x-o.x,y-o.y]
  if(op==='use'){
    require(o.fitting.base.faces.some(p=>same(p,delta)),'Unsupported approach.')
    o.fitting.override={...o.fitting.override,faces:[delta]}
  }else{
    require(!effective(o).faces.every(p=>same(p,delta)),'Required operating face.')
    o.fitting.override={...o.fitting.override,stops:[...effective(o).stops,delta]}
  }
}
export function refit(m,reg,request){
  const next=structuredClone(m)
  changeFitting(next,request)
  checkMove(W.compilePlay(m,reg),next,reg)
  return next
}
