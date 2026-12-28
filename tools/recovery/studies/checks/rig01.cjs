'use strict';
// CPU-only regression checks. These run without fitting dependencies or renders.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const A=require('../rig/rig01/motion.js');
const {trace}=require('../rig/rig01/timing.cjs');
const {tests}=require('../rig/rig01/measure.cjs');
const data={v9:require('../rig/rig01/v9-soles.json')};
const annotations=require('../rig/rig01/walk-annotations.json');
const close=(a,b,eps=.0001)=>assert.ok(A.norm(A.sub(a,b))<eps,JSON.stringify({a,b}));
const each=fn=>{for(let d=0;d<6;d++)for(const h of [96,148,214])fn(d,h,A.profile(data,d))};
test('Rig 01 uses the shipped ground vectors and clock for each bearing',()=>{
  each((d,h)=>{
    for(let i=0;i<=3;i++)close(A.clock(i*320,d).p,A.mul(A.vectors[d],i));
    const goal=A.add(A.mul(A.vectors[d],3),A.vectors[A.turns[d]]);
    for(const t of [1280,1520,1919]) {
      const c=A.clock(t,d);assert.equal(c.pose,0);assert.equal(c.d,A.turns[d]);close(c.p,goal);
    }
    assert.equal(A.clock(1520,d).combat,true);
  });
});
test('Rig 01 clips expose eight distinct timings, no guard and no phase reset on turn',()=>{
  for(let d=0;d<6;d++){
    for(let n=0;n<16;n++){
      const c=A.clock(n*80,d);assert.equal(c.pose,n%8+1);
      assert.equal(c.foot,['L','L','R','R','R','R','L','L'][n%8]);
      assert.equal(c.d,n<12?d:A.turns[d]);
      assert.equal(A.clock(n*80,d,'idle').pose,0);
    }
  }
});
test('Rig 01 original walk coordinates and confidence survive all bearings',()=>{
  each((d,h,row)=>{
    const list=annotations[A.directions[d]];
    assert.equal(list.length,8);
    assert.ok(list.every(f=>f.length===annotations.keys.length));
    for(let i=0;i<8;i++){
      const p=row[i+1].soles[A.foot(i)];
      for(const pos of [p.heel,p.toe])assert.ok(pos[0]>0&&pos[0]<320&&pos[1]>0&&pos[1]<272);
      assert.ok(p.confidence>0&&p.confidence<=1);
    }
  });
});
test('Rig 01 presentation is a pure read and limits the visual discrepancy',()=>{
  each((d,h,row)=>{
    for(let ms=0;ms<=1280;ms+=5){
      const c=A.clock(ms,d);const saved=JSON.stringify(c);
      const r=A.profile(data,c.d);
      assert.ok(A.norm(A.sub(c.p,A.visual(c,r,h,'bounded')))<=1.000001);
      assert.equal(JSON.stringify(c),saved);
    }
  });
});
test('Rig 01 never walks backwards into a turn or stop',()=>{
  each((d,h)=>{
    const rows=A.directions.map((_,r)=>A.profile(data,r));
    for(const method of ['lock','bounded']){
      let prev=[0,0];
      for(let t=1;t<=1280;t++){
        const c=A.clock(t,d),u=A.visual(c,rows[c.d],h,method);
        const w=A.vectors[A.clock(t-1,d).d],delta=A.sub(u,prev);
        assert.ok(delta[0]*w[0]+delta[1]*w[1]>=-1e-7);
        prev=u;
      }
    }
  });
});
test('Rig 01 unexpected hostile stop carries residual to neutral exactly once',()=>{
  each((d,h,row)=>{
    for(const method of ['lock','bounded']){
      const pos=t=>A.visual(A.clock(t,d,'interrupt'),row,h,method);
      close(pos(320-1e-6),pos(320));close(pos(400),A.vectors[d]);
      for(let i=320;i<401;i++){
        const state=A.clock(i,d,'interrupt');
        assert.ok(state.combat&&!state.running&&state.pose===0&&state.d===d);
        assert.ok(A.norm(A.sub(pos(i),state.p))>=A.norm(A.sub(pos(i+1),state.p))-1e-7);
      }
    }
  });
});
test('Rig 01 holds and boundary jumps include transfer, seam, turn and stop',()=>{
  each((d,h)=>{
    const a=tests(data,d,h,'v9','v9');
    assert.equal(a.holds.length,16);assert.equal(a.edges.length,16);
    assert.deepEqual(a.edges.filter(e=>['seam','turn','stop'].includes(e.transition)).map(e=>e.n),[7,11,15]);
    const b=tests(data,d,h,'v9','lock','straight');
    assert.ok(b.held.peak<1e-6);assert.ok(b.boundary.peak>0);
    assert.ok(tests(data,d,h,'v9','bounded').rootJump.peak<2.001);
  });
});
for(const [rate,ms] of [['30',1000/30],['60',1000/60],['120',1000/120],['slow',[16,33,127,16,55,99,17,48]]]){
  test('Rig 01 real yard at '+rate+' Hz preserves AP, travel, alternating boot mappings and neutral',()=>{
    for(let d=0;d<6;d++){
      const t=trace(d,ms,148,true);
      assert.equal(t.charged,4);
      assert.deepEqual(t.mapped,['stepAlt','step','stepAlt','step']);
      assert.deepEqual(t.playback.map(p=>p.heading),[A.directions[d],A.directions[A.turns[d]]]);
    }
  });
}
