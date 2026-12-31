// Stock campaign only. Keep the survey document, historical positions and
// authored editor exports independent of the 2274 uses of these rooms.
import {citySurvey} from './surfaces.mjs'
import {light} from '../frontier/fixtures.mjs'

export function civicPage(page,reg){
  if(!citySurvey(page))return page
  const objects=page.objects.slice()
  const counter=key=>objects.find(o=>o.counter===key)
  function fit(key,props){
    const o=counter(key)
    if(o&&(!props.proto||reg.has(props.proto)))objects[objects.indexOf(o)]={...o,...props}
  }
  switch(page.district){
    case 'outerCourtyard':{
      // Same weathered sign on both ends of the track past the Spittoon.
      fit('ridgeTrailProp',{proto:'way-board'})
      // The old nearest-prop match attached the trash fire to a chair.
      // Keep both occupied hexes. Use the actual burning barrel for Look.
      const seat=counter('fenceDrums')
      const fire=seat&&objects.find(o=>o.proto==='sv-s12-1'&&o.lamp&&!o.counter&&!o.detail&&
        o.x===seat.x&&o.y===seat.y+128)
      if(fire){
        const {counter:label,...chair}=seat
        objects[objects.indexOf(seat)]=chair
        objects[objects.indexOf(fire)]={...fire,counter:label}
      }
      // Mount the press on the work surface instead of under the visitor
      // chair. Its reach remains on the public side of the table.
      fit('stampPress',{offset:[-74,-175],scale:.55})
      break
    }
    case 'vcDowntown':
      // The security deposit used the art of a dining chair. It is still
      // a single occupied tile, with the same shot and access channels.
      fit('correctionsArmory',{proto:'sv-i58-132'})
      break
    case 'vcCouncil':{
      // VCTYCOCL already supplies CCPODIUM at the head of the gallery.
      // Transfer only the action. Retain the native art, depth and blocker.
      const stand=objects.find(o=>o.id==='survey-84524'&&o.proto==='sv-s497-485')
      const intake=counter('auctionPodium')
      if(stand&&intake&&!stand.counter){
        objects[objects.indexOf(stand)]={...stand,counter:intake.counter}
        objects.splice(objects.indexOf(intake),1)
      }
      break
    }
    case 'vcVault8':{
      // The central aisle held an extra non-solid operating bench across
      // two chairs and the front window. Put the examination on the actual
      // bed, with the intake station on its own side of the aisle.
      const bed=counter('bed'),files=counter('files')
      if(bed&&files?.proto==='sv-s286-34'&&reg.has('files')){
        const back=objects.indexOf(files)
        objects[objects.indexOf(bed)]={...files,id:bed.id,counter:'bed'}
        objects[back]={id:files.id,counter:'files',proto:'files',x:files.x-210,y:files.y,
          solid:true,sight:false,scale:.95}
      }
      fit('intake',{proto:'sv-s90-11'})
      fit('vault8MedLocker',{proto:'sv-i58-132'})
      break
    }
  }
  return {...page,objects}
}

// These rooms were cut from a blank sheet before changing the origin.
// Its old paint mask leaves a staircase of unpainted squares on the
// far right. Fill the authored room, never the surrounding black margin.
const interiors=new Set(['processingAnnex','vcSpittoon','vcMaintenance','vcCouncilChamber','maintenanceTunnels'])
export function fitRoom(map,reg){
  if(!interiors.has(map.district)&&!['vcPerimeterRidge','vcOverflowCistern'].includes(map.district))return map
  const terrain={...map.terrain}
  if(interiors.has(map.district)){
    for(let u=0;u<11;u++)for(let v=0;v<9;v++)terrain[u+','+v]??=terrain['8,5']
  }
  const objects=map.objects.map(o=>({...o}))
  function mount(id,x,y,raise,fields={}){
    const o=objects.find(o=>o.id===id)
    if(o)Object.assign(o,{x,y,offset:[0,-raise],castsShadow:false,...fields})
  }
  // Hand positions sit just inside the corresponding wall. These are
  // existing scripted doors, never new hinges or free crossings.
  switch(map.district){
    case 'vcCouncilChamber':
      // Set the waiting row fully on the marble rather than over the lip.
      Object.assign(objects.find(o=>o.id==='visitors'),{x:956,y:715})
      Object.assign(objects.find(o=>o.id==='front'),{x:803,y:683})
      break
    case 'processingAnnex':
      for(let u=0;u<11;u++)for(let v=0;v<9;v++)
        terrain[u+','+v]=u<7?'green':u===7?'diamond-cast':v<2?'plates':'steel-line'
      mount('at-hatch',262,369,94,{scale:1.22})
      mount('see-angle',827,316,0)
      mount('see-tube-light',513,290,128,{proto:'glass-light',depth:55,...light(.5,150)})
      mount('see-manifest',680,368,67,{proto:'book',depth:76,scale:1})
      mount('see-back',388,318,0)
      mount('see-rake',755,342,0)
      mount('board',1326,351,0)
      mount('at-console',649,288,22,{depth:72})
      mount('see-belly',1039,191,92,{depth:120})
      mount('see-grill',1247,264,114)
      break
    case 'maintenanceTunnels':{
      mount('at-cistern-door',195,399,105,{proto:'grey-braced-door',scale:1.27})
      // Existing charter supplies these objects as ordinary dressing.
      // Never remove a bound detail, counter or portal.
      for(const id of ['drip-pan','bleed','bleed-line','intake','panel-1','panel-2']){
        const i=objects.findIndex(o=>o.id===id&&!o.detail&&!o.counter&&!o.door)
        if(i>=0)objects.splice(i,1)
      }
      mount('see-bolt',356,338,69)
      mount('see-tally',408,341,32)
      mount('see-offcut',518,349,0)
      mount('see-filing',345,372,0,{proto:'slat-case'})
      mount('see-plan',673,298,0,{proto:'low-table',scale:1})
      mount('see-battery',737,248,76,{proto:'wall-light'})
      mount('see-dosage',1183,243,117)
      mount('at-gecko-manifold',1183,388,0,{proto:'rotary-pump'})
      mount('see-food-rail',504,370,0,{proto:'round-grate'})
      // Gecktunl 0, return course 14085–14093. Reuse the three inspected
      // pins and the existing riveted wall. The pipes carry no new masks.
      const run=['sv-w580-56',...Array(3).fill(['sv-w586-61','sv-w595-70']).flat(),'sv-w586-61','sv-w581-57']
      if(run.every(k=>reg?.has(k))&&['see-steam','see-duct','see-knuckle'].every(k=>objects.some(o=>o.id===k))){
        run.forEach((proto,i)=>{
          const x=428+96*(i>>1)+64*(i%2),y=361-24*(i>>1)
          const id=i===8?'see-steam':i===2?'see-knuckle':i===6?'see-duct':null
          const fields={proto,nativePrint:true,depth:24,solid:false,sight:false}
          if(id){
            const o=objects.find(o=>o.id===id)
            delete o.scale
            delete o.foot
            delete o.slope
            mount(id,x,y,0,fields)
          }
          else objects.push({id:'return-joint-'+i,...fields,x,y,castsShadow:false})
        })
      }
      mount('see-shoulder',526,312,66)
      break
    }
    case 'vcSpittoon':
      mount('at-spittoon-exit-door',317,439,90,{proto:'interior-door-veneer',scale:1.22})
      mount('see-dead-drop',172,472,70,{scale:.84})
      mount('see-ad',991,273,73)
      break
    case 'vcMaintenance':
      // The original face extends one spare panel past the slab.
      if(objects.some(o=>o.id==='short-6'&&o.proto==='rust')){
        objects.splice(objects.findIndex(o=>o.id==='short-6'),1)
      }
      mount('at-maint-exit-door',160,468,108,{proto:'grey-braced-door',scale:1.28})
      mount('see-rack-light',690,328,123)
      mount('see-tube',595,350,15)
      break
    case 'vcOverflowCistern':{
      // Put the working climb on the iron ladder. Leave the arrival and
      // its dry approach clear, with the old floor detail at the drain.
      const ladder=objects.find(o=>o.detail==='shale')
      const exit=objects.find(o=>o.counter==='cisternExitDoor')
      if(ladder?.proto==='ladder'&&exit?.proto==='old-descent'){
        // Keep the iron ladder's precise collision and the original IDs.
        const {id,detail,...climb}=ladder
        objects[objects.indexOf(exit)]={...climb,id:exit.id,counter:exit.counter}
        objects[objects.indexOf(ladder)]={id,detail,proto:'iron-grate',x:540,y:690,solid:false,sight:false}
        mount('see-red-glow',441,622,0)
      }
      // The nest feeds at the drains. Two face into the sump. The east
      // sentry watches the open crossing. Preserve the rear ledge past
      // the lamp, using ordinary facing, sight and Sneak checks.
      const nest={
        cisternScorp1:[999,590,1],cisternScorp2:[1293,558,4],cisternScorp3:[1167,462,1]
      }
      const actors=map.actors.map(a=>{
        if(!Object.hasOwn(nest,a.script))return a
        const [x,y,dir]=nest[a.script]
        return {...a,x,y,dir}
      })
      // Lay the gravel up to the bases of the retaining walls.
      for(const key of Object.keys(terrain)){
        const [u,v]=key.split(',').map(Number)
        const x=map.origin[0]+96*u+64*v,y=map.origin[1]-24*u+48*v
        if(terrain[key]==='road'&&x>223&&x<1470&&y>=110&&y<840)terrain[key]='scree'
      }
      return {...map,terrain,objects,actors}
    }
    case 'vcPerimeterRidge':
      // The courier crested the saddle between the two posts. Follow
      // the broken heel from the south sign toward the stones above it.
      mount('see-ambush',570,584,0)
      mount('at-ridge-waybill',724,368,0)
      mount('see-door-spring',1283,240,91)
      break
  }
  return {...map,terrain,objects}
}
