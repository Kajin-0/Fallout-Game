// Translate purpose and entrance, never compact coordinates or sprites.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from '../../../mapper/world.mjs'
import {generate} from '../../../mapper/architecture.mjs'
import {roofAt} from '../../../mapper/render.mjs'
import {detached,pair,name} from '../../../mapper/environment/plan.mjs'
import {kit,hash} from '../stop.mjs'

const stock={
  counter:['trade','front','modmain',[36,29,40,32],[38,32],[72040,71584,82012,80428],13,
    '5a6fd04e89dfadbca36aec5e33437f811eaf85348d66cb3afb83cf37bdbb8b68'],
  farm:['farm','left','gstfarm',[69,38,72,44],[69,43],[201060,200708,200884,203612,203704,215248,215464,215552],9,
    '9e148123fb602113d3634fccc26044b5cffd89a4569e991efe82521af09ec4cc'],
  office:['office','left','gecksetl',[57,60,62,67],[57,65],[179472,181060,184668,184952,187592,188648,196544],20,
    'f1975a4e0571aa1fce980094b1c6f60077f4d814fe2481efe44bd0372948aab5'],
  depot:['trade','right','klatrap',[32,48,36,54],[36,51],[129656,129924,139080],13,
    '0928d2f10d03646509aa085b24043d2901d2f3e20b93bc6ff3a455bf9b6cd343']
}
export const types=Object.keys(stock)
export function registry(dir){
  const ctx=kit(dir),sites={}
  assert.deepEqual(ctx.evidence,JSON.parse(readFileSync(new URL('../evidence.json',import.meta.url))))
  for(const [,,site,,,,,sha] of Object.values(stock)){
    const m=JSON.parse(readFileSync(join(dir,'survey/sites/survey-'+site+'.json'))).maps[0]
    assert.equal(hash(m),sha,'Changed shell source '+site)
    sites[site]=m
  }
  return {...ctx,sites}
}

export function intent(type,seed){
  assert(types.includes(type),'No supported native family')
  const [purpose,side]=stock[type]
  return {purpose,side,profile:'gecko',shape:'square',rooms:1,width:6,depth:6,condition:'sound',density:'working',plot:false,seed}
}
export function lower(ctx,spec,door,id){
  const type=types.find(k=>stock[k][0]===spec.purpose&&stock[k][1]===spec.side)
  assert.deepEqual(spec,intent(type,spec.seed),'Unsupported architectural intent')
  assert(Number.isInteger(spec.seed)&&door.length===2&&door.every(Number.isInteger)&&/^[a-z]+$/.test(id))
  const d=generate(ctx.reg,spec)
  assert.equal(d.survey,false)
  const [,,site,bounds,[x,y],fit,count]=stock[type]
  const [l,t,r,b]=bounds,du=door[0]-x,dv=door[1]-y
  // Reserve the back course too. Its anchors can be one address beyond the eave.
  const cells=[]
  for(let i=l;i<=r+(type==='depot'?0:1);i++)
    for(let j=t-(type==='depot'?0:1);j<=b;j++)cells.push(String([i+du,j+dv]))
  const src=ctx.sites[site],keys=new Set(cells)
  const course=src.objects.filter(o=>{
    const [u,v]=W.tileAt(src,o),p=ctx.reg.get(o.proto)
    return keys.has(String([u+du,v+dv]))&&p.layer==='walls'&&!/^FEN/.test(p.label)
  })
  const a=W.project(src,0,0),z=W.project(src,du,dv)
  const blockers=src.survey.pins.filter(h=>course.some(o=>W.hexDistance(o,W.hex(src,...h))<=1))
    .map(h=>{
      const q=W.hex(src,...h)
      return pair(W.hexAt(src,{x:q.x+z.x-a.x,y:q.y+z.y-a.y}))
    })
  assert.equal(blockers.length,count)
  return {id,type,plan:d.plan,site,du,dv,cells,door,fit,count,bounds,blockers}
}
const cell=(sc,h)=>sc.byHex.get(String(h))
export function leg(sc,a,b,busy=new Set()){
  const start=cell(sc,a),end=cell(sc,b)
  assert(start&&end&&!busy.has(start)&&!busy.has(end),'Invalid endpoints '+a+' / '+b)
  const track=W.route(start,end,{occupied:busy})
  assert(track,'No access '+a+' / '+b)
  return [a,...track.map(pair)]
}

function install(ctx,m,lot){
  const {reg,sites}=ctx,{id,plan,site,du,dv,cells,fit,count,bounds}=lot
  const {trial,...spec}=plan
  assert.deepEqual(lower(ctx,spec,lot.door,id),lot,'Altered lot')
  const src=sites[site],a=W.project(src,0,0),b=W.project(m,du,dv)
  const shift=o=>({x:o.x+b.x-a.x,y:o.y+b.y-a.y})
  const keys=new Set(cells),input=m.landscapeInput
  const protectedCells=new Set([...(input?.lock||[]),...m.objects.map(o=>W.address(m,o)),
    ...[m.spawn,...m.survey.pins,...(input?.routes||[]).flat(),...(input?.keep||[]),...(input?.work||[])].map(h=>W.address(m,W.hex(m,...h)))])
  for(const k of cells){
    const [u,v]=k.split(',').map(Number),original=src.terrain[[u-du,v-dv]]
    assert(!protectedCells.has(k)&&!input?.zones?.[k]&&original&&/^edg/.test(name(reg,m.terrain[k])),'Foundation conflict '+k)
    m.terrain[k]=original
  }
  const walls=[],members=[]
  for(const o of src.objects){
    const [u,v]=W.tileAt(src,o),k=String([u+du,v+dv])
    if(!keys.has(k))continue
    const p=reg.get(o.proto)
    const wall=p.layer==='walls'&&!/^FEN/.test(p.label),roof=p.layer==='roof'
    if(!wall&&!roof&&!fit.includes(Number(o.id.slice(7))))continue
    assert(!o.action&&!o.script&&!o.target&&!o.contents&&!o.scale,'Unsupported binding '+o.id)
    const piece={...structuredClone(o),id:id+'-'+(o.door?'door':o.id.replace(/^survey-/,'')),...shift(o)}
    for(const k of ['container','examine','label'])delete piece[k]
    if(wall)walls.push(o)
    if(roof)piece.group=id
    if(wall&&!o.door&&(u===bounds[0]||v===lot.door[1]-dv&&plan.side==='front'||/^JCS|^JDS/.test(p.label))){
      piece.group=id
      piece.cutaway=true
    }
    assert.equal(W.address(m,piece),k,'Grid phase')
    members.push(piece)
  }
  assert.equal(members.filter(o=>reg.get(o.proto).layer==='roof').length,(bounds[2]-bounds[0]+(lot.type==='depot'?0:1))*(bounds[3]-bounds[1]+1))
  for(const n of fit)assert(members.some(o=>o.id===id+'-'+n),'Missing fitting')
  const pins=src.survey.pins.filter(h=>walls.some(o=>W.hexDistance(o,W.hex(src,...h))<=1))
    .map(h=>pair(W.hexAt(m,shift(W.hex(src,...h)))))
  assert.equal(pins.length,count,'Pin inventory '+site+' '+pins.length)
  assert.deepEqual(pins,lot.blockers)
  for(const h of pins){
    const k=W.address(m,W.hex(m,...h))
    assert(m.terrain[k]&&!input?.routes?.flat().some(c=>String(h)===String(c)),'Unsafe projecting contact')
  }
  m.survey.pins.push(...pins)
  m.objects.push(...members)
  return {id,door:id+'-door',receiver:id+'-'+fit[0],pins,members:members.map(o=>o.id)}
}

export function inspect(ctx,map,units,people=[]){
  const m=structuredClone(map),{reg}=ctx
  W.validate(m,reg)
  let shut=W.compilePlay(m,reg)
  const busy=sc=>new Set(people.map(h=>{const c=cell(sc,h);assert(sc.cells.includes(c),'Companion landing');return c}))
  assert.equal(busy(shut).size,people.length)
  const results=[]
  for(const {id,door,receiver,pins} of units){
    const entry=shut.ids.get(door),target=shut.ids.get(receiver).o
    assert(!entry.o.door.open&&!entry.o.door.locked,'Access state')
    for(const h of pins)assert(!cell(shut,h)&&m.survey.pins.some(p=>String(p)===String(h)),'Invisible blocker missing')
    const outside=W.approach(shut,entry.o,shut.start,busy(shut),null,true)
    assert(outside&&!roofAt(shut,outside).has(id),'Outside reveal '+id)
    const mouth=pair(W.hexAt(m,entry.o))
    const open=W.changeDoor(shut,door,true)
    const at=cell(open,mouth)
    assert(at,'Sealed threshold')
    for(const k of ['move','sight','shot','interact','damage','sound','light'])
      assert(entry.flags[k]&&!open.ids.get(door).flags[k],'Door channel '+k)
    for(const [i,e] of shut.ids)if(i!==door)assert.deepEqual(e.flags,open.ids.get(i).flags)
    const gained=open.cells.filter(c=>!shut.cells.includes(cell(shut,pair(c)))&&roofAt(open,c).has(id))
    assert(gained.length>4,'Shut bypass '+id)
    const inside=W.approach(open,target,open.start,busy(open),null,true)
    assert(gained.includes(inside),'Inaccessible receiver '+id)
    const side=W.approach(shut,entry.o,cell(shut,pair(inside)),busy(shut),null,true)
    assert(side&&shut.islands.includes(side),'Inside latch')
    const worker=gained.find(c=>c!==inside&&c!==side&&W.hexDistance(c,inside)<=2&&
      W.route(open.start,inside,{occupied:new Set([...busy(open),c])}))
    assert(worker,'Worker clearance')
    const used=new Set([...busy(open),worker])
    const into=leg(open,pair(outside),pair(inside),used),leave=leg(open,pair(inside),pair(outside),used)
    for(const path of [into,leave])assert(path.some(h=>String(h)===String(mouth)),'Threshold bypass')
    assert.throws(()=>W.changeDoor(open,door,false,[at]),/doorway/)
    shut=W.changeDoor(open,door,false)
    assert(!shut.cells.includes(cell(shut,pair(inside))),'Reclose bypass')
    entry.o.door.locked=true
    assert.throws(()=>W.changeDoor(shut,door,true),/Locked/)
    entry.o.door.locked=false
    results.push({id,door,receiver,mouth,exterior:pair(outside),inside:pair(inside),latch:pair(side),worker:pair(worker),
      usable:gained.length,into,leave})
  }
  return results
}

export function construct(ctx,input,lots,people=[]){
  assert(detached(input)&&!input.actors.length&&!input.exits.length&&!input.landscape,'Detached, uncomposed survey required')
  const map=structuredClone(input)
  const units=lots.map(l=>install(ctx,map,l))
  return {map,units,checks:inspect(ctx,map,units,people)}
}
