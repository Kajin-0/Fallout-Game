import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {palette,noise} from '../../../mapper/environment/soil.mjs'
import {pin} from '../../../mapper/loc02/ground.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {seat} from '../../gen02/modular/native.mjs'
import {leg} from '../../gen01/settlement/native.mjs'
import {checkJoins} from '../architecture/contracts.mjs'
import {cargo} from '../interiors/yards.mjs'
import {sha} from '../inputs.mjs'

const point=o=>o.x+','+o.y
function retained(m,reg,prefix){
  return sha(m.objects.filter(o=>o.id.startsWith(prefix)&&
    ['walls','roof'].includes(reg.get(o.proto)?.layer)).map(o=>[o.id,o.x,o.y,o.proto,o.solid,o.sight,o.door,o.lock,o.group]))
}

// Derive the lost course from a fully witnessed, closed frame. Remove both
// halves and their hidden contacts. Keep the returns and all deeper walls.
export function breach(m,reg,u,batch,tokens,order){
  checkJoins(m,reg,u)
  const {d,origin,lot,links}=u
  const entry=links[0],bay=d.bays.find(b=>b.role===entry.to)
  assert(entry.axis==='H'&&entry.y===d.height&&bay.b+bay.d===entry.y,'Unsupported collapsed frontage')
  const prefix=lot+'-',y=2*entry.y
  const slots=new Set(),removePins=new Set()
  // A bay's bounding box can include a deep setback. Walk only the
  // continuous occupied span on either side of the actual jamb.
  const lip=d.rows[entry.y-1]
  let left=entry.x,right=entry.x
  while(lip[left-1]===bay.role)left--
  while(lip[right+1]===bay.role)right++
  assert(left<entry.x&&right>entry.x,'Missing front returns')
  for(let i=2*left+1;i<2*(right+1);i++){
    slots.add(point(seat(m,origin,i,y-(i&1))))
    if((i&1)&&i!==entry.x*2+1)removePins.add(String(pair(W.hexAt(m,seat(m,origin,i,y)))))
  }
  const prior=m.survey.pins.length
  m.survey.pins=m.survey.pins.filter(h=>!removePins.has(String(h)))
  assert.equal(prior-m.survey.pins.length,removePins.size,'Missing or shared contact on broken course')
  const broken=[],caps=[],leaves=[]
  m.objects=m.objects.filter(o=>{
    if(!o.id.startsWith(prefix))return true
    const p=reg.get(o.proto)
    if(p.layer==='walls'){
      if(slots.has(point(o))){broken.push(o.id);return false}
      if(d.bays.length===1){delete o.group;delete o.cutaway}
      return true
    }
    if(o.id.includes('-unit-cap-')){
      const [x,v]=W.tileAt(m,o)
      if(d.rows[v-origin[1]]?.[x-origin[0]]===bay.role){caps.push(o.id);return false}
      return true
    }
    return false
  })
  assert.equal(broken.length,slots.size,'Incomplete or over-wide breach')
  assert.equal(caps.length,bay.area,'Roof loss outside first room')
  assert(broken.includes(entry.id),'Unexpected secondary break')
  for(const link of links.slice(1)){
    const o=m.objects.find(o=>o.id===link.id)
    assert(o?.door&&o.door.open===false,'Unsupported break through a back room')
    o.door.locked=true
    o.lock={scripted:true,unbreakable:true,hint:'The frame buckled. The door has fused shut.'}
    leaves.push(link.id)
  }
  delete tokens[lot+'-key']
  const floor=(x,y)=>[origin[0]+bay.a+x,origin[1]+bay.b+y]
  const fixtures=[],free=new Set()
  const open=order===2
  // Smaller supported salvage. The sealed wings never receive a usable prop.
  const entryCol=entry.x-bay.a
  const cells=[]
  for(let x=1;x<bay.w-1;x++)for(let v=1;v<bay.d-1;v++){
    if(d.rows[bay.b+v][bay.a+x]!==bay.role)continue
    const cell=pin(m,floor(x,v)),h=W.hex(m,...cell)
    if(W.hexDistance(h,W.hex(m,...u.visits[0].in))<2)continue
    cells.push({x,v,cell,h})
  }
  const add=(id,site,proto,x,y,action,lit=false,required=false)=>{
    const item=cells.filter(t=>!free.has(String(t.cell))&&
      fixtures.every(s=>W.hexDistance(t.h,W.hex(m,...s.cell))>1))
      .sort((a,b)=>Math.hypot(a.x-x,a.v-y)-Math.hypot(b.x-x,b.v-y))[0]
    if(!item){assert(!required,'No safe '+id);return}
    const {cell,h}=item
    free.add(String(cell))
    const template=batch.site(site).objects.find(o=>o.proto===proto&&!o.action&&!!o.lamp===lit)
    assert(template&&!template.door,'Unknown ruin fitting')
    const o={id:prefix+id,x:h.x,y:h.y,proto,solid:template.solid,sight:template.sight}
    if(lit)o.lamp=structuredClone(template.lamp)
    if(action)Object.assign(o,{label:'Worn parts case',action})
    m.objects.push(o)
    fixtures.push({id:o.id,cell,site})
  }
  const side=entryCol<bay.w/2?1:-1
  add('case','coast11','sv-s403-401',entryCol+side*2,bay.d-2,{verb:'Sort salvage',apply:{once:prefix+'sorted',
    note:'The salvage tray holds stripped screws and a cracked fan belt.'}},false,true)
  if(open){
    add('fire','arbridge','sv-s622-612-g',bay.w/2,bay.d/2,null,true,true)
    add('wash','denres1','sv-s272-326',bay.w-2,1)
    add('stores','desrt11','sv-s41-220',bay.w-3,1)
    add('barrel','denres1','sv-s399-397',bay.w-1,2)
    add('bottles','city2','sv-s259-314-g',bay.w/2+1,bay.d/2)
  }else{
    const fall=side>0?bay.w-3:3
    add('rubble','city2','sv-s184-281',fall,bay.d-2)
    add('stone','city2','sv-s184-281',fall+side,bay.d-2)
    add('offcuts','city2','sv-s259-314-g',fall-side,bay.d-2)
    add('tyre','city2','sv-s249-101',fall-side,1)
    add('shards','city2','sv-s259-314-g',entryCol-side*2,bay.d-2)
  }
  const sealed=u.visits.slice(1).map(v=>({id:v.role,cell:v.work}))
  return {lot,group:u.id,broken,caps,clearedPins:[...removePins],leaves,fixtures,through:entry.mouth,
    inside:u.visits[0].in,outside:entry.exterior,sealed,signature:retained(m,reg,prefix)}
}

// A section of the exposed concrete remains weathered after enclosure.
// Preserve the unbroken foundation everywhere else. Only upright walls
// may carry a board, so keep yard stores independent of the frontage.
export function wear(m,reg,u,order,batch){
  const {d,origin,lot}=u,e=u.links[0]
  const b=d.bays.find(v=>v.role===e.to)
  const pad=palette(reg),seed=d.seed
  const scar=[]
  if(order>0)for(let x=0;x<b.w;x++)for(let y=0;y<b.d;y++){
    const col=b.a+x,row=b.b+y
    const side=e.x-b.a<b.w/2?b.w-1-x:x
    const point=[origin[0]+col,origin[1]+row]
    if(d.rows[row][col]!==b.role||side*.44+b.d-1-y+noise(seed,col,row)>Math.min(3.8,b.d*.75))continue
    m.terrain[point]=pad('cmt'+(5+Math.floor(noise(seed,col,row,45)*3))+'000')
    scar.push(point)
  }
  if(lot==='caravan'&&[0,3,4].includes(order)){
    const contacts=[]
    for(let col=b.a+1;col<b.a+b.w-1;col++){
      if(Math.abs(col-e.x)<3||d.rows[d.height-1][col]!==b.role)continue
      const h=pin(m,[origin[0]+col,origin[1]+d.height])
      if(u.links.some(l=>W.hexDistance(W.hex(m,...h),W.hex(m,...l.mouth))<4))continue
      contacts.push(h)
    }
    const kinds=order===0?['parts']:order===3?['goods','water','case']:['parts','scrap']
    for(const [i,kind] of kinds.entries()){
      const h=contacts.at(-1-i)
      if(h)m.objects.push(cargo(batch,kind,W.hex(m,...h),lot+'-apron-'+kind))
    }
  }
  return scar
}
export function verifyBreach(sc,r){
  const at=h=>sc.byHex.get(String(h)),visible=new Set(sc.cells)
  assert.equal(retained(sc.map,sc.reg,r.lot+'-'),r.signature,'Unregistered damage')
  assert([...r.broken,...r.caps].every(id=>!sc.ids.has(id)),'Broken part restored in isolation')
  const step=at(r.through)
  assert(visible.has(step)&&step.near.includes(at(r.inside))&&step.near.includes(at(r.outside)),'Rubble seals the break')
  const blocked=new Set(sc.map.survey.pins.map(String))
  for(const p of r.clearedPins)assert(!blocked.has(p),'Floating movement pin')
  for(const id of r.leaves){
    const a=sc.ids.get(id).o
    assert(a.door.locked&&a.lock.scripted&&!a.lock.key&&a.lock.unbreakable,'Ruin has live authorization')
    assert.throws(()=>W.changeDoor(sc,id,true),/Locked/)
  }
  for(const {cell}of r.sealed)assert(at(cell)&&!visible.has(at(cell)),'Accidental breach')
  const o=sc.ids.get(r.fixtures[0].id).o
  const side=W.approach(sc,o,step)
  assert(o.action&&side&&visible.has(side),'Inaccessible salvage')
  const face=pair(side)
  assert(!sc.roofCells.has(W.address(sc.map,side)),'Unexpected cover in open bay')
  return {lot:r.lot,face,inward:leg(sc,r.through,face).length-1,return:leg(sc,face,r.outside).length-1}
}
