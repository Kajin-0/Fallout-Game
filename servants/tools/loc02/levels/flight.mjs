import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {floorRole,face} from '../../../mapper/vertical.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {roofAt} from '../../../mapper/render.mjs'
import {draw,shell} from '../../gen02/modular/courses.mjs'
import {seats,floor,half} from '../../vert01/workshop.mjs'
import {leg} from '../../gen01/settlement/native.mjs'
import {pad} from '../../gen02/library.mjs'
import {inside} from '../../plan01/network.mjs'
import {lineOfWork,travelSeat} from '../architecture/cellar.mjs'

export function flight(id,top,bottom){
  // VERT01 measures elevation as depth. Do not reinterpret page order
  // or suffixes in the title as physical height.
  assert.equal(top.m.elevation+1,bottom.m.elevation)
  for(const [a,b]of [[top,bottom],[bottom,top]]){
    a.m.floorRole=floorRole(a.m.elevation)
    const link=half(a,b,'main')
    link.id=link.target=id
    link.vertical.stack=2
    a.m.exits.push(link)
  }
}

export function transfer(m,t){
  m.terrain=Object.fromEntries(Object.entries(m.terrain).map(([k,v])=>[t.tile(k.split(',').map(Number)).join(),v]))
  m.survey.pins=m.survey.pins.map(t.hex)
  m.spawn=t.hex(m.spawn)
  for(const o of m.objects)Object.assign(o,t.point(o))
}

// Only the solid part of the lower storey can carry the upper envelope.
// Empty court and street squares are not supports. Trim by profile rather
// than blindly using a rectangular bounding box.
export function footprints(d,loft){
  const fits=[]
  for(let y=0;y<=d.height-loft.height;y++)for(let x=0;x<=d.width-loft.width;x++){
    if(loft.bays.every(b=>d.rows.slice(y,y+b.d).every(row=>
      row.slice(x+b.a,x+b.a+b.w).every(inside))))fits.push([x,y])
  }
  return fits.sort(([x,y],[u,v])=>v-y||Math.abs(d.width-loft.width-x*2)-Math.abs(d.width-loft.width-u*2))
}

function reservation(level,main,n,p,extra){
  const {m,reg,at,d,keep}=level,o=m.objects.at(-1)
  const cell=W.tileAt(m,o).map((z,i)=>z-at[i])
  const room=d.rows[cell[1]]?.[cell[0]]
  assert(room&&inside(room),'Vertical seat off the floor print')
  return {main,keep,room,objects:m.objects.slice(n),pins:m.survey.pins.slice(p),
    visible:lineOfWork(m,reg,o),cells:[cell],...extra}
}
export function head(lib){
  const {reg}=lib.ctx
  return (m,d,at)=>{
    const src={m,reg,d,at,keep:new Set()}
    const n=m.objects.length,p=m.survey.pins.length
    const point=seats(src,0,'down','pit-fixture').next().value
    assert(point,'No pit in the arrival bay')
    return reservation(src,point.install(),n,p,{kind:'pit'})
  }
}

// Reserve the matching top and bottom of the stair on empty courses.
// The physical run from a notch on the upper landing is -336,+128.
export function loft(lib,seed){
  const {reg}=lib.ctx
  const plan=draw('home',seed)
  return (m,d,at)=>{
    const src={m,reg,d,at,keep:new Set()}
    const n=m.objects.length,p=m.survey.pins.length
    for(const delta of footprints(d,plan)){
      const origin=at.map((z,i)=>z+delta[i])
      const cursor={...shell(lib,pad(lib.ctx,plan),plan,origin),reg,d:plan,at:origin,keep:new Set()}
      const matches=new Map()
      for(const a of seats(cursor,0,'descend','stairs-down'))
        matches.set([a.c.x-336,a.c.y+128].join(),a)
      if(!matches.size)continue
      for(const b of seats(src,0,'ascend','stairs-up',matches)){
        cursor.main=matches.get([b.c.x,b.c.y].join()).install()
        cursor.visible=lineOfWork(cursor.m,reg,cursor.m.objects.at(-1))
        return reservation(src,b.install(),n,p,{kind:'loft',delta,cursor})
      }
    }
    assert.fail('No supported stair run and clear landing below loft')
  }
}

export function upstairs(lib,entry,t,base,id){
  const {reg}=lib.ctx
  const {d,main,m,proof}=floor(lib,entry.cursor,true,{serviceHatch:false})
  m.title='Shift rooms';m.elevation=-1;m.id=id
  transfer(m,t)
  const upper={m,main:travelSeat(main,t)}
  flight('flight-'+id,upper,base)
  const closed=W.compilePlay(structuredClone(m),reg)
  const caps=m.objects.filter(o=>reg.get(o.proto).layer==='roof')
  const holds=new Set(base.m.objects.filter(o=>reg.get(o.proto).layer==='roof').map(o=>[o.x,o.y].join()))
  assert(caps.length&&caps.every(o=>holds.has([o.x,o.y].join())),'Upper floor overhangs unsupported ground')
  const fittings=m.objects.filter(o=>o.fitting).map((o,i)=>{
    if(o.examine)o.action={verb:'Check ',apply:{note:o.examine}}
    return {id:o.id,face:t.hex(proof.faces[i])}
  })
  const links=proof.links.filter(e=>m.objects.find(o=>o.id===e.id)?.door).map(e=>({
    id:e.id,a:t.hex(e.a),b:t.hex(e.b),mouth:t.hex(e.h)}))
  assert.equal(links.length,1)
  assert(closed.islands.length,'Upstairs wall bypass')
  let scene=closed
  for(const e of links)scene=W.changeDoor(scene,e.id,true)
  assert.equal(scene.islands.length,0)
  for(const f of fittings){
    leg(scene,m.spawn,f.face)
    leg(scene,f.face,upper.main.work)
    assert(roofAt(scene,scene.byHex.get(String(f.face))).has('unit'),'Missing overhead cut')
  }
  return {m,proof:{map:m.id,main:upper.main,lower:base.main,program:d,links,fittings,footprint:caps.length}}
}

// Keep the original four hex contacts under every wall. A sandy VERT01
// construction apron over an empty drop is not part of a loft or cellar.
export function shadowBacking(m,reg,batch){
  const witness=batch.site('klaratcv')
  const inks=['sv-f70','sv-f71']
  const present=new Set(Object.values(witness.terrain))
  assert(inks.every(id=>present.has(id)&&/^CAV40(09|10)$/.test(reg.get(id).label)))
  const print=new Set(m.objects.filter(o=>reg.get(o.proto).layer==='roof').map(o=>W.address(m,o)))
  for(const k in m.terrain)if(!print.has(k)){
    const [x,y]=k.split(',').map(Number)
    m.terrain[k]=inks[Number(!(x%2||y%2))]
  }
}

// Validate the approach and return on the serialized mesh with the second
// traveler waiting. The landing is never itself a crossing or a trigger.
export function auditFlights(root,reg){
  const scenes=new Map()
  const legs=[]
  for(const m of root.maps){
    for(const e of m.exits.filter(e=>e.vertical)){
      const to=root.maps.find(n=>n.id===e.to),back=to.exits.find(r=>r.id===e.target)
      const src=face(m,e),dst=face(to,back)
      if(!scenes.has(m))scenes.set(m,W.compilePlay(m,reg))
      let sc=scenes.get(m)
      if(e.vertical.method==='lift')sc=W.changeDoor(W.compilePlay(structuredClone(m),reg),e.vertical.gate,true)
      const arrival=back.arrival,peer=back.vertical.party
      const busy=new Set([sc.byHex.get(String(peer))])
      const path=leg(sc,arrival,e.cell,busy)
      assert(!sc.at(src)&&!sc.byHex.has(pair(W.hexAt(m,src)).join()),'Contact lies on walk mesh')
      legs.push({map:m.id,to:e.to,id:e.id,method:e.vertical.method,z:m.elevation,
        anchor:[src.x,src.y],offset:[dst.x-src.x,dst.y-src.y],work:e.cell,arrival,peer,path})
    }
  }
  return legs
}
