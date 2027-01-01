// Public synthetic controls plus complete private replay when given a qualified library.
import {join} from 'node:path'
import assert from 'node:assert/strict'
import * as W from '../../mapper/world.mjs'
import * as X from '../../mapper/project.mjs'
import {hash} from '../gen01/stop.mjs'
import {cameraFence} from '../../mapper/survey/camera.mjs'
import {stops} from './stops.mjs'
import {pin} from './edges.mjs'
import {catalog,place,approved} from './cli.mjs'
import {context,pad,inspect} from './library.mjs'
import {read} from './scan.mjs'
import {planKey,reviews} from './digest.mjs'
const field={origin:[327,3589],hexY:0,roadGrids:1,survey:{pins:[]},terrain:{},streetBounds:[19,24,73,76]}
for(let i=7;i<=85;i++)for(let j=12;j<=88;j++)field.terrain[[i,j]]='test'
const before=hash(field)
const rim=stops(field,312,180)
assert.equal(hash(field),before)
assert.throws(()=>stops({...field,roadGrids:0},312,180))
assert.throws(()=>stops(field,9000,9000))
const guide={...field,survey:{pins:[],scroll:rim}}
assert.throws(()=>stops(guide,312,180))
const fence=cameraFence(guide),center=W.project(field,43,48)
assert.deepEqual(fence(center.x,center.y),center)
for(const u of [19,73])for(const v of [24,76]){
  const c=W.project(field,u+.5,v+.5)
  const q=fence(c.x,c.y)
  assert.notDeepEqual(q,c)
  for(const x of [-1835,1835])for(const y of [-507,507])
    assert(field.terrain[W.address(field,{x:q.x+x,y:q.y+y})])
}
assert.deepEqual(pin(field,6890),W.hex(field,103,92))
const r=new Map([['a',{layer:'walls'}],['b',{layer:'walls'}]])
const sig=(x,y,proto,door)=>planKey({objects:[{x,y,proto,door},{x:x+42,y:y+32,proto}]},r)
assert.equal(sig(0,0,'a'),sig(96,65,'b'))
assert.notEqual(sig(0,0,'a'),sig(0,0,'a',{}))
assert(!approved({key:'other',accepted:true}))
console.log('PASS camera ring, projection, detached guard, canonical wall plan, review gate')
if(!process.argv[2])process.exit()
const [kit,out,edge]=process.argv.slice(2),ctx=context(kit)
const forms=catalog(join(out,'manifest.json'))
assert.equal(forms.length,Object.values(reviews).filter(v=>v.review==='approved').length)
assert.equal(forms.filter(f=>f.old).length,19)
let edits=0
for(const d of forms){
  const {root,text,proof}=place(ctx,d)
  assert.equal(hash(text),d.sha)
  assert.deepEqual(proof,d.proof,'Saved proof drift')
  const m=root.maps[0],items=m.objects.filter(o=>o.fitting)
  if(items.length){
    const copy=structuredClone(root)
    for(const o of copy.maps[0].objects.filter(o=>o.fitting)){
      const c=W.hexAt(m,o)
      const h=d.proof.faces[editsInMap(o,items)]
      const p=W.hex(m,...h)
      o.fitting.override={faces:[[p.x-c.x,p.y-c.y]]}
      edits++
    }
    const changed=X.decode(X.encode(copy,ctx.reg),ctx.reg)
    inspect(changed.maps[0],ctx.reg)
    for(const o of changed.maps[0].objects)if(o.fitting)delete o.fitting.override
    assert.equal(hash(X.encode(changed,ctx.reg)),d.sha,'Reset drift')
  }
  console.log('PASS',d.key,d.proof.rooms,items.length)
}
function editsInMap(o,a){return a.findIndex(t=>o.id===t.id)}
const d=forms.find(d=>!d.old&&d.tier==='closed-fitted')
const m=pad(ctx,d),initial=hash(m)
assert.throws(()=>place(ctx,{...d,sha:'wrong'}))
assert.throws(()=>place(ctx,d,{...m,landscapeInput:{lock:['38,38']}}),/Protected/)
assert.throws(()=>place(ctx,d,m,[40,38,1]),/Translation/)
assert.throws(()=>place(ctx,d,m,[0,0]),/Protected/)
assert.throws(()=>place(ctx,d,{...m,actors:[{}]}),/Empty/)
const result=place(ctx,d,m,[39,40])
assert.equal(hash(m),initial)
assert.notEqual(hash(result.text),d.sha)
assert.equal(result.proof.rooms,d.proof.rooms)
if(edge){
  const records=read(join(edge,'edges.json'))
  const copies=Object.keys(records).filter(k=>k.startsWith('copy-'))
  assert.equal(copies.length,18)
  for(const k of copies){
    const x=records[k],source=records[k.slice(5)]
    for(const f of ['floor','walk','all','trigger','world','marginHits','arrivalGap'])
      assert.equal(x.summary[f],source.summary[f],f)
    assert(x.summary.stops>0&&x.summary.marginHits===x.summary.trigger)
    assert(x.rows.every(v=>v.visible&&!v.blank))
    const m=read(x.file).maps[x.index]
    delete m.survey.scroll
    assert.deepEqual(m,read(source.file).maps[x.index])
  }
}
console.log('PASS',forms.length,'replays',edits,'face overrides, recovery, translated placement and refusal checks')
