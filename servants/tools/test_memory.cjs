'use strict'
// Each comparison starts just before a decision and follows the same clock,
// return trip and reload with and without that decision. Observable effects
// are a subsequent offer, a live district rule or a reaction, never its own ID.
const assert=require('node:assert/strict')
const {life,fixture}=require('./life_fixture.cjs')
const {build,address}=require('./opportunity_fixture.cjs')
const seen=new Set(), categories={}, errors=[]
function expect(kind,key,read,prepare=()=>{},after=0,visit){
  assert(!seen.has(key),key)
  seen.add(key)
  categories[kind]=(categories[kind]||0)+1
  const r=life.rows.get(key),e=life.news.get(r.later)
  const apply=take=>{
    const t=build(r)
    prepare(t)
    assert(t.can(key),'not offered')
    if(take)assert(t.choose(key).success)
    else t.api.work(r.minutes||0)
    t.api.work(after||e?.after||0)
    function returnAt(zone,source=t){
      return fixture({raw:JSON.parse(JSON.stringify(source.p)),zone,stats:t.values,skills:t.skills,traits:t.traits})
    }
    const x=returnAt(e?.where||visit||t.zone)
    x.engine.event('arrival',t.zone)
    const y=returnAt(visit||x.c.zone,x)
    if(take)assert(!y.can(key),'second claim')
    return !!read(y)
  }
  try{
    assert(!apply(false),'same result before')
    assert(apply(true),'absent after')
  }catch(err){errors.push([key,err.message.split('\n')[0]])}
}
function offers(group,k,next,setup,delay){
  const r=life.rows.get(next)
  expect(group,k,t=>t.can(next),t=>{
    const n=build(r)
    for(const [skill,floor] of Object.entries(n.skills))t.skills[skill]=Math.max(floor,t.skills[skill]||0)
    for(const [stat,v] of Object.entries(n.values))t.values[stat]??=v
    setup?.(t)
  },delay,address(r.who))
}
const relation=(k,id,line)=>expect('trust',k,t=>line.test(life.greetings.map(fn=>fn(t.c,id)).find(Boolean)||''),undefined,0,address(id))
expect('trust','pinFile',t=>t.s.valerieTrust)
expect('trust','oldTag',t=>t.s.bexCisternAlly)
offers('trust','clothBook','otherSignature',t=>{t.s.rep.followers=3})
offers('trust','bellHush','sendBoots',t=>{t.s.rep.stacks=3;t.p.caps=4})
offers('trust','shade','eyesWest')
offers('trust','shield','readCopy')
relation('informCot','followersMedic',/what time/)
relation('nameLoader','caravanMira',/enough help/)
relation('billEye','valerieMech',/Republic/)
relation('glassFraud','citizenPhyllis',/everything/)
for(const [k,next] of Object.entries({
  laundry:'fare',wringer:'warmTowel',hem:'dresserMet',rent:'frontDoor',
  ration:'hotWater',clerkPay:'receipts',warranty:'sixReturns',plated:'bearing',strapVial:'fileBite',chipClamp:'clampIn'
}))offers('service',k,next,k==='strapVial'?t=>{t.s.valerieTrust=true}:null,k==='wringer'?480:0)
for(const [k,flag] of Object.entries({
  strapLine:'annexAccess',gentle:'downtownCleared',rightHand:'vault8Access',jockey:'caravanUnderUnlocked',mirrorLock:'correctionsArmoryOpen'
}))expect('access',k,t=>t.s[flag])
expect('economy','clinicStamp',t=>t.c.d.feeLifted)
expect('economy','barStock',t=>t.c.book.labour===10)
offers('economy','fitLoop','welt')
offers('economy','loanInk','forty',t=>{t.p.caps=47})
offers('economy','weighedIn','localHaul')
for(const k of ['toolBond','chalkPeace','callBack'])expect('forgiveness',k,t=>!Object.values(t.p.npcCombat)[0].hostile)
expect('forgiveness','newPockets',t=>!t.s.caughtBy.fitter)
offers('forgiveness','runSoap','whitePaint',t=>{t.c.d.countKnuckles=t.c.d.testPipe=1})
offers('quest','pillow','wringer')
offers('quest','countKnuckles','testPipe')
offers('quest','hoist','roundTrip')
offers('quest','felt','ownName')
offers('quest','woodenFoot','heel')
expect('faction','weighHouse',t=>t.c.rep('ncr')>0&&t.c.rep('caravan')<0)
expect('faction','payPave',t=>t.c.rep('stacks')>0&&t.c.rep('caravan')<0)
expect('faction','duty',t=>t.c.rep('vaultCity')>0&&t.c.rep('stacks')<0)
expect('faction','wardPardon',t=>t.c.rep('followers')>0&&t.c.rep('vaultCity')<0)
expect('faction','copperSick',t=>t.c.rep('bos')>0&&t.s.haldenSawFrag)
expect('world','floatLatch',t=>t.s.connarLastStandLooted&&t.s.tapeOnly)
expect('world','glow',t=>t.s.manifoldStatus==='sabotaged')
expect('world','stolenHeart',t=>t.s.courtyardAutoDocFixed)
expect('world','ward',t=>t.s.joraFreed)
expect('world','squelch',t=>t.s.relaySilenced)
assert.deepEqual(errors,[])
console.log('PASS',seen.size,'paired persistent differences',categories)
