import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import * as X from '../../../mapper/project.mjs'
import {brief} from '../../../mapper/location-brief.mjs'
import {floorRole,validateFloors,landing,approach,face} from '../../../mapper/vertical.mjs'
import {context} from '../inputs.mjs'
import {generateLocation} from '../../locations.mjs'
import {galleries} from './cut.mjs'
import {perimeter} from './courses.mjs'
import {footprints} from './flight.mjs'

const blackpit={version:2,recipe:'town/mine',stage:'levels',seed:271101}
const station={version:2,recipe:'facility/service',seed:271201}
test('separate underground service preset and depth-aware levels',()=>{
  assert.equal(brief(blackpit).era,'decline')
  assert.equal(brief(station).time,'day')
  for(const req of [{...blackpit,era:'works'},{...station,stage:'levels'},{...station,dressing:4}])
    assert.throws(()=>brief(req))
  assert.deepEqual([-1,0,1,5].map(floorRole),['upper','surface','underground','underground'])
  assert.throws(()=>perimeter(new Set(['8,8','9,9'])),/Diagonal/)
  assert.throws(()=>perimeter(new Set(['2,14'])),/outside/)
  const home={width:3,height:3,rows:[['a','a','a'],['a','court','a'],['a','a','a']]}
  const loft={width:2,height:2,bays:[{a:0,w:2,d:2}]}
  assert.deepEqual(footprints(home,loft),[])
})

test('alternating headings retain blind faces, a loop and the rock return',()=>{
  const directions=[[1,0],[0,1],[-1,0],[0,-1]]
  const outlines=new Set(),cycles=new Set()
  for(let i=0;i<100;i++){
    const vector=k=>directions[k%4].map(t=>t*(11+k%4))
    const plan={origin:[49,50],seed:318901+i,a:vector(i),b:vector(i+(i&4?3:1))}
    for(const [z,k]of ['rock','rock','works','drain','refuge'].entries()){
      const {proof,foot}=galleries(plan,z+1,k)
      const joints=perimeter(foot).corners
      assert(proof.cycles>=1&&proof.leaves.length>=1)
      if(k==='rock'){
        const byAddress=new Map(joints.map(({x,y,t})=>[[x,y].join(),t]))
        for(const {x,y,t}of joints)if(t===13)assert.equal(byAddress.get([x,y-1].join()),5,'Short bearing at '+[i,z,x,y])
      }
      cycles.add(proof.cycles)
      outlines.add(proof.outline)
    }
  }
  assert(cycles.has(2)&&outlines.size>400)
})
const {KIT,P10_MANIFEST}=process.env
test('a shared selector needs matching pads, permissions, gates and a continuous stair alternative',
  {skip:!KIT},()=>{
    const ctx=context(KIT)
    const {text,manifest}=generateLocation(station,ctx)
    const root=X.decode(text,ctx.reg)
    const legs=manifest.flights
    assert.equal(legs.length,14)
    assert.equal(legs.filter(l=>l.method==='lift').length,6)
    assert.equal(root.maps.length,5)
    const friend=manifest.porter.join()
    assert(legs.every(f=>f.map!==root.entry||[f.work,f.arrival,f.peer].every(h=>h.join()!==friend)))
    for(const e of root.maps.flatMap(m=>m.exits)){
      assert.equal(!!e.when?.flags['reserve-pass'],e.to==='reserve')
      assert(!e.step&&!e.cells)
    }
    const wrong=mutate=>{
      const copy=structuredClone(root)
      mutate(...copy.maps)
      assert.throws(()=>validateFloors(copy,ctx.reg))
    }
    wrong((a,b)=>{b.elevation=3})
    wrong((a,b,c)=>{c.objects.find(o=>o.id==='cage-door').x+=84})
    wrong((a,b,c)=>{delete c.exits.find(e=>e.to==='reserve').when})
    wrong((a,b,c)=>{c.exits.find(e=>e.to==='reserve').vertical.party=[0,0]})
    wrong((a,b,c)=>{c.exits.pop()})
    wrong((a,b,c)=>{c.exits.at(-1).cell=c.spawn})
    wrong((a,b)=>{const v=b.exits[0];face(b,v).x+=84;v.cell[0]++})
    wrong(a=>{a.exits[0].cells=[a.exits[0].cell]})
    const [a,b]=root.maps,l=a.exits[0]
    const sc=W.compilePlay(a,ctx.reg),target=W.compilePlay(b,ctx.reg)
    const pads=landing(target,l,new Set())
    assert(pads&&pads.p!==pads.q)
    for(const p of Object.values(pads))assert.equal(landing(target,l,new Set([p])),null)
    assert.equal(approach(sc,l,new Set([approach(sc,l)])),null)
  })
test('loft over masonry, two lower ways out, concealed door and sealed physical contacts',
  {skip:!KIT||!P10_MANIFEST},()=>{
    const ctx=context(KIT,P10_MANIFEST)
    const {text,manifest:r}=generateLocation(blackpit,ctx)
    const root=X.decode(text,ctx.reg)
    assert.equal(root.maps.length,8)
    assert.equal(r.flights.length,10)
    for(const leg of r.flights){
      const dir={ascend:1,descend:-1}[leg.method]||0
      assert.equal(leg.offset.join(),[336*dir,-128*dir].join())
      const m=X.page(root,leg.map)
      const e=m.exits.find(v=>v.id===leg.id)
      assert(!W.compilePlay(m,ctx.reg).at(face(m,e)))
    }
    const shop=X.page(root,'trade'),rug=shop.objects.find(o=>o.effectUnless===r.catch.flag)
    const trap=shop.objects.find(o=>o.coveredBy===r.catch.flag)
    assert(trap.solid&&!rug.solid&&trap.x===rug.x&&trap.y===rug.y)
    for(const id of ['drift','seam']){
      const m=X.page(root,id)
      assert.equal(m.exits.filter(e=>['haul','air'].includes(e.id)).length,2)
      assert.equal(W.compilePlay(m,ctx.reg).islands.length,0)
    }
    const loft=X.page(root,r.above[0].map)
    loft.floorRole='underground'
    assert.throws(()=>validateFloors(root,ctx.reg))
  })
