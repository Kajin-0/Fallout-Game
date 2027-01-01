import {samePanel,approach as verticalFace,landing as verticalLanding,refusal} from './vertical.mjs'
// Region changes keep one Servants instance. Only visit state is mutable.
// The same session controller runs in a disposable F5 preview and in direct play.
import {inside,fieldEdges} from './borders.mjs'
import {hydrate} from './saves.mjs'
import {field} from './field.mjs'
import {fieldSides} from './crossfire.mjs'
import {formations} from './tactics.mjs'
import {settleLoans,formerCompanion} from './handback.mjs'
import {neighbors} from './social.mjs'
import {residents} from './residents.mjs'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {neighborhood} from './banks.mjs'
import {workingSet} from './resources.mjs'
import {cutBank} from './excavation.mjs'
import {artwork,floor,floorPass} from './render.mjs'
import {zoneFor} from './zone.mjs'

export function initialState(root,entry=root.entry){
  return {format:'servants.visit',version:1,project:root.id,revision:root.revision,here:entry,
    minute:(root.hero?.hour??10)*60,walked:0,regions:{},seen:{},deaths:{},away:{},dismissed:{},flags:{},tokens:{},journal:{},standing:{},rewards:{}}
}
export function localState(save,id=save.here){
  return save.regions[id]??={visits:0,doors:{},paths:{},fired:{},unlocked:{},disarmed:{},containers:{},memory:{},actors:{},flags:{}}
}
export function regionMap(root,save,id){
  const map=structuredClone(W.arrivalMap(X.page(root,id),save.flags))
  if(root.m01||map.roadGrids!==undefined)map.borders=fieldEdges(root,map)
  const region=save.regions[id]||{doors:{}}
  map.objects=map.objects.map(o=>W.restoredObject(o,region))
  return map
}
export function snapshotDoors(save,map){
  const region=localState(save,map.id)
  for(const o of map.objects)if(o.door)region.doors[o.id]={open:o.door.open,locked:!!o.door.locked}
}
function plateKey(map){
  return JSON.stringify([map.id,map.phaseKey,map.objects.map(o=>[o.x,o.y,o.proto,!!o.door?.open,!!o.door?.locked])])
}
function remember(plates,id,{base,roofs}){
  const size=[base,...[...roofs.values()].map(r=>r.top)].reduce((a,c)=>a+c.width*c.height*4,0)
  plates.write(id,{base,roofs},size)
}
export async function prepare(map,kit,plates,provisional){
  const at=performance.now()
  // The session owns immutable authored maps. Only persisted alterations
  // change their plate keys. Never retain cutaways, actors or navigation.
  const id=plates&&map.spatial?plateKey(map):null
  const reused=id&&plates.read(id)
  const assets=X.manifest(map,kit.reg)
  await kit.prepare?.(assets.pieces)
  const loaded=performance.now()
  // A graph prepared en route is consumed once. A graph previously used
  // by an actor is never reused. Door and furniture changes cancel the draft.
  const staged=provisional&&provisional.key===id
  const scene=staged?provisional.scene:W.compilePlay(map,kit.reg)
  X.ensure(scene.start,'Blocked start in '+map.title)
  const built=performance.now()
  // A crossing can catch the last few shadows being painted. Take the
  // generator only after the bank image has been consumed and only on
  // this exact layout. The outgoing walk is no longer advancing it.
  const tail=!reused&&staged&&provisional.partial
  if(tail)delete provisional.partial
  const visual=artwork(scene,kit.art,tail?{base:floor(scene,kit.art,tail)}:reused)
  if(id&&!reused)remember(plates,id,visual)
  const drawn=performance.now()
  const zone=zoneFor(scene,visual,kit.art)
  // Linked regions have their own immutable terrain canvas. Adopt it into
  // the same-origin game directly. PNG export can wait seconds for idle time
  // while the outgoing region is still animating. Single maps keep v1 play.
  if(map.spatial){
    zone.mapper.ground=visual.base
    return {zone,assets,timing:{reuse:!!reused,resumed:!!tail,staged:!!staged,decode:loaded-at,compile:built-loaded,plate:drawn-built,zone:performance.now()-drawn}}
  }
  const blob=await new Promise(resolve=>visual.base.toBlob(resolve))
  X.ensure(blob,'Unable to produce ground cache')
  return {zone,blob,assets}
}

// Keep only bounded pixel caches with a live campaign frame. Playing a
// different save replaces the frame. Navigation, roofs in use, people,
// timers and mutable map data are always newly constructed.
const cacheByFrame=new WeakMap()
function pixels(frame,options){
  const compact=new URLSearchParams(globalThis.location?.search).get('quality')==='compact'
  const prior=options.shared&&frame?cacheByFrame.get(frame):null
  const bitmaps=prior?.bitmaps??neighborhood(options.banks||(compact?{limit:128*1048576}:undefined))
  const plates=prior?.plates??workingSet(options.plateBudget??(navigator.deviceMemory<=4?64:144)*1048576)
  if(options.shared&&frame&&!prior)cacheByFrame.set(frame,{bitmaps,plates})
  return {plates,bitmaps}
}
async function prime(plates,kit,pieces,map,key,build,live){
  const cached=plates.read(key)
  const edge=!cached&&map.indoor?cutBank(map):null
  try{
    await kit.warm(pieces,live)
    if(!live()||cached||!map.spatial||!kit.ready(pieces))return
    const image=await edge
    if(live())await precompose(plates,kit,build(),live,image)
  }finally{
    if(edge)(await edge)?.close()
  }
}
async function precompose(plates,kit,draft,live,edge){
  const {key,scene}=draft
  const pass=floorPass(scene,kit.art,edge,()=>{draft.partial=pass})
  let row
  // scheduler.yield() can run every continuation before the next
  // compositor deadline. Budget at most one batch per displayed frame.
  do{
    await new Promise(requestAnimationFrame)
    if(!live())return
    const end=performance.now()+4
    do{row=pass.next()}while(!row.done&&performance.now()<end)
  }while(!row.done)
  if(!live())return
  delete draft.partial
  const surfaces=artwork(scene,kit.art,{base:row.value})
  remember(plates,key,surfaces)
}

// Prepare a disclosed crossing during the ruling or itinerary. A changed
// floor gets a different key. No live actor, inventory or visit is created.
export async function anticipate(root,kit,frame,bridge,visit,id,live){
  const {plates,bitmaps}=pixels(frame,{shared:true})
  const map=regionMap(root,visit||{regions:{}},id)
  const key=plateKey(map)
  const pieces=X.manifest(map,kit.reg).pieces
  const floor=()=>prime(plates,kit,pieces,map,key,()=>({key,scene:W.compilePlay(map,kit.reg)}),live)
  await Promise.all([bridge.preload(map,bitmaps,live),floor()])
  if(live())kit.prune()
}

// A reserved road entrance must remain on the same walkable component as
// the map's ordinary spawn. A local project can have rebuilt the verge.
export function roadCell(scene,cell,taken){
  const gate=scene.byHex.get(cell.join(','))
  function free(at){
    if(!at||!scene.cells.includes(at))return
    if(!taken.has(at))return at
    return [...W.paths(at,{limit:3}).cost.keys()].find(c=>!taken.has(c))
  }
  return free(gate)||free(scene.start)
}

export function createSession(root,kit,frame,options={}){
  const visit=options.restore?structuredClone(options.restore.visit):initialState(root,options.active)
  const {plates,bitmaps}=pixels(frame,options)
  if(!options.shared&&frame)frame.firstRoom={map:X.page(root,visit.here),hero:options.restore?.hero||root.hero,bitmaps}
  const telemetry={trips:[],enters:[],errors:[],prefetch:[]}
  const operated=Symbol()
  let api,zone,incoming,busy=false
  const optionsChanged=()=>options.change?.(visit,zone)
  const session={root,visit,telemetry,bitmaps,options,get api(){return api},get zone(){return zone},
    stats:()=>({...kit.stats?.(),plates:plates.stats(),actors:bitmaps.stats(),
      motion:frame.contentWindow?.mapperBanks?.stats(),combat:frame.contentWindow?.combatStats?.()}),get busy(){return busy},get area(){return localState(visit)},get map(){return zone.mapper.scene.map},
    attach,arrive,travel,settleLoans,formerCompanion,
    // Approve the exact prepared destination. This includes generated road
    // sectors resolved by X.page which are intentionally absent from maps[].
    entering:z=>!!z&&incoming===z&&!z.mapper.scene.map.district,
    retire(){destination=provisional=null;busy=true},
    // Only the campaign controller can issue regional crossings. Local
    // exits above and below ground still require their approach hex.
    // A booked road can prepare its next revealed stop under the chart.
    // It is still a prediction. cross() checks keys, coverage and occupancy.
    scoutRoad:options.shared?id=>{if(!busy&&id!==destination&&X.page(root,id))scout(id)}:undefined,
    fromRoad:options.shared?async(to,arrival)=>{
      if(busy||!api.free())return false
      const exit={to,arrival:arrival.cell||arrival,verge:!!arrival.cell,minutes:0}
      const dest=X.landing(root,exit)
      X.ensure(dest,'Unknown overland destination')
      return cross(exit,dest)
    }:undefined,
    async prepare(){
      const draft=await prepare(regionMap(root,visit,visit.here),kit,plates)
      telemetry.first={map:visit.here,timing:draft.timing}
      if(options.restore&&!options.reentry){
        const p=W.hex(draft.zone.mapper.scene.map,...options.restore.at.cell)
        draft.zone.start=[p.x,p.y]
      }else if(options.reentry||options.gate){
        const scene=draft.zone.mapper.scene
        const saved=visit.regions[visit.here]?.actors
        const people=draft.zone.zoneActors.filter(a=>!visit.away[a.id]).map(a=>saved?.[a.id]||a)
        const taken=W.occupancy(scene,people)
        // Keep a world arrival's authored side. A nearby occupied entry
        // must not divert the party onto another transition.
        const entrances=draft.zone.exits
        if(options.gate){
          const requested=roadCell(scene,options.gate,taken)
          const cell=entrances.length?inside(scene,entrances,null,taken,requested):requested
          X.ensure(cell,'The gate is occupied.')
          draft.zone.start=[cell.x,cell.y]
        }else if(taken.has(scene.start)){
          const legal=entrances.length?inside(scene,entrances,null,taken,scene.start):
            [...W.paths(scene.start,{limit:3}).cost.keys()].find(c=>!taken.has(c))
          X.ensure(legal,'The arrival is occupied.')
          draft.zone.start=[legal.x,legal.y]
        }
      }
      incoming=draft.zone
      return draft
    }}
  function attach(runtime){
    api=runtime
    Object.assign(session,field(session),residents(session),neighbors(session),{
      defeat:retry=>{
        const again=()=>{api.hide();session.rollback();retry();session.initRoster()}
        const choices=[['Retry the encounter.',again,'gold']]
        if(options.direct)choices.push(['Load an earlier save.',()=>options.menu?.('F7')])
        else choices.push(['Return to editor.',options.exit])
        api.show(root.title,'You fell in '+session.map.title,'A fight can start differently next time.',choices,'defeatPanel',again)
      }
    })
    if(root.routes)session.tactics=formations(session)
    if(options.restore)session.hydrate=()=>hydrate(session,options.restore)
    options.setup?.(session)
  }
  // One speculative route, with bounded decode concurrency. Never decode all neighbors
  // on entry. Only the final crossing can change region, time or permissions.
  let destination,scouting=false,provisional
  async function scout(goal){
    if(goal!==destination){
      if(goal)provisional=null
      kit.reserveSurvey?.()
    }
    destination=goal
    if(scouting||!kit.warm||!goal)return
    const road=typeof goal==='string'
    const link=!road&&(zone.exits.find(e=>e.link&&!e.link.when&&e.tiles.includes(goal))?.link||
      session.map.exits?.find(e=>!e.when&&e.cell[0]===goal.col&&e.cell[1]===goal.row))
    const next=road?X.page(root,goal):link&&X.landing(root,link)?.map
    if(!next)return
    scouting=true
    try{
      const live=()=>frame.isConnected&&!busy&&destination===goal
      const pieces=X.manifest(next,kit.reg).pieces
      const scene=async()=>{
        if(!options.direct){await kit.warm(pieces,live);return}
        // Prepare the graph before the plate. A heavy resident sheet need
        // not delay either, particularly on the short descent to the shaft.
        await new Promise(r=>requestAnimationFrame(r))
        if(!live())return
        // Gecko's old fork alone exceeds the ordinary 256 pieces.
        // Reserve only for an actual approach, never on district entry.
        if(root.m01&&next.survey&&next.site==='gecko')
          kit.reserveSurvey?.(pieces.length+X.manifest(session.map,kit.reg).pieces.length)
        const map=regionMap(root,visit,next.id)
        const draft=provisional={key:plateKey(map),scene:W.compilePlay(map,kit.reg)}
        await prime(plates,kit,pieces,map,draft.key,()=>draft,live)
      }
      const start=performance.now()
      await Promise.all([api.warmCast(next,live),scene()])
      if(road&&live()){
        telemetry.prefetch.push({id:next.id,ms:Math.round(performance.now()-start),pieces:pieces.length,
          ground:!!(provisional&&plates.read(provisional.key))})
        if(telemetry.prefetch.length>16)telemetry.prefetch.shift()
      }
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
    incoming=null
    provisional=destination=null
    zone=z
    const m=z.mapper
    visit.here=m.scene.map.id
    const region=localState(visit)
    if(!telemetry.enters.length&&options.restore&&!options.reentry){
      const {dir,row}=options.restore.at
      Object.assign(api.player,{dir,row})
    }else {
      region.visits++
      if(m.scene.map.highland||m.scene.map.ruin){
        const facing=m.landingFacing??m.scene.map.entryRotation
        api.player.dir=facing<3?1:-1
        api.player.row=facing<3?facing-1:4-facing
      }
    }
    m.crossBorder=(link,escape)=>travel(link,escape)
    m.ambient=()=>({minute:api.state.clockMin,flags:visit.flags})
    const floor=m.scene.map
    const shelter=!z.indoor&&(floor.roofShelter??!!floor.survey)
    let windCell
    function underRoof(){
      const cell=api.player.cell
      if(!cell||cell===windCell)return
      windCell=cell
      const next=m.scene.roofCells.has(W.roomAddress(floor,cell))
      if(next!==!!m.windShelter){
        m.windShelter=next
        api.syncWind?.()
      }
    }
    if(shelter)underRoof()
    m.interact=(id,item)=>{
      if(busy)return true
      if(item.exit?.vertical){
        const e=item.exit,reason=refusal(api.state.combat)
        if(reason){api.warn(reason);return true}
        if(!api.free()||!m.closeTo(item,api.player))return true
        const source=zone
        const choose=link=>{
          const valid=()=>zone===source&&!busy&&api.free()&&m.closeTo(item,api.player)&&
            (link.vertical.method!=='lift'||m.scene.ids.get(link.vertical.gate)?.o.door?.open)
          if(!valid()||!session.checkExit(link))return
          api.useVertical(item,()=>{
            if(valid())return travel(link,undefined,operated)
          })
        }
        if(e.vertical.method==='lift'){
          const buttons=session.map.exits.filter(b=>samePanel(e,b)).map(link=>{
            const dest=X.page(root,link.to)
            return [dest.elevation+' · '+dest.title,()=>{api.hide();choose(link)}]
          })
          api.show('Service lift',session.map.title,'Select a landing.',
            [...buttons,['Stay here.',api.hide]],'terminal',api.hide,m.scene.ids.get(e.vertical.fixture)?.o)
        }else choose(e)
        return true
      }
      if(item.exit){travel(item.exit);return true}
      return session.use?.(id,item)
    }
    m.tick=dt=>{
      if(busy||options.paused?.()||!api.live())return
      if(shelter)underRoof()
      m.mist?.tick(dt,visit.flags,api.state.combat)
      session.advance?.(dt)
      options.tick?.(dt)
      const hero=api.player
      const goal=hero.moving?api.road().at(-1):null
      if(goal!==destination)scout(goal)
    }
    session.sides=floor.range?fieldSides(session):null
    session.initRoster()
    session.entered?.()
    optionsChanged()
    telemetry.enters.push({id:visit.here,at:[api.player.cell.col,api.player.cell.row]})
    if(telemetry.enters.length>64)telemetry.enters.shift()
    kit.retain?.(X.manifest(session.map,kit.reg).pieces)
  }
  async function travel(exit,escape,item){
    if(busy||(!api.free()&&!(escape&&api.state.combat.active)))return false
    if(!session.map.exits?.includes(exit))return false
    if(exit.vertical&&(item!==operated||
      verticalFace(zone.mapper.scene,exit,zone.mapper.stepOccupancy())!==api.player.cell))return false
    const grid=zone.exits.find(e=>e.link===exit)
    if(grid?!grid.tiles.includes(api.player.cell):api.player.cell!==zone.mapper.scene.at(W.hex(session.map,...exit.cell))){
      api.warn('Stand on the crossing first.');return false
    }
    if(session.checkExit&&!session.checkExit(exit))return false
    const dest=X.landing(root,exit)
    if(!dest){api.warn('The crossing has no destination.');return false}
    return cross(exit,dest,escape)
  }
  async function cross(exit,dest,escape){
    const from=visit.here
    const now=performance.now()
    try{
      busy=true
      frame.inert=true
      destination=null
      if(session.area.lastActive!=null)session.area.lastActive=api.state.clockMin
      snapshotDoors(visit,session.map)
      const returning=!!visit.regions[dest.map.id]?.visits
      const record=await prepare(regionMap(root,visit,dest.map.id),kit,plates,provisional)
      provisional=null
      if(!frame.isConnected)return false
      const target=record.zone.mapper.scene
      const landing=target.at(dest.point)
      X.ensure(exit.verge||landing,'Blocked landing in '+dest.map.title)
      // The authored post of a recruited resident is empty. Match load
      // and re-entry here or a ghost can block a return landing.
      const taken=W.occupancy(target,api.residents(record.zone).filter(a=>!visit.away[a.id]))
      let cell=exit.verge?roadCell(target,exit.arrival,taken):landing
      for(const trap of api.state.traps||[])if(trap.armed&&trap.zoneId===record.zone.id)taken.add(target.at(trap))
      const back=record.zone.exits.find(e=>e.link&&e.id===exit.target)
      if(back?.street)X.ensure(cell&&!taken.has(cell),'The landing is occupied.')
      if(exit.vertical){
        const pads=verticalLanding(target,exit,taken)
        if(!pads){api.warn('The landing is occupied.');return false}
        if(!api.free()||api.player.cell!==verticalFace(zone.mapper.scene,exit,zone.mapper.stepOccupancy())||!session.checkExit(exit))return false
        cell=pads.p
        record.zone.mapper.partyPad=pads.q
      }else if(back&&!exit.arrival)cell=inside(target,record.zone.exits,back,taken)
      else if(record.zone.exits.length)cell=inside(target,record.zone.exits,null,taken,cell)
      else if(taken.has(cell))cell=[...W.paths(landing,{limit:3}).cost.keys()].find(p=>!taken.has(p))
      X.ensure(cell,'The landing is occupied.')
      if(back?.side&&!exit.arrival)record.zone.mapper.inbound=[back.x,back.y]
      if(dest.map.highland)record.zone.mapper.landingFacing=exit.rotation
      record.zone.start=[cell.x,cell.y]
      // Preserve a legal endpoint when the old map releases its grid.
      // A suspended half-step would reappear frozen on the next visit.
      session.settle()
      const entering=performance.now()
      incoming=record.zone
      try{await api.enter(record.zone,record.blob,false,escape)}finally{incoming=null}
      record.timing.enter=performance.now()-entering
      api.time(exit.minutes??2)
      telemetry.trips.push({from,to:visit.here,returning,timing:record.timing,ms:Math.round(performance.now()-now)})
      if(telemetry.trips.length>64)telemetry.trips.shift()
      options.crossed?.(exit)
      api.note('Entered '+zone.title+'.')
      optionsChanged()
      return true
    }catch(e){
      api.warn(e.message)
      telemetry.errors.push(e.message)
      return false
    }finally{kit.reserveSurvey?.();busy=false;frame.inert=false;if(frame.isConnected)frame.contentWindow.focus()}
  }
  return session
}
