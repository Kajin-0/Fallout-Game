// A private qualification adapter. No generation rules or content are installed in play.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import * as W from '../../../mapper/world.mjs'
import * as X from '../../../mapper/project.mjs'
import {surveyCell} from '../../../mapper/frontier/desert.mjs'
import {plan,pair,key,name,dirt} from '../../../mapper/environment/plan.mjs'
import {palette} from '../../../mapper/environment/soil.mjs'
import {compose,compiler,sources,checkGraph} from '../../../mapper/environment/compose.mjs'
import {preview} from '../../../mapper/environment/brushes.mjs'
import {expected} from '../../../mapper/environment/levels.mjs'
import {groups} from '../../../mapper/environment/library.mjs'

export const seed=227404
export const briefs=JSON.parse(fs.readFileSync(new URL('briefs.json',import.meta.url)))
export const load=file=>JSON.parse(fs.readFileSync(file))
export const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
export async function setup(kit,old){
  const read=s=>load(join(kit,s+'.json'))
  const catalog=read('catalog')
  catalog.pieces.push(...read('survey/pieces'))
  const reg=W.prototypes(catalog)
  const sites={}
  for(const s of new Set([...sources,...groups.map(g=>g.site),...briefs.map(row=>row[0])])){
    const m=read('survey/sites/survey-'+s).maps[0]
    let h=2166136261
    for(const c of JSON.stringify([m.terrain,m.objects,m.survey.pins]))h=Math.imul(h^c.charCodeAt(0),16777619)
    assert.equal(h>>>0,expected[s],s)
    sites[s]=m
  }
  const prior=resolve(old,'servants/mapper')
  const {lay}=await import(prior+'/frontier/wilds.mjs')
  const {wilderness}=await import(prior+'/frontier/deck.mjs')
  const legacy=await import(prior+'/world.mjs')
  const bank=legacy.prototypes(read('catalog'))
  const root={maps:[],tokens:{},dialogues:{}}
  wilderness(root,bank)
  function card(id,land){
    const d=root.encounters.find(c=>c.land===land)
    assert.equal(d.id,id)
    assert.equal(d.seed,seed)
    const m=lay({maps:[]},bank,d).m,full=root.maps.find(a=>a.id===m.id)
    assert.deepEqual(m.terrain,full.terrain)
    // Compare the complete terrain pass before the encounter's story layer.
    assert(m.objects.every(o=>full.objects.some(p=>p.id===o.id&&p.x===o.x&&p.y===o.y&&p.proto===o.proto)))
    return m
  }
  return {reg,sites,make:compiler(reg,sites),card}
}

const near=(p,q)=>Math.hypot((p.x-q.x)/84,(p.y-q.y)*Math.sqrt(.75)/32)
const nearest=(list,p)=>list.reduce((a,b)=>!a||near(p,b)<near(p,a)?b:a,null)
const offsets=(card,m,center)=>{
  const to=W.tileAt(m,center),from=W.tileAt(card,{x:card.width/2,y:card.height/2})
  const move=uv=>uv.map((x,i)=>x+to[i]-from[i])
  return {
    floor:new Map(Object.entries(card.terrain).map(([k,id])=>[String(move(k.split(',').map(Number))),id])),
    project:p=>W.project(m,...move(W.unproject(card,p)))
  }
}
// Pick the cross-card route on the common bare ground, before either candidate.
// Use a component of the actual outdoor graph. No shortcuts through buildings.
function walk(m,reg,core,center){
  const scene=W.compilePlay(m,reg)
  const p=plan(m,reg,m.landscapeInput)
  const left=new Set([...scene.byHex.values()].filter(c=>core.has(key(c))&&p.cells.get(key(c))?.type==='play'))
  const components=[]
  while(left.size){
    const a=[left.values().next().value]
    left.delete(a[0])
    for(const c of a)for(const d of c.near)if(left.delete(d))a.push(d)
    components.push(a)
  }
  const area=components.sort((a,b)=>b.length-a.length)[0]
  const set=new Set(area)
  const goal=sign=>nearest(area,{x:center.x+sign*860,y:center.y-sign*260})
  const a=goal(-1),b=goal(1)
  const queue=[a],prior=new Map([[a,null]])
  for(const c of queue){
    if(c===b)break
    for(const d of c.near)if(set.has(d)&&!prior.has(d)){queue.push(d);prior.set(d,c)}
  }
  const path=[]
  for(let c=b;c;c=prior.get(c))path.unshift(pair(c))
  assert(path.length>=2)
  return path
}

export function prepare(set,brief,raw){
  const {reg,sites}=set,[site,title,hex,land,id,profile]=brief
  const src=sites[site],card=set.card(id,land)
  const center=W.hex(src,...surveyCell(hex)),{floor,project}=offsets(card,src,center)
  const inside=p=>Math.abs(p.x-center.x)<2460&&Math.abs(p.y-center.y)<1600
  const address=h=>String(surveyCell(h))
  const core=new Set(raw.core.map(address).filter(k=>floor.has(W.address(src,W.hex(src,...k.split(',').map(Number))))))
  const cells=new Set([...core].map(k=>W.address(src,W.hex(src,...k.split(',').map(Number)))))
  const blocked=new Set(src.survey.pins.map(String))
  const pins=new Map()
  for(const h of [...raw.scroll,...raw.water,...raw.exit])blocked.add(address(h))
  const inner=new Set(raw.inside.map(address))
  const terrain={},zones={},paint=[],lock=new Set()
  for(const [k,v] of Object.entries(src.terrain)){
    const [u,w]=k.split(',').map(Number)
    if(!inside(W.project(src,u,w)))continue
    assert.equal(raw.floor[k],name(reg,v))
    terrain[k]=v
    if(!cells.has(k))zones[k]='keep'
  }
  for(const h of [...raw.roof,...raw.interior]){
    const k=W.address(src,W.hex(src,...surveyCell(h)))
    if(Object.hasOwn(terrain,k))lock.add(k)
  }
  // Keep architecture, water, cliff contacts, wrecks, working sides and
  // background belts. Remove the six measured roles only in the paired core.
  const nature=new Map(raw.nature.map(([h,r,id])=>[id,{h,r}]))
  const objects=[]
  for(const o of src.objects){
    if(!inside(o))continue
    const rec=nature.get(o.id)
    if(rec&&core.has(address(rec.h)))continue
    const copy=structuredClone(o)
    for(const k of ['action','contents','label','examine','lamp','container'])delete copy[k]
    objects.push(copy)
  }
  const input={paint,lock:[...lock],zones}
  const m={format:'servants.map',version:1,kit:{id:W.KIT,version:W.VERSION},id:'demo-'+site,title,
    width:21840,height:10400,origin:[327,3589],hexY:0,spatial:1,elevation:0,terrain,objects,actors:[],exits:[],
    survey:{pins:[]},landscapeInput:input,spawn:surveyCell(hex)}
  for(const c of W.compilePlay(m,reg).byHex.values()){
    const k=key(c)
    if(!inner.has(k)||blocked.has(k)||!core.has(k))pins.set(k,pair(c))
  }
  m.survey.pins=[...pins.values()]
  const open=[...W.compilePlay(m,reg).byHex.values()].filter(c=>core.has(key(c)))
  m.spawn=pair(nearest(open,center))
  const path=walk(m,reg,core,center)
  m.spawn=path[0]
  input.routes=[path]
  for(const k of cells)if(dirt(name(reg,m.terrain[k])))paint.push(k)
  const p=plan(m,reg,input),flat=palette(reg)('edg5000')
  // Identical paintable soil and reserved contacts on both arms.
  input.paint=paint.filter(k=>{
    const t=p.tiles.get(k)
    return t?.paint&&t.cells.every(c=>!c.protected)
  })
  for(const k of input.paint)m.terrain[k]=flat
  W.validate(m,reg)
  return {m,raw,brief,center,profile,core,cells,card,floor,project,path}
}

export function before(set,base){
  const {m,card,project,floor}=base,{reg}=set
  const map=structuredClone(m),opts=map.landscapeInput
  const p=plan(m,reg,opts)
  for(const k of opts.paint)map.terrain[k]=floor.get(k)
  const veto=[],kept=[]
  for(const old of card.objects){
    const reject=reason=>veto.push([old.id,old.proto,reason])
    if(old.action){reject('travel');continue}
    const a=project(old),o={...old,id:'prior-'+old.id,x:Math.round(a.x),y:Math.round(a.y)}
    for(const k of ['label','examine','lamp','landmark','dialogue','contents'])delete o[k]
    const t=p.cells.get(key(W.hexAt(m,o)))
    if(!t?.legal){reject('outside or protected');continue}
    map.objects.push(o)
    try{
      const after=W.compilePlay(map,reg)
      checkGraph(p,after,opts)
      for(const c of p.cells.values())if(c.protected&&c.type==='play'&&!after.byHex.has(c.k))throw Error('buffer')
      kept.push(o.id)
    }catch(e){
      if(e instanceof TypeError||e instanceof RangeError)throw e
      map.objects.pop();reject(e.message)
    }
  }
  W.validate(map,reg)
  return {map,stats:{card:card.id,prior:digest(card),count:card.objects.length,kept,veto}}
}

export function after(set,base,seed=227404,context){
  const {reg,make}=set,{m,profile,cells}=base
  let {map,stats}=compose(m,reg,make,{profile,seed,context})
  const plot=[...cells].filter(k=>name(reg,m.terrain[k]).startsWith('gar2')).sort()
  if(plot.length){
    const point=plot[Math.floor(plot.length/2)].split(',').map(Number)
    const recipe={tool:'cluster',group:'corn-furrow',points:[point],size:10,density:50,seed}
    const r=preview(map,reg,make,recipe)
    stats.field={recipe,ok:r.ok,...r.stats}
    if(r.ok)map=r.map
  }
  return {map,stats}
}
export function save(map,reg){
  const root=X.create('p26-'+map.id,map.title,map),encoded=X.encode(root,reg)
  const restored=X.decode(encoded,reg)
  assert.equal(X.encode(restored,reg)===encoded,true)
  return restored
}
