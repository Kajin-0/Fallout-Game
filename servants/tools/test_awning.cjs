'use strict';
const assert=require('node:assert/strict');
const {fixture}=require('./life_fixture.cjs');
function morning(stats={},skills={},dead=[]) {
  const t=fixture({stats,skills,dead});
  t.s.metToma=true;t.p.bag.shot=1;
  return t;
}
for(const [route,stats,skills,cost,time,stims] of [
  ['injection',{}, {},0,0,0],['binding',{}, {doctor:30},0,0,1],
  ['laundry',{}, {},6,15,1],['shoulder',{strength:7},{},0,25,1],
  ['whistle',{intelligence:1},{},0,10,1]
]){
  const t=morning(stats,skills);
  const {caps,clockMin}=t.p;
  assert.ok(t.choose(route)?.success,route);
  assert.deepEqual([t.p.caps,t.p.clockMin,t.p.bag.shot||0,t.s.tomaSaved,t.p.xpEarned],[caps-cost,clockMin+time,stims,true,75]);
  assert.equal(t.engine.offers('dose').length,0);
  const re=fixture({raw:JSON.parse(JSON.stringify(t.p)),stats,skills});
  assert.equal(re.c.q.awning,route);
  assert.equal(re.choose(route),null);
  assert.equal(re.p.xpEarned,75);
}
const plain=morning();
assert(!plain.can('shoulder')&&!plain.can('whistle')&&!plain.can('binding'));
assert(morning({},{firstAid:35}).can('binding'));
assert(!morning({},{firstAid:34,doctor:29}).can('binding'));
assert(!morning({intelligence:1},{},['cook']).can('whistle'));
assert(!morning({},{},['barracksServant']).can('laundry'));
plain.p.caps=5;assert(!plain.can('laundry'));
plain.s.day=2;assert.equal(plain.engine.offers('dose').length,0);
console.log('PASS five rescue routes, price and treatment gates, dead helpers, deadline, restore and award lock');
