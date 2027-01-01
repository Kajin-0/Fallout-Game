import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from '../../../mapper/world.mjs'
import * as X from '../../../mapper/project.mjs'
import {fieldEdges,sections} from '../../../mapper/borders.mjs'
import {regionMap,initialState} from '../../../mapper/session.mjs'
import {library} from './shell.mjs'
import {freeze} from './ward.mjs'
import {zoneFor} from '../../../mapper/zone.mjs'
import {passage,supply} from './city.mjs'

const [kit,dir]=process.argv.slice(2),{reg}=library(kit)
for(const n of freeze.seeds)for(const place of Object.keys(supply)){
  const data=readFileSync(join(dir,String(n),place,'project.json'),'utf8')
  const doc=X.decode(data,reg)
  assert.equal(X.encode(doc,reg),data)
  for(const m of doc.maps){
    const map=regionMap(doc,initialState(doc),m.id),sc=W.compilePlay(map,reg)
    assert.equal(map.borders.length,map.exits.length)
    const exits=sections(sc,map.borders)
    const zone=zoneFor(sc,{reveal:new Map()})
    assert.equal(exits.length,map.exits.length)
    assert(!doc.m01&&!m.indoor)
    for(const e of exits){
      assert(e.link===map.exits.find(l=>l.id===e.id)&&e.kind==='town'&&e.margin)
      if(map.streetBounds){
        const travel=zone.zoneProps['way-'+e.id]
        assert.equal(travel.border.link,e.link)
        assert.deepEqual(travel.hit,[0,0],'Midpoint would capture the area hover')
        const route=map.landscapeInput.routes.find(r=>r.some(h=>String(h)===String(e.link.cell)))
        assert(route,'Road does not connect to the registered mouth')
        assert.equal(e.tiles.length,e.link.frontage.span)
        assert(e.tiles.length>=11)
        const outside=c=>W.neighbors(map,c).some(p=>!sc.byHex.has([p.col,p.row].join())&&map.terrain[W.address(map,p)])
        assert(e.tiles.every(outside),'Not on backed perimeter')
        const hit=e.margin.hit,turn=e.link.frontage.turn
        const last=e.tiles.length-turn-1,s=e.side==='N'?-1:1
        for(const [i,c] of e.tiles.entries()){
          assert(hit(c))
          for(const d of [1,4,12]){
            const point=i<=last?{x:c.x+84*s*d,y:c.y+64*s*d}:{x:c.x+126*d,y:c.y-32*d}
            assert(hit(point),'Missing outward street')
            if(i===last&&turn)assert(hit({x:point.x+126*d,y:point.y-32*d}),'Corner hole')
          }
        }
        for(const c of sc.allCells)assert.equal(hit(c),e.tiles.includes(c),'Apron bleed')
        assert(!hit({x:0,y:0}))
        for(const [i,c] of e.tiles.entries())if(i)assert(c.near.includes(e.tiles[i-1]))
      }else assert.equal(e.tiles.length,20)
      assert.deepEqual(e.tiles.map(c=>[c.col,c.row]),e.link.cells)
      const pad=doc.maps.find(q=>q.id===e.link.to).exits.find(l=>l.id===e.link.target).arrival
      const start=sc.byHex.get(String(pad))
      assert(!exits.some(x=>x.tiles.includes(start)))
      for(const c of e.tiles){
        const path=W.route(start,c),first=path.findIndex(p=>e.tiles.includes(p))
        assert(first>=0&&path.at(-1)===c)
        assert(c.near.some(a=>e.tiles.includes(a)))
        assert(W.route(c,start))
      }
      for(const paid of [0,doc.hero.caps]){
        const trip=passage(doc,map.id,e.id,paid)
        assert.equal(trip.ok,!!paid||!e.link.when)
        if(trip.ok)assert.equal(passage(doc,map.id,e.id,paid,[trip.at]).reason,'occupied')
      }
      console.log(n,place,map.id,e.id,e.tiles.length)
    }
    assert.throws(()=>fieldEdges({...doc,m01:true},map),/detached/)
  }
  for(const bad of [
    (m,e)=>e.cells.splice(1), (m,e)=>e.cells[0]=e.cell, (m,e)=>e.step=true,
    (m,e)=>m.survey.pins.push(e.cells[0]),(m,e,b)=>b.arrival=e.cell,
    (m,e)=>e.frontage?e.frontage.span++:e.cells.pop(),m=>delete m.roadGrids
  ]){
    const copy=structuredClone(doc),m=copy.maps[0],e=m.exits[0]
    bad(m,e,copy.maps.find(p=>p.id===e.to).exits[0])
    assert.throws(()=>X.validate(copy,reg),/Street grid/)
  }
}
