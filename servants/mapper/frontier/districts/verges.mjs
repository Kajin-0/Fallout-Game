import {hex} from '../../world.mjs'
import {flat} from '../author.mjs'

// Place the traveller on a scuffed piece of the existing road. In the
// editor the bottom pivot moves the arrival. No gate or exit is granted.
// Market lane already takes east and west traffic in Modoc.
const entries=[
  ['scales','west',4,16,'Pipe gang road','tread-junk','The tracks turn toward Customs. There’s nowhere else inside the fence to go.'],
  ['scales','east',21,9,'Valve turnout','rust-splash','Rusted pipe fittings litter the gravel shoulder, though Vault City still collects road tolls along this stretch.'],
  ['meter','west',6,34,'Bathhouse road','ground-crack','Damp bare footprints cross the cracked concrete—this lane sees more ghouls walking to the bathhouse than freight trucks.'],
  ['meter','east',31,18,'Freight apron','tread-junk','Couriers stop by the loading bay before taking the road through town.'],
  ['supper','north',13,10,'Orchard footpath','earth-line','Even the bare patches here have been worked with a rake.'],
  ['supper','south',26,36,'Cattle lane','stones','A fan of kicked-up gravel marks the end of Modoc’s cattle trail.'],
  ['platform','west',4,28,'Mine sidetrack','coal-spall','Crushed coal dust lines the siding, though scavengers have already picked out all the big usable chunks.'],
  ['platform','east',30,17,'End of the platform','shavings','Dry packing straw lies between the rails. The newest layer is still clean.']
]
export function arrivals(root){
  for(const [id,entrySide,col,row,label,proto,line] of entries){
    const m=root.maps.find(m=>m.id===id)
    const {x,y}=hex(m,col,row)
    m.objects.push({id:'verge-'+entrySide,proto,x,y,...flat,landmark:label,examine:line,entrySide,scale:.69})
  }
}

// The same cart or load remains a sight and shot obstacle in exactly
// the same place. The ticket option only selects the fare, never buys it.
export const stages=[
  ['scales','shelter','Bonded luggage','A brass tag on the strap lists the next outbound seats. Nobody is selling admission to the city.'],
  ['meter','west-shed','Gecko shift cart','The early cart hauls clean towels up to the reactor plant, and a brass hook on the hitch holds fare tags for outbound riders.'],
  ['supper','stall','Stock carrier','A leather bench folds down above the feed bins. Pay at the cart. Watch where you put your feet.'],
  ['platform','truck','Motor pool','Only the trucks with a chalk mark carry paying passengers.'],
  ['yard','trolley','Rebuilt cart','For a few caps you can sit next to the pump parts.'],
  ['bh-gate','bh-crate','Water carriers','A tag on the lid offers the spare seat on the northbound water run.']
]
export function stagesOnRoad(root){
  for(const [id,key,name,line] of stages){
    const m=root.maps.find(m=>m.id===id)
    const o=m.objects.find(o=>o.id===key)
    if(!o||o.action||o.container)throw Error('Missing clear freight stop at '+id)
    o.label=name
    o.examine=[o.examine,line].filter(Boolean).join(' ')
    o.action={regional:'freight',verb:'Caravan · '}
  }
}
