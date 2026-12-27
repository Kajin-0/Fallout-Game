import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {checkContent} from './content.mjs'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {compose} from './frontier/world.mjs'
import {landTypes,chart,point,center} from './frontier/country.mjs'
import {outdoors,sector} from './frontier/camps.mjs'
import {patch} from './frontier/explore.mjs'
import {mix,hash} from './frontier/author.mjs'
const reg=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json','utf8')))
const root=compose(X.decode(readFileSync(new URL('dry-wells.json',import.meta.url),'utf8'),reg),reg)
const table=chart(root.routes),addresses=new Map()
const raw=JSON.stringify(root)
outdoors(root,reg)
for(const [i,c] of table.cells.entries()){
  if(c.rate&&point(center(i)))addresses.set(patch(root.routes,center(i)),c.id)
}
assert(!X.page(root,'outcrop-water-9-3'))
assert(!X.page(root,'outcrop-sage-99-999'))
const names=[...addresses.keys()],rand=mix(227412)
const first=X.page(root,names[0])
for(let i=1;i<=28;i++)assert(X.page(root,names[i]))
const after=X.page(root,names[0])
assert.notEqual(first,after)
assert.deepEqual(first,after)
assert.equal(JSON.stringify(root),raw)
console.log('PASS legal addresses and deterministic reconstruction after eviction',names.length)
let through=0,approaches=0,changes=0
const seeds=new Set(),forms=new Set(),families=new Set()
for(const k of Object.keys(landTypes).filter(k=>landTypes[k].rate)){
  const ids=names.filter(name=>addresses.get(name)===k)
  assert(ids.length)
  for(let i=0;i<20;i++){
    const n=ids[i%ids.length],seed=Math.floor(rand()*4294967296),m=sector(reg,n,seed,k)
    families.add(m.title)
    checkContent({maps:[m]})
    const scene=W.compile(m,reg)
    const ends=m.trailEnds.map(pos=>scene.at(W.hex(m,...pos)))
    assert.equal(scene.start,ends[0])
    assert.equal(scene.islands.length,0,n)
    assert(scene.denied.length>1)
    assert(!m.objects.some(o=>o.contents||o.action?.apply?.give||o.action?.apply?.xp))
    for(const a of ends){
      assert(a)
      const path=W.route(a,ends.find(c=>c!==a))
      assert(path?.length>4&&path.every(c=>scene.at(c)===c))
      through++
      for(const o of m.objects.filter(o=>o.action)){
        assert(W.approach(scene,o,a),n+' '+o.id+' '+seed)
        approaches++
      }
    }
    const before=m.objects.find(o=>o.id==='pointer')
    const o=W.restoredObject(before,{fixtures:{pointer:true}})
    assert.equal(o.proto,'right-board')
    assert(!o.action&&o.x>before.x)
    changes++
    seeds.add(seed);forms.add(hash(JSON.stringify([m.terrain,m.objects])))
  }
}
assert.equal(families.size,6)
console.log('Six field titles',...families)
assert.equal(seeds.size,120);assert.equal(forms.size,seeds.size)
console.log('PASS terrain seeds, through walks, marker approaches and persistent changes',
  {uniqueSeeds:seeds.size,differentLayouts:forms.size,through,approaches,changes})

// Cover the actual installed chart too. Seeded tests alone can miss a
// particular dressing that traps a companion on a map edge.
const counts={},samples={}
let safe=0,blind=0,open=0
for(const [id,type] of addresses){
  const m=X.page(root,id)
  assert.equal(m.surface,type)
  const scene=W.compile(m,reg)
  const [a,b]=m.trailEnds.map(pos=>scene.at(W.hex(m,...pos)))
  assert(a&&b&&a.near.length>=3&&b.near.length>=3,id+' rim')
  assert.equal(scene.islands.length,0,id)
  const trail=W.route(a,b)
  assert(trail&&trail.length>4,id)
  for(const obj of m.objects.filter(o=>o.action)){
    assert(W.approach(scene,obj,a)&&W.approach(scene,obj,b),id+' '+obj.id)
  }
  const wall=scene.layers.shot.find(hit=>hit.flags.sight&&hit.flags.move)
  assert(wall,id+' must contain solid cover')
  const from={x:wall.l-60,y:(wall.t+wall.b)/2},to={x:wall.r+60,y:from.y}
  for(const ch of ['sight','shot','move'])assert(W.ray(scene,ch,from,to),id+' '+ch)
  blind++
  for(const cell of a.near)if(!W.ray(scene,'sight',a,cell)){
    assert(!W.ray(scene,'shot',a,cell))
    open++
  }
  safe++
  counts[type]=(counts[type]||0)+1
  samples[type]??=new Set()
  for(const obj of m.objects)if(!obj.action)samples[type].add(obj.proto)
}
const banks=Object.values(samples)
for(const a of banks)for(const b of banks){
  if(a!==b)assert([...a].filter(k=>!b.has(k)).length>=3)
}
assert.equal(safe,addresses.size)
console.log('PASS installed grounds, through paths, blocked rays and open departure lanes',{safe,blind,open,counts})
