// Stops use minutes on the Servants clock. Anchors stay on the immutable
// document. At rest and on return, only the live actor and visit can change.
import * as W from './world.mjs'
import {returnsTo,yieldDoor} from './loc02/clearance.mjs'
import {matches} from './ledger.mjs'

export const stamp=at=>[Math.floor(at/60),at%60].map(n=>String(n).padStart(2,'0')).join(':')
// Filter before wrapping midnight. With no matching assignment the
// resident uses ordinary AI. Conditions are data, never a script.
function onDuty(a,session){
  const slots=a?.shifts
  return slots?.some(r=>r.when)?slots.filter(r=>!r.when||session&&matches(session,r.when)):slots
}
export function currentShift(a,minute,session){
  const rows=onDuty(a,session)
  if(!rows?.length)return
  return rows.findLast(r=>r.at<=minute%1440)||rows.at(-1)
}
export function tradingHours(a,minute,session){
  if(!a?.shop)return ''
  const active=currentShift(a,minute,session)
  if(!active||active.kind==='work')return ''
  const list=onDuty(a,session).filter(t=>t.kind==='work')
  const start=list.find(t=>t.at>minute%1440)||list[0]
  return start?'Counter shut until '+stamp(start.at)+'.':'Off duty.'
}
export function present(t,shift,s){
  return !!shift?.cell&&s.at(W.hex(s.map,...shift.cell))===s.at(t)
}

// Never move to an occupied endpoint. The fallback must be a neighbor
// joined to that exact hex, even if the shortest visual line crosses a wall.
export function ways(scene,from,target,taken,near=false){
  if(!target||!from)return null
  if(from===target)return []
  if(!taken.has(target)&&!near)return W.route(from,target,{occupied:taken})
  if(target.near.includes(from))return []
  const choices=target.near.filter(c=>!taken.has(c))
  if(!choices.length)return null
  const {cost,prev}=W.paths(from,{occupied:taken})
  const best=choices.filter(c=>cost.has(c)).sort((a,b)=>cost.get(a)-cost.get(b))[0]
  if(!best)return null
  const path=[]
  for(let at=best;at!==from;at=prev.get(at))path.push(at)
  return path.reverse()
}
export function reservation(session,t){
  const {api,map,zone:{mapper:m}}=session
  const s=m.scene
  const taken=W.occupancy(s,m.actors(),t)
  for(const c of [...api.road(),api.player.cell,...m.reserved()])taken.add(c)
  for(const e of map.exits||[]){
    taken.add(s.at(W.hex(map,...e.cell)))
    if(map.dutyDoors)for(const h of e.cells||[])taken.add(s.byHex.get(String(h)))
  }
  // A resident on an incoming pad can otherwise be frozen there when
  // the player descends elsewhere. Never evict a real occupant on return.
  for(const h of returnsTo(session.root,map))taken.add(s.byHex.get(String(h)))
  taken.add(s.start)
  return taken
}
// Time away is accounted on first entry, never during a live frame and
// never a second time on load. Limit the catch-up to one step per minute.
// A locked room, bodies at the exits or a stuck door can prevent arrival.
export function catchUp(session,active,restoring){
  const {area,map,api,zone:{mapper:m}}=session
  if(!map.actors?.some(a=>a.shifts?.length))return
  const now=api.state.clockMin
  const elapsed=restoring?0:Math.max(0,Math.min(90,now-(area.lastActive??now-90)))
  area.lastActive=now
  if(!elapsed)return
  const s=m.scene
  for(const a of map.actors){
    const shift=currentShift(a,now,session)
    if(!shift||!active(a))continue
    const t=api.actor(a.id)
    if(!t||t.dead||t.ko||t.prone||t.escape||t.hostile||t.investigate)continue
    const patrol=shift.kind==='patrol'
    const i=patrol?Math.floor(now/8)%a.patrol.length:0
    const stop=patrol?a.patrol[i]:shift.cell
    const from=s.at(t),goal=s.at(W.hex(map,...stop))
    const path=ways(s,from,goal,reservation(session,t))
    if(!path)continue
    // A shift can have started only one minute before the return.
    const age=(now-shift.at+1440)%1440
    const n=Math.min(elapsed,age,path.length)
    const at=path[n-1]||from
    const last=path[n-2]||from
    if(at!==last)t.dir=api.facing(at.x-last.x,at.y-last.y)
    if(at===goal&&shift.dir!=null)t.dir=shift.dir
    if(patrol)area.paths[a.id]={index:i,seed:area.paths[a.id]?.seed||1}
    Object.assign(t,{x:at.x,y:at.y,movingPose:0,cell:at,moved:true})
    api.sync(t)
  }
}
export function offDuty(s,a,t,moving){
  const shift=currentShift(a,s.api.state.clockMin,s)
  if(!shift){
    if(t.resting){t.resting=false;s.api.sync(t)}
    return
  }
  const onSite=!moving&&present(t,shift,s.zone.mapper.scene)
  const rest=onSite&&shift.kind==='sleep'&&!t.hostile&&!s.api.battle()
  if(!!t.resting===rest&&(!onSite||shift.dir==null||t.dir===shift.dir))return
  t.resting=rest
  if(onSite&&shift.dir!=null)t.dir=shift.dir
  s.api.sync(t)
}

// Ordinary shifts may ask to open a listed, public leaf. A planning arc is
// never a movement edge. Walk only on the current native mesh, one stride at
// a time. A changed map, door, target or obstacle invalidates the next step.
const caches=new WeakMap()
const eligible=o=>!!o?.door&&!o.lock&&!o.door.open&&!o.door.locked&&!o.trap&&!o.action
const contact=(s,c,o)=>c&&W.hexDistance(c,o)<=1&&!W.blocker(s.layers.interact,c,o,o.id)
const at=(s,h)=>s.byHex.get(String(h))

function plan(s){
  let data=caches.get(s)
  if(data)return data
  const arcs=new Map()
  for(const {id,a,b} of s.map.dutyDoors||[]){
    const o=s.ids.get(id)?.o
    // Lock flags can change in place without replacing the scene. Keep
    // geometry only and check permission at search time and again on use.
    if(!o?.door)continue
    const l=at(s,a),r=at(s,b)
    if(!contact(s,l,o)||!contact(s,r,o))continue
    for(const [from,to] of [[l,r],[r,l]]){
      if(!arcs.has(from))arcs.set(from,[])
      arcs.get(from).push({to,o})
    }
  }
  data={arcs,paths:new WeakMap()}
  caches.set(s,data)
  return data
}

// A queue position must be physically adjacent to the occupied station.
// For an unavailable route wait on the current side and try again later.
function search(from,target,taken,arcs){
  const queue=[from],prior=new Map([[from,null]])
  const available=taken.has(target)?new Set(target.near):new Set([target])
  function add(a,b,o){
    if(taken.has(b)||prior.has(b))return
    queue.push(b)
    prior.set(b,{from:a,to:b,o})
  }
  for(let i=0;i<queue.length;i++){
    const c=queue[i]
    if(available.has(c)){
      const moves=[]
      for(let link=prior.get(c);link;link=prior.get(link.from))moves.push(link)
      return moves
    }
    for(const n of c.near)add(c,n)
    for(const {to,o} of arcs.get(c)||[])if(eligible(o))add(c,to,o)
  }
  return []
}

export function dutyStep(session,t,from,target,taken){
  if(!target||!from||from===target||t.hostile)return
  const {api,zone:{mapper:{scene:s}}}=session
  const {arcs,paths}=plan(s)
  let trip=paths.get(t),step=trip?.moves.at(-1)
  if(!step||trip.target!==target||step.from!==from||taken.has(step.to)||
    trip.held!==taken.has(target)||step.o&&!eligible(step.o)){
    trip={target,held:taken.has(target),moves:search(from,target,taken,arcs)}
    paths.set(t,trip)
  }
  step=trip.moves.pop()
  if(!step)return yieldDoor(session,from,taken,arcs)
  if(!step.o)return from.near.includes(step.to)?step.to:undefined
  // Even a forged arc can at most request a normal, unlocked door from its
  // near side. Never grant a key, walk across a closed leaf or displace a body.
  paths.delete(t)
  const {o}=step
  if(api.free()&&!api.battle()&&eligible(o)&&contact(s,from,o))api.door(o.id,true)
}

export function dutyStatus(a,t,shift,s){
  if(!a?.workPlan?.service)return ''
  if(shift?.kind!=='work')return 'Off duty. Ask again during the shift.'
  if(!t||t.hostile||t.dead||t.resting||t.movingPose||t.ko||t.downed||
    s.at(t)!==s.at(W.hex(s.map,...shift.cell)))return 'Wait until I reach my post.'
  return ''
}
