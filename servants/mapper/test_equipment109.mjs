import test from 'node:test'
import assert from 'node:assert/strict'
import {selectPose} from './sheets.mjs'
import {restoredCast} from './restored.mjs'
import {exposure} from './walk109.mjs'

const groups={Body:{clips:{}},Heavy:{clips:{}},Minigun:{clips:{}},
  Rocket:{clips:{Shot:[35,5],Launch:[37,8,2],Shot2:[36,6]}}}
for(const [weapon,group,fire] of [['m60','Heavy','Burst'],['flamer','Heavy','Flame'],
  ['vindicatorMinigun','Minigun','Burst'],['rocketLauncher','Rocket','Launch']]){
  test(weapon+' keeps the 109 clock on a miss, firing and recovery',()=>{
    const t={skin:'SuperMutant',weapon}
    const clips={...groups,[group]:{clips:{Shot:[0,5],Shot2:[0,6],...groups[group].clips}}}
    const pose=a=>selectPose(t,a,clips,0,false)
    const shot=time=>pose({attacker:t,kind:'npcShoot',weapon,wind:.32,t:time,span:.88})
    assert.deepEqual(shot(0),[group,'Shot',0])
    assert.deepEqual(shot(.32),[group,fire,group==='Rocket'?.25:0])
    if(group==='Rocket'){
      assert.equal(Math.floor(shot(.319999)[2]*8),1)
      assert.equal(Math.floor(shot(.320001)[2]*8),2)
    }
    assert.deepEqual(shot(.70).slice(0,2),[group,'Shot2'])
    const miss={target:t,pending:{hit:false},t:.44,span:.88}
    assert.deepEqual(pose(miss),[group,'Dodge',.5])
    assert.deepEqual(pose({...miss,target:null,mark:t}),[group,'Dodge',.5])
    assert.deepEqual(pose({...miss,pending:{hit:true}}),[group,'Idle',0])
    assert.deepEqual(pose(null),[group,'Idle',0])
  })
}

test('class change only publishes loaded groups on landing and never borrows an idle',async()=>{
  const rows=Object.keys(groups).map((group,i)=>({
    group,name:'Dodge',sid:109,block:[4,16,26,34][i],page:group,width:32,height:96,
    keys:2,times:[0,.25,.5,1],frames:Array.from({length:6},(_,d)=>
      [0,8,8,16].map((x,j)=>[x,16*d,8,16,-j,9]))
  }))
  const loads=[]
  const view=restoredCast({SuperMutant:rows},async page=>{
    loads.push(page)
    return {page,naturalWidth:32,naturalHeight:96}
  })
  const t={skin:'SuperMutant'},calls=[],g={drawImage:(im,...rest)=>calls.push([im.page,...rest])}
  ;(await view.prepare([t]))()
  assert.deepEqual(loads,['Body'])
  for(const [weapon,group] of [['m60','Heavy'],['vindicatorMinigun','Minigun'],['rocketLauncher','Rocket']]){
    const commit=await view.prepare([{...t,weapon}])
    const draw=(d,u)=>view.draw(t,group,'Dodge',d,0,2,100,150,g,u)
    assert.equal(draw(0,0),false)
    commit()
    for(let d=0;d<6;d++)for(const [u,i] of [[0,0],[.125,1],[.249,1],[.25,2],[.5,3],[1,3]]){
      assert.equal(draw(d,u),true)
      assert.deepEqual(calls.at(-1),[group,[0,8,8,16][i],16*d,8,16,100+i,141,8,16])
    }
    assert.equal(view.draw(t,group,'Idle',0,0,1,0,0,g),false)
    assert.equal(exposure(rows[0],undefined,1),3)
  }
  assert.deepEqual(loads,Object.keys(groups))
  const switchAt=tick=>selectPose({...t,weapon:'rocketLauncher'},null,groups,tick,false)
  assert.deepEqual(switchAt(1.9),['Rocket','Idle',0])
  const armed={...t,weapon:'rocketLauncher'}
  const change=u=>selectPose(armed,{kind:'wait',attacker:armed,putAway:'m60',t:u,span:1},groups,0,false)
  assert.deepEqual(change(.25),['Heavy','Unequip',.5])
  assert.deepEqual(change(.5),['Rocket','Equip',0])
})
