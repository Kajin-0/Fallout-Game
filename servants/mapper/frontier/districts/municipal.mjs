// Runs in Servants' own same-origin frame. No copy of the claimant, the
// clock or an NPC record is stored in the editor document.
import {reviewPlacements} from '../../placement-review.mjs'
import {cityEdges,sections,inside,localPath} from '../../borders.mjs'
import {posts,reviewOccupations} from './occupations.mjs'
import {herd,graze,seatStock} from './livestock.mjs'
import {installTurnout} from './turnout.mjs'
import * as city from './citizens.mjs'
import {options,stall} from './everyday.mjs'
import * as plaza from './plaza.mjs'
import {workday} from './workday.mjs'
import {staffPosts,workStep} from './duty.mjs'
import {openStreets} from './arrivals.mjs'
import * as W from '../../world.mjs'
import * as R from '../../render.mjs'
import {manifest,ensure,unlocked} from '../../project.mjs'
import {actorSource,zoneFor,passingPlace} from '../../zone.mjs'
import {surveyTown,migrateLot,pair,shift,free,sliderStep} from './doors.mjs'
import {clearance} from '../apron.mjs'
import {streetMap,streetArt,start,staffStreet,bindStreet,paintStreet,publicReturn,door} from './work-street.mjs'
import {courtArt,courtPlan,movePosts,bindCourt,rooms,bunkDoor} from './buildings.mjs'
import {closed,councilOptions,readCouncil} from './council-services.mjs'
import {fitCourtyard,searchCourtyard,pickCouncilLock} from './courtyard.mjs'

const xy=c=>({x:c.x,y:c.y})
const text=t=>String(t).replace(/[<>&]/g,'')
const streetSet=()=>state.story.townWorks??={}

function cast(z,{s,m,posts},approach){
  if(!posts.size){
    if(m.actors.length)z.zoneActors=m.actors.map(a=>{
      const person=actorSource(a)
      person.fieldSpec.faction=a.ai==='guard'?'vcSecurity':a.skin.startsWith('Primitive')?'stacks':'vcCitizen'
      return {...person,patrol:shift(s,a),label:'Talk to '+a.name,work:{reply:text(a.reply||a.examine||a.role||a.name).replace(/^“|”$/g,''),
        shop:a.shop&&structuredClone(a.shop)}}
    })
    return
  }
  for(const a of z.zoneActors){
    const place=posts.get(a.id)
    Object.assign(a,xy(place),{dir:place.dir,_homeX:place.x,_homeY:place.y,_homeDir:place.dir})
    // The original appearance, uniform, live persona and script are never
    // reassigned by converting a post to an editor handle.
    delete a.buildingId
    const track=shift(s,place)
    if(track)a.patrol=track
    else delete a.patrol
    const near=approach(a)
    if(near)a.anchor=pair(near)
  }
}
function badge(t,e,usable){
  const r=e.rect
  const y=e.o.onRoof?r.y+r.h*.5:r.y+r.h*.56
  const hit=usable?[Math.min(123,Math.max(55,r.w*.82)),Math.min(108,Math.max(47,r.h*.78))]:
    [Math.min(t.hit?.[0]||55,Math.max(26,r.w*.81)),Math.min(t.hit?.[1]||44,Math.max(22,r.h*.77))]
  Object.assign(t,{x:Math.round(r.x+r.w*.5),y:Math.round(y),hit:hit.map(Math.round),
    subject:e.o.id,goal:{...xy(e.o),id:e.o.id}})
  // Give the side of the desk its own surface, clear of the notary press.
  if(t.detail==='weigh')t.x+=Math.round(r.w*.35)
  delete t.buildingId
  delete t.scenery
}

function counters(z,{m,s,refs,signs},approach){
  const details=DistrictDetails.places.get(z.id)||[]
  for(const item of details){
    badge(item,signs.get(item.detail),false)
    if(plaza.matches(m))plaza.placeDetail(item,s)
  }
  for(const [key,t] of Object.entries(z.zoneProps||{})){
    const e=refs.get(key)
    if(!e)continue
    delete t.scenery
    if(z.id==='outerCourtyard'&&!m.survey){
      // These surfaces already have calibrated hand positions from the
      // pilot. The press sits on a desk, so aim at its accessible lip.
      if(key==='stampPress'){
        badge(t,e,true)
        t.buildingId='field'
        t.x+=7;t.y+=5
        t.hit=[61,64]
        delete t.goal
      }
      continue
    }
    if(key==='packRail'&&z.id==='outerCourtyard'&&m.survey?.source==='vctyctyd'&&m.elevation===0){
      t.look=false
      t.label='Inspect the freight rail'
    }
    badge(t,e,!t.look)
    // The standing clerk and the petitioner overlap both sides of the
    // padded sprite. Only the solid wooden face owns the foreground hit.
    if(z.gallery&&key==='auctionPodium')Object.assign(t,{
      x:e.o.x-6,y:e.o.y-42,hit:[52,70],frontFace:true
    })
    if(key==='cisternExitDoor'&&e.o.proto==='ladder')Object.assign(t,{
      name:'Iron ladder to Maintenance',label:'Climb back to the Maintenance Tunnels',
      examine:'The rungs go up to the bulkhead. Two chalk strokes on the last one point to the Stacks ladder.'
    })
    if(key==='maintExitDoor')Object.assign(t,{name:'Workshop ladder',label:'Climb to Citizen’s Walk',examine:'The last rung leads back to the Maintenance Center.'})
    const c=approach(t.goal)
    ensure(t.look||c,'Move the counter near an open hex · '+key)
    if(c)t.anchor=pair(c)
  }
}
function runDesk(z,m,key,item){
  const shutter=m.shopOpen?.(key)
  if(shutter&&!state.story.imprisoned)return update(shutter)
  if(state.story.workStreet&&z.id==='outerCourtyard'&&!state.story.imprisoned){
    const closed=m.closed?.(key)
    if(closed)return update(closed)
    if(m.buildings&&z.buildingFor(key))return m.buildingUse(key,item)
    if(key==='keeper')return talk()
    if(item.street){
      if(key==='dose')return collect20()
      if(key==='hatch'){
        const leaf=m.scene.ids.get(door).o
        const toggle=()=>runDesk(z,m,'part-'+door,{subject:door})
        if(m.insideOffice())return toggle()
        return window.useProcessingDoor2274(leaf.door.open,toggle)
      }
      if(key==='cache')return reachFixture2274(item,()=>inspectCache())
      if(key==='cellarHatch'||key==='toolBarrel')return window.runZoneAction('stacksTenements',key)
      if(key==='console')return terminal()
      if(key==='pump')return inspectPump()
      if(key==='gauge')return window.readWashGauge2274()
    }
  }
  if(state.story.imprisoned||!key.startsWith('part-'))return window.runZoneAction(z.id,key,item)
  const o=m.scene.ids.get(item.subject)?.o
  if(!o)return
  if(item.councilReader)return reachFixture2274(item,()=>readCouncil(m,item))
  if(item.courtyard)return reachFixture2274(item,()=>searchCourtyard(z,m,item))
  if(o.door){
    try{
      const opened=!o.door.open
      const actors=m.actors()
      m.changeDoor(o.id,opened,[{...player,nextCell:route[0]},...(m.workday?actors.map(m.workday.moving):actors)])
      ;(state.story.cityDoors??={})[z.id+'/'+o.id]=opened
      if(state.story.autoSliders)delete state.story.autoSliders[z.id+'/'+o.id]
      window.rebuildZoneGrid(z.id)
      window.refreshZoneMarkers()
      renderScene16()
      audio.play('door')
      update(opened?'Door open.':'Door closed.')
    }catch(e){warn(e.message)}
  }else if(o.action){
    const a=o.action.apply
    if(streetSet()[a.once])return update(o.examine)
    streetSet()[a.once]=true
    window.workDistrictMinutes(a.minutes)
    update(text(a.note))
    renderScene16()
  }else update(text(o.examine||o.label))
}
function fixPosts(z,m,scene){
  m.district=z.id
  m.followCorners=true
  m.actors=()=>[
    ...(z.zoneActors||[]).filter(a=>!a.hiddenWhen?.()&&(!a.showWhen||a.showWhen()))
      .map(a=>state.npcCombat?.[(z.visitors?.has(a.id)?'outerCourtyard':z.id)+':'+a.id]||a),
    z.dogStops&&state.dog?.isDog&&state.dog,
    ...companionsPresentHere2274().map(cp=>({...cp,nextCell:followSteps.get(cp)?.to}))
  ].filter(Boolean)
  m.ambient=()=>({minute:state.clockMin,flags:state.story?.townWorks||{}})
  const hidden=m.hidden
  m.hidden=t=>{
    // The outdoor bar sign and vault portal hang on the facade. The
    // roof tile covers the anchor, not the sign painted on the street.
    // The ordinary approach, reach and clearance checks still apply.
    if(scene.map.survey&&t?.goal&&t.subject){
      const part=scene.ids.get(t.subject)?.o
      if(part?.counter==='spittoonDoor'||part?.counter==='vault8Gate')return false
    }
    if(!scene.map.survey&&t?.id==='stampPress')return (m.reveal.get('field')??0)<.18
    if(t?.kind==='prop'&&t.zoneId==='outerCourtyard'&&!t.goal)return false
    if(t?.goal&&scene.ids.get(t.subject)?.o.onRoof)return (m.reveal.get(scene.ids.get(t.subject).group)??0)>.8
    return hidden(t)
  }
}
function configure(table,z,reg,art,regional){
  const {m,refs,s,add}=table
  const ordinary=Object.entries(z.zoneProps||{}).filter(([k])=>refs.has(k)&&!(z.herd&&k==='packBrahmin'))
  const doors=m.objects.filter(o=>o.door)
  const src={...m,exits:[],objects:z.herd?m.objects.filter(o=>o.id!=='bull'):m.objects}
  const open=!m.survey&&doors.some(o=>!o.door.open)?W.compile({...src,objects:src.objects.map(o=>
    o.door?{...o,door:{...o.door,open:true}}:o)},reg):s
  const reachable=new Set(open.cells.map(c=>c.row*4096+c.col))
  // The address pass already built this lattice. Transfer it at most
  // once, only when all actual leaf and lock states agree. Survey address
  // checks can have opened a locked door, so never assume agreement.
  let initial=s
  const court=z.id==='outerCourtyard'&&m.survey?.source==='vctyctyd'&&m.elevation===0
  const prepare=(street,buildings)=>{
    const block=court&&buildings
    let plan=street&&court?streetMap(src):src
    if(block)plan=courtPlan(plan)
    const expanded=block&&W.compile({...plan,objects:plan.objects.map(o=>o.door?
      {...o,door:{...o.door,open:true}}:o)},reg)
    if(expanded){
      const problems=reviewPlacements(expanded,src)
      const staff=z.zoneActors.map(a=>({id:a.id,x:a._homeX??a.x,y:a._homeY??a.y,dir:a._homeDir??a.dir}))
      problems.push(...reviewOccupations(expanded,staff,posts,510))
      ensure(!problems.length,plan.id+' · '+problems.join(' · '))
    }
    const grid=block?new Set(expanded.cells.map(c=>c.row*4096+c.col)):reachable
    const objects=plan.objects.filter(o=>!street||
      !(z.id==='processingGate'&&['chain','tag'].includes(o.id))).map(o=>{
      if(!o.door)return o
      const saved=state?.story?.cityDoors?.[z.id+'/'+o.id]
      return {...o,door:{...o.door,...typeof saved==='boolean'&&{open:saved}}}
    })
    const match=!z.herd&&!street&&initial&&objects.every(o=>{
      if(!o.door)return true
      const other=initial.ids.get(o.id).o.door
      return o.door.open===other.open&&o.door.locked===other.locked
    })
    const scene=match?{...initial,map:{...initial.map,exits:[]}}
      :!z.herd&&!street&&initial?.surveyFloor&&z.id==='outerCourtyard'
        ?W.takeSurvey(initial,new Map(objects.filter(o=>o.door).map(o=>[o.id,o.door])))
        :W.compilePlay({...plan,objects},reg)
    initial=null
    const visual=R.artwork(scene,art)
    const zone=zoneFor(scene,visual,art)
    z.actorSize=zone.actorSize
    const live=z.mapper=zone.mapper
    if(z.herd){
      live.graze=(...args)=>graze(live.scene,...args,live.actors,player,route,toward)
      live.seatStock=at=>seatStock(z.herd,live.scene,at,state.npcCombat,z.id)
    }
    if(city.downtown(m)||z.id==='vcMaintenance'){
      live.everyday=(ctx,book)=>options({...ctx,shop:()=>stall(ctx.id,ctx.actor,book)})
    }
    live.workStreet=street
    live.buildings=buildings
    if(block)live.siteAt=rooms(scene)
    live.ground=visual.base
    fixPosts(z,live,scene)
    const {approach,closeTo,hidden}=live
    const resolve=()=>{
      if(z.crossings){
        const routes=z.crossings
        z.exits=sections(live.scene,routes)
        live.limitView?.setCrossings(z.exits)
        live.passingPlace=passingPlace(live.scene,z.exits)
        live.localPath=(a,b,blocked)=>localPath(live.scene,live.actors(),z.exits,a,b,blocked)
      }
      z.zoneProps={...Object.fromEntries(ordinary),...zone.zoneProps}
      // Leave the desk visible through the arch when the roof is cut.
      for(const o of doors){
        const t=z.zoneProps['part-'+o.id]
        if(t&&o.cutaway){t.y=t.goal.y-34;t.hit[1]=68}
        // D07's stair is 42 units west of the jamb. Once the leaf is
        // open keep its Close target on the right half of the frame.
        if(t&&city.downtown(m)&&o.id==='survey-226576'&&live.scene.ids.get(o.id).o.door.open){
          t.x=t.goal.x+15
          t.hit[0]=50
        }
      }
      // Preserve both sides of a shut door, but never land on a stray
      // hex behind a window or inside the thickness of a corner.
      const ok=c=>c&&(grid.has(c.row*4096+c.col)||city.downtown(m)&&c.col>=133&&c.col<=141&&c.row>=102&&c.row<=116)
      live.cells=doors.length?live.scene.allCells.filter(ok):live.scene.cells
      fitCourtyard(z,live,{approach,closeTo})
      if(city.downtown(m)){
        city.service(live)
        live.inWorkshop=()=>live.roomAt(player.cell)==='eave-50-47'
        // Reuse the room and door state. Never tie the field to the
        // last choice clicked, which also runs on failure and refusal.
        const enqueue=live.enqueue
        live.syncCell=()=>{
          // Pulse only for the discharged player. Wait until the party
          // has cleared the doorway before restoring Della's barrier.
          const story=state.story
          if(story.cellBDischarge&&window.ACTIVE_ZONE_ID===z.id&&player.cell&&
            reachable.has(player.cell.row*4096+player.cell.col)&&!player.moving&&
            !live.actors().some(a=>a!==state.npcCombat?.['vcDowntown:prisonerJora']&&
              !a.dead&&Math.hypot(a.x-11247,a.y-3584)<48))
            story.cellBDischarge=false
          const on=city.powered(story)
          if(on===live.scene.ids.has(city.cellGate))return
          live.setBarrier(s.ids.get(city.cellGate).o,on)
          resolve()
          if(window.ACTIVE_ZONE_ID===z.id)window.rebuildZoneGrid(z.id)
        }
        live.enqueue=(...args)=>{live.syncCell();enqueue(...args)}
        live.workday=workday(z,live,city.work)
      }
      if(plaza.matches(m)){
        plaza.service(live)
        live.everyday=(ctx,book)=>councilOptions(live,ctx,book)
        live.shopOpen=id=>id==='cnHost'&&closed(live,state)
        live.pickCouncilLock=item=>pickCouncilLock(z,live,item)
        live.workday=workday(z,live,z.gallery?plaza.courtWork:plaza.work)
      }
      if(city.downtown(m)||plaza.matches(m)){
        live.openPublic=id=>{
          const leaf=live.scene.ids.get(id)?.o.door
          if(!leaf||leaf.locked||leaf.open)return
          try{
            live.changeDoor(id,true,[{...player,nextCell:route[0]},...live.actors().map(live.workday.moving)])
          }catch{return}
          ;(state.story.cityDoors??={})[z.id+'/'+id]=true
          window.rebuildZoneGrid(z.id)
          window.refreshZoneMarkers(true)
        }
      }
      if(street&&court){
        live.hidden=hidden
        bindStreet(z,live)
        if(block){
          bindCourt(z,live,()=>runDesk(z,live,'part-'+door,{subject:door}))
          live.workday=workday(z,live)
          live.openBunks=()=>pass(bunkDoor)
          live.openTap=()=>pass('survey-151148')
          function pass(leafId){
            const leaf=live.scene.ids.get(leafId).o.door
            if(leaf.open||leaf.locked)return
            try{
              live.changeDoor(leafId,true,[{...player,nextCell:route[0]},...live.actors().map(live.workday.moving)])
            }catch{return} // Blocked swing. Stay at the step.
            ;(state.story.cityDoors??={})[z.id+'/'+leafId]=true
            window.rebuildZoneGrid(z.id)
            window.refreshZoneMarkers(true)
            if(!live.hidden(live.scene.ids.get(leafId).o))audio.play('door')
          }
        }
        const enqueue=live.enqueue
        live.enqueue=(list,g,...rest)=>{enqueue(list,g,...rest);paintStreet(live,list,g,art)}
      }
      const locate=live.cellAt
      live.cellAt=(x,y)=>{
        const c=locate(x,y)
        return ok(c)?c:null
      }
    }
    resolve()
    const change=live.changeDoor
    live.changeDoor=(...args)=>{change(...args);resolve()}
    if(city.downtown(m)||plaza.matches(m)){
      const pads=city.downtown(m)?[[263696,133,200,135,198]]:plaza.leaves;
      const thresholds=pads.filter(([n])=>typeof n==='number').map(([n,x,y,u,v])=>
        ['survey-'+n,[W.hex(live.scene.map,x,y),W.hex(live.scene.map,u,v)]])
      live.approachSliders=cell=>{
        const story=state.story
        if(!story||story.imprisoned||window.ACTIVE_ZONE_ID!==z.id)return
        const actors=[{...player,nextCell:route[0]},...live.actors().map(a=>live.workday?.moving(a)||a)]
        const action=state.combat?.action
        if(action?.to)actors.push(action.to)
        for(const [id,approach] of thresholds){
          const key=z.id+'/'+id,entry=live.scene.ids.get(id)
          const open=sliderStep(entry,approach,cell,actors,{
            powered:!story.blackout&&!story.powerOutage&&entry?.o.door?.powered!==false,
            curfew:window.isNight2274?.()&&!story.curfewWarned&&!state.bag.vault8Pass&&!story.chiefServant,
            openedHere:!!story.autoSliders?.[key]
          })
          if(open===undefined)continue
          try{live.changeDoor(id,open,actors)}catch{continue}
          ;(story.cityDoors??={})[key]=open
          if(open)(story.autoSliders??={})[key]=true
          else delete story.autoSliders[key]
          window.rebuildZoneGrid(z.id)
          window.refreshZoneMarkers(true)
          audio.play('door')
        }
      }
    }
    live.arrival=cell=>{
      const busy=W.occupancy(live.scene,live.actors())
      const clear=c=>!busy.has(c)&&!window.isPointOnExit2274(c)
      if(street&&court){
        for(const t of state.traps||[])if(t.armed&&t.zoneId===z.id)busy.add(live.scene.at(t))
        if(block&&cell.x===z.workShaft[0]&&cell.y===z.workShaft[1]){
          const inside=c=>live.siteAt(c)==='processingAnnex'&&clear(c)
          return inside(cell)?cell:free(live.cells,cell,inside)||cell
        }
        const landing=publicReturn(z,live.scene,cell,clear)
        if(landing)return landing
      }
      if(clear(cell))return cell
      return free(live.cells,cell,c=>clear(c)&&!live.trace(cell,c,'move'))||
        free(live.cells,cell,clear)||cell
    }
    if(z.visitors&&state?.story?.courtBuildings)live.workday=workday(z,live)
    live.workStep=a=>workStep(a,live,state.clockMin,
      {x:player.x,y:player.y,nextCell:route[0]},window.isPointOnExit2274)
    live.use=(key,item)=>runDesk(z,live,key,item)
    return live
  }
  // Loading the campaign compiles addresses. Only entered districts
  // allocate ground plates and roofs. The oldest inactive district can
  // be rebuilt from ordinary v21 door and work flags.
  z.activate=()=>{
    const old=z.mapper
    const buildings=!!state?.story?.courtBuildings&&(court||z.id==='processingGate')
    if(court)z.selectRoster?.(buildings)
    const bunkChanged=court&&buildings&&old?.buildings&&!!state.story.cityDoors?.[z.id+'/'+bunkDoor]!==old.scene.ids.get(bunkDoor).o.door.open
    const visitorsChanged=z.visitors&&!!state?.story?.courtBuildings!==!!old?.workday
    const altered=visitorsChanged||bunkChanged||old&&doors.some(o=>(state?.story?.cityDoors?.[z.id+'/'+o.id]??o.door.open)!==old.scene.ids.get(o.id).o.door.open)
    const street=!!state?.story?.workStreet&&(court||z.id==='processingGate')
    const live=!old||altered||old.workStreet!==street||old.buildings!==buildings?prepare(street,buildings):old
    live.reveal.clear()
    // Import only the four undisturbed legacy posts, once on load.
    if(court&&buildings&&!state.story.courtPosts){
      for(const a of z.zoneActors){
        if(!Object.hasOwn(posts,a.id))continue
        const t=state.npcCombat?.[z.id+':'+a.id]
        if(t&&!t.dead&&!t.hostile&&!t.moved&&!t.ko&&!t.prone&&!t.downed)
          Object.assign(t,{x:a._homeX,y:a._homeY,dir:a._homeDir})
      }
      state.story.courtPosts=true
    }
    // Import the old canvas post before drawing the district. Never pull a
    // combatant, casualty or passenger back to work on a return visit.
    if(court&&buildings&&!state.story.shopCounter){
      const t=state.npcCombat?.[z.id+':courtyardTrader']
      if(t&&!t.dead&&!t.moved&&!t.hostile&&!t.ko&&!t.prone&&!t.downed&&t.hp>0){
        const a=z.zoneActors.find(o=>o.id===t.id)
        if(a){Object.assign(t,{x:a._homeX,y:a._homeY,dir:a._homeDir});delete t.workOrder}
      }
      state.story.shopCounter=true
    }
    if(window.ACTIVE_ZONE_ID===z.id)z.turnout?.advance(z.id,0,true)
    if(city.downtown(m)){city.migrate(z);live.syncCell()}
    if(plaza.matches(m))plaza.migrate(z)
    migrateLot(state,z.id,live.scene,live.cells,z.zoneActors)
    for(const a of z.herd||[]){
      const saved=state.npcCombat?.[z.id+':'+a.id]
      a.dir=saved?.dir??a._homeDir
      if(!saved){a.x=a._homeX;a.y=a._homeY}
    }
    for(const a of z.zoneActors||[])if(a.duty){
      a._foot=null
      if(a._patrolIdx==null)a._job=null
    }
    return live
  }
  z.width=m.width;z.height=m.height;z.gridYStart=m.hexY
  z.buildings=[];z.walls=[];z.blockedPolys=[];z.solidPolys=[];z.wallBoxes=[]
  z.exits=[...(z.exits||[]).map(e=>({...e,...table.placements.get(e.to)})),...add]
  if(m.survey){
    z.start=pair(s.start)
    const point=c=>s.at(W.hex(m,...c))
    if(m.survey.dog)z.dogStops=m.survey.dog.map((xy,i)=>[...pair(point(xy)||s.start),...(z.dogStops[i]||[0,0,1]).slice(2)])
    const landing=new Map()
    for(const [from,c] of table.gates){
      const other=free(s.cells,c,p=>p!==c&&p.near.length>2&&!m.actors.some(a=>a.x===p.x&&a.y===p.y)&&!s.trace(c,p,'move'))
      landing.set(from,pair(other||s.start))
    }
    for(const e of z.exits)if(e.kind==='world'){
      const c=point(m.survey.road||m.spawn)||s.start
      Object.assign(e,{x:c.x,y:c.y,radius:45,poly:undefined,hexes:[pair(c)],pushBack:z.start})
    }
    // Some desk handlers still carry a pre-survey pixel position. Keep
    // permission checks in the original router and rebase only the arrival.
    z.entryFrom=(from,requested)=>{
      if(m.survey.custody&&state.story?.imprisoned)return pair(point(m.survey.custody)||s.start)
      if(requested&&requested[0]>4096)return requested
      return landing.get(from)||z.start
    }
  }
  if(regional&&z.exits.length){
    z.crossings=cityEdges(m,z.exits,table.gates)
    // Compile the actual door and actor state before leaving combat.
    // Advertise the same centres even before the first live visit.
    z.exits=sections(s,z.crossings)
    z.landingFrom=from=>{
      const live=z.activate()
      // Old shop and allocation saves can still leave. Their former
      // street mouths are arrival hints only, never new outward orders.
      const edge=z.exits.find(e=>e.to===from)||
        (z.continuous?.includes(from)&&table.gates.get(from))
      if(!edge)return
      const busy=W.occupancy(live.scene,live.actors())
      for(const t of state.traps||[])if(t.armed&&t.zoneId===z.id)busy.add(live.scene.at(t))
      if(z.id==='processingGate'){
        for(const a of [!live.workStreet&&npc,...crew,state.combat?.foe])if(a&&a.hp!==0)busy.add(live.scene.at(a))
      }
      const cell=inside(live.scene,z.exits,edge,busy)
      return cell&&pair(cell)
    }
  }
  z.indoor=!!m.indoor
  z.five=true
  // All initial counter and post anchors share the very same occupied
  // cells. Discard this tree before any actor can move or a door can open.
  const busy=W.occupancy(s,m.actors)
  let tree
  const near=point=>W.approach(s,point,s.start,busy,tree??=W.paths(s.start,{occupied:busy}))
  cast(z,table,near)
  staffPosts(z,table)
  if(plaza.matches(m)){
    plaza.populate(z,m)
    if(z.gallery)plaza.delegation(z,m,SERVANTS_ZONES.vcCouncilChamber)
  }
  if(court){staffStreet(z,m);z.workStart=pair(W.hex(m,...start));z.workReturn=pair(W.hex(m,117,167));z.workLadder=pair(W.hex(m,130,162))}
  counters(z,table,near)
  if(plaza.matches(m)&&z.zoneProps.auctionPodium)
    z.zoneProps.auctionPodium.examine='The gallery podium stands at the head of the benches. Call Lot #09 here when you’re ready.'
  if(m.district==='processingGate')clearance(s,z,0,SERVANTS_NPCS)
}

export async function installTown({kit,drafts}){
  const index=surveyTown(drafts,kit.reg,SERVANTS_ZONES,DistrictDetails)
  // Install only on the intact campaign survey. Other editions and old
  // chamber saves retain the original controlled chamber and exits.
  const court=index.get('vcCouncil'),room=index.get('vcCouncilChamber')
  if(court&&room&&plaza.matches(court.m)&&court.refs.has('auctionPodium')&&
    court.s.ids.get('survey-87344')?.o.proto==='sv-s95-56'&&room.refs.has('chamberHatch')){
    const z=SERVANTS_ZONES.vcCouncil
    const hatch={id:'gallery-grate',proto:'square-hatch',...xy(W.hex(court.m,104,165)),solid:false}
    court.m.objects.push(hatch)
    court.s=W.compilePlay(unlocked(court.m),kit.reg)
    for(const [id,part] of [['chamberHatch',hatch.id],['chamberRelay','survey-87344']]){
      z.zoneProps[id]={...SERVANTS_ZONES.vcCouncilChamber.zoneProps[id]}
      court.refs.set(id,court.s.ids.get(part))
    }
    Object.assign(z.zoneProps.auctionPodium,{name:'Council gallery podium',label:'Check the public docket · Lot #09'})
    z.galleryArrival=pair(W.hex(court.m,100,149))
    z.gallery=true
  }
  const walk=index.get('vcDowntown')
  if(walk&&city.downtown(walk.m)){
    city.furnish(walk.m,drafts,kit.reg)
    walk.s=W.compilePlay(unlocked(walk.m),kit.reg)
    const service=index.get('vcMaintenance')
    if(service){
      const up=service.m.objects.find(o=>o.counter==='maintExitDoor')
      Object.assign(up,{proto:'sv-s143-139',offset:[0,0],scale:1,castsShadow:false})
      // Retain addressed tools, counter, diagnostic terminal and floor drain.
      const loose=new Set(['exit-call','feed','runoff','vice','jigs','burner'])
      service.m.objects=service.m.objects.filter(o=>!loose.has(o.id))
      service.s=W.compilePlay(unlocked(service.m),kit.reg)
      service.refs.set('maintExitDoor',service.s.ids.get(up.id))
    }
    // Keep the original service record for returning old saves only.
    const down=SERVANTS_ZONES.vcDowntown
    delete down.zoneProps.maintenanceDoor
    walk.refs.delete('maintenanceDoor')
    for(const key of ['weaponBench','maintTerminal']){
      down.zoneProps[key]={...SERVANTS_ZONES.vcMaintenance.zoneProps[key]}
      walk.refs.set(key,walk.s.entries.find(e=>e.o.counter===key))
    }
    walk.gates.set('vcMaintenance',walk.s.at(W.hex(walk.m,136,172)))
    walk.add=walk.add.filter(e=>!city.lanes.includes(e.to))
  }
  const ids=[...new Set([...index.values()].flatMap(({m})=>manifest(m,kit.reg).pieces))]
  if(drafts.some(m=>m.id==='outer-court'&&m.survey?.source==='vctyctyd'))
    ids.push(...[...streetArt,...courtArt].filter(id=>!ids.includes(id)))
  await kit.prepare(ids)
  const art=new Map(ids.map(id=>[id,kit.art.get(id)]))
  const regional=drafts.some(m=>m.survey)
  const recent=new Set()
  const arrive=openStreets()
  for(const [id,table] of index){
    const {m,s}=table
    const z=SERVANTS_ZONES[id]??={id,title:m.title,start:pair(s.start),
      zoneActors:[],zoneProps:{},walkPoly:[[0,0],[m.width,0],[m.width,m.height],[0,m.height]]}
    if(id==='outerCourtyard'&&m.survey?.source==='vctyctyd'&&m.elevation===0&&
        m.objects.some(o=>o.id==='bull'&&o.counter==='packBrahmin'&&o.proto==='team-ox')){
      z.herd=herd(m,z.zoneProps.packBrahmin)
      await window.prepareDistrictStock(z.herd[0])
    }
    configure(table,z,kit.reg,art,regional)
    if(z.herd)z.zoneActors.push(...z.herd)
    const mount=z.activate
    z.activate=()=>{
      recent.delete(z);recent.add(z)
      if(recent.size>4){
        const first=recent.values().next().value
        delete first.mapper
        recent.delete(first)
      }
      const live=mount()
      arrive(z,SERVANTS_ZONES)
      return live
    }
  }
  if(walk&&city.downtown(walk.m)){
    const down=SERVANTS_ZONES.vcDowntown
    city.population(down,walk.m,SERVANTS_ZONES)
    down.continuous=city.lanes
  }
  const yard=SERVANTS_ZONES.outerCourtyard
  if(yard.workStart){
    const {m}=index.get(yard.id)
    movePosts(yard,m)
    const orchard=SERVANTS_ZONES.vcOrchard
    if(orchard)installTurnout(yard,orchard,index.get(orchard.id).s)
    yard.workShaft=pair(W.hex(m,113,165))
  }
  // The old character screen and restart both begin on the yard.
  SERVANTS_ZONES.processingGate.activate()
  resetField()
  initCombat()
  fit()
  renderScene16()
}
