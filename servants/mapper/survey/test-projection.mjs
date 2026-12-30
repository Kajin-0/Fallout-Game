// Use private inputs at test time. Neither pixels nor layouts live here.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from '../world.mjs'
import {polygon} from '../spatial.mjs'
import {capture,instance,room,insertPanel} from '../construction.mjs'
import {wallRun} from '../drafting.mjs'
import {zoneFor} from '../zone.mjs'
import {finishes} from './finishes.mjs'
import {cameraFence} from './camera.mjs'

const root=process.argv[2]
const read=k=>JSON.parse(readFileSync(join(root,k+'.json')))
const catalog=read('catalog'),pieces=read('survey/pieces')
const registry=rows=>W.prototypes({...catalog,pieces:catalog.pieces.concat(rows)})
const bare=registry(pieces)
const reg=registry(finishes(catalog,pieces,false))
const street=read('survey/sites/survey-vctydwtn').maps[0]
// The arrival optimisation consumes the open address graph. Compare both
// sides of every threshold with a completely independent live compilation.
{
  const ward=read('survey/sites/survey-vctyctyd').maps[0]
  const doors=ward.objects.filter(o=>o.door)
  assert(doors.length>1)
  for(const mixed of [false,true]){
    const live=structuredClone(ward)
    const states=new Map()
    let i=0
    for(const o of live.objects)if(o.door){
      o.door.open=mixed&&i++%2===0
      states.set(o.id,o.door)
    }
    const plan=W.compile({...ward,objects:ward.objects.map(o=>o.door?{...o,door:{...o.door,open:true}}:o)},reg)
    const reference=W.compile({...live,exits:[]},reg)
    const arrival=W.takeSurvey(plan,states)
    const path=c=>c.col+256*c.row
    assert.deepEqual(arrival.cells.map(path),reference.cells.map(path))
    const edges=s=>s.allCells.map(c=>[path(c),...c.near.map(path)])
    assert.deepEqual(edges(arrival),edges(reference))
    for(const channel of ['move','sight','shot','interact']){
      const masks=s=>s.layers[channel].map(f=>[f.id,f.l,f.t,f.r,f.b])
      assert.deepEqual(masks(arrival),masks(reference))
    }
  }
}
const at=W.hex(street,...street.spawn)
const stats={kit:{},coats:0,joins:0,doors:0,cameras:0,floorLimits:0,pins:0,rings:0,nonblocking:0,containers:0}
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' vs '+b)
const hull=[[0,0],[street.width,0],[street.width,street.height],[0,street.height]]
assert.equal(polygon(hull).length,4)
for(const n of [Infinity,NaN,32769])assert.throws(()=>polygon([[0,0],[n,0],[0,1]]))
assert.throws(()=>W.validate({...street,survey:{...street.survey,scroll:[[256,0]]}},reg))
assert.equal(cameraFence({}),undefined)
assert.equal(cameraFence({survey:{pins:[]}}),undefined)
const old={...street,survey:{...street.survey}}
delete old.survey.scroll
W.validate(old,reg)
for(const p of pieces){
  if(!reg.get(p.id).coat)continue
  const o={proto:p.id,x:at.x,y:at.y}
  if(p.layer!=='terrain'){
    const a=W.describe(o,bare,street),b=W.describe(o,reg,street)
    assert.deepEqual(a.rect,b.rect)
    assert.deepEqual(a.shapes,b.shapes)
    assert.deepEqual(a.pivot,b.pivot)
  }
  assert(reg.get(p.id).survey)
  stats.coats++
}
assert(stats.coats)
const base=W.project(street,35,40)
for(const p of catalog.pieces){
  const o={id:'trial',proto:p.id,...base}
  stats.kit[p.layer]=(stats.kit[p.layer]||0)+1
  if(p.layer==='terrain')continue
  const a=W.describe(o,reg), b=W.describe(o,reg,street)
  if(p.layer==='roof'){
    assert.deepEqual(b.rect,{x:base.x,y:base.y-256-32,w:210,h:96})
    continue
  }
  const frame=b.source&&p.frameFit?{width:p.frameFit.native[0],height:p.frameFit.native[1]}:reg.get(p.id).measured
  close(b.rect.w,(frame?.width??a.rect.w)*21/16)
  close(b.rect.h,(frame?.height??a.rect.h)*4/3)
  if(b.loose)assert.deepEqual(W.describePlacement(o,reg).rect,b.rect,p.id)
  if(p.layer!=='walls')continue
  const [dx,dy]=p.axis==='u'?[126,-32]:[84,64]
  close(b.dx,p.span*dx);close(b.dy,p.span*dy)
  assert(b.rect.x<=base.x&&b.rect.x+b.rect.w>=base.x+b.dx,p.id)
  const run=wallRun({map:street,reg,groundObjects:[]},p,base,
    {x:base.x+b.dx*3,y:base.y+b.dy*3},false,1)
  assert.equal(run.length,4)
  for(let i=1;i<run.length;i++){
    close(run[i].x-run[i-1].x,b.dx);close(run[i].y-run[i-1].y,b.dy)
    stats.joins++
  }
  if(p.opening){
    const shut=W.describe({...o,door:{open:false}},reg,street)
    const open=W.describe({...o,door:{open:true}},reg,street)
    assert(shut.leaf&&!open.leaf)
    close(shut.leaf.anchor.x,o.x+b.dx*(p.opening[0]+p.opening[1])/2)
    close(shut.leaf.anchor.y,o.y+b.dy*(p.opening[0]+p.opening[1])/2)
    stats.doors++
  }
}
const draft={...street,objects:[],actors:[],exits:[],terrain:{...street.terrain}}
const template=room(reg,{id:'shell',name:'Shell',style:'boards',width:5,depth:5,roof:'zinc',floor:'sand'})
const placed=instance(draft,reg,template,at)
const after=capture(draft,placed.objects,'repeat','Repeat',true,reg)
const again=instance(draft,reg,after,{x:at.x+8*126,y:at.y-8*32})
for(const [i,o] of placed.objects.entries()){
  close(again.objects[i].x-o.x,8*126);close(again.objects[i].y-o.y,-8*32)
}
const replacement={objects:[0,1].map(i=>({id:'post-'+i,proto:'tin',x:at.x+126*i,y:at.y-32*i})),survey:{}}
insertPanel(replacement,reg,'post-0','stonework')
assert.equal(replacement.objects.length,1)
for(const site of read('survey/index').sites){
  if(process.argv[3]&&!site.id.startsWith('survey-'+process.argv[3]))continue
  for(const m of read('survey/sites/'+site.id).maps){
    const fence=cameraFence(m)
    if(m.survey.scroll?.length){
      assert(fence,m.id)
      const cells=m.survey.scroll.map(c=>W.hex(m,...c)),xs=cells.map(c=>c.x),ys=cells.map(c=>c.y)
      const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys)
      for(const x of [0,(l+r)/2,m.width])for(const y of [0,(t+b)/2,m.height]){
        const p=fence(x,y)
        assert(p.x>=l&&p.x<=r&&p.y>=t&&p.y<=b,m.id)
        assert.deepEqual(fence(p.x,p.y),p)
      }
      for(const [w,h] of [[1672,820],[1200,700]])for(const pair of [m.spawn,...m.exits.map(e=>e.cell)]){
        const c=W.hex(m,...pair),p=fence(c.x,c.y,w,h)
        assert(Math.abs(p.x-c.x)<w/2-80&&Math.abs(p.y-c.y)<h/2-80,'Offscreen landing on '+m.id)
      }
      stats.cameras++
      stats.pins+=cells.length
    }else{
      const grid=W.compile(m,reg)
      const fallback=cameraFence(m,grid.allCells)
      assert(fallback,m.id)
      for(const x of [0,m.width])for(const y of [0,m.height]){
        const p=fallback(x,y)
        assert(grid.allCells.some(c=>Math.abs(c.x-p.x)<=42&&Math.abs(c.y-p.y)<=16),m.id)
      }
      stats.floorLimits++
    }
    const large=m.objects.filter(o=>o.multiHex)
    for(const o of m.objects)if(o.container){
      assert(o.label&&o.examine&&o.examine!=='Dust in the hinges.')
      stats.containers++
    }
    if(!large.length)continue
    const scene=W.compile(m,reg)
    for(const o of large){
      const e=scene.ids.get(o.id)
      const center=W.hexAt(m,o)
      if(!e.solid&&!e.sight){
        assert.equal(e.shapes.length,0)
        assert(!e.flags.move&&!e.flags.shot)
        stats.nonblocking++
        continue
      }
      assert.equal(e.shapes.length,7)
      for(const p of [center,...W.neighbors(m,center)]){
        if(e.solid)assert(!scene.at(p))
        if(e.sight)assert(scene.trace(p,p,'shot'))
      }
      stats.rings++
    }
  }
}
assert(stats.rings&&stats.cameras&&stats.containers)
const scene=W.compile({...street,boundary:hull},reg)
const zone=zoneFor(scene,{reveal:new Map()})
assert.equal(zone.actorSize,197)
assert.equal(zone.mapper.nearest.call(zone.mapper,zone.mapper.cells,at.x,at.y,Math.hypot),scene.start)
assert.deepEqual(zone.mapper.limitView(at.x,at.y),{x:at.x,y:at.y})
console.log(JSON.stringify(stats))
