import assert from 'node:assert/strict'
import {climbSeat} from '../../mapper/vertical.mjs'
for(const x of [100,8853])for(const y of [80,4768])for(const skin of ['Vault','T51b']){
  const r={x:x-10.5,y:y-103*8/3,w:27*2.625,h:134*8/3}
  const foot={x:x+42,y:y+32}
  const offset=(k,i)=>climbSeat(r,foot,skin,197,k,i)
  assert.equal(Math.hypot(...Object.values(offset('LadderIn',0))),0)
  assert.deepEqual(offset('LadderIn',4),offset('Climb',0))
  for(let i=0;i<8;i++){
    const a=offset('Climb',i),b=i===7?offset('LadderOut',0):offset('Climb',i+1)
    assert.equal(a.dx,b.dx)
    assert(Math.abs(a.dy-b.dy-17*2/3)<1e-8)
  }
  assert.deepEqual(offset('LadderOut',0),offset('LadderOut',4))
  assert.deepEqual(foot,{x:x+42,y:y+32})
}
console.log('Eight translated body/seat combinations passed')
