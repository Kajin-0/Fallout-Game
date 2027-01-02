// Public walks are part of a working parcel. Plan against the finished
// street, including actual shifts, gate positions and incoming passengers.
import assert from 'node:assert/strict'
import * as W from '../../mapper/world.mjs'
import {key,pair,name} from '../../mapper/environment/plan.mjs'
import {palette,noise} from '../../mapper/environment/soil.mjs'
import {pin} from '../../mapper/loc02/ground.mjs'
import {seat} from '../gen02/modular/native.mjs'
import {fencing} from '../loc02/interiors/pen.mjs'
import {ring} from './margins.mjs'

const delivery=['BOXES1','BOXES2','BOXES3','BOXES4','CRATE1']
const returns=['BARREL3','BARREL4','BRL1000','BRL2000']
const workshop=['NJUNK5','NJUNK6','TIRS000']
const refuse=['TRASHCN']
const press=['NEWSP1','NEWSP4','NEWSP5','NEWSP6']
const inRect=([u,v],[l,t,r,b])=>l<=u&&u<=r&&t<=v&&v<=b
const separation=(a,b)=>W.hexDistance(a,b)
const clamp=(x,min,max)=>Math.max(min,Math.min(x,max))

// The straight NEWR2 section has three road courses and two courses of
// sidewalk on each side. Only use hardware observed with this orientation.
export function fixture(tile){
  switch(tile){
    case 'curb02':return ['FIREHY','MAILBX']
    case 'curb08':return ['FIREHY']
    case 'curb14':return ['STOP2']
    case 'curb13':return ['STOP1']
    default:return []
  }
}
function stock(batch,reg){
  const parts=new Map()
  for(const site of ['reddown','newr2','modmain','klamall']){
    for(const o of batch.site(site).objects){
      const p=reg.get(o.proto)
      if(o.solid&&!o.sight&&!o.lamp&&!o.action&&!o.door&&!o.onRoof&&p?.defaultSolid&&
        p.layer==='props'&&!parts.has(p.label))parts.set(p.label,o)
    }
  }
  return parts
}

export function sideUse(form,active){
  if(!active)return [refuse,workshop]
  switch(form){
    case 'workshop':case 'shopfloor':case 'shed':case 'garage':return [workshop,returns,delivery]
    case 'saloon':case 'pantry':case 'cookhouse':return [returns,delivery,refuse]
    case 'warehouse':case 'trading-post':case 'depot':return [delivery,returns,delivery]
    case 'home':case 'shack':case 'tenement':return [refuse,returns]
    default:return [delivery,refuse]
  }
}

// Project a point on a straight walk back onto an actual lot on its own
// side. A gap or cross street beyond the corner never serves as a frontage.
export function frontage(point,center,plots){
  const [u,v]=point
  const along=Math.abs(v-center[1])<Math.abs(u-center[0])?0:1
  const across=1-along,sign=Math.sign(point[across]-center[across])
  let result
  for(const p of plots){
    const box=p.rect
    const near=box[across+(sign<0?2:0)]
    const depth=(near-point[across])*sign
    const a=point[along],gap=Math.abs(a-clamp(a,box[along],box[along+2]))
    if(depth<0||depth>10||gap>3)continue
    const score=depth+gap*2
    if(!result||result.score>score)result={p,depth,along,sign,score,gap}
  }
  return result
}

function protectedSpace(m,d,flights){
  const mask=new Set(),squares=new Set()
  const add=(h,r=0)=>{
    if(!h)return
    const start=W.hex(m,...h)
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
      const c=W.hex(m,start.col+i,start.row+j)
      if(separation(c,start)<=r)mask.add(key(c))
    }
  }
  add(m.spawn,4)
  for(const line of d.lines)for(const pos of line.path){
    squares.add(String(pos))
    add(pin(m,pos),1)
  }
  for(const y of m.reservedWork||[])add(y,1)
  for(const p of d.front){
    add(p.exterior,3)
    for(const a of [p.apron,p.yard,p.service])if(a)add(pin(m,a),2)
  }
  for(const e of Object.values(d.edges)){
    for(const h of [e.landing,...e.grid,...e.seats])add(h,4)
  }
  for(const e of flights.filter(e=>e.map===m.id))
    for(const h of [e.work,e.arrival,e.peer,...e.path])add(h,2)
  for(const e of d.lamps)for(const h of [e.pole,e.marker])add(h,2)
  for(const a of m.actors){
    const cells=[...(a.patrol||[]),...(a.shifts||[]).flatMap(s=>s.cell?[s.cell]:[])]
    if(!cells.length)cells.push(pair(W.hexAt(m,a)))
    for(const h of cells)add(h,2)
  }
  for(const p of d.yard?.pens||[]){
    const [u,v]=p.origin
    for(let i=u-1;i<=u+p.width+1;i++)for(let j=v-1;j<=v+p.height+2;j++)squares.add(i+','+j)
    for(const h of [p.apron,p.mouth,p.destination,p.service])add(h,3)
  }
  for(const o of m.objects){
    if(o.onRoof)continue
    add(pair(W.hexAt(m,o)),o.door||o.action?2:o.solid||o.lamp?1:0)
  }
  return {mask,squares}
}

// Carry a pavement into a facing door or loading pad. Stop the entire
// course at the first incompatible tile. Keep every original wall support.
function walks(m,d,reg,reserved,native){
  const print=palette(reg)('curb16'),changed=new Set()
  for(const p of d.front){
    for(const end of [p.wall,p.service]){
      if(!end)continue
      const [l,t,r,b]=p.rect
      const side=end[1]>=(b+t)/2?1:-1
      const v0=side>0?b:t
      const span=(d.center[1]-v0)*side-3
      if(span<1||span>8)continue
      const half=end===p.service?2:span<=3?3:1
      for(let u=Math.max(l,end[0]-half);u<=Math.min(r,end[0]+half);u++){
        const mouth=u+','+(v0+side*span)
        if(native(mouth)!=='curb16')continue
        const course=[]
        for(let i=0;i<span;i++){
          const a=[u,v0+i*side],k=String(a)
          if(!/^edg/.test(native(k))||d.front.some(q=>p!==q&&inRect(a,q.rect))||reserved.has(k))break
          course.push(k)
        }
        if(course.length===span)for(const k of course)changed.add(k)
      }
    }
  }
  for(const k of changed)m.terrain[k]=print
  return [...changed]
}

export function composeStreet(m,reg,batch,d,seed,conditions={},flights=[]){
  const scene=W.compilePlay(m,reg)
  const native=k=>name(reg,m.terrain[k])
  const {mask,squares}=protectedSpace(m,d,flights)
  const prior=m.objects.length
  const active=conditions.occupancy!=='abandoned'&&conditions.scarcity!=='empty'
  const [x,y]=d.center,[l,t,r,b]=d.bounds
  const bank=stock(batch,reg),candidates=new Map(),used=new Set(),placed=[],groups=[]
  const guard=new Set()
  for(const p of d.yard?.pens||[]){
    const [u,v]=p.origin
    for(let i=u-1;i<=u+p.width+1;i++)for(let j=v-1;j<=v+p.height+2;j++)guard.add(i+','+j)
  }
  for(const o of m.objects)if(o.action||o.door||o.lamp)guard.add(W.address(m,o))
  const paving=walks(m,d,reg,guard,native)
  const rails=yardRails(scene,d,seed,{mask,squares},fencing(reg,batch),used)
  for(const h of rails.flatMap(row=>row.cells))placed.push(W.hex(m,...h))
  const utilityArms=new Set()
  const extensions=new Set(paving)
  for(const c of scene.cells){
    if(c.near.length!==6||mask.has(key(c))||scene.roofCells.has(W.roomAddress(m,c)))continue
    const pos=W.tileAt(m,c),[u,v]=pos,k=String(pos)
    if(squares.has(k)||Math.min(u-l,r-u,v-t,b-v)<3)continue
    const tile=native(k)
    if(!/^curb/.test(tile))continue
    const side=frontage(pos,d.center,d.front)
    const corner=fixture(tile),hub=Math.max(Math.abs(x-u),Math.abs(y-v))
    if(!corner.length&&(!side||tile!=='curb16'||hub<5))continue
    if(extensions.has(k))continue
    const roll=i=>noise(seed,c.col,c.row,i)
    candidates.set(c,{c,k,tile,side,corner,hub,roll})
  }
  const tally={}
  function place(v,labels,group){
    if(used.has(v.c)||!ring(v.c,used))return false
    const list=labels.filter(k=>bank.has(k))
    if(!list.length)return false
    const label=list[Math.floor(v.roll(11)*list.length)]
    const {proto,solid,sight}=bank.get(label),{x,y}=v.c
    const id='frontage-'+v.c.col+'-'+v.c.row
    group.id??=id
    m.objects.push({id,proto,x,y,solid,sight,bundle:group.id})
    used.add(v.c)
    group.pieces.push({id,label,cell:pair(v.c),support:v.tile})
    tally[label]=(tally[label]||0)+1
    return true
  }
  function begin(v,kind,list){
    const group={kind,lot:v.side?.p.id,pieces:[]}
    if(!place(v,list,group))return
    groups.push(group)
    placed.push(v.c)
    return group
  }
  const order=[...candidates.values()].sort((a,b)=>a.roll(3)-b.roll(3))
  // Fixtures belong to the verge of their native street section. Leave
  // the interior part of the sidewalk free for pedestrians.
  for(const v of order){
    if(!v.corner.length||placed.some(c=>separation(c,v.c)<11))continue
    const [u,w]=W.tileAt(m,v.c)
    const arm=Math.abs(u-x)>Math.abs(w-y)?(u<x?'W':'E'):(w<y?'N':'S')
    const labels=v.corner.filter(id=>id.startsWith('STOP')?v.hub<=6:
      id==='MAILBX'?active&&v.side&&!tally[id]:v.hub>6&&v.side&&!utilityArms.has(arm))
    const item=labels.length&&begin(v,'utility',labels)
    if(item&&item.pieces[0].label==='FIREHY')utilityArms.add(arm)
  }
  const counters=new Map(),previous=new Map()
  for(const v of order){
    if(v.corner.length||placed.some(c=>separation(c,v.c)<6+Math.floor(v.roll(9)*3)))continue
    const {p,along,depth}=v.side
    if(depth>7&&v.roll(7)>.25)continue
    const n=counters.get(p.id)||0
    const span=p.rect[2]-p.rect[0]+p.rect[3]-p.rect[1]
    if(n>=Math.ceil(span/(active?4:8)))continue
    const services=sideUse(p.form.type,active)
    const last=previous.get(p.id)
    const choices=services.filter(list=>list!==last)
    const news=active&&n===0&&p.service&&v.roll(42)<.42
    const stock=news?press:choices[Math.floor(v.roll(23)*choices.length)]
    previous.set(p.id,stock)
    const kind=news?'news':stock===returns?'drums':stock===delivery?'freight':stock===refuse?'waste':'salvage'
    const group=begin(v,kind,stock)
    if(!group)continue
    counters.set(p.id,n+1)
    if(news||stock===refuse)continue
    const neighbors=v.c.near.map(c=>candidates.get(c)).filter(q=>
      q&&!q.corner.length&&q.side.p===p&&q.side.along===along)
    neighbors.sort((a,b)=>a.roll(22)-b.roll(22))
    const size=stock===delivery&&active&&v.roll(10)<.35?3:2
    for(const q of neighbors){
      if(group.pieces.length>=size)break
      place(q,stock===returns?delivery:stock,group)
    }
  }
  const after=W.compilePlay(m,reg)
  const seen=new Set()
  for(const o of m.objects.slice(prior)){
    const h=key(W.hexAt(m,o)),cell=scene.byHex.get(h)
    assert(!mask.has(h)&&!seen.has(h)&&used.has(cell),'Unreserved street contact '+o.id)
    const {flags}=after.ids.get(o.id)
    assert(flags.move&&!flags.sight&&!flags.light&&!after.byHex.has(h),'Changed street channel '+o.id)
    seen.add(h)
  }
  assert.equal(scene.cells.length-after.cells.length,seen.size,'Street cut a walking component')
  return {seed,paving,groups,rails,pieces:used.size,tally}
}

// Short open rails define the edge of a yard, never a closed pen or a
// substitute for a gate. Use uninterrupted straight members from the
// registered fence course. No invisible corner stops or rotated sprites.
export function railSeats(m,origin,along,bays){
  return Array.from({length:2*bays},(_,j)=>{
    const pos=along===0?seat(m,origin,j,-(j%2)):seat(m,origin,0,j)
    return {pos,label:along===0?'FEN'+(7000+j%2):'FEN'+(2000+1-j%2)}
  })
}
function yardRails(scene,d,seed,{mask,squares},parts,used){
  const {map:m,reg}=scene,[l,t,r,b]=d.bounds
  const free=new Map(),rails=[]
  for(const c of scene.cells){
    const a=W.address(m,c),p=W.tileAt(m,c)
    if(!mask.has(key(c))&&!squares.has(a)&&c.near.length===6&&
        Math.min(p[0]-l,r-p[0],p[1]-t,b-p[1])>=3&&
        !d.front.some(q=>inRect(p,q.rect))&&/^edg/.test(name(reg,m.terrain[a]))&&
        !scene.roofCells.has(W.roomAddress(m,c)))free.set(key(c),c)
  }
  for(const p of d.front){
    const [left,top,right,bottom]=p.rect
    const [u,v]=p.service||p.yard
    const options=[]
    // A loading or wash yard can have a rear rail and a side return.
    // Leave the apron, service approach and both ends open.
    for(const axis of [0,1]){
      for(const lane of [-1,1])for(let gap=1;gap<=4;gap++){
        const across=axis===0?(lane<0?top-gap:bottom+gap):(lane<0?left-gap:right+gap)
        const lo=axis===0?left:top,hi=axis===0?right:bottom
        for(let s=lo;s<=hi-2;s++){
          const origin=axis===0?[s,across]:[across,s]
          const length=Math.min(hi-s,4)
          for(let bays=length;bays>=2;bays--){
            const mid=[...origin]
            mid[axis]+=bays/2
            const dist=Math.min(Math.hypot(mid[0]-u,mid[1]-v),
              Math.hypot(mid[0]-p.yard[0],mid[1]-p.yard[1]))
            if(dist>Math.max(6,(hi-lo)*.6))continue
            const run=railSeats(m,origin,axis,bays)
            const cells=run.map(({pos})=>free.get(key(W.hexAt(m,pos))))
            if(cells.some(c=>!c))continue
            const score=dist*.32-bays+noise(seed,...origin,57)*2
            options.push({score,axis,cells,run})
            break
          }
        }
      }
      const best=options.filter(o=>o.axis===axis).sort((a,b)=>a.score-b.score).find(o=>{
        const trial=new Set(used)
        for(const c of o.cells){
          if(used.has(c)||c.near.some(n=>used.has(n))||!ring(c,trial))return false
          trial.add(c)
        }
        return true
      })
      if(!best)continue
      const bundle='rail-'+p.id+'-'+axis
      for(const [i,{pos,label}]of best.run.entries()){
        const proto=parts.get(label)
        if(!proto)throw Error('Missing rail register '+label)
        m.objects.push({id:bundle+'-'+i,proto,...pos,bundle,solid:true,sight:false})
        used.add(best.cells[i])
      }
      rails.push({lot:p.id,bundle,axis,cells:best.cells.map(pair)})
      if(!p.service)break
    }
  }
  return rails
}
