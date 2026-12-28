import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {DAY} from './frontier/almanac.mjs'
import {scenes} from './frontier/charter/story.mjs'

export function arrival(){
  const x=clerk(null,{skills:{speech:60,repair:62,lockpick:49}})
  x.at('reno','reno')
  const {f,e,r,s,k,session,click,line}=x
  // Deliberately early visits. No borrowed hand in place of a real die.
  for(const key of ['g-letter','m-dawn','ore-tap','yard-result']){
    assert(!f.delivery&&!r.known.vault)
    assert(!line('heel').choices.some(c=>c.apply))
    assert(!line('drum-spindle').choices.some(c=>c.apply))
    assert(!line('bonds-seal').choices.some(c=>c.apply))
    if(key==='yard-result')e.yardClosed=true
    f[key]=key==='yard-result'?'endured':true
    session.entered()
  }
  assert(f.delivery)
  return x
}
for(const shot of ['ramp','press','coil','wait','dark','skipped']){
  const x=arrival()
  const {at,f,click,s,r,d,api,v,k,line}=x
  const zero=s.clockMin
  if(shot==='ramp')click('heel','work the delivery','drop the ramp','behind the wheel','leave')
  if(shot==='press')click('reno-stalled','work the delivery','run the press','leave')
  if(shot==='coil')click('reno-stalled','work the delivery','take the transformer','leave')
  if(shot==='wait')click('reno-stalled','work the delivery','wait it out','leave')
  if(shot==='dark'){at('reno','second');click('second-gym-board','start the four')}
  at('reno','bonds')
  click('bonds-hook','compare','leave')
  if(shot==='ramp'||shot==='skipped'){
    at('reno','upstairs')
    if(shot==='skipped')click('upstairs-table','stay for dinner')
    click('rent-room','ask una','give them a minute','called fitch','when was','leave her','give una','leave')
    click('upstairs-chime','try the chime notes','leave')
    at('reno','pantry')
    click('pantry-pin','play the dumbwaiter')
    assert(f.lift&&k.pattern&&f['second-key']==='una')
  }else if(shot==='dark'||shot==='wait'){
    click('porter','pat my pockets','leave')
    assert(k.escort&&!f['drum-open'])
    at('reno','escrow')
    click('escrow-beak','pack the hollow')
    click('escrow-print','set both')
    assert(f['gala-clear'])
  }else{
    at('reno','outfall')
    click('outfall-chain','follow the guide')
    assert(f.grille)
  }
  assert(f['drum-open'])
  assert.equal(f.flatbed,shot==='skipped'?'wait':shot)
  assert.equal(s.clockMin-zero,4*DAY)
  assert.equal(!!k['lot-key'],shot==='ramp')
  at('reno','drum')
  click('drum-writ','take both')
  assert.equal(k.repo,2)
  click('drum-spindle','look through','lift the drum','leave')
  assert(f.shutters&&k.tracing&&k.case&&!r.known.vault,'Closed before departure')
  at('reno','escrow')
  if(shot==='ramp')click('escrow-relay','cut the brake')
  else if(shot==='press')click('escrow-beak','repossess')
  else click('escrow-box','call a drill')
  assert.equal(k.repo,shot==='press'?1:2)
  assert(f['clear-bank']&&!f.shutters&&r.known.vault)
  at('reno','bonds')
  click('bonds-list',shot==='coil'?'sign it':'kitchens')
  assert(!k.buyers&&f.list===(shot==='coil'?'dace':'public'))
  assert.equal(r.work.reno,zero+4*DAY)
  assert.equal(v.journal.escrow.ending,'drum')
  assert(!line('drum-spindle').choices.some(c=>c.apply))
}
console.log('PASS Six first nights including bypass. Chime, grille, gala. Drill, brake, repossession. One buyer list.')
{
  const {f,k,click,d,at,r,line}=arrival()
  d.ladle=true;d.una=true
  at('reno','upstairs')
  assert(!f['room-host']&&!line('upstairs-table').choices.some(c=>c.apply))
  click('upstairs-chime','try the chime notes','leave')
  assert(k.pattern)
  at('reno','bonds')
  f['bank-fire']=true
  click('bonds-seal','handover','rub the number','leave')
  assert(k.case&&!k.tracing&&!k.buyers&&r.known.vault)
}
console.log('PASS Absences, duplicate fire plate, lost tracing. Field fixtures, not journey counts.')
