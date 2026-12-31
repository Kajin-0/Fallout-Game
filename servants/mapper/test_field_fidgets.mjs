import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {selectPose} from './sheets.mjs'
const src=readFileSync(new URL('../engine/core.js',import.meta.url),'utf8')
const create=runInNewContext(src.slice(src.indexOf('function fieldFidgets('),src.indexOf('  const fidgets = window.fieldFidgets'))+'\nfieldFidgets')
const view={left:0,right:600,top:0,bottom:480}
function tick(clock,time,actors,enabled=true){
  clock.begin(time,1,'field',enabled,view)
  for(const t of actors)clock.see(t,t.x??150,180,80)
  return clock.finish()
}
for(const n of [0,1,2,3,5,6,10,11,20,100,130])test('CE interval and roster cap '+n,()=>{
  const crew=Array.from({length:n},()=>({})), calls=[]
  const f=create(()=>{calls.push(1);return .999999})
  const chosen=crew[Math.min(100,n)-1]??null
  const delay=1000*(n?Math.max(1,Math.min(7,Math.floor(20/n))):7)+3000
  assert.equal(tick(f,1,crew),chosen)
  assert.equal(tick(f,1+delay,crew),undefined)
  assert.equal(tick(f,2+delay,crew),chosen)
  assert.equal(calls.length,n?4:2)
})
test('offscreen, hidden, busy and incapacitated actors do not consume slots',()=>{
 const f=create(()=>0),live={}
 assert.equal(tick(f,1,[{hidden:true},{x:700},{dead:true},{prone:true},{movingPose:2},{step:{}},{hp:0},live]),live)
 assert.equal(f.phase(live,2),0)
 tick(f,1001,[live])
 assert.equal(f.phase(live,2),.5)
 tick(f,1100,[live],false)
 assert.equal(f.age(live),-1)
 assert.equal(tick(f,20000,[live],false),undefined)
 assert.equal(tick(f,20001,[live]),live)
 tick(f,20002,[{moving:true}])
 assert.equal(f.age(live),-1)
})
test('one actor at a time is selected and an idle never loops',()=>{
 const f=globalThis.fieldFidgets=create(()=>.5),a={},b={}
 const pose=t=>selectPose(t,null,{Body:{clips:{}}},99,false)[2]
 try{
  assert.equal(tick(f,1,[a,a,b]),b)
  tick(f,951,[a,b])
  assert.equal(pose(a),0)
  assert.equal(pose(b),.5)
  tick(f,2100,[a,b])
  assert.equal(pose(b),0)
 }finally{delete globalThis.fieldFidgets}
})
test('a stationary player can inspect the held item after coming to a stop',()=>{
 const f=create(()=>0),player={moving:false,step:-1}
 assert.equal(tick(f,1,[{moving:true,step:-1},{step:1},player]),player)
 player.moving=true
 player.step=0
 tick(f,41,[player])
 assert.equal(f.age(player),-1)
})
