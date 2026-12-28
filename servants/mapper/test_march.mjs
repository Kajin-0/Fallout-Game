import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {carried,barred,roomFor,park,deploy,lodge,collect,record,seats,attendance} from './frontier/charter/march.mjs'

const hand=id=>({id,hp:13,maxHP:46,weapon:'pistol',bag:{pistol:1,ammo:7},playerGiven:{ammo:3},weapons:{pistol:{rounds:3,ammoType:'ammo'}}})
for(const house of ['harp','towels']){
  const x=clerk(),{s,t,f}=x
  x.at('gecko','harp')
  for(const id of ['kess','bex','jora','g-mort','vern']){
    s.companion=hand(id)
    assert(park(s))
    assert(!s.companion)
    assert(!deploy(s,'latch'))
  }
  assert(seats(s)===5)
  assert(deploy(s,'bex'))
  s.companion.hp-=4
  assert(deploy(s,'kess')&&deploy(s,'bex'))
  assert.equal(s.companion.hp,9)
  assert.deepEqual(s.companion.weapons,hand('bex').weapons)
  assert(!lodge(s,'g-mort','towels'))
  t.reno_rooms=true
  const gone=x.line('letters-sender')
  assert(!gone.choices.some(c=>c.apply?.set?.['route-nine']))
  t.latch_joined=true
  record(t,'latch')
  x.at('vault','letters')
  x.click('letters-box','brass')
  assert(!roomFor(s,'buzzer'))
  assert(!x.line('letters-sender').choices.some(c=>c.apply?.set?.['route-nine']))
  assert(lodge(s,'bex',house))
  assert(!s.companion&&!deploy(s,'bex'))
  assert(!collect(s,'bex',house==='harp'?'towels':'harp'))
  assert(roomFor(s,'buzzer'))
  x.click('letters-sender','offer a collection')
  assert(f['route-nine']&&t.buzzer_joined)
  assert(!collect(s,'bex',house))
  assert(seats(s)===6)
  assert(lodge(s,'buzzer',house)&&collect(s,'bex',house))
  assert(deploy(s,'bex'))
  assert.deepEqual({...s.companion.bag},hand('bex').bag)
  assert.equal(s.companion.hp,9)
  s.companion.waitingZone='mapper-wart'
  assert(!park(s)&&!deploy(s,'vern')&&!carried(s).includes('bex'))
  assert(!lodge(s,'bex',house))
  s.companion.waitingZone=null
  for(const why of ['downed','hostile','dead']){
    s.companion[why]=true
    assert(!park(s)&&!deploy(s,'vern'))
    delete s.companion[why]
  }
  assert.deepEqual(t.marchOrder,['kess','bex','jora','g-mort','vern','latch','buzzer'])
}
console.log('PASS 2 houses, 6 berths, occupied seventh, refusal, remote waiter, wound and magazines through swaps')
{
  const x=clerk()
  x.at('reno','collector')
  x.t.brokerHire='almonds'
  x.api.hire=hand
  attendance(x,{'broker-hire':'almonds'})
  assert(!seats(x.s))
  assert(carried(x.s).includes('almonds'))
  assert(deploy(x.s,'almonds')&&!lodge(x.s,'almonds','harp'))
}
for(const source of ['kess','bex','jora']){
  const x=clerk()
  x.s.companion=hand(source)
  x.t.soldHands=true
  assert.equal(!!barred(x.s,source),source!=='bex')
  if(source==='bex')x.t.trixBetrayed=true
  assert(!park(x.s))
}
console.log('PASS broker seat outside ordinary berths. No storing a sold-out partner.')

{
  const {strip}=await import('./frontier/charter/clockstrip.mjs')
  const s={bag:{},story:{},companion:{id:'kess',hp:5}}
  function take(choice,low){
    const response=strip(s,low)
    const action=response.answers[choice]
    s.story[action[1]]=action[2]
    return response
  }
  for(const low of [true,false]){
    s.bag={};s.story={}
    take(0,low)
    assert.match(take(0,low).text,/can’t settle/)
    take(1,low)
    assert(s.story.kess_account==='alone'&&!s.story.kess_lock&&!s.story.kess_drilled)
    s.bag.connarHolotape=1
    for(let i=0;i<3;i++)take(0,low)
    assert(s.story.kess_lock)
    assert.equal(strip(s,low).answers.length,0)
    s.companion.dead=true
    assert.equal(strip(s,low),undefined)
    s.companion.dead=false
  }
}
console.log('PASS A confession without evidence, a late disk, no second practice, both vocabularies.')
