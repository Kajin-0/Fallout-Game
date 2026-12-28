import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {balance} from './frontier/winter.mjs'
import {DAY} from './frontier/almanac.mjs'
import {verifyCourse} from './frontier/charter/proof.mjs'
function go(mode,freight='trappers'){
  const x=clerk(null,{stats:{intelligence:mode==='boots'?1:7}}),{r,s,t,k,f,v,click,at}=x
  t.modoc_seed_corn='split';t.modoc_freight=freight
  at('klamath','klamath')
  assert(!r.work.klamath)
  click('klamath-buck',mode==='boots'?'three sleeps':'three days')
  assert.equal(r.work.klamath,r.filed+3*DAY)
  assert(!x.line('peltry').choices.some(c=>c.apply?.minutes))
  if(mode==='boots'){
    click('bath-boots','buy out')
    click('slough-bridge','big boot')
    assert(s.bag.rubberBoots&&s.hp===48)
  }else if(mode==='handy'){
    click('bath-gear','take')
    click('slough-hand','steam')
  }else{
    click('peltry','kernels')
    click('k-owner','look at')
    assert(!x.line('stooks-lid').choices.some(c=>c.apply))
    click('k-stock','look at')
    click('stooks-lid','undo')
  }
  assert.equal(f['k-in'],{boots:'teeth',handy:'handy',family:'shaft'}[mode])
  return x
}
for(const order of ['fire','moved','lift'])for(const approach of ['boots','handy','family']){
  const {t,s,f,r,v,click,line}=go(approach)
  if(order!=='fire'){
    assert(!line('auger-watch').choices.some(c=>c.apply))
    click('auger-screw','lower')
    click('auger-watch','post')
    assert.equal(balance(t).spring,18)
    click('lookout','spring row')
    assert(balance(t).diverted&&balance(t).projected===80)
    assert(!line('lookout').choices.some(c=>c.apply))
  }
  if(order==='lift')click('fume-rope','haul')
  else click('fume-charge','primer','light')
  assert.equal(r.deadline,order==='lift'?60:64)
  assert.equal(t.trappers_returned,order==='lift'?2:0)
  assert.equal(!!t.klamath_grain_recovered,order!=='fire')
  assert(!line('fume-charge').choices.some(c=>c.apply))
  assert(!line('auger-screw').choices.some(c=>c.apply))
  assert(!f['k-trapped'])
  verifyCourse({state:s,road:r,field:{visit:v}})
}
const a=go('boots','cass')
a.click('auger-screw','lower')
a.click('auger-watch','post')
assert(!a.line('lookout').choices.some(c=>c.apply))
assert.equal(balance(a.t).spring,18)
console.log('PASS 3 ways to the lower spring × 3 orders. 3 days once. No grain after fire. No spring plus valley loads.')
