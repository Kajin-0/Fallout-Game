import {projectedJoins} from './joins.mjs'
import assert from 'node:assert/strict'
import * as W from '../../mapper/world.mjs'
import {pair} from '../../mapper/environment/plan.mjs'
import {roofAt} from '../../mapper/render.mjs'
import {workSide} from '../../mapper/survey/furniture.mjs'
import {partition,sides} from '../gen02/scan.mjs'
import {inspect} from '../gen02/library.mjs'
import {seat} from '../gen02/modular/native.mjs'
import {leg} from '../gen01/settlement/native.mjs'
import {role,inside} from './network.mjs'

export function components(sc,d){
  const {labels,sizes}=partition(sc)
  const cap=sc.ids.get('unit-cap-0-0').o
  const origin=W.tileAt(sc.map,cap)
  const expected=['street',...d.bays.map(b=>b.role),...(d.court?['court']:[])]
  assert.equal(sizes.length,expected.length,'Leak or split')
  const regions=new Map(),group=Map.groupBy(labels.keys(),c=>labels.get(c))
  const byIndex=new Map()
  for(const [k,cells] of group){
    const votes=new Map()
    for(const c of cells){
      const [x,y]=W.tileAt(sc.map,c)
      const r=role(d,x-origin[0],y-origin[1])
      votes.set(r,(votes.get(r)||0)+1)
    }
    const [r,n]=[...votes].sort((a,b)=>b[1]-a[1])[0]
    assert(n>cells.length/2&&!regions.has(r)&&expected.includes(r),'Mixed room or duplicated role')
    assert.equal(k===labels.get(sc.start),r==='street','Spawn inside')
    regions.set(r,{cells,ports:[]})
    byIndex.set(k,r)
  }
  const doors=sc.map.objects.filter(o=>o.door)
  assert.equal(doors.length,d.gates.length)
  for(const {id,from,to} of d.gates){
    const door=sc.ids.get('unit-'+id)?.o
    assert(door?.door&&!door.door.open,'Missing closed leaf')
    const ends=new Map([...sides(sc,labels,door)].map(([k,c])=>[byIndex.get(k),c]))
    assert.deepEqual(new Set(ends.keys()),new Set([from,to]),'Wrong ends '+id)
    for(const [a,b] of [[to,from],[from,to]])
      regions.get(a).ports.push({door,to:ends.get(a),from:ends.get(b),via:b})
  }
  return d.bays.map(({role})=>{
    const room=regions.get(role)
    const incoming=room.ports.find(p=>p.door.id==='unit-'+d.gates.find(g=>g.to===role).id)
    return {...room,...incoming,doors}
  })
}

// Reconstruct barriers square by square, independently of the stroke pass.
export function fabric(m,reg,d,origin){
  const required=new Set(),stops=new Set(),caps=new Set(),mouths=new Map()
  const pos=o=>String([o.x,o.y]),at=(i,j)=>pos(seat(m,origin,i,j))
  for(const g of d.gates){
    const h=g.axis==='H'
    mouths.set(at(2*g.x+Number(h),2*g.y+(h?-1:1)),'unit-'+g.id)
  }
  for(let y=0;y<d.height;y++)for(let x=0;x<d.width;x++){
    const r=role(d,x,y),i=2*x,j=2*y
    if(!inside(r))continue
    caps.add(pos(seat(m,origin,i,j,true)))
    assert(m.terrain[[origin[0]+x,origin[1]+y]])
    for(const b of [0,1]){
      const v=j+2*b,u=i+2*b
      if(role(d,x,y+2*b-1)!==r){
        for(const offset of [0,1,2])required.add(at(i+offset,v-offset%2))
        if(!mouths.has(at(i+1,v-1)))stops.add(at(i+1,v))
      }
      if(role(d,x+2*b-1,y)!==r){
        required.add(at(u,j))
        required.add(at(u,j+2))
        const turns=role(d,x+2*b-1,y-1)===role(d,x,y-1)&&role(d,x+b,y-1)!==role(d,x+b,y)
        if(turns&&inside(role(d,x+b,y)))stops.add(at(u,j+1))
        else required.add(at(u,j+1))
      }
    }
  }
  const parts=m.objects.filter(o=>!o.fitting&&reg.get(o.proto).layer!=='roof')
  // Contact occupancy alone cannot distinguish a reversed wall sprite.
  // Check the actual projected interval of every straight panel on the
  // intake side of the court, including the pieces next to each jamb.
  if(d.court){
    const wall=new Map(parts.map(o=>[pos(o),reg.get(o.proto)]))
    for(const [y,row] of d.rows.entries()){
      const x=row.indexOf('court')
      if(x<0)continue
      for(const j of [2*y,2*y+1]){
        const p=wall.get(at(2*x,j))
        if(!p||p.layer!=='walls'||!/^J[BD]S/.test(p.label))continue
        const here=seat(m,origin,2*x,j),prev=seat(m,origin,2*x,j-1)
        assert(p.pivot[0]===1&&p.width===here.x-prev.x,'Misaligned courtyard wall')
      }
    }
  }
  assert.deepEqual(new Set(parts.map(pos)),required,'Course drift')
  assert.deepEqual(new Map(parts.filter(o=>o.door).map(o=>[pos(o),o.id])),mouths,'Door drift')
  assert.deepEqual(new Set(m.survey.pins.map(h=>pos(W.hex(m,...h)))),stops,'Missing support')
  assert.equal(stops.size,m.survey.pins.length)
  const top=m.objects.filter(o=>reg.get(o.proto).layer==='roof')
  assert.equal(top.length,d.area)
  assert.deepEqual(new Set(top.filter(o=>o.group==='unit').map(pos)),caps,'Roof drift')
}
export function verifyNetwork(m,reg,d,origin){
  fabric(m,reg,d,origin)
  const joins=projectedJoins(m,reg,d,origin)
  const sc=W.compilePlay(m,reg),rooms=components(sc,d)
  const copy=structuredClone(m),delivery=copy.objects.find(o=>o.id==='unit-service')
  if(delivery){
    assert(delivery.door.locked&&delivery.lock.key==='dispatch'&&delivery.lock.scripted)
    assert.throws(()=>W.changeDoor(sc,delivery.id,true),/Locked/)
    delivery.door.locked=false
  }
  const proof=inspect(copy,reg,'unit',d.court?1:0)
  assert(!proof.shared.length&&proof.rooms===rooms.length)
  assert.equal(proof.links.find(l=>l.id==='unit-entry').overhead,false)
  const visits=rooms.map(({cells,door,to,from,ports},i)=>{
    const id='unit-'+d.bays[i].role+'-0',o=sc.ids.get(id).o
    const station=cells.filter(c=>W.hexDistance(o,c)===1&&workSide(o,c)&&roofAt(sc,c).has('unit')&&
      !W.blocker(sc.layers.interact,c,o,id))
    for(const work of station.sort((a,b)=>b.y-a.y)){
      const busy=new Set([work,...ports.flatMap(p=>[p.to,...W.route(p.to,work)])])
      const friend=work.near.find(c=>!busy.has(c)&&!ports.some(p=>W.hexDistance(c,p.door)<=1))
      if(!friend)continue
      for(const p of ports)for(const [a,b] of [[work,p.to],[p.to,work]])leg(sc,pair(a),pair(b),new Set([friend]))
      return {id,door:door.id,out:pair(from),in:pair(to),work:pair(work),companion:pair(friend),free:cells.length}
    }
    throw Error('No companion space '+id)
  })
  return {...proof,visits,joins}
}
