import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {pair} from '../../../mapper/environment/plan.mjs'
import {boundary,inside,role} from '../../plan01/network.mjs'
import {projectedJoins} from '../../plan01/joins.mjs'
import {partition,sides} from '../../gen02/scan.mjs'
import {stops,workSide} from '../../../mapper/survey/furniture.mjs'
import {outline} from '../../plan01/study.mjs'
import {leg} from '../../gen01/settlement/native.mjs'
import {roofAt} from '../../../mapper/render.mjs'
import {sha} from '../inputs.mjs'

const street='street'
export function contract(d,vertical=[]){
  const {edges,nodes}=boundary(d)
  const ports=[],occupied=new Set(),work=new Set()
  for(const g of d.gates){
    const e=edges.find(t=>t.x===g.x&&t.y===g.y&&t.axis===g.axis)
    assert(e&&e.roles.includes(g.from)&&e.roles.includes(g.to)&&g.from!==g.to,'Door does not join declared rooms')
    for(const v of [e.a,e.b]){
      assert(!occupied.has(v)&&['NS','EW'].includes(nodes.get(v)),'Conflicting corner or jamb')
      occupied.add(v)
    }
    assert(g.from!==street||g.axis==='H'&&g.y===(g.access==='delivery'&&!d.court?0:d.height),'Wrong entrance face')
    ports.push({id:g.id,from:g.from,to:g.to,access:g.access,axis:g.axis,x:g.x,y:g.y})
  }
  assert(ports[0]?.from===street&&ports[0].access==='public','Missing public approach')
  const ceilings=[]
  for(const [y,row] of d.rows.entries())for(const [x,r] of row.entries())if(inside(r))ceilings.push([x,y])
  assert.equal(ceilings.length,d.area)
  for(const b of d.bays){
    assert(!work.has(b.role)&&b.station?.parts.length,'Missing or duplicate working side')
    work.add(b.role)
  }
  const reachable=new Set([street])
  for(const r of reachable)for(const g of ports)if(g.from===r)reachable.add(g.to)
  for(const r of work)assert(reachable.has(r),'Room without a route')
  for(const v of vertical){
    assert(work.has(v.room)&&v.cells?.length&&v.cells.every(h=>role(d,...h)===v.room),'Shaft outside reserved room')
  }
  // Source phase is shared with PLAN01. Window candidates refer to solid
  // horizontal runs. Only the measured courses can fill those intervals.
  const windows=edges.filter(e=>e.roles.includes(street)&&e.axis==='H'&&
    [e.a,e.b].every(k=>nodes.get(k)==='EW'&&!occupied.has(k)))
  return {version:1,axes:[[126,-32],[84,64]],roof:outline(d),floors:d.area,
    edges:edges.length,ports,work:[...work],windowRuns:windows.length,vertical,
    register:sha([ceilings,edges.map(e=>[e.a,e.b]),ports,vertical])}
}

export function checkJoins(m,reg,unit){
  const {d,origin,contacts}=unit
  const actual=projectedJoins(m,reg,d,origin)
  assert.equal(contacts.edges,actual.edges,'Masonry count changed')
  assert.equal(d.gates.length,actual.leaves,'Missing hardware')
  assert.deepEqual(contract(d,contacts.vertical),contacts,'Changed contacts')
  return actual
}

// Verify closed components on the actual destination without assuming an
// order of building installation, door travel or interior accessibility.
export function wholeFloor(m,reg,units,pens=[],breaches=[],compound){
  const sc=W.compilePlay(m,reg)
  const {labels,sizes}=partition(sc),streetLabel=labels.get(sc.start)
  const seen=new Set([streetLabel]),filled=new Set(),doors=[],stations=[],hardware=[]
  const at=h=>sc.byHex.get(String(h))
  const mouths=new Set(m.objects.filter(o=>o.door).map(o=>String(pair(W.hexAt(m,o)))))
  // The compound is another connected *exterior* with a controlled
  // mouth. Opening the public street doors cannot grant access to it.
  let enclosure
  if(compound){
    const {gate,unit}=compound
    const leaf=sc.ids.get(gate.id)?.o
    enclosure=labels.get(at(gate.bed))
    assert(leaf?.door?.locked&&leaf.lock?.scripted&&leaf.lock.key===gate.lock&&
      !at(gate.mouth)&&enclosure!=null&&enclosure!==streetLabel&&
      units.includes(unit)&&unit.links.every(g=>g.access!=='delivery'),'Invalid controlled yard')
    assert.deepEqual(new Set(sides(sc,labels,leaf).keys()),new Set([enclosure,streetLabel]))
    assert.throws(()=>W.changeDoor(sc,gate.id,true),/Locked/)
  }
  for(const u of units){
    const {id,d,origin,visits,links,fittings}=u
    const outside=compound?.unit===u?enclosure:streetLabel
    const joins=checkJoins(m,reg,u),district=new Map([[street,outside]])
    const cover=new Set(m.objects.filter(o=>reg.get(o.proto).layer==='roof'&&o.group===id).map(o=>W.address(m,o)))
    assert.equal(cover.size,d.area,'Roof overlap or gap')
    for(const [y,row]of d.rows.entries())for(const [x,r]of row.entries()){
      const k=[origin[0]+x,origin[1]+y].join()
      assert(!!m.terrain[k]&&cover.has(k)===inside(r),'Moved floor or roof')
    }
    for(const v of visits){
      const k=labels.get(at(v.work))
      assert(k!=null&&!seen.has(k),'Room leakage, blocked work or privacy breach '+v.id)
      seen.add(k);district.set(v.role,k)
    }
    for(const p of links){
      const gate=sc.ids.get(p.id)?.o
      assert(gate?.door&&!gate.door.open,'Lost leaf')
      const ends=sides(sc,labels,gate)
      if(p.from==='court'||p.to==='court'){
        const other=[...ends.keys()].find(k=>!seen.has(k))
        if(!district.has('court')){
          assert(other!=null,'Courtyard spill')
          seen.add(other);district.set('court',other)
        }
      }
      assert.deepEqual(new Set(ends.keys()),new Set([district.get(p.from),district.get(p.to)]),'Incorrect door sides')
      if(['delivery','staff'].includes(p.access)){
        assert(gate.door.locked&&gate.lock?.scripted&&gate.lock.key,'Unrestricted leaf')
        assert.throws(()=>W.changeDoor(sc,p.id,true),/Locked/)
      }
      assert(!at(p.mouth),'Walkable closed threshold')
      doors.push(p)
    }
    for(const f of fittings){
      const o=sc.ids.get(f.id)?.o,c=at(f.face)
      assert(o?.fitting&&c&&workSide(o,c)&&!mouths.has(String(f.face))&&roofAt(sc,c).has(id)&&
        !W.blocker(sc.layers.interact,c,o,o.id),'Invalid working side '+f.id)
      for(const h of [pair(W.hexAt(m,o)),...stops(o)]){
        assert(!at(h)&&!filled.has(String(h)),'Collision at '+h)
        filled.add(String(h))
      }
    }
    for(const v of visits){
      const face=at(v.work),peer=at(v.companion)
      assert(peer&&face.near.includes(peer),'Lost companion position '+v.id)
      for(const p of links.filter(p=>p.from===v.role||p.to===v.role)){
        const a=labels.get(at(p.a))===district.get(v.role)?p.a:p.b
        for(const [x,y]of [[a,v.work],[v.work,a]])leg(sc,x,y,new Set([peer]))
      }
      stations.push(v)
    }
    hardware.push({id,...joins})
  }
  const rooms=seen.size-1
  if(compound){
    assert(!seen.has(enclosure),'Leaking secure yard')
    seen.add(enclosure)
  }
  for(const p of pens){
    const label=labels.get(at(p.bed))
    assert(label!==undefined&&!seen.has(label),'Open or invalid stock pen')
    seen.add(label)
  }
  for(const r of breaches)for(const {cell} of r.sealed){
    const k=labels.get(at(cell))
    assert(k!==undefined&&!seen.has(k),'Missing or leaking sealed region')
    seen.add(k)
  }
  assert.equal(sizes.length,seen.size,'Split room or exterior pocket')
  const open=(authorized=true)=>W.compilePlay({...m,objects:m.objects.map(o=>o.door&&(authorized||!o.door.locked)?
    {...o,door:{...o.door,open:true,locked:false}}:o)},reg)
  const guest=open(false),staff=open()
  const publicArea=new Set(guest.cells),all=new Set(staff.cells)
  const has=(sc,region,h)=>region.has(sc.byHex.get(String(h)))
  for(const u of units){
    for(const f of u.fittings)assert(has(staff,all,f.face),'Isolated work side')
    for(const v of u.visits){
      assert(has(staff,all,v.work),'Locked out of '+v.id)
      assert.equal(has(guest,publicArea,v.work),!v.restricted&&compound?.unit!==u,'Wrong access level '+v.id)
    }
  }
  if(compound){
    const {gate,unit}=compound
    const yard=staff.byHex.get(String(gate.bed))
    const mouth=staff.byHex.get(String(gate.mouth))
    const reach=W.paths(staff.start,{occupied:new Set([mouth])}).cost
    assert(yard&&mouth&&all.has(yard)&&!reach.has(yard)&&
      !has(guest,publicArea,gate.bed)&&unit.visits.every(v=>!reach.has(staff.byHex.get(String(v.work)))),
      'Entering around the checkpoint')
  }
  for(const p of doors){
    const c=staff.byHex.get(String(p.mouth))
    assert(c&&all.has(c),'Door cannot open')
    for(const h of [p.a,p.b])assert(c.near.includes(staff.byHex.get(String(h))),'Broken door contact')
  }
  return {islands:staff.islands.length,rooms,doors:doors.length,stations:stations.length,
    contacts:filled.size,restricted:stations.filter(v=>v.restricted).length,hardware}
}
