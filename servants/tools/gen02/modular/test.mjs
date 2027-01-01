import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import * as W from '../../../mapper/world.mjs'
import * as P from '../../../mapper/project.mjs'
import {hash} from '../../gen01/stop.mjs'
import {inspect,pad} from '../library.mjs'
import {measure,held} from './native.mjs'
import {shell,studies} from './courses.mjs'
import {draw,build,verify} from './build.mjs'
import {street} from './lots.mjs'
import {exportStudy} from './cli.mjs'

const keys=new Set()
for(const b of studies)for(const s of [271501,271502]){
  const d=draw(b,s)
  assert.deepEqual(d,draw(b,s))
  const key=JSON.stringify(d.bays.map(a=>[a.w,a.d]))
  assert(!keys.has(key))
  keys.add(key)
  for(const [k,a] of d.bays.entries()){
    assert(a.w>=4&&a.d>=4&&a.gate%2===1)
    assert(a.gate>=3&&a.gate<=2*(k?a.d:a.w)-3)
    if(k)assert(d.bays[k-1].d>=a.d&&a.a===d.bays[k-1].a+d.bays[k-1].w)
  }
}
for(const s of [1.1,-2,NaN,Infinity])assert.throws(()=>draw('home',s))
assert.throws(()=>draw('barn',1))
console.log('PASS 8 distinct structural draws, phases, bad briefs and seeds')
const [kit,file]=process.argv.slice(2)
if(!kit)process.exit()
const lib=measure(kit,file),{ctx}=lib,{reg}=ctx
assert.equal(lib.samples.length,79)
assert(!lib.samples.some(s=>held.has(s.ref.split('.')[0])))
const plans=new Set(),shapes=new Set()
let edits=0,doors=0,rooms=0
for(const brief of studies)for(const seed of [271501,271502]){
  const d=draw(brief,seed),input=pad(ctx,d),before=hash(input)
  const result=build(lib,d,input),{root,text,metrics}=result
  const replay=build(lib,d,input)
  assert.equal(hash(text),hash(replay.text))
  assert.deepEqual(metrics,replay.metrics)
  const {plan,shape,proof}=metrics,m=root.maps[0]
  plans.add(plan)
  shapes.add(shape)
  rooms+=proof.rooms
  doors+=proof.links.length
  assert(!proof.shared.length&&!proof.links.find(l=>l.exterior).overhead)
  assert.equal(m.objects.filter(o=>reg.get(o.proto).layer==='roof').length,d.bays.reduce((n,a)=>n+a.w*a.d,0))
  assert.equal(hash(input),before)
  const draft=structuredClone(root)
  for(const [i,o] of draft.maps[0].objects.filter(o=>o.fitting).entries()){
    const c=W.hex(m,...proof.faces[i])
    o.fitting.override={faces:[[c.x-o.x,c.y-o.y]]}
    edits++
  }
  const edited=P.decode(P.encode(draft,reg),reg)
  inspect(edited.maps[0],reg)
  for(const o of edited.maps[0].objects)if(o.fitting)delete o.fitting.override
  assert.equal(hash(P.encode(edited,reg)),hash(text),'Reset drift')
  const breached=structuredClone(m)
  breached.objects=breached.objects.filter(o=>!o.id.startsWith('unit-jds'))
  assert.throws(()=>verify(breached,reg,d))
  for(const damage of [
    m=>m.survey.pins.pop(),
    m=>m.objects.find(o=>o.id.startsWith('unit-cap')).x+=84,
    m=>m.objects.find(o=>o.door).y+=32
  ]){
    const broken=structuredClone(m)
    damage(broken)
    assert.throws(()=>verify(broken,reg,d))
  }
  assert.throws(()=>shell(lib,input,{...d,rotation:1}))
  assert.throws(()=>shell(lib,input,{...d,scale:.9}))
  assert.throws(()=>shell(lib,input,d,[38.5,38]))
  assert.throws(()=>shell(lib,m,d))
  const missing=structuredClone(input)
  delete missing.terrain['39,39']
  assert.throws(()=>shell(lib,missing,d),/substrate/)
  const lock=structuredClone(input)
  lock.landscapeInput.lock=['38,38']
  const frozen=hash(lock)
  assert.throws(()=>build(lib,d,lock),/substrate/)
  assert.equal(hash(lock),frozen)
  assert.equal(hash(input),before)
}
assert.equal(plans.size,8)
assert.equal(shapes.size,8)
console.log('PASS 8 replays',rooms,'rooms',doors,'leaves',edits,'fitting edits, reset, guards, breaches')
const home=draw('home',271501),shop=draw('shop',271502)
const input=pad(ctx,{width:42,height:24,ref:'block'}),before=hash(input)
const a={d:home,origin:[38,38]},b={d:shop,origin:[38+home.width+3,38]}
const pair=street(lib,input,[a,b])
assert.equal(P.decode(pair,reg).maps.length,1)
assert.throws(()=>street(lib,input,[a,{...b,origin:[38+home.width+2,38]}]),/Intersecting/)
assert.equal(hash(input),before)
const t=mkdtempSync(join(tmpdir(),'gen02-'))
try{
  const out=join(t,'study'),result=build(lib,shop)
  exportStudy(out,result)
  assert.throws(()=>exportStudy(out,result),/EEXIST/)
  assert.equal(hash(readFileSync(join(out,'project.json'),'utf8')),hash(result.text))
}finally{rmSync(t,{recursive:true})}
console.log('PASS adjoining lots, overlap refusal, atomic input and export protection')
