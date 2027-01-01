import assert from 'node:assert/strict'
import {clusterStudy,patches} from './spatial.mjs'
const cells=new Set(['0,0','1,0','2,0','3,0','6,0'])
const cluster=clusterStudy(cells)
const field=[...cells].map(k=>k.split(',').map(Number))
assert.deepEqual(cluster(field).map(r=>r.relative),[1,1,1])
assert.deepEqual(cluster(field.slice(0,2)).map(r=>r.count),[1,1,1])
assert.deepEqual(cluster([field[0],field[0],field.at(-1)]).map(r=>r.count),[1,1,3])
assert.equal(cluster([field[0]])[0].relative,null)
assert.equal(cluster([field[0],field[1]])[0].expected,.5)
const tiles=Object.fromEntries([...cells].map(k=>[k,'edg5000']))
tiles['1,0']='edg5001'
tiles['2,0']='edg2003'
const p=patches(cells,new Set(['0,0','1,0','3,0']),tiles)
assert.deepEqual(p,{n:2,opposed:2,soilEdges:3,hist:{'U/edg5/edg2':1,'U/edg2/edg5':1},components:2,single:1,largest:2})
console.log('PASS finite core, coincidence, singleton, disconnected patches and signed borders')

import {clearings} from './spatial.mjs'
const land=new Set(['3,0','4,0','5,0','6,0','6,1','7,2','9,5'])
assert.deepEqual(clearings(land,[[0,0]]),{count:5,sizes:[4,1],largest:4})
assert.deepEqual(clearings(land,[[6,2],[9,5]]).count,0)
assert.deepEqual(clearings(land,[]).sizes,[6,1])
console.log('PASS openings at strict radius, odd rows, disconnected and empty sets')
