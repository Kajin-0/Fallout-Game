import test from 'node:test'
import assert from 'node:assert/strict'
import {restoredCast} from './restored.mjs'
import {strike} from './sheets.mjs'
import {originalRoster} from './original_roster.mjs'

const t={skin:'RoadLocal'}
const row={sid:106,group:'Body',block:5,name:'Punch',page:'p',width:70,height:60,
  times:[0,5,12],keys:12,frames:Array.from({length:6},(_,d)=>
    [0,1,2].map(i=>[i*20,d*10,20,10,9,8]))}
const image={naturalWidth:70,naturalHeight:60}
test('Passenger stays on 106 and hits on the live combat clock in all six directions',async()=>{
  assert.deepEqual(originalRoster.RoadLocal,{id:106})
  const v=restoredCast({RoadLocal:[row]},async()=>image)
  const commit=await v.prepare([t])
  assert.deepEqual(v.active(),[])
  commit()
  const out=[],g={drawImage:(...a)=>out.push(a)}
  for(let d=0;d<6;d++){
    for(const [time,u] of [[.259,0],[.26,20],[.28,20],[.76,40]]){
      const [name,phase]=strike(t,{wind:.26,t:time,span:.76},'Body',{Punch:[5,12,5]})
      assert.ok(v.draw(t,'Body',name,d,0,4,200,300,g,phase))
      assert.deepEqual(out.pop(),[image,u,10*d,20,10,182,284,40,20])
    }
    for(const name of ['Dodge','Down','RearHit','Rise','Archive'])
      assert.equal(v.draw(t,'Body',name,d,0,4,200,300,g),false)
  }
  const leave=await v.prepare([])
  assert.deepEqual(v.active(),['RoadLocal/Body/Punch'])
  leave()
  assert.deepEqual(v.active(),[])
})
test('Faults fall back to the native action as a unit and leave other actors alone',async()=>{
  for(const edit of [{times:[0,4,12]},{keys:11},{sid:105},{frames:row.frames.slice(1)},
    {group:'Rifle'},{block:4},{times:[0,5,6,12]},{name:'Dodge'},{width:2},{}]){
    let calls=0
    const v=restoredCast({RoadLocal:[{...row,...edit}]},async()=>{
      calls++
      if(!Object.keys(edit).length)throw Error('Unavailable')
      return image
    })
    ;(await v.prepare([{skin:'StreetLocal'}]))()
    assert.equal(calls,0)
    ;(await v.prepare([t]))()
    assert.deepEqual(v.active(),[])
  }
})
