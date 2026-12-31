import assert from 'node:assert/strict'
import {inLane,expend,refill} from './tactics.mjs'
import {settleLoans,formerCompanion} from './handback.mjs'

for(const [dx,dy] of [[1,0],[.5,.5],[-.5,.5],[-1,0],[-.5,-.5],[.5,-.5]]){
  const a={x:779,y:563},d=Math.hypot(dx,dy)
  const point=(r,k)=>({x:a.x+(dx*r-dy*k)/d,y:a.y+(dy*r+dx*k)/d})
  const b=point(500,0)
  assert(!inLane(a,b,b))
  assert(inLane(a,b,point(405,-22)))
  assert(!inLane(a,b,point(24,0)))
  assert(!inLane(a,b,point(380,52)))
  assert(inLane(a,b,point(380,52),72,96))
  assert(!inLane(a,b,point(565,0)))
  assert(inLane(a,b,point(565,0),72,96))
}
const w={capacity:30,burst:10,ammo:['ammo','ammoAP']}
const shooter={weapon:'smg10',rounds:1,loot:{ammoAP:5,fmj223:3}}
assert.deepEqual(expend(shooter,w),{shots:1,ammoType:'ammo'})
assert.throws(()=>expend(shooter,w))
assert.equal(refill(shooter,w),5)
assert.deepEqual(expend(shooter,w),{shots:1,ammoType:'ammoAP'})
assert.deepEqual(expend(shooter,w,true),{shots:4,ammoType:'ammoAP'})
assert.equal(refill(shooter,w),0)
assert.deepEqual(shooter.loot,{fmj223:3})
console.log('PASS Six firing axes, safe area, burst, short magazine, compatible reload and no spare')

const hire={weapon:'smg10',defaultWeapon:'pistol',armor:'jacket',customArmor:'jacket',customWeapon:'smg10',
  bag:{smg10:1,pistol:1,jacket:1},weapons:{pistol:{rounds:9,ammoType:'ammo'},smg10:{rounds:8,ammoType:'ammoAP'}},
  playerGiven:{smg10:1,ammoAP:11},hp:24,caps:9}
settleLoans(hire)
assert(!hire.customArmor&&!hire.armor)
assert.equal(hire.bag.ammoAP,undefined)
assert.equal(hire.weapons.smg10.rounds,8) // the loaded loan, never a loose refund
// Same deductions as dismissCompanion2274. qa_handover exercises the UI.
for(const [k,n] of Object.entries(hire.playerGiven))hire.bag[k]=Math.max(hire.bag[k]-n,0)
const personal=formerCompanion(hire)
assert.deepEqual(personal,{hp:24,caps:9,weapon:'pistol',rounds:9,fieldAmmo:'ammo',_roundsFor:'pistol',loot:{pistol:1,jacket:1}})
console.log('PASS No refund on spent rounds, no second jacket, only personal gun loaded')
