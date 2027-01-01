import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as X from '../../../mapper/project.mjs'
import * as W from '../../../mapper/world.mjs'
import {palette} from '../../../mapper/environment/soil.mjs'
import {hash} from '../stop.mjs'
import {registry} from './native.mjs'
import {trial,program,frame,bake,verify,draw} from './place.mjs'
import {revise} from './revision.mjs'

for(const place of trial.places){
  const geometry=new Set()
  for(const seed of trial.seeds){
    const a=program(place,seed)
    draw(place,seed,'unrelated')
    assert.deepEqual(a,program(place,seed))
    assert.equal(new Set(Object.values(a.streams)).size,Object.keys(a.streams).length)
    const normalize=([u,v])=>[u-a.x,v-a.y]
    geometry.add(hash(Object.values(a.lotsById).map(normalize)))
  }
  assert.equal(geometry.size,trial.seeds.length)
}
assert.throws(()=>program('live',1))
assert.throws(()=>program('hamlet',-1))
console.log('Independent streams and relative lot diversity')
if(!process.argv[2])process.exit(0)
const ctx=registry(process.argv[2]),{reg}=ctx
const pick=palette(reg)
for(const seed of trial.seeds)for(const place of trial.places){
  const r=program(place,seed),f=frame(ctx,r)
  const run=bake(ctx,r,f),{root,bytes}=run
  const report=verify(ctx,r,f,root)
  const audit=X.audit(root,reg)
  assert.deepEqual(audit.errors,[])
  if(process.argv[3]){
    const dir=join(process.argv[3],String(seed),place)
    for(const [file,data] of [['project',bytes],['prior',bake(ctx,r,f,true).bytes]]){
      assert.equal(hash(data),hash(readFileSync(join(dir,file+'.json'),'utf8')))
    }
  }else assert.equal(hash(bytes),hash(bake(ctx,r,frame(ctx,program(place,seed))).bytes))
  const map=root.maps[0],copy=structuredClone(root)
  // Exercise every member ID on an independent document. These diagnostic
  // edits are serialization checks, never used to qualify a walk.
  for(const [i,o] of copy.maps[0].objects.entries())o.label='Check '+i
  const edited=X.decode(X.encode(copy,reg),reg)
  assert.deepEqual(edited,copy)
  const line={place,seed,bytes:hash(bytes),objects:map.objects.length,parts:report.checks.parts,paths:report.paths,
    warnings:audit.warnings,editLabels:edited.maps[0].objects.length,doors:report.doors.length}
  if(seed===trial.seeds[0]){
    const replay=revise(ctx,r,root)
    assert(replay.ok,replay.reason)
    assert.equal(hash(replay.root),hash(root),'Repeat application')
    const m=structuredClone(root),a=m.maps[0]
    const group=a.landscape.groups.find(g=>g.objects.length>1)
    const [first,second]=group.objects
    const changed=a.objects.find(o=>o.id===first.id)
    changed.label='Retain this'
    a.objects=a.objects.filter(o=>o.id!==second.id)
    const tile=Object.keys(a.landscape.under).find(k=>!a.objects.some(o=>W.address(a,o)===k))
    const print=a.terrain[tile]===pick('edg5001')?pick('edg5000'):pick('edg5001')
    a.terrain[tile]=print
    const extra=Object.keys(a.landscape.under).find(k=>k!==tile)
    a.landscapeInput.brushLocks=[extra]
    const local=revise(ctx,r,m,seed+100,[[25,24],[58,24],[58,65],[25,65]])
    assert(local.ok,local.reason)
    assert(local.diff.length)
    const next=revise(ctx,r,m,seed+100)
    assert(next.ok,next.reason)
    const revised=next.root.maps[0]
    assert.deepEqual(revised.objects.find(o=>o.id===first.id),changed)
    assert(!revised.objects.some(o=>o.id===second.id))
    assert.equal(revised.terrain[tile],print)
    assert(revised.landscapeInput.lock.includes(tile))
    assert.equal(revised.terrain[extra],a.terrain[extra])
    const rejected=[]
    for(const damage of [
      m=>m.survey.pins.pop(),
      m=>m.objects.splice(m.objects.findIndex(o=>o.door),1),
      m=>m.landscapeInput.routes.pop(),
      m=>delete m.terrain[m.landscapeInput.lock[0]],
      m=>m.objects.find(o=>o.door).door.locked=true,
      m=>m.objects.push({...m.objects[0],id:'intruder',...W.hex(m,...m.spawn)})
    ]){
      const broken=structuredClone(root)
      damage(broken.maps[0])
      const out=revise(ctx,r,broken)
      assert(!out.ok)
      assert.equal(out.root,broken)
      rejected.push(out.reason.slice(0,80))
    }
    Object.assign(line,{local:local.diff.length,reapply:true,preserved:[first.id,second.id,tile],rejected})
  }
  console.log(JSON.stringify(line))
}
