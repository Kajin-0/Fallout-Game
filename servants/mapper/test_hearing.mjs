// Isolated eligibility tests. Full input-only path is in qa_charter.cjs.
import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {witnesses,exhibits} from './frontier/charter/oath.mjs'
import {DAY} from './frontier/almanac.mjs'
import {count} from './frontier/charter/watch.mjs'
import {standing} from './frontier/charter/settle.mjs'
import {roll} from './frontier/charter/plates.mjs'
import {checkBench} from './frontier/charter/proof.mjs'
function perimeter(minutes=20*DAY){
  const x=clerk()
  const {v,f,r,t,k,s}=x
  s.profile={name:'Nine'}
  v.seen['m-lupe']=2
  Object.assign(t,{lupe_witness_ready:true,modoc_leased_freed:true,v26_counterfoil:true,oren_status:'hidden'})
  Object.assign(f,{'m-lease':'hidden','return-die':true,truck:'rescued','v-link':true})
  Object.assign(k,{'map-one':1,'map-two':1,'map-three':1,case:1,counterfoil:1,ledger:1,folio:1})
  r.work.vault=r.filed
  r.known.vault=true
  x.api.time(r.deadline*DAY-minutes)
  x.at('city','stones')
  return x
}
const file=x=>({state:x.s,road:x.r,field:{visit:x.v}})
function enter(x){
  x.click('stones-gate','who can','freed workers','Niles','back to','soup pails')
  x.at('city','heels')
  assert.equal(x.f.bells,1)
}
const registrar='heels-at-chamber-relay',lectern='heels-at-auction-lectern'
function admit(x){
  const p=x.click(registrar,'seat the cylinder','Lupe','compare','Turn the key')
  assert.equal(p.pen,true)
  assert(x.t.crane_claim_lost&&x.k['birth-key'])
  assert(!witnesses(x).length)
  x.click(registrar,'Thirteen.')
  assert.equal(x.t.tenant_tag,'Thirteen')
}
function pledge(x){
  x.click('seat-civil','bind this')
  assert(!x.line('seat-brass').choices.some(c=>c.label.includes('bind this')))
  assert.equal(count(x),1)
  x.click('seat-brass','assay convoy')
  assert.equal(count(x),2)
  x.at('city','salver')
  x.click('salver-gate','pledged')
  x.at('city','heels')
  x.click(lectern,'call the roll')
}
const regular=perimeter()
enter(regular);admit(regular);pledge(regular)
assert(regular.f.stayed&&!regular.e.dispatch)
regular.at('city','salver')
regular.click('salver-meal','Pin the breaker')
regular.at('city','heels')
regular.click(lectern,'Pick up','Keep walking')
const ac=regular
assert(ac.f.signed&&ac.f.settlement==='open'&&ac.f.coils)
assert(ac.e.isolated&&ac.t.books_published)
assert.equal(ac.e.securedAt-ac.e.bellAt,1440)
checkBench(file(ac))
assert.equal(roll(ac).length,12)
assert.equal(ac.line(lectern).plate.title,'The Open Ledger')
for(const alter of [r=>{delete r.field.visit.flags.oath},r=>{delete r.road.events['end-3']},r=>{r.field.visit.flags.bells=1},
  r=>{r.field.visit.flags['vote-chair']='pledge'},r=>{r.state.story.won_floor=false},r=>{r.field.visit.flags.operation='B'},
  r=>{delete r.field.visit.tokens.case},r=>{r.field.visit.flags.officer='arrested'},r=>{r.field.visit.flags.settlement='shadow'}]){
  const r=structuredClone(file(ac))
  alter(r)
  assert.throws(()=>checkBench(r))
}
console.log('PASS Four changes, three instruments, one recorded key, two voters, publication, credits and nine contradictory saves.')
for(const change of [x=>x.d['m-lupe']=true,x=>x.t.lupe_witness_ready=false,x=>delete x.v.seen['m-lupe'],
  x=>x.t.dornResolved='soldJora',x=>x.f['v-cede']=true,x=>x.f.withdrawn=true,x=>x.d['seat-seal']=x.d['seat-bonded']=true]){
  const x=perimeter();enter(x);change(x)
  assert(!witnesses(x).some(w=>w.id==='lupe'))
}
for(const key of ['map-one','map-two','map-three','case','counterfoil']){
  const x=perimeter()
  enter(x)
  delete x.k[key]
  assert(!x.line(registrar).choices.some(c=>c.label.includes('Seat the cylinder')))
}
{
  const x=perimeter()
  enter(x)
  x.d['seat-seal']=true
  admit(x)
  assert.equal(x.f.officer,'alternate')
  assert.equal(count(x),0)
  x.d['seat-civil']=true
  assert(!x.line('seat-civil').choices.some(q=>q.label.includes('bind this')))
  x.click('seat-brass','bind this')
  x.click(lectern,'call the roll')
  assert(!x.t.won_floor&&!x.f.majority&&x.t.crane_claim_lost)
}
{
  const x=perimeter()
  x.v.seen['wash-count']=1
  x.click('wash-count','laundry')
  enter(x)
  x.click(registrar,'seat the cylinder','Lupe','let Lupe go','Elder Salma','compare','Turn the key')
  x.click(registrar,'Thirteen')
  assert.equal(x.f.oath,'salma')
  assert(x.t.salma_dispossessed&&!x.t.crane_claim_lost)
  assert(!x.line('seat-brass').choices.some(q=>q.label.includes('bind this')))
  assert(!witnesses(x).length)
}
console.log('PASS Deaths, absence, voluntary refusal, reserve seal, five missing impressions, a costly fallback without a seat.')
for(const delta of [-1,0,1]){
  const x=perimeter(3*360+delta)
  enter(x);admit(x);pledge(x)
  assert.equal(!!x.e.hold,delta>0)
  assert.equal(!!x.e.dispatch,delta<=0)
  assert(x.t.won_floor)
  checkBench(file(x))
}
{
  const x=perimeter()
  enter(x)
  x.click(registrar,'call a witness','decline')
  x.click('seat-brass','File the assay')
  x.click('seat-chair','File the original')
  x.click(lectern,'call the roll')
  assert(x.f.majority&&!x.t.won_floor&&!x.f.stayed&&!standing(x).open)
}
{
  const x=perimeter()
  delete x.k.folio
  assert.equal(exhibits(x,'chair').length,0)
  x.k.carbon=1
  assert.equal(exhibits(x,'chair').length,0)
  x.k.inhalation=1
  assert(exhibits(x,'chair').some(row=>row.tag==='dates'))
  assert(!exhibits(x,'chair').some(row=>row.tag==='page'))
}
console.log('PASS Dispatch wins the tie. Unsworn majority cannot restore standing. Two authentic certificates, no page flip.')

import {objection,teams,attending} from './frontier/charter/watch.mjs'
import {recordShift} from './frontier/winter.mjs'
import {settlementFacts} from './frontier/accrual.mjs'
// Check both forms of a historical casualty, including a later, live
// second placement. Nobody at the first public weighing can be replaced
// by that surviving sprite.
for(const annotate of [false,true]){
  const x=perimeter(),{s}=x
  s.npcCombat={}
  const kill=(zone,id)=>{s.npcCombat[zone+':'+id]={dead:true,...annotate&&{id}}}
  assert(x.line('stones-tube').choices.some(c=>c.label.includes('Edie')))
  kill('stacksTenements','stServant2')
  assert(!x.line('stones-tube').choices.some(c=>c.label.includes('Edie')))
  kill('outerCourtyard','innerGateGuard')
  kill('vcDowntown','deputyRook')
  kill('vcCouncilChamber','chamberMarsh')
  kill('vcCouncilChamber','chamberCorvus')
  kill('processingGate','keeper')
  s.npcCombat['vcCouncilChamber:chamberRook']={id:'chamberRook',dead:false}
  for(const seat of ['brass','civil','curve','posting'])assert(!attending(x,seat),seat)
  assert(attending(x,'chair'))
  assert(!x.line('stones-board').text.includes('Vance'))
  x.d['g-darius']=true
  x.v.regions['bh-gate']={visits:1}
  const slides=roll(x)
  assert.match(slides[4].copy,/Spangler died/)
  assert.match(slides[7].copy,/under guard/)
  assert(!slides[1].copy.includes('Caleb'))
}
function trial(kind){
  const x=perimeter(19*DAY),{e,f,s,r,t}=x
  Object.assign(t,{modoc_seed_corn:kind==='ship'?'send':'split',modoc_freight:kind,
    klamath_grain_recovered:true,klamath_spring_diverted:kind==='trappers',gecko_grow_rooms:true,
    gecko_leased_saved:true})
  Object.assign(f,{'g-leased':'paid'})
  e.cornAt=e.trial=r.filed+DAY*12
  recordShift(r,t,r.filed+DAY*30)
  x.api.time(1)
  assert(e.receipt)
  x.click('stones-tube','Edie')
  x.click('stones-tube','Unseal','wagon key','stop the line')
  enter(x);admit(x);pledge(x)
  x.at('city','salver')
  return x
}
for(const kind of ['ship','trappers','cass']){
  const x=trial(kind)
  const b=objection(x)
  assert(b.ok)
  assert.equal(b.b.deficit,54000000)
  for(const key of ['trays','reweighed','bad-sack']){
    const saved=x.f[key]
    delete x.f[key]
    assert(!objection(x).ok)
    x.f[key]=saved
  }
  x.t.gecko_livestock_flag=true
  assert(!teams(x).gecko&&!objection(x).ok)
  delete x.t.gecko_livestock_flag
  x.d.ladle=true
  assert(!objection(x).ok)
  delete x.d.ladle
  x.click('salver-phone','counters','short ration','back door','take the shutdown handle')
  assert(x.f.converted&&x.t.ration_agreement)
  assert.equal(objection(x).b.kcal,486000000)
}
{
  const x=trial('ship')
  x.f['g-reactor']='bypass'
  x.f['g-staff']=true
  x.f.dump=true
  settlementFacts({active:{road:x.r}},x.session)
  assert(!x.t.gecko_grow_rooms&&!objection(x).ok)
}
console.log('PASS Old casualty keys with or without IDs. Same scale, three distinct 81-day contracts and withdrawal of active support.')
