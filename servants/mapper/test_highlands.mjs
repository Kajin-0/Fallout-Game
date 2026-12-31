// Run against the installed survey with node test_highlands.mjs /path/to/kit
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as W from './world.mjs'
import {sections,fieldEdges} from './borders.mjs'
import {landing,page} from './project.mjs'
import {cameraFence} from './survey/camera.mjs'
import {edition} from './survey/edition.mjs'
import {outdoors} from './frontier/camps.mjs'
import {newRoad} from './frontier/records.mjs'
import {docket} from './frontier/almanac.mjs'
import {deal} from './frontier/deck.mjs'
import {quote} from './frontier/roads.mjs'
import {families,roadCard,terrainFor,retireRange} from './frontier/range.mjs'
import {companies} from './frontier/companies.mjs'
import {surveyCell,loadDesert} from './frontier/desert.mjs'
import {sameStop,loadHighlands} from './frontier/highlands.mjs'

const read=f=>JSON.parse(readFileSync(process.argv[2]+'/'+f+'.json'))
const kit=read('catalog')
const reg=W.prototypes({...kit,pieces:kit.pieces.concat(read('survey/pieces'))})
const root=edition(read('charter-'+kit.charterHash),reg,read('survey/bound'))
const sites=new Map()
const site=k=>read('survey/sites/survey-'+k)
await loadHighlands(root,k=>{const data=site(k);sites.set(k,data);return data})
await loadDesert(root,site)
outdoors(root,reg)
const old={...root}
await loadDesert(old,site)
const r=newRoad(227400)
const s={clockMin:740,profile:{level:14},story:{act1Outcome:'scandal'},caps:150}
docket(r,s)
r.at='city'
r.known.reno=true
const leg={...quote(root.routes,r,s,'reno'),id:1},found=new Map()
for(let i=0;i<6000;i++){
  r.seed=227400+i
  const args=[root.encounters,leg,r,s,i%2?19:84,true]
  const after=deal(...args,root),before=deal(...args,old)
  assert.deepEqual(after.map(({highland,...v})=>v),before)
  for(const c of after)if(c.highland){
    const card=roadCard(root,c),prior=before.find(b=>b.id===c.id)
    assert.ok(['pass','canyon'].includes(card.land))
    assert.deepEqual(roadCard(root,prior),roadCard(old,prior))
    assert.equal(roadCard(root,{...c,highland:13}),undefined)
    assert.equal(roadCard(root,{...c,desert:1}),undefined)
    assert.equal(roadCard(root,JSON.parse(JSON.stringify(c))).map,card.map)
    found.set(c.highland,c)
  }
}
assert.equal(found.size,12)
const groups=families.flatMap(f=>f.variants).filter(c=>['pass','canyon'].includes(c.land)).flatMap(c=>[c,...companies(c)])
const stats={levels:0,links:0,fields:0,people:0,tiles:0,ends:0,cameras:0,clear:0,blocked:0}
const stable=({x,y,id,shifts,...actor})=>actor
for(const [n,c]of found){
  const entry=roadCard(root,c).map,name=n<=6?'mountn'+n:'cave'+(n-7)
  const todo=[entry],seen=new Set()
  for(const id of todo){
    if(seen.has(id))continue
    seen.add(id)
    const m=page(root,id),raw=sites.get(name).maps[m.elevation]
    assert.equal(raw.survey.source,name)
    assert.ok(sameStop(id,entry)&&!sameStop(id,entry+'-other'))
    W.validate(m,reg)
    assert.deepEqual(m.terrain,raw.terrain)
    assert.deepEqual(m.objects,raw.objects.map(({bag,caps,action,container,...a})=>a))
    const g=W.compile(m,reg),open=W.paths(g.start).cost
    const edges=sections(g,fieldEdges(root,m)),ends=new Set(edges.flatMap(e=>e.tiles))
    const ports=raw.survey.ports.filter(p=>p.kind==='edge'&&open.has(g.byHex.get(surveyCell(p.at).join(','))))
    assert.equal(ends.size,new Set(ports.map(p=>p.at)).size)
    const fence=cameraFence(m,g.cells)
    fence.setCrossings(edges)
    for(const t of [...ends,g.start]){
      assert.ok(open.has(t))
      for(const [w,h]of [[960,540],[1536,960],[1860,940]]){
        const a=fence(t.x,t.y,w,h,t)
        assert.ok(Math.abs(a.x-t.x)<w/2&&Math.abs(a.y-t.y)<h/2,id+' camera')
        stats.cameras++
      }
    }
    for(const e of edges){
      assert.ok(e.tiles.length)
      if(e.trail){assert.ok(!m.indoor);continue}
      const exit=e.link,d=landing(root,exit)
      assert.equal(d.dest.to,id)
      const target=W.compile(d.map,reg),p=target.at(d.point)
      assert.ok(W.paths(target.start).cost.has(p))
      assert.ok(!d.map.actors.some(a=>target.at(a)===p))
      for(const t of e.tiles){
        const port=ports.find(a=>g.byHex.get(surveyCell(a.at).join(','))===t)
        assert.deepEqual(port.data.slice(2),[d.map.elevation,exit.rotation])
        assert.deepEqual(d.cell,surveyCell(port.data[1]))
      }
      assert.equal(exit.minutes,0)
      todo.push(exit.to)
      stats.links++
    }
    stats.levels++;stats.tiles+=open.size;stats.ends+=ends.size
    if(id!==entry){
      assert.deepEqual(m.actors,[])
      continue
    }
    assert.deepEqual(m.spawn,surveyCell(raw.survey.entry[0]))
    for(const group of groups)for(const east of [true,false]){
      const field='trail-range-u'+n+(east?'e':'w')+'0-'+group.map.slice(12)
      const cast=terrainFor(field,reg,root).actors,prior=terrainFor(group.map,reg).actors
      assert.deepEqual(cast.map(stable),prior.map(stable))
      const seats=new Set(),moves=new Set()
      for(const [j,a]of cast.entries()){
        const t=g.at(a)
        assert.ok(open.has(t)&&!ends.has(t)&&!seats.has(t)&&t!==g.start,field)
        seats.add(t);moves.add([a.x-prior[j].x,a.y-prior[j].y].join(','))
        stats[g.trace(t,g.start,'shot')?'blocked':'clear']++
        stats.people++
      }
      assert.equal(moves.size,1)
      stats.fields++
    }
  }
  assert.equal(seen.size,n<8?1:n===12?3:2)
}
assert.equal(stats.levels,18)
assert.equal(stats.links,12)
assert.ok(stats.clear&&stats.blocked)
assert.equal(stats.fields,groups.length*24)
console.log(JSON.stringify(stats))

// Returning through a second surface must not reset the original party,
// or consume the player's things on a different floor.
const entry=roadCard(root,found.get(12)).map
const cave=page(root,entry).exits[0].to
const other=roadCard(root,found.get(1)).map
const visit={regions:{},deaths:{},seen:{}}
const state={npcCombat:{},drops:[],traps:[]}
for(const id of [entry,cave,other]){
  const zoneId='mapper-'+id,actor=id.slice(6)+'-0'
  visit.regions[id]={visits:1}
  visit.deaths[actor]=true
  visit.seen[actor]=true
  state.npcCombat[zoneId+':'+actor]={hp:0}
  state.drops.push({zoneId})
  state.traps.push({zoneId})
}
for(const id of [entry,cave,entry]){
  retireRange(visit,state,id)
  assert.deepEqual(Object.keys(visit.regions),[entry,cave])
  for(const bank of [visit.deaths,visit.seen,state.npcCombat,state.traps,state.drops])
    assert.equal(Object.keys(bank).length,2)
}
retireRange(visit,state,null)
for(const bank of [visit.regions,visit.deaths,visit.seen,state.npcCombat,state.traps,state.drops])
  assert.deepEqual(Object.keys(bank),[])
