// Read-only compatibility dimensions for validating old save records.
// No traversable zone, art, editor map or new destination is registered.
import {hex} from '../../world.mjs'
import {tenantPosts} from './buildings.mjs'
const old='stacksTenements',yard='outerCourtyard'
export function formerDistrict(rules){
  return {...rules,districts:{...rules.districts,[old]:{width:2864,height:1504}}}
}
export function relocateTenants(record,map){
  const {city,state:s}=record
  if(!map?.survey||!s?.story)return
  const together=s.story.courtBuildings&&s.story.workStreet
  const records=s.npcCombat||{}
  const loose=[...s.drops||[],...s.traps||[],s.companion].filter(t=>t?.zoneId===old)
  const residents=Object.entries(records).filter(([,t])=>t.zoneId===old)
  if(together&&city.zoneId!==old&&!loose.length&&!residents.length)return
  // A detached save may be in the field, in a chamber or at the
  // checkpoint. Change only obsolete addresses, never grant access.
  s.story.workStreet=true
  s.story.courtBuildings=true
  function place(t,p){
    const {x,y}=hex(map,...p)
    Object.assign(t,{x,y})
    delete t.cellIdx
    delete t.cell
  }
  if(city.zoneId===old){
    city.zoneId=yard
    place(city.player,[107,174]) // street side of the bunkhouse door
  }
  for(const t of loose){
    t.zoneId=yard
    if(t.waitingZone===old)t.waitingZone=yard
    place(t,t===s.companion?[108,174]:[107,174])
  }
  for(const [k,t]of residents){
    const next=yard+':'+t.id
    // A pre-existing record in the live district owns the inventory.
    // Never manufacture a second body or revive a recorded casualty.
    if(records[next]&&!records[next].dead&&!t.dead)
      throw Error('Conflicting Courtyard resident '+t.id)
    if(!records[next]||!records[next].dead){
      delete t.workOrder
      place(t,tenantPosts[t.id]||[109,174])
      records[next]=Object.assign(t,{zoneId:yard,key:next})
    }
    delete records[k]
    for(const e of s.superBacklash||[])if(e.targetKey===k)Object.assign(e,{targetKey:next,zoneId:yard})
  }
}
