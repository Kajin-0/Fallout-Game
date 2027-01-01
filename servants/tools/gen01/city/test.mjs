// Headless generation contract. Tests operate on private, disposable documents.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from '../../../mapper/world.mjs'
import * as X from '../../../mapper/project.mjs'
import {palette} from '../../../mapper/environment/soil.mjs'
import {hash,transaction} from '../stop.mjs'
import {forms,library,lot,inspect} from './shell.mjs'
import {contact} from '../../../mapper/environment/layouts.mjs'
import {freeze,cores,arrival} from './ward.mjs'
import {graph,scaffold,generate,supply,test,revise,passage} from './city.mjs'

assert.throws(()=>graph('campaign',1))
assert.throws(()=>graph('mine',-1))
assert.throws(()=>lot('front','mirrored',[1,2]))
const used=new Set()
for(const place of Object.keys(cores)){
  const variants=new Set()
  for(const seed of freeze.seeds){
    const g=graph(place,seed)
    assert.deepEqual(graph(place,seed),g)
    assert.equal(new Set(g.wards.flatMap(r=>Object.values(r.streams))).size,21)
    assert.equal(new Set(g.links.map(l=>l.sign)).size,2)
    variants.add(hash(g.wards.map(w=>w.parcels.map(l=>l.origin))))
    const kinds=g.wards.flatMap(w=>w.program.forms)
    assert.equal(new Set(kinds).size,kinds.length,'Repeated building')
    for(const type of kinds)used.add(type)
  }
  assert.equal(variants.size,freeze.seeds.length)
}
assert.deepEqual(used,new Set(Object.keys(forms)))
console.log('Stable planning, two relative layouts per brief, all forms used')
if(!process.argv[2])process.exit(0)
const ctx=library(process.argv[2]),{reg}=ctx,pick=palette(reg)
// The frontage rule depends on projected cover, independent of identity.
const empty=ctx.base.maps[0],p=contact(empty,40,37)
const canopy={o:p,rect:{w:300,h:210}}
const pad=arrival(empty,canopy,40,31)
assert(W.hex(empty,...pad).y>p.y)
assert.equal(arrival(empty,{...canopy,rect:{w:100,h:80}},40,31),null)
assert.throws(()=>arrival(empty,{...canopy,o:contact(empty,40,44)},40,31),/No exposed/)
const [dir,only]=process.argv.slice(3)
for(const place of only?[only]:Object.keys(supply)){
  const streets=new Set()
  for(const n of freeze.seeds){
    const g=graph(place,n),f=scaffold(ctx,g),{root,data,receipt}=generate(ctx,g,f)
    if(dir){
      const read=k=>readFileSync(join(dir,String(n),place,k+'.json'),'utf8')
      assert.equal(hash(data),hash(read('project')),'Replay')
      if(n===freeze.seeds[0])assert.equal(hash(generate(ctx,g,f,true).data),hash(read('prior')))
    }
    assert.throws(()=>generate(ctx,g,structuredClone(f)),/Scaffold drift/)
    const caps=f.root.hero.caps
    f.root.hero.caps++
    assert.throws(()=>generate(ctx,g,f),/Scaffold drift/)
    f.root.hero.caps=caps
    streets.add(hash(receipt.sites.map(s=>s.track)))
    const edited=structuredClone(root)
    let count=0
    for(const m of edited.maps)for(const o of m.objects)o.label='Test '+count++
    assert.deepEqual(X.decode(X.encode(edited,reg),reg),edited)
    const rejection=[]
    for(const [i,m] of root.maps.entries()){
      const units=f.frames[i].units
      const broken=structuredClone(m)
      broken.survey.pins=[]
      assert.throws(()=>inspect(ctx,broken,units),/blocker/)
      const damaged=structuredClone(m)
      damaged.objects=damaged.objects.filter(o=>o.id!==units[0].entry)
      assert.throws(()=>inspect(ctx,damaged,units))
      for(const e of m.exits){
        const gate=e.when?.caps
        if(gate){
          assert(!passage(root,m.id,e.id,gate-1).ok)
          const trip=passage(root,m.id,e.id,gate)
          assert(trip.ok&&passage(root,trip.to,trip.via,0).ok)
        }
      }
    }
    for(const damage of [
      m=>m.survey.pins.pop(),
      m=>m.landscapeInput.routes.pop(),
      m=>m.objects.find(o=>o.door).door.open=true,
      m=>delete m.terrain[m.landscapeInput.lock[0]],
      m=>m.exits[0].arrival=m.spawn,
      m=>m.exits[0].target='missing',
      m=>m.exits[0].when={caps:0}
    ]){
      const out=transaction(root,draft=>{
        damage(draft.maps[0])
        test(ctx,f,draft)
        return {root:draft}
      })
      assert(!out.ok&&out.root===root)
      rejection.push(out.reason.slice(0,68))
    }
    const row={place,n,hash:hash(data),count,rejection}
    if(n===freeze.seeds[0]){
      const previous=structuredClone(root),m=previous.maps[0]
      const group=m.landscape.groups.find(g=>g.objects.length>1)
      const [first,second]=group.objects
      const obj=m.objects.find(o=>o.id===first.id)
      obj.label='Local mark'
      m.objects=m.objects.filter(o=>o.id!==second.id)
      const [tile,lock]=Object.keys(m.landscape.under).filter(k=>!m.objects.some(o=>W.address(m,o)===k))
      const print=m.terrain[tile]===pick('edg5001')?pick('edg5000'):pick('edg5001')
      m.terrain[tile]=print
      m.landscapeInput.brushLocks=[lock]
      const next=revise(ctx,g,previous,'center',freeze.seeds[1])
      assert(next.ok,next.reason)
      const revised=next.root.maps[0]
      assert.deepEqual(revised.objects.find(o=>o.id===obj.id),obj)
      assert(!revised.objects.some(o=>o.id===second.id))
      assert.equal(revised.terrain[tile],print)
      assert.equal(revised.terrain[lock],m.terrain[lock])
      assert.notEqual(hash(m.terrain),hash(revised.terrain))
      assert.deepEqual(next.root.maps.slice(1),previous.maps.slice(1))
      const refused=structuredClone(root)
      refused.maps[0].exits=[]
      const failed=revise(ctx,g,refused,'center',n)
      assert(!failed.ok&&failed.root===refused)
      row.edits=[obj.id,second.id,tile,lock]
      row.refused=failed.reason
    }
    console.log(JSON.stringify(row))
  }
  assert.equal(streets.size,2)
}
