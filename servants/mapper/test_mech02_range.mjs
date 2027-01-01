import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import test from 'node:test'
import {hex,neighbors,occupancy,hexDistance} from './world.mjs'
import {range,formations} from './tactics.mjs'
import {sliderStep} from './frontier/districts/doors.mjs'
const map={hexY:32}
const source=readFileSync(new URL('../engine/modules.js',import.meta.url),'utf8')
const block=name=>{
  const i=source.indexOf('function '+name+'(')
  assert(i>=0)
  return source.slice(i,source.indexOf('\n}',i)+2)
}
test('P02.01 all four reach decisions match the 2520 BFS pairs including odd rows',()=>{
  const g={}
  vm.runInNewContext(['range18','cellRangeToTarget2274','localRange','soundRange2274'].map(block).join('\n'),g)
  const api={distance:g.localRange,partner:()=>null,present:()=>[],player:null}
  const team=formations({api,zone:{mapper:{hidden:()=>false,trace:()=>false}}})
  let n=0
  for(const row of [40,41]){
    const a=g.player=hex(map,40,row),queue=[[a,0]],seen=new Set()
    for(const [b,d] of queue){
      const key=b.col+','+b.row
      if(seen.has(key))continue
      seen.add(key)
      if(d<20)for(const q of neighbors(map,b))queue.push([q,d+1])
      if(!d)continue
      n++;b.isNpc=true
      assert.deepEqual([g.range18(b),g.localRange(a,b),range(a,b),g.cellRangeToTarget2274(a,b),
        g.localRange(b,a),hexDistance(b,a)],Array(6).fill(d))
      for(const r of [d-1,d,d+1,2,5,8,10,15]){
        assert.equal(team.selectAllyTarget(a,[b],{range:r,capacity:5})===b,d<=r)
      }
    }
  }
  assert.equal(n,2520)
})
test('P02.02 locked body area and reserved hex outlive an unconscious turn',()=>{
  const c=hex(map,40,40),next=hex(map,41,40)
  c.near=neighbors(map,c);next.near=neighbors(map,next)
  const actor={...c,ko:1,multiHex:true,hp:2,nextCell:next}
  const s={at:p=>p},taken=occupancy(s,[actor])
  for(const p of [actor,next,...c.near,...next.near])assert(taken.has(p))
  assert.equal(hexDistance(actor,hex(map,42,40)),1)
  assert.equal(hexDistance(actor,hex(map,43,40)),2)
  assert.equal(occupancy(s,[{...actor,dead:true}]).size,0)
})
test('P02.05 public powered thresholds in either direction, protected stops and followers',()=>{
  const entry={o:{door:{open:false}},p:{tags:['vcdoor02']}}
  const pads=[hex(map,133,200),hex(map,135,198)],far=hex(map,140,200)
  const args={powered:true,curfew:false}
  for(const p of pads){
    assert.equal(sliderStep(entry,pads,p,[],args),true)
    for(const opt of [{powered:false},{curfew:true}])
      assert.equal(sliderStep(entry,pads,p,[],{...args,...opt}),undefined)
    for(const o of [{door:{locked:true}},{door:{},lock:{}},{door:{},counter:'pass'}])
      assert.equal(sliderStep({...entry,o},pads,p,[],args),undefined)
    assert.equal(sliderStep({...entry,p:{tags:['staff-door']}},pads,p,[],args),undefined)
  }
  entry.o.door.open=true
  assert.equal(sliderStep(entry,pads,far,[],args),undefined)
  args.openedHere=true
  for(const a of [pads[0],{...far,nextCell:pads[1]},{...pads[1],dead:true}])
    assert.equal(sliderStep(entry,pads,far,[a],args),undefined)
  assert.equal(sliderStep(entry,pads,far,[],args),false)
})
