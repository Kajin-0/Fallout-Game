// Branch evidence. Each trial starts from an explicit watch-one condition,
// follows the engine's responders to a last action, then verifies the record.
// Companion presence, previously found exhibits and prior decisions here
// are setup. They are not counted as journeys or as additional inventory.
import assert from 'node:assert/strict'
import {clerk} from './charter_driver.mjs'
import {checkBench} from './frontier/charter/proof.mjs'
import {costs} from './frontier/charter/oath.mjs'
import {standing} from './frontier/charter/settle.mjs'
import {feeds} from './frontier/charter/current.mjs'
import {count} from './frontier/charter/watch.mjs'

const tried=new Set()
const gateRecord=x=>({state:x.s,road:x.r,field:{visit:x.v}})
function summoned(companion=null){
  const x=clerk(null,{profile:{name:'Twelve'},companion:companion?{id:companion,hp:43}:null})
  const {k,t,f,r,at}=x
  Object.assign(k,{'map-one':1,'map-two':1,'map-three':1,case:1,counterfoil:1})
  Object.assign(t,{modoc_leased_freed:true,v26_counterfoil:true,oren_status:'hidden'})
  Object.assign(f,{'m-lease':'hidden','return-die':true,truck:'rescued'})
  r.work.vault=r.filed
  r.known.vault=true
  at('city','stones')
  return x
}
function completed(x,reason,ending){
  checkBench(gateRecord(x))
  assert.equal(x.f.settlement,ending)
  assert.equal(x.e.securedAt-x.e.bellAt,1440)
  assert.equal(tried.has(reason),false)
  tried.add(reason)
  console.log('branch',tried.size,reason,'→',ending)
}
const room='heels-at-chamber-relay',bench='heels-at-auction-lectern'
function swear(x,id){
  const {click,t,f,k}=x
  const [name,place,cost]=costs[id]
  const quote=click(room,'seat the cylinder',name)
  assert(quote.text.includes(cost))
  assert(!f.oath)
  click(room,'seat the cylinder',name,'compare','turn the key')
  assert.equal(f.matched,place)
  click(room,'Lot #09')
  assert.equal(t.tenant_tag,'Lot #09')
  assert.equal(t.witness,id)
  assert.equal(t.witness_cost,cost)
  assert(k.civic&&!count(x))
}
function rails(x,w){
  x.click('stones-gate','who can','freed workers','Niles','back to','soup pails')
  x.at('city','heels')
  swear(x,w)
}
function file(x,tear=false){
  const {click,f}=x
  assert(count(x)>=2)
  x.at('city','salver')
  click('salver-gate','flywheel')
  x.at('city','heels')
  click(bench,'call the roll')
  assert(f.stayed&&!x.e.dispatch)
  x.at('city','salver')
  click('salver-meal','Pin the breaker')
  x.at('city','heels')
  click(bench,'Pick up',tear?'Give her':'Keep walking')
  assert.equal(!!x.t.books_published,!tear)
  assert.equal(!!x.f.torn,tear)
}
function prep(id){
  const companion=['g-mort','bex','jora','kess','vern'].includes(id)
  const x=summoned(companion?id:null)
  const {v,t,f}=x
  if(companion){
    v.seen[id]=1
    if(id==='jora')t.joraFreed=true
  }else if(id==='ada'){
    v.seen.ada=1
    f['emil-named']=f['ada-covered']=true
  }else if(id==='stark'){
    v.seen.posting=1
    x.k['pay-token']=1
    x.click('posting','Reno pay')
  }else if(id==='salma'){
    v.seen['wash-count']=1
    x.click('wash-count','laundry')
  }else{
    v.seen['m-lupe']=1
    t.lupe_witness_ready=true
  }
  return x
}
for(const id of ['g-mort','bex','jora','kess','vern','ada','stark','salma']){
  const x=prep(id)
  x.k.print=1
  rails(x,id)
  x.click('seat-chair','intake scan')
  x.click('seat-civil','freed workers')
  file(x)
  if(id==='ada')assert(x.t.clinic_water_lost)
  else if(id==='stark')assert(x.t.stark_relieved)
  else if(id==='salma')assert(x.t.salma_dispossessed)
  else assert(x.t['bond_'+id])
  completed(x,'oath at cost of '+costs[id][2],'open')
}

// A past receipt is valid only for the original witness and exact place.
// Exercise all nine signatures through the same two watches used in play.
const previous={
  lupe:'The Crane farm and nine years under a borrowed name.',
  ada:'Her family’s borrowed water claim.',
  stark:'His command. The Core watch could go to paid men.',
  bex:'Safe passage at the Gate.',
  jora:'Her family’s names go to Acquisition.',
  kess:'One safe house, including its address.',
  'g-mort':'The county reopens a fraud case.',
  vern:'His pension claim.',
  salma:'Her borrowed ration card and bunk.'
}
for(const [id,line] of Object.entries(previous)){
  const x=prep(id)
  rails(x,id)
  x.t.witness_cost=line
  checkBench(gateRecord(x))
  assert.equal(x.t.witness_cost,line)
  for(const [other,text] of Object.entries(previous)){
    if(other===id)continue
    x.t.witness_cost=text
    assert.throws(()=>checkBench(gateRecord(x)),/Unmatched testimony/)
  }
  for(const alteration of [undefined,'',line+' ']){
    x.t.witness_cost=alteration
    assert.throws(()=>checkBench(gateRecord(x)),/Unmatched testimony/)
  }
  x.t.witness_cost=line
  x.f.matched='elsewhere'
  assert.throws(()=>checkBench(gateRecord(x)),/Unmatched testimony/)
}
console.log('PASS Nine historical oaths, 72 cross-witness, 27 missing or edited costs and nine false addresses')

const concessions=[
  ['brass','orders','hit orders',x=>x.k['hit-orders']=1],
  ['brass','vern','Vern testify',()=>{}],
  ['brass','transit','transit',x=>x.e.cass=true],
  ['chair','box','black box',x=>x.k['black-box']=1],
  ['chair','page','original exemption',x=>x.k.folio=1],
  ['chair','dates','two death',x=>x.k.carbon=x.k.inhalation=1],
  ['chair','favor','favor',x=>x.t.rookBriefed=true],
  ['chair','fitch','paymaster',x=>x.t.fitchWitness=true],
  ['chair','turn','back to the bench',x=>x.k.folio=1],
  ['civil','cells','recording',x=>x.t.kessHeardTape=x.t.pellHeardTape=x.t.martaHeardTape=true]
]
for(const [seat,tag,word,source] of concessions){
  const x=prep(tag==='vern'?'vern':'lupe')
  source(x)
  rails(x,tag==='vern'?'vern':'lupe')
  if(tag!=='vern')x.click(seat==='civil'?'seat-chair':'seat-civil','bind this')
  else x.click('seat-civil','freed workers')
  if(tag==='turn')x.click('seat-curve','original punch','split')
  x.click('seat-'+seat,word)
  assert.equal(x.f['vote-'+seat],tag)
  if(tag==='transit')assert(!x.e.cass)
  const torn=tag==='page'
  file(x,torn)
  assert.equal(x.t.public_evidence[seat],['page','dates','cells','orders','box'].includes(tag)?tag:undefined)
  completed(x,seat+' '+word,torn?'shadow':'open')
}

for(const [method,approach,seed] of [
  ['jack','flooded',x=>x.k.notice=x.k.facsimile=1],
  ['crew','Trix',x=>x.s.skills={repair:6}],
  ['weld','inspection',x=>x.s.bag.laserRifle=1],
  ['arm','inspection',x=>{x.t.modoc_leased_freed=false;x.f.truck='lost';x.f['v-cede']=true;x.e.hold=true}]
]){
  const x=summoned(method==='crew'?'bex':null)
  const {f,click,s,k}=x
  s.skills={repair:58}
  seed(x)
  click('stones-alarm','Seat the counterfoil')
  click('downpipe-valve','Flywheel brake','Block the crossing')
  click('downpipe-valve',approach)
  for(const id of feeds(x))click('ceramics-'+id,method==='crew'?'Ground it':'Bypass')
  click('ceramics-riser','Bring the load')
  if(method==='jack')click('accumulator-order','bond facsimile','Give them time','Slide in')
  click('accumulator-whistle','both dead')
  click('accumulator-wheel',({jack:'service jack',arm:'Vent',weld:'Weld',crew:'Ask a crew'})[method])
  assert.equal(f.diverted,method)
  if(method==='crew')assert.equal(s.hp,55)
  if(method==='weld')assert(!s.bag.laserRifle)
  if(method==='jack')assert(k['jack-handle']&&!k.notice&&f.spared&&!f['guard-loss'])
  if(method==='arm')assert.equal(s.crippled,'arm')
  click('knife-last','seal the breaker')
  if(method==='arm')assert.deepEqual(standing(x),{open:false,shadow:true,bell:false,annex:false,chief:false})
  click('pact','Seal the books',method==='arm'?'public water boxes':'night drivers')
  completed(x,approach+' and '+method,'shadow')
}

for(const loss of ['flood','gunner','ward']){
  const x=summoned(loss==='gunner'?'jora':null),{f,t,click}=x
  click('stones-alarm','Seat the counterfoil')
  click('washback-alarm','Tear out')
  assert.equal(x.s.hp,47)
  click('stretcher-steel','everybody',loss==='ward'?'Blow':'second bell')
  if(loss==='ward')x.d['wet-hire']=true
  click('sluice-stock',loss==='ward'?'gunner’s rail':'Scald')
  if(loss==='flood'){
    click('sluice-relief','take everybody')
    click('knife-kill','break the glass','red lever')
    assert(t.inner_ward_lost&&!t.sneedDead&&f.dump&&!standing(x).bell)
    click('pact','Seal the books','night drivers')
  }else{
    click('sluice-relief','Leave Sneed')
    click('millroom-hook','Scrap')
    click('millroom-speaker','Vote against')
    assert.equal(f['della-hand'],loss==='gunner')
    assert.equal(!!t.inner_ward_lost,loss==='ward')
  }
  completed(x,'alarm by hand, loss '+loss,loss==='flood'?'shadow':'bell')
}

for(const [entry,key,seal,prepare] of [
  ['baton','Haskell','Replace',x=>x.d['watch-hire']=x.d['guard-roll']=true],
  ['co-signature','Lindqvist','sign beside',x=>{x.k.command=1;x.f['v-sign']='Lindqvist'}],
  ['payroll','Haskell','destroy',x=>x.f['borrowed-key']=x.f['watch-pay']=x.f['trucks-kept']=true],
  ['pass','Haskell','destroy',x=>x.f.clara='pass'],
  ['Reverse','Haskell','Replace',x=>x.s.skills={science:58}],
  ['Bishop','Haskell','auction',x=>{x.t.fullBroker=true;x.f['made-cut']=true}],
  ['Buy the change','bench','hearing',x=>{x.k.ledger=x.k.notice=1}]
]){
  const x=prep('ada'),{click,f,t}=x
  prepare(x)
  click('stones-alarm','Seat the counterfoil')
  click('paygate-wages',entry)
  if(key==='bench'){
    click('spans-lever','Call the Registrar')
    x.at('city','heels')
    swear(x,'ada')
    click('seat-brass','assay')
    click('seat-chair','bind this')
    click(bench,'call the roll')
    assert(t.won_floor&&!f.withdrawn)
    click('service','Restoration','Give them time','Slide in')
  }else{
    click('spans-lever',x.d['guard-roll']?'brake':['Reverse','co-signature'].includes(entry)?'Switch the seals':'hostage')
    click('spans-slot','second key to '+key,'both keys')
    assert.equal(f['co-key'],key==='Haskell'?'Voss':key)
    assert.equal(!!t.voss_share,key==='Haskell')
    assert(f.withdrawn&&!t.won_floor)
  }
  if(seal==='destroy'){
    click('governor-wall','Destroy the office')
    assert(!standing(x).chief)
    if(entry==='pass'){
      click('pact','Reconcile','Show the clean','Meet the first')
      click('stones-gate','Walk the first')
    }else click('pact','Seal the books','night drivers')
    completed(x,entry+' '+seal,entry==='pass'?'annex':'shadow')
  }else{
    click('governor-wall','Take control','Disable')
    if(seal==='auction'){
      click('governor-wall','auction')
      click(bench,'Let him go','water','freight','close the bidding','premium','hammer')
      assert(f.bids===2&&!f.monopoly&&f['guns-spent'])
    }else if(seal==='hearing')click(bench,'Pick up','Keep walking')
    else click('governor-wall',seal)
    completed(x,entry+' '+key+' '+seal,seal==='hearing'?'open':'chief')
  }
}
assert.equal(tried.size,32)
console.log('PASS 32 alternate late-game courses through settlement in isolated dialogue fixtures.')
