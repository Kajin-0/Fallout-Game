import {effective,stops} from '../../../mapper/survey/furniture.mjs'
// Optional final argument is the archived P35 or R01 directory, read only.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {unlocked} from '../../../mapper/project.mjs'
import {depth,orderDrawables,roofAt} from '../../../mapper/render.mjs'
import {library,forms} from './shell.mjs'
import {contacts} from './fittings.mjs'
import {supply} from './city.mjs'
import {freeze} from './ward.mjs'

const [kit,dir,before]=process.argv.slice(2)
const {sites,reg}=library(kit)
const key=c=>[c.col,c.row].join()
function below(entry,c){
  const item={entry,y:depth(entry,c)},person={actor:c,y:c.y}
  const q=[item,person]
  orderDrawables(q)
  return q[0]===person
}
for(const dirName of [before,dir].filter(Boolean))for(const n of freeze.seeds)for(const place of Object.keys(supply)){
  const old=dirName===before
  const read=k=>JSON.parse(readFileSync(join(dirName,String(n),place,k+'.json')))
  const {maps}=read('project'),{sites:wards,reports}=read('receipt')
  for(const [i,map] of maps.entries()){
    const m=unlocked(map),sc=W.compilePlay(m,reg)
    const pins=new Set([...m.survey.pins,...m.objects.flatMap(stops)].map(String)),checked=new Set()
    const row={old,n,place,id:m.id,objects:0,anchors:0,contacts:0,lost:0,walkable:0,
      without:[],edgeFaces:0,over:0,under:0,edges:0,samples:0,wrong:0,unsafe:0,faces:0,around:0,isolated:0,receivers:0}
    for(const unit of wards[i].units){
      const f=forms[unit.type],src=sites[f.site],d=reports[i].doors.find(x=>x.id===unit.id)
      const target=sc.byHex.get(String(d.inside)),outside=sc.byHex.get(String(d.exterior))
      const a=sc.ids.get(d.receiver)
      assert(roofAt(sc,target).has(d.id)&&W.hexDistance(a.o,target)===1)
      assert(!W.blocker(sc.layers.interact,target,a.o,a.o.id))
      assert(W.route(outside,target)&&W.route(target,outside))
      row.receivers++
      const objects=src.objects.filter(o=>f.fit.includes(+o.id.slice(7)))
      assert.equal(objects.length,f.fit.length)
      for(const {o,bearing,signed} of contacts(src,reg,objects)){
        const e=sc.ids.get(unit.id+'-'+o.id.slice(7))
        assert.equal(e.o.proto,o.proto)
        assert(e.flags.move&&e.solid&&!e.o.cutaway)
        const pin=W.hexAt(m,e.o)
        assert(!sc.byHex.has(key(pin)))
        assert.deepEqual([pin.x,pin.y],[e.o.x,e.o.y])
        assert(!checked.has(key(pin)),'Stacked solids '+e.p.label)
        checked.add(key(pin))
        row.objects++
        if(bearing&&!old)assert.deepEqual(effective(e.o).bearing,bearing)
        // Project source displacements from the actual mounted anchor.
        const ring=src.survey.pins.filter(h=>W.hexDistance(o,W.hex(src,...h))<=1)
        const body=new Set([key(pin)])
        for(const h of new Set([...ring,...signed])){
          const c=W.hex(src,...h),dest=W.hexAt(m,{x:c.x-o.x+pin.x,y:c.y-o.y+pin.y})
          body.add(key(dest))
          row.contacts++
          if(!old)assert(stops(e.o).some(h=>String(h)===key(dest)),'Not owned by fitting')
          if(!pins.has(key(dest)))row.lost++
          if(sc.byHex.has(key(dest)))row.walkable++
        }
        row.anchors++
        const near=sc.cells.filter(c=>W.hexDistance(pin,c)<=4)
        if(near.some(c=>W.hexDistance(c,pin)<=1&&!W.blocker(sc.layers.interact,c,e.o,e.o.id)))row.faces++
        else row.without.push([unit.type,e.p.label,e.o.id])
        // A multi-hex solid can have a working side next to a pin
        // even if all direct neighbours of its origin are occupied.
        if([...body].some(h=>{
          const v=W.hex(m,...h.split(',').map(Number))
          return near.some(c=>W.hexDistance(c,v)===1&&!W.blocker(sc.layers.interact,c,v,e.o.id))
        }))row.edgeFaces++
        const sides=[[],[]]
        for(const c of near){
          const dy=c.y-pin.y,dx=c.x-pin.x
          if(Math.abs(dx)>e.rect.w+42)continue
          sides[+(dy>=0)].push(c)
          for(const b of c.near){
            if(key(b)<key(c))continue
            row.edges++
            for(let j=0;j<8;j++){
              const p={x:c.x+(b.x-c.x)*j/8,y:c.y+(b.y-c.y)*j/8}
              row.samples++
              if(body.has(key(W.hexAt(m,p))))row.unsafe++
              if(!bearing||p.x<e.rect.x||p.x>e.rect.x+e.rect.w)continue
              const edge=pin.y+bearing[1]*Math.min(1,Math.max(0,(p.x-pin.x)/bearing[0]))
              if(p.y<edge)row.under++
              else row.over++
              if(below(e,p)!==(p.y<edge))row.wrong++
            }
          }
        }
        if(sides.every(s=>s.length)){
          const [a,b]=sides.map(s=>s.sort((p,q)=>W.hexDistance(pin,p)-W.hexDistance(pin,q))[0])
          assert(W.route(a,b)&&W.route(b,a))
          row.around++
        }else row.isolated++
        if(['TABLE7','DESK2'].includes(e.p.label)){
          const back={x:pin.x+84,y:pin.y}
          const front={x:pin.x+84,y:pin.y+128}
          assert.equal(below(e,back),!old||!!e.o.contactEnd)
          assert.equal(below(e,front),false)
          if(e.o.id===d.receiver&&unit.id==='public'&&['house','hall'].includes(unit.type)){
            assert.equal(key(target),key(W.hexAt(m,back)))
            assert.equal(sc.byHex.has(key(W.hexAt(m,{x:pin.x+84,y:pin.y+64}))),old&&!e.o.contactEnd)
          }
        }
      }
    }
    if(!old)for(const k of ['lost','walkable','wrong','unsafe'])assert.equal(row[k],0,k)
    if(!old)assert.equal(row.faces,row.objects)
    console.log(JSON.stringify(row))
  }
}
