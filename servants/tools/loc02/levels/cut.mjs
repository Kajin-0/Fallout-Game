import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {pin} from '../../../mapper/loc02/ground.mjs'
import {streams,sha} from '../inputs.mjs'
import {line,perimeter} from './courses.mjs'
import {seats} from '../../vert01/workshop.mjs'
import {flight} from './flight.mjs'

export const axis=(p,q,s=1)=>p.map((v,i)=>v+s*q[i])
export const point=h=>h.join()
const directions=[[1,0],[0,1],[-1,0],[0,-1]]

// A sinking claim has to admit independent ways off its lowest level.
// Pick the mouths first, well inside the surveyed field. One bore may
// advance past the other, but both entries must remain accessible.
export function bores(m,main,seed){
  const rng=streams(seed,'survey/')
  const origin=W.tileAt(m,W.hex(m,...main.anchor))
  const k=rng.get('first')%4,l=(k+(rng.get('turn')%2?1:3))%4
  const [a,b]=[k,l].map((d,i)=>directions[d].map(t=>t*(11+rng.get('length/'+i)%4)))
  return {seed,origin,a,b,seeds:rng.seeds}
}

export function galleries(plan,depth,kind='rock'){
  const stream=streams(plan.seed,'level/'+depth+'/')
  const pick=(tag,n)=>stream.get(tag)%n
  const isMine=kind==='rock'
  const {origin,a,b}=plan
  const rooms={},strokes=[],foot=new Set()
  const dig=(u,v,w,h)=>{
    for(let x=u;x<u+w;x++)for(let y=v;y<v+h;y++)foot.add([x,y].join())
  }
  function lot(id,delta,purpose,sizes){
    const h=axis(origin,delta)
    const dims=sizes||[0,1].map(k=>5+pick(id+'/span/'+k,4))
    const left=dims.map((d,k)=>Math.floor(d/2)+(isMine?pick(id+'/cut/'+k,2)-1:0))
    const corner=axis(h,left,-1)
    const spot=rooms[id]={id,center:h,purpose,dims,corner,links:[]}
    dig(...corner,...dims)
    return spot
  }
  function drill(id,j){
    const u=rooms[id],v=rooms[j]
    assert(u&&v&&u!==v&&!u.links.includes(j))
    u.links.push(j);v.links.push(id)
    const dx=v.center[0]-u.center[0],dy=v.center[1]-u.center[1]
    assert(!dx!==!dy,'Misaligned headings')
    const width=kind==='works'?4:kind==='drain'||isMine&&dx?3:3+pick('bore/'+id+'/'+j,2)
    const o=Math.floor(width/2)
    if(dx&&isMine){
      // At the east end of a chamber the return needs one full bearing
      // above the heading for the CA027 closure at the inside corner.
      const west=dx>0?u:v
      const gap=west.center[1]-west.corner[1]-o
      if(gap>0&&gap<2){
        west.corner[1]--
        west.dims[1]++
        dig(...west.corner,...west.dims)
      }
    }
    const rect=[Math.min(u.center[0],v.center[0])-(dx?0:o),
      Math.min(u.center[1],v.center[1])-(dy?0:o),dx?Math.abs(dx)+1:width,dy?Math.abs(dy)+1:width]
    dig(...rect)
    strokes.push({from:id,to:j,rect,width})
  }
  const side=pick('survey',2)?a:b,tail=side===a?b:a
  lot('shaft',[0,0],'landing',[8,8])
  lot('haul',a,'transfer',[6+pick('cage',3),7])
  lot('air',b,'return',plan.bank?[10,10]:[7,6+pick('vent',2)])
  drill('shaft','haul');drill('shaft','air')
  lot('bend',axis(a,b),isMine?'support':'crosshead')
  drill('haul','bend');drill('bend','air')
  const role=isMine?'face':'duty'
  lot('blind',side.map(v=>-v),role);drill('blind','shaft')
  if(isMine||kind==='works'){
    lot('west',tail.map(v=>-v),'supply')
    drill('west','shaft')
    const probe=pick('extension',4)
    if(probe===0){
      lot('spur',axis(tail,side,-1),role);drill('spur','blind')
    }else if(probe===1){
      lot('spur',axis(a,b).map(v=>-v),role);drill('west','spur')
    }else if(probe===2){
      lot('spur',axis(side,tail,-1),role);drill('spur','west')
      drill('spur',side===a?'haul':'air')
    }
  }
  if(plan.gallery&&!isMine&&kind!=='works'){
    // A refuge can carry a reserve store opposite the existing spur.
    // Sometimes a second cross-passage lets staff cycle behind it.
    const system=pick('stores',3)
    if(system){
      lot('stores',tail.map(v=>-v),'supply')
      drill('stores','shaft')
      if(system===2){
        lot('branch',axis(side,tail,-1),'inspection')
        drill('stores','branch')
        drill('branch',side===a?'haul':'air')
      }
    }
  }
  const {bounds}=perimeter(foot)
  const leaves=Object.values(rooms).filter(t=>t.links.length===1).map(t=>t.id)
  const cycles=strokes.length-Object.keys(rooms).length+1
  assert(leaves.length&&cycles>0)
  return {rooms,strokes,foot,proof:{rooms,strokes,leaves,cycles,bounds,seeds:stream.seeds,
    outline:sha([...foot].sort())}}
}
export function excavate(reg,batch,plan,z,id,title,family){
  const {rooms,foot,proof}=galleries(plan,z,family)
  const w=line(reg,batch,{id,title,family,z,foot,center:plan.origin,phase:plan.seed%11})
  const point=W.compilePlay(w.m,reg)
  assert(!point.islands.length,'Severed gallery')
  Object.assign(w.proof,proof,{map:id,visits:[],pads:{}})
  return {...w,reg,rooms,foot,keep:new Set()}
}
export function anchor(g,key){
  return pin(g.m,g.rooms[key].center)
}
export function station(g,h,method,id){
  const c=W.hex(g.m,...h)
  const choices=new Set([[c.x,c.y].join()])
  const candidate=seats({...g,d:{bays:[]}},-1,method,id+'-fixture',choices,{gallery:true}).next().value
  assert(candidate,'Missing '+method+' access for '+id+' at '+h)
  const main=candidate.install()
  g.proof.pads[id]=main
  if(!g.main){
    g.main=main
    g.m.spawn=main.landing
    g.proof.main=main
  }
  return {m:g.m,main}
}
export function shaft(from,to,h,id){
  const top=station(from,h,'down',id)
  const bottom=station(to,h,'up',id)
  flight(id,top,bottom)
}
