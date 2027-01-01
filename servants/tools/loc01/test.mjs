// node servants/tools/loc01/test.mjs KIT P10_MANIFEST
import assert from 'node:assert/strict'
import {measure} from '../gen02/modular/native.mjs'
import {neighbourhood} from './site.mjs'
import {vertical} from '../plan01/block.mjs'
import {specification,defaults} from '../../mapper/location-spec.mjs'
import {emission,grade} from '../../mapper/lighting.mjs'
import * as W from '../../mapper/world.mjs'
import * as X from '../../mapper/project.mjs'
import {face} from '../../mapper/vertical.mjs'
import {projectedJoins} from '../plan01/joins.mjs'
import {draw} from '../plan01/network.mjs'
import {checkGraph} from '../../mapper/environment/compose.mjs'
import {plan} from '../../mapper/environment/plan.mjs'

const site=defaults(),spec={version:1,recipe:'site/paved',seed:271501,site}
assert.deepEqual(specification(spec),spec)
for(const bad of [{brief:'street'},{time:'dawn'},{upkeep:'new'},{path:'hidden'},{time:['day']}]){
  assert.throws(()=>specification({...spec,site:{...site,...bad}}))
}
assert.throws(()=>specification({...spec,recipe:'plan/A'}))
assert.equal(grade(600,false).lamps,0)
assert.equal(grade(1320,false).lamps,1)
assert(grade(600,true).lamps>0)
const lib=measure(...process.argv.slice(2)),{reg}=lib.ctx
const build=neighbourhood(lib)
let baseline,carved=0
const seed=271501
for(const kind of ['paved','crossroads','yard','dirt','rock','wood']){
  const {root,text,metrics}=build(kind,seed)
  assert.equal(text,build(kind,seed).text)
  const m=root.maps[0],scene=W.compilePlay(m,reg)
  const body=m.objects.filter(o=>o.id.startsWith('unit-'))
  baseline??=body
  assert.deepEqual(body,baseline)
  const lights=scene.entries.filter(e=>e.o.lamp)
  assert.equal(lights.length,metrics.front.lamps.length)
  for(const e of lights){
    assert(/^FLAMP[57]$/.test(e.p.label)&&e.o.solid)
    assert(!scene.byHex.has([W.hexAt(m,e.o).col,W.hexAt(m,e.o).row].join()))
    const a=emission(scene,e)
    assert(a.l.radius===560&&a.l.strength===.85)
    const reach=a.skirt.map(p=>Math.hypot(a.x-p.x,(a.ground-p.y)/.64))
    if(Math.min(...reach)<500&&Math.max(...reach)>200)carved++
  }
  assert(metrics.front.awning.length===2&&metrics.route>0&&metrics.stats.groups>0)
  const {routes}=m.landscapeInput
  assert(routes.length>=(['crossroads','dirt'].includes(kind)?3:2))
  const [u,v]=m.streetBounds
  assert(m.terrain[[u-5,v-5]]&&!scene.at(W.project(m,u-5,v-5)))
  const graph=plan(m,reg,m.landscapeInput)
  checkGraph(graph,scene,m.landscapeInput)
  const blocked=structuredClone(m)
  blocked.survey.pins.push(routes[0][1])
  assert.throws(()=>checkGraph(graph,W.compilePlay(blocked,reg),m.landscapeInput))
  if(kind==='paved'){
    const night=build(kind,seed,{...site,time:'night'})
    assert.deepEqual(night.root.maps,root.maps)
    assert.equal(night.root.hero.hour,22)
    const bad=structuredClone(m),window=bad.objects.find(o=>reg.get(o.proto).label==='JAW1001')
    window.offset=[42,0]
    assert.throws(()=>projectedJoins(bad,reg,draw('D',seed,0,[23,17]),[38,38]),/Shifted/)
  }
  console.log(kind,metrics.front.joins,metrics.stats.parts,metrics.route,metrics.warnings.length)
}
assert(carved>=6,'No observed occlusion')
for(const [kind,brief,upkeep]of [['wood','home','vacant'],['paved','shop','patched'],['yard','workshop','patched']]){
  const {metrics,root}=build(kind,seed,{brief,upkeep,time:'night'})
  assert(metrics.front.windows.some(w=>w.finish==='boarded'))
  const lights=root.maps[0].objects.filter(o=>o.lamp)
  assert.equal(lights.length,upkeep==='vacant'?0:2)
}
for(const s of [271501,271502])for(const type of ['ladder','stairs']){
  const {root}=vertical(lib,s,type)
  const again=X.decode(X.encode(root,reg),reg)
  const [a,b]=again.maps
  for(const e of a.exits){
    const p=face(a,e),q=face(b,b.exits.find(t=>t.id===e.target))
    assert.deepEqual([q.x-p.x,q.y-p.y],e.vertical.method==='descend'?[-336,128]:[0,0])
  }
  for(const m of again.maps)assert(m.objects.every(o=>!o.lamp||reg.get(o.proto).label==='FLAMP7'))
}
console.log('PASS sites, service rooms, negative controls, stack geometry and clipped light fans',carved)
