// Whole roof assemblies only, with separate contracts for fitted and empty shells.
import assert from 'node:assert/strict'
import * as W from '../../mapper/world.mjs'
import * as X from '../../mapper/project.mjs'
import {overhead,roofAt} from '../../mapper/render.mjs'
import {contact} from '../../mapper/environment/layouts.mjs'
import {pair,name,detached} from '../../mapper/environment/plan.mjs'
import {palette} from '../../mapper/environment/soil.mjs'
import {defaults,stops,workSide} from '../../mapper/survey/furniture.mjs'
import {contacts} from '../gen01/city/fittings.mjs'
import {hash} from '../gen01/stop.mjs'
import {leg} from '../gen01/settlement/native.mjs'
import {library,build,lot} from '../gen01/city/shell.mjs'
import {file,read,courses,partition,sides} from './scan.mjs'
export const version='gen02/native-1'
export const context=kit=>({...library(kit),kit})
const cell=(s,h)=>s.byHex.get(String(h))

export function pad(ctx,d){
  const m={...structuredClone(ctx.base.maps[0]),terrain:{},landscapeInput:{}}
  const sand=palette(ctx.reg)('edg5001')
  for(let x=21;x<=52+d.width;x++)for(let y=21;y<=52+d.height;y++)m.terrain[[x,y]]=sand
  m.title='Native study · '+d.ref
  m.spawn=pair(contact(m,34,34))
  return m
}
export function donor(ctx,d){
  assert(/^[a-z0-9-]+$/.test(d.site)&&Number.isInteger(d.level))
  const path=file(ctx.kit,d.site)
  if(ctx.last!==path){
    ctx.last=path
    ctx.source=read(path).maps
  }
  const m=ctx.source.find(m=>m.survey.level===d.level)
  assert(m&&hash(m)===d.src,'Source revision')
  const group=courses(m,ctx.reg).find(c=>c.data.roof===d.roof)
  assert(group&&!group.data.conflict&&group.data.geometry===d.geometry,'Course mismatch')
  return {m,...group}
}
// No speculative extensions. The form can also be requested completely unfurnished.
const furnishing=/^(?:DESK[12]|TABLE[67]|DRESR[13]|TBLMETL2|TBLRUST1|LTABLE2|BED[5678]|NECPEW1|BOXES\d|BOKCAS\d|CHAR0\d|CHAIR\d|BARREL\d?|SSTOVE\d|LOCKER\d?|ARVASE\d|TRASHCN)$/
export function options(ctx,d){
  const {m,fittings,caps}=donor(ctx,d),under=new Set(caps.map(a=>String(a.uv)))
  return fittings.filter(({p,o,uv})=>{
    if(!under.has(String(uv))||!furnishing.test(p.label)||o.channels||o.onRoof||o.cutaway)return false
    try{contacts(m,ctx.reg,[o]);return true}catch{return false}
  }).map(a=>a.o.id)
}
function install(ctx,input,d,[x,y],id){
  const {reg}=ctx
  assert(detached(input)&&!input.actors.length&&!input.exits.length&&!input.landscape&&
    !input.objects.length&&!input.survey.pins.length,'Use an empty detached pad')
  assert(/^[a-z]+$/.test(id)&&Number.isInteger(x)&&Number.isInteger(y),'Invalid slot')
  const m=structuredClone(input)
  const {m:src,data,walls,caps,fittings}=donor(ctx,d)
  const [l,t,r,b]=data.bounds,du=x-l,dv=y-t
  const p=W.project(src,0,0),q=W.project(m,du,dv)
  const shift=o=>({x:o.x+q.x-p.x,y:o.y+q.y-p.y})
  const i=m.landscapeInput||{}
  const protectedTiles=new Set([...(i.lock||[]),...(i.brushLocks||[]),...Object.keys(i.zones||{}),
    ...[m.spawn,...(i.keep||[]),...(i.routes||[]).flat(),...(i.sight||[]).flat(),...(i.work||[]),...(i.crossings||[])]
      .map(h=>W.address(m,W.hex(m,...h)))])
  const allowed=k=>{assert(!protectedTiles.has(k)&&m.terrain[k],'Protected or missing foundation')}
  const keys=new Set()
  for(let u=l;u<=r+1;u++)for(let v=t-1;v<=b;v++){
    const k=String([u+du,v+dv])
    allowed(k)
    assert(/^edg/.test(name(reg,m.terrain[k]))&&src.terrain[[u,v]],'Substrate')
    keys.add(k)
    m.terrain[k]=src.terrain[[u,v]]
  }
  const fit=fittings.filter(a=>d.fit.includes(a.o.id))
  assert.equal(fit.length,d.fit.length,'Lost fitting')
  const signed=contacts(src,reg,fit.map(a=>a.o))
  const adjacent=o=>src.survey.pins.filter(h=>W.hexDistance(o,W.hex(src,...h))<=1)
  const pins=new Map()
  for(const {o} of walls)for(const h of adjacent(o)){
    const pin=shift(W.hex(src,...h)),a=pair(W.hexAt(m,pin))
    allowed(W.address(m,pin))
    pins.set(a.join(),a)
  }
  m.survey.pins=[...pins.values()]
  for(const {o,p,uv:[u,v]} of [...caps,...walls,...fit]){
    assert(!o.scale&&!o.footprints&&!o.action&&!o.script&&!o.target&&!o.contents,'Bound piece')
    const part={...structuredClone(o),...shift(o),id:id+'-'+o.id}
    for(const k of ['container','label','examine'])delete part[k]
    assert(keys.has(W.address(m,part))&&W.address(m,part)===[u+du,v+dv].join(),'Lattice phase')
    if(o.door){
      assert(p.opened&&reg.has(p.opened),'No open leaf')
      part.door={open:false}
    }else if(p.layer==='roof')part.group=id
    else if(p.layer==='walls'){
      if(u===l||v===b||/^(JCS|JDS|YAR|YLF)/.test(p.label)){part.cutaway=true;part.group=id}
    }else{
      const f=signed.find(e=>e.o===o)
      const ring=[...new Set([...adjacent(o),...f.signed])].map(h=>{
        const c=W.hex(src,...h)
        allowed(W.address(m,shift(c)))
        return [c.x-o.x,c.y-o.y]
      })
      part.fitting=defaults(part.proto,ring,f.bearing)
    }
    m.objects.push(part)
  }
  assert(m.objects.some(o=>o.cutaway),'No cutaway wall')
  W.validate(m,reg)
  return m
}
export function inspect(m,reg,id='unit',courts=0){
  const copy=structuredClone(m)
  let sc=W.compilePlay(copy,reg)
  assert(sc.start&&sc.cells.length,'Spawn')
  const {labels,sizes}=partition(sc),outside=labels.get(sc.start)
  const at=c=>roofAt(sc,c).has(id)
  const door=copy.objects.filter(o=>o.door)
  const mouths=new Set(door.map(o=>String(pair(W.hexAt(m,o)))))
  const links=door.map(o=>{
    assert(!o.door.open&&!o.door.locked,'Initial leaf')
    const h=pair(W.hexAt(m,o)),ends=sides(sc,labels,o)
    assert(!cell(sc,h)&&ends.size===2,'Bypass or sealed leaf')
    // A deep eave can cover one side of the approach. Test all six neighbours.
    const neighbours=[...labels].filter(([c,k])=>k===outside&&W.hexDistance(c,o)<=1&&!at(c)&&
      !W.blocker(sc.layers.interact,c,o,o.id))
    if(ends.has(outside)&&neighbours.length)ends.set(outside,neighbours[0][0])
    const [a,b]=[...ends.values()].map(pair)
    return {id:o.id,h,a,b,exterior:ends.has(outside)?pair(ends.get(outside)):null}
  })
  const inner=new Map()
  for(const [c,k] of labels)if(k!==outside&&at(c))inner.set(k,pair(c))
  assert(outerCount(links,inner,sizes,courts),'Incomplete partition')
  const service=links.find(e=>e.exterior)?.exterior||m.spawn
  for(const l of links)if(l.exterior){
    leg(sc,m.spawn,l.exterior)
    leg(sc,l.exterior,m.spawn)
    assert(!at(cell(sc,l.exterior)),'Premature reveal')
    l.overhead=overhead(sc,cell(sc,l.exterior)).has(id)
  }
  for(const {id,h,a,b} of links){
    const e=sc.ids.get(id)
    e.o.door.locked=true
    assert.throws(()=>W.changeDoor(sc,id,true),/Locked/)
    e.o.door.locked=false
    sc=W.changeDoor(sc,id,true)
    const gate=cell(sc,h)
    assert(gate,'Blocked leaf')
    for(const f of ['move','shot','interact','sight','sound','damage','light'])
      assert(e.flags[f]&&!sc.ids.get(id).flags[f],'Leaf flags')
    assert.throws(()=>W.changeDoor(sc,id,false,[gate]),/doorway/)
    for(const k of [a,b]){
      const c=cell(sc,k)
      assert(c.near.includes(gate)&&gate.near.includes(c),'One-way sill')
    }
  }
  assert(!sc.islands.length,'Inaccessible cell')
  for(const h of inner.values()){
    leg(sc,m.spawn,h)
    leg(sc,h,m.spawn)
  }
  const faces=[],occupied=new Map(),shared=[]
  const solid=new Set(copy.objects.filter(o=>o.solid&&!o.fitting).map(o=>pair(W.hexAt(copy,o)).join()))
  const avoid=new Set(sc.cells.filter(c=>mouths.has(String(pair(c)))))
  for(const o of copy.objects.filter(o=>o.fitting)){
    for(const [index,h] of [pair(W.hexAt(m,o)),...stops(o)].entries()){
      assert(!cell(sc,h)&&!solid.has(String(h)),'Walkable or occupied fitting')
      if(occupied.has(String(h))){
        assert(index&&occupied.get(String(h)),'Anchor overlap')
        shared.push(h) // same immutable donor movement stop, two contacts
      }
      occupied.set(String(h),index)
    }
    const first=W.approach(sc,o,sc.start,null,null,true)
    const face=first&&at(first)&&!avoid.has(first)?first:
      sc.cells.find(c=>at(c)&&!avoid.has(c)&&W.hexDistance(o,c)<=1&&
        workSide(o,c)&&!W.blocker(sc.layers.interact,c,o,o.id))
    assert(face&&at(face)&&!mouths.has(String(pair(face))),'Work side')
    faces.push(pair(face))
    leg(sc,service,pair(face))
    leg(sc,pair(face),service)
  }
  const serviceCell=sc.cells.find(c=>at(c)&&c.near.length>=4)
  const room=faces[0]||[...inner.values()][0]||(serviceCell&&pair(serviceCell))
  assert(cell(sc,room)&&at(cell(sc,room)),'No covered use')
  const into=leg(sc,m.spawn,room)
  leg(sc,room,m.spawn)
  for(const {id,h} of links.slice().reverse()){
    sc=W.changeDoor(sc,id,false)
    assert(!cell(sc,h),'Reclosure')
  }
  assert.deepEqual(partition(sc).sizes.slice().sort(),sizes.slice().sort(),'Closing drift')
  return {links,shared,rooms:inner.size,faces,room,into,pins:m.survey.pins.length}
}
function outerCount(links,inner,sizes,courts){
  return links.length?links.some(e=>e.exterior)&&inner.size>0&&inner.size+1+courts===sizes.length:
    inner.size===0&&sizes.length===1
}

export function qualify(ctx,input,d,origin=[38,38],id='unit'){
  assert(origin.length===2&&origin.every(Number.isInteger),'Translation only')
  assert(detached(input)&&!input.objects.length&&!input.actors.length&&!input.exits.length&&
    !input.survey.pins.length&&!input.landscape&&!input.landscapeInput?.crossings?.length,'Empty study only')
  const {reg}=ctx
  const m=d.old?build(ctx,input,[lot(id,d.old,origin)]).m:install(ctx,input,d,origin,id)
  const root=X.create('gen02-'+(d.old||d.geometry),'Detached native form',m)
  const text=X.encode(root,reg),again=X.decode(text,reg)
  assert.equal(X.encode(again,reg),text,'Round trip')
  const proof=inspect(again.maps[0],reg,id)
  return {root:again,text,proof}
}
