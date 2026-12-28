import {clerk} from './charter_driver.mjs'
import {verifyCourse} from './frontier/charter/proof.mjs'
import assert from 'node:assert/strict'

const coast=()=>{
  const x=clerk(),at=id=>x.at('navarro',id)
  at('gas-stop')
  const start=x.s.clockMin
  x.click('gas-stop-pump','three days')
  assert.equal(x.s.clockMin,start+4320)
  return {...x,enter:at}
}
for(const credential of ['tower','badge','dead','neutral']){
  const {e,f,k,t,v,enter,s,line,api,click,session}=coast()
  if(credential==='tower')t.torrenceContact=true
  if(credential==='badge')k['pass-ncr']=1
  if(credential==='dead')t.rookBriefed=true
  enter('berm')
  if(['neutral','dead'].includes(credential)){
    assert(!line('berm-deck').choices.some(c=>c.apply))
    continue
  }
  click('berm-deck',credential==='tower'?'interval':'credentials','Leave')
  assert.equal(e.navUntil,s.clockMin+20)
  enter('tarmac')
  api.time(19)
  session.entered()
  assert(f['nav-pad'])
  api.time(1)
  session.entered()
  assert(!f['nav-pad'])
  assert(!line('tarmac-lamp').choices.some(c=>c.apply))
}
for(const actor of ['bear','steel','deck']){
  const {session,click,enter,f}=coast()
  const alarms=[]
  session.alarm=id=>alarms.push(id)
  enter('tarmac')
  click(actor+'-team',({bear:'Rangers',steel:'Brotherhood',deck:'fuel line'})[actor])
  assert(f['nav-pad']&&f['nav-side']===actor+'-team'&&alarms[0]!==f['nav-side']&&alarms.length===1)
}
console.log('PASS Truce · badge or interval only. No renewal after minute 20. Three rival crossings signal the other party.')
for(const late of [true,false])for(const destroy of [true,false]){
  const {f,k,t,s,enter,v,r,line,click}=coast()
  if(late)t.v26_counterfoil=true
  click('gas-stop-cap','ladder')
  enter('culvert')
  click('culvert-siphon','chain')
  enter('submarine')
  enter('rough-sleep')
  click('rough-sleep-kit',destroy?'burn':'leverage')
  assert(!!k['nav-box']!==destroy&&k['sworn-band']&&!t.brokerHire)
  click('rough-sleep-boot','receiver')
  assert.equal(s.bag.m60,1)
  assert(!line('rough-sleep-boot').choices.some(c=>c.apply))
  enter('transfer-film')
  assert(!line('transfer-film-roll','eleven').choices.some(c=>c.apply))
  enter('roster')
  click('roster-order','corrected')
  enter('transfer-film')
  click('transfer-film-roll','splice',late?'testimony':'Compare')
  assert(k.reel===1&&t.navarro_lindqvist_disk&&!k.folio&&!k.ledger)
  assert(!!k['shaft-code']!==late&&!!f['freight-known']!==late)
  assert.equal(v.journal.navarro.ending,'reel')
  assert(!line('transfer-film-roll').choices.some(c=>c.apply))
  if(!late){
    const run=()=>verifyCourse({state:s,road:r,field:{visit:v}})
    run()
    delete k['west-pad']
    assert.throws(run,/transfer reel/)
  }
}
console.log('PASS Both dossier choices on either side of the descent. No false current signature, no post-descent code.')
