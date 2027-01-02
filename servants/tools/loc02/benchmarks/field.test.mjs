import test from 'node:test'
import assert from 'node:assert/strict'
import {schedule} from '../people/shifts.mjs'
import {exchange} from './freight.mjs'
import {rights} from './rights.mjs'
import {matches,apply} from '../../../mapper/ledger.mjs'
import {nativeMap} from '../../../mapper/loc02/ground.mjs'
import {lattice} from '../../../mapper/survey/grid.mjs'
import {passage,enclose} from './hollows.mjs'
import * as W from '../../../mapper/world.mjs'
import {checkLandings} from './junction.mjs'

test('A posted desk cannot inherit an outdoor patrol',()=>{
  const job={role:'watch',bed:{cell:[2,3]},position:[3,4],meal:[3,5]}
  assert(schedule(job,4).every(s=>s.cell))
  const patrol=schedule({...job,patrol:[[1,1],[2,2]]},4)
  assert(patrol.some(s=>s.kind==='patrol'&&!s.cell))
})

test('A waybill consumes the actual load and preserves the local key',()=>{
  const o={action:{apply:{tokens:{key:1}}}}
  exchange(o,{id:'check',incoming:'load',outgoing:'receipt',when:{there:true},verb:'Read',note:'OK',fail:'Try again.'})
  const s={api:{state:{bag:{}},note(){},sync(){}},root:{tokens:{key:'Key',receipt:'Receipt',load:'Load'}},
    visit:{flags:{},tokens:{},rewards:{}}}
  assert(!matches(s,o.action.test))
  s.visit.tokens.load=1
  assert(!matches(s,o.action.test))
  s.visit.flags.there=true
  assert(matches(s,o.action.test))
  assert(apply(s,o.action.apply))
  assert(!matches(s,o.action.test))
  assert.deepEqual([s.visit.tokens.load||0,s.visit.tokens.key,s.visit.tokens.receipt],[0,1,1])
  assert.throws(()=>exchange({action:{apply:{tokens:{key:1}}}},{incoming:'key'}))
})

function block(){
  const m=nativeMap('single','Block',[40,40,59,59])
  for(let x=33;x<=66;x++)for(let y=33;y<=66;y++)m.terrain[[x,y]]='dirt'
  return m
}
test('A detached block retains the exact playable half-grid without creating any road',()=>{
  const m=block()
  const bounded=lattice(m,[])
  m.survey.pins.push([...bounded.floor.values()][0])
  assert(enclose(m)>0)
  assert.equal(m.roadGrids,undefined)
  const all=lattice(m,[])
  assert(all.floor.size>bounded.floor.size)
  assert.deepEqual(new Set([...all.floor.keys()].filter(k=>!all.blocked.has(k))),new Set([...bounded.floor.keys()].slice(1)))
  assert.throws(()=>enclose({...block(),exits:[{}]}),/road/)
})
test('Triggers on approach cannot displace even one arrival',()=>{
  const m=block()
  const start=[125,162],p=W.hex(m,...start)
  p.near=[]
  const s={map:m,byHex:new Map([[String(start),p]])}
  const edges=[{landing:start,grid:[],seats:[]}]
  checkLandings(s,edges)
  m.triggers=[{cell:start,radius:3}]
  assert.throws(()=>checkLandings(s,edges),/overlap/)
})
test('Surface bearings fix both drain openings, including parallel streets',()=>{
  for(const p of [[21,46],[53,70],[64,49]]){
    const a=passage([50,46],p,523)
    assert.deepEqual(a,passage([50,46],p,523))
    assert.deepEqual(a.rooms.pit.center,p)
    assert.deepEqual(a.rooms.sumps.links.slice(0,2),['tap','pit'])
    for(const v of Object.values(a.rooms))assert(a.foot.has(v.center.join()))
  }
  for(const [end,cycles,sites] of [[[33,58],0,3],[[50,73],0,4],[[72,68],1,4]]){
    const g=passage([50,46],end,523)
    assert.equal(Object.keys(g.rooms).length,sites)
    assert.equal(g.strokes.length-sites+1,cycles)
  }
  assert.throws(()=>passage([4,5],[8,7],3),/short/)
})

test('A staffed service door needs a real source after changing a desk action',()=>{
  const gate={id:'shed',door:{locked:true},lock:{key:'shade-key'}}
  const table={action:{apply:{tokens:{water:-1}}}}
  const m={objects:[gate,table],exits:[],triggers:[]}
  const root={maps:[m],tokens:{'shade-key':'Stores'}}
  assert.throws(()=>rights(root),/Unissued key for shed/)
  table.action.apply.tokens['shade-key']=1
  table.action.test={tokens:{water:1}}
  assert.throws(()=>rights(root),/Unissued key/)
  m.triggers.push({apply:{issue:'water'}})
  assert.equal(rights(root).locks,1)
  m.exits.push({id:'lane',when:{flags:{paid:true}}})
  assert.throws(()=>rights(root),/No usable credential/)
  table.action.apply.set={paid:true}
  assert.equal(rights(root).conditional,1)
  gate.lock.unbreakable=true
  delete gate.lock.key
  assert.equal(rights(root).locks,0)
})
