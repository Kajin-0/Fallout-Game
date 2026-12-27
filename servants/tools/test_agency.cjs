'use strict'
// One principal per transaction. Fifteen threads can point at the same
// negotiation, but a second way of reaching it never earns a second count.
const assert=require('node:assert/strict')
const {life,fixture,window}=require('./life_fixture.cjs')
const {build,stats,address}=require('./opportunity_fixture.cjs')
const recipe=k=>life.rows.get(k)
const restore=(p,zone)=>fixture({raw:JSON.parse(JSON.stringify(p)),zone})
const terms={
  pay:{halfFare:3,piecemeal:4,washPay:14,courierRate:6,postage:72,reliefList:10,weighedIn:3,freightLien:11,glassFraud:11,lastPost:13},
  service:{barStock:0,forty:-40,sendBoots:-3,clinicStamp:0,tradeMark:-6},
  goods:{sellBlue:28,washDose:15,wrongCow:7,billEye:19,dryRail:-13},
  standing:{hisName:0,rollTwin:55,nameLoader:0,wetLaundry:0,keepNames:0},
  debt:{bindBill:60,receiptAsh:-12,paidPart:-9,bearRefund:-11,tapper:0}
}
const receipts=[]
for(const [category,list] of Object.entries(terms))for(const [id,total] of Object.entries(list)){
  const r=recipe(id),t=build(r),p=t.p
  if(id==='tapper')assert.equal(r.bargain,'favor')
  else assert.equal(r.bargain,category)
  if(total<0){
    p.caps=-total-1
    const frozen=JSON.stringify(p)
    assert(!t.choose(id))
    assert.equal(JSON.stringify(p),frozen)
    p.caps++
  }
  const b=structuredClone(p)
  assert(t.choose(id)?.success,id)
  assert.equal(p.caps-b.caps,total,id)
  if(category==='goods')assert(r.take||r.give)
  for(const [key,n] of Object.entries(r.take||{}))assert.equal((b.bag[key]||0)-(p.bag[key]||0),n,id)
  for(const [key,n] of Object.entries(r.give||{}))assert.equal((p.bag[key]||0)-(b.bag[key]||0),n,id)
  for(const [key,v] of Object.entries(r.rep||{}))assert.equal(t.s.rep[key],(b.story.rep[key]||0)+v,id)
  if(id==='barStock')assert.equal(t.c.book.labour,10)
  if(id==='keepNames')assert(t.s.bosRecognized&&p.bag.enclaveHolodisk===1)
  if(id==='clinicStamp'||id==='sendBoots')assert(t.c.book.due[r.later]>p.clockMin)
  if(id==='tapper')assert(t.s.redCaught)
  if(id==='postage'||id==='bindBill'){
    assert(t.s.bountyWaybill)
    p.bag.reddingWaybill=1
    assert(!t.can('postage')&&!t.can('bindBill'))
  }
  const {s,can,choose,p:loaded}=restore(p,t.zone)
  for(const [key,value] of Object.entries(r.set||{}))assert.equal(s[key],value)
  const before=JSON.stringify(loaded)
  assert(!choose(id))
  if(r.quest)for(const other of life.rows.values())if(other.quest===r.quest)assert(!can(other.id))
  assert.equal(JSON.stringify(loaded),before)
  receipts.push({category,id,who:r.who,caps:total,minutes:p.clockMin-b.clockMin})
}
assert.equal(new Set(receipts.map(r=>r.id)).size,30)
console.log('PASS settlement terms',JSON.stringify(terms))
// A single changed sense/skill changes the observation. Even if the less
// perceptive character catches up before the conversation, they must still
// go back and look. Compare both characters with the same later build.
const {entries,inspect}=window.DistrictDetails
const effects=[]
for(const row of life.rows.values()){
  if(!row.sight)continue
  const obj=entries.get(row.sight)
  if(obj.clue!=='*')continue
  const [k,n]=obj.extra
  for(const high of [true,false]){
    const t=build(row),p=t.p
    delete t.c.book.sights
    const value=n-(high?0:1)
    const view=fixture({zone:obj.zone,raw:p,stats:{[stats[k]]:value},skills:{[k]:value}})
    assert.equal(inspect(view.c,row.sight),high?obj.extra[2]:obj.examine,row.sight)
    const there=restore(view.p,t.zone)
    assert.equal(there.can(row.id),high,row.id)
    assert.equal(!!there.choose(row.id),high,row.id)
  }
  effects.push([row.sight,row.id])
}
// In these cases the discovery is in dialogue or on a working machine.
// Allow the two builds to make the same intervening trip and preparations.
for(const [source,next] of [['foot','morgue'],['kin','secondFee'],['glisten','wetStones'],
    ['shipNoise','chipClamp'],['strapVial','fileBite'],['lampScout','feedBack']]){
  const r=recipe(source),follow=recipe(next)
  for(const low of [false,true]){
    const first=build(r,{badSkill:low,badStat:low})
    assert.equal(!!first.choose(source),!low,source)
    const second=build(follow)
    delete second.c.d[source]
    if(first.c.d[source])second.c.d[source]=first.c.d[source]
    const u=fixture({raw:second.p,zone:address(follow.who),stats:second.values,skills:second.skills})
    assert.equal(u.can(next),!low,next)
    assert.equal(!!u.choose(next),!low,next)
  }
  effects.push([source,next])
}
assert(effects.length>=15)
console.log('PASS matched build discoveries changing later actions',effects.length,JSON.stringify(effects))
if(process.argv[2])require('node:fs').writeFileSync(process.argv[2],JSON.stringify({receipts,effects},null,2))
