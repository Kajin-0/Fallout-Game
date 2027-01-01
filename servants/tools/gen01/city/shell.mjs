import {defaults,stops} from '../../../mapper/survey/furniture.mjs'
// Complete translation-only survey courses. No reflection, dilation or assembly joins.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from '../../../mapper/world.mjs'
import {roofAt} from '../../../mapper/render.mjs'
import {pair,name,detached} from '../../../mapper/environment/plan.mjs'
import {registry,leg} from '../settlement/native.mjs'
import {contacts} from './fittings.mjs'
import {hash} from '../stop.mjs'

export const forms=JSON.parse(readFileSync(new URL('forms.json',import.meta.url)))
export function library(kit){
  const ctx=registry(kit)
  for(const f of Object.values(forms)){
    const src=ctx.sites[f.site]??=JSON.parse(readFileSync(join(kit,'survey/sites/survey-'+f.site+'.json'))).maps[0]
    assert.equal(hash(src),f.hash,'Survey revision '+f.site)
  }
  return ctx
}
export function lot(id,type,origin){
  assert(Object.hasOwn(forms,type)&&/^[a-z]+$/.test(id)&&origin.length===2&&origin.every(Number.isInteger),'Unsupported form')
  const {bounds:[l,t,r,b],offset,side}=forms[type], [x,y]=origin
  const cells=[]
  for(let u=0;u<=r-l+1;u++)for(let v=-1;v<=b-t;v++)cells.push(String([x+u,y+v]))
  return {id,type,origin,cells,side,threshold:[x+offset[0],y+offset[1]]}
}
function mount({reg,sites},m,item,occupied){
  const {id,type,origin,cells}=item
  assert.deepEqual(item,lot(id,type,origin),'Altered plan')
  const f=forms[type],src=sites[f.site],[l,t,,bottom]=f.bounds
  const du=origin[0]-l,dv=origin[1]-t,keys=new Set(cells)
  const a=W.project(src,0,0),b=W.project(m,du,dv)
  const shift=o=>({x:o.x+b.x-a.x,y:o.y+b.y-a.y})
  for(const k of keys){
    const [x,y]=k.split(',').map(Number),floor=src.terrain[[x-du,y-dv]]
    assert(!occupied.has(k)&&floor&&/^edg/.test(name(reg,m.terrain[k])),'Foundation conflict '+k)
    m.terrain[k]=floor
    occupied.add(k)
  }
  const walls=[],members=[],roof=[],doors=[]
  const fittings=contacts(src,reg,src.objects.filter(o=>f.fit.includes(Number(o.id.slice(7)))))
  for(const o of src.objects){
    const [u,v]=W.tileAt(src,o),k=String([u+du,v+dv])
    if(!keys.has(k))continue
    const p=reg.get(o.proto)
    const wall=p.layer==='walls'&&!/^(FEN|TFEN)/.test(p.label),cap=p.layer==='roof'
    if(!wall&&!cap&&!f.fit.includes(Number(o.id.slice(7))))continue
    assert(!o.action&&!o.script&&!o.target&&!o.contents&&!o.scale&&!o.footprints,'Unsupported binding')
    const delta=f.refit?.[o.id.slice(7)]||[0,0]
    const part={...structuredClone(o),...shift({x:o.x+delta[0],y:o.y+delta[1]}),id:id+'-'+o.id.replace(/^survey-/,'')}
    for(const k of ['container','examine','label'])delete part[k]
    const fit=fittings.find(t=>t.o===o)
    if(fit){
      const ring=src.survey.pins.filter(h=>W.hexDistance(o,W.hex(src,...h))<=1)
      const pins=[...new Set([...ring,...fit.signed])].map(h=>{
        const c=W.hex(src,...h)
        return [c.x-o.x,c.y-o.y]
      })
      part.fitting=defaults(part.proto,pins,fit.bearing)
    }
    if(wall)walls.push(o)
    if(o.door){
      doors.push(part.id)
      part.door={open:false}
    }else if(cap){
      assert.equal(o.group,f.roof,'Foreign eave')
      roof.push(k)
      part.group=id
    }
    if(wall&&(u===l||v===bottom||/^(JCS|JDS)/.test(p.label))){
      part.group=id
      part.cutaway=true
    }
    assert.equal(W.address(m,shift(o)),k,'Lattice phase')
    assert(keys.has(W.address(m,part)),'Fitting outside')
    members.push(part)
  }
  assert.equal(roof.length,src.objects.filter(o=>reg.get(o.proto).layer==='roof'&&o.group===f.roof).length,'Incomplete roof')
  assert(roof.length&&members.some(o=>o.cutaway))
  assert.deepEqual(doors,f.doors.map(n=>id+'-'+n))
  for(const n of f.fit)assert(members.some(o=>o.id===id+'-'+n),'Missing fitting '+n)
  const nearby=walls.concat(fittings.map(t=>t.o))
  const ring=src.survey.pins.filter(h=>nearby.some(o=>W.hexDistance(o,W.hex(src,...h))<=1))
  assert.equal(ring.length,f.contacts,'Fitting contacts')
  const pins=[]
  const put=(h,delta=[0,0])=>{
    const p=shift(W.hex(src,...h)),q=pair(W.hexAt(m,{x:p.x+delta[0],y:p.y+delta[1]}))
    assert(!members.some(o=>!o.door&&o.solid&&String(pair(W.hexAt(m,o)))===String(q)),'Contact overlap')
    if(!pins.some(n=>String(n)===String(q)))pins.push(q)
    else assert(!delta.some(Boolean),'Overlapping refit')
  }
  for(const h of ring)if(walls.some(o=>W.hexDistance(o,W.hex(src,...h))<=1))put(h)
  const shared=pins.slice()
  for(const {o,signed} of fittings){
    const delta=f.refit?.[o.id.slice(7)]
    const hits=ring.filter(h=>W.hexDistance(o,W.hex(src,...h))<=1)
    for(const h of new Set([...hits,...signed]))put(h,delta)
  }
  assert.equal(src.survey.pins.filter(h=>walls.some(o=>W.hexDistance(o,W.hex(src,...h))<=1)).length,f.pins,'Pin inventory')
  for(const h of pins){
    const k=W.address(m,W.hex(m,...h))
    assert(m.terrain[k]&&(keys.has(k)||!occupied.has(k)),'Projecting contact')
  }
  for(const h of pins)occupied.add(W.address(m,W.hex(m,...h)))
  m.survey.pins.push(...shared)
  m.objects.push(...members)
  return {id,type,doors,entry:doors[f.entry],receiver:id+'-'+f.fit[0],pins:shared,roof,members:members.map(o=>o.id)}
}
export function build(ctx,input,lots){
  assert(detached(input)&&!input.actors.length&&!input.exits.length&&!input.landscape,'Detached empty survey only')
  const m=structuredClone(input),i=m.landscapeInput||{}
  const occupied=new Set([...(i.lock||[]),...(i.brushLocks||[]),...Object.keys(i.zones||{}),
    ...m.objects.map(o=>W.address(m,o)),
    ...[m.spawn,...m.survey.pins,...(i.routes||[]).flat(),...(i.keep||[]),...(i.work||[]),...(i.sight||[]).flat()]
      .map(h=>W.address(m,W.hex(m,...h)))])
  const units=lots.map(l=>mount(ctx,m,l,occupied))
  W.validate(m,ctx.reg)
  return {m,units,checks:inspect(ctx,m,units)}
}

const get=(sc,h)=>sc.byHex.get(String(h))
export function inspect({reg},map,units,party=[]){
  const m=structuredClone(map)
  let sc=W.compilePlay(m,reg)
  const labels=new Map(sc.cells.map(c=>[c,0]))
  let n=0
  for(const c of sc.islands)if(!labels.has(c)){
    n++
    const pool=new Set([c])
    for(const a of pool){
      labels.set(a,n)
      for(const b of a.near)pool.add(b)
    }
  }
  const busy=()=>new Set(party.map(h=>{const c=get(sc,h);assert(c&&sc.cells.includes(c),'Party clearance');return c}))
  const visited=new Set([0])
  const details=units.map(({id,type,pins,entry,receiver,doors})=>{
    for(const h of pins)assert(!get(sc,h)&&m.survey.pins.some(p=>String(p)===String(h)),'Invisible blocker missing')
    const links=doors.map(door=>{
      const o=sc.ids.get(door).o
      assert(!o.door.open&&!o.door.locked)
      const sides=new Map()
      for(const [c,k] of labels){
        if(W.hexDistance(c,o)>1||W.blocker(sc.layers.interact,c,o,o.id)||sides.has(k))continue
        if(k===0)assert(!roofAt(sc,c).size,'Exterior reveal '+door)
        sides.set(k,pair(c))
      }
      assert.equal(sides.size,2,'Door bypass or sealed side '+door)
      assert.equal(sides.has(0),door===entry,'Outer latch '+door)
      return {door,mouth:pair(W.hexAt(m,o)),sides}
    })
    const exterior=links.find(l=>l.door===entry).sides.get(0)
    leg(sc,m.spawn,exterior,busy())
    leg(sc,exterior,m.spawn,busy())
    return {id,type,door:entry,exterior,receiver,links}
  })
  const order=[]
  for(const d of details){
    const pending=new Set(d.links),rooms=new Set([0])
    d.joins=[]
    while(pending.size){
      const l=[...pending].find(e=>[...e.sides.keys()].some(k=>rooms.has(k)))
      assert(l,'Detached room')
      const [from,to]=[...l.sides.keys()].sort((a,b)=>Number(rooms.has(b))-Number(rooms.has(a)))
      assert(!visited.has(to),'Partition bypass')
      rooms.add(to)
      visited.add(to)
      const {door,mouth}=l,a=l.sides.get(from),b=l.sides.get(to)
      const e=sc.ids.get(door)
      e.o.door.locked=true
      assert.throws(()=>W.changeDoor(sc,door,true),/Locked/)
      e.o.door.locked=false
      assert(!sc.cells.includes(get(sc,b)))
      sc=W.changeDoor(sc,door,true)
      const threshold=get(sc,mouth)
      assert(threshold&&sc.cells.includes(get(sc,b)),'Blocked join')
      for(const k of ['move','sight','shot','interact','damage','sound','light'])
        assert(e.flags[k]&&!sc.ids.get(door).flags[k],'Leaf channel '+k)
      assert.throws(()=>W.changeDoor(sc,door,false,[threshold]),/doorway/)
      for(const path of [leg(sc,a,b),leg(sc,b,a)])
        assert(path.some(h=>String(h)===String(mouth)),'Threshold bypass')
      const room=[...labels].filter(([,k])=>k===to).map(([c])=>pair(c))
      assert(room.some(h=>roofAt(sc,get(sc,h)).has(d.id)),'Missing room reveal')
      const proof={door,mouth,a,b,cells:room.length}
      order.push(proof)
      d.joins.push(proof)
      pending.delete(l)
    }
    delete d.links
    const target=sc.ids.get(d.receiver).o
    const face=W.approach(sc,target,get(sc,d.exterior),busy(),null,true)
    assert(face&&roofAt(sc,face).has(d.id),'Receiver face '+d.type)
    const worker=sc.cells.find(c=>c!==face&&W.hexDistance(c,face)<=2&&roofAt(sc,c).has(d.id)&&
      !d.joins.some(l=>String(l.mouth)===String(pair(c)))&&W.route(sc.start,face,{occupied:new Set([...busy(),c])}))
    assert(worker,'Occupied face')
    const used=new Set([...busy(),worker])
    d.inside=pair(face)
    d.worker=pair(worker)
    d.into=leg(sc,d.exterior,d.inside,used)
    d.leave=leg(sc,d.inside,d.exterior,used)
    assert(d.into.some(h=>String(h)===String(d.joins[0].mouth)),'Outside receiver')
    d.via=d.joins.filter(j=>d.into.some(h=>String(h)===String(j.mouth)))
  }
  for(const o of m.objects)if(o.fitting){
    assert(!get(sc,pair(W.hexAt(m,o)))&&stops(o).every(h=>!get(sc,h)),'Missing solid '+o.id)
    assert(W.approach(sc,o,sc.start,null,null,true),'No work side '+o.id)
  }
  assert(!sc.islands.length,'Isolated walkable cells '+sc.islands.length)
  for(const {door,a,b} of order.reverse()){
    sc=W.changeDoor(sc,door,false)
    assert(sc.cells.includes(get(sc,a))&&!sc.cells.includes(get(sc,b)),'Reclose bypass')
  }
  return details
}
