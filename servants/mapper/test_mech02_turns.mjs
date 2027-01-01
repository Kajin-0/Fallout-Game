// CE e97087b9 stat.cc 204, combat.cc 5391, critter.cc 1355.
// Use the same price, guard and step functions as the installed game.
import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import {effectiveItems} from '../tools/ce_records.mjs'

const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')
const core=read('engine/core.js'),modules=read('engine/modules.js')
export function section(src,start,end){
  const a=src.indexOf(start),b=src.indexOf(end,a+start.length)
  assert(a>=0&&b>a,start)
  return src.slice(a,b)
}
function game(){
  const state={hands:[null,null],combat:{ap:3,freeMoveAP:0},profile:{skills:{unarmed:96}}}
  const g={window:{},state,canManage:()=>true,inBattle:()=>true,renderVitals(){},warn:()=>false,
    hasPerk2274:k=>k==='hthEvade',skillVal16:k=>state.profile.skills[k]}
  vm.runInNewContext([
    read('data/items.js'),section(modules,'const goods = {','function newLoadout('),
    'Object.assign(goods,window.SERVANTS_ITEMS);',
    section(core,'function crippledMap2274','window.crippledMap2274'),
    section(modules,'function attackMoveAP2274','function mode18('),
    section(modules,'function spend(','function unarmed(')
  ].join('\n'),g)
  return g
}
test('P01.02 resolve paths before PIDs, fall back, report collisions and script changes',()=>{
  const item=(pid,n)=>Buffer.from([0,0,0,pid,n])
  const original=new Map([['PROTO\\ITEMS\\01.PRO',item(8,3)],['proto/items/02.pro',item(13,2)]])
  const update=new Map([['proto/items/01.pro',item(8,6)],['scripts/only.int',null]])
  const a=effectiveItems([original,update])
  assert.equal(a.records.get(8)[4],6)
  assert.equal(a.records.get(13)[4],2)
  assert.deepEqual(a.changes.map(x=>x.kind),['replaced','script'])
  update.set('proto/items/01.pro',item(9,4))
  const b=effectiveItems([original,update])
  assert(!b.records.has(8));assert.equal(b.records.get(9)[4],4)
  assert.equal(b.changes[0].kind,'renumbered')
  update.set('proto/items/extra.pro',item(9,1))
  const c=effectiveItems([original,update])
  assert(c.collisions.has(9));assert(!c.records.has(9))
})
test('P01.03,06 movement costs, short paths and movement-only AP',()=>{
  const g=game(),s=g.state,c=s.combat
  for(const [legs,price] of [[0,1],[1,4],[2,8]]){
    s.crippled={leftLeg:legs>0,rightLeg:legs>1}
    assert.equal(g.moveStepCost2274(),price)
    for(const bonus of [0,2,4]){
      c.freeMoveAP=bonus;c.ap=16
      assert.equal(g.attackMoveAP2274(2),Math.max(0,2*price-bonus))
      for(let n=1;n<=2;n++){
        assert(g.payWalkStep2274(c,price))
        assert.deepEqual(c,{ap:16-Math.max(0,n*price-bonus),freeMoveAP:Math.max(0,bonus-n*price)})
      }
    }
    c.ap=2*price-1;c.freeMoveAP=0
    assert(g.payWalkStep2274(c,price));assert(!g.payWalkStep2274(c,price))
    assert.equal(c.ap,price-1)
  }
})
test('P01.04 stand up debits available AP with and without Quick Recovery',()=>{
  const g=game()
  for(const quick of [true,false])assert.deepEqual([0,1,2,3,4].map(ap=>ap-g.standCost2274(ap,quick)),
    quick?[0,0,1,2,3]:[0,0,0,0,1])
})
test('P01.05 both hands must qualify, no movement credit in AC',()=>{
  const g=game()
  for(const value of [null,'shot','megaPowerFist','pistol','spear','fragGrenade']){
    for(const hands of [[null,value],[value,'shot']]){
      assert.equal(g.turnGuard2274(3,hands,true),['pistol','spear'].includes(value)?3:14)
      assert.equal(g.turnGuard2274(3,hands,false),3)
    }
  }
  g.state.profile.skills.unarmed=95
  assert.equal(g.turnGuard2274(0,[null,null],true),7)
})
test('P01.07 action debit rejects a short budget without spending bonus AP',()=>{
  const g=game(),c=g.state.combat
  for(let price=1;price<=10;price++)for(const margin of [-1,0,1]){
    c.ap=price+margin;c.freeMoveAP=4
    assert.equal(g.spend(price),margin>=0)
    assert.equal(c.freeMoveAP,4)
    assert.equal(c.ap,margin<0?price-1:margin)
  }
})
