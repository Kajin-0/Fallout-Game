// Price and route audit, using the same authored documents and access methods
// as field.mjs. The main game supplies the price book to qa_supplies.cjs.
import assert from 'node:assert/strict'
import {writeFileSync,readFileSync} from 'node:fs'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {compose} from './frontier/world.mjs'
import {settlements} from './frontier/districts/settlements.mjs'
import {extend} from './frontier/charter/index.mjs'
import {tradingHours} from './rotations.mjs'
import {clerk} from './charter_driver.mjs'
import {entry,matches} from './ledger.mjs'
import {response} from './frontier/modoc/response.mjs'

const reg=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json')))
const dry=X.decode(readFileSync(new URL('dry-wells.json',import.meta.url),'utf8'),reg)
const before=settlements(compose(dry,reg),reg)
const root=extend(structuredClone(before),reg)
const stalls=[],animals=[],caches=[],deck=[]
const armor=['jacket','leather','metal','combat','power']
const original=new Map(before.maps.flatMap(m=>m.actors.map(a=>[m.id+'/'+a.id,a.shop])))
const stock=bag=>Object.entries(bag||{}).filter(([k])=>armor.includes(k))
for(const map of root.maps){
  const {id}=map
  const road=root.encounters.find(e=>e.map===id)
  for(const a of map.actors){
    if(['Rat','Radscorpion','Dog'].includes(a.skin)){
      animals.push({map:id,id:a.id,skin:a.skin,ai:a.ai,hp:a.hp,where:road?.land||map.title})
      assert(!a.shop)
    }
    if(!a.shop)continue
    const {bag,caps,barter}=a.shop,booth=!a.dialogue
    const region=booth?'city':road?'road':map.site||'wells'
    const pos=id+'/'+a.id
    const prior=original.get(pos)
    if(prior)assert.deepEqual(prior,a.shop,pos)
    assert(caps>=0&&Object.keys(bag).length&&Object.values(bag).every(n=>Number.isInteger(n)&&n>0),pos)
    if(booth)assert(['shops','lab'].includes(id),pos)
    else{
      const s=clerk(root,{merchants:{}})
      s.at(map.site||'wells',id)
      const d=root.dialogues[a.dialogue],u=s.session
      const key=entry(u,d)
      const line=d.charter&&u.charterLine(a.dialogue,key,a)||response(u,d,key)
      const offer=u.sideLine?.(a,line,null,false)||line
      assert(offer.choices.some(c=>c.trade&&matches(u,c.when)&&matches(u,c.test)),pos)
      assert(Array.from({length:24},(_,i)=>!tradingHours(a,i*60,u)).some(Boolean),pos)
    }
    stalls.push({region,map:id,prior:!!prior,id:(booth?'booth-':'stall-')+a.id,
      name:a.name,barter:barter??30,caps,bag})
  }
  for(const o of map.objects){
    for(const [k,n] of stock(o.contents?.bag))caches.push([id,o.id,k,n])
  }
}
for(const [id,d] of Object.entries(root.dialogues))for(const [key,node] of Object.entries(d.nodes)){
  for(const c of node.choices)for(const [k,n] of stock(c.apply?.bag))caches.push([id,key,k,n])
}
for(const e of root.encounters){
  const map=root.maps.find(m=>m.id===e.map)
  assert(map,e.id)
  const fauna=animals.filter(a=>a.map===map.id).map(a=>a.skin)
  deck.push({id:e.id,title:e.title,map:map.id,land:e.land,kinds:e.kinds,fauna})
  if(fauna.includes('Dog'))assert(map.actors.filter(a=>a.skin==='Dog').every(a=>a.ai!=='hostile'))
  for(const skin of new Set(fauna)){
    const range={Rat:['homestead','field'],Dog:['graves','homestead'],Radscorpion:['canyon','wreck']}
    assert(range[skin].includes(e.land),e.id+' '+e.land)
  }
}
assert.equal(new Set(stalls.map(x=>x.id)).size,stalls.length)
assert.equal(stalls.length,56)
assert.equal(stalls.filter(s=>s.prior).length,[...original.values()].filter(Boolean).length)
assert.equal(stalls.filter(x=>x.bag.metal).length,1)
assert(stalls.every(x=>!x.bag.combat&&!x.bag.power))
assert.deepEqual(caches.filter(x=>x[3]>0).map(x=>x[2]).sort(),['jacket','leather'])
assert.equal(deck.length,86)
assert.equal(new Set(deck.map(x=>x.id)).size,deck.length)
const at=process.env.GATE_PROOF
if(at)writeFileSync(at+'/circuits.json',JSON.stringify({stalls,animals,deck,caches},null,2))
console.log('PASS stall dialogues, city booths, armor caches and road fauna',
  stalls.length,stalls.filter(a=>a.prior).length,caches,animals.length,deck.length)
