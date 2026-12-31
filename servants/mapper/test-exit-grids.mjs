// Run on the actual private M01 kit. Stream the inventory to a private
// file if requested. No map data, assets or save records in the tests.
import assert from 'node:assert/strict'
import {readFileSync,createWriteStream} from 'node:fs'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {cameraFence} from './survey/camera.mjs'
import {edition} from './survey/edition.mjs'
import {finishes} from './survey/finishes.mjs'
import {civicPins,fieldEdges,cityEdges,sections,inside} from './borders.mjs'
import {sectors,outdoors} from './frontier/camps.mjs'
import {families} from './frontier/range.mjs'

const dir=process.argv[2],log=process.argv[3]&&createWriteStream(process.argv[3])
const data=k=>JSON.parse(readFileSync(dir+'/'+k+'.json'))
const cat=data('catalog')
const base=W.prototypes({...cat,pieces:cat.pieces.concat(finishes(cat,data('survey/pieces'),false))})
const root=edition(data('charter-'+cat.charterHash),base,data('survey/bound'))
const registry=X.registry(base,root)
const encoded=X.encode(root,base)
assert.equal(X.encode(X.decode(encoded,base),base),encoded)
outdoors(root,registry)
const range=families.flatMap(f=>f.variants.map(a=>a.map)),wild=[...sectors(root.routes).keys()]
const keys=[...root.maps.map(m=>m.id),...range,...wild]
assert.equal(new Set(keys).size,keys.length)
const totals={maps:root.maps.length,stops:root.encounters.length,families:families.length,variants:range.length,sectors:wild.length,
  types:{},links:0,oneWay:0,active:0,cells:0,reachable:0,approach:0,landings:0,fallbacks:0,inView:0,exceptions:[]}
const failures=[]
function check(value,id,what){
  if(!value)failures.push([id,what])
}
const coord=c=>c&&[c.col,c.row]
function hexDistance(c,i,j){
  const q=c.col-(c.row>>1)-i+(j>>1),r=c.row-j
  return Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))
}
function audit(map){
  const s=W.compile(map,registry)
  const links=map.exits||[]
  const city=links.filter(e=>e.crossing&&e.crossing!=='action').map(e=>({id:e.id,to:e.to,kind:'town'}))
  if(map.id==='outer-court')city.push({id:'toWorldMap',kind:'world'})
  const specs=map.district?cityEdges(map,city,new Map(links.map(e=>[e.to,s.byHex.get(String(e.cell))]))):fieldEdges(root,map)
  const grids=sections(s,specs)
  const fence=cameraFence(map,s.allCells)
  fence?.setCrossings(grids)
  // Non-survey maps end on the connected floor. Distinguish the actual
  // margin of each row from a bounding box or a neighbouring obstacle.
  const edge=['N','S','E','W'].map((side,i)=>{
    const row=new Map(),normal=i<2?'row':'col',axis=i<2?'col':'row',sign=i===0||i===3?-1:1
    for(const c of s.cells)row.set(c[axis],Math.max(row.get(c[axis])??-Infinity,sign*c[normal]))
    return c=>row.get(c[axis])-c[normal]*sign
  })
  const cityAccess=map.id==='outer-court'
  const blocked=W.occupancy(s,map.actors||[])
  const reached=W.paths(s.start,{occupied:blocked}).cost
  const used=new Set(grids.flatMap(e=>e.tiles))
  const entry={id:map.id,district:map.district,spawn:map.spawn,title:map.title,source:map.survey?.source,
    terrain:s.cells.length,ordinary:[],trails:map.trailEnds,exits:[]}
  let open
  for(const e of links){
    const dest=X.landing(root,e),id=map.id+'/'+e.id
    totals.links++
    if(!dest?.dest)totals.oneWay++
    check(dest?.dest?.target===e.id&&dest.dest.to===map.id,id,'return')
    const type=e.crossing==='action'?'script':specs.some(spec=>spec.id===e.id)?'grid':'localized'
    const c=s.byHex.get(String(e.cell))
    check(c,id,'anchor')
    if(!reached.has(c)){
      open??=W.compile(X.unlocked(map),registry)
      check(open.cells.includes(open.byHex.get(String(e.cell))),id,'anchor after door access')
    }
    entry.ordinary.push({type,id:e.id,label:e.label,step:!!e.step,cell:e.cell,to:e.to,back:e.target,arrival:dest?.cell,
      permission:e.host||e.when||e.crossing||'open',minutes:e.minutes,approach:reached.has(c)})
    if(type!=='grid')totals.types[type]=(totals.types[type]||0)+1
  }
  if(map.trailEnds)check(grids.length===2,map.id,'both roads')
  check(!used.has(s.start),map.id,'spawn on exit')
  check(grids.length===specs.length,map.id,'missing grids')
  const distinct=new Set()
  for(const ex of grids){
    const id=map.id+'/'+ex.id
    const type=ex.trail?(map.range?'encounter':map.surface?'sector':'authored'):
      ex.kind==='world'?'regional':!ex.side?'interior':map.district?'district':'street'
    totals.types[type]=(totals.types[type]||0)+1
    totals.active++
    const tiles=ex.tiles,connected=new Set([tiles[0]]),part=new Set(tiles)
    const approach=new Set()
    for(const c of connected)for(const n of c.near){
      if(part.has(n))connected.add(n)
      else if(!used.has(n)&&reached.has(n))approach.add(n)
    }
    check(tiles.length&&connected.size===tiles.length,id,'isolated')
    const v=['E','W'].includes(ex.side),lines=new Map()
    let accessible=0
    for(const c of tiles){
      const k=v?c.row:c.col
      lines.set(k,(lines.get(k)||0)+1)
      check(!distinct.has(c)&&!blocked.has(c)&&s.at(c)===c,id,'overlap or obstruction')
      distinct.add(c)
      if(reached.has(c))accessible++
    }
    totals.cells+=tiles.length
    totals.reachable+=accessible
    if(approach.size)totals.approach++
    check(approach.size&&accessible===tiles.length,id,'occupied approach')
    const landing=inside(s,grids,ex,blocked)
    const fallback=inside(s,grids,ex,new Set([...blocked,landing]))
    const ok=c=>!!c&&!used.has(c)&&!blocked.has(c)&&reached.has(c)
    check(ok(landing),id,'landing')
    check(ok(fallback)&&landing!==fallback,id,'fallback')
    if(ok(landing))totals.landings++
    if(ok(fallback)&&fallback!==landing)totals.fallbacks++
    // Distance from the painted approach, in hex units. On a surveyed
    // map measure to the original port or scroll run (the floor can go
    // on for screens past the fence). Also test native camera reach.
    const actual=civicPins(map,ex)
    if(actual.length){
      const marked=new Set(actual.map(String))
      check(tiles.every(c=>marked.has(String(coord(c)))),id,'trigger outside the source markers')
      check(tiles.length>=24,id,'lost civic frontage')
    }
    const pins=actual.length?actual:map.survey?.ports?.filter(p=>p.kind==='edge'&&p.cell&&p.data[0]===ex.port).map(p=>p.cell)
    const rim=pins?.length?pins:map.survey?.scroll
    const kind=!ex.side?'interior':pins?.length?'port':rim?.length?'scroll':map.survey?'anchor':'floor'
    // A correct E/W label cannot excuse a grid at the opposite end of
    // the street. Test the physical side as well as its reciprocal ID.
    if(ex.side&&kind==='scroll'){
      const i=+!v,axis=rim.map(p=>p[i]),lo=Math.min(...axis),hi=Math.max(...axis)
      const avg=tiles.reduce((n,c)=>n+(v?c.col:c.row),0)/tiles.length
      check('ES'.includes(ex.side)?avg>=(hi+lo)/2:avg<=(hi+lo)/2,id,'opposite fence')
    }
    const margin=tiles.map(c=>{
      if(fence){
        const aim=fence(c.x,c.y,1440/.862,710/.862)
        if(Math.abs(aim.x-c.x)>720/.862-42||Math.abs(aim.y-c.y)>355/.862-24){
          check(false,id,'offscreen '+coord(c))
        }else totals.inView++
      }else totals.inView++
      if(!ex.side)return null
      if(!map.survey)return edge['NSEW'.indexOf(ex.side)](c)
      return Math.min(...(rim?.length?rim:[ex.cell]).map(([i,j])=>hexDistance(c,i,j)))
    })
    const width=lines.size,depth=Math.max(...lines.values())
    if(ex.side&&(width<(ex.kind==='world'?12:8)||depth<(ex.kind==='world'?3:2)))
      totals.exceptions.push([id,width,depth])
    const reverse=ex.link&&X.landing(root,ex.link)
    if(reverse){
      const back=fieldEdges(root,reverse.map).find(v=>v.id===ex.link.target)
      check(back?.side===({N:'S',S:'N',E:'W',W:'E'})[ex.side],id,'bearing')
    }
    entry.exits.push({id:ex.id,type,side:ex.side,width,depth,tiles:tiles.map(coord),near:approach.size,
      accessible,boundary:{kind,margin},back:ex.link?.target||links.find(l=>l.id===ex.id)?.target,landing:coord(landing),fallback:coord(fallback),to:ex.to||ex.link?.to||'road',
      access:ex.link?.when||ex.host||ex.trail&&'current call or sector'||cityAccess&&'district check'||'route'})
  }
  log?.write(JSON.stringify(entry)+'\n')
}
// A covered street must never quietly revert to a yellow marker. Exercise
// both directions of each pair against the installed stock registry.
for(const [from,to] of [
  ['meter','harp'],['harp','return'],['return','hall'],['hall','white'],
  ['arcs','sevens'],['wharf','docket'],['brand','cages'],['shore','hangar'],
  ['tarmac','hangar'],['bottles','soles'],['bottles','floor-show'],
  ['wrights','composing'],['stones','heels'],['stones','paygate']
]){
  for(const [a,b] of [[from,to],[to,from]]){
    const map=X.page(root,a),link=map.exits.find(e=>e.to===b)
    assert(link)
    const grid=sections(W.compile(map,registry),fieldEdges(root,map)).find(g=>g.link===link)
    assert(grid?.side&&grid.tiles.length>=10,a+' to '+b)
  }
}
for(const id of keys)audit(X.page(root,id))
if(log)await new Promise(done=>log.end(done))
console.log(JSON.stringify({...totals,failures}))
assert.equal(failures.length,0,JSON.stringify(failures.slice(0,10)))
