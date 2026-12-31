import assert from 'node:assert/strict'
import {field,trace,detached} from './environment/plan.mjs'
const cells=new Map([['a',{adj:['b']}],['b',{adj:['a','c']}],['c',{adj:['b']}],['d',{adj:[]}]])
const d=field(cells,['a','x'])
assert.deepEqual(['a','b','c','d'].map(d),[0,1,2,Infinity])
assert.deepEqual([...new Set(trace({hexY:0},[[1,2],[4,2]]))],['1,2','2,2','3,2','4,2'])
assert(!detached({survey:{source:'survey'},spatial:1}))
assert(!detached({survey:{},district:'town',spatial:1}))
console.log('PASS disconnected field, axial sight and scope')
