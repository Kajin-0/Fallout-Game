import {edition} from './survey/edition.mjs'
import {prototypes} from './world.mjs'
// Run against the cumulative M01 kit. Exercise the real slot reader,
// including its first validation of the retired address.
import assert from 'node:assert/strict'
import {readFileSync as read, existsSync} from 'node:fs'
import {join} from 'node:path'
import {slotsFor,fromDistrict} from './frontier/records.mjs'
import {hex} from './world.mjs'
import {campaign,districts} from './frontier/current.mjs'
import {outdoors,sectors} from './frontier/camps.mjs'
import {registry,page} from './project.mjs'
const kit=process.argv[2]
const get=n=>JSON.parse(read(join(kit,n+'.json')))
const book=get('charter-'+get('catalog').charterHash)
const k=get('catalog')
const reg=prototypes({...k,pieces:k.pieces.concat(get('survey/pieces'))})
const source=edition(book,reg,get('survey/bound'))
const projected=campaign(source)
const ids=new Set(projected.maps.map(m=>m.id))
let edges=0
for(const m of projected.maps)for(const e of m.exits){
  assert(page(projected,e.to)?.exits.some(r=>r.id===e.target&&r.to===m.id),m.id+'/'+e.id)
  ++edges
}
const sectorsById=sectors(projected.routes)
outdoors(projected,registry(reg,projected))
for(const id of sectorsById.keys()){
  assert(!ids.has(id))
  const generated=page(projected,id)
  assert.equal(generated.id,id)
  for(const e of generated.exits)assert(page(projected,e.to),e.to)
}
console.log('PASS registered maps, authored exits and distinct sector addresses',ids.size,edges,sectorsById.size)
const pages=projected.maps.filter(m=>m.district)
assert.equal(pages.length,11)
for(const m of pages){
  assert.equal(districts[m.district],m.id)
  for(const e of m.exits)assert(pages.find(n=>n.id===e.to)?.exits.some(x=>x.target===e.id&&x.to===m.id))
}
const yard=pages.find(m=>m.id==='outer-court')
const changed=source.maps.map(m=>m.id===yard.id?{...m,survey:{...m.survey,source:'wrong'}}:m)
assert.throws(()=>campaign({...source,maps:changed}),/Wrong M01 floor/)
assert.throws(()=>campaign({...source,edition:4}),/Expected the M01/)
assert.throws(()=>campaign({...source,maps:source.maps.filter(m=>m.id!=='medbay')}),/districts/)
for(const m of book.maps){
  assert(m.id!=='stacks'&&m.district!=='stacksTenements')
  assert(!m.exits.some(e=>e.to==='stacks'))
}
for(const n of ['servants/mapper/album/stacks.jpg','servants/art/vc_stacks_tenements.webp',
  'dependencies/regions/stacks.json','dependencies/regions/district-stacksTenements.json'])
  assert(!existsSync(join(kit,'..',n)),n)
const root={...book,maps:[yard],m01:1,charter:1,routes:undefined}
const rules={items:{ammo:{}},districts:{outerCourtyard:yard},gear:[]}
const mem=new Map()
const store=slotsFor(root,null,rules,{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)})
const old='stacksTenements',id='washHand',key=old+':'+id,zoneId=old
const state={profile:{level:1},hp:20,maxHP:20,clockMin:420,caps:66,bag:{ammo:3},active:0,
  combat:{active:false,foe:{}},hands:[null,null],story:{workStreet:false,courtBuildings:false,joraFreed:true},
  npcCombat:{[key]:{zoneId,id,hp:0,dead:true,loot:{ammo:1}}},
  drops:[{zoneId,x:80,y:50,id:'ammo',qty:3}],
  companion:{id:'bex',zoneId,x:40,y:28,waitingZone:old,hp:5,bag:{}}}
const sample={v:21,zoneId,state,player:{x:1480,y:990,row:2,dir:1}}
const input={...fromDistrict(sample,root,88),m01:1}
const open=v=>store.unpack(JSON.stringify(v))
const rejected=/unsupported campaign layout/
assert.throws(()=>open({...input,city:{zoneId,player:{x:2865,y:500}}}),rejected)
assert.throws(()=>open(input),rejected)
const here='outerCourtyard'
const now=structuredClone(input)
Object.assign(now,{streetPlan:2,charter:1})
Object.assign(now.state.story,{workStreet:true,courtBuildings:true,courtyardSeed:2})
now.city={zoneId:here,player:{...now.city.player,...hex(yard,107,174)}}
for(const t of [now.state.companion,now.state.drops[0],now.state.npcCombat[key]])t.zoneId=here
now.state.companion.waitingZone=here
now.state.npcCombat={[here+':'+id]:now.state.npcCombat[key]}
const live=open(now)
assert.equal(live.city.zoneId,here)
assert.deepEqual(live.city.player,now.city.player)
assert.equal(live.state.companion.waitingZone,here)
assert.deepEqual(live.state.drops,[{zoneId:here,x:80,y:50,id:'ammo',qty:3}])
assert.deepEqual(Object.keys(live.state.npcCombat),[here+':'+id])
assert(live.state.npcCombat[here+':'+id].dead&&live.state.story.joraFreed)
assert.deepEqual(live.road,input.road)
assert.deepEqual(open(live),live)
for(const zoneId of [old,'vcMaintenance','vcCouncilChamber','processingAnnex','vcSpittoon','vcAllocation','vcAmenities'])
  assert.throws(()=>open({...now,city:{...now.city,zoneId}}),rejected)
for(const patch of [{workStreet:false},{courtBuildings:false},{courtyardSeed:0}])
  assert.throws(()=>open({...now,state:{...now.state,story:{...now.state.story,...patch}}}),rejected)
for(const patch of [{streetPlan:1},{m01:undefined},{charter:undefined},{state}])
  assert.throws(()=>open({...now,...patch}),rejected)
for(const slot of ['quick','prior.quick']){
  mem.clear()
  mem.set(store.prefix+'quick',JSON.stringify(now))
  mem.set(store.prefix+slot,JSON.stringify(input))
  const original=new Map(mem)
  const why=[]
  const latest=store.latest(reason=>why.push(reason))
  if(slot==='quick'){
    assert.equal(latest.record,undefined)
    assert.match(why[0],rejected)
  }else{
    assert.equal(latest.record.city.zoneId,here)
    assert.deepEqual(why,[])
  }
  assert.throws(()=>store.write('quick',{...now,updated:now.updated+1}),rejected)
  assert.deepEqual(mem,original)
}
console.log('PASS current and retired addresses, party, drops, round trip, protected primary and recovery and reciprocal city graph')
