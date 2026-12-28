// Offline qualification. Reads a private installation, writes no terrain or art.
import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import * as W from '../world.mjs'
import * as X from '../project.mjs'
const base=process.argv[2]
if(!base)throw Error('Run node survey/test.mjs KIT')
const read=key=>JSON.parse(readFileSync(join(base,key+'.json')))
const catalog=read('catalog'),parts=read('survey/pieces')
const reg=W.prototypes({...catalog,pieces:catalog.pieces.concat(parts)})
const sites=read('survey/index').sites
const roots=new Map(sites.map(s=>[s.id,read('survey/sites/'+s.id)]))
const stats={sites:roots.size,unlisted:sites.filter(s=>!s.codes.length).length,
  floors:0,roofs:0,walls:0,doors:0,containers:0,exits:0,blocked:0,shots:0,hexes:0,levels:[]}
const errors=[]
const checked=new Set()
for(const p of parts){
  for(const file of [p.art,p.sheet&&'survey/banks/'+p.sheet[0]].filter(Boolean))assert(existsSync(join(base,file)),file)
  if(p.opened)assert(reg.has(p.opened))
  if(p.loop){
    const {rate,count,art}=p.loop
    assert(p.layer==='props'&&rate>=1&&rate<=12&&count>1)
    const buffer=readFileSync(join(base,art))
    assert.equal(buffer.readUInt32BE(16),count*p.pixels[0])
    assert.equal(buffer.readUInt32BE(20),p.pixels[1])
  }
}
for(const site of sites){
  const root=roots.get(site.id)
  const project={...root,maps:[...root.maps,...site.linked.flatMap(id=>roots.get(id).maps)]}
  X.validate(project,reg)
  if(!checked.has(root.id)){
    const text=X.encode(project,reg)
    assert.equal(X.encode(X.decode(text,reg),reg),text)
    for(const id of [...site.linked,site.id])checked.add(id)
  }
  for(const m of root.maps){
    const id=m.id
    try{
      const now=W.compile(m,reg)
      const s=m.objects.some(o=>o.door&&!o.door.open)?W.compile(X.unlocked(m),reg):now
      const seen=new Set(s.cells),arrival=new Set()
      assert(now.start&&now.cells.length>1,'Stranded spawn')
      for(const e of m.exits){
        const a=X.landing(project,e),c=s.byHex.get(String(e.cell))
        assert(a?.dest&&a.dest.target===e.id&&a.dest.to===m.id,'No return '+e.id)
        assert(!arrival.has(c)&&seen.has(c)&&now.byHex.has(String(e.cell)),'Inaccessible exit '+e.id)
        arrival.add(c)
        assert(W.route(s.start,c),'No route '+e.id)
        stats.exits++
      }
      for(const c of now.cells){
        assert.equal(now.at(c),c)
        for(const n of c.near)assert(n.near.includes(c),'Non-reciprocal grid')
      }
      stats.hexes+=now.cells.length
      for(const k of Object.keys(m.terrain)){
        const p=W.project(m,...k.split(',').map(Number))
        assert.equal(W.address(m,p),k)
        stats.floors++
      }
      for(const e of now.entries){
        if(e.o.container)stats.containers++
        if(e.o.door)stats.doors++
        if(e.p.layer==='walls')stats.walls++
        if(e.p.layer==='roof'){
          assert.equal(now.roofCells.get(W.address(m,e.o)),e.group)
          stats.roofs++
        }
        if(e.solid){
          assert(!now.at(e.o),'Solid permitted movement '+e.o.id)
          stats.blocked++
        }
        if(e.sight&&e.solid&&e.p.layer==='walls'){
          const {x,y}=e.o
          assert(now.trace({x:x-84,y},{x:x+84,y}),'Shot through '+e.o.id)
          stats.shots++
        }
      }
      stats.levels.push({id,cells:now.cells.length,unlocked:seen.size,isolated:s.islands.length,
        exits:arrival.size,roofs:s.roofs.length,doors:m.objects.filter(o=>o.door).length})
    }catch(e){errors.push([id,e.message])}
  }
}
console.log(JSON.stringify({...stats,errors}))
if(errors.length)process.exitCode=1
