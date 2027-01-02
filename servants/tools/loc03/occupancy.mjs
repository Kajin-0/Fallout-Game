import assert from 'node:assert/strict'
import * as W from '../../mapper/world.mjs'
import {bedding} from '../loc02/people/demand.mjs'
import {bedSeats} from '../loc02/people/seats.mjs'

// Vacant housing needs the same door clearance and distinct physical
// sleeping positions as a staffed ward. Use the actual rebound objects.
export function checkQuarters(scene,district){
  const required=district.front.filter(p=>p.berths)
  const beds=bedding(district.units).filter(b=>required.some(p=>p.id===b.lot))
  for(const p of required)
    assert.equal(beds.filter(b=>b.lot===p.id).length,p.berths,'Missing bed on '+p.id)
  for(const b of beds)
    assert(['BED5','BED6'].includes(scene.ids.get(b.id)?.p.label),'Missing sleeping frame '+b.id)
  const seated=bedSeats(scene,district,beds)
  assert.equal(new Set(seated.map(b=>String(b.cell))).size,beds.length,'Shared bedside approach')
  return seated.map(({id,cell})=>({id,cell}))
}

// Occupancy is checked after actor binding and project round trip. The
// construction proof separately checks both gate directions without actors.
export function checkStock(scene,district){
  const pens=district.yard.pens
  if(district.stockAnimals)assert.equal(district.stockAnimals.length,pens.length,'Missing stock assignment')
  return pens.map((p,i)=>{
    const id=district.stockAnimals?.[i]
    const leaf=scene.ids.get(p.id)?.o
    assert(leaf?.door&&!leaf.door.open&&!scene.byHex.has(String(p.mouth)),'Missing closed gate')
    assert(!p.lock||leaf.door.locked&&leaf.lock?.key===p.lock,'Changed gate permission')
    const inside=W.paths(scene.byHex.get(String(p.bed))).cost
    assert(!inside.has(scene.start)&&inside.has(scene.byHex.get(String(p.loose))),'Pen is open to the road')
    if(!id)return {pen:p.id,cells:inside.size}
    const a=scene.map.actors.find(a=>a.id===id)
    assert(a&&inside.has(scene.at(a)),'Stock outside its enclosure')
    const body=W.occupancy(scene,[a])
    assert(body.size===(a.multiHex?7:1)&&[...body].every(c=>inside.has(c)),'Incomplete stock clearance')
    for(const shift of a.shifts||[])assert(inside.has(scene.byHex.get(String(shift.cell))),'Stock shift leaves enclosure')
    const open=W.compilePlay({...scene.map,objects:scene.map.objects.map(o=>o===leaf?{...o,door:{open:true}}:o)},scene.reg)
    const busy=W.occupancy(open,[a])
    const apron=open.byHex.get(String(p.apron)),to=open.byHex.get(String(p.destination))
    const tub=open.ids.get(p.trough).o,face=W.approach(open,tub,to,busy)
    assert(face&&inside.has(scene.at(face)),'No unoccupied trough face inside')
    const route=(u,v)=>{
      const path=W.route(u,v,{occupied:busy})
      assert(path?.includes(open.byHex.get(String(p.mouth))),'Stock blocks the keeper')
      return path.length-1
    }
    return {pen:p.id,cells:inside.size,id,occupied:body.size,in:route(apron,face),out:route(face,apron)}
  })
}
