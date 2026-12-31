// Re-read the saved checks. An unmet style or speed target is a finding,
// never a reason to discard a trial or change its seed.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {briefs,load,seed} from './field.mjs'
const [dir]=process.argv.slice(2)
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
  assert.equal(live.samples.length,4)
  for(const j of [0,1]){
    const arm=j?r.after:r.before
    assert(arm.replay)
    assert.equal(arm.parts,j?m.stats[1].parts+(m.stats[1].field?.parts||0):m.stats[0].kept.length)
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
