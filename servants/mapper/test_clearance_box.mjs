import {clerk} from './charter_driver.mjs'
import {verifyCourse} from './frontier/charter/proof.mjs'
import assert from 'node:assert/strict'
for(const approach of ['drain','gun','logistics','brain'])for(const science of [10,56]){
  const x=clerk(null,{skills:{science,repair:53,speech:50}}),{api,t,v,k,f,s,click,r,line}=x
  const at=id=>x.at('depot',id)
  at('sentry')
  let ammo=2
  api.breachReady=()=>ammo>0
  api.fireBreach=()=>ammo--
  const start=s.clockMin
  click('sentry-drain','three days','Pull up')
  assert(s.clockMin===start+4320&&r.work.depot===s.clockMin)
  if(approach==='logistics')click('sentry-bunker-desk','Count','inspection signal','Leave')
  if(approach==='brain')click('sentry-meter-pilot','Count','downstairs','discharge','Leave')
  if(approach==='drain'){
    at('grate')
    click('grate-gate','Ease')
    assert(!f['sad-cross'])
  }else{
    at('striae')
    if(approach==='gun')click('striae-tube','Breach','Leave')
    assert(f['sad-cross'])
    assert.equal(ammo,approach==='gun'?1:2)
    assert(!line('striae-gate').choices.some(c=>/breach/i.test(c.label)))
  }
  at('scales-in')
  assert(f['sad-inside'])
  click('scales-in-signal','Keep')
  click('scales-in-take','read')
  at('war-room')
  click('war-room-safe','both packets')
  click('war-room-safe','Leave')
  assert(k.repo===1&&k['sad-chits'])
  at('bullet')
  click('bullet-target','trip')
  at('discharge')
  if(approach==='drain')click('discharge-vat','read')
  at('triage')
  const hp=s.hp
  click('triage-split',science>=56?'inches':'own measurement','Leave')
  click('triage-split','Leave')
  assert(s.hp===hp-(science===56?0:8)&&t.reclamation_clamp==='leg')
  click('triage-view','Raise')
  at('reprint')
  click('reprint-film','thread','take the')
  assert(t.sad_triage_blackbox&&k['black-box']===1&&!k.folio&&!k['hit-orders']&&!f['case-die'])
  assert(v.journal.depot.ending==='strip')
  const check=()=>verifyCourse({state:s,road:r,field:{visit:v}})
  check()
  f['sad-lift']=false
  assert.throws(check,/footage/)
}
console.log('PASS Depot · 4 approaches × 2 fittings, three days, one breach, no duplicate foreclosure or current-map evidence.')
