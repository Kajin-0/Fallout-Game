import {test} from 'node:test'
import assert from 'node:assert/strict'
import {basin,connectivity,districtField} from './basin.mjs'
import * as W from '../../mapper/world.mjs'
import {nativeMap} from '../../mapper/loc02/ground.mjs'
import {frontage,roadCover} from '../../mapper/road-grids.mjs'
import {land,street} from '../../mapper/survey/apron.mjs'
import {lattice} from '../../mapper/survey/grid.mjs'

const request=seed=>({recipe:'town/mine',profile:'rocky_valley',seed})
test('commercial, residential and freight flow, geography and return journeys',()=>{
  for(const seed of [271101,271102,271103]){
    const spec=request(seed),g=basin(spec)
    assert.deepEqual(basin(spec),g)
    assert.equal(Object.keys(g.matrix).length,16)
    assert.equal(g.links.length,4)
    assert(g.links.every(e=>e.roles.length))
    assert.deepEqual(g.trips.find(j=>j.role==='ore').walk,['mine','trade'])
    const [a,b,c]=g.wards.map(w=>districtField(spec,w))
    assert.deepEqual(b.sample(49,29),a.sample(49,29+47*g.banks[0].sign))
    assert.deepEqual(c.sample(71,50),a.sample(20,50))
    assert.throws(()=>connectivity({...g,links:g.links.slice(0,2)}),/No public path/)
    assert.throws(()=>connectivity({...g,wards:g.wards.concat(g.wards[0])}),/Duplicate/)
    assert.throws(()=>connectivity({...g,trips:[{stops:['camp','shed'],wards:['missing']}]}),/Missing/)
  }
})
test('a single backed lip on four sides and through native corners',()=>{
  const map=nativeMap('grid','Street',[25,27,75,73])
  for(let u=16;u<=84;u++)for(let v=18;v<=82;v++)map.terrain[[u,v]]='dust'
  const {floor}=lattice(map,[])
  const reg=new Map([['dust',{label:'edg2002'}]])
  for(const side of ['E','W','N','S'])for(const turn of 'NS'.includes(side)?[0,8]:[0]){
    const design={turn,span:25,offset:-2,inset:5}
    const {grid,landing,seats}=frontage(map,side,design)
    const live=new Set(grid.map(String)),tiles=grid.map(h=>W.hex(map,...h))
    const e={side,tiles,street:true,link:{frontage:design}}
    const cover=roadCover(map,side,design,t=>Boolean(map.terrain[W.address(map,t)]))
    const {hit}=street({map,reg},e,[],null,null,p=>W.address(map,p))
    assert.equal(live.size,25)
    assert.equal(land([...cover.values()]).length,1)
    for(const t of tiles){
      assert(hit(t)&&floor.has([t.col,t.row].join()))
      assert(W.neighbors(map,t).some(p=>!floor.has([p.col,p.row].join())))
    }
    for(const h of [landing,...seats])assert(floor.has(String(h))&&!hit(W.hex(map,...h)))
    for(const t of cover.values()){
      const k=String([t.col,t.row])
      assert(!floor.has(k)||live.has(k))
      assert.equal(hit(t),Boolean(map.terrain[W.address(map,t)]))
    }
    assert(cover.size>live.size*10)
    for(const t of tiles)for(const p of W.neighbors(map,t)){
      if(floor.has([p.col,p.row].join()))assert.equal(hit(p),live.has([p.col,p.row].join()))
    }
  }
  assert.throws(()=>frontage(map,'W',{turn:1,span:20,offset:0,inset:3}))
})
