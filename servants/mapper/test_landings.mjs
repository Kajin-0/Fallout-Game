import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {roadGate} from './frontier/arrival.mjs'
import {course} from './frontier/bearing.mjs'
import {xy} from './frontier/country.mjs'
import {roadCell} from './session.mjs'
import {compose} from './frontier/world.mjs'
import * as W from './world.mjs'
import * as X from './project.mjs'
const reg=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json','utf8')))
const root=compose(X.decode(readFileSync(new URL('dry-wells.json',import.meta.url),'utf8'),reg),reg)
const {routes}=root
for(const to of ['wells','modoc']){
  const site=routes.sites[to],map=X.page(root,site.map),scene=W.compile(map,reg),goal=xy(site)
  const sides=new Set(),began=3850,taken=W.occupancy(scene,map.actors)
  assert(!roadGate(routes,{to,mode:'freight'}))
  assert(!roadGate(routes,{to,mode:'foot'}))
  assert.equal(roadCell(scene,[-1,-1],taken),scene.start)
  for(const s of [-1,1]){
    const origin=[goal[0]+60*s,goal[1]+(to==='wells'?-20:20)*s]
    const {minutes}=course(routes,origin,goal,began)
    const t={to,minutes,walk:{origin,goal},began,done:minutes-1}
    assert(!roadGate(routes,t))
    const a=roadGate(routes,{...t,done:minutes})
    const p=roadCell(scene,a.cell,taken)
    assert.deepEqual([p.col,p.row],a.cell)
    assert(scene.cells.includes(p)&&p.near.length===6)
    assert.equal(p.x<scene.start.x,s<0)
    const n=roadCell(scene,a.cell,new Set([...taken,p]))
    assert(!taken.has(n)&&p.near.includes(n))
    const closed=new Set(W.paths(p,{limit:3}).cost.keys())
    assert.equal(roadCell(scene,a.cell,closed),scene.start)
    sides.add(a.title)
  }
  assert.equal(sides.size,2)
  console.log('PASS',site.title,[...sides],'occupied verge and edited approach')
}
