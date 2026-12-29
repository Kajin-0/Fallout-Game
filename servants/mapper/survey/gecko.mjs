import {geckoShifts} from './gecko-shifts.mjs'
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
      // GECKJUNK press-7, the STTOOLS and STTABLE pair share one
      // source pin. The adjoining shelves stay in the junkyard. Use
      // survey anchors at full scale, without the container contents.
      if(reg.has('sv-i72-157')&&reg.has('sv-i73-158')){
        const bench=by.get('cut')
        const pin={x:10869,y:4448}
        Object.assign(bench,pin,{proto:'sv-i72-157',solid:true,foot:[35,15],workingEdge:1})
        delete bench.scale
        objects.push({id:'sump-tools',...pin,proto:'sv-i73-158',solid:false,sight:false})
        glow(bench,'honey',165,.62)
      }
      change('wash','switchboard')
      Object.assign(by.get('wash'),{label:'Sorting screen controls',x:9231,y:4864,solid:true,foot:[31,12]})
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
  if(m.survey&&sites[m.id]===m.survey.source)return geckoShifts(historical(m,reg))
  return geckoShifts(service(m,reg))
}

// Service extensions use the native lattice. Keep the service timetable,
// trigger IDs and approach widths. The photographs belong to gauges, never
// to the back of an instrument or a roof decoration.
const extensionNotes={
  meter:{
    clean:['Sealed drums','The export seals are still damp. The public tap across the road has dust inside its mouth.'],
    pails:['Bath measure','A salt line halfway up the pot marks a full bath. The last wet ring is two fingers lower.']
  },
  harp:{
    wells:['Standpipe','A bucket hangs here every morning. By closing time there is just enough in it to mop the steps.'],
    firewood:['Split packing boards','The nail holes line up in pairs. Even the freight cases get a second shift here.']
  },
  return:{
    shoe:['Lifting jack','The jaws have been filed to catch the edge of a cart axle. A second groove fits the brake guard.'],
    pump:['Return feed','Two fresh seals on the feed side. The casing on the other side is worn smooth from being opened.']
  },
  hall:{
    'near-meter':['First turbine readout','There is a photograph inside the cracked glass. The needle in the picture is well ahead of the real one.'],
    'far-meter':['Second turbine readout','Different shift, same photograph. The operator has written the difference on the frame in chalk.'],
    'relief-hard':['Relief locker','A row of hooks for the crew going on. One peg holds six weeks of pay in Vault City chits.']
  },
  white:{near:['Line of sight','The lens faces the handwheel. Condensation runs off the bottom of the housing between bursts.']},
  sector:{frame:['Panel housing','There are two sets of tool marks around the cover. One set cuts right through the paint.']},
  fringe:{taps:['Spare windings','Two sets of copper windings. The wire on the older one has been wrapped by hand.']},
  minutes:{'day-book':['Shift ledger','Six pay dates, each stamped in blue. The space for water issued is blank.']},
  dressings:{'rinses-monitor':['Rinse timer','A chalk mark on the dial tells the next shift how long to boil the dressings.']},
  apron:{siren:['Shift siren','The paint on the switch has worn down to brass. The handrail vibrates when the signal goes.']},
  breakers:{'glass-stock':['Sorted bottles','The thick glass goes back for another filling. Everything chipped goes to the strip.']},
  catch:{heat:['Sterilizer feed','A line scratched through the scale marks the last safe fill.']},
  jib:{motor:['Hoist motor','A dry crescent on the casing marks the reach of the grease rag.']},
  lookout:{watch:['Card table','One seat looks straight down into the street. The cards at that end are face down.']}
}

function service(m,reg){
  const objects=m.objects.map(o=>{
    const info=extensionNotes[m.id]?.[o.id]
    let p=o
    if(info&&!o.onRoof&&!o.examine&&!o.action&&!o.container&&!o.door)p={...o,...look(...info)}
    if(o.proto==='work-bench'&&['dressings','breakers'].includes(m.id)&&reg.has('drawers'))
      p={...p,proto:'drawers',foot:o.foot||[...reg.get(o.proto).foot]}
    if(o.proto==='ceramic-sinks'&&['apron','catch'].includes(m.id)&&reg.has('black-pot'))
      p={...p,proto:'black-pot',foot:o.foot||[...reg.get(o.proto).foot]}
    if(m.id==='hall'&&['near-meter','far-meter'].includes(o.id))
      p={...p,...lamp(.67,'cool',214,{outage:'g-out'})}
    if(m.id==='return'&&o.id==='pump')p={...p,...lamp(.67,'honey',183,{outage:'g-out'})}
    if(m.id==='catch'&&o.id==='heat')p={...p,...lamp(.74,'honey',210,{outage:'g-out'})}
    if(m.id==='jib'&&o.id==='motor')p={...p,...lamp(.6,'soft',194,{outage:'g-out'})}
    return p
  })
  return {...m,objects}
}
