import assert from 'node:assert/strict'
import * as W from '../../mapper/world.mjs'
import * as B from '../../mapper/construction.mjs'
import * as A from '../../mapper/architecture.mjs'
import * as X from '../../mapper/project.mjs'
import {selection} from '../../mapper/environment/strokes.mjs'
import {palette} from '../../mapper/environment/soil.mjs'
import {name} from '../../mapper/environment/plan.mjs'
import {footprint} from '../../mapper/environment/compose.mjs'
import {access,brief,build,hash,ids,kit,program,propose,revise,scaffold,stream} from './stop.mjs'

for(const n of [-1,1.25,'1',NaN,2**32])assert.throws(()=>stream(n,'control','stock'))
assert.throws(()=>program(1,'other'))
assert.throws(()=>program(1,'amber',{architecture:3}))
for(const n of [brief.master,...brief.unseen]){
  const cards=ids.map(id=>program(n,id))
  assert.deepEqual(ids.slice().reverse().map(id=>program(n,id)).reverse(),cards)
  assert.equal(new Set(cards.map(r=>r.kind)).size,4)
  assert.equal(new Set(cards.map(r=>hash(r.streets))).size,4)
  assert.equal(new Set(cards.map(r=>hash([r.plot,r.bay]))).size,4)
}
console.log('PASS stream isolation and topology allocation')
if(!process.argv[2])process.exit(0)
const ctx=kit(process.argv[2]),{reg}=ctx,pick=palette(reg)
const controls={}
function refuse(label,f,pattern){
  try{f()}catch(e){
    assert.match(e.message,pattern)
    controls[label]=e.message.split('\n')[0]
    return
  }
  assert.fail('Accepted '+label)
}
const loose=W.blank(reg,2400,1450)
loose.spatial=1
loose.spawn=[4,18]
const layout=A.generate(reg,{purpose:'trade',seed:24})
const lot=B.instance(loose,reg,layout,W.project(loose,1,3))
const check=A.inspectBuilding(loose,reg,layout,lot)
assert(check.scene.start&&check.floor)
console.log('ARCH01 destination',Object.keys(check),lot.objects.length)
assert.notDeepEqual(W.axes(loose),W.axes(ctx.base.maps[0]))
const good=x=>{assert(x.ok,x.trace||x.reason);return x}
for(const id of ids){
  const r=program(brief.master,id)
  const x=good(propose(ctx,r,!!process.env.DEEP))
  const {root,frame,site}=x,m=root.maps[0],original=hash(root)
  assert.equal(hash(good(propose(ctx,r)).root),original)
  assert.equal(hash(good(revise(ctx,x,root)).root),original)
  const finish=good(revise(ctx,x,root,{finish:71}))
  assert(finish.diff.length>0&&finish.diff.every(([k])=>k.startsWith('service/tile/')))
  const eco=good(revise(ctx,x,root,{ecology:71}))
  assert.notEqual(hash(eco.root),original)
  assert.deepEqual(eco.r.streets,r.streets)
  const edited=X.decode(X.encode(root,reg),reg)
  const a=edited.maps[0],n=site.m.objects.length
  const part=a.objects[n]
  part.label='Retain this print'
  const erase=a.objects.splice(n+1,1)[0]
  const free=Object.keys(a.landscape.under).filter(k=>!a.objects.some(o=>W.address(a,o)===k))
  const [k,locked]=free
  a.terrain[k]=pick(name(reg,a.terrain[k])==='edg5001'?'edg5002':'edg5001')
  a.landscapeInput.brushLocks=[locked]
  const points=[[24,36],[54,36],[54,62],[24,62]]
  const local=good(revise(ctx,x,edited,{points,ecology:71}))
  const mask=selection(a,{tool:'region',points})
  for(const [addr,b,c] of local.diff){
    if(addr.includes('/tile/'))assert(mask.has(addr.split('/').at(-1)))
    if(addr.includes('/part/'))for(const o of [b,c])if(o)assert(footprint(a,o).every(k=>mask.has(k)))
  }
  const full=good(revise(ctx,x,edited,{ecology:71}))
  for(const y of [local,full]){
    const b=y.root.maps[0]
    assert.deepEqual(b.objects.find(o=>o.id===part.id),part)
    assert(!b.objects.some(o=>o.id===erase.id||o.x===erase.x&&o.y===erase.y))
    for(const addr of [k,locked])assert.equal(b.terrain[addr],a.terrain[addr])
  }
  for(const [label,mutate] of Object.entries({
    highway:t=>{t.terrain['42,50']=pick('edg5000')},
    portal:t=>{t.objects.find(o=>o.door).door.locked=true},
    orphan:t=>t.objects.shift(),
    actor:t=>t.actors.push({}),
    route:t=>t.landscapeInput.routes.pop(),
    campaign:t=>{t.district='live'}
  })){
    const bad=structuredClone(root)
    mutate(bad.maps[0])
    const digest=hash(bad),z=revise(ctx,x,bad)
    assert(!z.ok&&z.root===bad&&hash(bad)===digest,label)
    controls[label]=z.reason
  }
  // Cut through an actual multi-print assembly, retaining all its contacts.
  const group=m.landscape.groups.find(g=>new Set(g.objects.map(o=>W.address(m,o))).size>1)
  const [i,j]=W.tileAt(m,group.objects[0])
  const partial=revise(ctx,x,root,{ecology:71,points:[[i,j],[i+1,j],[i+1,j+1],[i,j+1]]})
  if(!partial.ok)assert.equal(partial.reason,'Empty or locked region')
  for(const o of group.objects)assert.deepEqual(partial.root.maps[0].objects.find(a=>a.id===o.id),o)
  const edge=revise(ctx,x,root,{points:[[41,48],[43,48],[43,51],[41,51]]})
  assert(!edge.ok&&edge.root===root)
  const bad=(what,change,pattern)=>{
    const draft=structuredClone(m)
    change(draft)
    refuse(what,()=>access(ctx,draft,frame,site,r),pattern)
  }
  bad('door blocked',t=>t.survey.pins.push(x.report.access.door),/isolated|receiver|connection/i)
  bad('blocked return',t=>t.survey.pins.push(x.report.access.visits.turn.pt),/endpoint/)
  bad('unreachable side',t=>{
    const o=t.objects.find(o=>o.id===site.stockId)
    for(const c of W.neighbors(t,W.hexAt(t,o)))t.survey.pins.push([c.col,c.row])
  },/face/)
  bad('missing wall contacts',t=>{t.survey.pins=[]},/bypass/)
  bad('locked',t=>{t.objects.find(o=>o.door).door.locked=true},/state/)
  const broken=structuredClone(frame)
  broken.m.terrain[frame.building[0]]=m.terrain['42,50']
  refuse('foundation',()=>build(ctx,r,broken),/foundation/)
  refuse('lattice',()=>build(ctx,r,{...frame,m:loose}),/lattice/)
  refuse('plot',()=>scaffold(ctx,{...r,plot:r.bay}),/Lot conflict/)
  const impossible=propose(ctx,{...r,streets:[[[42,57],[0,0]]]})
  assert(!impossible.ok&&impossible.root===ctx.base)
  assert.equal(hash(root),original)
  console.log('PASS',id,JSON.stringify({finish:finish.diff.length,eco:eco.diff.length,local:local.diff.length,edits:x.report.checks.edits}))
}
console.log('Refusals',controls)
