import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {setup} from './test_medical_clock_fixture.mjs'
import {validTreatmentTimers} from './saves.mjs'
import {travelTime} from './frontier/roads.mjs'
const c=readFileSync(new URL('../engine/core.js',import.meta.url),'utf8')
function span(a,b){
  const i=c.indexOf('function '+a+'('),j=c.indexOf('function '+b+'(',i+1)
  assert(i>=0&&j>i,a)
  return c.slice(i,j)
}
const script=new vm.Script([span('crippledMap2274','moveStepCost2274'),span('die16','baseStrength2274'),
  span('percentRoll2274','attemptSkill2274'),span('migrateTreatments2274','useRepairOnPump16'),
  span('isMechanicalTarget2274','defenseForType2274')].join('\n'))
function run(input={}){
  const g=setup({profile:{luck:5,endurance:5},...input}),s=g.state
  Object.assign(g,{rank:0,awardXP21:n=>s.xp=(s.xp||0)+n,canManage:()=>true,perkRank2274:k=>k==='healer'?g.rank:0,
    warn:x=>{g.warning=x},skillVal16:()=>50,companionsPresentHere2274:()=>g.allCompanions2274().filter(c=>!c.offMap),
    companionPresentHere:()=>s.companion,withinReach:t=>!t.blocked,approachSkill:()=>{g.walk=true},
    takeCopies2274:(s,id)=>{s.bag[id]--;return []},loose16:(s,id)=>s.bag[id],queueMicrotask})
  g.window.ACTIVE_ZONE_ID='ward'
  script.runInContext(g)
  return g
}
const dice=(...v)=>()=>{assert(v.length,'unplanned draw');return v.shift()}
const ranks=[[0,1,5,4,10],[1,5,15,8,20],[2,9,25,12,30]]
test('P13.01 three successful applications hold through shift, midnight, 24:00, 24:59. Release at 25:00',()=>{
  const g=run({clockMin:1395,hp:1,maxHP:200}),s=g.state
  const r=g.useFirstAid16('self',null,dice(.99));assert.equal(r.healed,0)
  assert.equal(g.treatmentSlots2274('firstAid'),3)
  const start=g.gameTicks2274()
  for(let i=0;i<3;i++)g.useFirstAid16('self',null,()=>.1)
  assert.equal(g.treatmentSlots2274('firstAid'),0);assert.equal(g.treatmentSlots2274('doctor'),3)
  const h=run(structuredClone(s))
  for(const minutes of [360,1440,1499,1500]){
    h.advanceTicks2274(start+minutes*600-h.gameTicks2274())
    assert.equal(h.treatmentSlots2274('firstAid'),Number(minutes===1500))
  }
  h.useFirstAid16('self',null,()=>.1)
  assert.equal(h.state.treatmentHistory.firstAid.length,3)
  assert(validTreatmentTimers(h.state))
  for(const times of [[0,0,0,0],[-1],[2,1],[NaN]])assert(!validTreatmentTimers({...h.state,treatmentHistory:{doctor:times}}))
  const old=run({firstAidUses:1,doctorUses:2})
  old.refreshTreatments2274()
  assert.deepEqual([old.state.firstAidUses,old.state.doctorUses],[1,3])
})
test('P13.02 two companions, selected downed patient, detached, robot, dead and blocked cases',()=>{
  const a={id:'jora',hp:3,maxHP:30},b={id:'bex',hp:0,downed:true,maxHP:40}
  const g=run({companion:a,party:[b]}),s=g.state
  g.useFirstAid16(b,null,dice(0,.99));assert.deepEqual([s.hp,a.hp,b.hp,b.downed],[20,3,5,false])
  const stamp=g.gameTicks2274()
  for(const key of ['dead','robot','hostile','offMap','blocked']){
    b[key]=true;g.useDoctor16(b,null,dice());delete b[key]
  }
  assert(g.walk);assert.equal(g.gameTicks2274(),stamp)
  const resident={id:'med',key:'ward:med',isNpc:true,zoneId:'ward',hp:5,maxHP:7}
  s.npcCombat={[resident.key]:resident}
  g.useFirstAid16({...resident},null,dice());assert.equal(resident.hp,5)
  g.useFirstAid16(resident,null,dice(0,.99));assert.equal(resident.hp,7)
})
test('P13.03 and .04 healing endpoints, cap, price and actual XP for both skills at Healer ranks 0–2',()=>{
  for(const [rank,lo,hi,dlo,dhi] of ranks)for(const [use,min,max,xp,time] of [
    ['useFirstAid16',lo,hi,25,30],['useDoctor16',dlo,dhi,50,60]]){
    for(const [draw,want] of [[0,min],[.9999,max]]){
      const g=run();g.rank=rank
      const r=g[use]('self',null,dice(0,draw))
      assert.deepEqual([r.healed,r.xp,r.elapsed,g.state.hp],[want,xp,time*600,20+want])
    }
    const g=run({hp:119})
    assert.equal(g[use]('self',null,dice(.01,.99)).healed,1)
    const again=g[use]('self',null,dice())
    assert.equal(again.xp,0);assert.equal(g.state.xp,xp)
    assert.equal(again.elapsed,time*600)
  }
})
test('P13.04 eyes, left arm, right leg then HP. Only actual repairs use slots. Venom remains.',()=>{
  const g=run({bag:{doctorsBag:1},crippled:{eye:true,leftArm:true,rightLeg:true},poison:900,poisonSeconds:450,hp:60,maxHP:90})
  const r=g.useDoctor16('self','doctorsBag',dice(.7,.9,.6,.4,.5,.8))
  assert.deepEqual(Array.from(r.rolls,a=>[a.part,a.chance,a.ok]),[['eye',75,true],['leftArm',75,false],['rightLeg',75,true],['hp',50,true]])
  assert(g.state.crippled.leftArm&&!g.state.crippled.eye&&!g.state.crippled.rightLeg)
  assert.equal(g.state.poison,898);assert.equal(g.state.doctorUses,1)
  assert.equal(r.healed,7);assert.equal(r.minutes,240);assert.equal(r.xp,150)
  assert(r.interrupted);assert.equal(r.elapsed,4500)
})
test('P13.05 standard and advanced kit only on deliberate use, one-in-ten depletion, no free treatment',()=>{
  for(const [id,chance] of [['firstAidKit',75],['fieldMedicKit',95]]){
    for(const draw of [.0999,.1]){
      const g=run({bag:{[id]:1}})
      assert(!g.goods[id].heal)
      const r=g.useFirstAid16('self',id,dice(.72,0,draw))
      assert.equal(r.rolls[0].chance,chance);assert.equal(r.spent,draw<.1)
      assert.equal(g.state.bag[id],Number(draw>=.1))
      const noKit=g.useFirstAid16('self',null,dice(.72))
      assert.equal(noKit.healed,0)
      const at=g.gameTicks2274()
      g.useDoctor16('self',id,dice());assert.equal(g.gameTicks2274(),at)
      if(r.spent){g.useFirstAid16('self',id,dice());assert.equal(g.gameTicks2274(),at)}
    }
  }
})
test('P13.06 two overlapping Super Stimpaks survive a save and debit their patient on separate seconds',()=>{
  const g=run({hp:10,maxHP:200,bag:{super:3}}),s=g.state
  g.consume(s,'super');g.advanceTicks2274(300);g.consume(s,'super')
  assert.equal(s.hp,160);assert.equal(s.superBacklash.length,4)
  g.advanceTicks2274(300);assert.equal(s.hp,157)
  const h=run(structuredClone(s))
  for(const hp of [154,148,142]){h.advanceTicks2274(300);assert.equal(h.state.hp,hp)}
  h.state.hp=200;h.consume(h.state,'super')
  assert.equal(h.state.bag.super,1);assert.equal(h.state.superBacklash.length,0)
  const t={hp:20,maxHP:20,id:'ally'}
  h.state.companion=t;h.patientItem2274('super',t);h.advanceTicks2274(1200)
  assert.equal(t.hp,11);assert.equal(h.state.hp,200)
})
test('P13.07 one defeat at exact lethal tick on wait, book length and partial travel. No later effects.',async()=>{
  for(const source of ['venom','backlash','radiation'])for(const route of ['rest','book','journey']){
    const g=run({hp:1,...(source==='venom'?{poison:2,poisonSeconds:27}:{superBacklash:[{targetKey:'player',dmg:3,seconds:27}]})})
    if(source==='radiation'){
      g.state.superBacklash=[]
      g.state.rads=600
      g.checkRadiation2274(g.state,dice(0,0))
      g.advanceTicks2274(240*600-270)
    }
    let panels=0,loads=0
    g.show=(h,title,copy,buttons)=>{panels++;assert.match(title,/died/);buttons[0][1]()}
    g.window.openFieldRecords2274=()=>loads++
    const start=g.gameTicks2274(),leg={done:0}
    if(route==='rest')g.restAlarm2274(120)
    if(route==='book')g.advanceClock21(360)
    if(route==='journey'){travelTime(leg,g.state,20,n=>g.advanceClock21(n));assert.equal(leg.partialTicks,270)}
    g.advanceClock21(600);await Promise.resolve()
    assert.deepEqual([g.gameTicks2274()-start,g.state.hp,panels,loads],[270,0,1,1])
  }
})
test('P13.08 injured at full HP, failed work, interruption and a healed patient never award free XP',()=>{
  const g=run({hp:30,maxHP:30,crippled:{rightArm:true},superBacklash:[{targetKey:'player',dmg:3,seconds:20}]})
  let r=g.useDoctor16('self',null,dice(.99));assert.equal(r.elapsed,200);assert.equal(r.xp,0)
  assert.equal(g.state.doctorUses,3);assert(g.state.crippled.rightArm)
  g.state.hp=g.state.maxHP
  r=g.useDoctor16('self',null,dice(.1))
  assert.deepEqual([r.healed,r.xp,r.minutes,g.state.doctorUses],[0,50,120,2])
  assert(!g.state.crippled)
  g.useDoctor16('self',null,dice());assert.equal(g.state.xp,50)
})
test('P13.05 Doctor bag depletion and robot Repair tool on the same wound',()=>{
  const g=run({hp:30,maxHP:30,bag:{doctorsBag:1,superToolKit:1},crippled:{leftLeg:true}})
  const fixed=g.useDoctor16('self','doctorsBag',dice(.72,.01))
  assert.equal(fixed.rolls[0].chance,75)
  assert(fixed.spent);assert.equal(g.state.bag.doctorsBag,0);assert.equal(fixed.xp,50)
  const clock=g.gameTicks2274()
  g.useDoctor16('self','doctorsBag',dice());assert.equal(g.gameTicks2274(),clock)
  const t={robot:true,zoneId:'ward',hp:6,maxHP:20,crippled:{leftLeg:true},slow:true}
  g.useDoctor16(t,null,dice());assert.equal(g.gameTicks2274(),clock)
  const result=g.repairPatient2274(t,g.goods.superToolKit.repairBonus,dice(.89,.89,.99))
  assert.equal(result.fixed,1);assert(!t.slow);assert.equal(t.hp,16)
  assert.equal(g.gameTicks2274()-clock,60*600)
  assert.equal(g.state.bag.superToolKit,1)
})
