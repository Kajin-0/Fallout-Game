// Named principals and working contacts. Kill flags are setup, never
// substitutes for shooting in the engine or for obtaining a real save.
import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {quorum,attending} from './frontier/charter/watch.mjs'
import {exhibits,witnesses} from './frontier/charter/oath.mjs'

const seen=new Set()
function absent(ids,reason,work){
  const x=clerk()
  for(const who of ids.split(' '))x.d[who]=true
  work(x)
  for(const who of ids.split(' ')){
    assert(x.d[who])
    seen.add(who)
  }
  console.log('recovery',ids,reason)
}
absent('vern','unclaimed lunch tin',x=>{
  x.at('redding','platform')
  x.click('r-tins','Trace the missing')
  assert(x.f.tin&&!x.f.published&&!x.s.companion)
})
absent('cassidy','open weighing station without the fare',x=>{
  x.click('r-tins','Trace')
  x.click('r-weigh','Lever')
  assert(x.f.weighed&&!x.e.cass&&x.k.weight)
})
absent('r-bee','physical balance, no coach ticket',x=>{
  x.f.weighed=true
  assert(!x.line('r-safe').choices.some(c=>c.label.includes('night coach')))
  x.click('r-safe','Sit on')
  assert(x.k.ledger&&x.f.leak)
})
absent('halpern','free the shift without a living driller',x=>{
  x.click('shift-buyer','Wind the chain')
  assert(x.f['ore-lease']==='freed'&&!x.f['bess-free'])
})
absent('shift-buyer','the chain can still be worked at the face',x=>{
  x.click('halpern','Wind the chain')
  assert(x.f['bess-free']&&!x.k.writ)
})
absent('ladle','dead distribution officer, key in the bloody tray',x=>{
  x.click('r-pot','Unhook')
  assert(x.k['yard-key']&&!x.f['met-line'])
})
absent('cooper spoons off-shift','survivors cannot be bought back with a ration',x=>{
  x.f['g-letter']=x.f['m-dawn']=x.f.leak=true
  x.at('redding','jack')
  x.click('r-tap','Raise the empty','Seat')
  x.at('redding','condemned')
  x.click('yard-board','Take the ladder','Cross to','Break the chain','Sever')
  assert.deepEqual(x.t.rehearsal_names,{fen:'dead',ivy:'dead',paz:'dead'})
})
absent('fitch','authenticate a writing without calling its writer',x=>{
  x.k.carbon=x.k.notice=1
  x.click('scales-brass','authenticate')
  assert(x.f['fitch-mark']&&!exhibits(x,'chair').some(row=>row.tag==='fitch'))
})
absent('lookout peltry','tracks, gear and the back service pipe',x=>{
  x.click('klamath-buck','three days')
  x.click('bath-gear','fitter')
  x.click('slough-hand','steam')
  assert.equal(x.f['k-in'],'handy')
})
absent('k-owner k-stock','boots at the unstaffed baths',x=>{
  x.click('klamath-buck','three days')
  x.click('bath-boots','buy out')
  assert(x.s.bag.rubberBoots&&!x.f['k-steam']&&!x.f['k-stock'])
})
absent('k-cold','only a living trapper can come home',x=>{
  x.click('klamath-buck','three days')
  x.click('bath-gear','fitter')
  x.click('slough-hand','steam')
  x.click('auger-screw','lower')
  x.click('auger-watch','post')
  x.click('fume-rope','haul')
  assert.equal(x.t.trappers_returned,1)
})
absent('taskmaster','open the manacle under the stool',x=>{
  x.click('dray','three days')
  x.click('brand-latch','chain')
  assert(x.f['den-open']&&x.f['den-way']==='body')
})
absent('kellerman butch-hand','a dead slaver cannot pay',x=>{
  x.click('dray','three days')
  x.click('brand-latch','late crew')
  assert(!x.line('cages-note').choices.some(c=>c.label.includes('Writ')))
  x.click('cages-note','Let them out')
  assert(x.f['den-free']&&!x.k.writ)
})
absent('brand-left brand-right','close the empty yard, no rescue bounty',x=>{
  x.click('dray','three days')
  x.click('pulley-hand','flash')
  const xp=x.s.xpEarned
  x.click('cages-note','Cut the collars')
  assert(x.s.xpEarned===xp&&x.f['den-end']==='empty')
})
absent('pistoleer jumper','settle the claim at the switch',x=>{
  x.click('hills-water','three days')
  x.click('gunpit-safe','flag')
  x.click('cisterns-rail','both')
  assert(x.f['bh-clear']&&!x.t.latch_joined&&x.t.broken_hills_water==='east')
})
function reno(x){
  x.e.yardClosed=true
  Object.assign(x.f,{'g-letter':true,'m-dawn':true,'ore-tap':true,'yard-result':'missed'})
  x.at('reno','reno')
}
absent('heel','work at the stranded flatbed',x=>{
  reno(x)
  x.click('reno-stalled','Work the delivery','drop the ramp','behind the wheel')
  assert(x.k['lot-key']&&x.f.flatbed==='ramp')
})
absent('rent-room una','reach the bank lift by ear',x=>{
  reno(x)
  x.click('reno-stalled','Work the delivery','Wait it out')
  x.click('upstairs-chime','Try the chime notes')
  x.click('pantry-pin','play the dumbwaiter')
  assert(x.f.lift&&!x.f['met-supper']&&x.f['drum-open'])
})
absent('voss','bank wire instead of fee admission',x=>{
  reno(x)
  x.click('bonds-hook','Compare')
  assert(x.k['bank-wire']&&!x.f['voss-fee'])
})
absent('porter','unattended handover after fire',x=>{
  reno(x)
  x.click('reno-stalled','Work the delivery','Wait it out')
  x.f['bank-fire']=true
  x.click('bonds-seal','rub the number')
  assert(x.k.case&&!x.k.tracing&&x.r.known.vault)
})
function estate(x){
  Object.assign(x.k,{'map-one':1,'map-two':1,'map-three':1,case:1,counterfoil:1})
  Object.assign(x.t,{v26_counterfoil:true,modoc_leased_freed:true})
  Object.assign(x.f,{'return-die':true,truck:'rescued'})
  x.at('city','stones')
}
absent('m-lupe','fall back to the count at the trough',x=>{
  estate(x)
  x.v.seen['wash-count']=1
  x.click('wash-count','laundry')
  x.click('stones-gate','Who can','Freed workers','Niles','back to','soup pails')
  assert.deepEqual(witnesses(x).map(w=>w.id),['salma'])
  x.click('heels-at-chamber-relay','seat the cylinder','Salma','compare','turn the key')
  assert(x.t.salma_dispossessed&&!x.t.crane_claim_lost)
})
absent('seat-seal','alternate oath officer',x=>{
  estate(x)
  assert(quorum(x)&&!attending(x,'seal')&&attending(x,'bonded')&&x.f['in-bonded'])
})
absent('seat-bonded seat-seal','no hearing, lower the indicators',x=>{
  estate(x)
  x.click('stones-gate','Spend the watch')
  assert(!quorum(x))
  x.click('heels-at-chamber-relay','load indicators')
  assert(x.f.aborted&&!x.f.oath)
})
absent('watch-hire guard-roll','reach the physical bridge and take the brake',x=>{
  estate(x)
  x.click('stones-alarm','Seat the counterfoil')
  x.click('paygate-wages','baton')
  x.click('spans-lever','take the brake')
  assert.equal(x.f['bridge-held'],'shot')
})
console.log('PASS 23 missing-contact fixtures,',seen.size,'distinct principals, workers and officials.')
