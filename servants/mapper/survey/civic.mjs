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
    case 'vcCouncil':
      // The lectern was walkable. Keep the two flanking approaches open.
      fit('auctionPodium',{solid:true,foot:[33,16],scale:.96})
      break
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
export function fitRoom(map){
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
      mount('see-tube-light',513,290,128,{scale:.71,depth:55,...light(.5,150)})
      mount('at-console',649,288,22,{depth:68})
      mount('see-belly',986,197,73)
      mount('see-grill',1258,307,58)
      break
    case 'maintenanceTunnels':
      mount('at-cistern-door',195,399,105,{proto:'grey-braced-door',scale:1.27})
      mount('see-bolt',592,304,99)
      mount('see-shoulder',530,314,112)
      break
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
    case 'vcOverflowCistern':
      // Lay the gravel up to the bases of the retaining walls.
      for(const key of Object.keys(terrain)){
        const [u,v]=key.split(',').map(Number)
        const x=map.origin[0]+96*u+64*v,y=map.origin[1]-24*u+48*v
        if(terrain[key]==='road'&&x>223&&x<1470&&y>=110&&y<840)terrain[key]='scree'
      }
      break
    case 'vcPerimeterRidge':
      mount('see-door-spring',1283,240,91)
      break
  }
  return {...map,terrain,objects}
}
