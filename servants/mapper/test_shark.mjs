import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {DAY} from './frontier/almanac.mjs'

const ready=(flatbed='press',extra)=>{
  const x=clerk(null,extra)
  x.f['night-over']=true
  x.f.flatbed=flatbed
  x.at('reno','keys')
  x.click('caleb','Follow the marks','Can you','Leave')
  return x
}
for(const escaped of [true,false]){
  for(const held of [true,false]){
    const x=ready(escaped?'ramp':'press')
    const {click,t,f,s,at,line}=x
    if(held)t.brokerWrit=t.soldHands=true
    click('keys-hinge','steel key','Leave')
    at('reno','shark')
    click('levy','Hand over','Leave')
    assert(t.brokerWrit&&t.soldHands&&f['back-room']&&!t.fullBroker&&!t.shark_club_leased_freed)
    assert.equal(f['caleb-sold'],!escaped)
    assert(!line('levy').choices.some(o=>o.label.includes('Hand over')))
    at('reno','bishop')
    if(held)assert(!line('bishop-house').choices.some(o=>o.label.includes('laundry gang')))
    else {
      assert(!line('bishop-house').choices.some(o=>o.label.includes('Made-Man')))
      click('bishop-desk','laundry gang','Leave')
    }
    click('bishop-house','Made-Man','Leave')
    assert(t.fullBroker&&f['made-cut'])
    const after=s.caps
    click('bishop-house','Leave')
    assert.equal(s.caps,after)
  }
}
for(const dead of [true,false])for(const gate of [true,false]){
  const x=ready('coil')
  x.d.caleb=dead
  if(gate){
    x.at('reno','weighing')
    x.click('weighing-ticket','Pull')
    x.at('reno','keys')
    x.click('keys-street','Free')
  }
  x.click('keys-hinge','Pay','Leave')
  assert(!x.t.brokerWrit&&x.s.caps===150)
  assert.equal(x.t.shark_club_leased_freed,gate||!dead)
  assert.equal(x.f['caleb-free'],!dead)
  assert.equal(x.v.journal.piano.ending,gate||!dead?'free':'lost')
}
console.log('PASS Shark · cold/warm, different lots, release, dead loader, both gates, commission once.')
for(const outcome of ['public','bishop','sylvia','stones']){
  const {at,click,t,f}=clerk(null,{bag:{wrench:1}})
  at('reno','east-rail')
  click('scorch','false bottom','Lift','Walk away')
  at('reno','wrights')
  if(outcome==='stones'){
    click('wrights-bed','Leave it')
    at('reno','east-rail')
    click('east-rail-claim','pebbles','Leave')
  }else click('wright-run','hydrant',outcome,'Leave')
  assert.equal(t.reno_election_outcome,outcome)
  assert(f['vote-early'])
}
for(const ending of ['sealed','opened']){
  const x=clerk()
  x.at('reno','induction')
  const now=x.s.clockMin
  x.click('sylvia','Take the red')
  assert.equal(x.s.clockMin-now,DAY/2)
  assert.equal(x.s.bag.smallCell,6)
  x.at('redding','siding')
  x.click('r-spur','Surrender')
  assert(!x.k['spur-note'])
  x.at('reno','induction')
  x.click('induction-tape',ending==='sealed'?'Keep':'medicine')
  assert(!x.k['spur-lot'])
  if(ending==='opened'){
    x.click('sylvia','Pay her')
    assert(!x.s.bag.smallCell)
  }
  assert.equal(x.t.reno_spur,ending)
}
for(const active of ['talked','bosDuel','corvusSold']){
  const x=clerk()
  x.t.haleOutcome=active
  x.t.brokerWrit=true
  x.at('reno','pledges')
  if(active==='talked'){
    assert(x.f['hale-south'])
    x.click('souvenir','Send','Walk away')
    assert(x.r.known.navarro&&x.k['shaft-code']&&!x.t.brokerHire)
    x.f['nav-dossier']='held'
    x.click('souvenir','Writ','Leave')
    x.at('reno','collector')
    assert(!x.line('almonds').choices.some(c=>c.label.includes('berth')))
    x.d.souvenir=true
    x.at('reno','collector')
    assert(!x.t.brokerHire&&x.t.brokerBerthTaken)
  }else assert(!x.f['hale-south'])
}
console.log('PASS Commercial · protected count, night bus, Bishop, stones, red seal, compromised hire, no empty seat exploit.')
for(const outcome of ['bluff','missed','loss','share']){
  const {at,click,f,line,v}=clerk(null,{skills:{repair:57}})
  at('reno','steam')
  click('loser','Watch','Leave')
  if(outcome!=='missed'){
    click('steam-coil','Follow','Leave')
    click('steam-recover','patient','Leave')
    click('loser',outcome==='share'?'split':outcome==='loss'?'choose':'bluff','Leave')
    v.regions.steam={visits:2}
    if(outcome==='bluff')assert.match(line('steam-game').text,/widow/)
  }
  at('reno','commercial')
  assert.equal(f['bad-hand'],outcome)
}
{
  const {click,at,f,v,s,r}=clerk(null,{skills:{science:70}})
  at('reno','deadpool')
  click('deadpool-game','Redding')
  click('deadpool-reel','Send')
  assert(f['pit-closed']&&r.events.bishopGrudge&&s.caps===314)
}
console.log('PASS Baths · abandonment and three local outcomes. Pit forged Crier notice once.')
