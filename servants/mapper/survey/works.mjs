// Source Charter upgrades only. Never reinterpret a player's edited document.
// All additions are ordinary editable objects. Preserve every bound address.
import {room} from '../construction.mjs'
import {project} from '../world.mjs'
import {streetPlan} from './street-plan.mjs'

function croft({m,parts,move,remove},reg){
  const group=parts.get('house-porch').group
  const building=room(reg,{id:'croft',name:'Canal keeper',shape:'ell',width:7,depth:4,style:'boards',
    floor:'old-threshing-floor',roof:'pine-roof',openings:[
      {side:'front',at:1,open:true},{side:'front',offset:2,at:0,window:true},{side:'back',at:1,window:true}
    ]})
  const origin=project(m,-4,5)
  // Retain the door's save key and inherited lock state. The recessed
  // window lights the new stove alcove without opening onto the street.
  const door=parts.get('house-porch')
  const old=m.objects.filter(o=>o.group===group&&['walls','roof'].includes(reg.get(o.proto).layer))
  const under=new Map(old.map(o=>[o.x+','+o.y,o.foundation?.under]))
  m.objects=m.objects.filter(o=>!old.includes(o))
  for(const p of building.objects){
    const leaf=!!p.door
    const k=leaf?'porch':p.id
    const o={...p,...leaf&&door,id:'house-'+k,group,bundle:'house',proto:p.proto,
      x:origin.x+p.x,y:origin.y+p.y,prefab:{source:'block-croft',local:k,instance:'house'}}
    if(p.id.startsWith('lid-')){
      const [,i,j]=p.id.split('-'),key=(i-4)+','+(+j+5)
      const material='old-threshing-floor'
      o.foundation={material,under:under.get(o.x+','+o.y)||m.terrain[key]}
      m.terrain[key]=material
    }
    m.objects.push(o)
  }
  remove('recess')
  move('house-stove',1.97,5.96)
  move('house-bowl',1.16,6.36)
  move('house-stool',.31,6.92).proto='stool'
  move('barrow',3.37,8.44)
}

function intake(b){
  const {parts,remove,pad,add,move}=b
  // A field installation between two downward returns. PAP4 takes the
  // short course on each side of PAP3 (Gecko tunnels and tanker plant).
  // These are survey pins, including the stagger on the second half.
  const wheel=parts.get('wheel'),split=parts.get('split')
  const mount=(o,frame,x,y,solid)=>Object.assign(o,{proto:frame,x:wheel.x+x,y:wheel.y+y,
    bundle:'turnout-main',solid,sight:false})
  mount(wheel,'sv-w589-64',0,0,true)
  mount(split,'sv-w588-63',-126,32,true)
  mount(add('feed','sv-w587-62',0,0),'sv-w587-62',126,-32,true)
  for(const [id,x,y] of [['west',-42,32],['east',84,0]])
    mount(add('union-'+id,'sv-w590-65',0,0),'sv-w590-65',x,y,false)
  // Covered supply under the paved service threshold. The working face
  // and the landings for Alfred's deliveries stay outside the housings.
  remove('water-earth')
  move('water-unit',9.85,6.12).proto='cistern'
  for(const side of ['left','right'])for(const i of [0,2])parts.get('water-'+side+'-'+i).proto='braced'
  for(const i of [0,2])parts.get('water-back-'+i).proto='scrap'
  parts.get('water-porch').proto='frame'
  parts.get('water-glass').proto='tin'
  delete parts.get('water-glass').channels
  pad(6,9,3,3,'plates')
  pad(5,12,3,2,'steel-line')
  pad(6,14,1,8,'steel-line')
  for(let i=0;i<6;i++){
    const grate=move('channel-'+i,6.38,13.2+i*1.53)
    grate.proto='iron-grate'
  }
  pad(7,14,6,7,'rippled-mud')
  for(let j=0;j<3;j++)pad(Math.floor(8.57+j*1.7),15,1,6,'dark-loess')
  pad(8,14,5,1,'grit')
  pad(8,21,5,1,'grit')
  // Leave the headland clear. Use the same V-course as the square
  // livestock fencing at Gecko. No metal terminal halfway down the row.
  for(let i=1;i<=7;i++)move('bank-'+i,7.51,13.69+i).proto='split-corral'
}
const places={
  diversion(b,reg){croft(b,reg);intake(b)},
  'spur-ladle'({parts}){
    const grate=parts.get('set-4')
    Object.assign(grate,{proto:'iron-grate',solid:false,sight:false})
    delete grate.foot
    delete grate.channels
  },
  barn({parts,remove}){
    // No fuel delivery here. Leave the approach to the dry barn clear.
    remove('water')
    Object.assign(parts.get('rack-mark'),{x:1398,y:802,offset:[0,-174]})
  },
  acres({remove}){remove('filter')},
  meter({parts,remove}){
    // Keep a single receiving shutter beside the office door. The old
    // rear facade was three detached shutters facing the steam yard.
    for(let i=1;i<=3;i++)parts.get('freight-back-'+i).proto='scrap'
    parts.get('freight-front-4').proto='tin'
    // The receipt skids already carry the inspection text. The loose
    // base of the tool rack has no upright or working edge.
    remove('order')
  },
  harp({parts}){
    for(const o of parts.values())if(o.group==='care'&&['puncture','vent-head'].includes(o.proto))o.proto='shingles'
  }
}

export function works(source,reg){
  if(source.survey)return source
  const plan=Object.hasOwn(places,source.id)&&places[source.id]
  const mine=source.objects.filter(o=>o.proto==='timber'&&o.door&&
    (o.prefab?.local==='porch'||source.id==='barn'&&o.id==='rack-front-3'))
  if(!plan&&!mine.length)return source
  const b=streetPlan(source,reg)
  if(plan)plan(b,reg)
  if(source.id!=='diversion')for(const old of mine){
    const door=b.parts.get(old.id)
    // Keep the full three-course frontage. Fit a board jamb and a
    // one-course plank, with the original door address on the moving part.
    door.proto='board-door'
    const extra={id:old.id+'-infill',proto:'boards',group:door.group,cutaway:door.cutaway,
      x:door.x+192,y:door.y-48}
    if(door.bundle)extra.bundle=door.bundle
    b.m.objects.push(extra)
  }
  return b.m
}
