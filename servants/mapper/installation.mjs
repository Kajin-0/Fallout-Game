// Mechanical contacts are on the approved stills. Resolve the entire station
// from the two existing supports. Do not move a collision or service point.
import {kitX,kitY} from './survey/grid.mjs'
const prints={
  'rotary-pump':'99212f818f57eb6d4f12e83f3dc3f4a958b1e42747cb06af893b18a85e967707',
  'bend-pipe':'9bbd882a23fde7a0801613f27f8f5a076ad5dff3fe3d43980b02c5f707358a20',
  'hand-valve':'d203dbc38be7f3f0a1fc8e3badf902964bf13f49bb5ba2928173244172e3e88b',
  'overflow-sluice':'fbd3b2ba199b81353a809bf148ef33b61c06b497643d801de70d780132dba7d9'
}
const known=(reg,o)=>prints[o.proto]&&reg.get(o.proto)?.rgbaSHA256===prints[o.proto]&&
  !o.offset&&!o.pivot&&!o.worldFrame&&!o.scaleFromFrame&&!o.onRoof
export function installation(objects,reg,warnings){
  const systems=new Map(),places=new Map()
  for(const o of objects){
    const src=o.prefab
    if((src?.source==='block-spring'||src?.source==='arch-pump')&&['pipe','valve'].includes(src.local)){
      if(!systems.has(src.instance))systems.set(src.instance,[])
      systems.get(src.instance).push(o)
    }
  }
  for(const parts of systems.values()){
    const pump=parts.find(o=>o.proto==='rotary-pump')
    const pipe=parts.find(o=>o.proto==='bend-pipe')
    if(parts.length!==2||!pump||!pipe||!parts.every(o=>known(reg,o))||
        (pump.scale??1)!==1||pipe.scale!==.81||pump.group!==pipe.group||
        Math.abs(pipe.x-pump.x-75.52)>.01||Math.abs(pipe.y-pump.y-58.56)>.01){
      warnings.push({id:parts[0].id,code:'PUMP_UNION',physical:false,
        text:'Restore the paired pump outlet and riser with the original socket spacing. Keeping both installed sizes.'})
      continue
    }
    // PUMPNEC 147×120, GARPIPE2 32×105. Remove the source crop margins.
    // Match the casing flange and the upper elbow in both axes. Full plant
    // scale would place the side flange beyond the standpipe.
    const pw=147*kitX*2*436/435,ph=120*kitY*2
    const rw=32*kitX*2,rh=105*kitY*2*319/317
    const a=[398/436,130/361],b=[90/99,22/319]
    const k=(pipe.x-pump.x)/(pw*(a[0]-.5)-rw*(b[0]-.5))
    const joint=[pump.x+pw*k*(a[0]-.5),pump.y+ph*k*(a[1]-.81)]
    for(const [o,w,h,end] of [[pump,pw,ph,a],[pipe,rw,rh,b]]){
      places.set(o.id,{member:o,joint,end,rect:{x:joint[0]-end[0]*w*k,y:joint[1]-end[1]*h*k,w:w*k,h:h*k}})
    }
  }
  // The adjacent falling water used to cover the handwheel. Seat the
  // handwheel rim beside the left edge of the downpipe with a small gap.
  for(const o of objects)if(o.proto==='hand-valve'&&o.action?.apply?.once==='diversion-wheel'&&known(reg,o)){
    const chute=objects.find(t=>t.proto==='overflow-sluice'&&t.x-o.x===56&&t.y-o.y===49&&known(reg,t))
    if(chute&&!o.scale&&!chute.scale)places.set(o.id,{member:o,edge:chute.x-49*kitX-3})
  }
  return places
}
export function install(e,places){
  const seat=places?.get(e.o.id)
  if(!seat||seat.member!==e.o)return
  if(seat.joint){
    e.union=seat.joint
    e.socket=seat.end
    e.rect={...seat.rect}
    e.registration='pump union'
  }else{
    e.rect.x=seat.edge-e.rect.w*92/117
    e.registration='sluice wheel'
  }
  e.pivot=[(e.anchor.x-e.rect.x)/e.rect.w,(e.anchor.y-e.rect.y)/e.rect.h]
}
