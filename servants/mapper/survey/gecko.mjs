// Stock M01 only. The old four floors already contain the recovery library
// members. Bind to a member in situ, never stamp another copy or load the
// editor shelf. A project opened from disk is authoritative after editing.
import {lamp,look} from '../frontier/fixtures.mjs'

const sites={fork:'gecksetl',heaps:'geckjunk',gallery:'geckpwpl',sort:'gecktunl'}

// Unlocked public thoroughfares. Side offices and rooms keep their leaves.
// regionMap restores the saved state of each individual door afterwards.
const through={
  fork:[157184],heaps:[108404],sort:[90236],
  gallery:[261344,249320,227704,241624,253108]
}

// Older conversion matched by proximity. Keep every occupied pin and
// object ID. Only these readings supersede legacy stock descriptions.
const readings={
  fork:{
    'respite-fold':['Shift desk','Two names share each line. One signs in when the other hands over the key to the bed.'],
    'pie-racks':['Mended chair','The seat has been woven twice. A strip of ticking still has the bed number on it.'],
    tin:['Harold’s old office','The chair faces a shelf of unsigned forms. Someone took the keepsakes down to Lenny’s.'],
    card:['Fork sign','Salvage north. Plant east. A strip of newer paint points back to the baths.']
  },
  heaps:{
    seats:['Axle packing cases','A long recess in the packing bears two chalk dates, two hundred years apart.'],
    glass:['Broken grating','A blackbird has woven a strip of aluminum through the only slot left in the grating.'],
    grab:['Yard lift','One fork has been straightened under heat. The scorched paint ends at exactly the width of a pallet.'],
    'copper-spool':['Sorting table','A shallow groove runs right around the top where the buyer measures out the wire.']
  },
  gallery:{
    'records-maps':['Discarded visitors’ maps','Through cracked glass you can still make out a red route to the yard. The drain line has been rubbed out.'],
    window:['Observation station','The chair is bolted in front of a hood with a small brass shutter wheel.'],
    'core-bank':['Instrument bank','A little photograph is tucked behind the glass of each cracked dial. Every needle used to sit higher.']
  }
}

const labels={
  fork:{
    // house-20, the original sign, counter and working tables survive.
    153172:['The Harp · old hall','The old sign still hangs here. Chalk on the back says “Meals here. Drinks on the wash steps.”'],
    130316:['Old serving counter','Pale rings run the length of the bar. At the end, somebody has cut a slot just wide enough for a meal chit.'],
    146856:['Shift table','Each place is scratched with a shift number. The night crew eats here before the baths open.'],
    139920:['Shared bed','One name at the head and another at the foot. The pillow works both shifts.'],
    179472:['Writing desk','A sum has been rubbed out six times. The rent column is still in ink.'],
    167524:['Household shelves','Lightproof tins beside the jars of preserves. Each lid has a planting date.']
  },
  heaps:{
    // tank-2, press-7, sale-2 and house-9. One target per job.
    100792:['Return header','Two rows of salvaged tanks feed one return. Only the near flange has a new gasket.'],
    201112:['Tool station','Each socket has a number. The same numbers are stamped on the bins behind the bench.'],
    202880:['Cutting bench','The stop is set to the width of a packing case. Short ends go back to the stove.'],
    242516:['Lodging locker','Two coat hooks, one lock. There is a spare key on a string inside.']
  },
  gallery:{
    // tank-1, press-5 and the installed GECKM banks.
    137020:['Cooling header','The feed pipe is warm even at the flange. The paired housings leave a narrow inspection aisle.'],
    144228:['Pressure vessels','Chalk tide marks climb the ends of the paired vessels. A wet line stops just below the last mark.'],
    78732:['Distribution bank','One row of contacts has been cleaned down to bright brass. The rest have given up their springs.'],
    119760:['Service connection','A blue stripe leads back to the pumps. The yellow one continues into the turbine hall.'],
    137460:['Insulators','New porcelain on an old switch. The dead side has been stripped for spares.'],
    194004:['Instrument log','The night shift has drawn a needle on the glass in grease pencil. It lines up with a photograph underneath.'],
    63608:['Electrical stores','The front of every bin carries the outline of the part that belongs inside. The empty ones are easiest to read.']
  },
  sort:{
    54616:['Winch ladder','The top rung is polished by boots. The light above comes through the buyer’s floor.'],
    63072:['Return air','The louvres breathe warm air in short bursts. You can hear a pump slow between strokes.'],
    131056:['Service tanks','A paired return behind the grilles. Follow the inspection side back to the sorting screen.'],
    89792:['Sump exhaust','A dry rattle above the screen. The fan pulls glass dust away from the operator.']
  }
}

// Some original FRMs occupy precisely the same pin as their physical
// support. Reach the exposed edge of the board or table instead of
// trying to trace through the supporting wall to its centre.
const workingEdge={
  fork:{153172:-1},
  heaps:{201112:1,201200:1,214604:-1,215232:1,208876:-1},
  gallery:{83400:-1,84024:-1,94784:1,84648:1,95312:-1,118352:-1,128736:1},
  sort:{63072:1,89792:1}
}
function historical(m,reg){
  const objects=m.objects.map(o=>({...o}))
  const by=new Map(objects.map(o=>[o.id,o]))
  const source=n=>by.get('survey-'+n)
  for(const [n,side] of Object.entries(workingEdge[m.id]))source(n).workingEdge=side
  for(const n of through[m.id]){
    const o=source(n)
    if(o?.door&&!o.door.locked&&!o.lock)o.door={...o.door,open:true}
  }
  for(const [id,pair] of Object.entries(readings[m.id]||{}))Object.assign(by.get(id),look(...pair))
  for(const [n,pair] of Object.entries(labels[m.id])){
    const o=source(n)
    if(o&&!o.action&&!o.door)Object.assign(o,look(...pair))
  }
  const glow=(o,c,r,p=.74,extra={})=>Object.assign(o,lamp(p,c,r,extra))
  const change=(id,art)=>{
    const o=by.get(id)
    if(!reg.has(art))return
    o.foot??=[...reg.get(o.proto).foot]
    o.proto=art
  }
  switch(m.id){
    case 'fork':
      glow(source(153172),'honey',220)
      glow(source(130316),'soft',265)
      glow(source(179472),'honey',155,.48)
      // The old "work-bench" was the back of a pew. No new stock
      // appears on the shelves when the player frees the treadle.
      change('shirts-machine','sv-i72-157')
      change('shirts-machine-result','blanket')
      Object.assign(by.get('shirts-machine-result'),{x:11835,y:3968,offset:[0,-48],depth:1})
      break
    case 'heaps':{
      // HOLE1 already covers the down pin. Retain one surface and the
      // original X01 crossing instead of laying a second hatch over it.
      const hole=source(125392),lid=by.get('down')
      if(hole&&lid){
        Object.assign(hole,{id:lid.id,sourceId:hole.id,label:lid.label,examine:lid.examine})
        objects.splice(objects.indexOf(lid),1)
      }
      glow(by.get('copper-wind'),'honey',180)
      glow(source(201112),'soft',205)
      glow(source(119320),'honey',175,.6)
      break
    }
    case 'gallery':
      for(const o of objects){
        if(o.proto==='sv-s838-828'||o.proto==='sv-s837-827')
          glow(o,'soft',192,.57,{outage:'g-out'})
      }
      for(const n of [78732,137460,194004,144228])glow(source(n),'cool',228,.83,{outage:'g-out'})
      glow(source(127680),'red',163,.67)
      glow(source(63608),'honey',189,.54)
      // The glowing result used to select an altar.
      change('window-result','ground-light')
      break
    case 'sort':
      // A bloodied autopsy slab and a meat grinder sat in the service run.
      change('cut','sv-i72-157')
      change('wash','switchboard')
      by.get('wash').label='Sorting screen controls'
      glow(source(54616),'honey',226,.72)
      glow(source(63072),'cool',206,.6,{outage:'g-out'})
      glow(source(60960),'soft',212)
      glow(by.get('wash'),'honey',175)
      glow(source(127372),'cool',192,.75,{outage:'g-out'})
      break
  }
  return {...m,objects}
}

export function geckoPage(m,reg){
  if(m.site!=='gecko')return m
  if(m.survey&&sites[m.id]===m.survey.source)return historical(m,reg)
  return m
}
