import test from 'node:test'
import assert from 'node:assert/strict'
import {studies} from '../../../mapper/loc02/benchmarks.mjs'
import {specification} from '../../../mapper/location-spec.mjs'
import {request} from '../../../mapper/loc02/actions.mjs'
import {preference} from '../revision/compare.mjs'
import {qualification} from '../cases.mjs'
import {planar,rooms,variation,variety} from './variation.mjs'

test('Only registered studies, unsigned seeds and supported times reach either interface',()=>{
  const primary=qualification().rows.filter(s=>s.film==='primary')
  const recipes=new Set()
  for(const study of studies){
    const {recipe,seed,maps}=study
    assert(recipe.startsWith('study/')&&!recipes.has(recipe)&&maps>0)
    recipes.add(recipe)
    const row=primary.find(r=>'study/'+r.site.replaceAll('_','-')===recipe)
    assert.equal(row?.seed,seed)
    const raw={version:2,recipe,seed}
    assert.deepEqual(specification(raw),{...raw,time:'day'})
    const spec={...raw,time:'night'}
    assert.deepEqual(request({version:1,action:'rank',spec}).spec,spec)
    for(const bad of [{file:'copy'},{population:-1},{exclude:[]},{seed:1.2},{time:'dawn'},{seed:-1}])
      assert.throws(()=>specification({...raw,...bad}))
    assert.throws(()=>request({version:1,action:'rank',spec:{...spec,seed:4294967294}}))
  }
  assert.throws(()=>specification({version:2,recipe:'study/../bad',seed:271001}))
})

test('Walking cost cannot hide an outlier or count an absent approach',()=>{
  const v={manifest:{checks:[{access:{a:{into:12,delivery:8},b:{into:23,delivery:5}}}]}}
  const expected={mean:12,longest:23,samples:4,cost:17.5}
  assert.deepEqual(preference(v),expected)
  assert.deepEqual(preference({manifest:{stationWalks:[12,8,23,5]}}),expected)
  assert.throws(()=>preference({manifest:{checks:[]}}))
  assert.throws(()=>preference({manifest:{stationWalks:[2,null]}}))
})

test('Translation, order and all eight square symmetries leave a physical arrangement unchanged',()=>{
  const a=[[1,2,'supply'],[7,8,'trade'],[4,9,'watch']]
  for(const x of [-1,1])for(const y of [-1,1])for(const turn of [0,1]){
    const p=a.map(([u,v,c])=>[17+x*(turn?v:u),32+y*(turn?u:v),c])
    assert.equal(planar(p.reverse()),planar(a))
  }
  assert.notEqual(planar(a),planar([[1,2,'trade'],[7,8,'supply'],[4,9,'watch']]))
})

test('A moved or renamed leaf on the same wall does not count as another room route',()=>{
  const entry={from:'street',to:'lobby',access:'public',id:'a',y:2}
  const unit={d:{program:'inn',rows:[['lobby','lobby'],['lobby','street']]},links:[entry]}
  const same={...unit,links:[{...entry,y:1,id:'b'}]}
  assert.deepEqual(rooms(unit),rooms(same))
  assert.notEqual(rooms(unit).routes,rooms({...unit,links:[{...entry,access:'staff'}]}).routes)
  const manifest=(id,local)=>({districts:[{center:[5,5],units:[unit],front:[
    {id,rect:[1,2,3,4],form:{type:'inn'},lane:[2,4],local}
  ],lines:[{id:'path-'+id}]}]})
  const rows=[manifest('shop',true),manifest('tavern',true),manifest('inn',false)]
    .map((m,seed)=>({seed,variation:variation(m)}))
  const summary=variety(rows)
  assert.equal(summary.parcels,1)
  assert.equal(summary.choices,2)
  assert.deepEqual(summary.duplicates,[{seed:1,prior:0}])
})
