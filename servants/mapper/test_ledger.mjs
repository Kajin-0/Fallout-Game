// Real field effects with an isolated clock and party. None of these are
// four-act runs. Also run qa_charter.cjs against an installed game.
import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {outage,DAY,sync} from './frontier/almanac.mjs'
import {choices,pair,pull,meter} from './frontier/charter/deeds.mjs'
import {apply} from './ledger.mjs'

function lower(low=false,late=false){
  const x=clerk(null,{stats:{intelligence:low?1:8},bag:{wrench:1}})
  const {at,api,r,f,k,click,v}=x
  f['clear-bank']=true;k.case=1;r.known.vault=true
  at('vault','snow-road')
  click('snow-road-snow','four days')
  assert.equal(r.work.vault,r.filed+4*DAY)
  at('vault','trestle')
  click('trestle-sign','watch',low?'Feet quiet':'dry side')
  at('vault','wicket')
  click('wicket-arm','short arm')
  click('wicket-meter',low?'Give $3':'pay the air','leave')
  at('vault','carousel')
  click('carousel-gear','wedge')
  click('carousel-box',low?'Take it':'watermarked')
  if(low){
    at('vault','dryclean')
    click('dryclean-batch','take the slip')
  }
  if(late)api.time(56*DAY)
  at('vault','mortgage')
  click('mortgage-glass','warm','my line','look at','flush','leave')
  return x
}
const lamp=x=>{
  x.at('vault','overseer')
  x.click('overseer-map','turn it','against',x.low?'Corn?':'turn again','laundry','wheel','stops pulling',x.low?'pick me':'my name','release')
  assert.equal(x.f.air,(x.f['air-rated']||180)*100)
  x.at('vault','roll')
}
const stamp=x=>{
  x.at('vault','sled')
  if(!x.f.ejected)x.click('sled-rack','Fasten')
  x.at('vault','waybill')
  x.click('waybill-hook','counterfoil')
  assert(x.t.v26_counterfoil&&x.k.counterfoil&&x.k.notice)
  assert(!x.line('waybill-hook').choices.some(c=>c.apply))
}
let played=0,denied=0
for(const a of ['page','link','blow','jam','sign','cede']){
  for(const b of ['page','link','blow','jam','sign','cede']){
    const x=lower(true)
    lamp(x)
    const {f,k,t,e,v,r}=x
    assert.equal(pair(a,b),a!==b&&([a,b].includes('page')||a==='cede'&&['jam','blow'].includes(b)))
    const c=pull(x,a,b)
    if(!pair(a,b)){assert(!c);denied++;continue}
    assert(c&&apply(x.session,c.apply))
    assert(!pull(x,a,b))
    const taps=[a,b],jam=taps.includes('jam'),ceded=taps.includes('cede')
    assert.equal(!!k.command,taps.includes('sign'))
    assert.equal(!!k.folio,taps.includes('page')&&!jam)
    assert.equal(!!f['v-link'],taps.includes('link'))
    assert.equal(!!r.relays.uplink,jam||taps.includes('blow'))
    assert.equal(r.deadline,60+(r.relays.uplink&&!ceded?4:0))
    if(ceded){
      assert(e.hold&&!e.dispatch&&!f['v-sign'])
      x.api.time(100*DAY)
      assert(!e.dispatch)
    }
    assert.equal(!!f['v-safe'],taps.includes('sign')||jam)
    stamp(x)
    played++
  }
}
console.log('PASS All ordered work-drum pairs,',played,'legal,',denied,'interlocked. Jam, cession, calendar and item preservation.')
{
  const x=lower()
  lamp(x)
  const {r,t,f,d,k,s,session}=x
  assert(!pull(x,'page','jam'))
  d.ladle=true
  assert.equal(pull(x,'sign','page').apply.set['v-sign'],'Voss')
  assert.match(x.line('overseer-wire').text,/Haskell/)
  const quote=x.line('roll-reader','turn-sign-page')
  assert.match(quote.text,/a second command key with Haskell/)
  assert.doesNotMatch(quote.text,/Voss/)
  d.voss=true
  assert(!pull(x,'sign','page'))
  const tick=session.chamberTime
  session.api.battle=()=>true
  s.combat={round:1}
  tick(71);tick(36);tick(20000)
  assert.equal(f.air,17400)
  s.combat.round++
  tick(90)
  assert.equal(f.air,16800)
  session.api.battle=()=>false
  tick(5999);tick(1)
  assert.equal(f.air,16200)
  assert(apply(session,pull(x,'page','link').apply))
  assert(k.folio)
  tick(162000)
  assert(f.ejected&&!k.folio&&!f.purging&&!t.v26_halvorsen_page)
  const after=s.hp
  tick(121)
  assert.equal(s.hp,after)
  stamp(x)
  assert.equal(t.maren_holt_outcome,'stable')
}
{
  const early=lower()
  early.click('mortgage-pump','plug','pull the plug')
  assert(!choices(early).includes('cede'))
  early.api.time(56*DAY)
  assert.equal(early.r.sweeps.stacks.at,early.r.sweeps.outer.at)
  const late=lower(true,true)
  assert(!choices(late).includes('cede'))
  assert.equal(Object.keys(late.r.sweeps).length,1)
  late.click('mortgage-pulse','plug','pull the plug')
  assert.equal(Object.keys(late.r.sweeps).length,2)
  lamp(late)
  assert(apply(late.session,pull(late,'jam','page').apply))
  assert.equal(late.r.relays.uplink.days,0)
  stamp(late)
}
for(const [key,value] of [['one star',150],['five stars',210]]){
  const x=lower()
  x.at('vault','admission')
  x.click('admission-ticket',key,'leave')
  lamp(x)
  meter(x,100*value-1)
  assert(x.f.purging&&!x.f.ejected)
  meter(x,1)
  assert(x.f.ejected)
  stamp(x)
}
console.log('PASS Service ratings, round-based air, early and late disconnect, zero evidence ejection, dead signatories.')
