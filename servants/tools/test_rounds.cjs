'use strict'
const {life,fixture,window}=require('./life_fixture.cjs')
const {cases,offer}=window.DistrictRounds
const {address}=require('./opportunity_fixture.cjs')
const assert=require('node:assert/strict')
function patient(h,roll=1){
  const zone=address(h.who), t=fixture({zone,roll}), {s,c:{d,met}}=t
  const flags={glare:'audited',loopGrip:'metMarta',ringing:'metPell',greenThumb:'metBram',
    lampHead:'tunnelsDiscovered',hotEye:'metValerie',bootTop:'metCass',barRag:'metCurtis',doubleGlass:'metHalden'}
  if(flags[h.id])s[flags[h.id]]=true
  if(h.id==='lastBlock')d.pillow=1
  if(h.id==='lipRead')d.countKnuckles=1
  if(h.id==='slingCheck')s.tomaSpokeStacks=s.tomaSaved=true
  if(h.id==='ropeGuard')s.metBram=d.hoist=1
  if(h.id==='wetCuff')met.barracksServant={at:t.p.clockMin,count:1}
  const actor={id:h.who,hp:24,maxHP:24,zoneId:zone}
  return {t,actor,zone}
}
if(require.main===module){
  for(const h of cases.values()){
    for(const roll of [1,100]){
      const {t,actor,zone}=patient(h,roll)
      const {p,c}=t, k=h.skill+'Uses'
      for(const blocked of [{dead:true},{hostile:true},{shaken:true},{hp:23},{zoneId:'other'}]){
        assert(!offer(c,{...actor,...blocked},h.skill),h.id)
      }
      assert(!offer(c,actor,h.skill==='doctor'?'firstAid':'doctor'))
      const left=p[k], clock=p.clockMin
      const view=()=>offer(c,actor,h.skill)
      const base=view()
      p[k]=0
      assert(view().empty&&!life.choose(c,base.row))
      p[k]=left
      const kit=h.skill==='doctor'?'doctorsBag':'fieldMedicKit'
      p.bag[kit]=1
      assert.equal(view().row.roll[1]-base.row.roll[1],kit==='doctorsBag'?20:40)
      const result=life.choose(c,view().row)
      assert.equal(result.success,roll===1)
      assert.equal(p.clockMin-clock,h.minutes)
      assert.equal(p[k],left-1)
      assert.equal(p.bag[kit],1)
      assert(!life.choose(c,base.row))
      const re=fixture({raw:JSON.parse(JSON.stringify(p)),zone})
      assert(!offer(re.c,actor,h.skill))
      assert.equal(re.c.d[h.id],roll===1?1:-1)
      if(h.id==='lastBlock')assert.equal(re.can('morgue'),roll===1)
      if(h.id==='lipRead')assert.equal(re.can('whitePaint'),roll===1)
      if(h.id==='sickDesk')assert.equal(!!re.s.barkusDistracted,roll===1)
    }
  }
  assert.equal(cases.size,15)
  console.log('PASS',cases.size,'patients. Both rolls, kits, charge, fatigue, cost, no repeat, three alternate opportunities')
}
module.exports={cases,patient}
