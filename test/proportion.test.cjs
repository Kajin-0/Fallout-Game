'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),crypto=require('node:crypto');
const metrics=require('../rig/measurements.json');
const anchors=require('../rig/anchors.json');
const prompts=require('../rig/prompts.json');
const read=rel=>fs.readFileSync(require.resolve('../'+rel));
const bearings=['ne','e','se','sw','w','nw'];
test('all 228 archived v7 exposures retain the same camera origin and the recorded final art',()=>{
  assert.equal(anchors.length,228);
  for(const m of anchors){
    assert.ok(Math.hypot(m.root[0]-224,m.root[1]-273)<.25);
    assert.equal(m.knees.length,2);
    assert.equal(m.treads.length,2);
  }
  assert.equal(Object.keys(prompts).length,12);
  assert.deepEqual(metrics.map(m=>m.d),bearings);
  for(const m of metrics){
    const data=read('rig/v7/courier-'+m.d+'.webp');
    assert.equal(crypto.createHash('sha256').update(data).digest('hex'),m.sha256,'Archived v7 sheet differs from rig/measurements.json');
    for(const plate of ['march','pivot']){
      const key=m.d+'-'+plate+'.png';
      assert.ok(prompts[key].length>100);
      for(const stage of ['guides','illustrations'])assert.ok(fs.statSync(require.resolve('../rig/'+stage+'/'+key)).size>10000);
    }
  }
});
test('v7 reference walking shoulder widths and waist heights hold across all six headings',()=>{
  // Approximate manual reference measurements, listed in the sprite guide.
  const reference=[.484,.326,.494,.487,.308,.475];
  for(const [i,view] of metrics.entries()){
    assert.equal(view.walk.length,8);
    assert.ok(Math.abs(view.medianUpper-reference[i])<=.012,view.d);
    const back=i===0||i===5,side=i===1||i===4;
    for(const p of view.walk){
      assert.ok(p.height>=205&&p.height<235,view.d);
      assert.ok(p.belt>=(back?.41:.375)&&p.belt<=(back?.46:side?.45:.43),view.d+' waist outside reference interval');
    }
  }
  assert.ok(Math.abs(metrics[2].idle.belt-.396)<.01);
  assert.ok(Math.abs(metrics[2].idle.upper-.487)<.01);
});

test('all six v7 punches return to their held guard and the crown stays steady during a stride',()=>{
  for(const view of metrics){
    assert.equal(view.guardMatches,2,view.d);
    const crown=view.walk.map(cell=>cell.crown);
    assert.ok(Math.max(...crown)-Math.min(...crown)<=5,view.d+' unexpected head bob');
  }
  const masters=require('../rig/masters/prompts.json');
  assert.deepEqual(masters.map(m=>m.key),['e','w','rear']);
  for(const m of masters){
    assert.ok(m.prompt.length>100);
    const source=read('rig/masters/'+m.key+'.png');
    assert.equal(source.readUInt32BE(16),1024);
    assert.equal(source.readUInt32BE(20),1536);
  }
});
