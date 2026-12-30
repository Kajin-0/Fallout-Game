// Independently load the local release. Neither the conversion script nor
// any legacy scripts are executed. Redirect this JSON to the private audit.
import {readFileSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {rails} from './perimeters.mjs'
import {works} from './works.mjs'
import {dressStock} from './stock-fittings.mjs'
import {geckoPage} from './gecko.mjs'
import {edition,earlier} from './edition.mjs'
import {finishes} from './finishes.mjs'
import {destination} from '../zone.mjs'
import * as X from '../project.mjs'
import * as W from '../world.mjs'

const base=process.argv[2]
if(!base)throw Error('Pass a private kit directory')
const data=k=>readFileSync(join(base,k+'.json'))
const read=k=>JSON.parse(data(k))
const catalog=read('catalog'),sources=read('survey/pieces')
const coatings=finishes(catalog,sources,false)
const bare=finishes(catalog,sources,true)
const reg=W.prototypes({...catalog,pieces:catalog.pieces.concat(coatings)})
const stock=data('charter-'+catalog.charterHash)
const patch=read('survey/bound')
assert.equal(createHash('sha256').update(stock).digest('hex'),patch.stock)
const original=X.decode(String(stock),reg)
const root=edition(original,reg,patch)
assert(earlier(root)===original)
assert(root.maps.length===original.maps.length+(patch.added||[]).length)
const serialized=X.encode(root,reg)
assert.equal(X.encode(X.decode(serialized,reg),reg),serialized)
const result={bytes:serialized.length,project:root.maps.length,geometry:[],changed:0,added:0,
  cases:0,posts:0,crossings:0,exams:0,registrations:0,distinct:0,parts:{},errors:[]}
const refs=new Set()
for(const [index,p] of coatings.entries()){
  const orig=bare[index]
  assert.equal(orig.id,p.id)
  if(!p.coat)continue
  const paint=p.coat.paint
  assert(!paint.legacyIssue&&existsSync(join(base,paint.art)))
  assert.equal(p.width,orig.width)
  assert.equal(p.height,orig.height)
  assert.deepEqual(p.pivot,orig.pivot)
  assert.deepEqual(p.foot,orig.foot)
  assert.deepEqual(p.opened,orig.opened)
  refs.add(paint.id)
  result.registrations++
}
result.distinct=refs.size
const visit=(id)=>{
  const p=reg.get(id)
  if(!p.survey)return
  const row=result.parts[p.layer]??={source:0,remaster:0}
  row[p.coat?'remaster':'source']++
}
// A newly linked landing may extend a discovered site, never replace
// its contents, previously authored exits, discovery rule or travel costs.
result.trailheads=[]
for(const {parent,path} of patch.paths||[]){
  const old=X.page(original,parent),linked=X.page(root,parent)
  assert.deepEqual(linked,{...rails(works(dressStock(old,reg),reg),reg),exits:[...old.exits,path]})
  assert.deepEqual(root.routes.sites[old.site],original.routes.sites[old.site])
  const scene=W.compile(linked,reg),landing=scene.byHex.get(String(path.cell))
  assert(landing&&W.paths(scene.start,{occupied:W.occupancy(scene,linked.actors)}).prev.has(landing))
  const dst=X.landing(root,path)
  assert(dst.dest.to===parent&&String(X.landing(root,dst.dest).dest.cell)===String(path.cell))
  result.trailheads.push(parent)
}
const pin=a=>[a.col,a.row].join()
for(const m of root.maps.filter(m=>m.survey)){
  const prev=X.page(original,m.id)
  const summary={id:m.id,source:m.survey.source,posts:m.actors.length,exits:m.exits.length,fixtures:0}
  result.geometry.push(summary)
  const check=(ok,id)=>{
    if(!ok)result.errors.push(m.id+' · '+id)
    result.cases++
  }
  if(prev){
    result.changed++
    assert.equal(prev.site,m.site)
    assert.equal(prev.district,m.district)
    for(const e of prev.exits){
      const after=m.exits.find(v=>v.id===e.id)
      for(const key of Object.keys(e))if(!['cell','moved'].includes(key))assert.deepEqual(after[key],e[key])
    }
    const expected=m.site==='gecko'?geckoPage(patch.pages.find(p=>p.id===m.id),reg):prev
    for(const a of prev.actors){
      const after=m.actors.find(t=>t.id===a.id)
      for(const key of Object.keys(a))if(!['x','y','patrol','dir','shifts'].includes(key))
        assert.deepEqual(after[key],key==='skin'&&m.site==='gecko'?
          expected.actors.find(t=>t.id===a.id).skin:a[key],m.id+'/'+a.id+' '+key)
    }
    // Compare narrative bindings against the current scripted readings.
    // Civic reassigned one counter from a chair to the adjacent burning drum.
    for(const o of prev.objects){
      const after=m.objects.find(t=>t.id===o.id)
      for(const key of ['door','lock','action','counter','detail','container','contents','requires','effectFlag','effectUnless','owner','trap','examine'])
        if(o[key]!=null){
          if(key==='counter'&&o.counter==='fenceDrums'&&m.id==='outer-court'){
            const targets=m.objects.filter(t=>t.counter===o.counter)
            assert.equal(targets.length,1)
            const [fire]=targets
            assert(fire.lamp&&fire.proto==='sv-s12-1'&&after&&!after.counter)
            assert.equal(fire.x,after.x)
            assert.equal(fire.y,after.y+128)
          }else if(key==='examine'&&m.site==='gecko'){
            const text=expected.objects.find(t=>t.id===o.id)?.examine
            assert(text)
            assert.equal(after?.examine,text)
          }else assert.deepEqual(after?.[key],o[key],m.id+'/'+o.id+' '+key)
        }
    }
  }else{
    result.added++
    check(!m.district&&m.exits.length,'disconnected extension')
  }
  const now=W.compile(m,reg),open=W.compile(X.unlocked(m),reg)
  summary.unlocked=open.cells.length
  summary.start=now.cells.length
  const busy=W.occupancy(open,m.actors)
  const reachable=W.paths(open.start),publicAccess=W.paths(open.start,{occupied:busy})
  check(now.cells.length>=2&&!busy.has(open.start),'landing')
  const used=new Set()
  for(const e of m.exits){
    const dst=X.landing(root,e)
    const p=open.byHex.get(String(e.cell))
    check(!!dst&&!!p&&reachable.prev.has(p)&&!!now.byHex.get(String(e.cell)),'exit '+e.id)
    check(!busy.has(p)&&!used.has(p),'occupied crossing '+e.id)
    if(e.target)check(dst?.dest?.to===m.id,'return '+e.id)
    used.add(p)
    result.crossings++
  }
  for(const a of m.actors){
    const c=open.at(a)
    check(c&&reachable.prev.has(c)&&!used.has(c)&&!!W.approach(open,a,open.start,busy,publicAccess),'post '+a.id)
    used.add(c)
    result.posts++
  }
  for(const e of open.groundObjects){
    const o=e.o
    if(!o.action&&!o.counter&&!o.detail&&!o.landmark&&!m.survey.readings?.includes(o.id)&&
        !((o.container||o.examine)&&!o.id.startsWith('survey-')))continue
    const walk=W.approach(open,destination(e))
    check(walk&&reachable.prev.has(walk),'target '+o.id)
    if(o.detail)result.exams++
    summary.fixtures++
  }
  for(const id of Object.values(m.terrain))visit(id)
  for(const o of m.objects)visit(o.proto)
  for(const wall of now.groundObjects.filter(e=>e.solid&&e.p.survey&&e.p.layer==='walls')){
    const c=W.hexAt(m,wall.o)
    if(Math.abs(c.x-wall.o.x)>.5||Math.abs(c.y-wall.o.y)>.5)continue
    check(!now.byHex.has(pin(c)),'solid '+wall.o.id)
  }
}
console.log(JSON.stringify(result))
assert.deepEqual(result.errors,[])
