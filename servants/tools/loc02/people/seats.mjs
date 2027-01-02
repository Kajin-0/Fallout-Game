import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {returnsTo} from '../../../mapper/loc02/clearance.mjs'
import {pin} from '../../../mapper/loc02/ground.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {bearing} from '../../../mapper/loc02/working.mjs'
import {roofAt} from '../../../mapper/render.mjs'

const at=(s,h)=>s.byHex.get(String(h))
const by=(m,h)=>W.hex(m,...h)
const fit=(s,h)=>at(s,h)?.near.length||0

// A bed has its own art-relative use positions. Match the most constrained
// first. As the aisle fills, a split cannot be repaired by adding a sleeper.
export function berthMatch(list,canExit=()=>true){
  const used=new Set(),result=new Map()
  const ordered=list.slice().sort((a,b)=>a.choices.length-b.choices.length)
  function bind(i){
    if(i>=ordered.length)return true
    const item=ordered[i]
    for(const h of item.choices){
      const key=String(h)
      if(used.has(key))continue
      used.add(key)
      result.set(item.id,h)
      if(canExit(result)&&bind(i+1))return true
      result.delete(item.id)
      used.delete(key)
    }
    return false
  }
  assert(bind(0),'Cannot assign independent sleep positions near '+ordered[0]?.id)
  return result
}

export function bedSeats(s,d,records){
  const closed=new Set(d.units.flatMap(u=>u.links.flatMap(l=>[l.a,l.b,l.mouth].map(String))))
  const beds=records.map(b=>({...b,choices:bearing(s,b.id).approach
    .filter(h=>!closed.has(String(h))).sort((a,b)=>fit(s,b)-fit(s,a))}))
  const {units,auxiliary:reserve}=d
  for(const lot of new Set(beds.map(b=>b.lot))){
    const u=units.find(u=>u.lot===lot)
    const list=beds.filter(b=>b.lot===lot)
    const ports=u.links.flatMap(l=>[l.a,l.b]).map(h=>at(s,h))
    const assignments=berthMatch(list,r=>{
      const occupied=new Set([...r.values()].map(h=>at(s,h)))
      const exit=new Set(ports.filter(c=>!occupied.has(c)&&c&&!s.cells.includes(c)))
      for(const c of exit)for(const n of c.near)if(!occupied.has(n))exit.add(n)
      if(reserve&&u.visits.some(v=>occupied.has(at(s,v.staff))&&
        [v.work,v.companion].some(h=>!exit.has(at(s,h)))))return false
      return [...occupied].every(c=>c.near.some(n=>exit.has(n)))
    })
    for(const b of list)b.cell=assignments.get(b.id)
  }
  return beds
}

export function seats(s,d,ward,flights){
  const m=s.map
  m.dutyDoors=[]
  const busy=new Set(),claimed=new Set()
  const keep=h=>busy.add(String(h))
  const claim=(h,use)=>{
    assert(at(s,h)&&!claimed.has(String(h)),'Shared or absent '+use+' '+h)
    keep(h)
    claimed.add(String(h))
    return h
  }
  keep(m.spawn)
  for(const guest of m.actors)keep(pair(s.at(guest)))
  for(const e of Object.values(d.edges))for(const h of [...e.grid,...e.seats,e.landing])keep(h)
  for(const e of flights.filter(e=>e.map===m.id))for(const h of [e.work,e.arrival,e.peer,...e.path])keep(h)
  for(const u of d.units){
    for(const {a,b,id,mouth} of u.links){
      for(const h of [a,b,mouth])keep(h)
      const o=s.ids.get(id).o
      if(o.door.locked||o.lock||o.trap||o.action)continue
      for(const h of [a,b]){
        const c=at(s,h)
        assert(c&&W.hexDistance(c,o)<=1&&!W.blocker(s.layers.interact,c,o,id),'Unreachable leaf '+id)
      }
      m.dutyDoors.push({id,a,b})
    }
    for(const v of u.visits)for(const h of [v.work,v.staff,v.companion])keep(h)
    for(const f of u.fittings)keep(f.face)
  }
  for(const p of d.front){
    for(const h of [p.exterior,p.inside,pin(m,p.yard),pin(m,p.apron)])keep(h)
  }
  const beds=bedSeats(s,d,ward.beds)
  const free=beds.map(({id,lot,cell})=>({id,lot,cell:claim(cell,'bed')}))
  const outside=new Set(s.cells)
  function edge(floor){
    const point=by(m,pin(m,floor)),cost=c=>W.hexDistance(c,point)-c.near.length*.21
    const choices=[]
    for(let j=-8;j<=8;j++)for(let i=-8;i<=8;i++){
      const h=[point.col+i,point.row+j],c=at(s,h)
      if(!outside.has(c)||busy.has(String(h))||c.near.length<5||
        roofAt(s,c).size||c.near.some(n=>claimed.has(String(pair(n)))))continue
      choices.push(c)
    }
    const c=choices.sort((a,b)=>cost(a)-cost(b))[0]
    assert(c,'No free yard post near '+point.col+','+point.row)
    return claim(pair(c),'yard')
  }
  const posts=new Map()
  for(const j of ward.jobs){
    const f=d.front.find(p=>p.id===j.lot)
    const u=d.units.find(p=>p.lot===j.lot)
    assert(u&&f,'No active site '+j.lot)
    const v=u.visits.find(v=>v.role===j.role)
    if(v){
      assert(!v.restricted,'Cannot work through a locked door '+v.id)
      j.station={id:v.id,face:v.work,peer:v.companion,shared:v.shared}
      j.position=claim(v.staff,'desk')
      const p=at(s,v.staff),o=s.ids.get(v.id).o
      j.facing=(Math.round(Math.atan2((o.y-p.y)*2.31,o.x-p.x)*3/Math.PI)+7)%6
    }else{
      assert(['receiving','delivery','yard','watch'].includes(j.role),'No assignment for '+j.post)
      const near=j.role==='yard'?f.yard:j.role==='watch'?f.apron:f.service||f.yard
      j.position=posts.get(j.post)||edge(near)
      if(j.role==='delivery'){
        // Carry between a receiving point and a different loading front.
        const across=d.front.filter(p=>p.id!==f.id&&!p.berths)
        const other=across[ward.jobs.indexOf(j)%across.length]
        j.round=edge(other?.service||other?.yard||f.lane)
        j.receiver=other?.id||'collection-point'
      }
      if(j.role==='watch')j.patrol=[j.position,edge(f.lane),edge(f.service||f.yard)]
    }
    posts.set(j.post,j.position)
    const work=by(m,j.position)
    const dist=b=>W.hexDistance(work,by(m,b.cell))-(b.lot===j.lot?1000:0)
    j.bed=free.sort((a,b)=>dist(a)-dist(b)).shift()
    assert(j.bed,'No bed for '+j.id)
    j.meal=edge(d.front.find(p=>p.id===j.bed.lot).yard)
  }
  assert.equal(free.length,0)
}

// World rows 0..5 run clockwise from upper right. The installed city
// silhouettes pivot at the heels and extend two edges toward the head.
// The other supine frames pivot near the hips. Prefer an open aisle without
// another sleeper. These rays affect facing only, never reach or collision.
export function restFacing(s,crew){
  const standing=new Set(crew.map(j=>String(j.bed.cell)))
  const seen=new Set()
  for(const j of crew){
    const cell=at(s,j.bed.cell)
    function next(c,dir){
      const h=pair(W.neighbors(s.map,c)[dir]),p=at(s,h)
      return p&&c.near.includes(p)&&!standing.has(String(h))?p:null
    }
    const heels=['PrimitiveMale','Vault13Female','LongHairJacket'].includes(j.skin)
    const list=Array.from({length:6},(_,dir)=>{
      const back=(dir+3)%6
      const head=next(cell,back)
      const end=heels?head&&next(head,back):next(cell,dir)
      const room=(head?2:0)+(end?1:0)
      const crowd=Number(seen.has(head))+Number(seen.has(end))
      return {dir,head,end,room,rank:room*4-crowd}
    })
    const best=list.sort((a,b)=>b.rank-a.rank)[0]
    for(const point of [best.head,best.end])if(point)seen.add(point)
    j.bed.dir=best.dir
    j.bed.clearance=best.room
  }
}

// Physically occupy every other assigned destination while testing egress.
// Public leaves can open. Keys, restricted stock, gates and walls stay shut.
// This stronger all-stops test also covers relief and the return direction.
export function network(m,reg,actors,d,root){
  const publicSet=new Set(m.dutyDoors.map(row=>row.id))
  const open={...m,objects:m.objects.map(o=>publicSet.has(o.id)?{...o,door:{...o.door,open:true}}:o)}
  const s=W.compilePlay(open,reg)
  const targets=new Map()
  const add=h=>targets.set(String(h),at(s,h))
  for(const a of actors){
    for(const stop of a.shifts)if(stop.cell)add(stop.cell)
    for(const h of a.patrol||[])add(h)
  }
  const occupied=new Set(targets.values())
  for(const e of m.exits)for(const h of [e.cell,...(e.cells||[])])occupied.add(at(s,h))
  for(const visitor of m.actors)if(!visitor.workPlan)occupied.add(s.at(visitor))
  // The field claims inbound pads even between shifts. Keep the original
  // open/occupied census for old comparisons and verify the stricter
  // walking graph independently.
  const pads=returnsTo(root,m)
  const {cost}=W.paths(s.start,{occupied})
  for(const h of pads){
    assert(!targets.has(String(h)),'Assignment on incoming landing '+h)
    occupied.add(at(s,h))
  }
  const transit=pads.length?W.paths(s.start,{occupied}).cost:cost
  let max=0
  for(const [key,c]of targets){
    const dist=Math.min(...(c?.near||[]).filter(n=>cost.has(n)).map(n=>cost.get(n)+1))
    assert(Number.isFinite(dist),'Obstructed stop '+key+' in '+m.id)
    assert(c.near.some(n=>transit.has(n)),'No approach off the landings for '+key+' in '+m.id)
    max=Math.max(max,dist)
  }
  for(const u of d.units)for(const v of u.visits){
    if(v.restricted||!actors.some(a=>String(pair(s.at(a)))===String(v.staff)||
      a.shifts.some(r=>String(r.cell)===String(v.staff))))continue
    for(const h of [v.work,v.companion])assert(cost.has(at(s,h)),'Lost public side '+v.id)
  }
  return {targets:targets.size,furthest:max,open:publicSet.size,reachable:cost.size}
}
