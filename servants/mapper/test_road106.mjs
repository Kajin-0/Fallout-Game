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

test('Passenger draw uses the registered support sample without rounding its ground position',async()=>{
  const neutral=Array.from({length:6},()=>[[0,0,20,10,5,6],[0,0,20,10,5,6]])
  const supports=neutral.map((_,d)=>[[0,10*d,18,9,4,3],[20,10*d,18,9,9,4]])
  const walk={...row,name:'Walk',block:1,frames:neutral,supports,times:[0,12]}
  const cast=restoredCast({RoadLocal:[walk]},async()=>image)
  ;(await cast.prepare([t]))()
  const out=[],g={drawImage:(...a)=>out.push(a)}
  for(let d=0;d<6;d++){
    assert.ok(cast.draw(t,'Body','Walk',d,0,3,50.25,90.5,g,0,{id:1}))
    assert.deepEqual(out.pop(),[image,20,10*d,18,9,36.75,84.5,27,13.5])
    assert.ok(cast.draw(t,'Body','Walk',d,0,3,50.25,90.5,g,0))
    assert.deepEqual(out.pop(),[image,0,0,20,10,43,82,30,15])
  }
  for(const bad of [supports.slice(1),[[],...supports.slice(1)],
      [[[70,0,18,9,1,2],supports[0][1]],...supports.slice(1)]]){
    const missing=restoredCast({RoadLocal:[{...walk,supports:bad}]},async()=>image)
    ;(await missing.prepare([t]))()
    assert.equal(missing.draw(t,'Body','Walk',1,0,3,0,0,g,0,{id:1}),false)
  }
})

test('an independently authored NPC can use the Junkie without Passenger identity or encounter data',async()=>{
  const {skins}=await import('./content.mjs')
  const {actorSource}=await import('./zone.mjs')
  assert.ok(skins.includes('RoadLocal'))
  const actor=actorSource({id:'test-resident',name:'Resident',skin:'RoadLocal',
    ai:'idle',scale:.94,dir:4,x:84,y:64})
  assert.equal(actor.id,'test-resident')
  assert.equal(actor.name,'Resident')
  assert.equal(actor.scale,.94)
  assert.equal(actor.dir,4)
  assert.equal(actor.fieldSpec.weapon,null)
  assert.equal(actor.fieldSpec.hostile,false)
  assert.equal(actor.fieldSpec.faction,'neutral')
  const cast=restoredCast({RoadLocal:[row]},async()=>image)
  const land=await cast.prepare([actor])
  land()
  assert.deepEqual(cast.active(),['RoadLocal/Body/Punch'])
})
