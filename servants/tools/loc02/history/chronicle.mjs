import assert from 'node:assert/strict'
import {atEra,eras} from '../../../mapper/loc02/eras.mjs'
import {conditionSet} from '../../../mapper/loc02/conditions.mjs'
import {sha} from '../inputs.mjs'

// The order of investment is a property of the economic brief. The
// generator still chooses the site, bank, parcel, shape and internal plan.
export const repairTown={
  caravan:[0,'Freight depot on the paved through road. Rebuild on the loading slab.'],
  repair:[0,'Preserve the powered repair yard on the ore approach.'],
  scales:[0,'Weigh consignments before they reach the junction.'],
  house:[0,'Caretaker near the service road.'],
  salvage:[0,'Former motor store on the western connection.'],
  shed:[2,'Reuse cover on the old supply line.'],
  lodging:[2,'Put returning workers near the sheltered house.'],
  clinic:[3,'Treat the cut crews and caravan traffic on the public road.'],
  cut:[3,'New labor follows the surveyed ore bank.'],
  sheriff:[3,'Control access to the occupied company row.'],
  saloon:[3,'Serve incoming hauliers at the public junction.'],
  store:[3,'Send food and tools to workers without passing through a home.']
}
export function timeline(spec,policy=repairTown){
  const {order:i}=atEra(spec.era)
  const before=i===0,fallen=i===1,returning=i===2,boom=i===3,end=i===4
  const conditions=conditionSet(before?{maintenance:'kept',scarcity:'plentiful'}:
    fallen?{occupancy:'abandoned',maintenance:'derelict',technology:'unpowered',scarcity:'empty'}:
    returning?{occupancy:'sparse',technology:'salvaged',scarcity:'empty'}:
    boom?{maintenance:'kept',scarcity:'plentiful',security:'open'}:{security:'fortified'})
  function plan(p){
    const id=p.id
    assert(Object.hasOwn(policy,id),'Missing history for '+id)
    const [built,why]=policy[id]
    const clear=i<built
    const ruin=(fallen||returning)&&['caravan','salvage'].includes(id)||end&&id==='shed'
    const quiet=end&&['salvage','store'].includes(id)||returning&&['scales'].includes(id)
    const repair=(end&&['clinic','repair'].includes(id))
    const c=end&&id==='caravan'?conditionSet({...conditions,maintenance:'derelict'}):quiet?conditionSet({...conditions,occupancy:'sparse',technology:'salvaged',maintenance:'derelict',scarcity:'empty'}):
      repair?conditionSet({...conditions,maintenance:'kept'}):conditions
    const status=clear?'reserved':ruin?'breached':quiet?'winding down':repair?'repaired':fallen?'vacant':
      returning?'shelter':built===i?'new':end&&id==='caravan'?'guarded':'in use'
    return {id,born:eras[built].id,status,why,origin:p.origin,rect:p.rect,lane:p.lane,service:p.service,form:p.form.type,
      ...(clear?{}:{conditions:c})}
  }
  return {plan,order:i,conditions,pens:i>=3,power:before||boom||end}
}

// Use object identity within its map. Floors are addressed by native square.
// Compare the actual records, keeping a moved or refitted fixture distinct
// from a teardown. This also works with independently reopened snapshots.
export function changes(before,after){
  assert(before.location.spec.seed===after.location.spec.seed,'Use the same town seed')
  const index=root=>new Map(root.maps.flatMap(m=>[
    ...Object.entries(m.terrain).map(([k,v])=>[m.id+'/floor/'+k,v]),
    ...m.objects.map(o=>[m.id+'/piece/'+o.id,sha(o)]),
    ...m.exits.map(e=>[m.id+'/exit/'+e.id,sha(e)])]))
  const a=index(before),b=index(after),same=[],fitted=[],added=[],lost=[]
  for(const [k,v] of a)(!b.has(k)?lost:b.get(k)===v?same:fitted).push(k)
  for(const k of b.keys())if(!a.has(k))added.push(k)
  return {same,fitted,added,lost}
}

export function record(m,d,e,plan){
  const entries=plan.map(p=>{
    const unit=d.units.find(u=>u.lot===p.id)
    const links=d.lines.filter(l=>l.id.endsWith('-'+p.id)).map(l=>l.id)
    assert(links.length,'Missing parcel approach')
    const pieces=m.objects.filter(o=>o.id.startsWith(p.id+'-')).map(o=>o.id)
    assert(p.status==='reserved'?!pieces.length:pieces.length,'Lost parcel '+p.id)
    const active=d.front.find(v=>v.id===p.id)
    return {...p,links,pieces,public:active?.door,second:unit?.links.find(l=>l.access==='delivery')?.id}
  })
  const keep=d.lines.filter(l=>/^(arm|hub|turn|exit)-/.test(l.id))
  const surface=Object.fromEntries(keep.flatMap(l=>l.path.map(a=>[String(a),m.terrain[a]])))
  assert(Object.values(surface).every(Boolean))
  const record={era:e,spine:sha(keep),surface:sha(surface),courses:Object.keys(surface).length,
    entries:entries.map(({id,born,status,origin})=>({id,born,status,origin}))}
  m.history=record
  return {...record,entries}
}
