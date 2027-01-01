// M01 is a projection of the editable survey. A script address (for example
// the Annex terminal) need not be a place the player can load or save in.
import {streets,checkTown} from './districts/passages.mjs'
import {ensure} from '../project.mjs'

const absorbed=new Set(['processingAnnex','vcSpittoon','vcMaintenance','vcAmenities','vcAllocation','vcCouncilChamber'])
export const districts=Object.freeze(Object.fromEntries(Object.entries(streets).filter(([z])=>!absorbed.has(z))))
export const currentDistrict=id=>Object.hasOwn(districts,id)
// The actor and household keys are also used by witness, death and trade
// logic. Drop the physical shell, including any grid built at engine boot.
export function keepHouseholds(zones){
  for(const key of absorbed){
    const {id,title,zoneActors,zoneProps}=zones[key]
    zones[key]={id,title,zoneActors,zoneProps}
  }
}
const sources={outerCourtyard:'vctyctyd',vcDowntown:'vctydwtn',vcCouncil:'vctycocl',vcVault8:'vctyvlt'}
const levels={maintenanceTunnels:-1,vcOverflowCistern:-2,vcPerimeterRidge:1,vcVault8:-1,vcLaboratory:-1}
export const opening=Object.freeze([121,155])
const parts={service:['at-weapon-bench','test','at-maint-terminal'],shops:['serve-cold'],assignments:['box']}
export function campaign(root){
  ensure(root.id==='frontier'&&root.revision===1&&root.m01===1&&root.edition===5&&root.charter===1,'Expected the M01 campaign')
  const input=checkTown(root.maps.filter(m=>m.district))
  // Salvage only the occupied posts, actions and complete D07 assembly.
  // No obsolete room, roof, collision or second set of doors survives.
  const fittings=[]
  for(const [id,keys] of Object.entries(parts)){
    const m=root.maps.find(m=>m.id===id)
    const objects=keys.map(k=>m.objects.find(o=>o.id===k))
    ensure(objects.every(Boolean),'Missing Downtown fixture in '+id)
    fittings.push({id,district:m.district,objects,actors:id==='service'?[]:m.actors})
  }
  const retired=new Set([...absorbed].map(zone=>input.get(zone).id))
  const maps=root.maps.filter(m=>!retired.has(m.id)).map(m=>m.district?
    {...m,exits:m.exits.filter(e=>!retired.has(e.to))}:m)
  const live=checkTown(maps.filter(m=>m.district),districts)
  for(const [id,m] of live){
    ensure((m.survey?.source??null)===(sources[id]??null)&&m.elevation===(levels[id]??0),
      'Wrong M01 floor for '+id)
  }
  const index=new Map(maps.map(m=>[m.id,m]))
  ensure(index.size===maps.length,'Duplicate campaign map')
  for(const m of maps)for(const e of m.exits)
    ensure(index.has(e.to),'Missing campaign exit '+m.id+'/'+e.id)
  for(const stop of Object.values(root.routes.sites))if(stop.map)
    ensure(index.has(stop.map),'Missing stop '+stop.map)
  return {...root,maps,cityFittings:fittings}
}

export const incompatible='This save uses an unsupported campaign layout. Start a new M01 game. Your original save is unchanged.'
export function requireCurrent(r){
  const story=r?.state?.story
  ensure(r?.format==='servants.frontier'&&r.version===1&&r.project==='frontier'&&r.revision===1&&
    r.m01===1&&r.charter===1&&r.streetPlan===2&&r.road?.verges===1&&
    story?.workStreet===true&&story.courtBuildings===true&&Number.isSafeInteger(story.courtyardSeed)&&
    story.courtyardSeed>0&&currentDistrict(r.city?.zoneId)&&!r.state.room,incompatible)
  // A script or death flag may still name a household. A physical object
  // or waiting follower cannot occupy a detached copy of it.
  for(const list of [r.state.party,r.state.drops,r.state.traps,[r.state.companion]]){
    if(Array.isArray(list))for(const t of list)for(const id of [t?.zoneId,t?.waitingZone])
      ensure(!absorbed.has(id)&&id!=='stacksTenements',incompatible)
  }
}
