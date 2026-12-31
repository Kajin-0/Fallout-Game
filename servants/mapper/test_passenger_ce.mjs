import test from 'node:test'
import assert from 'node:assert/strict'
import {passengerWalk} from './passenger.mjs'

// Synthetic fixtures. No dependency on archive files or the private overlay.
const fixture=()=>passengerWalk({fps:12,rotation:Array(6).fill([1,-2]),
  deltas:Array.from({length:6},(_,i)=>i===1?[[10,-1],[9,0],[7,0]]:[[1,-7],[2,-6],[3,-1]])})

test('source without the actor data retains ordinary motion',()=>{
  assert.equal(passengerWalk(),null)
})
test('expose immediately, advance at integer ticks and wrap to the first delta',()=>{
  const c=fixture(),w=c.start(1)
  assert.equal(c.tick,83)
  assert.equal(c.duration(w),.249)
  assert.deepEqual([w.x,w.y,w.frame],[10,-1,0])
  assert.equal(c.advance(w,.082),false)
  assert.equal(w.frame,0)
  assert.equal(c.advance(w,.001),false)
  assert.deepEqual([w.x,w.y,w.frame],[19,-1,1])
  assert.equal(c.advance(w,.166),true)
  assert.deepEqual([w.x,w.y,w.frame],[4,-2,0])
  const n=c.start(0,w)
  assert.deepEqual([n.x,n.y,n.frame],[4,-2,0])
  assert.deepEqual([c.start(0).x,c.start(0).y],[1,-7])
})
test('the negative Y crossing alone commits and subtracts both axes',()=>{
  const c=fixture(),w=c.start(0)
  assert.equal(c.advance(w,.083),true)
  assert.deepEqual([w.x,w.y,w.frame],[-13,-1,1])
  const n=c.start(1,w)
  assert.equal(c.advance(n,.083),false)
  assert.deepEqual([n.x,n.y,n.frame],[-6,-1,2])
  assert.deepEqual(c.offset(n,true,3),[-6*84/32+3,-32/12-6])
})
test('a stalled presentation carries the unspent time across a legal turn',()=>{
  const c=fixture(),w=c.start(0)
  assert.equal(c.advance(w,.192),true)
  assert.equal(w.ms,109)
  const n=c.start(1,w)
  assert.deepEqual([n.ms,n.frame,n.x,n.y],[26,2,-6,-1])
  assert.equal(c.start(1).ms,0)
})
