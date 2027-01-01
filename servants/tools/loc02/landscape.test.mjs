import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {specification} from '../../mapper/location-spec.mjs'
import {profiles} from '../../mapper/location-brief.mjs'
import {geology,field,rule} from '../../mapper/loc02/geography.mjs'
import {nativePatch,seams,verifySeams} from '../../mapper/loc02/ground.mjs'
import {corridor} from '../../mapper/loc02/approach.mjs'
import {context,streams} from './inputs.mjs'
import {landscape,scaffold} from './terrain.mjs'
import {generateLocation} from '../locations.mjs'

const spec={version:2,recipe:'landscape/terrain',profile:'rocky_valley',seed:271101}
test('v2 does not extend v1 implicitly',()=>{
  for(const patch of [{version:1},{profile:'constructor'},{seed:-1},{time:'afternoon'},
    {seed:1.8},{dressing:2**32},{seed:'17'},{path:'x'},{actors:[]},{exclude:[[2,0,40,3]]},
    {exclude:[[2,5,3,4]]},{recipe:'plan/A'}])assert.throws(()=>specification({...spec,...patch}))
  const a=specification(spec)
  assert.deepEqual(specification(a),a)
  assert.equal(a.time,'day')
  assert.equal(new Set(profiles.map(p=>p.id)).size,40)
  assert.equal(new Set(profiles.map(p=>p.family)).size,9)
  assert.equal(new Set(profiles.map(({id})=>{
    const p=rule(id)
    return JSON.stringify([p.shape,p.pad,p.cover])
  })).size,40)
})

test('the same drainage and grade on either side of a chunk cut',()=>{
  const a=streams(spec.seed),b=streams(spec.seed)
  a.get('decoration',9)
  assert.equal(a.get('road'),b.get('road'))
  assert.throws(()=>a.get('decoration',7))
  for(const {id} of profiles){
    const geo=geology(id,a)
    const west=field(geo,[41,39,50,52]),east=field(geology(id,b),[50,39,59,52])
    for(let j=39;j<=52;j++){
      const k='50,'+j
      assert.deepEqual(west.get(k),east.get(k))
    }
  }
})
test('held patch, grading costs, detour and diagonal corner exclusion',()=>{
  const region=new Map()
  for(let u=0;u<6;u++)for(let v=0;v<6;v++)region.set([u,v].join(),{k:[u,v].join(),u,v})
  const run=(a,b)=>corridor(region,region.get(a),region.get(b),
    {pass:g=>g&&!g.closed,weight:g=>g.v===2?1:1.5,bend:2})
  const raw=run('0,2','5,2')
  region.get('2,2').closed=true
  const alt=run('0,2','5,2')
  assert(alt.cost>raw.cost)
  assert(!alt.path.some(t=>t.closed))
  region.get('0,1').closed=region.get('1,0').closed=true
  assert.equal(run('0,0','5,5'),undefined)
  const bad=specification({...spec,exclude:[[0,9,39,10]]})
  assert.throws(()=>scaffold(bad,streams(bad.seed)),/No public approach/)
  const good=specification({...spec,exclude:[[0,9,25,10]]})
  const {roads}=scaffold(good,streams(good.seed))
  assert(roads.public.path.filter(([,v])=>v===42).every(([u])=>u>55))
})

test('isolated pure soil and clockwise pool corners',()=>{
  const m=new Map()
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)
    m.set([i,j].join(),{u:i,v:j,edge:i===1&&j===1?1:0,art:'edg5001'})
  verifySeams(seams(m))
  m.get('1,1').art='edg4000'
  assert.equal(seams(m).island,1)
  assert.equal(seams(m).conflicts,4)
  assert.throws(()=>verifySeams(seams(m)))
  const corners=[[0,0],[5,0],[5,4],[0,4]].map(([x,y])=>nativePatch({
    u:x,v:y,substrate:'toxic',print:[x,y,6,5]},rule('tailings'),1))
  assert.deepEqual(corners,['slime00','slime03','slime15','slime12'])
})
const kit=process.env.KIT
test('same preview, replay and floor with different dressing',{skip:!kit},()=>{
  const ctx=context(kit),a=generateLocation(spec,ctx),b=generateLocation({...spec,dressing:88},ctx)
  const root=JSON.parse(a.text),next=JSON.parse(b.text)
  assert.notEqual(a.sha256,b.sha256)
  assert.deepEqual(root.maps[0].terrain,next.maps[0].terrain)
  assert.deepEqual(a.manifest.roads,b.manifest.roads)
  assert.equal(a.manifest.fieldHash,b.manifest.fieldHash)
  assert.notEqual(a.manifest.seeds['terrain/decoration'],b.manifest.seeds['terrain/decoration'])
  const pond=landscape(ctx,{...spec,seed:271103,profile:'tailings'})
  assert(pond.manifest.pads.length)
  assert.equal(pond.report.errors.length,0)
  assert.deepEqual(landscape(ctx,spec),a)
  const c=generateLocation({...spec,time:'night'},ctx)
  assert.deepEqual(JSON.parse(c.text).maps,root.maps)
  assert.equal(JSON.parse(c.text).hero.hour,22)
})
test('headless publication cannot overwrite a study or emit an invalid brief',{skip:!kit},t=>{
  const tmp=mkdtempSync(join(tmpdir(),'location-field-'))
  t.after(()=>rmSync(tmp,{recursive:true,force:true}))
  const folder=join(tmp,'new')
  const command=entry=>spawnSync(process.execPath,
    [fileURLToPath(new URL('../locations.mjs',import.meta.url)),'author',folder],
    {input:JSON.stringify(entry),encoding:'utf8'})
  assert.notEqual(command({...spec,exclude:[[15,0,28,33],[0,12,39,23]]}).status,0)
  assert(!existsSync(folder))
  const x=command(spec)
  assert.equal(x.status,0,x.stderr)
  const file=join(folder,'project.json'),initial=readFileSync(file,'utf8')
  assert.equal(JSON.parse(x.stdout).sha256,generateLocation(spec).sha256)
  assert.notEqual(command({...spec,seed:24}).status,0)
  assert.equal(readFileSync(file,'utf8'),initial)
})
