'use strict'
const assert=require('node:assert/strict')
const {life,fixture}=require('./life_fixture.cjs')
const {build}=require('./opportunity_fixture.cjs')
const bands={},span=new Set()
for(const r of life.rows.values())if(r.standing){
  const [side,low,high=10]=r.standing
  const t=build(r)
  assert(t.can(r.id),r.id)
  for(let n=-10;n<=10;n++){
    t.s.rep[side]=n
    assert.equal(t.can(r.id),n>=low&&n<=high,r.id+' '+n)
  }
  if(low<0&&high===-3){
    t.s.rep[side]=-3;t.s.witnessedMurders={[side]:1}
    assert(!t.can(r.id),side+' must not forgive murder')
    t.s.witnessedMurders={}
    const before=t.s.rep[side]
    assert(t.choose(r.id));assert(t.s.rep[side]>before)
  }
  span.add(side);(bands[side]??=new Set()).add(low)
}
assert.equal(span.size,6)
for(const side of span)assert.deepEqual([...bands[side]].sort((a,b)=>a-b),[-5,-2,1,3,6])
// Start at zero. Set known locations, items and skill thresholds, then earn
// every point through choices. These partial order proofs are not playthroughs.
function exercise(group,opts,prepare,steps,paid){
  const t=fixture(opts)
  prepare(t)
  const start=t.s.rep[group]
  assert.equal(start,0)
  const points=[]
  for(const key of steps.split(' ')){
    const res=t.choose(key)
    assert(res?.success,group+' could not do '+key)
    points.push(t.s.rep[group])
  }
  assert(points.at(-1)>=6,group+' '+points.join(','))
  const re=fixture({...opts,raw:JSON.parse(JSON.stringify(t.p))})
  assert(re.can(paid),group+' cannot claim '+paid)
  assert(re.choose(paid)?.success&&!re.can(paid))
  console.log(group,points.join(' '),paid)
}
exercise('vaultCity',{stats:{endurance:8,intelligence:3,luck:7}},({s,p})=>{
  s.tomaSaved=true;s.returnGauge=s.conduitOpened=true;p.foeXP=true;p.caps=40;s.day=2;p.clockMin+=1440;s.metBram=true
},'sightWires dayMark bigBoots oneFoot myPrints walkBack washPay rollTwin hoist roundTrip payPave nameLoader','officeEscort')
exercise('stacks',{stats:{strength:8,agility:7},skills:{smallGuns:50}},({s,p})=>{
  p.bag.soda=1;s.tomaSaved=s.metBram=true;s.day=2;p.clockMin+=1440
},'oneShirt fitLoop twiceCold hoist backLoad payPave bellHush pillow wringer','crateNight')
exercise('followers',{stats:{endurance:8},skills:{doctor:35,science:40}},({s,p})=>{
  s.conduitOpened=s.returnGauge=true;p.caps=30;s.valerieTrust=true
},'giveArm washPay newWrap pillow linSeat morgue strapVial fileBite','needlePass')
exercise('caravan',{stats:{endurance:8,strength:8},skills:{smallGuns:52}},({s,p})=>{
  s.metBram=true;s.day=2;p.clockMin+=1440
},'firstCover blued hoist proofBoot backLoad weighedIn','stakeFront')
exercise('ncr',{stats:{endurance:8,perception:6},skills:{bigGuns:34,energyWeapons:35}},({s,p})=>{
  p.bag.enclaveFragment=p.bag.reddingWaybill=1;s.waybillFound=s.raidLedgerCopied=true;p.bag.raidLedger=1
},'lug weighHouse plated openBarrel postage','publicName')
exercise('bos',{stats:{luck:7},skills:{outdoorsman:40}},({p})=>{
  p.bag.enclaveFragment=1
},'blindBooth seep copperSick shade eyesWest keepNames','shield')
console.log('PASS six constituencies, five gated bands each, all 21 scores per action, no pardon for murders')
