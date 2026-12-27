'use strict'
// Only count a route with a different transaction, clock, disposition,
// public record or later playable response. No points for new wording, the
// chosen action key, XP by itself, or the two ways to slip a seal through.
const {life,fixture}=require('./life_fixture.cjs')
const {build}=require('./opportunity_fixture.cjs')
const assert=require('node:assert/strict')
const groups=[
 ['Under the awning','binding injection shoulder laundry whistle',t=>t.s.tomaSaved],
 ['Second bed','morgue wringer hem rent winter press windowSleep',t=>!!t.c.q.bed],
 ['Five fingers','light tether duty',t=>!!t.c.q.signs],
 ['Dry return','ration hold clerkPay washPay',t=>t.s.returnPaid&&t.s.annexArmoryOpen],
 ['Ledger impression','filers pegSeal deadSeal',t=>t.s.sealDelivered],
 ['Manifold','wade line glow fuse',t=>t.s.manifoldStatus],
 ['Fever packs','triage warranty loadCold',t=>!t.p.bag.autoDocMeds&&t.s.chemDilemma!=='smuggled'],
 ['Cell B','surety ward double roller yellow underSheets',t=>t.s.joraFreed],
 ['Bounty','secondFee backstop splitPot',t=>t.s.dornResolved==='withdrawn'],
 ['Patron papers','brassFace badNumber slideRule',t=>t.s.patronCharterFound&&t.p.bag.patronCharter===1],
 ['Citizen’s Walk','corroborate wardPardon pouch',t=>t.s.murderStage===2&&t.s.murderOutcome],
 ['Relay','straps echo dryGully squelch silverWrap',t=>t.s.relaySilenced],
 ['Freight','weighedIn ownCut payPave shutUp countFair',t=>!!t.c.q.freight],
 ['Teamsters’ bet','heel spread eyesFront holdUp softWear',t=>!!t.c.q.soles]
]
const diff=(a,b)=>Object.fromEntries([...new Set([...Object.keys(a),...Object.keys(b)])].sort().map(k=>[k,(b[k]||0)-(a[k]||0)]).filter(([,n])=>n))
const rows={}
for(const [name,list,done] of groups){
  const spent=new Set(), ids=list.split(' ')
  rows[name]=[]
  for(const id of ids){
    const r=life.rows.get(id),t=build(r),p=t.p,b=structuredClone(p)
    assert(!done(t),id)
    assert(t.choose(id)?.success,id)
    assert(done(t),id)
    const delta={items:diff(b.bag,p.bag),standing:diff(b.story.rep,p.story.rep),count:diff(b.story.solidarity,p.story.solidarity),
      minutes:p.clockMin-b.clockMin,caps:p.caps-b.caps,heat:t.s.heat-b.story.heat,karma:t.s.karma-b.story.karma}
    const signature=JSON.stringify(delta)
    assert(!spent.has(signature),'duplicate economic and social outcome '+id)
    spent.add(signature)
    const loaded=fixture({raw:JSON.parse(JSON.stringify(p)),zone:t.zone,stats:t.values,skills:t.skills})
    assert(done(loaded))
    assert.equal(loaded.p.xpEarned-b.xpEarned,r.xp||0,id)
    if(r.quest)for(const other of life.rows.values())if(other.quest===r.quest)assert(!loaded.can(other.id),id+' -> '+other.id)
    assert(!loaded.choose(id))
    rows[name].push({id,speaker:r.who,xp:r.xp||0,...delta})
  }
}
for(const k of ['knife','doorLog','autopsy']){
  const t=build(life.rows.get('pouch'))
  delete t.s.murderClues[k]
  assert(!t.can('pouch'))
}
for(const k of ['splitPot','secondFee','backstop']){
  const t=build(life.rows.get(k))
  assert(t.choose(k).success)
  const answers=['burnCard','tellKin','safeAngle']
  assert.equal(answers.filter(t.can).length,1)
}
for(const returned of [false,true]){
  const t=build(life.rows.get('tillSpring')),before=t.p.caps
  t.choose('tillSpring')
  assert.equal(t.p.caps,before+9)
  if(returned)assert(t.choose('paidSalt'))
  t.api.work(76);t.engine.event('arrival')
  assert(!t.can('paidSalt')&&!t.can('tillSpring'))
  assert.equal(t.p.caps,before+(returned?0:9))
  assert.equal(!!t.c.d.shortTill,!returned)
}
if(process.argv[2])require('node:fs').writeFileSync(process.argv[2],JSON.stringify(rows,null,2))
console.log('PASS',Object.values(rows).flat().length,'distinct transactions across',groups.length,'district stories,',Object.values(rows).filter(g=>g.length>=5).length,'with 5+')
