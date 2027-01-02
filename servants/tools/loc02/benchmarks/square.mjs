// Shared public facilities. Reserve their contacts before the street painter,
// yard deliveries and ENV01 scatter. Work faces are checked on the final mesh.
import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {pin} from '../../../mapper/loc02/ground.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {noise} from '../../../mapper/environment/soil.mjs'
import {leg} from '../../gen01/settlement/native.mjs'
import {utility,verifyWorks} from '../history/utilities.mjs'

export const at=(s,h)=>s.byHex.get(String(h))
export function clearRun(s,from,to,hold=[]){
  const busy=new Set([...s.map.exits.flatMap(e=>e.cells||[]),...hold].map(h=>at(s,h)))
  const path=leg(s,from,to,busy)
  assert(path.every(h=>at(s,h)&&!busy.has(at(s,h))),'Path overlaps a reserved contact')
  return path
}
export function walk(sc,from,to){
  const path=clearRun(sc,from,to)
  return {from,to,steps:path.length-1,exposed:path.filter(h=>!sc.roofCells.has(W.roomAddress(sc.map,at(sc,h)))).length}
}
export function equip({frame,reg,batch,checks},lot,type){
  const p=frame.plots.find(p=>p.id===lot)
  assert(p,'Missing public plot '+lot)
  return utility({...frame,poleFaces:checks},reg,batch,p,type,{order:3,power:true})
}
export function face(s,d,lot,role){
  const u=d.units.find(a=>a.lot===lot)
  const visit=u?.visits.find(v=>v.role===role)
  assert(visit&&at(s,visit.work)&&s.ids.has(visit.id),'No working '+lot+' / '+role)
  const o=s.ids.get(visit.id).o
  assert(!o.container&&!o.door,'Occupied control '+visit.id)
  return {visit,u,o}
}
export function source(s,d){
  const utility=d.yard.works.utility
  const [p]=verifyWorks(s,{...d,utility:[utility]})
  const o=s.ids.get(p.id).o
  assert(utility.active&&p.steps===p.back)
  return {o,p}
}
// Choose a clear part of the public way between two active frontages.
// The open patch is intentional. It need not coincide with the spawn.
export function plaza({frame,reg},from,to,span=3){
  const {m,nodes,rng}=frame,sc=W.compilePlay(m,reg),queue=[]
  const seed=rng.get('plaza')
  const ends=[from,to].map(id=>frame.plots.find(p=>p.id===id).apron)
  const taken=new Set(m.objects.map(o=>W.address(m,o)))
  const mid=ends[0].map((x,i)=>(x+ends[1][i])*.5)
  for(const g of nodes.values()){
    if(g.edge<span+1||g.lot||g.exclude||g.contaminated||g.pavement)continue
    const cost=Math.hypot(g.u-mid[0],g.v-mid[1])+g.slope*3+noise(seed,g.u,g.v,49)
    queue.push({center:[g.u,g.v],cost})
  }
  for(const {center,cost} of queue.sort((a,b)=>a.cost-b.cost)){
    const held=[]
    for(let x=-span;x<=span;x++)for(let y=-span;y<=span;y++)if(x*x+y*y<=span*span){
      const square=[center[0]+x,center[1]+y]
      const g=nodes.get(String(square))
      if(g.lot||g.exclude||g.contaminated||g.edge<1||taken.has(g.k)||!at(sc,pin(m,square)))continue
      held.push(g)
    }
    if(held.length<Math.PI*span*span*.88)continue
    if(!held.some(g=>g.k===String(center)))continue
    const h=pin(m,center)
    for(const g of held)g.keep=true
    return {center:pair(at(sc,h)),squares:held.map(g=>[g.u,g.v]),between:[from,to],span,cost}
  }
  throw Error('No clear public square between '+from+' and '+to)
}
