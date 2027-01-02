// Re-enter the same composer at any supported stage. Orders are deliberate
// overrides, never fallback seeds chosen by the search or loaded from paths.
import {brief,insist,closed} from '../../../mapper/location-brief.mjs'
import {advance,local,command,signature} from '../../../mapper/loc02/actions.mjs'
import {town} from '../borough.mjs'
import {briefs,developed} from '../architecture/neighborhood.mjs'
import {pit} from '../levels/town.mjs'
import {inhabit} from '../people/inhabit.mjs'

export function construction(ctx,input,orders=[],generation){
  const spec=brief(input)
  insist(spec.recipe==='town/mine','Use a supported town.')
  if(spec.stage==='residents')return inhabit(ctx,spec,orders,generation==='loc03/v1',generation==='loc03/v2')
  if(spec.stage==='levels')return pit(ctx,spec,{orders})
  if(spec.stage==='streets'){
    insist(!orders.length,'No rebuilding on the shell study.')
    return town(ctx,spec)
  }
  return developed(ctx,spec,{...briefs.mine,orders})
}

const sort=orders=>orders.sort((a,b)=>signature(a)<signature(b)?-1:1)
function distinct(list){
  insist(new Set(list.map(signature)).size===list.length,'Duplicate order or protection.')
  return sort(list)
}
export function planning(location){
  closed(location,['version','spec','generation','plan'])
  if(!Object.hasOwn(location,'plan'))return {orders:[],locks:[]}
  const {version,orders,locks,basis}=location.plan||{}
  closed(location.plan,['version','orders','locks','basis'])
  insist(version===1&&Array.isArray(orders)&&orders.length<=48&&Array.isArray(locks)&&locks.length<=128&&
    typeof basis==='string'&&/^[0-9a-f]{64}$/.test(basis),'Invalid saved planning record.')
  return {basis,orders:distinct(orders.map(raw=>{
    const o=command(raw)
    insist(local.includes(o.op),'Unexpected saved operation.')
    advance(location.spec,o.op)
    return o
  })),locks:distinct(locks.map(raw=>{
    const {rect,members,...data}=raw
    const lock=command(data)
    insist(lock.op==='lock'&&(lock.lot?Array.isArray(rect)&&rect.length===4&&rect.every(Number.isSafeInteger):!rect)&&
      (lock.layer==='manual'?Array.isArray(members)&&members.length&&members.length<=2000&&members.every(s=>typeof s==='string'&&s.length<224):!members),
      'Invalid saved protection.')
    return {...lock,...(rect&&{rect}),...(members&&{members})}
  }))}
}

export function locate(manifest,a){
  const d=manifest.districts.find(d=>d.map===a.map)
  insist(d||!a.map||(!a.lot&&['lock','unlock'].includes(a.op)),'Unknown surface district.')
  const plot=d?.front.find(p=>p.id===a.lot)
  insist(!a.lot||plot||a.op==='unlock','No usable frontage on this lot. Check its history.')
  if(a.op==='connect')insist(d.front.some(p=>p.id===a.other),'Choose a second active loading yard.')
  return plot
}
export function amend(orders,a){
  if(!local.includes(a.op))return orders
  if(a.op==='connect')insist(!orders.some(o=>o.op==='connect'&&o.map===a.map&&o.lot===a.other&&o.other===a.lot),
    'The reverse service walk already exists.')
  const next=orders.filter(o=>signature(o)!==signature(a))
  next.push(a)
  insist(next.length<=48,'Too many orders. Split the project.')
  return distinct(next)
}
export function protect(locks,a,rect,members){
  const rule={...a,op:'lock'}
  const next=locks.filter(o=>signature(o)!==signature(rule))
  if(a.op==='unlock'){
    insist(locks.length!==next.length,'No matching protection. Check the lot and type.')
    return next
  }
  insist(next.length===locks.length&&next.length<128,'Protection already in place or table full.')
  if(a.lot)rule.rect=rect
  if(a.layer==='manual'){
    insist(members.length&&members.length<=2000,'Select between one and 2,000 manual records.')
    rule.members=members
  }
  return distinct([...next,rule])
}
