// Regional fire teams. No damage rolls or AP live here. The active engine
// still pays for each step, reload and strike and tests contact again.
import * as W from './world.mjs'

const up=t=>t&&!t.dead&&t.hp>0
export const range=(p,q)=>Math.max(1,W.hexDistance(p,q))
const mark=(p,q)=>p.x===q.x&&p.y===q.y
// Use the projected actor line, just as the existing stray burst test does.
export function inLane(a,b,p,radius=32,extra=0){
  if(!p||p===a||p===b||mark(p,a)||mark(p,b))return false
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)
  if(!d)return false
  const x=p.x-a.x,y=p.y-a.y,u=(x*dx+y*dy)/d
  return u>39&&u<d+extra&&Math.abs(x*dy-y*dx)/d<radius
}
export function refill(e,w){
  const loaded=e.rounds||0
  const capacity=w?.chargeCapacity||w?.capacity
  if(!capacity||!w.ammo?.length||loaded>=capacity)return 0
  const preferred=e.fieldAmmo||w.ammo[0]
  const stock=w.ammo.includes(preferred)&&e.loot?.[preferred]>0?preferred:
    !loaded&&w.ammo.find(id=>e.loot?.[id]>0)
  if(!stock)return 0
  const n=Math.min(capacity-loaded,e.loot[stock])
  e.rounds=loaded+n
  e.fieldAmmo=stock
  if(!(e.loot[stock]-=n))delete e.loot[stock]
  return n
}
export function expend(e,w,burst=!!w?.burstOnly){
  if(w?.chargeCapacity){
    if(!(e.rounds>0))throw Error('Empty power cell')
    e.rounds=Math.max(0,e.rounds-w.chargeCost)
    return {shots:1,ammoType:w.ammo[0]}
  }
  if(!w?.capacity)return
  const shots=Math.min(e.rounds,burst||w.burstOnly?w.burst:1)
  if(!(shots>0))throw Error('Empty magazine')
  e.rounds-=shots
  return {shots,ammoType:e.fieldAmmo||w.ammo[0]}
}

export function formations(s){
  const {api}=s
  const order=new WeakMap(),fire=new WeakMap()
  const stats={advance:0,protect:0,evade:0,screen:0,hold:0,pressed:0,flank:0,fired:0,spentGun:0,issued:0}
  const summary=()=>({...stats})
  const here=()=>s.zone.mapper
  const people=()=>api.present().filter(up)
  const associates=(actor,target)=>{
    const others=people().filter(t=>t!==actor&&t!==target)
    for(const t of [api.player,api.partner()])if(t&&t!==actor&&t!==target)others.push(t)
    return others
  }
  function warning(m,b){
    const a=api.player,z=here()
    const p=m.burst&&associates(a,b).find(t=>!t.hostile&&!z.hidden(t)&&!z.trace(a,t,'shot')&&inLane(a,b,t,W.HEX.dx*1.05,190))
    if(p)return ' · Crossfire near '+(p.name||'ally')
    const guard=!m.thrust&&api.cover(a,b)
    return guard?' · Cover +'+guard:''
  }
  function pressure(a,t){
    if(!a.mode?.burst||a.mode.shots<3||a.result?.fumble||!t?.isNpc||!up(t)||!t.weapon||t.faction==='creature')return
    const c=api.state.combat
    fire.set(t,{round:c.round,fight:c.checkpoint})
    stats.pressed++
  }
  function laneCheck(actor,b,many=false){
    const z=here(),others=associates(actor,b)
    return p=>z.trace(p,b,'sight')||others.some(t=>inLane(p,b,t,many?72:32,many?96:0))
  }
  const unsafe=(a,b,many)=>laneCheck(a,b,many)(a)
  function selectAllyTarget(cp,targets,w){
    if(!w?.capacity)return
    const legal=targets.filter(t=>!here().hidden(t)&&!here().trace(cp,t,'shot')&&range(cp,t)<=w.range&&!unsafe(cp,t,w.burst))
    return legal.sort((a,b)=>api.distance(a,cp)-api.distance(b,cp))[0]
  }
  function actorStep(e,target,w,ap,attacks){
    const c=api.state.combat
    const z=here(),g=z.scene,h=g.at(e),price=globalThis.moveStepCost2274?.(e)??(e.slow?4:1)
    if(!h||!w?.capacity||ap<price)return null
    const token=order.get(e)
    // A queued flank is a plan for this turn only. An occupied step ends it.
    const phase=attacks>0?1:0
    const current=token?.fight===c.checkpoint&&token.round===c.round&&token.phase===phase
    if(current){
      if(token.to!==target||!token.steps.length)return null
      const next=token.steps.shift()
      if(!h.near.includes(next)||!api.freeCell(next,e)){
        token.steps.length=0;return null
      }
      return next
    }
    const turn={fight:c.checkpoint,round:c.round,to:target,phase,steps:[]}
    order.set(e,turn)
    const threat=fire.get(e),underFire=threat?.round===c.round&&threat.fight===c.checkpoint
    const others=associates(e,target)
    const mates=others.filter(t=>t.isNpc&&t.hostile&&!t.watch&&t.weapon&&t.faction===e.faction)
    const broad=!!(w.burstOnly||w.cone||w.burst&&ap>=(w.burstAp??6)&&range(e,target)<=(w.burstRange??w.range))
    const cost=broad&&w.burst&&!w.burstOnly?w.burstAp??6:w.ap??5
    function lane(p){
      if(range(p,target)>w.range||z.trace(p,target,'shot')||z.trace(p,target,'sight'))return 0
      if(others.some(a=>inLane(p,target,a,broad?72:32,broad?96:0)))return -1
      return 1
    }
    const at=lane(e)
    if(at===-1)stats.screen++
    const danger=underFire||e.hp<=e.maxHP*.45
    const after=ap<cost
    const limit=Math.min(3,Math.floor((ap-(after||at!==1||danger?0:cost))/price))
    if(limit<=0||!danger&&at===1&&!after&&!mates.length&&!api.cover(e,target))return null
    const blocked=W.occupancy(g,others)
    blocked.add(g.at(target))
    const graph=W.paths(h,{limit,occupied:blocked})
    const value=(p,n,clear)=>{
      const hidden=!!z.trace(target,p,'shot')
      const shelter=hidden?50:Math.min(45,api.cover(target,p))
      const exposed=clear===1?api.cover(p,target):0
      let weight=shelter*(danger?1.9:after?1.35:.72)-exposed*.74
      if(!after&&clear===1&&n*price<=ap-cost)weight+=danger?52:96
      if(!after&&clear!==1&&at!==1)weight+=clear===-1?-16:0
      if(after&&at!==1&&clear===1)weight+=8
      // Do not box a rifle in behind its own partner. Leave a tile of
      // breathing room and keep both lanes available to the next actor.
      for(const mate of mates){
        if(inLane(mate,target,p,34))weight-=38
        const gap=api.distance(p,mate)
        if(gap<1.45)weight-=13
      }
      if(!after&&at!==1)weight-=api.distance(p,target)*3
      if(after&&!danger&&at===1&&!shelter)weight-=3
      return weight-2.1*n
    }
    let best=h,top=value(h,0,at),ready=at
    for(const [p,n] of graph.cost){
      if(p===h||!api.freeCell(p,e))continue
      const next=lane(p)
      const v=value(p,n,next)
      if(v>top+.001){best=p;top=v;ready=next}
    }
    if(best===h)return null
    for(let p=best;p!==h;p=graph.prev.get(p))turn.steps.unshift(p)
    const reason=underFire?'evade':at<1&&ready===1?'flank':after?'protect':'advance'
    stats[reason]++
    if(underFire)api.say(e,'Keep your head down!')
    else if(reason==='flank'&&mates.length)api.say(e,'Taking the side.')
    return turn.steps.shift()
  }
  // Party volleys and the opposing replies already resolve at contact.
  // Show the matching contact and recoil during the existing wait. These
  // transient poses carry no hit callbacks or extra time into the save.
  const replies=new Map()
  function volley(actor,weapon){
    replies.set(actor,{attacker:actor,weapon,kind:'npcShoot',wind:.2,t:.2,span:.61})
  }
  function tick(dt){
    for(const [actor,a] of replies)if((a.t+=dt)>=a.span||actor.dead||actor.downed||
      !api.state.combat.active||actor.weapon!==a.weapon||actor.movingPose)replies.delete(actor)
  }
  function consume(e,w,burst=!!w?.burstOnly){
    const volley=expend(e,w,burst)
    if(volley&&w.capacity)volley.burst=burst
    if(volley)stats.fired+=volley.shots
    return volley
  }
  function reload(e,w){
    const n=refill(e,w)
    stats.issued+=n
    if(!n)stats.spentGun++
    return n
  }
  const hold=()=>stats.hold++
  return {volley,tick,reply:t=>replies.get(t),actorStep,summary,warning,pressure,consume,reload,hold,unsafe,laneCheck,selectAllyTarget}
}
