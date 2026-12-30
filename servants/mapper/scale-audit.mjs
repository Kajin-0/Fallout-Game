// node scale-audit.mjs /private/stage/kit /private/new-report
// Coordinates, sheet names and content hashes in this report are private.
import {readFileSync,writeFileSync,mkdirSync,createWriteStream} from 'node:fs'
import {createHash} from 'node:crypto'
import {createGzip} from 'node:zlib'
import {once} from 'node:events'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import * as W from './world.mjs'
import {zoneFor,destination} from './zone.mjs'
import {edition} from './survey/edition.mjs'
import {finishes} from './survey/finishes.mjs'
import {exception} from './frame-fit.mjs'
import {families,terrainFor,registerTraffic} from './frontier/range.mjs'
import {companies} from './frontier/companies.mjs'
import {courtPlan} from './frontier/districts/buildings.mjs'
import {streetMap} from './frontier/districts/work-street.mjs'

const [kit,out]=process.argv.slice(2)
assert(kit&&out,'Pass kit and a new private output directory')
mkdirSync(out,{mode:0o700})
const read=k=>JSON.parse(readFileSync(join(kit,k+'.json')))
const save=(k,v)=>writeFileSync(join(out,k+'.json'),JSON.stringify(v))
const catalog=read('catalog'),source=read('survey/pieces'),index=read('survey/index')
const reg=W.prototypes({...catalog,pieces:catalog.pieces.concat(finishes(catalog,source,false))})
const stock=read('charter-'+catalog.charterHash),book=edition(stock,reg,read('survey/bound'))
registerTraffic(book.routes)
const variants=families.flatMap(f=>f.variants),extras=variants.flatMap(c=>companies(c)||[])
const encounter=new Set(book.encounters.map(e=>e.map))
const stats={},cases=[],counts={},overrides={},reasons={},actors={},sizes={}
const add=(obj,k,n=1)=>obj[k]=(obj[k]||0)+n
const use=(id,group)=>add(counts[id]??={},group)
// Fixed column order keeps the million-row ledger compact. Emit a key
// alongside the rows so a comparison can name fields without source code.
save('columns',{
 floor:['case','kind','tile','prototype'],
 actor:['case','kind','identity','skin','x','y','scale','facing','appearance','shifts','patrol'],
 object:['case','kind','identity','prototype','rendered','rect','pivot','anchor','foot','registration',
   'overrides','editor','leaf','door','opened','rise','slope','pin','binding','rank','bundle','group',
   'support','xBasis','yBasis','hidden','leafPrototype','physical']
})
const gzip=createGzip({level:2}),dest=createWriteStream(join(out,'placements.jsonl.gz'),{mode:0o600})
gzip.pipe(dest)
const write=row=>gzip.write(JSON.stringify(row)+'\n')
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const entries=new Set()
const floors=new Map(book.maps.map(m=>[m.id,m]))
const transitions=book.maps.flatMap(m=>m.exits.map(e=>({
  from:m.id,id:e.id,to:e.to,target:e.target,at:e.cell,
  elevation:[m.elevation||0,floors.get(e.to)?.elevation||0]
})))
save('transitions',transitions)
function classify(e){
 const {p,o}=e
 return e.registration||exception(p,o)||(o.nativePrint?'native print':p.survey?'historical frame':p.layer==='walls'?'joint':p.layer==='roof'?'roof':p.flat?'floor':o.offset?'offset':o.pivot?'pivot':o.onRoof?'mount':o.scale&&o.scale!==1?'scaled':p.frameFit?'registered':'catalog')
}
async function audit(m,group){
 const id=group+'/'+m.id
 assert(!entries.has(id),id);entries.add(id)
 const sc=W.compilePlay(m,reg),z=zoneFor(sc,{reveal:new Map()})
 const c=sc.allCells.find(c=>c.near.length===6)
 assert(c&&c.near.every(n=>n.y===c.y?Math.abs(n.x-c.x)===84:Math.abs(n.y-c.y)===32)&&z.actorSize===197,id)
 const type=m.district?'district':encounter.has(m.id)?'encounter':m.indoor?'interior':'local'
 const n=stats[group]??={}
 add(n,'maps');add(n,type);add(n,m.survey?'survey':'native')
 if(m.elevation)add(n,'elevated')
 const graph=createHash('sha256')
 for(const cell of sc.cells)graph.update([cell.col,cell.row,...cell.near.map(t=>t.col+4096*t.row)].join(',')+';')
 const geometry=createHash('sha256')
 const data={id,type,survey:!!m.survey,axes:W.axes(m),rise:W.heightOfRoof(m),level:m.elevation,grid:[84,32],body:z.actorSize,cells:sc.cells.length,graph:graph.digest('hex'),entries:sc.entries.length,actors:m.actors?.length||0,exits:m.exits?.length||0,bindings:hash([m.actors,m.exits,m.triggers,m.objects]),tiles:Object.keys(m.terrain).length}
 for(const [pos,key]of Object.entries(m.terrain)){
  assert(reg.has(key),key);use(key,group);add(n,'tiles')
  if(!write([id,'floor',pos,key]))await once(gzip,'drain')
 }
 for(const a of m.actors||[]){
  add(n,'peopleAndCreatures');add(actors,a.skin||'(default)')
  write([id,'actor',a.id,a.skin,a.x,a.y,a.scale,a.dir,a.appearance,a.shifts,a.patrol])
 }
 for(const e of sc.entries){
  const {o,p,rect,anchor,shapes,foot,pivot}=e,k=o.proto,r=classify(e)
  const edit=W.describePlacement(o,reg,m)
  if(JSON.stringify(edit.rect)!==JSON.stringify(rect))add(n,'editorDelta')
  use(k,group);add(n,'objects');add(reasons,r)
  if(e.leaf)use(e.leaf.p.id,'leaf')
  if(p.opened)use(p.opened,'open')
  if(o.door)add(n,'doors')
  const keys=['scale','worldFrame','scaleFromFrame','pivot','offset','foot','slope','footprints','nativePrint','onRoof','channels','solid','sight','prefab','behind','cutaway','wireFront','frontRoom','support','multiHex']
  const flags=Object.fromEntries(keys.filter(f=>Object.hasOwn(o,f)).map(f=>[f,o[f]]))
  for(const f of Object.keys(flags))add(overrides,f)
  if(Object.keys(flags).length)add(n,'edited')
  if(o.scale!=null||o.offset||o.pivot||o.nativePrint||o.scaleFromFrame||o.worldFrame)add(n,'artOverrides')
  if(o.action||o.counter||o.door||o.container||o.detail)add(n,'interactive')
  geometry.update(JSON.stringify([o.id,anchor,shapes,foot,e.solid,e.sight]))
  const wh=[rect.w,rect.h].map(v=>+v.toFixed(4)).join('x')
  add(sizes[k]??={},wh)
  const row=[id,'object',o.id,k,p.id,rect,pivot||p.pivot,anchor,foot,r,flags,edit.rect,e.leaf?.rect,o.door,p.opened,e.rise,e.slope,o.anchor,o.counter||o.action||o.detail||o.container?.id,e.rank,o.bundle,o.group,e.support?.o?.id,e.artX,e.artY,e.invisible,e.leaf?.p.id,
   {shapes,solid:e.solid,sight:e.sight,channels:e.flags,workingEdge:o.workingEdge,
    course:e.course,union:e.union,socket:e.socket,contour:!!e.source,target:destination(e),joint:[e.dx,e.dy],depth:e.depth,face:o.flip,lift:o.lift}]
  if(!write(row))await once(gzip,'drain')
 }
 data.collision=geometry.digest('hex')
 cases.push(data)
}
for(const m of book.maps)await audit(m,'published')
for(const a of [...variants,...extras])await audit(terrainFor(a.map,reg),a.company?'alternate':'generated')
const court=book.maps.find(m=>m.id==='outer-court')
const yard={...court,objects:court.objects.filter(o=>o.id!=='bull')}
for(const [key,m] of [['legacy',yard],['workStreet',streetMap(yard)],['sameMap',courtPlan(streetMap(yard))]])await audit(m,key)
assert(Object.values(stats).every(s=>!s.editorDelta),'Placement differs from play')
gzip.end();await once(dest,'finish')
const summary={edges:transitions.length,elevationEdges:transitions.filter(e=>e.elevation[0]!==e.elevation[1]).length,definitions:reg.size,catalog:catalog.pieces.length,source:source.length,unused:[...reg.keys()].filter(k=>!counts[k]),stats,overrides,reasons,actors}
save('maps',cases);save('summary',summary)
save('definitions',[...reg.values()].map(p=>({id:p.id,layer:p.layer,placement:counts[p.id]||{},sizes:sizes[p.id]||{},source:p.projectArt||catalog.sources[p.source]?.file,axis:p.axis,orientation:p.orientation,logical:[p.width,p.height],raw:p.coat?.base?.pixels,
  sourceCell:p.rect,sheet:p.sheet,alignSource:p.registration,print:index.vaultPrints?.[p.id]?.sheet,
  paintIdentity:p.rgbaSHA256||p.coat?.paint?.rgbaSHA256,measurement:p.measured,fit:p.calibration,
  flags:[p.flat,p.bakedShadow,p.defaultSolid,p.channels,p.review],pivot:p.pivot,foot:p.foot,art:p.art,pixels:p.pixels,shadow:p.bakedShadow?'baked':p.flat||p.layer!=='props'?'none':'contact unless supported',calibration:p.frameFit,paint:p.coat?.paint?.id,align:p.coat?.align,opened:p.opened,cycle:p.loop,control:p.fitIssue,overhang:p.overhang,architecture:[p.axis,p.span,p.opening],alternate:p.views,reviewBase:p.reviewBase,replacement:p.replacement})))
save('strips',Object.fromEntries(['leaves','fixtures'].map(k=>[k,Object.fromEntries(Object.entries(index[k]||{}).map(([id,{png,...meta}])=>[id,{...meta,digest:hash(png)}]))])))
console.log(JSON.stringify({...summary,unused:summary.unused.length,actors:Object.keys(actors).length}))
