// No field mock can prove a playable arrival. qa_continuation.cjs and
// qa_auction.cjs cover that on an installed campaign. Test deferral here.
import assert from 'node:assert/strict'
import test from 'node:test'
import {createAppeal} from './frontier/bond.mjs'

function setup(origin='outsideBorn'){
  const story={act1Outcome:'reformist',origin}
  const calls=[],lines=[]
  const app={
    active:{road:{}},live:{
      state:{story},stat:()=>2,hide(){app.open=false},
      show(...args){app.open=true;lines.push(args)}
    },
    slotsOpen:()=>app.slots,free:()=>!app.open&&!app.busy,
    prepareRoad(){},checkpoint(){},auto(){},flash(){},
    async enter(id,node){calls.push([id,node]);app.field={}}
  }
  return {app,story,calls,lines,...createAppeal(app)}
}

test('custody, campaign menu and unsettled actions defer a single transfer',()=>{
  const {app,story,calls,offer,continueJourney}=setup()
  story.imprisoned=true
  assert(offer())
  story.imprisoned=false
  app.slots=true
  continueJourney()
  app.slots=false
  app.busy=true
  continueJourney()
  assert.equal(calls.length,0)
  app.busy=false
  continueJourney()
  continueJourney()
  assert(!offer())
  assert.deepEqual(calls,[['scales','city']])
  assert.equal(story.origin,'outsideBorn')
})

test('a replacement frame cannot inherit an outstanding verdict or an origin reply',()=>{
  for(const origin of ['unverified','voluntary']){
    const {app,calls,lines,offer,continueJourney}=setup(origin)
    app.busy=origin==='voluntary'
    offer()
    app.live={...app.live}
    app.busy=false
    continueJourney()
    if(lines.length)lines[0][3][0][1]()
    assert.equal(calls.length,0)
    assert.equal(app.live.state.story.origin,origin)
  }
})

test('a low-IN answer survives interruption and stale replies cannot change it',()=>{
  const {app,story,calls,lines,offer,continueJourney}=setup('unverified')
  story.act1Outcome='indentured'
  offer()
  const opts=lines[0][3]
  assert.match(opts[1][0],/Bad men/)
  app.busy=true
  opts[1][1]()
  opts[0][1]()
  assert.equal(story.origin,'raided')
  assert.equal(calls.length,0)
  app.busy=false
  continueJourney()
  assert.deepEqual(calls,[['chain','city']])
  assert.equal(lines.length,1)
})

test('dismissal leaves the question unanswered, even on retry',()=>{
  const {app,story,calls,lines,offer}=setup('unverified')
  offer()
  lines[0][5]()
  assert.equal(story.origin,'unverified')
  assert.deepEqual(calls,[['scales','city']])
  app.field=null
  offer()
  assert.equal(lines.length,1)
  assert.equal(calls.length,2)
})

test('no outcome, a filed road (including minute zero) and a loaded field never hand off',()=>{
  const {app,story,calls,offer}=setup()
  delete story.act1Outcome
  assert(!offer())
  story.act1Outcome='charter'
  app.active.road.filed=0
  assert(!offer())
  delete app.active.road.filed
  app.field={}
  assert(!offer())
  assert.deepEqual(calls,[])
})
