// The two public ends of the irrigation path. The body, injuries, pack
// and current leg stay on the original Courtyard combat record.
import {hex,occupancy,route} from '../../world.mjs'
const yard='outerCourtyard',field='vcOrchard'
export const errands={
  // depart, leave the turnout, working face, look towards
  yardRes2:[520,635,[16,21],[17,20]],       // jug to Alfred
  yardServ1:[575,711,[20,23],[25,22]],      // ration crates to the row
  yardCaravan2:[755,889,[10,23],[7,23]],    // check the croft approach
  yardRes1:[886,1030,[24,23],[25,22]]       // collect greens from Irma
}
const other=id=>id===yard?field:yard
const key=id=>yard+':'+id
const active=t=>t&&t.hp>0&&!t.dead&&!t.ko&&!t.downed&&!t.prone&&!t.moved&&!t.hostile
const at=(s,p)=>s.at(hex(s.map,...p))
const pos=c=>[c.col,c.row]
const rests=(t,c)=>t.x===c.x&&t.y===c.y
const seconds=5 // one existing walking minute

export function installTurnout(court,orchard,orchardScene){
  const zones={[yard]:court,[field]:orchard}
  const people=Object.keys(errands)
  const entry={},strips={}
  for(const z of [court,orchard]){
    const e=z.exits.find(e=>e.to===other(z.id))
    if(!e?.hexes?.length)return
    strips[z.id]=e.hexes
  }
  const saved=id=>state.npcCombat?.[key(id)]
  const here=(id,place)=>{
    if(!state?.story?.courtBuildings)return place===yard
    const t=saved(id)
    return !t?.journey?.to&&(t?.zoneId??yard)===place
  }
  for(const id of people){
    const a=court.zoneActors.find(p=>p.id===id)
    const prior=a.hiddenWhen
    const visitor={...a,patrol:null,hiddenWhen:()=>!here(id,field)||!!prior?.()}
    orchard.zoneActors.push(visitor)
    a.hiddenWhen=()=>!here(id,yard)||!!prior?.()
  }
  orchard.visitors=new Set(people)
  const scene=id=>zones[id].mapper?.scene||(id===field?orchardScene:null)
  // Derive the lane from the installed reciprocal exit grids. Do not use
  // an action, the inner gate, or the player's reserved landing.
  function lanes(place,s){
    if(entry[place]?.graph===s.byHex)return entry[place]
    const strip=strips[place].map(([x,y])=>s.at({x,y})).filter(Boolean)
    const blocked=new Set(strip)
    const candidates=strip.filter(c=>c.near.some(n=>!blocked.has(n)&&
      (place===field?n.x>c.x:n.x<c.x&&n.y>=c.y)))
    const aims=place===field?[1,31]:[144,119]
    const target=at(s,aims)||strip[Math.floor(strip.length/2)]
    candidates.sort((a,b)=>Math.hypot(a.x-target.x,a.y-target.y)-Math.hypot(b.x-target.x,b.y-target.y))
    return entry[place]={graph:s.byHex,blocked,candidates}
  }
  function destination(t){
    const q=t.journey
    if(!q||q.to)return
    const s=scene(t.zoneId)
    if(!s)return
    if(q.phase==='work'){
      const [,,p,face]=errands[t.id]
      return {x:p[0],y:p[1],face}
    }
    const {candidates}=lanes(t.zoneId,s)
    const taken=busy(t.zoneId,s,t,t.zoneId===window.ACTIVE_ZONE_ID)
    const c=candidates.find(p=>rests(t,p))||candidates.find(p=>!taken.has(p))
    if(c)return {x:c.col,y:c.row,exit:true}
  }
  function leave(t){
    const q=t.journey
    q.to=other(t.zoneId)
    q.left=2*seconds
    q.minute=state.clockMin
    t.workOrder={left:0}
    t.movingPose=0
  }
  function stop(t){
    if(t.journey.phase==='work'){
      t.journey.served=true
      return
    }
    leave(t)
    window.refreshZoneMarkers(true)
  }
  function busy(place,s,who,visible){
    const z=zones[place]
    const list=z.mapper?.actors?.()||z.zoneActors.filter(a=>!a.hiddenWhen?.()&&(!a.showWhen||a.showWhen())).map(a=>state.npcCombat[place+':'+a.id]||a)
    const taken=occupancy(s,list.filter(t=>t.id!==who.id))
    if(visible){
      taken.add(s.at(player))
      if(player.moving&&globalThis.route?.[0])taken.add(s.at(globalThis.route[0]))
    }
    for(const a of list)if(a!==who&&a.workOrder?.next)taken.add(at(s,a.workOrder.next))
    return taken
  }
  function arrive(t,place,s,visible){
    const taken=busy(place,s,t,visible)
    const c=lanes(place,s).candidates.find(c=>!taken.has(c)&&c.near.some(n=>!taken.has(n)&&!lanes(place,s).blocked.has(n)))
    if(!c)return false
    const a=zones[place].zoneActors.find(a=>a.id===t.id)
    const point={x:c.x,y:c.y,dir:place===field?2:4}
    Object.assign(a,point,{_movingPose:0})
    Object.assign(t,point,{zoneId:place,cell:c,workOrder:{left:0}})
    if(place===field){
      delete t.journey.to
      t.journey.phase='work'
    }else delete t.journey
    if(visible)window.refreshZoneMarkers(true)
    return true
  }
  // Only an unloaded side can consume accumulated walking time. Hold at
  // an occupied crossing. No progress, destination or timer is awarded
  // for a blocked path. Nothing here calls travelToZone or activates a map.
  const trails=new WeakMap()
  function unseen(t,s,credit){
    const goal=destination(t)
    if(!goal)return 0
    const from=s.at(t),to=at(s,[goal.x,goal.y])
    if(!from||!to)return 0
    const taken=busy(t.zoneId,s,t,false)
    taken.delete(from)
    if(taken.has(to))return 0
    for(const c of lanes(t.zoneId,s).blocked)if(c!==to)taken.add(c)
    let path=trails.get(t)
    if(!path||path.at(-1)!==to||!from.near.includes(path[0])||taken.has(path[0])){
      path=route(from,to,{occupied:taken,limit:110})
      if(!path)return 0
      trails.set(t,path)
    }
    const a=zones[t.zoneId].zoneActors.find(a=>a.id===t.id)
    while(path.length){
      const c=path[0]
      if(taken.has(c)||s.trace(t,c,'move'))return 0
      const cost=Math.hypot(c.x-t.x,c.y-t.y)/50
      if(credit<cost)return credit
      credit-=cost
      const dir=toward(c.x-t.x,c.y-t.y)
      Object.assign(t,{x:c.x,y:c.y,cell:c,dir,movingPose:0,workOrder:{left:0}})
      Object.assign(a,{x:c.x,y:c.y,dir,_movingPose:0})
      path.shift()
    }
    if(rests(t,to)){
      if(goal.exit)leave(t)
      else{t.journey.served=true;t.workOrder.at=pos(to)}
    }
    return credit
  }
  let next,owner
  function advance(place,dt,enter=false){
    if(!state?.story?.courtBuildings||state.story.imprisoned||state.ending)return
    if(owner!==state){owner=state;next=0}
    next+=dt
    if(!enter&&next<.35)return
    dt=next;next=0
    const now=state.clockMin,day=Math.floor(now/1440)
    for(const id of people){
      const t=saved(id)
      if(!active(t))continue
      const [start,end]=errands[id]
      if(!t.journey&&t.zoneId===yard&&!state.story.vcLockdown&&t.turnoutDay!==day&&now%1440>=start&&now%1440<end){
        t.turnoutDay=day
        t.journey={phase:'out',minute:now,back:day*1440+end}
        t.workOrder??={left:0}
        t.workOrder.left=2+people.indexOf(id)*1.5
      }
      const q=t.journey
      if(!q)continue
      const elapsed=Math.max(0,now-q.minute)
      q.minute=now
      if(state.story.vcLockdown&&!q.to&&q.phase==='out'){delete t.journey;continue}
      let credit=(q.credit||0)+(elapsed>1?elapsed*seconds:dt)
      q.credit=0
      for(let i=0;i<5&&t.journey;i++){
        if(q.to){
          const used=Math.min(credit,q.left)
          credit-=used;q.left-=used
          if(q.left>0)break
          const s=scene(q.to)
          if(!s||!arrive(t,q.to,s,!enter&&place===q.to))break
          if(!t.journey)break
        }
        if(q.served){
          if(now<q.back&&!state.story.vcLockdown)break
          q.phase='return';delete q.served
          t.workOrder.left=0
          credit=Math.min(credit,Math.max(0,now-q.back)*seconds)
        }
        if(t.zoneId===place&&!enter)break
        const s=scene(t.zoneId)
        if(!s||credit<=0)break
        credit=unseen(t,s,credit)
        if(!q.to&&!q.served){q.credit=credit;break}
      }
    }
  }
  court.turnout=orchard.turnout={advance,destination,stop,lanes}
}

// A home key may differ from a current map only on this reciprocal
// passage. The importer must never accept a second inventory on arrival.
export function residentKey(k,t,connected){
  const q=t.journey
  if(!q)return k===t.zoneId+':'+t.id&&!(t.zoneId===field&&Object.hasOwn(errands,t.id))
  if(!connected||!Object.hasOwn(errands,t.id)||k!==key(t.id)||t.key!==k||
    !Number.isSafeInteger(t.turnoutDay)||t.turnoutDay<0||
    q.back!==t.turnoutDay*1440+errands[t.id][1]||!Number.isFinite(q.minute)||q.minute<0||
    !Number.isFinite(q.credit??0)||(q.credit??0)<0||(q.credit??0)>2||
    !Number.isFinite(t.x)||!Number.isFinite(t.y))return false
  if(q.to!==undefined&&(q.to!==other(t.zoneId)||!Number.isFinite(q.left)||q.left<0||q.left>2*seconds))return false
  if(q.phase==='out')return t.zoneId===yard
  return t.zoneId===field&&(q.phase==='return'||q.phase==='work'&&!q.to)
}
