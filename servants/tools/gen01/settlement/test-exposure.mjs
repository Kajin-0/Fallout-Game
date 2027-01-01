import assert from 'node:assert/strict'
import {exposure,tufts} from '../../../mapper/environment/habitat.mjs'
const bare={earth:1024,deep:800,front:0,bed:0,plants:0,play:1024,verge:0,beach:0}
assert.equal(tufts(bare),8)
assert.equal(exposure(bare).count,4)
const edge={...bare,front:1024,play:2048}
assert(exposure(edge).count>tufts(edge))
assert.equal(exposure({...edge,earth:0,front:0,deep:0}).count,0)
assert.equal(exposure({...bare,beach:1024}).count,0)
assert.equal(exposure({...bare,verge:1024}).fetch,0)
