// Ambient movement uses the same free edges as combat. The step book
// holds live grid references only. Never serialize those into the visit.
import {currentShift,catchUp,reservation,ways,offDuty} from './rotations.mjs'
import {matches} from './ledger.mjs'
import * as W from './world.mjs'

export function residents(session){
  const {api,visit}=session
  const steps=new Map(),wait=new Map()
  let roster=[],check=0,wasFighting=false,lastCell
  const active=(a,mapId)=>!visit.away[a.id]&&matches(session,a.when)&&
    !session.evacuated?.(a.id,typeof mapId==='string'?mapId:session.map?.id)
  function prepareResidents(z){
    const cast=z.mapper.scene.map.actors||[]
    for(const a of z.zoneActors){
      const spec=cast.find(x=>x.id===a.id)||a
      a.hiddenWhen=()=>!active(spec,z.mapper.scene.map.id)
    }
  }
  function enter(){
    steps.clear();wait.clear();lastCell=null;check=0
    roster=session.map.actors||[]
    const m=session.zone.mapper,animate=m.animating
    m.animating=()=>steps.size>0||animate?.()
    m.reserved=()=>{
      const held=[]
      for(const {from,to} of steps.values())held.push(from,to)
      return held
    }
    // A conversation holds the NEXT step, never the middle of this one.
    // Approach its reserved destination. Both endpoints stay occupied
    // until the stride finishes, including while the player walks over.
    m.talk=(actor,start)=>W.approach(m.scene,steps.get(actor.id)?.to||actor,start,W.occupancy(m.scene,m.actors()),null,true)
    m.detect=detect
    m.hold=id=>{
      wait.set(id,10)
      const t=api.actor(id)
      if(t?.resting){t.resting=false;api.sync(t)}
    }
    for(const [i,a] of roster.entries()){
      if(!active(a))continue
      const t=api.actor(a.id)
      if(!t)continue
      if(session.sides){
        t.band=a.side
        if(a.young)t.young=true
        if(!session.area.actors[a.id]&&a.load!=null&&t.weapon&&t.rounds!=null)t.rounds=Math.min(a.load,t.rounds)
      }
      if(visit.dismissed[a.id]){Object.assign(t,visit.dismissed[a.id]);delete visit.dismissed[a.id]}
      wait.set(a.id,.22+(i*1.73)%3)
      api.sync(t)
    }
    const restoring=!session.telemetry.enters.length&&session.options.restore&&!session.options.reentry
    catchUp(session,active,restoring)
    for(const a of roster)if(a.shifts?.length&&active(a)){
      const t=api.actor(a.id)
      if(t&&!t.dead)offDuty(session,a,t,!!(t.escape||t.ko||t.prone||t.investigate))
    }
    session.installShops()
  }
  function update(t,step,progress){
    t.x=step.from.x+(step.to.x-step.from.x)*progress
    t.y=step.from.y+(step.to.y-step.from.y)*progress
    t.moved=true
    t.cell=progress<.5?step.from:step.to
    if(t.skin==='SuperMutant'&&!t.weapon)api.sampleWalk109?.(t,step,progress,
      Math.hypot((step.to.x-step.from.x)/84,(step.to.y-step.from.y)*Math.sqrt(.75)/32))
    t.movingPose=progress===0||progress===1?0:1+Math.min(7,Math.floor(progress*8))
    api.sync(t)
  }
  function settle(){
    for(const [id,step] of steps){
      const t=api.actor(id)
      if(t&&!t.dead)update(t,step,step.t<.5?0:1)
    }
    steps.clear()
  }
  function alarm(side){
    for(const a of roster){
      if(!active(a)||a.faction!==side)continue
      const t=api.actor(a.id)
      if(!t||t.dead)continue
      t.hostile=true;t.watch=true
    }
  }
  function mobile(a,t){
    if(a.skin==='MutantPlant')return false
    return !!a.shifts?.length||['wander','investigate','patrol'].includes(a.ai)||a.patrol?.length||t.investigate
  }
  function next(a,t){
    const m=session.zone.mapper,s=m.scene,cell=s.at(t)
    if(!cell)return
    const taken=reservation(session,t)
    const shift=currentShift(a,api.state.clockMin,session)
    const d=session.area.paths[a.id]??={index:0,seed:1+Math.abs(Math.floor(a.x*141+a.y))}
    let target
    if(t.investigate){
      target=s.at(t.investigate)
      const home=t.investigate.home
      if(!target||cell===target||!home&&target.near.includes(cell)){delete t.investigate;return}
      return ways(s,cell,target,taken,!home)?.[0]
    }else if(shift?.cell){
      target=s.at(W.hex(session.map,...shift.cell))
      return ways(s,cell,target,taken)?.[0]
    }else if(a.patrol?.length){
      const get=()=>s.at(W.hex(session.map,...a.patrol[d.index]))
      target=get()
      if(cell===target){d.index=(d.index+1)%a.patrol.length;return}
    }else if(a.ai==='wander'){
      const choices=cell.near.filter(c=>!taken.has(c)&&api.distance(c,a)<(a.reach||3))
      d.seed=(Math.imul(1664525,d.seed)+1013904223)>>>0
      return choices[d.seed%choices.length]
    }else target=s.at(a)
    if(target&&target!==cell){
      const route=W.route(cell,target,{occupied:taken})
      return route?.[0]
    }
  }
  function detect(){
    const m=session.zone.mapper
    for(const a of roster){
      if(!active(a))continue
      const t=api.actor(a.id)
      if(!t||t.dead||t.ko||t.escape||t.prone||t.blind)continue
      const distance=api.distance(api.player,t)
      if(m.hidden(t)||m.trace(t,api.player,'sight'))continue
      if(a.ai==='guard'&&!t.hostile){
        const h=api.player
        if(distance<=2)t.dir=api.facing(h.x-t.x,h.y-t.y)
      }
      if(!t.hostile)continue
      // Authentic Fallout 2 facing cone + Perception + Sneak radius (respecting authored reach floor)
      const face=Number.isFinite(t.dir)?t.dir:2
      const toPlayer=api.facing(api.player.x-t.x,api.player.y-t.y)
      const diff=Math.abs(face-toPlayer)
      const inFront=diff===0||diff===1||diff===5
      const pe=Math.max(1,t.perception??(t.isRat?2:t.skin==='Radscorpion'?4:5))
      const authored=a.reach??(t.skin==='Radscorpion'?6:4)
      let maxDist=inFront?Math.max(authored,Math.min(pe*3,t.isRat?4:10)):Math.min(authored,Math.max(2,pe))
      if(api.state.sneak){
        const sn=typeof skillVal16==='function'?skillVal16('sneak'):(api.state.profile?.skills?.sneak??25)
        maxDist=sn>=pe*10?Math.max(1,Math.floor(maxDist/4)-(sn>120?1:0)):Math.max(1,Math.floor(maxDist*2/3))
      }
      // Outdoor night darkness shrinks enemy detection radius by 25% unless target is lit by a Flare
      const litByFlare=typeof window!=='undefined'&&typeof window.isLitByFlare2274==='function'&&window.isLitByFlare2274(api.player)
      if(!m.indoor&&typeof window!=='undefined'&&typeof window.isNight2274==='function'&&window.isNight2274()&&!litByFlare){
        maxDist=Math.max(1,Math.floor(maxDist*0.75))
      }
      // Ordinary camps have a territorial boundary as well as facing
      // and Sneak checks. Neither exit starts inside the defended ground.
      if(session.sides)maxDist=Math.min(maxDist,authored)
      if(distance>maxDist)continue
      // Aggression is local. A sentry can see through a window but must
      // find a valid path or a clear shot before initiating an attack.
      if((!t.weapon||m.trace(t,api.player,'shot'))&&!W.route(t.cell,api.player.cell))continue
      return t
    }
  }
  function advance(dt){
    if(api.battle()){
      if(!wasFighting){
        settle()
        for(const a of roster){
          if(!active(a))continue
          if(a.shifts?.length){
            const rec=api.actor(a.id)
            if(rec?.resting){rec.resting=false;api.sync(rec)}
          }
          if(a.ai!=='investigate')continue
          const t=api.actor(a.id)
          if(t&&!t.dead&&api.distance(t,api.player)*(1+(session.zone.mapper.trace(t,api.player,'sound')?.opacity||0)*3)<7)
            t.investigate={x:api.player.x,y:api.player.y}
        }
      }
      wasFighting=true
      return
    }
    if(wasFighting||api.player.cell!==lastCell){
      wasFighting=false
      session.seenDeaths()
      lastCell=api.player.cell
    }
    visit.minute=api.state.clockMin
    if(session.area.lastActive!=null)session.area.lastActive=visit.minute
    session.triggers()
    if(!api.live())return
    check-=dt
    if(check<=0&&api.free()){
      check=.24
      if(session.sides?.begin())return
      session.watches?.(active)
      const target=detect()
      if(target)api.fight(target)
    }
    if(api.battle())return
    for(const a of roster){
      if(!active(a))continue
      const rec=api.actor(a.id)
      if(!rec||rec.dead||rec.ko||rec.prone||rec.escape||!mobile(a,rec))continue
      if(a.job){
        const slot=currentShift(a,api.state.clockMin,session)
        rec.atPost=!rec.hostile&&slot?.kind==='work'&&
          session.zone.mapper.scene.at(rec)===session.zone.mapper.scene.at(W.hex(session.map,...slot.cell))
      }
      const step=steps.get(a.id)
      if(step){
        step.t=Math.min(1,step.t+dt/.41)
        update(rec,step,step.t)
        if(step.t>=1){
          steps.delete(a.id)
          if(a.ai==='wander')wait.set(a.id,1.95)
        }
        continue
      }
      const pause=(wait.get(a.id)||0)-dt
      if(pause>0){wait.set(a.id,pause);continue}
      const to=next(a,rec),from=session.zone.mapper.scene.at(rec)
      offDuty(session,a,rec,!!(to||rec.investigate))
      if(!to){wait.set(a.id,1.6);continue}
      rec.dir=api.facing(to.x-from.x,to.y-from.y)
      steps.set(a.id,{from,to,t:0})
    }
  }
  return {prepareResidents,advance,alarm,settle,initRoster:enter}
}
