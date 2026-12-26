// Region changes keep one Servants instance. Only visit state is mutable.
// The same session controller runs in a disposable F5 preview and in direct play.
import {hydrate} from './saves.mjs'
import {field} from './field.mjs'
import {residents} from './residents.mjs'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {artwork} from './render.mjs'
import {zoneFor} from './zone.mjs'

export function initialState(root,entry=root.entry){
  return {format:'servants.visit',version:1,project:root.id,revision:root.revision,here:entry,
    minute:(root.hero?.hour??10)*60,walked:0,regions:{},seen:{},deaths:{},away:{},dismissed:{},flags:{},tokens:{},journal:{},standing:{},rewards:{}}
}
export function localState(save,id=save.here){
  return save.regions[id]??={visits:0,doors:{},paths:{},fired:{},unlocked:{},disarmed:{},containers:{},memory:{},actors:{},flags:{}}
}
export function regionMap(root,save,id){
  const map=structuredClone(X.page(root,id))
  const region=localState(save,id)
  for(const o of map.objects)if(o.door&&region.doors[o.id])Object.assign(o.door,region.doors[o.id])
  return map
}
export function snapshotDoors(save,map){
  const region=localState(save,map.id)
  for(const o of map.objects)if(o.door)region.doors[o.id]={open:o.door.open,locked:!!o.door.locked}
}
export async function prepare(map,kit){
  const assets=X.manifest(map,kit.reg)
  await kit.prepare?.(assets.pieces)
  const scene=W.compile(map,kit.reg)
  X.ensure(scene.start,'Blocked start in '+map.title)
  const visual=artwork(scene,kit.art)
  const zone=zoneFor(scene,visual,kit.art)
  // Linked regions have their own immutable terrain canvas. Adopt it into
  // the same-origin game directly. PNG export can wait seconds for idle time
  // while the outgoing region is still animating. Single maps keep v1 play.
  if(map.spatial){
    zone.mapper.ground=visual.base
    return {zone,assets}
  }
  const blob=await new Promise(resolve=>visual.base.toBlob(resolve))
  X.ensure(blob,'Unable to produce ground cache')
  return {zone,blob,assets}
}

export function createSession(root,kit,frame,options={}){
  const visit=options.restore?structuredClone(options.restore.visit):initialState(root,options.active)
  const telemetry={trips:[],enters:[],errors:[]}
  let api,zone,busy=false,arrival,armed=false
  const optionsChanged=()=>options.change?.(visit,zone)
  const session={root,visit,telemetry,options,get api(){return api},get zone(){return zone},
    stats:()=>kit.stats?.(),get busy(){return busy},get area(){return localState(visit)},get map(){return zone.mapper.scene.map},
    attach,arrive,travel,async prepare(){
      const draft=await prepare(regionMap(root,visit,visit.here),kit)
      if(options.restore){
        const p=W.hex(draft.zone.mapper.scene.map,...options.restore.at.cell)
        draft.zone.start=[p.x,p.y]
      }
      return draft
    }}
  function attach(runtime){
    api=runtime
    Object.assign(session,field(session),residents(session),{
      defeat:retry=>{
        const again=()=>{api.hide();retry();session.initRoster()}
        const choices=[['Retry the encounter.',again,'gold']]
        if(options.direct)choices.push(['Load an earlier save.',()=>options.menu?.('F7')])
        else choices.push(['Return to editor.',options.exit])
        api.show(root.title,'You fell in '+session.map.title,'A fight can start differently next time.',choices,'defeatPanel',again)
      }
    })
    if(options.restore)session.hydrate=()=>hydrate(session,options.restore)
    options.setup?.(session)
  }
  // One speculative route, two requests at a time. Never decode all neighbors
  // on entry. Only the final crossing can change region, time or permissions.
  let destination,scouting=false
  async function scout(goal){
    destination=goal
    if(scouting||!kit.warm||!goal)return
    const link=session.map.exits?.find(e=>!e.when&&e.cell[0]===goal.col&&e.cell[1]===goal.row)
    const next=link&&X.landing(root,link)?.map
    if(!next)return
    scouting=true
    try{
      await kit.warm(X.manifest(next,kit.reg).pieces,()=>frame.isConnected&&!busy&&destination===goal)
    }catch{
      // Preparation on arrival retries missing pieces and reports failures.
    }finally{
      scouting=false
      if(!busy&&frame.isConnected){
        kit.prune()
        if(destination&&destination!==goal)scout(destination)
      }
    }
  }
  function arrive(z){
    destination=null
    zone=z
    const m=z.mapper
    visit.here=m.scene.map.id
    const region=localState(visit)
    if(!telemetry.enters.length&&options.restore){
      const {dir,row}=options.restore.at
      Object.assign(api.player,{dir,row})
    }else region.visits++
    armed=false
    arrival=api.player.cell
    m.ambient=()=>({minute:api.state.clockMin,flags:visit.flags})
    m.interact=(id,item)=>{
      if(busy)return true
      if(item.exit){travel(item.exit);return true}
      return session.use?.(id,item)
    }
    m.tick=dt=>{
      if(busy||options.paused?.()||!api.live())return
      session.advance?.(dt)
      options.tick?.(dt)
      const hero=api.player
      const goal=hero.moving?api.road().at(-1):null
      if(goal!==destination)scout(goal)
      if(hero.cell!==arrival)armed=true
      if(!armed||hero.moving||!api.free())return
      const e=(session.map.exits||[]).find(x=>x.step&&x.cell[0]===hero.cell.col&&x.cell[1]===hero.cell.row)
      if(e){armed=false;travel(e)}
    }
    session.initRoster()
    session.entered?.()
    optionsChanged()
    telemetry.enters.push({id:visit.here,at:[api.player.cell.col,api.player.cell.row]})
    if(telemetry.enters.length>64)telemetry.enters.shift()
    kit.retain?.(X.manifest(session.map,kit.reg).pieces)
  }
  async function travel(exit){
    if(busy||!api.free())return false
    if(!session.map.exits?.includes(exit))return false
    const from=visit.here
    if(api.player.cell!==zone.mapper.scene.at(W.hex(session.map,...exit.cell))){
      api.warn('Stand on the crossing first.');return false
    }
    if(session.checkExit&&!session.checkExit(exit))return false
    const dest=X.landing(root,exit)
    if(!dest){api.warn('The crossing has no destination.');return false}
    const now=performance.now()
    try{
      busy=true
      frame.inert=true
      destination=null
      snapshotDoors(visit,session.map)
      const record=await prepare(regionMap(root,visit,dest.map.id),kit)
      if(!frame.isConnected)return false
      const target=record.zone.mapper.scene
      const landing=target.at(dest.point)
      X.ensure(landing,'Blocked landing in '+dest.map.title)
      const taken=W.occupancy(target,api.residents(record.zone))
      let cell=landing
      if(taken.has(cell))cell=[...W.paths(landing,{limit:3}).cost.keys()].find(p=>!taken.has(p))
      X.ensure(cell,'The landing is occupied.')
      record.zone.start=[cell.x,cell.y]
      // Preserve a legal endpoint when the old map releases its grid.
      // A suspended half-step would reappear frozen on the next visit.
      session.settle()
      await api.enter(record.zone,record.blob)
      api.time(exit.minutes??2)
      telemetry.trips.push({from,to:visit.here,ms:Math.round(performance.now()-now)})
      if(telemetry.trips.length>64)telemetry.trips.shift()
      options.crossed?.(exit)
      api.note('Entered '+zone.title+'.')
      optionsChanged()
      return true
    }catch(e){
      api.warn(e.message)
      telemetry.errors.push(e.message)
      return false
    }finally{busy=false;frame.inert=false;if(frame.isConnected)frame.contentWindow.focus()}
  }
  return session
}
