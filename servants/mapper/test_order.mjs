// Orders, deadlines and vacancies. State fixtures rather than simulated
// travel. Use the real ticking clock, checkpoint validators and ledger.
import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {amendments} from './frontier/amendments.mjs'
import {checkCalendar,sync,outage,DAY,blocks,endLien} from './frontier/almanac.mjs'
import {exhibits} from './frontier/charter/oath.mjs'
import {quorum,count,attending,elected} from './frontier/charter/watch.mjs'
import {districtCase,checkBench} from './frontier/charter/proof.mjs'
import {standing} from './frontier/charter/settle.mjs'
import {summons} from './frontier/charter/yard.mjs'

function city(x){
  Object.assign(x.k,{'map-one':1,'map-two':1,'map-three':1,case:1,counterfoil:1})
  Object.assign(x.t,{v26_counterfoil:true,modoc_leased_freed:true,lupe_witness_ready:true})
  x.r.work.vault=x.r.filed
  x.v.seen['m-lupe']=2
  Object.assign(x.f,{'return-die':true,truck:'rescued'})
  x.at('city','stones')
  x.click('stones-gate','Who can','Freed workers','Niles','back to','soup pails')
  x.at('city','heels')
  return x
}
const possible=(x,id,str)=>x.line(id).choices.some(c=>c.label.includes(str))
const seal='heels-at-chamber-relay',roll='heels-at-auction-lectern'
const record=x=>({state:x.s,road:x.r,field:{visit:x.v}})
const surveys={'g-letter':'gecko','m-dawn':'modoc','ore-tap':'redding'}
const orders=new Set()
const permutations=a=>a.length?a.flatMap(k=>permutations(a.filter(i=>i!==k)).map(t=>[k,...t])):[[]]
for(const order of permutations(Object.keys(surveys))){
  const x=clerk()
  for(let i=0;i<order.length;i++){
    const id=order[i]
    x.at('reno','reno')
    assert(!possible(x,'heel','delivery')&&!x.f.delivery)
    x.at(surveys[id],'arrival')
    x.f[id]=true
    x.k[{'g-letter':'map-one','m-dawn':'map-two','ore-tap':'map-three'}[id]]=1
    summons(x,{[id]:true})
    assert.equal(!!x.e.yardDue,i===2)
    assert(!x.f.delivery)
  }
  const when=x.e.yardDue
  x.api.time(when-x.s.clockMin)
  x.at('reno','reno')
  assert.equal(x.f['yard-result'],'missed')
  assert(x.f.delivery&&possible(x,'heel','delivery'))
  assert(!x.r.known.vault)
  orders.add(order.join('/'))
}
for(const a of ['carbon',...Object.keys(amendments)])for(const b of ['carbon',...Object.keys(amendments)])if(a!==b){
  const x=city(clerk())
  const dates=()=>exhibits(x,'chair').some(e=>e.tag==='dates')
  x.k[a]=1
  assert(!dates())
  x.k[a]+=1
  assert(!dates(),'a repeated sheet is still one death')
  x.k[a]=1;x.k[b]=1
  assert(dates()&&!count(x))
  x.click(seal,'seat the cylinder','Lupe','compare','Turn the key')
  x.click(seal,'Thirteen.')
  x.click('seat-chair','two death dates')
  assert.equal(x.f['filed-chair'],'dates')
  orders.add(a+' then '+b)
}
for(const missing of ['map-one','map-two','map-three','case','counterfoil']){
  const x=city(clerk())
  delete x.k[missing]
  assert(!districtCase(x.v)&&!possible(x,seal,'Seat the cylinder'))
  x.k[missing]=1
  assert(districtCase(x.v)&&possible(x,seal,'Seat the cylinder'))
  orders.add('last '+missing)
}
for(const [id,label,tag,source] of [
  ['brass','convoy leak','ledger',x=>x.k.ledger=1],['chair','exemption','page',x=>x.k.folio=1],
  ['brass','hit orders','orders',x=>x.k['hit-orders']=1],['chair','black box','box',x=>x.k['black-box']=1],
  ['chair','intake scan','scan',x=>x.t.intakePrint=true],['civil','recording','cells',x=>{
    x.t.kessHeardTape=x.t.pellHeardTape=x.t.martaHeardTape=true
    x.session.entered()
  }],['brass','Cass’s','transit',x=>x.e.cass=true]
]){
  const x=city(clerk())
  x.click(seal,'seat the cylinder','Lupe','compare','Turn the key')
  x.click(seal,'Thirteen.')
  const seat='seat-'+id
  assert(!possible(x,seat,label))
  source(x)
  assert.equal(count(x),0)
  x.click(seat,label)
  assert.equal(x.f['vote-'+id],tag)
  assert.equal(count(x),1)
  x.click(roll,'call the roll')
  assert(!x.t.won_floor&&!possible(x,seat,label))
  orders.add('during hearing '+tag)
}
assert.equal(orders.size,30)
console.log('PASS 30 orders. Six distinct survey orders, twelve pairs, five missing instruments and seven mid-hearing exhibits.')

const late=[]
for(const [outcome,days] of [['gate',60],['scandal',55]]){
  const fast=outcome==='scandal'
  for(let i=0;i<blocks.length;i++)for(const crew of [false,true]){
    const x=clerk(null,{story:{act1Outcome:outcome}}),{api,r,s,e}=x
    for(const [,,town] of blocks)r.visits[town]=1
    const [dest]=blocks[i]
    if(crew)r.orders[dest]='evacuated'
    if(fast)outage(r,s.clockMin,'den')
    assert.equal(r.deadline,days+(fast?3:0))
    api.time((r.deadline+i)*DAY-1)
    assert(!r.sweeps[dest])
    api.time(1)
    assert.equal(r.sweeps[dest].state,'launched')
    assert(e.dispatch&&e.bid)
    api.time(359)
    assert.equal(r.sweeps[dest].state,'launched')
    e.isolated=true
    api.time(1)
    assert.equal(r.sweeps[dest].state,crew?'evacuated':'lost')
    assert.equal(outage(r,s.clockMin,'uplink'),0)
    api.time(DAY*5)
    assert.equal(Object.keys(r.sweeps).length,i+1)
    checkCalendar(r,s)
    assert.deepEqual(sync(r,s.clockMin),[])
    late.push([outcome,dest,crew])
  }
}
const x=clerk()
x.api.time(60*DAY+400)
endLien(x.r,x.s.clockMin)
assert.equal(x.r.sweeps.outer.at,x.s.clockMin)
x.api.time(DAY-400)
assert.equal(x.r.sweeps.housing.at,x.s.clockMin)
assert.equal(late.length,20)
console.log('PASS 20 actual launch/response cutoffs. Scandal vs ordinary, evacuated vs lost, stop after launch, late lien release.')

let seats=0,sworn=0,winners=0
for(let mask=0;mask<32;mask++){
  const x=city(clerk()),{f,t,d,k,click}=x
  for(const [i,id] of [...elected,'seal','bonded'].entries())if(mask&(1<<i))d['seat-'+id]=true
  const active=elected.filter(id=>!d['seat-'+id])
  assert.equal(quorum(x),(mask&24)!==24)
  seats++
  if(!quorum(x)){
    assert(!possible(x,seal,'Seat the cylinder'))
    continue
  }
  sworn++
  click(seal,'Seat the cylinder','Lupe','Compare','Turn the key')
  click(seal,'Thirteen.')
  assert.equal(f.officer,mask&8?'alternate':'registrar')
  k.ledger=k.folio=1
  for(const id of elected){
    const action={brass:'convoy',chair:'original exemption',civil:'freed workers'}[id]
    assert.equal(attending(x,id),active.includes(id))
    if(active.includes(id))click('seat-'+id,action)
    else assert(!possible(x,'seat-'+id,action))
  }
  assert.equal(count(x),active.length)
  click(roll,'Call the roll')
  assert.equal(!!t.won_floor,active.length>=2)
  if(t.won_floor)winners++
  assert(!standing(x).open)
  checkBench(record(x))
}
assert.deepEqual([seats,sworn,winners],[32,24,12])
console.log('PASS 32 seat/office masks, 24 valid benches, 12 can reach two votes. Death never lowers the threshold.')
