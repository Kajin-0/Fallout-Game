import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join} from 'node:path'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {compiler,compose,footprint} from './environment/compose.mjs'
import {groups,prepare} from './environment/library.mjs'
import {examples,example} from './environment/layouts.mjs'
import {palette} from './environment/soil.mjs'
import {adjustGround} from './environment/edit.mjs'
import {plan} from './environment/plan.mjs'
import {preview,density} from './environment/brushes.mjs'
import {selection,distance} from './environment/strokes.mjs'

const rect=(a,b,x,y)=>[[a,b],[x,b],[x,y],[a,y]]
const test={origin:[1,3],survey:{},terrain:{'-3,-1':1,'-1,-1':2,'0,1':3,'1,-1':4}}
assert.deepEqual([...selection(test,{tool:'fill',points:rect(-3,-2,0,2)})],['-3,-1','-1,-1'])
const bend=[[-3,-1],[-1,-1],[-1,1]]
assert.deepEqual([...selection(test,{tool:'path',points:bend,size:1})],['-3,-1','-1,-1','0,1'])
assert.equal(distance(bend,-1,0).d,0)
assert.equal(distance(bend,-3,-2).side,-1)
assert.throws(()=>selection(test,{tool:'path',points:[[0,0],[0,0]]}))
assert.throws(()=>preview(test,null,null,{}))
console.log('PASS signed native axes, joins, round ends, invalid scope')
if(process.argv[2]){
  const read=s=>JSON.parse(fs.readFileSync(join(process.argv[2],s+'.json')))
  const catalog=read('catalog')
  catalog.pieces.push(...read('survey/pieces'))
  const reg=W.prototypes(catalog)
  const sites=Object.fromEntries([...new Set([...groups.map(d=>d.site),...Object.values(examples).map(d=>d.source)])]
    .map(s=>[s,read('survey/sites/survey-'+s).maps[0]]))
  const make=compiler(reg,sites),times=[]
  let crossing=0,refused=0
  for(const [profile,d] of Object.entries(examples)){
    const root=example(reg,profile,sites[d.source]),m=root.maps[0]
    const [a,b,x,y]=d.bounds
    const points=rect(a+2,x+2,a+15,x+17),all=rect(a,x,b+1,y+1)
    const recipe={profile,seed:24},base=compose(m,reg,make,recipe).map
    function run(input,request){
      const prior=JSON.stringify(input),cfg={profile,size:4,seed:77,...request}
      const start=performance.now()
      const result=preview(input,reg,make,cfg)
      times.push(performance.now()-start)
      const {map,mask,changed,stats,ok}=result
      if(!ok){
        refused++
        assert.deepEqual(map,input)
      }
      assert.equal(JSON.stringify(input)===prior,true)
      const again=preview(input,reg,make,cfg)
      assert.equal(JSON.stringify(map)===JSON.stringify(again.map),true,'deterministic '+profile)
      const saved=X.encode({...root,maps:[map]},reg)
      assert.equal(X.encode(X.decode(saved,reg),reg)===saved,true)
      for(const k of changed)assert(mask.has(k))
      for(const [k,t] of Object.entries(input.terrain))if(!mask.has(k))assert.equal(map.terrain[k],t)
      for(const [one,two] of [[map,input],[input,map]]){
        const index=new Map(two.objects.map(o=>[o.id,o]))
        for(const o of one.objects)if(footprint(one,o).some(k=>!mask.has(k)))assert.deepEqual(index.get(o.id),o)
      }
      for(const g of input.landscape?.groups||[]){
        const keys=g.objects.flatMap(o=>footprint(input,o))
        if(!keys.some(k=>mask.has(k))||!keys.some(k=>!mask.has(k)))continue
        crossing++
        for(const k of keys)assert.equal(map.terrain[k],input.terrain[k])
        for(const o of g.objects)assert.deepEqual(map.objects.find(p=>p.id===o.id),input.objects.find(p=>p.id===o.id))
      }
      return result
    }
    const arc=[[a+4,x+7],[a+11,x+8],[a+8,x+16]]
    for(const tool of ['path','transition','fill','terrain']){
      const r=run(m,{tool,points:tool==='fill'?points:arc})
      assert(r.ok)
      const p=plan(m,reg,m.landscapeInput)
      for(const k of r.changed){
        const t=p.tiles.get(k)
        assert(t.paint&&t.cells.every(c=>!c.protected&&c.type==='play'))
      }
    }
    const at=[[a+7,x+8]],stamp={tool:'cluster',points:at}
    const cluster=run(m,stamp)
    assert(cluster.stats.groups&&density(cluster.map).size)
    const local={tool:'region',points}
    const manual=structuredClone(m),tile=m.landscapeInput.paint[30]
    manual.terrain[tile]=palette(reg)('edg4002')
    adjustGround(m,manual,reg)
    assert(manual.landscapeInput.lock.includes(tile))
    const lock=run(base,{...local,action:'lock'})
    assert(lock.ok)
    assert(!run(lock.map,stamp).ok)
    assert(!run(lock.map,{...local,action:'clear'}).ok)
    const editedCluster=structuredClone(cluster.map)
    const object=editedCluster.objects.find(o=>o.prefab)
    Object.assign(object,W.hex(editedCluster,...m.spawn))
    assert.throws(()=>adjustGround(cluster.map,editedCluster,reg),/Keep routes/)
    const unlocked=run(lock.map,{...local,action:'unlock'})
    assert.deepEqual(unlocked.map,base)
    const whole=compose(lock.map,reg,make,{...recipe,seed:9}).map
    for(const k of lock.mask)assert.equal(whole.terrain[k],base.terrain[k])
    for(const o of base.objects)if(lock.mask.has(W.address(base,o)))assert.deepEqual(whole.objects.find(t=>t.id===o.id),o)
    const regen={...local,action:'regenerate'}
    const fresh=run(base,regen)
    assert(fresh.ok)
    assert.deepEqual(run(fresh.map,regen).map,fresh.map)
    assert(run(base,{...local,action:'clear'}).ok)
    const edited=structuredClone(base)
    const [lost,split,shift]=edited.landscape.groups.map(g=>g.objects[0])
    edited.objects=edited.objects.filter(o=>o.id!==lost.id)
    delete edited.objects.find(o=>o.id===split.id).bundle
    const moved=edited.objects.find(o=>o.id===shift.id)
    moved.x+=84
    const k=Object.keys(edited.landscape.under)[0]
    edited.terrain[k]=palette(reg)(edited.terrain[k]===palette(reg)('edg4000')?'edg5000':'edg4000')
    const result=run(edited,{...regen,points:all}).map
    assert.equal(result.terrain[k],edited.terrain[k])
    for(const g of edited.landscape.groups.slice(0,3))for(const o of g.objects){
      assert.deepEqual(result.objects.find(p=>p.id===o.id),edited.objects.find(p=>p.id===o.id))
      assert.equal(result.terrain[W.address(edited,o)],edited.terrain[W.address(edited,o)])
    }
    assert.throws(()=>preview(m,reg,make,{...stamp,density:0}))
    assert.throws(()=>preview(m,reg,make,{...stamp,seed:-1}))
    assert.throws(()=>preview(m,reg,make,{...stamp,points:[[0,0]]}))
    console.log('PASS',profile,'round trips, protected channels, manual edits, same-seed repeat')
  }
  assert(crossing>0)
  assert.equal(refused,15,'five locked clears, five locked clusters, five unchanged repeats')
  times.sort((a,b)=>a-b)
  console.log({crossing,refused,trials:times.length,medianMS:times[Math.floor(times.length*.5)],p95MS:times[Math.floor(times.length*.95)]})

  // Give each group its own correct surface, wall or backing. This is a
  // positive support control, separate from arbitrary field hit rates.
  if(process.argv.includes('--beds')){
    let checks=0,placed=0
    for(const descriptor of groups){
      const group=descriptor.id
      const recipe=prepare(reg,group,sites[descriptor.site])
      for(const seed of [24,85,917]){
        const m=recipe.bed(seed),points=[W.tileAt(m,recipe.focus)]
        const cfg={tool:'cluster',points,group,seed,size:8,density:18}
        const r=preview(m,reg,make,cfg)
        assert(r.ok&&r.stats.groups,group+' '+seed)
        assert(r.map.landscape.groups.every(g=>g.design===group))
        assert.deepEqual(r.map,preview(m,reg,make,cfg).map)
        checks++
        placed+=r.stats.groups
      }
    }
    console.log('PASS practice beds',{checks,placed})
  }
}
