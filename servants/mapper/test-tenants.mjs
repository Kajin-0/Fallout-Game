import {edition} from './survey/edition.mjs'
import {prototypes} from './world.mjs'
// Run against the cumulative M01 kit. Exercise the real slot reader,
// including its first validation of the retired address.
import assert from 'node:assert/strict'
import {readFileSync as read, existsSync} from 'node:fs'
import {join} from 'node:path'
import {slotsFor,fromDistrict} from './frontier/records.mjs'
import {hex} from './world.mjs'
const kit=process.argv[2]
const get=n=>JSON.parse(read(join(kit,n+'.json')))
const book=get('charter-'+get('catalog').charterHash)
const k=get('catalog')
const yard=edition(book,prototypes({...k,pieces:k.pieces.concat(get('survey/pieces'))}),get('survey/bound')).maps.find(m=>m.id==='outer-court')
for(const m of book.maps){
  assert(m.id!=='stacks'&&m.district!=='stacksTenements')
  assert(!m.exits.some(e=>e.to==='stacks'))
}
for(const n of ['servants/mapper/album/stacks.jpg','servants/art/vc_stacks_tenements.webp',
  'dependencies/regions/stacks.json','dependencies/regions/district-stacksTenements.json'])
  assert(!existsSync(join(kit,'..',n)),n)
const root={...book,maps:[yard],m01:1,charter:undefined,routes:undefined}
const rules={items:{ammo:{}},districts:{outerCourtyard:yard},gear:[]}
const store=slotsFor(root,null,rules,new Map())
const old='stacksTenements',id='washHand',key=old+':'+id,zoneId=old
const state={profile:{level:1},hp:20,maxHP:20,clockMin:420,caps:66,bag:{ammo:3},active:0,
  combat:{active:false,foe:{}},hands:[null,null],story:{workStreet:false,courtBuildings:false,joraFreed:true},
  npcCombat:{[key]:{zoneId,id,hp:0,dead:true,loot:{ammo:1}}},
  drops:[{zoneId,x:80,y:50,id:'ammo',qty:3}],
  companion:{zoneId,x:40,y:28,waitingZone:old,hp:5,bag:{}}}
const sample={v:21,zoneId,state,player:{x:1480,y:990,row:2,dir:1}}
const input={...fromDistrict(sample,root,88),m01:1}
const open=v=>store.unpack(JSON.stringify(v))
assert.throws(()=>open({...input,city:{zoneId,player:{x:2865,y:500}}}),/return address/)
const moved=open(input)
const here='outerCourtyard'
assert.equal(moved.city.zoneId,here)
assert.equal(moved.city.player.x,hex(yard,107,174).x)
assert.equal(moved.city.player.y,hex(yard,107,174).y)
assert.equal(moved.city.player.row,2)
assert.equal(moved.state.companion.waitingZone,here)
assert.equal(moved.state.drops[0].zoneId,here)
assert.equal(moved.state.drops[0].qty,3)
assert.deepEqual(Object.keys(moved.state.npcCombat),[here+':'+id])
assert(moved.state.npcCombat[here+':'+id].dead&&moved.state.story.joraFreed)
assert.deepEqual(moved.road,input.road)
assert.deepEqual(open(moved),moved)
console.log('PASS no detached map, links or package residue, original bounds, address, casualties, waiting party, drops, save round trip')
