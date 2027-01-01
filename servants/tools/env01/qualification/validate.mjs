import {historical,closeout} from './seeds.mjs'
// Re-read the saved checks. An unmet style or speed target is a finding,
// never a reason to discard a trial or change its seed.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {briefs,load,seed,digest} from './field.mjs'
const [dir,mode]=process.argv.slice(2)
assert([undefined,'--paired','--closeout'].includes(mode))
const final=mode==='--closeout',paired=final||mode==='--paired'
const trials=paired?load(join(dir,final?'fresh.json':'holdout.json')):[]
if(paired){
  const extra=trials
  assert.equal(extra.length,56)
  for(const r of extra){
    assert(r.after.replay)
    for(const k of ['forbidden','graph','missing','unsupported','collision'])assert.deepEqual(r.after[k],[])
  }
}
const rows=load(join(dir,'measure.json')),logs=load(join(dir,'manifest.json'))
assert.equal(rows.length,8)
assert.equal(logs.length,8)
for(const [i,r] of rows.entries()){
  const m=logs[i],live=load(join(dir,'checks/live-'+r.name+'.json'))
  const clip=load(join(dir,'checks/'+r.name+'.json'))
  assert.equal(m.site,briefs[i][0])
  assert.equal(m.name,r.name)
  assert.equal(m.seed,seed)
  assert.equal(m.hashes[1],clip.reopened)
  assert(clip.returned)
  const path=m.path.slice(1).map(([i,j])=>[75+84*i+42*(j&1),32*j])
  assert.deepEqual(clip.legs.flatMap(k=>k.actual),path)
  assert.deepEqual(live.samples.map(s=>s.arm),i%2?[1,0,0,1]:[0,1,1,0])
  if(final){
    assert.deepEqual(live.samples.map(s=>s.runtime),live.samples.map(s=>s.arm?'candidate':'baseline'))
    assert.equal(m.hashes[0],m.hashes[1],'P30 is a qualification freeze')
    assert.deepEqual(r.before.values,r.after.values)
    assert.deepEqual(r.after.delta,r.before.delta)
    assert.deepEqual(r.after.pass,r.before.pass)
    assert.deepEqual(r.after.edits.failed,[])
    assert.equal(r.after.cut,0)
  }
  if(paired){
    assert.equal(live.loss,100*(1-live.arms[1].fps/live.arms[0].fps))
    const extra=trials.filter(x=>x.name===r.name)
    assert.deepEqual(extra.map(x=>x.seed),final?closeout:historical)
    assert(extra.every(x=>x.hashes[0]===m.hashes[0]&&x.core===r.core&&x.paint===r.paint))
    assert.deepEqual(r.hashes,m.hashes)
  }
  for(const j of [0,1]){
    const arm=j?r.after:r.before
    if(j||!paired)assert(arm.replay)
    if(final){
    assert.deepEqual(live.samples.map(s=>s.runtime),live.samples.map(s=>s.arm?'candidate':'baseline'))
    assert.equal(m.hashes[0],m.hashes[1],'P30 is a qualification freeze')
    assert.deepEqual(r.before.values,r.after.values)
    assert.deepEqual(r.after.delta,r.before.delta)
    assert.deepEqual(r.after.pass,r.before.pass)
    assert.deepEqual(r.after.edits.failed,[])
    assert.equal(r.after.cut,0)
  }
  if(paired){
      const file=r.name+(j?'-after':'-before')+'.json'
      assert.equal(digest(load(join(dir,'projects',file))),m.hashes[j])
    }
    const stats=m.stats[j]
    assert.equal(arm.parts,j||paired?stats.parts+(stats.field?.parts||0):stats.kept.length)
    for(const k of ['forbidden','graph','missing','unsupported','collision'])assert.deepEqual(arm[k],[])
    const tests=live.samples.filter(s=>s.arm===j)
    assert.equal(tests.length,2)
    for(const run of tests){
      assert.deepEqual(run.actual,path)
      assert.equal(run.sceneScale,clip.build.sceneScale)
      assert(run.intervals.length>0&&run.elapsed>0)
    }
    const hz=1000*tests.reduce((t,s)=>t+s.intervals.length,0)/tests.reduce((t,s)=>t+s.elapsed,0)
    assert.equal(live.arms[j].fps,hz)
  }
  assert.equal(r.after.parts+r.paint,r.after.edits.n)
  assert.deepEqual(r.after.edits.failed,[])
  console.log(r.name,r.after.pass,'FPS loss %',live.loss.toFixed(3),'pass',live.loss<=3)
}
