// Run against an installed private kit. Keep all survey pins out of source.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as W from './world.mjs'
import {fieldEdges,sections} from './borders.mjs'
import {loadCoasts,loadHighlands,sameStop} from './frontier/highlands.mjs'
import {loadDesert} from './frontier/desert.mjs'
import {loadRuins} from './frontier/ruins.mjs'
import {families,terrainFor,retireRange,roadCard} from './frontier/range.mjs'
import {approach,candidates,reserveApproach,separation} from './frontier/formations.mjs'
const read=file=>JSON.parse(readFileSync(process.argv[2]+'/'+file+'.json'))
const kit=read('catalog'),reg=W.prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})
const root={m01:1,charter:1,encounters:[]}
const p=W.hex({hexY:0},20,20),base={hexY:0}
const radii=new Set()
for(let roll=0;roll<5;roll++){
  const stream=[0,(roll+.25)/5,0,0]
  const next=candidates(base,'surrounding',p,p,6,()=>stream.shift())
  radii.add(separation(p,next()))
}
assert.deepEqual([...radii],[4,5,6,7,8])
assert.equal(separation(p,candidates(base,'surrounding',p,p,13,()=>0)(4)),4)
assert.equal(separation(p,candidates(base,'surrounding',p,p,1,()=>0)()),0)
assert.equal(separation(p,candidates(base,'surrounding',p,p,10,()=>.999)(4)),6)
const casts=families.flatMap(f=>f.variants)
const roles=new Set(),seats=new Set()
let counts=0,links=0,repair=0,clear=0,covered=0,enemy=0
function verify(id,side){
  const m=terrainFor(id,reg,root)
  W.validate(m,reg)
  const s=W.compilePlay(m,reg),gates=sections(s,fieldEdges(root,m))
  if(!m.perimeter){
    const old=terrainFor(id.split('-z')[0],reg,root)
    assert.deepEqual(gates.map(e=>e.hexes),sections(W.compilePlay(old,reg),fieldEdges(root,old)).map(e=>e.hexes),id)
  }
  const player=m.perimeter?s.start:s.byHex.get(m.trailEnds[+side].join(','))
  const exits=new Set(gates.flatMap(g=>g.tiles))
  const taken=new Set(m.actors.map(a=>s.at(a)))
  assert.equal(taken.size,m.actors.length)
  const reached=new Set([player])
  for(const c of reached)for(const q of c.near)if(!taken.has(q)&&!exits.has(q))reached.add(q)
  assert(gates.some(e=>e.trail&&e.tiles.some(t=>t.near.some(q=>reached.has(q)))),id)
  for(const a of m.actors){
    const c=s.at(a)
    assert(a.ai==='hostile'&&!a.opposed&&separation(c,player)>=2,id)
    assert(!exits.has(c)&&c.near.some(q=>reached.has(q)),id)
    assert(!m.landings?.some(x=>String(x)===[c.col,c.row].join(',')))
    if(s.trace(player,c,'sight'))covered++
    else clear++
    enemy++
  }
  for(const door of m.exits||[])if(door.to?.startsWith('trail-range-')){
    const cave=terrainFor(door.to,reg,root)
    assert(sameStop(cave.id,id))
    assert(!cave.actors.length&&cave.exits.some(e=>e.to===id))
    links++
  }
  const v={regions:{[id]:{}},deaths:{[m.actors[0].id]:true},seen:{}}
  retireRange(v,{},null)
  assert.deepEqual(v,{regions:{},deaths:{},seen:{}})
  roles.add(m.formation.kind);repair+=m.formation.repairs;counts++
  return m
}
for(const [prefix,n,load,family,variant]of [
  ['d',12,loadDesert,'rush',2],['r',8,loadRuins,'pincer',1],
  ['u',12,loadHighlands,'cordon',0],['s',12,loadCoasts,'patrol',0]]){
  await load(root,k=>read('survey/sites/survey-'+k))
  for(let i=1;i<=n;i++)for(const east of [true,false]){
    const bare='trail-range-'+prefix+i+(east?'e':'w')+('us'.includes(prefix)?0:'')+'-'+family+'-'+variant
    const t={stamp:i+'/leg/1',east,family}
    reserveApproach(t,{profile:{perception:5}})
    const m=verify(approach({map:bare},t).map,east)
    seats.add(m.survey.source)
  }
}
assert.equal(seats.size,44)
assert.equal(counts,88)
assert(links&&covered&&clear)
for(const c of casts)for(const east of [false,true]){
  const t={id:c.id,family:c.family,variant:c.variant,stamp:'9/leg/1',reason:false,east}
  assert.equal(roadCard(root,t).map,c.map)
  reserveApproach(t,{profile:{perception:6},perks:['cautiousNature']})
  if(t.approach===undefined){assert.equal(roadCard(root,t).map,c.map);continue}
  assert(!roadCard(root,{...t,approach:14}))
  const a=roadCard(root,t),m=verify(a.map,east)
  if(t.approach)for(let pe of [1,5,13])for(let ray=0;ray<6;ray++)
    verify(c.map+'-z'+(east?'e':'w')+pe+'t'+ray,east)
  assert.deepEqual(m.actors,terrainFor(a.map,reg,root).actors)
  assert.deepEqual(m.actors.map(x=>x.name),c.cast.map(([x])=>x.name))
}
assert.equal(roles.size,6)
console.log({roles,counts,links,repair,clear,covered,enemy})
