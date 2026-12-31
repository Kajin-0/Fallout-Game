import assert from 'node:assert/strict'
import {field,trace,detached} from './environment/plan.mjs'
const cells=new Map([['a',{adj:['b']}],['b',{adj:['a','c']}],['c',{adj:['b']}],['d',{adj:[]}]])
const d=field(cells,['a','x'])
assert.deepEqual(['a','b','c','d'].map(d),[0,1,2,Infinity])
assert.deepEqual([...new Set(trace({hexY:0},[[1,2],[4,2]]))],['1,2','2,2','3,2','4,2'])
assert(!detached({survey:{source:'survey'},spatial:1}))
assert(!detached({survey:{},district:'town',spatial:1}))
console.log('PASS disconnected field, axial sight and scope')

import fs from 'node:fs'
import {join} from 'node:path'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {example,examples} from './environment/layouts.mjs'
import {compose,compiler,sources} from './environment/compose.mjs'
import {plan,key,pair} from './environment/plan.mjs'
import {palette} from './environment/soil.mjs'

if(process.argv[2]){
  const read=s=>JSON.parse(fs.readFileSync(join(process.argv[2],s+'.json')))
  const catalog=read('catalog')
  catalog.pieces.push(...read('survey/pieces'))
  const reg=W.prototypes(catalog)
  const sites=Object.fromEntries([...new Set([...sources,...Object.values(examples).map(d=>d.source)])]
    .map(s=>[s,read('survey/sites/survey-'+s).maps[0]]))
  const make=compiler(reg,sites)
  for(const [profile,demo] of Object.entries(examples)){
    const root=example(reg,profile,sites[demo.source]),m=root.maps[0],recipe={seed:24,profile}
    const before=JSON.stringify(m),run=(map=m)=>compose(map,reg,make,recipe)
    const a=run()
    assert.equal(JSON.stringify(m),before)
    assert(a.stats.groups&&a.stats.tiles)
    const encoded=X.encode({...root,maps:[a.map]},reg)
    const restored=X.decode(encoded,reg)
    assert.equal(X.encode(restored,reg),encoded)
    assert.equal(JSON.stringify(run().map)===JSON.stringify(a.map),true,'clean seed '+profile)
    assert.equal(JSON.stringify(run(restored.maps[0]).map)===JSON.stringify(a.map),true,'reapply '+profile)
    const sc=W.compilePlay(a.map,reg),ed=new Map(W.survey(a.map,reg).entries.map(e=>[e.o.id,e]))
    for(const [k,t] of a.plan.tiles)if(!t.paint)assert.equal(a.map.terrain[k],m.terrain[k])
    for(const o of a.map.objects.slice(m.objects.length)){
      const place=W.describePlacement(o,reg,a.map),entry=sc.ids.get(o.id)
      assert.deepEqual(entry.flags,ed.get(o.id).flags)
      assert.deepEqual(entry.rect,place.rect)
      assert(a.plan.cells.get(key(W.hexAt(m,o))).legal)
    }
    const prior=W.compilePlay(m,reg)
    assert(!sc.islands.some(c=>prior.cells.includes(prior.byHex.get(key(c)))))
    assert.deepEqual(a.map.objects.slice(0,m.objects.length),m.objects)
    for(const door of m.objects.filter(o=>o.door)){
      for(const open of [true,false]){
        const inspect=map=>{
          const test=structuredClone(map)
          const o=test.objects.find(x=>x.id===door.id)
          o.door.open=open
          const scene=W.compilePlay(test,reg)
          return W.approach(scene,o)
        }
        if(inspect(m))assert.deepEqual(pair(inspect(a.map)),pair(inspect(m)))
      }
    }
    if(profile==='road'){
      assert(a.plan.faces.size>0)
      const touched=structuredClone(a.map)
      const g=touched.landscape.groups[0],first=touched.objects.find(o=>o.bundle===g.id)
      first.label='Manual'
      const moved=Object.keys(touched.landscape.under).find(k=>a.plan.tiles.get(k).legal&&
        !touched.objects.some(o=>W.address(touched,o)===k))
      const pos=W.project(touched,...moved.split(',').map(Number))
      first.x=pos.x+84;first.y=pos.y-5
      assert.equal(W.address(touched,first),moved)
      const gone=touched.landscape.groups[1]
      touched.objects=touched.objects.filter(o=>o.bundle!==gone.id)
      const tile=Object.keys(touched.landscape.under)[0],paint=palette(reg)('edg4001')
      touched.terrain[tile]=paint
      const next=compose(touched,reg,make,{profile,seed:70}).map
      assert.deepEqual(next.objects.find(o=>o.id===first.id),first)
      assert.equal(next.terrain[moved],touched.terrain[moved])
      assert.equal(next.terrain[tile],paint)
      for(const o of gone.objects)assert(next.landscape.lock.includes(W.address(next,o)))
      const track=a.plan.paths[0]
      const [spawn,exit,npc,cross,keep]=[0,6,11,16,21].map(i=>track[i])
      const test={...m,spawn,actors:[{id:'helper',name:'Helper',...W.hex(m,...npc)}],exits:[{id:'out',cell:exit}]}
      const p=plan(test,reg,{crossings:[cross],keep:[keep],work:[track[25]]})
      for(const c of [spawn,exit,npc,cross,keep])assert.equal(p.cells.get(String(c)).legal,false)
      // A brush stroke changes authoring eligibility only. It cannot
      // create a wall, a walkable floor outside the footprint or a door.
      const eligible=[...a.plan.tiles.values()].filter(t=>t.paint&&t.legal)
      const zones=Object.fromEntries(['clear','keep','inside','back','sparse','grove','wear']
        .map((z,i)=>[eligible[i].k,z]))
      const brush=compose(m,reg,make,{...recipe,constraints:{zones}})
      for(const {k} of eligible.slice(0,4))assert(!brush.plan.tiles.get(k).legal)
      for(const {k} of eligible.slice(1,4))assert.equal(brush.map.terrain[k],m.terrain[k])
      assert.equal(brush.plan.tiles.get(eligible[4].k).mass,.08)
      assert.equal(brush.plan.tiles.get(eligible[5].k).mass,1)
      const nextScene=W.compilePlay(brush.map,reg)
      for(const k of brush.plan.route)assert(nextScene.byHex.has(k))
      assert.deepEqual(Object.keys(brush.map.terrain),Object.keys(m.terrain))
      assert.throws(()=>compose(sites.klatrap,reg,make,recipe))
      assert.throws(()=>run({...m,indoor:true}))
      assert.throws(()=>compose(m,reg,make,{...recipe,seed:-1}))
      assert.throws(()=>compose(m,reg,make,{...recipe,constraints:{routes:[[[0,0]]]}}))
    }
    console.log('PASS',profile,'reapply, edit bounds, physical channels, doors, graph and reopen',a.stats.groups)
  }
}
