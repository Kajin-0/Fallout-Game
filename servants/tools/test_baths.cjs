'use strict';
const assert=require('node:assert/strict');
const {fixture}=require('./life_fixture.cjs');
for (const [out,actions] of Object.entries({
  winter:['bedTerms','winter'], rent:['bedTerms','rent'], press:['bedTerms','press'],
  wringer:['wringer'], morgue:['foot','morgue'], hem:['pinch','bedded','hem'],
  peg:['pinch','bedded'],outside:[],lost:[]
})) {
  const dead=[];
  const t=fixture({stats:{perception:7,charisma:7,strength:8},dead});
  for (const a of ['pillow',...actions]) {
    assert(t.choose(a)?.success,a);
    assert(!t.can(a),a);
  }
  if (out==='lost') dead.push('stServant2');
  t.p.clockMin=2640;t.engine.event('clock',20);
  const stamp=JSON.stringify(t.p);
  const re=fixture({raw:JSON.parse(stamp)});
  re.engine.event('arrival');
  assert.equal(re.c.q.bed,out);
  assert.equal(JSON.stringify(re.p),stamp);
  assert.equal(re.p.xpEarned,['lost','outside'].includes(out)?0:out==='peg'?35:60);
  assert(!re.can('winter')&&!re.can('wringer')&&!re.can('hem')&&!re.can('morgue'));
}
const failed=fixture({roll:100});
failed.choose('pillow');
assert(!failed.choose('pinch').success && !failed.can('pinch') && !failed.can('bedded'));
assert(failed.can('wringer'));
assert.equal(failed.s.heat,2);
for (const [out,actions] of Object.entries({
  light:['touchBell','chalkFlag','light'], tether:['testPipe','tether'], spite:['spite'],
  duty:['watchRags','duty'], late:[]
})) {
  const stats={intelligence:1};
  const t=fixture({stats});
  assert(t.choose('countKnuckles').success);
  stats.intelligence=6;
  for(const a of actions) assert(t.choose(a)?.success,a);
  t.p.clockMin=2900;t.engine.event('read');
  assert.equal(t.c.q.signs,out);assert(!t.can('countKnuckles'));
  assert(!t.can('spite')&&!t.can('light')&&!t.can('tether'));
}
assert(!fixture().can('countKnuckles'));
console.log('PASS 9 bed outcomes, theft failure, 5 lift endings, no duplication, higher IN can complete an accepted promise');
