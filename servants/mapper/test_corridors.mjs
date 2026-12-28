// Geometry of the Charter additions. Keep locked arrival and unlocked
// survey distinct. The latter checks physical circulation, never permission.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {mix} from './frontier/author.mjs'
import {compose} from './frontier/world.mjs'
import {settlements} from './frontier/districts/settlements.mjs'
import {extend} from './frontier/charter/index.mjs'
import {screens} from './crosschecks.mjs'
import {destination,passingPlace} from './zone.mjs'

const base=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json')))
const dry=X.decode(readFileSync(new URL('dry-wells.json',import.meta.url),'utf8'),base)
const root=settlements(compose(dry,base),base)
const prior=new Map(root.maps.map(m=>[m.id,JSON.stringify(m)]))
extend(root,base)
const reg=X.registry(base,root)
// At the union card table the original following distance put Mort in the
// one usable doorway. Both sides of the door are walkable in the same
// scene. The only thing that should move is the active follower.
{
  const m=X.page(root,'minutes'),s=W.compile(m,reg),yieldTo=passingPlace(s)
  const cell=(a,b)=>s.at(W.hex(m,a,b))
  const leader=cell(25,11),door=cell(25,13)
  const exit=cell(...m.exits.find(e=>e.id==='to-dressings').cell)
  const held=m.actors
  const way=point=>W.route(leader,exit,{occupied:W.occupancy(s,[...held,point])})
  const range=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.32)/W.HEX.dx
  assert.equal(way(door),null)
  for(const gap of [1.1,1.9,2.8]){
    const target=yieldTo(door,leader,gap,()=>true,range,()=>[...held,door])
    assert(door.near.includes(target)&&!s.trace(door,target,'move'))
    assert.equal(way(target).length,27)
    assert.equal(yieldTo(target,leader,gap,()=>true,range,()=>[...held,target]),undefined)
    // Neither an oncoming actor nor a reserved destination may be ignored.
    assert.equal(yieldTo(door,leader,gap,()=>true,range,()=>[...door.near]),undefined)
    assert.equal(yieldTo(door,leader,gap,()=>false,range,()=>[]),undefined)
  }
  console.log('PASS Gecko card room and occupied return, three spacings')
}
const newcomers=root.maps.filter(m=>!prior.has(m.id))
const rng=mix(227406)
const addresses=new Set(),pairs=new Set()
const stages=[]
let detours=0,steps=0,busy=0,rerouted=0,blocked=0
const at=c=>c.col+','+c.row
const legal=(sc,p,from,to,ban)=>{
  assert(p&&p.at(-1)===to)
  let last=from
  for(const node of p){
    assert(last.near.includes(node)&&node.near.includes(last))
    assert(!ban?.has(node))
    assert.equal(screens(sc.solids,last,node).length,0,sc.map.id+' through wall '+at(last)+' '+at(node))
    assert(!sc.trace(last,node,'move'))
    steps++
    last=node
  }
}
function walk(s){
  const {map:m,start,cells}=s,id=m.id
  assert(start&&cells.includes(start))
  const access=[start,...m.exits.map(e=>s.at(W.hex(m,...e.cell)))]
  const goals=m.objects.filter(o=>o.action||o.container||o.examine||o.door)
  const spots=goals.map(o=>W.approach(s,destination(s.ids.get(o.id))))
  const tests=[...access,...spots]
  for(const [n,c]of tests.entries()){
    assert(c&&cells.includes(c)&&!screens(s.solids,c,c).length,id+' unreachable '+n+' '+goals[n-access.length]?.id)
    addresses.add(id+' '+at(c))
  }
  const pick=()=>cells[Math.floor(rng()*cells.length)]
  let n=0
  for(let i=0;i<200&&n<6;i++){
    const a=i<access.length?access[i]:pick(),b=i<spots.length?spots[i]:pick()
    const key=id+' '+[at(a),at(b)].sort().join(' ')
    if(a===b||pairs.has(key)||Math.hypot(a.x-b.x,a.y-b.y)<235)continue
    const walls=screens(s.solids,a,b)
    if(!walls.length&&i<65)continue
    const direct=W.route(a,b),back=W.route(b,a)
    assert.equal(!!s.trace(a,b,'move'),!!walls.length)
    assert.equal(!!s.trace(b,a,'move'),!!walls.length)
    assert.equal(direct?.length,back?.length)
    legal(s,direct,a,b);legal(s,back,b,a)
    if(walls.length)detours++
    const i1=Math.max(1,Math.floor(direct.length/2))
    const held=W.occupancy(s,[{...direct[i1-1],nextCell:direct[i1]}])
    assert(held.size===2)
    const longer=W.route(a,b,{occupied:held})
    if(longer){
      legal(s,longer,a,b,held)
      assert(longer.length>=direct.length)
      rerouted++
    }else blocked++
    const full=W.occupancy(s,[{...direct.at(-2),nextCell:b}])
    assert.equal(W.route(a,b,{occupied:full}),null)
    busy++
    pairs.add(key);n++
  }
  assert.equal(n,6,id)
  return {id,region:m.site||'wild',entries:access.length,features:spots.length,pairs:n}
}
import {thresholds} from './test_thresholds.mjs'
const survey=thresholds()
for(const m of newcomers){
  assert(m.spatial)
  const s=W.compile(m,reg)
  assert(s.start&&s.cells.length>1)
  const open=X.unlocked(m)
  const z=open===m?s:W.compile(open,reg)
  const result=walk(z)
  const doors=m.objects.filter(o=>o.door)
  Object.assign(result,{title:m.title,exits:m.exits.map(e=>e.to),locked:doors.filter(d=>d.door.locked).length,
    actors:m.actors.length,actions:m.objects.filter(o=>o.container||o.action).length,fromStart:s.cells.length,
    open:z.cells.length,islands:z.islands.length,roof:new Set(z.roofCells.values()).size})
  stages.push(result)
  survey.eaves(z)
  survey.shoot(z)
}
assert(pairs.size>=1000&&detours>600&&rerouted>0&&busy===rerouted+blocked)
console.log('PASS navigation, doors open',{pages:stages.length,pairs:pairs.size,approaches:addresses.size,detours,rerouted,blocked,steps})
const checks=survey.report()
const out=process.env.GATE_PROOF
if(out)writeFileSync(out+'/geometry.json',JSON.stringify(checks))
if(out)writeFileSync(out+'/corridors.json',JSON.stringify(stages,null,1))
