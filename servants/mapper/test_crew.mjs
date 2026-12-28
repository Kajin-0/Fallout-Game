import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {verifyCourse} from './frontier/charter/proof.mjs'
import {cause} from './frontier/deck.mjs'
import {DAY,outage} from './frontier/almanac.mjs'
function yaw(){
  const x=clerk()
  x.e.wanted=true
  x.at('den','den')
  assert.equal(cause(x.r,x.s),'poster')
  x.click('dray','three days')
  assert.equal(x.r.work.den,x.r.filed+3*DAY)
  return x
}
const file=x=>({road:x.r,state:x.s,field:{visit:x.v}})
for(const path of [
  x=>{x.click('wharf-call','buy a hoist');x.click('pulley-crane','fit')},
  x=>x.click('pulley-hand','flash'),
  x=>{x.click('chips-nail','take');x.click('docket-case','sleepy')},
  x=>{x.click('docket-press','payroll');x.click('butch-hand','last job')},
  x=>{x.d.taskmaster=true;x.click('brand-latch','chain')}
]){
  const x=yaw()
  path(x)
  assert(x.f['den-open'])
  x.click('cages-cask','let them')
  assert(x.e.wanted&&!cause(x.r,x.s)&&!x.t.den_wire_cut&&!x.k.writ&&!x.t.soldHands)
  assert(!x.line('cages-note').choices.some(q=>q.apply))
  verifyCourse(file(x))
  x.click('docket-screen','splice')
  assert(x.t.den_wire_cut&&x.r.deadline===63)
  assert(!x.line('docket-screen').choices.some(q=>q.apply))
  verifyCourse(file(x))
  const b=structuredClone(file(x));b.field.visit.flags['den-sale']=true
  assert.throws(()=>verifyCourse(b))
}
console.log('PASS The pin, flash, private measure, payroll ring and yard takeover. Release and wire are independent. No double award.')
{
  const x=yaw()
  x.e.cass=true
  outage(x.r,x.s.clockMin,'den')
  assert(!x.line('docket-screen').choices.some(q=>q.apply))
  x.click('pulley-hand','flash')
  x.click('cages-note','hand the drivers')
  assert(x.e.trafficker&&x.t.trixBetrayed&&x.k.writ&&x.t.soldHands&&!x.e.cass)
  verifyCourse(file(x))
}
for(const dead of [false,true]){
  const x=yaw()
  x.d['m-oren']=dead
  x.f['m-lease']='hidden'
  const offer=()=>x.line('kellerman').choices.some(c=>c.next==='price-oren')
  assert.equal(offer(),!dead)
  if(!dead)x.click('kellerman','location','coordinates')
  assert(!offer())
  assert.equal(!!x.k.writ,!dead)
  verifyCourse(file(x))
}
{
  const x=yaw()
  x.k.carbon=1
  x.click('sevens-desk','carbon','alley')
  assert(x.e.sawFace&&x.e.wanted)
  assert(!x.line('locator').choices.some(c=>c.apply))
}
console.log('PASS Prior road splice, sale and Cass, dead and living Oren, two paymasters, no third bounty.')
