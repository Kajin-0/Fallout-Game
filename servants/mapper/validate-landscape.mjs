// node validate-landscape.mjs PRIVATE_KIT > PRIVATE/results.jsonl
// First ten trials per profile are complete fields. The other 190 are
// asymmetric subfields with new entries and constraints, including no-fits.
import fs from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {example,examples} from './environment/layouts.mjs'
import {compose,compiler,sources} from './environment/compose.mjs'
import {name,key,pair} from './environment/plan.mjs'
import {random} from './environment/shapes.mjs'

const read=s=>JSON.parse(fs.readFileSync(join(process.argv[2],s+'.json')))
const catalog=read('catalog')
catalog.pieces.push(...read('survey/pieces'))
const reg=W.prototypes(catalog),roll=random(227421)
const maps=Object.fromEntries([...new Set([...sources,...Object.values(examples).map(d=>d.source)])]
  .map(s=>[s,read('survey/sites/survey-'+s).maps[0]]))
const make=compiler(reg,maps)
const bases=Object.entries(examples).map(([profile,d])=>[profile,example(reg,profile,maps[d.source])])

function windowOf(profile,base){
  const m=structuredClone(base),[u0,u1,v0,v1]=examples[profile].bounds
  const width=10+roll(5),height=10+roll(5),cut=1+roll(4)
  const left=profile==='bank'?35:profile==='road'?36:u0+roll(u1-u0-width)
  const top=v0+roll(v1-v0-height)
  // Retire the entire shell. Never clip a joined structure.
  m.objects=[]
  for(const k of Object.keys(m.terrain)){
    const [i,j]=k.split(',').map(Number)
    if(i<left||j<top||i>=left+width||j>=top+height||i-left+j-top<cut)delete m.terrain[k]
  }
  const p=W.compilePlay(m,reg).allCells
  if(!p.length)throw Error('Empty test window')
  const start=p[roll(p.length)]
  m.spawn=pair(start)
  const cells=W.compilePlay(m,reg).cells
  const pick=()=>pair(cells[roll(cells.length)])
  const lock=pick(),tile=W.address(m,W.hex(m,...lock))
  m.landscapeInput={paint:m.landscapeInput.paint.filter(k=>m.terrain[k]),keep:[lock],
    work:[pick()],crossings:[pick()],sight:[[pick(),pick()]],
    zones:{[tile]:'keep'},routes:[[m.spawn]]}
  return m
}
const cpu=x=>(x.user+x.system)/1000
function role(code){
  if(/^(tree|tre1000)/.test(code))return 'tree'
  if(/^weed(0[1-4]|07|14|2[4-6])$/.test(code))return 'grass'
  if(/^(bush|maryj|tum1000)/.test(code))return 'bush'
  if(/^(corn\d+|cab[12])$/.test(code))return 'crop'
  if(/^cac[12]000$/.test(code))return 'cactus'
  if(/^(rock|drock|roks|mbrocks|modrock|slimeis|weed09)/.test(code))return 'rock'
}
const dist=(a,b)=>Math.hypot((a.x-b.x)/84,(a.y-b.y)*Math.sqrt(.75)/32)
function measure(plan,map,after){
  const core=[...plan.cells.values()].filter(c=>c.core)
  const pins=[],counts={},shapes=[],origins=[]
  let members=0,exact=0,edges=0,same=0,family=0
  for(const g of map.landscape.groups){
    if(g.type==='belt')continue
    const xy=[]
    origins.push(g.tile)
    for(const o of g.objects){
      const code=name(reg,o.proto),kind=role(code)
      members++
      xy.push((o.x-g.objects[0].x)+','+(o.y-g.objects[0].y))
      if(!kind||!plan.cells.get(key(W.hexAt(map,o)))?.core)continue
      pins.push(o);counts[kind]=(counts[kind]||0)+1
    }
    shapes.push(g.design+' '+xy.sort().join('/'))
  }
  const all=new Set(core.map(c=>c.addr))
  const stem=id=>name(reg,id).replace(/^(edg[1-7]|cav[1-9])\d+$/,'$1').replace(/^(?!edg[1-7]$)(.*?)[0-9]+$/,'$1')
  for(const k of all){
    const [i,j]=k.split(',').map(Number)
    for(const a of [[i+1,j],[i,j+1]])if(all.has(String(a))){
      const x=map.terrain[k],y=map.terrain[a]
      edges++;same+=Number(x===y)
      family+=Number(stem(x)===stem(y))
    }
  }
  const pool=new Set(pins),clusters=[]
  while(pool.size){
    const linked=new Set([pool.values().next().value])
    for(const a of linked)for(const b of pool)if(dist(a,b)<=2.01){pool.delete(b);linked.add(b)}
    clusters.push(linked.size)
  }
  for(const a of pins)if(pins.some(b=>a!==b&&dist(a,b)<=1.01))exact++
  const blocked=core.filter(c=>!after.byHex.has(c.k)).length
  return {core:core.length,members,counts,nature:pins.length,per100:pins.length*100/core.length,
    near1:exact,open4:core.filter(c=>!pins.some(p=>dist(p,c)<=4.01)).length/core.length,
    clusters:clusters.length,largest:Math.max(0,...clusters),blocked,
    repeat:same/edges,family:family/edges,shapes,origins}
}
let failures=0
for(let i=0;i<200;i++)for(const [profile,root] of bases){
  const seed=roll(65536)*65536+roll(65536),full=i<10
  const row={profile,seed,i,full}
  try{
    const initial=full?root.maps[0]:windowOf(profile,root.maps[0])
    const prior=JSON.stringify(initial),cfg={profile,seed}
    const t=performance.now(),u=process.cpuUsage()
    const {map,plan,stats}=compose(initial,reg,make,cfg)
    row.cpu=cpu(process.cpuUsage(u));row.ms=performance.now()-t
    assert.equal(JSON.stringify(initial),prior)
    const encoded=X.encode({...root,maps:[map]},reg)
    const opened=X.decode(encoded,reg)
    assert.equal(X.encode(opened,reg)===encoded,true)
    if(full||i%20===0){
      assert.equal(JSON.stringify(compose(initial,reg,make,cfg).map)===JSON.stringify(map),true)
      row.repeated=true
    }
    const sc=W.compilePlay(opened.maps[0],reg)
    assert(sc.start)
    const island=new Set(sc.islands.map(key))
    assert(!plan.sc.cells.some(c=>island.has(key(c))))
    for(const k of plan.route)assert(sc.byHex.has(k))
    for(const [k,tile] of plan.tiles)if(!tile.paint)assert.equal(map.terrain[k],initial.terrain[k])
    for(const o of map.objects.slice(initial.objects.length)){
      assert(plan.cells.get(key(W.hexAt(map,o))).legal)
      const entry=sc.ids.get(o.id),edit=W.describePlacement(o,reg,map)
      assert.equal(entry.solid,edit.solid)
      assert.equal(entry.sight,edit.sight)
      assert.deepEqual(entry.rect,edit.rect)
    }
    Object.assign(row,{stats,route:plan.route.size,before:plan.sc.cells.length,after:sc.cells.length})
    if(full)row.compare=measure(plan,map,sc)
  }catch(e){failures++;row.error=e.message.slice(0,140)}
  console.log(JSON.stringify(row))
}
console.error({failures})
if(failures)process.exitCode=1
