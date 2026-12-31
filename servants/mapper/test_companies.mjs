import {oreWeapons} from './content.mjs'
// Reproduce every new roadside company and stand on the actual map grid.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import * as W from './world.mjs'
import {families,roadCard,ordinary,terrainFor,retireRange} from './frontier/range.mjs'
import {companies} from './frontier/companies.mjs'
import {skins,weapons} from './content.mjs'
import {originalRoster} from './original_roster.mjs'
import {weaponClass} from './sheets.mjs'
const dir=process.argv[2]
const root=JSON.parse(readFileSync(dir+'/'+readdirSync(dir).find(f=>/^charter-.*json$/.test(f))))
const reg=W.prototypes(JSON.parse(readFileSync(dir+'/catalog.json')))
const original=JSON.parse(readFileSync(new URL('../tools/updates/originals.json',import.meta.url)))
const offered=new Map(),rows=[],seeds={}
for(const f of families)for(const v of f.variants){
  const old={id:v.id,variant:v.variant,family:v.family,reason:false,stamp:'1/leg/1'}
  assert.equal(roadCard(root,old),v)
  assert(!roadCard(root,{...old,company:'forged'}))
  for(const a of companies(v)){
    assert(!offered.has(a.map))
    offered.set(a.map,a)
    const map=terrainFor(a.map,reg)
    assert.equal(map.id,a.map)
    W.validate(map,reg)
    const scene=W.compile(map,reg),ends=map.trailEnds.map(p=>scene.at(W.hex(map,...p)))
    const slots=new Set(map.actors.map(t=>scene.at(t)))
    assert.equal(slots.size,map.actors.length)
    assert(W.route(...ends,{occupied:slots}),map.id)
    for(const actor of map.actors){
      assert(skins.includes(actor.skin),actor.skin)
      assert(!actor.weapon||weapons.includes(actor.weapon)||
        actor.skin==='SuperMutant'&&oreWeapons.includes(actor.weapon))
      const p=originalRoster[actor.skin]
      if(p&&!p.overlay&&actor.weapon){
        assert(original[p.id][2][weaponClass(actor.weapon)+'/Idle'],actor.skin+' '+actor.weapon)
      }
      for(const e of ends){
        assert(W.route(e,scene.at(actor))?.length>=3,actor.id)
        if(actor.ai==='hostile'){
          const gap=Math.hypot(e.x-actor.x,(e.y-actor.y)*1.32)/W.HEX.dx
          assert(gap>actor.reach||scene.trace(actor,e,'sight')&&scene.trace(e,actor,'sight'),actor.id)
        }
      }
    }
    const k=map.actors[0].id,z='mapper-'+a.map
    const visit={regions:{[a.map]:{}},deaths:{[k]:true},seen:{[k]:1}}
    const state={npcCombat:{[z+':'+k]:{}},drops:[{zoneId:z}]}
    retireRange(visit,state,a.map)
    assert(visit.deaths[k])
    retireRange(visit,state,null)
    assert.deepEqual(visit,{regions:{},deaths:{},seen:{}})
    assert.deepEqual(state,{npcCombat:{},drops:[]})
    rows.push([map.id,map.actors.length])
  }
}
for(const link of root.routes.links){
  for(const route of [link.a+'/'+link.b,link.b+'/'+link.a]){
    for(let seed=227400;seed<229400;seed++){
      const c=ordinary({seed,events:{}},link.kind,1,route,false,'foot',40,false,{profile:{level:14}})
      if(!c?.company)continue
      const m=roadCard(root,JSON.parse(JSON.stringify(c)))
      assert(m&&m.original===c.id&&(!m.routes.length||m.routes.includes(route)))
      const old=roadCard(root,{...c,approach:undefined})
      assert.equal(m.map.split('-z')[0],old.map)
      if(c.approach!==undefined&&!seeds[old.map])assert(terrainFor(m.map,reg).formation)
      seeds[old.map]??={route,seed}
    }
  }
}
for(const id of offered.keys())assert(seeds[id],'unreachable '+id)
console.log('PASS maps, approaches, cleanup, old tickets and eligible selections',
  rows.length,rows.reduce((s,v)=>s+v[1],0))
