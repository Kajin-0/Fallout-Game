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
const seeds=new Set(),forms=new Set()
for(const k of Object.keys(landTypes).filter(k=>landTypes[k].rate)){
  const ids=names.filter(name=>addresses.get(name)===k)
  assert(ids.length)
  for(let i=0;i<20;i++){
    const n=ids[i%ids.length],seed=Math.floor(rand()*4294967296),m=sector(reg,n,seed,k)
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
assert.equal(seeds.size,120);assert.equal(forms.size,seeds.size)
console.log('PASS terrain seeds, through walks, marker approaches and persistent changes',
  {uniqueSeeds:seeds.size,differentLayouts:forms.size,through,approaches,changes})
