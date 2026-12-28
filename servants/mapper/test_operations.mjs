// Check the machinery at the meter, including paths lost by a decision.
// No world or campaign import from this file. Real walks use qa_charter.
import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {DAY} from './frontier/almanac.mjs'
import {feeds} from './frontier/charter/current.mjs'
import {standing} from './frontier/charter/settle.mjs'
import {manual} from './frontier/charter/watch.mjs'
import {printedHistory} from './frontier/charter/signatures.mjs'
import {checkBench} from './frontier/charter/proof.mjs'
function line(left=DAY*5){
  const x=clerk(),{r,v,f,s,t,k}=x
  s.profile={name:'Nine'}
  Object.assign(t,{v26_counterfoil:true})
  Object.assign(f,{'return-die':true})
  Object.assign(k,{'map-one':1,'map-two':1,'map-three':1,case:1,counterfoil:1})
  r.work.vault=r.filed
  r.known.vault=true
  x.api.time(r.deadline*DAY-left)
  x.at('city','stones')
  x.click('stones-alarm','Seat the counterfoil')
  assert(!x.e.dispatch&&!x.f.bells)
  return x
}
function verify(x,op,code){
  assert.equal(x.f.operation,op)
  assert.equal(x.e.securedAt-x.e.bellAt,DAY)
  assert.equal(x.f.settlement,code)
  const file={road:x.r,state:x.s,field:{visit:x.v}}
  checkBench(file)
  for(let i=1;i<=4;i++)assert.equal(x.f['took-'+i],op)
  if(code){
    assert.equal(x.line('stones-alarm').plate.title,'The '+({shadow:'Shadow Charter',chief:'New Director',annex:'Quiet Annex',bell:'Broken Bell'})[code])
    const c=structuredClone(file)
    c.road.events.isolated=false
    assert.throws(()=>checkBench(c))
  }
}
for(const warns of [true,false])for(const lives of [true,false]){
  const x=line(),{f,t}=x
  t.sneedDead=!lives
  x.click('washback-alarm','Open the flood')
  x.click('stretcher-steel','shifts will vote',warns?'second bell':'Blow it')
  x.click('sluice-stock','steam on the relay')
  x.click('sluice-relief','Leave '+(lives?'Sneed':'Gilbert'))
  assert.equal(t.sneedDead,!lives)
  x.click('millroom-hook','Scrap it')
  assert(t.sneedDead&&!standing(x).shadow&&standing(x).bell)
  assert.equal(t.clinic_warned,warns)
  assert.equal(!!t.inner_ward_lost,!warns)
  x.click('millroom-speaker','Stand aside')
  verify(x,'B','bell')
}
console.log('PASS IV-B two volunteer outcomes and two clinic outcomes, pump vote, prior death.')
function black(x,brake=true,wrong=false){
  if(brake)x.click('downpipe-valve','Flywheel brake','Block the crossing')
  x.click('downpipe-valve','inspection hatch')
  const list=feeds(x)
  if(wrong)list.reverse()
  for(const id of list)x.click('ceramics-'+id,'Ground it')
  assert.equal(!!x.f['bed-lost'],wrong&&list.length>1)
  x.click('ceramics-riser','Bring the load')
  x.click('accumulator-whistle','both dead')
  x.click('accumulator-wheel','Vent it')
  assert.equal(x.s.crippled,'arm')
}
for(const [brake,wrong] of [[false,true],[true,false]]){
  const x=line()
  black(x,brake,wrong)
  assert.equal(!!x.e.dispatch,!brake)
  x.click('knife-last','Seal the breaker')
  assert(!standing(x).annex)
  if(brake){
    x.click('pact','Reconcile','Show the clean','Meet the first')
    x.click('stones-gate','Walk the first')
    verify(x,'C','annex')
  }else{
    x.click('pact','Seal the books','Cut Sneed')
    verify(x,'C','shadow')
  }
}
console.log('PASS IV-C manual start, brake, clinic battery, lasting injury, no automatic oath, train after clean totals.')
{
  const x=line()
  x.k.notice=x.k.carbon=1
  x.d.fitch=true
  x.click('scales-brass','Authenticate')
  x.click('paygate-wages','Buy the change')
  x.click('spans-lever','hostage')
  x.click('spans-slot','Refuse')
  x.click('service','Roadside','Give them time','Slide in')
  assert(x.f.spared&&!x.f['guard-loss']&&!x.k.notice&&x.k.stamped)
  x.click('governor-wall','Take control','Disable')
  assert(x.f.captured&&standing(x).chief)
}
{
  const x=line()
  x.d.ladle=true
  manual(x)
  assert.equal(x.e.manual,'Voss')
  assert.equal(x.t.manual_release,'Voss')
  assert.equal(x.messages.at(-1),'Emergency handle · Haskell. Smoke from the Stacks.')
  assert.equal(printedHistory('Emergency handle · Voss. Smoke from the Stacks.'),x.messages.at(-1))
  assert.equal(printedHistory('Voss'),'Voss')
  assert.equal(printedHistory('Receipt · Marjorie Haskell and Ina Voss, banker.'),'Receipt · Lenora Haskell and Lenora Haskell, banker.')
}
{
  const x=line()
  x.d.voss=true
  x.click('paygate-wages','Buy the change')
  x.click('spans-lever','hostage')
  assert(!x.line('spans-slot').choices.some(c=>c.label.includes('Offer')))
  x.click('spans-slot','Refuse')
  const legs=feeds(x)
  for(const [i,id] of legs.entries()){
    assert(!x.line('governor-engine').choices.some(c=>c.label.includes('Cut the Chief')))
    x.click('governor-trip-'+id,'pull')
    assert.equal(feeds(x).length,legs.length-i-1)
  }
  assert(!Object.values(x.r.relays).some(Boolean))
  assert(x.s.hp<55&&!Object.entries(x.f).some(([id,v])=>id.startsWith('guard-')&&v))
  x.click('governor-engine','Cut the Chief')
  x.click('governor-wall','Take control','Disable')
  x.click('governor-wall','Replace')
  verify(x,'D','chief')
}
console.log('PASS Dead writer with certified sample, guard surrender, four local disconnections, no key required for capture.')
function command(x){
  x.click('paygate-wages','Buy the change')
  x.click('spans-lever','hostage')
  x.click('spans-slot','Offer the second','Turn both')
  x.click('governor-wall','Take control','Disable')
}
for(const left of [1080,1081]){
  const x=line(left)
  command(x)
  assert.equal(!!x.e.dispatch,left===1080)
  assert.equal(!!x.f.withdrawn,left===1081)
  assert(!x.t.won_floor&&!x.k.civic)
  x.click('governor-wall','Replace her')
  verify(x,'D','chief')
}
{
  const x=line()
  x.t.brokerWrit=true
  x.t.soldHands=true
  x.click('bishop-house','laundry gang','Leave')
  x.click('bishop-house','Made-Man','Leave')
  assert(x.t.fullBroker)
  x.d['bishop-house']=true
  command(x)
  x.click('governor-wall','Call an auction')
  x.click('heels-at-auction-lectern','Wave him','freight','water','census','Close the bidding','rent','hammer down')
  assert(x.f.monopoly&&x.f['bid-water']===1&&x.f['bid-census']===2)
  verify(x,'D','chief')
}
console.log('PASS IV-D withdrawal vs purchase at deadline, no civic authority, three-bid auction with a dead buyer.')

{
  const x=line()
  x.t.kess_drilled=true
  x.click('washback-alarm','Open the flood')
  x.click('stretcher-steel','shifts will vote','wash signal')
  const hp=x.s.hp
  x.click('sluice-stock','steam on the relay')
  assert(x.f.signal&&x.f.warned&&!x.t.inner_ward_lost)
  assert.equal(x.s.hp,hp)
}
console.log('PASS The practiced second signal saves the clinic without surprise loss.')
