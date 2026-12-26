import assert from 'node:assert/strict'
import {load,fixture} from './civic_driver.mjs'
import {DAY,checkCalendar} from './frontier/almanac.mjs'
import {balance} from './frontier/modoc/harvest.mjs'
import {eligible,tally,pool} from './frontier/modoc/cups.mjs'
import {regionMap} from './session.mjs'
import {crew,clearDeck} from './frontier/modoc/defense.mjs'
import {nightCover} from './lighting.mjs'
import {preflight} from './ledger.mjs'
import * as W from './world.mjs'
const {root,reg}=load()
const maps=root.maps.filter(m=>m.site==='modoc')
const actors=maps.flatMap(m=>m.actors)
const s=W.compile(maps.find(m=>m.id==='barn'),reg)
const c=W.compile(maps.find(m=>m.id==='creek'),reg)
assert.equal(maps.length,6)
assert.equal(actors.length,24)
for(const [, , , ...ids] of pool)for(const id of ids)assert(actors.some(a=>a.id===id))
for(const j of maps)for(const a of j.exits)assert(maps.some(m=>m.id===a.to?.map||m.id===a.to))
const connected=W.paths(c.start)
for(const end of c.map.exits)assert(connected.cost.has(c.byHex.get(end.cell.join(','))))
let across=0
for(const a of c.cells){
  const [u,v]=W.unproject(c.map,a)
  if(u>2.25&&u<4.75){
    assert(v>10.6&&v<14.4)
    across++
  }
}
assert(across>=7)
const lamp={minute:1320,flags:{'m-dark':true,'m-truck':true,'m-beam':true}}
const cut={...lamp,flags:{'m-dark':true,'m-truck':true}}
const ring=(zone,k)=>nightCover(s,s.ids.get(k).o,zone)
assert.equal(ring(lamp,'slate'),0)
assert.equal(ring(lamp,'lantern'),12)
assert.equal(ring(cut,'slate'),12)
assert.equal(ring({...lamp,flags:{'m-dark':true,'m-beam':true}},'slate'),12,'An absent truck never lights a target')
assert.equal(ring({minute:600,flags:cut.flags},'slate'),0)
const cover=s.cells.filter(p=>!nightCover(s,p,lamp))
assert(cover.length>8&&cover.length<80)
assert(cover.every(p=>nightCover(s,p,cut)===12))
console.log('PASS',maps.length,'maps',actors.length,'roles',across,'bridge hexes',cover.length,'exposed hexes')
const watch=(opts={})=>fixture(root,{here:'barn',...opts})
const assign=(d,...orders)=>d.select('m-slate','Ask the families',...orders)
const hold=d=>assign(d,'Move the children','Strip the planks','Ring the night','Hold the porch')
const hide=d=>{d.move('acres');d.select('m-red','Give the upper');d.move('supper')}
const terms=d=>{d.move('scales-m');d.select('m-tariff','replace half');d.move('supper')}
let count=0
for(const order of [['Move the children','Strip the planks'],['Hold the Highway','Move the children'],['Hold the Highway','Strip the planks']]){
  for(const personal of [true,false])for(const scout of [true,false]){
    const d=watch({stat:3,skill:23})
    const {v,move,select,offered,r,s}=d,f=v.flags
    assign(d,...order)
    assert.equal(crew(v).length,2)
    assert.equal(s.clockMin-r.filed,3*DAY)
    if(personal){
      const [field,point]=!f['m-post']?['patrol','m-stairs']:!f['m-lights']?['barn','m-lantern']:['creek','m-plank']
      move(field);select(point,'Do it myself')
    }
    move('creek')
    if(scout)select('m-scout','Watch the driver')
    move('barn')
    select('m-slate','Ring the night')
    assert.equal(s.clockMin%DAY,1320)
    assert.equal(f['m-beam'],!f['m-bridge'])
    if(!f['m-lights'])select('m-slate','Drag them down')
    if(!f['m-bridge'])select('m-slate','Lead it')
    const danger=(personal&&!scout)||!f['m-lights']
    assert.equal(offered('m-slate','Hold the porch'),!danger)
    select('m-slate',danger?'Get the families':'Hold the porch')
    assert.equal(s.clockMin-r.filed,4*DAY)
    assert.equal(f['m-lifted'],!!f['m-bridge'])
    assert.equal(f['m-barn'],danger?'scales':'held')
    assert.equal(f['m-survey'],f['m-post']?'blanket':'planted')
    assert.equal(v.tokens['map-two'],1)
    assert(!offered('m-slate','Take the four'))
    count++
  }
}
console.log('PASS',count,'crew assignments, a third watch, meal and scouting constraints, four-day charge')
{
  const crew=watch(),station=c.map
  const saved=JSON.stringify(station)
  assert.match(preflight(fixture(root,{here:'creek'}).session,{set:{'m-lifted':true}}),/other side/)
  hold(crew)
  const map=regionMap(root,{...crew.v,regions:{}},'creek')
  const bridge=W.compile(map,reg)
  assert.equal(map.phaseKey,'m-lifted')
  assert.equal(map.objects.find(o=>o.id==='lower').footprints.length,2)
  assert.equal(Object.keys(map.terrain).filter(k=>map.terrain[k]!==station.terrain[k]).length,6)
  const lost=c.cells.filter(p=>!bridge.at(p))
  assert.equal(lost.length,12)
  assert.equal(bridge.islands.length,0)
  const path=W.paths(bridge.start)
  for(const e of map.exits)assert(path.cost.has(bridge.byHex.get(e.cell.join(','))))
  const kept=bridge.cells.filter(c=>{
    const [u,v]=W.unproject(map,c)
    return u>2.25&&u<4.75&&v>10.6&&v<12
  })
  assert(kept.length>2)
  const empty={...crew.v,flags:{'m-dawn':true,'m-bridge':'crew'},regions:{}}
  assert.deepEqual(regionMap(root,empty,'creek'),station,'The bridge in a previous save must not move')
  const [c0]=lost
  const waiting={x:c0.x,y:c0.y,zoneId:'mapper-creek'}
  for(const resident of [{companion:waiting},{drops:[waiting]},{npcCombat:{'mapper-creek:m-artie':waiting}},{traps:[waiting]}]){
    const d=watch()
    Object.assign(d.s,resident)
    assert(!clearDeck(d.session))
    assert.match(preflight(d.session,{set:{'m-lifted':true}}),/Clear the work site/)
    hold(d)
    assert(!d.v.flags['m-lifted']&&d.v.flags['m-barn']==='held')
  }
  for(const invalid of [{extend:'plank'},{poly:[]},{flag:'__proto__'},{tiles:{'2,13':'missing'}}]){
    const bad=structuredClone(station)
    Object.assign(bad.variations[0],invalid)
    assert.throws(()=>W.validate(bad,reg))
  }
  assert.equal(JSON.stringify(station),saved)
  console.log('PASS both banks after night watch,',lost.length,'hexes lifted,',kept.length,'on footboard, occupied and legacy deck retained')
}
for(const [dialogue,status] of [['Pull the release','brake'],['Forgive','terms'],['Let them go','taken']]){
  const d=watch()
  assign(d,'Ring the night','Shut the door')
  assert(d.v.flags['m-farm-lost'])
  assert(!eligible(d.v).some(h=>h[0]==='gentry'))
  assert(!d.offered('m-cups','Only the farms'))
  d.move('scales-m');d.select('m-brake',dialogue)
  assert.equal(d.v.flags['m-barn'],status)
  hide(d)
  assert(!d.v.flags['m-creek'])
  d.select('m-cups','Only the farms','Give Hattie')
  d.move('scales-m')
  d.select('m-cups',status==='taken'?'the keep voters':'Keep the bins')
  assert.equal(d.s.story.modoc_seed_corn,status==='taken'?'taken':'keep')
  assert(!d.r.events.trial)
}
for(const dead of [[],['m-ruth'],['m-ruth','m-clove'],['m-lupe'],['m-bert','m-lupe']]){
  const d=watch({dead})
  const v=d.v
  assert.equal(eligible(v).some(h=>h[0]==='gentry'),dead.includes('m-clove')===false)
  const b=tally(v,false)
  for(const id of dead)if(id==='m-lupe')assert(!tally(v,true).lupe)
  if(!dead.length)assert.deepEqual(b.ballots,{keep:4,send:3,split:4})
}
console.log('PASS stolen corn, both scale recoveries, living households and missing cups')
for(const [selection,feed,seed] of [['keep',0,40],['send',40,0],['split',20,20],['force',40,0]]){
  const d=watch({bag:{pistol:1},caps:1500})
  const {s,v,r,move,select,offered,api}=d
  assign(d,'Move the children','Strip the planks')
  move('supper');select('m-hattie','Eat on')
  move('barn');select('m-slate','Ring the night','Hold the porch')
  hide(d)
  if(selection==='split')terms(d)
  const a=selection==='split'||selection==='send'
  select('m-cups',a?'Seat the people':'Only the farms')
  if(selection==='send'){
    select('m-cups','Speak to a keep','Gentry','A miner')
    assert(!offered('m-cups','Gentry','ask-send'))
  }
  if(selection==='force')select('m-cups','Raise a gun','Take the bins')
  else select('m-cups','Give Hattie',selection==='send'?'Send every':selection==='split'?'Split it':'Keep the bins')
  assert.equal(v.journal.modoc.ending,selection==='force'?'forced':selection)
  assert.equal(s.story.modoc_camp,a)
  assert.equal(offered('m-hattie','second time'),selection!=='force')
  if(selection!=='force')select('m-hattie','second time')
  assert.equal(s.story.lupe_witness_ready,selection!=='force')
  assert(!offered('m-cups','Give Hattie'))
  assert.equal(balance(s.story).corn,feed)
  assert.equal(balance(s.story).seed,seed)
  if(selection==='split'){
    move('scales-m')
    const bond=d.current('m-tariff').choices.find(c=>c.label.includes('Bond')).apply
    s.caps--
    assert(preflight(d.session,bond))
    s.caps++
    select('m-tariff','Bond')
    assert(preflight(d.session,bond))
    assert.equal(s.caps,0)
    assert.equal(balance(s.story).replacement,20)
    assert(!offered('m-tariff','Reserve'))
  }
  api.time(10*DAY-1);assert(!r.events.receipt)
  api.time(1);move('supper')
  assert.equal(!!r.events.receipt,a)
  assert.equal(balance(s.story).received,a?2:0)
  assert.equal(balance(s.story).corn,feed)
  assert.equal(balance(s.story).sowing,45*seed)
  checkCalendar(r,s)
}
console.log('PASS four votes, voluntary aid, exactly one $1,500 freight and a two-tonne trial within the same cargo')
for(const job of ['Switch the head','Hold them','Slit the bag']){
  const d=watch({skill:45})
  assign(d,'Move the children','Hold the Highway','Ring the night','Lead it','Hold the porch')
  d.move('patrol')
  d.select('m-evidence',job)
  assert.equal(d.v.tokens['tap-two']??0,job==='Switch the head'?1:0)
  assert(!d.offered('m-evidence',job))
}
for(const scout of [true,false]){
  const d=watch({bag:{meatJerky:1}})
  d.move('acres');d.select('m-oren','turn a truck','run in your place')
  d.move('barn')
  assign(d,'Move the children','Hold the Highway')
  d.move('supper');d.select('m-hattie','Share my jerky')
  d.move('creek');if(scout)d.select('m-scout','Watch the driver')
  d.move('barn')
  d.select('m-slate','Ring the night','Give Oren','Trust him','Hold the porch')
  hide(d)
  assert.equal(d.v.flags['m-caught'],!scout)
  assert.equal(d.offered('m-cups','Seat the people'),scout)
}
{
  const d=watch({bag:{pistol:1}})
  d.s.hands[0]='pistol'
  d.select('m-slate','Point the gun','Hold the Highway')
  assert(!d.offered('m-slate','Strip the planks'))
  d.move('acres');d.select('m-oren','turn a truck','You owe')
  assert.equal(d.v.flags['m-oren-ok'],false)
  d.move('barn');d.select('m-slate','Ring the night','Drag them down')
  assert(!d.offered('m-slate','Give Oren'))
}
console.log('PASS survey head theft, arrest and bran, Oren’s choice, recapture, threats and one crew')
for(const [decision,want] of [['your choice','teach'],['Tell him','shot'],['Obey me','leave'],['Sell','sale']]){
  const d=watch({companion:{id:'jora'}})
  let left=false
  d.api.partWays=()=>{left=true;delete d.s.companion}
  hold(d);d.move('acres')
  if(decision==='Sell'){
    d.select('m-red','Sell')
    assert.equal(d.v.tokens.writ,1)
    assert.equal(d.s.caps,257)
    assert(!d.offered('m-red','Sell')&&!d.offered('m-bend','Wait'))
  }else{
    d.select('m-red','Give the upper')
    d.select('m-bend','Wait for Della',decision)
    assert.equal(d.s.story.della_personal,want)
    assert.equal(d.s.clockMin-d.r.filed,5*DAY)
    assert.equal(d.v.tokens.purple,1)
  }
  assert.equal(left,['sale','leave'].includes(want))
}
console.log('PASS Della at the bend, consent, retaliation, departure and Broker Writ')
