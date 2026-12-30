import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './field.mjs'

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
  const api={
    state,
    actor:()=>null,
    stat:()=>5,
    skill:k=>skills[k]??25,
    hide:()=>{current=null},
    show:(heading,title,copy,choices)=>{current={heading,title,copy,choices}},
    battle:()=>false,
    warn:m=>{warns.push(m)},
    note:m=>{notes.push(m)},
    clock:()=>'Day 1 · 10:00',
    item:id=>id,
    time:m=>{state.clockMin+=m;visit.minute+=m},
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
  // EN 6 -> Healing Rate = floor(6/3) = 2 HP / 3h -> 4h rest = floor(240/180 * 2) = 2 HP
  // Poison 4 ticks over 4h: dmg = ceil(4/2)+ceil(3/2)+ceil(2/2)+ceil(1/2) = 2+2+1+1 = 6; healed = +2 -> net 20 - 6 + 2 = 16
  assert.equal(h.state.poison,0)
  assert.equal(h.state.hp,16)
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
