import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {loft,upstairs,head,auditFlights,shadowBacking} from './flight.mjs'

export function floors(policy={}){
  const {upper,secret,pit}=policy
  return {
    reserve(lib,id,rng){
      if(id===upper)return loft(lib,rng.get('loft/'+id))
      if(id===pit)return head(lib)
    },
    fit(lib,extra,t,base,lot,batch,added){
      if(extra.kind==='loft'){
        added.push(upstairs(lib,extra,t,base,lot+'-loft'))
        return true
      }
      if(extra.kind==='pit'){
        added.push(...policy.mine(lib,base,batch))
        return true
      }
      return false
    },
    finish(ctx,root,manifest,batch){
      for(const m of root.maps)if(m.indoor&&m.objects.some(o=>ctx.reg.get(o.proto).layer==='roof'))
        shadowBacking(m,ctx.reg,batch)
      if(secret)manifest.catch=conceal(root,manifest,secret,batch)
      if(policy.friend)manifest.porter=porter(root,ctx.reg,manifest.spec.layout)
      manifest.flights=auditFlights(root,ctx.reg)
      manifest.above=manifest.below.filter(a=>root.maps.find(m=>m.id===a.map).elevation<0)
      manifest.below=manifest.below.filter(a=>!manifest.above.includes(a))
    }
  }
}

// A flat rug covers the shutter. It cannot remove, duplicate or move a
// collision pin. The staff key opens the actual store room. A second use
// there reveals the hatch. The reverse link is independent of the latch.
export function conceal(root,manifest,{business,room,cellar,route},batch){
  const district=manifest.districts.find(d=>d.units.some(u=>u.lot===business))
  const unit=district.units.find(u=>u.lot===business)
  const station=unit.visits.find(v=>v.role===room)
  assert(station?.restricted,'Catch must be behind the duty door')
  const m=root.maps.find(a=>a.id===district.map)
  const object=id=>m.objects.find(o=>o.id===id)
  const fitting=object(station.id),door=object(station.door)
  assert(door.lock?.scripted&&door.door.locked&&!fitting.action?.apply?.tokens)
  const e=m.exits.find(a=>a.vertical?.method==='down'&&a.to===cellar&&(!route||a.id===route))
  const back=root.maps.find(a=>a.id===cellar).exits.find(a=>a.id===e.target)
  const hatch=object(e.vertical.fixture),flag=business+'-catch'
  const cloth=batch.site('ncr3').objects.find(o=>o.proto==='sv-s378-376-g'&&!o.solid&&!o.sight)
  assert(cloth,'Missing flat cover')
  hatch.label='Loose floorboards'
  hatch.coveredBy=flag
  const cover={id:business+'-mat',x:hatch.x,y:hatch.y,proto:cloth.proto,
    solid:false,sight:false,effectUnless:flag}
  m.objects.push(cover)
  back.vertical.stack=e.vertical.stack=2
  e.label='Check floorboards'
  e.when={flags:{[flag]:true}}
  e.denied='Something is holding them down. A wire runs toward the barrel store.'
  fitting.action={verb:'Feel behind ',apply:{set:{[flag]:true},
    note:'You trip a catch behind the barrels. The mat rolls back by the bar.'}}
  return {map:m.id,flag,door:door.id,catch:fitting.id,cover:cover.id,hatch:hatch.id}
}

export function porter(root,reg,layout){
  const m=root.maps[0],scene=W.compilePlay(m,reg)
  // A party must also be able to return without recruiting the porter.
  const keep=new Set(m.exits.filter(e=>e.cell).map(e=>String(e.cell)))
  for(const d of root.maps)for(const e of d.exits||[])if(e.to===m.id){
    if(e.arrival)keep.add(String(e.arrival))
    if(e.vertical)keep.add(String(e.vertical.party))
  }
  const candidates=scene.start.near.filter(c=>c.near.length>=4&&!keep.has([c.col,c.row].join()))
  const spot=candidates.find(c=>c.x<scene.start.x)||candidates[0]
  assert(spot,'No companion at arrival')
  m.actors.push({id:'porter',name:'Porter',ai:'companion',
    ...(layout?{skin:'RoadLocal',scale:.94}:{skin:'Peasant'}),
    examine:'Going down to the cut? I know the steps.',x:spot.x,y:spot.y})
  return [spot.col,spot.row]
}
