import {setup} from './test_medical_clock_fixture.mjs'
import {reserveApproach} from './frontier/formations.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './field.mjs'
import {bestTracker,reserve,validNotice,spottingXP} from './frontier/detection.mjs'

function makeFieldHarness({skills={lockpick:30,repair:30,sneak:40},endurance=6,hp=20,maxHP=60,poison=0,companion=null,objects=[]}={}){
  const root={title:'Test Outpost',maps:[{id:'outpost',title:'Test Outpost',actors:[]}],dialogues:{},quests:{},tokens:{}}
  const visit={here:'outpost',seen:{},flags:{},rewards:{},tokens:{},journal:{},standing:{},deaths:{},minute:600}
  const area={memory:{},containers:{},unlocked:{},disarmed:{},fired:{}}
  const state={clockMin:600,caps:100,bag:{},hp,maxHP,poison,sneak:false,profile:{endurance},companion}
  const ids=new Map(),zoneProps={}
  for(const o of objects){
    ids.set(o.id,{o:{label:o.name,...o},p:{label:o.name},x:0,y:0})
    zoneProps[o.id]={subject:o.id,name:o.name}
  }
  let current=null,notes=[],warns=[]
  const rules=setup(state)
  const api={
    state,
    actor:()=>null,
    stat:()=>5,
    skill:k=>skills[k]??25,
    skillRoll:(k,mod,_rng,_target,{tool=0}={})=>({ok:skills[k]+mod+tool>=25,roll:25}),
    hide:()=>{current=null},
    show:(heading,title,copy,choices)=>{current={heading,title,copy,choices}},
    battle:()=>false,
    warn:m=>{warns.push(m)},
    note:m=>{notes.push(m)},
    clock:()=>'Day 1 · 10:00',
    item:id=>id,
    time:m=>{const damage=rules.advanceClock21(m);visit.minute+=m;return damage},
    rest:m=>rules.restElapsed2274(m,api.time),
    hurt:()=>{},
    xp:()=>{},
    canRest:()=>true,
    free:()=>true,
    map:()=>{},
    party:()=>{},
    storage:()=>{},
    door:(id,open)=>{const o=ids.get(id)?.o;if(o?.door)o.door.open=open},
    refresh:()=>{},
    distance:()=>0
  }
  const session={root,visit,area,map:root.maps[0],zone:{zoneProps,mapper:{scene:{ids},closeTo:()=>true}},api}
  const f=field(session)
  return {f,state,area,notes,warns,getCurrent:()=>current}
}

test('Frontier rest() heals player and companions using authentic Fallout 2 Healing Rate and ticks poison',()=>{
  const cp={id:'bex',name:'Trix',hp:15,maxHP:40,dead:false,downed:false}
  const h=makeFieldHarness({endurance:6,hp:20,maxHP:60,poison:4,companion:cp})
  h.f.journal()
  const restBtn=h.getCurrent().choices.find(([lbl])=>lbl==='Rest here.')
  assert(restBtn)
  restBtn[1]()
  const fourHr=h.getCurrent().choices.find(([lbl])=>lbl==='Four hours.')
  assert(fourHr)
  fourHr[1]()
  // One 3-hour recovery (+2 HP) and two venom events (−1 HP each).
  assert.equal(h.state.poison,0)
  assert.equal(h.state.hp,20)
  assert.equal(cp.hp,17)
  assert(h.notes.some(n=>n.includes('Recovered 2 HP')&&n.includes('poison dmg')))
})

test('Frontier useSkill() applies explicit Repair and Lockpick tool bonuses cleanly',()=>{
  const pump={id:'pump',name:'Water Pump',action:{skill:'repair',test:{skill:{repair:60}},apply:{set:{fixed:true}}}}
  const locker={id:'locker',name:'Steel Locker',lock:{level:60},container:true}
  const h=makeFieldHarness({skills:{lockpick:35,repair:35},objects:[pump,locker]})
  // Without tool bonus (35 < 60): both fail
  h.f.useSkill('repair','pump',0)
  assert(!h.f.useSkill('lockpick','locker',0)||!h.area.unlocked.locker)
  assert(!h.state.fixed&&h.warns.length>=2)
  // With Super Tool Kit (+40 -> 75 >= 60) and Expanded Lockpicks (+40 -> 75 >= 60): both succeed!
  h.f.useSkill('repair','pump',40)
  h.f.useSkill('lockpick','locker',40)
  assert.equal(h.area.unlocked.locker,true)
  assert(h.notes.some(n=>n.includes('Unlocked Steel Locker')))
})

test('Motion Sensor adds 20 tracking, Cautious Nature adds only three PE at the ambush',()=>{
  const base=bestTracker({bag:{},perks:[]},35)
  const withSensor=bestTracker({bag:{motionSensor:1},perks:[]},35)
  const withBoth=bestTracker({bag:{motionSensor:1},perks:['cautiousNature']},35)
  assert.equal(base,35)
  assert.equal(withSensor,55)
  assert.equal(withBoth,55)
  const order={family:'pincer'}
  reserveApproach(order,{profile:{perception:6},perks:['cautiousNature']})
  assert.equal(order.approach,9)
  // Compatible with validNotice() and spottingXP()
  const run={seed:42,serial:1}
  const call=reserve({id:'geckos',state:'warned'},'42/leg/1',withBoth)
  assert.equal(validNotice(run,call),true)
  assert.equal(call.detection.skill,55)
  const legacy=reserve({id:'geckos',state:'warned'},'42/leg/1',65)
  assert(validNotice(run,legacy))
  assert.equal(legacy.detection.skill,65)
  assert(spottingXP(call)>=0)
})

test('Frontier bashable locked wooden doors honor ST >= 8 or Crowbar (+2 ST) and break Sneak',()=>{
  const wooden={id:'shedDoor',name:'Wooden Shed Door',door:{locked:true,open:false},lock:{level:70,bashST:8}}
  const vaultDoor={id:'secDoor',name:'Electronic Door',door:{locked:true,open:false},lock:{level:80,electronic:true}}
  const h=makeFieldHarness({skills:{lockpick:20},objects:[wooden,vaultDoor]})
  h.state.profile.strength=6
  h.state.sneak=true
  // ST 6 without Crowbar cannot bash ST 8 door
  h.f.useSkill('bash','shedDoor',0)
  assert.equal(wooden.door.locked,true)
  // Carrying a Crowbar grants +2 ST (6 + 2 = 8) -> forces wooden door open & breaks Sneak!
  h.state.bag.crowbar=1
  h.f.useSkill('bash','shedDoor',0)
  assert.equal(wooden.door.locked,false)
  assert.equal(wooden.door.open,true)
  assert.equal(h.state.sneak,false)
  // Electronic doors cannot be bashed open even with Crowbar + high ST
  h.state.profile.strength=10
  h.f.useSkill('bash','secDoor',0)
  assert.equal(vaultDoor.door.locked,true)
})
