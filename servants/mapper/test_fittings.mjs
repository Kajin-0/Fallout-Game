import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as W from './world.mjs'
import * as B from './construction.mjs'
import {compose} from './frontier/world.mjs'
import {priority,weights} from './priority.mjs'
import {extended} from './fit-out.mjs'
import {crossesOpening} from './spatial.mjs'
const read=path=>JSON.parse(readFileSync(path,'utf8'))
const catalog=read(process.argv[2]+'/catalog.json')
const reg=W.prototypes(catalog)
const candidates=catalog.pieces.filter(p=>!p.legacyIssue)
assert(candidates.length>=1200)
const all=candidates.filter(p=>p.bank==='F04')
let turned=0,walls=0,doors=0
const blank=()=>({...W.blank(reg),spawn:[3,12],spatial:1})
for(const p of all){
  const o={id:'piece',proto:p.id,x:800,y:512}
  const d=W.describe(o,reg)
  assert(Object.values(d.rect).every(Number.isFinite))
  assert.equal(p.approved,false)
  if(p.views){
    const next=W.turn(o,reg)
    assert.notEqual(next.proto,o.proto)
    assert.deepEqual(W.turn(next,reg),o)
    turned++
  }
  if(p.layer!=='walls')continue
  const m=blank()
  m.objects=[o]
  const s=W.compile(m,reg)
  const [a,b]=p.opening||[0,1]
  const ray=(s,u,channel='move')=>{
    const x=o.x+d.dx*u,y=o.y+d.dy*u
    return W.ray(s,channel,{x,y:y-45},{x,y:y+45})?.id
  }
  if(!p.opening){
    for(const u of [.19,.5,.81])assert.equal(ray(s,u),'piece',p.id)
    walls++
    continue
  }
  for(const f of ['move','shot','sight']){
    assert.equal(ray(s,a/2,f),'piece')
    assert.equal(ray(s,(a+b)/2,f),undefined)
    assert.equal(ray(s,(1+b)/2,f),'piece')
  }
  const inside=s.cells.filter(c=>c.near.some(n=>crossesOpening(d,c,n)))
  assert(inside.length>=2,'No legal walking edge across '+p.id)
  o.door={open:false,locked:true}
  const shut=W.compile(m,reg)
  assert(!shut.cells.some(c=>c.near.some(n=>crossesOpening(d,c,n))))
  for(const f of ['move','shot','sight'])assert.equal(ray(shut,(a+b)/2,f),'piece')
  doors++
}
assert(doors>=4&&walls>=120&&turned>=40)
console.log('PASS registered art, alternating views, solid seams and real open / closed cells',{added:all.length,turned,walls,doors})
const clinic=extended(reg).find(s=>s.id==='traveller')
const m=blank()
B.instance(m,reg,clinic,W.project(m,0,0))
const s=W.compile(m,reg)
assert.equal(s.groundObjects.find(e=>e.p.id==='still-and-coil').support.p.id,'round-corner-table')
console.log('PASS lifted lab fittings stay on their work surface')
const raw=read(new URL('./dry-wells.json',import.meta.url)),root=compose(raw,reg)
for(const m of root.maps)for(const o of m.objects)assert(!reg.get(o.proto).legacyIssue,m.id+' / '+o.id)
const tally=priority(root,reg)
const uses=root.maps.reduce((n,m)=>n+Object.keys(m.terrain).length+m.objects.length+m.objects.filter(o=>o.door).length,0)
const alternate=new Map()
for(const m of root.maps)for(const r of m.variations||[])
  for(const id of Object.values(r.tiles))alternate.set(id,(alternate.get(id)||0)+1)
for(const p of tally)assert.equal(p.alternateTiles,alternate.get(p.id)||0)
assert.equal(tally.reduce((n,p)=>n+p.uses-p.alternateTiles,0),uses)
assert.equal(tally.reduce((n,p)=>n+p.uses,0),uses+[...alternate.values()].reduce((n,v)=>n+v,0))
assert.equal(alternate.get('green'),6)
assert(tally.length>100)
assert.deepEqual(tally,priority(root,reg))
for(const row of tally){
  let score=0
  for(const [input,fraction] of Object.entries(weights)){
    assert(row[input]>=0&&row[input]<=1)
    score+=row[input]*fraction
  }
  assert(Math.abs(score-row.score)<.000011)
}
const {id}=tally[0]
assert.throws(()=>priority(root,reg,{[id]:12}))
assert.equal(priority(root,reg,{[id]:0}).find(p=>p.id===id).defects,0)
console.log('PASS normalized design priorities and explicit observations',{uses,types:tally.length})
