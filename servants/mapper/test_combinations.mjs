// B46. Cross actual dialogue choices on one ledger. Walking, survey
// prerequisites for the main road and the intervening fares are outside
// this fixture. Each of the three optional jobs charges its own 3 days.
import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {DAY,checkCalendar} from './frontier/almanac.mjs'
import {verifyCourse} from './frontier/charter/proof.mjs'

const record=({v,r,s})=>JSON.parse(JSON.stringify({state:s,road:r,field:{visit:v}}))
function check(x){
  const file=record(x)
  checkCalendar(file.road,file.state)
  verifyCourse(file)
  return file
}

function granary(x,way,load){
  const {click,at,t}=x
  at('klamath','klamath')
  click('klamath-buck','three days')
  if(way==='shaft'){
    click('peltry','kernels')
    click('k-owner','look at')
    click('k-stock','look at')
    click('stooks-lid','undo')
  }else{
    click('bath-gear','take')
    click('slough-hand','steam')
  }
  if(load!=='fire'){
    click('auger-screw','lower')
    click('auger-watch','post')
  }
  if(load==='rescue')click('fume-rope','haul')
  else click('fume-charge','primer','light')
  assert.equal(t.trappers_returned,load==='rescue'?2:0)
  assert.equal(!!t.klamath_grain_recovered,load!=='fire')
  check(x)
}

function stockade(x,way,free,wire){
  const {click,at,t}=x
  at('den','den')
  click('dray','three days')
  if(way==='hoist'){
    click('wharf-call','buy a hoist')
    click('pulley-crane','fit')
  }else if(way==='flash')click('pulley-hand','flash')
  else if(way==='bottle'){
    click('chips-nail','take')
    click('docket-case','sleepy')
    assert(!x.line('cages-note').choices.some(c=>c.apply?.set?.['den-sale']))
  }else{
    click('docket-press','payroll')
    click('butch-hand','last job')
  }
  if(free)click('cages-cask','let them')
  else click('cages-note','hand the drivers')
  if(wire)click('docket-screen','splice')
  assert.equal(!!t.den_wire_cut,wire)
  assert.equal(!!t.soldHands,!free)
  check(x)
}

function water(x,way,share){
  const {click,at,t}=x
  at('hills','bh-gate')
  at('hills','hills')
  click('hills-water','three days')
  if(way==='return'){
    click('cubby-draft','vent')
    click('hook-wire','arming spring')
  }else{
    click('hills-front-samples','lift')
    click('cubby-bed','counter')
    click('jumper','counter')
  }
  at('hills','cisterns')
  click('cisterns-rail',share?'half':'both')
  assert.equal(!!t.winter_camp_lost,share)
  assert(!x.f['bh-met'])
  check(x)
}

function election(x,where){
  const {click,at,t}=x
  at('reno','east-rail')
  click('scorch','false bottom','Lift')
  at('reno','wrights')
  if(where==='stones'){
    click('wrights-bed','Leave it')
    at('reno','east-rail')
    click('east-rail-claim','pebbles')
  }else click('wright-run','hydrant',where)
  assert.equal(t.reno_election_outcome,where)
}

const different=new Set(),rates=new Set()
for(const way of ['shaft','handy'])for(const load of ['fire','rescue','moved'])
for(const entry of ['hoist','flash','bottle','paper'])for(const release of entry==='bottle'?[true]:[true,false])for(const wire of [true,false])
for(const route of ['return','bed'])for(const share of [true,false])
for(const where of ['public','bishop','sylvia','stones']){
  const x=clerk(null,{bag:{wrench:1}}),{r,t,s,f}=x
  granary(x,way,load)
  stockade(x,entry,release,wire)
  water(x,route,share)
  assert.equal(s.clockMin-r.filed,9*DAY)
  election(x,where)
  const copy=check(x)
  assert.equal(r.deadline,60+(load==='rescue'?0:4)+(wire?3:0))
  rates.add(r.deadline)
  const audit=[f['k-in'],!!t.klamath_grain_recovered,t.trappers_returned,f['den-way'],f['den-end'],
    !!t.den_wire_cut,f['bh-win'],!!t.winter_camp_lost,t.reno_election_outcome]
  const key=JSON.stringify(audit)
  assert(!different.has(key),key)
  different.add(key)
  // Reject a corrupted file even when the other jobs have receipts.
  delete copy.field.visit.rewards['work-'+['klamath','den','hills'][different.size%3]]
  assert.throws(()=>verifyCourse(copy),/Lost service record/)
}
assert.equal(different.size,1344)
assert.equal(rates.size,4)
console.log('PASS',different.size,'distinct job outcomes and paired corrupt receipts. Calendar limits',...rates)
