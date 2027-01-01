import {test} from 'node:test'
import assert from 'node:assert/strict'
import {brief} from '../../../mapper/location-brief.mjs'
import {towns} from '../basin.mjs'
import {jobs,demand} from './demand.mjs'
import {reservations} from './shifts.mjs'
import {berthMatch} from './seats.mjs'
import {dutyStatus} from '../../../mapper/rotations.mjs'

const study={version:2,recipe:'town/mine',stage:'residents',seed:271101}
test('a relief is a person sharing an existing post',()=>{
  const spec=brief(study),roll=demand(towns.mine,spec.population)
  assert.equal(roll.count,38)
  assert.equal(roll.positions,37)
  assert.deepEqual(roll.wards.map(w=>w.jobs.length),[14,9,10,5])
  for(const population of [-1,0,37,39,'38',null]){
    assert.throws(()=>brief({...study,population}))
    assert.throws(()=>demand(towns.mine,population))
  }
  assert.throws(()=>brief({...study,era:'boom'}))
  assert.throws(()=>brief({...study,stage:'levels',population:38}))
  assert.throws(()=>jobs(['saloon','saloon']))
  assert.throws(()=>jobs(['absent']))
})

test('physical bed matching can backtrack around a cut aisle',()=>{
  const choices=[{id:'bed1',choices:[[1,1],[1,2]]},{id:'bed2',choices:[[2,1],[2,2]]}]
  const chosen=berthMatch(choices,partial=>partial.size<2||partial.get('bed1')[1]===2)
  assert.deepEqual(chosen.get('bed1'),[1,2])
  assert.throws(()=>berthMatch(choices,()=>false))
  assert.throws(()=>berthMatch(choices.map(o=>({...o,choices:[[4,5]]}))))
})

const worker=(id,name,at,sleep)=>({id,name,workPlan:{post:'desk',bed:id,service:'repair'},
  shifts:[{at:0,kind:at?'sleep':'work',cell:at?sleep:[4,4]},
    {at:720,kind:at?'work':'sleep',cell:at?[4,4]:sleep}]})
test('check every claim across midnight including the change itself',()=>{
  const first=worker('day','Day watch',false,[1,2]),second=worker('night','Night watch',true,[2,1])
  assert.deepEqual(reservations([first,second]),{changes:2,beds:2,posts:1})
  assert.throws(()=>reservations([first,first]),/identity/)
  assert.throws(()=>reservations([first,{...second,workPlan:first.workPlan}]),/bed/)
  second.shifts[1].at=719
  assert.throws(()=>reservations([first,second]),/claims/)
  second.shifts[1].cell=[6,6]
  assert.throws(()=>reservations([first,second]),/watch/)
})

test('service needs a living, stationary worker on the shift cell',()=>{
  const w=worker('desk','Clerk',false,[1,2]),t={}
  const location={},s={map:{},at:a=>a===t?t.loc:location}
  assert.match(dutyStatus(w,t,w.shifts[0],s),/post/)
  t.loc=location
  assert.equal(dutyStatus(w,t,w.shifts[0],s),'')
  for(const k of ['hostile','dead','ko','movingPose','resting','downed']){
    t[k]=true
    assert.match(dutyStatus(w,t,w.shifts[0],s),/post/)
    delete t[k]
  }
  assert.match(dutyStatus(w,t,w.shifts[1],s),/Off duty/)
  assert.equal(dutyStatus({},t,null,s),'')
})
