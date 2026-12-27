'use strict'
// Isolate each speaker, subject and changed fact. No requirements are
// inferred from the expressions under test. See qa_voices for the controls.
const assert=require('node:assert/strict')
const {window}=require('./life_fixture.cjs')
const {parts,conversation,lost}=window.Travellers
const places={tap:'maintenanceTunnels',grate:'vcOverflowCistern',holes:'chain',survey:'scales',
  box:'vcDowntown',fire:'stacksTenements',irrigation:'acres',scar:'vcOverflowCistern',
  clock:'vcCouncilChamber',land:'yard',road:'yard',salt:'square',drill:'works',bank:'under',
  floor:'harp',arms:'sector',hearth:'supper',train:'platform'}
const outcomes={ward:'filter',print:'board',order:'deal',wrench:'wheel',tip:'hush'}
const reports={dead:'tomaDead',paper:'tapeOnly',court:'rookBriefed',clerk:'della_personal',night:'bellRelayReported',
  voice:'kessHeardTape',strike:'gecko_stacks_cold',hands:'soldHands',title:'gecko_housing',cold:'gecko_stacks_cold'}
const always=['coin','beans','string','six','ink']
const spoken=new Set(),seen={}
for(const [id,v] of parts){
  let count=0
  for(const r of v.lines){
    const s={districtLife:{acts:{},outcomes:{}}},b=s.districtLife,k=r.key
    const cp={id,hp:28,maxHP:28},p={story:s,companion:cp,hp:45,maxHP:45}
    let low=false,z='processingGate'
    const visit={}
    const check=(q=p)=>conversation(q,z,visit,low)
    assert.equal(check().lines.includes(r),always.includes(k),k)
    if(places[k])z=window.SERVANTS_ZONES[places[k]]?places[k]:'mapper-'+places[k]
    if(reports[k])s[reports[k]]=true
    if(outcomes[k])visit.journal={taste:{state:'done',ending:outcomes[k]}}
    switch(k){
      case 'injury':cp.hp=12;break
      case 'crime':case 'witness':case 'theft':s.trailTalk={[id]:{lifted:true}};break
      case 'mira':b.acts.orderedOff=true;break
      case 'doctor':case 'clinic':s.chemDilemma='delivered';break
      case 'warrant':case 'guards':s.heat=5;break
      case 'cut':s.act1Outcome='gate';break
      case 'crowd':s.rep={stacks:4};break
      case 'gun':cp.weapon='huntingRifle';cp.weapons={huntingRifle:{rounds:0}};break
      case 'sale':if(id==='jora')b.acts.lockedDoor=true;else s.soldHands=true;break
      case 'toll':b.outcomes.hunter='splitPot';break
      case 'grain':case 'kernels':s.modoc_seed_corn='keep';break
      case 'fight':p.hp=12;break
      case 'mercy':b.outcomes.bed='wringer';break
      case 'betrayal':b.acts.nameLoader=true;break
      case 'board':s.murderOutcome='pouch';break
      case 'dawn':s.act1Outcome='bell';break
      case 'bleed':visit.flags={split:true};break
      case 'fence':visit.standing={watch:-3};break
      case 'dish':visit.flags={'g-crossout':true};break
      case 'labor':s.gecko_labor='free';break
      case 'fault':s.rep={ncr:-1};break
      case 'sign':case 'lesson':case 'toy':case 'finger':case 'numbers':low=true;break
    }
    const talk=check()
    assert(talk.lines.includes(r),id+'/'+k)
    const line=talk.read(r)
    assert(!spoken.has(line)&&line.length>25&&r.ask!==r.simple,id+'/'+k)
    spoken.add(line)
    for(const away of [{waitingZone:'vcMaintenance'},{dead:true},{downed:true},{hp:0}]){
      assert(!check({...p,companion:{...cp,...away}}))
    }
    talk.heard(r)
    assert(!check(JSON.parse(JSON.stringify(p))).lines.includes(r))
    count++
  }
  seen[id]=count
}
for(const [id,flag] of [['bex','chiefServant'],['kess','chiefServant'],['kess','soldHands'],['jora','soldHands']]){
  assert(!lost({},id)&&lost({[flag]:true},id))
}
assert(lost({dornResolved:'soldJora'},'kess'))
assert(!lost({dornResolved:'tricked'},'kess'))
assert.equal(spoken.size,76)
console.log('PASS companion conditions and one-use memory',seen)
