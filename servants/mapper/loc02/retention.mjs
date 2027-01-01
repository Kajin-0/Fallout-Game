// Stable record addresses. Tile coordinates are native square keys. Collection
// order is checked separately because it can affect occlusion and draw order.
import {hexAt,tileAt} from '../world.mjs'
import {stops} from '../survey/furniture.mjs'

const records=['objects','actors','exits']
const dictionaries=['dialogues','quests','tokens','prototypes']
const same=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b)
const union=(a,b)=>new Set([...Object.keys(a||{}),...Object.keys(b||{})])
export const keyOf=({map,kind,id})=>JSON.stringify([map,kind,id])
const index=items=>Object.fromEntries((items||[]).map(v=>[v.id,v]))
export function difference(a,b){
  const changes=[]
  const bag=(map,kind,left,right,skip=[])=>{
    for(const id of union(left,right)){
      if(skip.includes(id))continue
      const before=left?.[id],after=right?.[id]
      if(!same(before,after))changes.push({map,kind,id,before,after})
    }
  }
  const compare=(map,kind,list=[],next=[])=>{
    const left=index(list),right=index(next)
    const retained=(values,others)=>values.filter(v=>Object.hasOwn(others,v.id)).map(v=>v.id)
    const before=retained(list,right),after=retained(next,left)
    if(!same(before,after))changes.push({map,kind:'order',id:kind,before,after})
    if(kind!=='maps')bag(map,kind,left,right)
    return [left,right]
  }
  // ID belongs to the save slot. The construction recipe and protections
  // have their own strict validation. All other project data is included.
  bag('','project',a,b,['maps','id','location',...dictionaries])
  for(const k of dictionaries)bag('',k,a[k],b[k])
  const [l,r]=compare('','maps',a.maps,b.maps)
  for(const id of union(l,r)){
    const x=l[id],y=r[id]
    if(x===y)continue
    bag(id,'map',x,y,['terrain',...records])
    bag(id,'terrain',x?.terrain,y?.terrain)
    for(const k of records)compare(id,k,x?.[k],y?.[k])
  }
  return changes
}
export class Conflict extends Error{
  constructor(message,record,hint){
    super(message)
    this.record=record
    this.hint=hint
  }
}

const fields=(o,keys)=>o&&keys.map(k=>o[k])
export function related(rule,row,page){
  const {map,kind,id,before,after}=row
  const {lot,rect}=rule
  if(!map){
    if(kind==='project'||kind==='order')return true
    return !lot||id.startsWith(lot+'-')||id.startsWith('crew-'+lot+'-')
  }
  if(rule.map!==map)return false
  if(!lot||kind==='order')return true
  const inLot=([x,y])=>rect&&x>=rect[0]&&y>=rect[1]&&x<=rect[2]&&y<=rect[3]
  if(kind==='terrain')return inLot(id.split(',').map(Number))
  if(kind==='map')return ['origin','width','height','spatial','hexY','elevation','id','streetBounds'].includes(id)
  return id.startsWith(lot+'-')||id.startsWith('crew-'+lot+'-')||
    [before,after].some(o=>o&&(o.workPlan?.post?.startsWith(lot+'-')||o.workPlan?.bed?.startsWith(lot+'-')||
      page&&Number.isFinite(o.x)&&Number.isFinite(o.y)&&inLot(tileAt(page,o))))
}
const interaction=['action','container','script','dialogue','key','lock','shop','quest','binding','entrySide','faction','workPlan']
function affects(rule,row,page){
  const {kind,id,before,after}=row
  if(rule.layer==='manual')return rule.members.includes(keyOf(row))
  // Routes are district-wide. An exit or feeder road can be far outside
  // the lot relying on it, even if the path starts at a building.
  if(rule.layer==='routes'&&row.map===rule.map)rule={...rule,lot:null}
  if(!related(rule,row,page))return false
  const bound=kind==='objects'||kind==='actors'
  switch(rule.layer){
    case 'all':return true
    case 'geometry':return ['terrain','objects','map','prototypes'].includes(kind)||kind==='order'&&id==='objects'||
      kind==='project'&&id==='assemblies'
    case 'actors':return kind==='actors'||kind==='order'&&id==='actors'||kind==='map'&&id==='dutyDoors'
    case 'bindings':return bound?!same(fields(before||{},interaction),fields(after||{},interaction)):
      ['exits','tokens','dialogues','quests'].includes(kind)
    // A changed surface, blocking piece or appointment could cut the walk.
    // Fail closed. Route locks also cover arrival pads and the road grid.
    case 'routes':return ['map','exits','terrain','actors'].includes(kind)||
      kind==='objects'&&(before?.solid||after?.solid||before?.door||after?.door)
    default:throw Error('Unknown protection class.')
  }
}
export function protection(root,changes){
  const pages=index(root.maps)
  for(const rule of root.location?.plan?.locks||[])for(const row of changes){
    if(!affects(rule,row,pages[row.map]))continue
    throw new Conflict('Protected '+rule.layer+' in '+rule.map+(rule.lot?' / '+rule.lot:'')+
      ' would change '+row.kind+' '+row.id+'.',row,'Choose a different scope or explicitly release this protection.')
  }
}
export function retainLocks(root,next){
  if(!root.location?.plan?.locks?.length)return
  if(!same(root.location,next.location))throw Error('Use Location Builder to change protected planning data.')
  protection(root,difference(root,next))
}

// Different IDs can still claim the same working space. Compare changed
// anchors and signed stops on native hexes, including actor positions. Keep
// intentional old contacts. Full wall/route checks follow composition.
function sharedContacts(source,manual,delta){
  const pages=index(source.maps)
  const cells=(m,o)=>{
    if(!o)return []
    if(Array.isArray(o.cell))return [String(o.cell)]
    const h=hexAt(m,o)
    if(!h)throw Error('Missing contact on '+o.id)
    return [[h.col,h.row],...stops(o)].map(String)
  }
  const physical=r=>['actors','objects'].includes(r.kind)&&r.after
  const solid=r=>r.kind==='actors'||r.after.solid||r.after.door
  const affected=new Map()
  for(const r of delta)if(physical(r)&&pages[r.map]){
    for(const h of cells(pages[r.map],r.after)){
      const ref=r.map+'/'+h
      if(!affected.has(ref))affected.set(ref,[])
      affected.get(ref).push(r)
    }
  }
  for(const r of manual)if(physical(r)){
    const m=pages[r.map]
    for(const h of cells(m,r.after))for(const v of affected.get(r.map+'/'+h)||[]){
      if(!solid(v)&&!solid(r))continue
      if(cells(m,v.before).includes(h))continue
      throw new Conflict('The new '+v.id+' would occupy a manual contact of '+r.id+' at '+h+'.',r,
        'Keep the two physical footprints separate or rebuild a different district.')
    }
  }
}

// Preserve additions, edits and removals. Never relocate a user edit in
// search of spare space. Ordering changes and map removals need review.
export function transplant(source,current,target){
  const manual=difference(source,current),delta=difference(source,target)
  const changed=new Set(delta.map(keyOf)),pages=index(target.maps),present=index(current.maps)
  const lost=(r,why)=>{throw new Conflict(why+' '+r.kind+' '+r.id+'.',r,
    'Keep the saved draft. Rebuild a different area or reconcile the manual record on a separate copy.')}
  for(const r of manual){
    if(changed.has(keyOf(r)))lost(r,'Construction conflicts with an edit to')
    if(r.kind==='order'||r.map&&(!pages[r.map]||!present[r.map]))lost(r,'Review the changed map or order of')
    if(r.map&&delta.some(d=>d.map===r.map&&d.kind==='order'&&d.id===r.kind)&&r.before&&r.after===undefined)
      lost(r,'Cannot reorder a deleted record in')
  }
  protection(current,delta)
  if(manual.length&&delta.length)sharedContacts(source,manual,delta)
  const result=structuredClone(target),edited=index(result.maps)
  result.id=current.id
  for(const r of manual){
    const {map,kind,id,after}=r
    const page=map?edited[map]:result
    if(records.includes(kind)){
      const list=page[kind]??=[],i=list.findIndex(o=>o.id===id)
      if(i!==-1)list.splice(i,1,...(after?[structuredClone(after)]:[]))
      else if(after){
        // Keep the manually chosen ordering among neighboring survivors.
        const old=present[map][kind]
        const next=old.slice(old.indexOf(after)+1).find(v=>list.some(o=>o.id===v.id))
        list.splice(next?list.findIndex(o=>o.id===next.id):list.length,0,structuredClone(after))
      }
    }else{
      const data=kind==='project'||kind==='map'?page:(page[kind]??={})
      if(after===undefined)delete data[id]
      else Object.defineProperty(data,id,{value:structuredClone(after),writable:true,configurable:true,enumerable:true})
    }
  }
  const actual=difference(current,result)
  const equal=new Map(actual.map(v=>[keyOf(v),v]))
  for(const r of delta)if(!same(r,equal.get(keyOf(r))))lost(r,'Cannot preserve order at')
  if(actual.length!==delta.length)lost(actual.find(r=>!changed.has(keyOf(r))),'Unexpected record in')
  return {result,manual,delta}
}
