import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {seat} from '../../gen02/modular/native.mjs'

// A complete VCTYVLT service cage. Fit on a single phase inside a larger
// hall. No attempt to join two wall families or reverse the door print.
const shell=[
  [-6,'VCN4000 + VA1000 + VA1000 + VA1000 + VCN6000'],
  [-5,'+ . . . . . . . +'],
  [-4,'VB5001 . . + . + . . VB4003'],
  [-3,'VB5000 . . + + + + . VB4000'],
  [-2,'VB5001 . . VELEV01 VELEV03 . + . VB4003'],
  [-1,'VB5000 VA5001 + + . + + VA5001 VB4000'],
  [ 0,'VTX000 + VELVDR01 . Door . VELVDR02 . VCN3000']
]
const point=o=>o.x+','+o.y
const addresses=(m,o)=>[Math.round((o.x-327)*64/10752-(o.y-3584)*84/10752),
  Math.round((o.y-3584)*126/10752+(o.x-327)*32/10752)]
function assembly(reg,ref){
  const byPos=new Map(ref.objects.filter(o=>!o.id.startsWith('cap-')).map(o=>[point(o),o]))
  const pins=new Set(ref.survey.pins.map(h=>point(W.hex(ref,...h))))
  for(const door of ref.objects.filter(o=>o.proto==='sv-s432-421'&&o.door)){
    const origin=addresses(ref,door)
    if(point(seat(ref,origin,0,0))!==point(door))continue
    const objects=[],supports=[]
    let valid=true
    for(const [j,row]of shell)for(const [x,name]of row.split(' ').entries()){
      const i=x-4,k=point(seat(ref,origin,i,j))
      if(name==='.')continue
      if(name==='+'){
        if(!pins.has(k))valid=false
        supports.push([i,j])
        continue
      }
      const obj=byPos.get(k)
      if(!obj||reg.get(obj.proto)?.label!==name||obj.scale||obj.offset||(!obj.door&&!obj.solid)){
        valid=false
        continue
      }
      objects.push({name,i,j,proto:obj.proto,door:!!obj.door,sight:obj.sight})
    }
    if(valid)return {objects,supports,source:ref.id,origin}
  }
  assert.fail('Missing registered VCTYVLT service cage')
}
export function cabin(g,batch){
  const {m,reg,keep,proof}=g
  const source=assembly(reg,batch.site('vctyvlt',1))
  const at=g.rooms.air.center
  const h=(i,j)=>pair(W.hexAt(m,seat(m,at,i,j)))
  const added=[],busy=new Set(m.survey.pins.map(String))
  const stop=key=>{
    if(!busy.has(String(key)))m.survey.pins.push(key)
    busy.add(String(key))
  }
  for(const [i,j]of source.supports)stop(h(i,j))
  const work=h(0,-1),landing=h(0,1),partner=h(1,1)
  for(const [n,a]of source.objects.entries()){
    const id=a.door?'cage-door':a.name==='VELEV01'?'selector':'housing-'+n
    assert(!busy.has(String(h(a.i,a.j))),'Occupied lift contact')
    m.objects.push({id,...seat(m,at,a.i,a.j),proto:a.proto,
      ...(a.door?{door:{open:false},label:'Lift gate'}:
        {solid:true,sight:a.sight,...(id==='selector'&&{label:'Floor selector'})})})
    added.push(id)
  }
  // Close the unused space behind the machinery. The two cabin contacts
  // in front of it stay clear. Do not borrow the controller's edge pad.
  const sc=W.compilePlay(m,reg)
  const back=new Set([work,h(1,-2)].map(String))
  for(const c of sc.islands){
    const key=pair(c)
    if(back.has(String(key)))continue
    const [u,v]=W.unproject(m,c)
    assert(u>=at[0]-2&&u<=at[0]+2&&v>=at[1]-3&&v<=at[1],'Cage stranded a corridor')
    stop(key)
  }
  for(const v of [work,partner,landing,h(1,-2),h(0,0),h(-1,0),h(1,0)])keep.add(String(v))
  const link={id:'selector',work,landing,partner,method:'lift',label:'Select floor'}
  proof.pads.cage=link
  proof.bank={...link,at,gate:'cage-door',added,reference:source.source,seat:source.origin}
  return {m,main:link}
}

export function lift(pages,batch){
  assert(pages.length>=2&&pages.length<=4)
  const stations=pages.map(g=>cabin(g,batch))
  for(const a of stations)for(const b of stations)if(a!==b){
    const id='car-'+b.m.id
    a.m.exits.push({id,label:a.main.label,to:b.m.id,target:'car-'+a.m.id,cell:a.main.work,arrival:b.main.landing,
      minutes:0,vertical:{method:'lift',stack:2,fixture:'selector',gate:'cage-door',party:b.main.partner}})
  }
}
