import {test} from 'node:test'
import assert from 'node:assert/strict'
import {frontage,fixture,railSeats,sideUse} from './frontage.mjs'
import {nativeMap} from '../../mapper/loc02/ground.mjs'
import * as W from '../../mapper/world.mjs'
import {key} from '../../mapper/environment/plan.mjs'

test('a frontage cannot borrow the far side or a remote lot',()=>{
  const center=[42,31],north={rect:[47,16,55,24]},south={rect:[48,38,60,46]}
  assert.equal(frontage([49,28],center,[south,north]).p,north)
  assert.equal(frontage([49,28],center,[south]),undefined)
  assert.equal(frontage([59,34],center,[north,south]).p,south)
  assert.equal(frontage([64,34],center,[north,south]),undefined)
  assert.equal(frontage([59,34],center,[{rect:[49,45,60,48]}]),undefined)
  assert.equal(frontage([31,63],[28,55],[{rect:[34,61,45,72]}]).along,1)
})

test('native straight supports retain direction and leave road paint clear',()=>{
  assert.deepEqual(fixture('curb08'),['FIREHY'])
  assert.deepEqual(fixture('curb14'),['STOP2'])
  assert.deepEqual(fixture('curb13'),['STOP1'])
  for(const floor of ['road02','road06','edg4001','curb16'])assert.deepEqual(fixture(floor),[])
})

test('both axes use whole two-contact rail bays and real contact points',()=>{
  const m=nativeMap('sample','Sample',[14,16,60,55])
  for(const along of [0,1])for(const n of [2,3,4]){
    const run=railSeats(m,[25,28],along,n)
    assert.equal(run.length,n*2)
    const cells=run.map(({pos})=>W.hexAt(m,pos))
    assert.equal(new Set(cells.map(key)).size,run.length)
    for(const [i,c] of cells.entries()){
      assert.equal(c.x,run[i].pos.x)
      assert.equal(c.y,run[i].pos.y)
      if(i)assert.equal(W.hexDistance(c,cells[i-1]),1)
    }
    assert.equal(new Set(run.map(x=>x.label)).size,2)
  }
})
test('land use and vacancy select different purposes',()=>{
  assert(!sideUse('depot',false).flat().includes('CRATE1'))
  assert(sideUse('depot',true).flat().includes('CRATE1'))
  assert(!sideUse('home',true).flat().includes('TIRS000'))
  assert(sideUse('garage',true).flat().includes('TIRS000'))
})
