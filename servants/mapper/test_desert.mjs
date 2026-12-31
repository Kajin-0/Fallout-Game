// Run with node test_desert.mjs /path/to/installed/kit
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as W from './world.mjs'
import {sections,fieldEdges} from './borders.mjs'
import {edition} from './survey/edition.mjs'
import {outdoors} from './frontier/camps.mjs'
import {newRoad} from './frontier/records.mjs'
import {docket} from './frontier/almanac.mjs'
import {deal} from './frontier/deck.mjs'
import {quote} from './frontier/roads.mjs'
import {families,roadCard,terrainFor,ordinary} from './frontier/range.mjs'
import {companies} from './frontier/companies.mjs'
import {loadDesert,surveyCell} from './frontier/desert.mjs'
import {page} from './project.mjs'

const read=f=>JSON.parse(readFileSync(process.argv[2]+'/'+f+'.json'))
const kit=read('catalog')
const reg=W.prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})
const root=edition(read('charter-'+kit.charterHash),reg,read('survey/bound'))
const surveys=[]
await loadDesert(root,k=>{
  const site=read('survey/sites/survey-'+k)
  surveys.push(site.maps.find(m=>m.survey.level===0))
  return site
})
outdoors(root,reg)
const r=newRoad(227400)
const s={clockMin:740,profile:{level:14},story:{act1Outcome:'scandal'},caps:150}
docket(r,s)
r.at='city'
r.known.hills=true
const leg={...quote(root.routes,r,s,'hills'),id:1},found=new Map()
let draws=0,miles=0
function compare(old,fresh){
  assert.deepEqual(fresh.map(({desert,...same})=>same),old)
  for(const c of fresh){
    const card=roadCard(root,c)
    assert.ok(card)
    if(!c.desert)continue
    assert.equal(card.land,'desert')
    assert.equal(roadCard(root,{...c,desert:13}),undefined)
    const legacy=roadCard(root,old.find(q=>q.id===c.id))
    assert.ok(legacy&&!legacy.map.startsWith('trail-range-d'+c.desert))
    assert.equal(legacy.title,card.title)
    assert.equal(roadCard(root,JSON.parse(JSON.stringify(c))).map,card.map)
    found.set(c.desert,c)
    if(c.stamp.includes('/mile/'))miles++
    else draws++
  }
}
for(let n=0;n<12000;n++){
  r.seed=227400+n
  if(n===6000)for(const c of root.encounters)r.events['passed-'+c.id]=true
  const skill=n%2?19:84
  const args=[root.encounters,leg,r,s,skill,true]
  compare(deal(...args),deal(...args,root))
  r.survey={walked:n+12}
  const free=[r,'alkali',0,'alkali',false,'foot',skill,false,s]
  compare([ordinary(...free)].filter(Boolean),[ordinary(...free,root)].filter(Boolean))
}
assert.ok(draws&&miles&&found.size===12)
console.log({paired:24000,draws,miles})
const cards=families.flatMap(f=>f.variants).filter(c=>c.land==='desert')
const parties=cards.flatMap(c=>[c,...companies(c)])
const stats={fields:0,people:0,exits:0,translated:0,clear:0,blocked:0,largest:0}
for(const [number,ticket] of [...found].sort(([a],[b])=>a-b)){
  const m=page(root,roadCard(root,ticket).map),source=surveys[number-1]
  W.validate(m,reg)
  const grid=W.compile(m,reg),open=W.paths(grid.start).cost
  assert.deepEqual(m.spawn,surveyCell(source.survey.entry[0]))
  assert.deepEqual(m.terrain,source.terrain)
  assert.deepEqual(m.objects,source.objects.map(({bag,caps,action,container,...a})=>a))
  assert.ok(!m.objects.some(o=>o.bag||o.action||o.container))
  const edges=sections(grid,fieldEdges(root,m))
  assert.equal(edges.length,1)
  const ends=new Set(edges[0].tiles)
  assert.ok(ends.size>0&&!ends.has(grid.start))
  for(const t of ends)assert.ok(open.has(t))
  const ports=new Set(source.survey.ports.filter(p=>p.kind==='edge').map(p=>grid.byHex.get(surveyCell(p.at).join(','))).filter(p=>open.has(p)))
  assert.equal(ports.size,ends.size)
  for(const p of ports)assert.ok(ends.has(p))
  stats.exits+=ports.size
  for(const card of parties)for(const east of [true,false]){
    const id='trail-range-d'+number+(east?'e':'w')+'-'+card.map.slice(12)
    const land=terrainFor(id,reg,root),previous=terrainFor(card.map,reg)
    const start=W.hex(previous,...previous.trailEnds[Number(east)])
    assert.equal(land.actors.length,previous.actors.length)
    const seats=new Set(),shifts=new Set()
    for(const [i,a]of land.actors.entries()){
      const b=previous.actors[i],p=grid.at(a)
      assert.ok(open.has(p)&&!ends.has(p)&&p!==grid.start&&!seats.has(p),id)
      assert.deepEqual([a.x,a.y],[p.x,p.y])
      const stable=({x,y,id,shifts,...actor})=>actor
      assert.deepEqual(stable(a),stable(b))
      const dx=a.x-grid.start.x-b.x+start.x,dy=a.y-grid.start.y-b.y+start.y
      stats.largest=Math.max(stats.largest,Math.hypot(dx,dy))
      shifts.add(dx+','+dy)
      seats.add(p)
      for(const t of a.shifts||[])assert.ok(open.has(grid.byHex.get(t.cell.join(','))))
      stats[grid.trace(p,grid.start,'shot')?'blocked':'clear']++
      stats.people++
    }
    assert.equal(shifts.size,1,id)
    if(!shifts.has('0,0'))stats.translated++
    stats.fields++
  }
  console.log(number,m.id,open.size,ports.size,Math.min(...[...ports].map(p=>open.get(p))))
}
assert.ok(stats.blocked&&stats.clear)
assert.equal(stats.fields,parties.length*24)
console.log(JSON.stringify({cards:cards.length,parties:parties.length,...stats}))
