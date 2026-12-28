import {flat} from '../author.mjs'

// Evidence on the ground, driven by the existing ledger. Clothes and
// leftovers grant no inventory. Nobody has to comment on what happened.
export const traces=[
  // The loan sheets are rolled up for collection. The duty nurse switches to a wick lamp.
  ['harp','care-desk','g-sheets','blanket',36,47,.86],
  ['harp','care-desk','g-out','gas-lamp',1,4,.49,[-24,-45]],
  // The insulation is peeled back. The gang has lifted the drain cover.
  ['hall','tape','g-wire','hose',-42,29,.92],
  ['sector','emitter','g-cut','iron-grate',83,38,1],
  // One cake slice at the empty chair. Belongings of families from the
  // ford on the public bench. A place for the missing and a sack to sit on.
  ['supper','empty','m-eaten','tray',0,6,.81,[0,-27]],
  ['supper','bench','m-camp','bedroll',-44,26,.89],
  ['supper','cups','m-cup','pewter-cup',0,8,1.35,[-34,-59]],
  ['supper','cups','m-guest','sacks',26,53,.61],
  ['barn','lantern','m-dawn','burnt-patch',19,12,.8],
  // Ramp boards out for the incoming food. The greasy tail is taken
  // away to match the two ends. Boots from the cage after the shift.
  ['platform','truck','r-inbound','long-mat',-86,44,1.12],
  ['siding','bell','r-cut','rope-end',-1,5,.86,null,true],
  ['siding','lift','r-bell','old-cast-bootprint',33,62,.76]
]

export function aftermath(root,marks=traces){
  for(const [map,key,flag,proto,dx,dy,scale,offset,before] of marks){
    const m=root.maps.find(m=>m.id===map)
    const base=m.objects.find(o=>o.id===key)
    const o={id:'trace-'+flag,x:base.x+dx,y:base.y+dy,proto,...flat,scale}
    if(base.group)o.group=base.group
    if(offset)o.offset=offset
    o[before?'effectUnless':'effectFlag']=flag
    if(flag==='g-out')o.lamp={strength:.66,color:'honey',radius:133,enable:flag,backup:true}
    m.objects.push(o)
  }
}
