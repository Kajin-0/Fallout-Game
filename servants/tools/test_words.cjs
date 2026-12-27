'use strict'
const {fixture,life}=require('./life_fixture.cjs')
const {cases,rows}=require('./short_cases.cjs')
const assert=require('node:assert/strict')
const seen=new Set(),cast=new Set(),answers=new Set()
for(const {id,who,zone,s,bag,acts,steps} of cases()){
  let t=fixture({stats:{intelligence:1},zone})
  Object.assign(t.s,s);Object.assign(t.c.d,acts);Object.assign(t.p.bag,bag)
  for(const [k,words] of steps){
    assert(t.can(k),'blocked '+k)
    const standard=fixture({raw:t.p,stats:{intelligence:4},zone})
    assert(!standard.can(k),'unrestricted '+k)
    assert.equal(life.rows.get(k).ask,words)
    t=fixture({raw:JSON.parse(JSON.stringify(t.p)),stats:{intelligence:1},zone})
    assert(t.can(k),'lost at reload '+k)
    const r=t.choose(k);assert(r.success&&r.line.length>=9,k)
    seen.add(k);cast.add(who);answers.add(r.line)
    assert.equal(t.choose(k),null,k)
  }
  const available=t.engine.offers(who).filter(r=>r.thread===steps[0][0])
  assert.equal(available.length,0,'open fork '+id)
}
assert.equal(seen.size,rows.length)
assert.equal(answers.size,seen.size)
assert(seen.size>=100 && cast.size>=25)
console.log('PASS',seen.size,'individual replies,',cast.size,'speakers,',cases().length,'paths. Each response restored and rechecked at IN 1 vs 4.')
for(const [into,comesOut] of [
  [['keyTwice','myHands','twoHandles'],'conduitOpened'],
  [['ring','hideEyes','blink','darkHand','longTooth'],'manifoldStatus'],
  [['mouse','mouseTrack','wetPrint'],'sealDelivered'],
  [['ninety','redHand','hotPalm'],'returnGauge'],
  [['sickBox','wrapBox','carryCold'],'chemDilemma'],
  [['bean','plantNow','numberBeds','dummy','double'],'joraFreed']
]){
  const t=fixture({stats:{intelligence:1}})
  into.forEach(k=>assert(t.choose(k)?.success,k))
  assert(t.s[comesOut])
}
console.log('PASS six routes from a sign or misunderstanding through to physical consequences')
