// CE item.cc, inventory.cc. The legacy pistol, individual magazines and
// partial boxes share the same bag and the same two-phase transfer.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {validCopies} from './saves.mjs'
import {transfer} from './transfer.mjs'
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
const mod=read('engine/modules.js'),core=read('engine/core.js')
function part(a,b,s=mod){
  const i=s.indexOf(a),j=s.indexOf(b,i+1)
  assert(i>=0&&j>i,a)
  return s.slice(i,j)
}
const script=new vm.Script([read('data/items.js'),part('const goods = {','function newLoadout('),
  'Object.assign(goods,window.SERVANTS_ITEMS);this.goods=goods',
  part('function weaponState(','function weaponSfx2274('),
  part('function armLocked(','function energyShotLife2274('),
  part('function order(s)','function medicalGain2274('),
  part('const weights16=','function playerPackList2274'),
  part('function stackWeight','function smallFramePenalty2274',core)
].join('\n'))
function game(){
  const g={window:{},state:{bag:{smg10:2,ammo:7,ammoAP:3},weapons:{},hands:[null,null],active:0,
    reserved:[0,0],caps:10,limit:200},carryWeight21:s=>s.limit}
  script.runInNewContext(g)
  return g
}
function arm(g){
  const s=g.state
  assert(g.equip(s,'smg10',0));assert(g.equip(s,'smg10',1))
  assert(g.load18('ammo','smg10',0));assert(g.load18('ammoAP','smg10',1))
  assert.equal(g.loose16(s,'smg10'),0)
  assert(validCopies(s,g.goods))
  return s
}
const plain=x=>JSON.parse(JSON.stringify(x))
test('P04 distinct hands, mixed top-up refusal, exchange, save, ground and return',()=>{
  const g=game(),s=arm(g)
  assert.equal(g.weaponState().rounds,7)
  assert.equal(g.weaponState().ammoType,'ammo')
  g.weaponState().rounds--;g.cycle(s)
  assert.equal(g.weaponState().rounds,3)
  assert.equal(g.weaponState().ammoType,'ammoAP')
  g.weaponState().rounds--
  s.hands.reverse();s.handLoad.reverse()
  assert.equal(g.weaponState().rounds,6)
  const dropped=g.takeCopies2274(s,'smg10',1,0)
  assert.deepEqual(plain(s.hands),[null,'smg10'])
  assert.equal(dropped[0].rounds,2)
  assert.equal(g.weaponState().rounds,6)
  g.receiveCopies2274(s,'smg10',1,plain(dropped))
  const ally={bag:{},carryMax:80},corpse={bag:{}},locker={bag:{}},vendor={bag:{}}
  for(const [from,to] of [[s,ally],[ally,corpse],[corpse,locker],[locker,vendor],[vendor,s]]){
    const move=g.planGoods2274(from,to,{smg10:1})
    assert(move);move()
    assert.equal(g.readLoad2274(to,'smg10',(to.bag.smg10||1)-1).rounds,2)
  }
  g.state=plain(s)
  assert(g.equip(g.state,'smg10',0))
  assert(g.unload18('smg10',0));assert(g.unload18('smg10',1))
  assert.deepEqual(plain(g.state.bag),{smg10:2,ammo:6,ammoAP:2})
})
test('P04 both capacity limits, exact exchange, invalid splits preserve both parties',()=>{
  const g=game(),s=arm(g),to={bag:{ammo:24},caps:9}
  g.unequip(s,1)
  for(const bad of [0,-1,2,1.5,NaN]){
    const before=plain([s,to])
    assert.equal(g.planGoods2274(s,to,{smg10:bad}),null)
    assert.deepEqual(plain([s,to]),before)
  }
  const gun=g.stackWeight('smg10',1)+g.stackWeight('ammoAP',3)
  for(const d of [-1,0,1]){
    to.carryMax=gun+d
    const before=plain([s,to]),plan=g.planGoods2274(s,to,{smg10:1},{ammo:24},3,1)
    assert.equal(!!plan,d>=0);assert.deepEqual(plain([s,to]),before)
  }
  g.planGoods2274(s,to,{smg10:1},{ammo:24},3,1)()
  assert.deepEqual([s.caps,to.caps,s.bag.ammo,to.weapons.smg10.rounds],[8,11,24,3])
  for(const d of [-1,0,1]){
    s.limit=gun*2+d
    const before=plain([s,to]),plan=g.planGoods2274(s,to,{ammo:24},{smg10:1})
    assert.equal(!!plan,d>=0);assert.deepEqual(plain([s,to]),before)
  }
})
test('P04 loaded and loose box rounding, partial box, charged blades and attachment',()=>{
  const g=game(),s=g.state
  for(const n of [0,1,23,24,25]){
    s.bag={smg10:2,ammo:n}
    s.weapons={smg10:{rounds:n,ammoType:'ammo'}}
    s.extraLoads={smg10:[{rounds:n,ammoType:'ammo'}]}
    assert.equal(g.totalWeight21(s),g.stackWeight('smg10',2)+3*Math.ceil(n/24))
    assert.equal(g.loadValue2274('smg10',s.weapons.smg10),g.goods.smg10.value+n*g.goods.ammo.value)
  }
  Object.assign(s,{bag:{ripper:1,pistol:1,ammo:13},rounds:4,ammoType:'ammoAP',story:{weaponMods:{pistol:true}},
    weapons:{ripper:{rounds:1,ammoType:'smallCell'}},extraLoads:{}})
  const stock={bag:{},caps:0}
  const pack={items:g.goods,limit:g.carryWeight21,weight:g.totalWeight21,loose:g.loose16}
  globalThis.planGoods2274=g.planGoods2274
  try{
    for(const [key,n] of [['pistol',1],['ripper',1],['ammo',5]])assert.equal(transfer(s,stock,{kind:'bag',key,n},true,pack),undefined)
    assert.equal(stock.weapons.pistol.rounds,4);assert(stock.weapons.pistol.attachment)
    assert.equal(stock.weapons.ripper.rounds,1);assert.equal(s.bag.ammo,8)
    assert.equal(transfer(s,stock,null,false,pack),undefined)
    assert.equal(s.rounds,4);assert.equal(s.bag.ammo,13);assert(s.attachment)
    assert.equal(s.weapons.ripper.rounds,1)
  }finally{delete globalThis.planGoods2274}
})
test('P04 deterministic pooled migration, excess quarantined exactly once',()=>{
  const g=game(),s=g.state
  s.weapons={smg10:{rounds:34,ammoType:'ammoAP'}}
  const backup=plain(s)
  g.migrateLoads2274(s)
  assert.equal(g.readLoad2274(s,'smg10',0).rounds,30)
  assert.equal(g.readLoad2274(s,'smg10',1).rounds,0)
  assert.equal(s.loadQuarantine[0].rounds,4)
  const saved=plain(s);g.migrateLoads2274(s)
  assert.deepEqual(plain(s),saved)
  g.migrateLoads2274(backup);assert.deepEqual(plain(backup),saved)
  s.hands=['smg10','smg10'];s.handLoad=[1,1]
  assert(!validCopies(s,g.goods))
})

test('P16 supported goods have matching single and stack weights, intact class and nominal values',()=>{
  const g=game()
  for(const [k,weight,value] of [
    ['dynamite',5,500],['mentats',0,280],['bookScience',5,400],['bookFirstAid',2,175],
    ['buffout',0,200],['bookGuns',2,425],['jet',0,25],['soda',0,3],['wrench',4,65],['radio',6,350]
  ]){
    assert.equal(g.stackWeight(k,1),weight,k)
    assert.equal(g.stackWeight(k,3),weight*3,k)
    assert.equal(g.goods[k].value,value,k)
  }
  assert.equal(g.goods.dynamite.kind,'Explosive')
  assert.equal(g.goods.wrench.kind,'Tool')
  assert.equal(g.goods.radio.kind,'Electronics')
  assert.equal(g.goods.whiskey.value,25)
})
test('P16 existing charge-free saves, first and second device and transfer validation',()=>{
  const g=game(),s=g.state,id='geigerCounter'
  s.bag[id]=2
  assert(validCopies(s,g.goods))
  assert.equal(g.readLoad2274(s,id).charges,200)
  g.writeLoads2274(s,id,[{charges:0},{charges:1,nextDrain:6500}])
  assert(validCopies(s,g.goods))
  const b={bag:{}}
  assert(!g.planGoods2274(s,b,{[id]:2}))
  assert(!b.bag[id])
  assert.equal(g.readLoad2274(s,id,1).charges,1)
  for(const data of [{charges:201},{charges:-1},{charges:0,nextDrain:-1},{charges:0.5}]){
    s.weapons[id]=data
    assert(!validCopies(s,g.goods))
  }
})
