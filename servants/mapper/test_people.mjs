// Isolated branch accounting. Free play on an existing character is in
// charter_sides.cjs, kept separate from this table.
import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {DAY} from './frontier/almanac.mjs'
import {aboard} from './frontier/charter/march.mjs'
const noAction=line=>assert(!line.choices.some(c=>c.apply))
function pair(id,map,site='reno'){
  const x=clerk()
  x.api.partWays=()=>{x.s.companion=null}
  if(id)x.s.companion={id,hp:28,maxHP:45,bag:{},weapons:{},waitingZone:null}
  if(['almonds','souvenir'].includes(id)){
    Object.assign(x.t,{brokerBerthTaken:true,brokerHire:id,brokerWrit:true,haleOutcome:'talked'})
    x.f['broker-hire']=id
  }
  x.at(site,map)
  return x
}
for(const [kind,pick] of [['families','burials'],['scout','call. He']]){
  const x=pair('bex','cages','den')
  x.click('dray','three days')
  x.click('pulley-hand','flash')
  const start=x.s.clockMin
  if(kind==='families'){
    x.click('cages-cask','hold the yard')
    x.click('cages-cask','let them')
  }else{
    x.s.companion.waitingZone='mapper-wharf'
    x.click('cages-cask','let them')
    x.s.companion.waitingZone=null
    x.click('brand-cot','signal for')
  }
  assert.equal(x.s.clockMin-start,DAY)
  assert(x.k.strap&&!x.t.trixBetrayed)
  x.at('redding','siding')
  x.click('siding-drum',pick)
  assert.equal(x.f['paid-bex'],kind)
  assert.equal(!!x.s.companion.waitingZone,kind==='families')
  noAction(x.line('siding-drum'))
}
for(const [outcome,item] of [['land','flat'],['wax','cylinder']]){
  const x=pair('g-mort','court'),cp=x.s.companion
  noAction(x.line('court-list'))
  cp.bag.combatShotgun=1
  cp.weapons.combatShotgun={rounds:2}
  const t=x.s.clockMin
  x.click('court-list','lamp')
  assert.equal(cp.weapons.combatShotgun.rounds,1)
  assert.equal(x.s.clockMin-t,DAY)
  x.click('court-desk',item,'trees')
  assert.equal(x.f['mort-save'],outcome)
  assert.equal(x.f['paid-g-mort'],'trees')
  assert.equal(cp.weapons.combatShotgun.rounds,1)
  noAction(x.line('court-list'))
}
for(const [a,b] of [['boy','dance'],['ride','line']]){
  const x=pair('vern','hoof','redding')
  noAction(x.line('hoof-road'))
  x.f.published=true
  const t=x.s.clockMin
  x.click('hoof-road',a)
  assert.equal(x.s.clockMin-t,DAY)
  x.click('hoof-stream','First Aid','real water',b==='dance'?'Go ahead':'survey')
  assert(x.f.correction&&x.f['paid-vern']===b)
  x.f['scales-dace']=true
  x.at('reno','pledges')
  assert(!x.s.companion&&x.t.vern_departed&&!aboard(x.s,'vern'))
}
console.log('PASS Strap on either visit, courthouse one discharge and two records, both survey choices and concealed results.')
for(const [choice,term] of [['camp','forwarding'],['lost','forget'],['hand','yourself']]){
  const x=pair(null,'letters','vault')
  noAction(x.line('porch-hook'))
  x.click('letters-box','Ease')
  noAction(x.line('porch-hook'))
  x.click('letters-sender','camp')
  x.at('vault','porch')
  const t=x.s.clockMin
  x.click('porch-hook','a day',term)
  assert.equal(x.s.clockMin-t,DAY)
  x.s.hp--
  x.at('vault','trestle')
  assert.equal(x.f['paid-buzzer'],choice)
  assert.equal(!!x.f['heard-name'],choice==='hand')
  assert.equal(!!aboard(x.s,'buzzer'),choice!=='lost')
  noAction(x.line('porch-hook'))
}
for(const [path,list] of [['floor',['kid','take care']],['fight',['face the house']],['witness',['silence']]]){
  const x=pair('almonds','wringer'),t=x.s.clockMin
  x.click('wringer-basket','collection',...list)
  assert.equal(x.s.clockMin-t,DAY)
  assert.equal(x.f['paid-sal'],path)
  x.d['press-1']=x.d['press-2']=true
  if(path==='fight')x.click('wringer-mat','sleep')
  else noAction(x.line('wringer-mat'))
  if(path==='floor')assert(x.t.brokerBerthTaken&&!x.t.brokerHire&&!x.s.companion&&x.s.hp===46)
}
for(const [decision,choice] of [['witness','custody'],['sold','silence']]){
  const x=pair('souvenir','checkroom'),t=x.s.clockMin
  x.click('checkroom-bag','time to speak',choice)
  assert.equal(x.s.clockMin-t,DAY)
  assert.equal(x.f['paid-mc'],decision)
  if(choice==='silence'){
    assert(x.s.companion&&x.t.countSeats)
    x.t.fullTruck=true
    x.at('redding','platform')
  }
  assert(!x.t.brokerHire&&!x.s.companion&&x.t.brokerBerthTaken)
  assert.equal(!!x.t.fuel_witness,decision==='witness')
}
console.log('PASS No brass proxy, three addresses, both permanent Broker berths, five settlements with the two hires.')
