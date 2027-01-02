import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {pin} from '../../../mapper/loc02/ground.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {at,face} from './square.mjs'

// A horizontal half-ray through a *sealed* room cuts the outside graph.
// The extra bit in the search is the intersection parity. Odd winding of
// the closed walk proves the two paths pass on opposite sides of a block.
// Half-open intervals count a vertex once and ignore horizontal runs.
export function cuts(a,b,point){
  if((a.y>point.y)===(b.y>point.y))return 0
  return Number(a.x+(b.x-a.x)*(point.y-a.y)/(b.y-a.y)>point.x)
}
export function winding(path,p){
  return path.slice(1).reduce((n,c,i)=>n^cuts(path[i],c,p),0)
}
export function around(from,to,p,parity,avoid){
  const prev=[new Map([[from,null]]),new Map()]
  const want={cell:to,side:parity}
  const queue=[{cell:from,side:0}]
  for(const here of queue){
    if(here.cell===want.cell&&here.side===want.side){
      const out=[]
      for(let t=here;t;t=prev[t.side].get(t.cell))out.push(t.cell)
      return out.reverse()
    }
    for(const next of here.cell.near){
      if(avoid.has(next))continue
      const side=here.side^cuts(here.cell,next,p)
      if(!prev[side].has(next)){
        prev[side].set(next,here)
        queue.push({cell:next,side})
      }
    }
  }
}

export function circuit(sc,from,to,broken){
  const {map:m}=sc
  const a=at(sc,from),b=at(sc,to)
  const keep=new Set(m.exits.flatMap(e=>e.cells||[]).map(h=>at(sc,h)))
  const first=[a,...W.route(a,b,{occupied:keep})]
  assert(first.length>9,'No significant street separation')
  const options=[]
  for(const r of broken){
    const p=at(sc,r.sealed[0].cell)
    assert(p&&!sc.cells.includes(p),'Witness room must stay inaccessible')
    const direction=winding(first,p)
    for(const radius of [2,0]){
      const avoid=new Set(keep),buffer=new Set(first.slice(5,-5))
      for(let i=0;i<radius;i++)for(const c of [...buffer])for(const n of c.near)buffer.add(n)
      for(const t of buffer)avoid.add(t)
      const back=around(b,a,p,1-direction,avoid)
      if(!back)continue
      assert(winding([...first,...back.slice(1)],p)===1)
      const seen=new Set(first),repeat=back.length-new Set(back).size
      const overlap=back.slice(1,-1).filter(c=>seen.has(c)).length
      assert(back.every(c=>!buffer.has(c)))
      options.push({out:first.map(pair),back:back.map(pair),overlap,repeat,witness:r.lot,cell:pair(p),radius})
      break
    }
  }
  const best=options.sort((a,b)=>a.repeat-b.repeat||b.radius-a.radius||a.back.length-b.back.length)[0]
  assert(best,'No second street around an intact core')
  return best
}
export const providence={
  title:'Old Providence',profile:'blasted_row',bounds:[20,23,80,77],
  history:'The market fronts were torn off. The clinic and lodging house still open on opposite sides of the block.',
  wards:[{id:'square',position:[0,0],name:'Clinic row',uses:['surgery','grocer','hostel','motor']}],
  work:'salvage',resource:'shelter',
  purpose:{surgery:'clinic',hostel:'hotel',grocer:'shop',motor:'garage'},
  damage:{grocer:2,motor:4},
  journeys:[{role:'public',stops:['surgery','grocer','hostel','motor']}],
  staff:[
    ['surgery','Field nurse','triage','care','Nicolette','F'],
    ['hostel','Doorman','reception',null,'Rudolf','M']
  ],
  conditions:{occupancy:'sparse',maintenance:'patched',scarcity:'empty',technology:'salvaged'},
  walk:'Find the clinic and lodging house. Return around the sealed block. Inspect salvage at two open fronts.',
  setup({ward}){
    const {m,d,sc}=ward('square')
    assert.equal(d.breaches.length,2)
    const from=id=>pin(m,d.front.find(f=>f.id===id).apron)
    const loop=circuit(sc,from('surgery'),from('hostel'),d.breaches)
    const lodgings=face(sc,d,'hostel','reception'),clinic=face(sc,d,'surgery','triage')
    return {loop,landmarks:[clinic.visit,lodgings.visit].map(s=>s.id),scars:d.breaches.map((r,i)=>({
      lot:r.lot,id:r.fixtures[0].id,through:r.through,face:d.proof.remnants[i].face,
      lost:r.broken.length,caps:r.caps.length,sealed:r.sealed.map(k=>k.cell)}))}
  }
}
