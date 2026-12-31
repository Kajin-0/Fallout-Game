// Count occupied streets with the same physical grid used at run time.
// This is a conservative pre-reserve census, not a count of editor names.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {compose} from './frontier/world.mjs'
import {settlements} from './frontier/districts/settlements.mjs'
import {tenancies} from './frontier/districts/households.mjs'
import {streets} from './frontier/districts/passages.mjs'
import {destination} from './zone.mjs'
import * as W from './world.mjs'
import * as X from './project.mjs'

const base=W.prototypes(JSON.parse(readFileSync(process.argv[2]+'/catalog.json')))
const old=compose(X.decode(readFileSync(new URL('dry-wells.json',import.meta.url),'utf8'),base),base)
const root=settlements(structuredClone(old),base)
const reg=X.registry(base,root)
const primary={
  city:Object.values(streets),
  gecko:'fork minutes harp dressings heaps sort apron gallery meter return hall white'.split(' '),
  modoc:'supper porches brush pens soak acres ghost cellars barn'.split(' '),
  redding:'platform beds hoof siding downtown tables arcade sheriff heights offices headframe drift'.split(' ')
}
const ties={
  gecko:'sector school fringe lookout jib catch',
  modoc:'scales-m creek patrol rafters sample brine',
  redding:'keyroom tipple change'
}
// Leaf interiors, private districts and independent side yards. None
// are counted a second time as a second space under their own roof.
const side='gardens diversion shops assignments lab ridge heaps sort dressings lookout jib catch pens soak ghost cellars rafters sample brine tables heights arcade drift keyroom tipple change'.split(' ')
const pages=Object.entries(primary).flatMap(([k,v])=>v.concat(ties[k]?.split(' ')||[]))
const minimum={rooms:100,homes:35,traders:30,stories:60,optional:20,machines:25,changed:25,
  elevated:8,descents:12,context:80}
const list=Object.fromEntries(Object.keys(minimum).map(k=>[k,[]]))
const unique=new Set(),data=[]
for(const id of pages){
  const m=X.page(root,id),initial=X.page(old,id),fresh=!initial
  const town=m.district?'city':m.site
  const w=W.compile(m,reg),available=new Set(w.cells),busy=W.occupancy(w,m.actors)
  const from=w.start,via=W.paths(from,{occupied:busy})
  assert(m.exits.some(e=>available.has(w.at(W.hex(m,...e.cell)))),id)
  const zones={id,town,primary:primary[town].includes(id),legacy:!!initial,actors:m.actors.length,
    roofs:[],altered:!!initial&&JSON.stringify(m)!==JSON.stringify(initial),level:m.elevation,exits:m.exits.map(e=>e.to),rests:[]}
  function add(type,key,inherited,fields={}){
    list[type].push({map:id,town,key,inherited,...fields})
  }
  const current=new Set(w.cells.map(c=>w.roofCells.get(W.address(m,c))).filter(Boolean))
  for(const name of current){
    const floor=w.cells.filter(c=>w.roofCells.get(W.address(m,c))===name&&via.cost.has(c))
    const inside=w.groundObjects.filter(e=>e.group===name||w.roofCells.get(W.address(m,e.anchor))===name)
    const door=inside.find(e=>e.o.door&&W.approach(w,destination(e)))
    if(!door||floor.length<5)continue
    const fit=inside.filter(e=>e.p.layer==='props'&&!e.o.cutaway&&!e.o.onRoof)
    if(fit.length<2)continue
    zones.roofs.push(name)
    const details={entrance:door.o.id,cells:floor.length}
    add('rooms',name,!fresh,details)
    const home=name.replace(/-roof1$/,'')
    if(!tenancies[id]?.includes(home))continue
    const bed=fit.find(e=>/bed|bunk|mattress|cot/.test(e.o.proto)&&!e.o.proto.includes('flower'))
    assert(bed&&fit.length>=3,id+'/'+home)
    add('homes',name,!fresh,{...details,bed:bed.o.proto,fixtures:fit.map(e=>e.o.proto)})
    zones.rests.push(home)
  }
  for(const term of tenancies[id]||[])assert(zones.rests.includes(term),id+'/'+term)
  for(const a of m.actors)if(a.shop){
    const d=root.dialogues[a.dialogue]
    assert(a.shop.caps>0&&Object.values(a.shop.bag).some(n=>n>0),a.id)
    assert(m.district?a.reply:Object.values(d.nodes).some(n=>n.choices.some(o=>o.trade)),a.id)
    const space=W.approach(w,a,from,busy)
    assert(space,'Cannot approach '+a.id)
    add('traders',a.id,!fresh,{at:[space.col,space.row],stock:Object.keys(a.shop.bag)})
  }
  let other=false
  for(const e of w.groundObjects){
    const o=e.o
    if(o.effectFlag||o.door||o.onRoof||o.detail||o.host)continue
    const k=id+'-'+o.id
    if(!(o.examine||o.action||o.container))continue
    if(!W.approach(w,destination(e),from,busy))continue
    const orig=initial?.objects.some(prev=>prev.id===o.id&&prev.examine===o.examine)??false
    other=true
    const effect=o.action?.apply
    if(effect?.once===k&&effect.set[k]){
      const visible=m.objects.find(t=>t.effectFlag===k)
      assert(visible&&!W.visiblePiece(visible,{})&&W.visiblePiece(visible,effect.set),k)
      add('changed',o.id,orig,{flag:k,after:visible.proto})
      // Count powered equipment, mechanical controls, instruments with
      // moving parts and pump linkages. Omit simple bells, the wiped
      // sight glass, wash basin, hand sieve and loose valve handles.
      if(!['brush','apron','lookout','rafters','sample','keyroom','drift','cellars','brine'].includes(id))
        add('machines',o.id,orig,{label:o.label})
    }
    if(o.examine?.length>=44&&!unique.has(o.examine)&&!o.id.startsWith('way-')){
      unique.add(o.examine)
      if(!o.action&&!o.container)add('stories',o.id,orig,{text:o.examine})
      add('context',o.id,orig,{name:o.label})
    }
  }
  const legacyCity=m.district&&m.objects.some(o=>o.detail||o.counter)
  if(side.includes(id)){
    assert(other||legacyCity||m.actors.length,'Empty optional space '+id)
    add('optional',id,!fresh)
  }
  if(m.elevation>0)add('elevated',id,!fresh)
  if(m.elevation<0)for(const e of m.exits){
    const near=X.page(root,e.to)
    if(near.elevation<0)continue
    const back=near.exits.find(t=>t.target===e.id&&t.to===id)
    assert(back)
    add('descents',e.to+' to '+id,!fresh)
  }
  data.push(zones)
}
const totals={}
for(const [k,items] of Object.entries(list)){
  const inherited=items.filter(it=>it.inherited).length
  totals[k]={all:items.length,inherited,added:items.length-inherited}
}
assert.equal(data.filter(t=>t.primary).length,50)
assert(!data.some(t=>t.id==="stacks"))
assert.deepEqual(SERVANTS_TENANTS.zoneActors.filter(a=>a.id.startsWith("stServant")).map(a=>a.id),["stServant1","stServant2","stServant3","stServant4"])
if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify({minimum,totals,data,list},null,2))
console.log(JSON.stringify(totals))
for(const [k,n] of Object.entries(minimum))assert(list[k].length>=n,k+' '+list[k].length)
console.log('PASS Occupancy, furniture, stock, local responses, level changes and persistent settings')
