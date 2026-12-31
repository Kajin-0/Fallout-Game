// Exercise real art-derived bands in an installed kit. The art, registry
// and per-scene data stay private. Run with node test_survey_exits.mjs KIT.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compile,prototypes} from './world.mjs'
import {sections,fieldEdges} from './borders.mjs'
import {land,strips,surface} from './survey/apron.mjs'
import {loadHighlands,loadCoasts} from './frontier/highlands.mjs'
import {loadDesert} from './frontier/desert.mjs'
import {loadRuins,pavement} from './frontier/ruins.mjs'
import {families,terrainFor} from './frontier/range.mjs'
const read=k=>JSON.parse(readFileSync(process.argv[2]+'/'+k+'.json'))
const kit=read('catalog'),reg=prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})
const root={m01:1,charter:1,encounters:[]}
const cases=[
  ['d',12,loadDesert,c=>c.land==='desert'],
  ['u',12,loadHighlands,c=>['pass','canyon'].includes(c.land)],
  ['r',8,loadRuins,pavement],
  ['s',12,loadCoasts,c=>c.family==='roadblock']
]
const cards=families.flatMap(f=>f.variants)
const inside=([x,y],line)=>line.every(([u,v],i)=>{
  const [a,b]=line[(i+1)%line.length]
  return (a-u)*(y-v)>=(b-v)*(x-u)
})
const stats={fields:0,tiles:0,turns:0,mouths:0,water:0}
for(const [kind,count,load,matches]of cases){
  await load(root,k=>read('survey/sites/survey-'+k))
  for(let i=1;i<=count;i++){
    const id='trail-range-'+kind+i+'e'+('us'.includes(kind)?'0':'')+'-'+cards.find(matches).map.slice(12)
    const m=terrainFor(id,reg,root),s=compile(m,reg)
    const specs=fieldEdges(root,m),edges=sections(s,specs),e=edges.find(q=>q.trail)
    assert.equal(typeof e.apron,'function',id)
    assert.deepEqual(e.hexes,e.tiles.map(c=>[c.x,c.y]))
    assert.ok(edges.filter(q=>q!==e).every(q=>q.kind==='town'&&!q.apron))
    const {band,water=[]}=m.survey
    const ground=surface(s),points=new Set(ground.map(c=>c.col+','+c.row))
    for(const wet of water)assert.ok(!points.has(String(wet)))
    assert.equal(points.size,ground.length)
    const loops=land(ground)
    const area=loops.reduce((sum,path)=>sum+path.reduce((a,[x,y],j)=>{
      const [u,v]=path[(j+1)%path.length]
      return a+x*v-u*y
    },0)/2,0)
    assert.ok(Math.abs(area-84*32*ground.length)<.01,id+' land area')
    const pieces=strips(band,e.tiles)
    for(const xy of e.hexes)assert.ok(pieces.some(r=>inside(xy,r)),id+' trigger '+xy)
    assert.deepEqual(strips(band,[]),[])
    const turns=pieces.length-strips({...band,marks:band.marks.filter(a=>a[1]<2)},e.tiles).length-
      strips({...band,marks:band.marks.filter(a=>a[1]>=2)},e.tiles).length
    if(kind==='d'||kind==='r')assert.ok(turns>0,id+' corners')
    // The old narrow carpet is also the fallback for legacy kits.
    delete m.survey.band
    const without=sections(s,specs)
    assert.deepEqual(without.map(q=>q.hexes),edges.map(q=>q.hexes))
    assert.ok(without.every(q=>!q.apron))
    m.survey.band=band
    stats.fields++
    stats.tiles+=e.tiles.length
    stats.turns+=turns
    stats.mouths+=edges.length-1
    stats.water+=water.length
    console.log(m.survey.source,e.tiles.length,turns,water.length)
  }
}
assert.equal(stats.fields,44)
console.log(stats)
