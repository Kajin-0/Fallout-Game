// A closed, detached exercise. No live project loader or runtime hooks.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as W from '../../mapper/world.mjs'
import * as X from '../../mapper/project.mjs'
import {example,contact} from '../../mapper/environment/layouts.mjs'
import {pair,key,name,plan,detached} from '../../mapper/environment/plan.mjs'
import {compiler,compose,sources,checkGraph,footprint,owned} from '../../mapper/environment/compose.mjs'
import {place} from '../../mapper/environment/library.mjs'
import {palette} from '../../mapper/environment/soil.mjs'
import {roofAt} from '../../mapper/render.mjs'
import {preview} from '../../mapper/environment/brushes.mjs'
import {audit} from '../env01/qualification/audit.mjs'

const load=p=>JSON.parse(readFileSync(p))
export const brief=load(new URL('brief.json',import.meta.url))
export const hash=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex')
const {grid:g}=brief
export const ids=[brief.control,...brief.variants]
export function stream(seed,id,role){
  assert(Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff&&ids.includes(id),'Unknown seed or arm')
  return parseInt(hash([brief.schema,seed,id,role]).slice(0,8),16)
}

export function kit(path){
  const evidence={brief:hash(brief)}
  const read=part=>{
    const bytes=readFileSync(join(path,part+'.json'),'utf8')
    evidence[part]=hash(bytes)
    return JSON.parse(bytes)
  }
  const cat=read('catalog')
  cat.pieces.push(...read('survey/pieces'))
  const reg=W.prototypes(cat)
  const maps=Object.fromEntries([...new Set(['klatrap',...sources])].map(s=>[s,read('survey/sites/survey-'+s).maps[0]]))
  const donor=example(reg,'road',maps.klatrap).maps[0] // signed P30 recovery selector
  const art=palette(reg)
  const terrain={},lock=[]
  for(let u=g.u[0];u<=g.u[1];u++)for(let v=g.v[0];v<=g.v[1];v++){
    const k=u+','+v,dx=u-g.axis
    if(Math.abs(dx)<=2){
      // Keep the P30 road cross-section on its native V axis.
      terrain[k]=donor.terrain[[42+dx,36+(v-g.v[0])%28]]
      lock.push(k)
    }else terrain[k]=art('edg'+(5000+parseInt(hash(['dust',k]).slice(0,6),16)%9))
  }
  const map={...donor,id:'service',title:'Highway stores',terrain,objects:[],landscapeInput:{lock}}
  map.spawn=pair(contact(map,g.axis,g.approach))
  const base=X.create('gen01-base',map.title,map)
  evidence.substrate=hash(X.encode(base,reg))
  return {base,reg,evidence,make:compiler(reg,maps),src:maps.klatrap,donor}
}

const pinned=load(new URL('evidence.json',import.meta.url))
const stages=['topology','lots','architecture','stock','ecology','finish']
export function program(seed,id,changes={}){
  for(const k of Object.keys(changes))assert(['ecology','finish'].includes(k),'Unsupported scope')
  const draws=Object.fromEntries(stages.map(k=>[k,stream(seed,id,k)]))
  for(const [k,n] of Object.entries(changes))draws[k]=stream(n,id,k)
  const order=brief.variants.map(k=>[stream(seed,k,'topology'),k]).sort(([a],[b])=>a-b)
  const kind=['spur','frontage','rear','divided'][1+order.findIndex(([,k])=>k===id)]
  const road=g.axis,mid=g.center,sign=(draws.lots&1)?1:-1
  const span=5+(draws.lots>>1&1)
  const u=road-(kind==='frontage'?11:8)-(draws.architecture&1)
  const v=mid+sign*(kind==='divided'?4:kind==='spur'?0:1)
  const landing=[road,g.approach],turn=[road,g.return],front=[u+2,v]
  // The stock's access point faces the traffic aisle. Leave its contact
  // and the adjoining repair pad out of the driving lane.
  const streets=[[landing,turn]],high=y=>[road,y]
  let bay,face,plot
  if(kind==='divided'){
    bay=[road+span+1,mid-sign*3]
    face=[bay[0]-2,bay[1]]
    plot=[bay[0]+3,bay[1]+sign*2]
    streets.push([high(v),front],[high(face[1]),face])
  }else if(kind==='rear'){
    const back=u-7
    bay=[back-2,v]
    face=[back,v]
    plot=[back-2,v+sign*4]
    streets.push([high(v),front],[high(v+span),[back,v+span],face,[back,v-span],high(v-span)])
  }else if(kind==='frontage'){
    const lane=u+5
    bay=[lane-2,v+sign*span]
    face=[lane,bay[1]]
    plot=[lane-3,bay[1]+sign*3]
    streets.push([high(v+span),[lane,v+span],[lane,v],[lane,v-span],high(v-span)],[[lane,v],front])
  }else{
    bay=[u+1,v+sign*span]
    face=[u+3,bay[1]]
    plot=[u-2,bay[1]+sign*2]
    streets.push([high(v),[face[0],v],front],[[face[0],v],face])
  }
  return {id,seed,changes,draws,kind,door:[u,v],bay,face,plot,front,landing,turn,streets}
}
const square=([x,y],a,b=a)=>Array.from({length:2*a+1},(_,i)=>
  Array.from({length:2*b+1},(_,j)=>[x-a+i,y-b+j])).flat()
const at=(m,uv)=>pair(contact(m,...uv))
const cell=(sc,h)=>sc.byHex.get(String(h))
function route(sc,a,b,occupied){
  const start=cell(sc,a),end=cell(sc,b)
  assert(start&&end&&!occupied?.has(start)&&!occupied?.has(end),'Unavailable endpoint '+a+' / '+b)
  const track=W.route(start,end,{occupied})
  assert(track,'Missing connection '+a+' / '+b)
  return [a,...track.map(pair)]
}

export function scaffold(ctx,r){
  assert.deepEqual(ctx.evidence,pinned,'Registry or evidence drift')
  const {reg,base}=ctx
  assert.equal(hash(X.encode(base,reg)),pinned.substrate,'Substrate changed')
  const m=structuredClone(base.maps[0]),[u,v]=r.door
  const building=square([u-2,v],2,3).map(String),work=square(r.plot,1).map(String)
  const stock=square(r.bay,1).map(String),reserved=[...building,...work,...stock]
  assert.equal(new Set(reserved).size,reserved.length,'Lot conflict')
  const {lock}=m.landscapeInput
  for(const k of reserved)assert(m.terrain[k]&&!lock.includes(k),'Incompatible foundation '+k)
  const people=[at(m,[g.axis-1,g.approach]),at(m,[g.axis+1,g.approach]),at(m,[u-2,v+1])]
  const sc=W.compilePlay(m,reg),routes=[],occupied=new Set(people.map(h=>cell(sc,h)))
  // An unconstrained hex shortest path can cut a corner through a future roof.
  for(const c of sc.cells)if(building.includes(W.address(m,c))||stock.includes(W.address(m,c)))occupied.add(c)
  const plot=at(m,r.plot)
  const streets=[...r.streets,[r.face,r.plot]]
  for(const [i,line] of streets.entries()){
    const path=[]
    for(const uv of line){
      const to=at(m,uv)
      if(path.length){
        const a=path.at(-1)
        const leg=route(sc,a,to,occupied)
        route(sc,to,a,occupied)
        path.push(...leg.slice(1))
      }else path.push(to)
    }
    if(i<r.streets.length)routes.push(path)
  }
  // Stock and plot are adjacent. Prove plot access separately after
  // materialization, without routing through the reserved stock volume.
  const keep=[...people,plot,at(m,r.face),at(m,r.front),at(m,r.turn)]
  const zones=Object.fromEntries([...work,...building].map(k=>[k,'keep']))
  for(const k of stock)zones[k]='clear'
  const sight=[[m.spawn,at(m,r.turn)]]
  m.landscapeInput={lock:[...lock,...building,...work],routes,keep,work:[plot,at(m,r.face)],zones,sight,
    paint:Object.keys(m.terrain).filter(k=>!lock.includes(k)&&!reserved.includes(k))}
  const p=plan(m,reg,m.landscapeInput)
  checkGraph(p,sc,m.landscapeInput)
  return {m,building,work,stock,people,keep,empty:{hexes:sc.cells.length,paths:p.paths.map(a=>a.length),hash:hash(m)}}
}

const fittings=['survey-129924','survey-129656','survey-139080']
export function build(ctx,r,frame){
  const {reg,src,donor}=ctx
  const m=structuredClone(frame.m)
  assert(detached(m)&&detached(donor),'Incompatible lattice')
  const [u,v]=r.door,du=u-36,dv=v-51
  const a=W.project(donor,36,51),b=W.project(m,u,v)
  const shift=o=>({x:o.x+b.x-a.x,y:o.y+b.y-a.y})
  const walls=donor.objects.filter(o=>reg.get(o.proto).layer==='walls')
  const lineage={}
  const pins=src.survey.pins.filter(h=>walls.some(o=>W.hexDistance(o,W.hex(src,...h))<=1))
  assert.equal(pins.length,13)
  m.survey.pins=pins.map(h=>pair(W.hexAt(m,shift(W.hex(src,...h)))))
  for(const k of frame.building){
    const [x,y]=k.split(',').map(Number),id=donor.terrain[[x-du,y-dv]]
    assert(/^edg/.test(name(reg,m.terrain[k]))&&id,'Incompatible foundation '+k)
    m.terrain[k]=id
  }
  for(const o of src.objects){
    const [x,y]=W.tileAt(src,o),layer=reg.get(o.proto)?.layer
    if(!fittings.includes(o.id)&&!(x>=32&&x<=36&&y>=48&&y<=54&&['walls','roof'].includes(layer)))continue
    assert(!o.action&&!o.script&&!o.container&&!o.target&&!o.contents)
    const id=o.door?'store-door':'store-'+o.id.replace(/^survey-/,'')
    const member={...structuredClone(o),id,...shift(o)}
    if(layer==='roof')member.group='store'
    if(layer==='walls'&&(x===32||y===53)&&!o.door){
      member.group='store'
      member.cutaway=true
    }
    assert.equal(W.address(m,member),String([x+du,y+dv]),'Phase mismatch '+id)
    lineage[id]=o.id
    m.objects.push(member)
  }
  assert.equal(m.objects.length,65)
  const stamp=ctx.make('crate-apron',r.draws.stock)
  const load=place(m,reg,stamp,W.project(m,...r.bay),{route:m.landscapeInput.routes.flat(),sight:m.landscapeInput.sight})
  for(const o of load.objects){
    const k=W.address(m,o)
    assert(frame.stock.includes(k),'Stock escaped reservation '+k)
    lineage[o.id]=stamp.environment.id
  }
  m.landscapeInput.lock.push(...frame.stock)
  W.validate(m,reg)
  return {m,lineage,stockId:load.objects[0].id}
}

export function access(ctx,input,frame,site,r){
  const m=structuredClone(input)
  const shut=W.compilePlay(m,ctx.reg)
  const door=shut.ids.get('store-door').o
  const wood=shut.ids.get('store-129656').o
  const stock=shut.ids.get(site.stockId).o
  assert(!door.door.open&&!door.door.locked,'Access state')
  const occupied=sc=>new Set(frame.people.map(h=>{
    assert(cell(sc,h),'Occupied reservation '+h)
    return cell(sc,h)
  }))
  const busy=occupied(shut)
  assert.equal(busy.size,3)
  const outside=W.approach(shut,door,shut.start,busy,null,true)
  const dispatch=W.approach(shut,stock,shut.start,busy,null,true)
  assert(outside&&dispatch,'Inaccessible working face')
  assert(!W.approach(shut,wood,shut.start,busy),'Shut bypass')
  const visits={}
  for(const [id,pt] of Object.entries({turn:at(m,r.turn),plot:at(m,r.plot),front:at(m,r.front),
    receive:pair(outside),bay:pair(dispatch),lane:at(m,r.face)})){
    const out=route(shut,m.spawn,pt,busy),back=route(shut,pt,m.spawn,busy)
    visits[id]={pt,out:out.length-1,back:back.length-1}
  }
  for(const h of frame.people.slice(0,2))assert(shut.cells.includes(cell(shut,h)),'Companion landing')
  assert(!roofAt(shut,outside).has('store'),'Premature cutaway')
  const flags=shut.ids.get(door.id).flags
  const open=W.changeDoor(shut,door.id,true),used=occupied(open)
  const lifted=open.ids.get(door.id).flags
  for(const k of ['move','sight','shot','interact','damage','sound','light']){
    assert(flags[k]&&!lifted[k],'Door channel '+k)
  }
  assert.equal(flags.cover,lifted.cover)
  for(const [id,e] of shut.ids)if(id!==door.id)assert.deepEqual(e.flags,open.ids.get(id).flags,'Channel drift '+id)
  assert(open.cells.includes(cell(open,frame.people[2])),'Isolated worker')
  const inside=W.approach(open,wood,open.start,used,null,true)
  assert(inside&&roofAt(open,inside).has('store'),'Missing receiver or roof')
  const into=route(open,pair(outside),pair(inside),used)
  const leave=route(open,pair(inside),pair(outside),used)
  for(const leg of [into,leave])assert(leg.some(h=>String(h)===key(W.hexAt(m,door))),'Threshold bypass')
  assert.throws(()=>W.changeDoor(open,door.id,false,[W.hexAt(m,door)]),/doorway/)
  const closed=W.changeDoor(open,door.id,false)
  assert(!closed.cells.includes(cell(closed,pair(inside))),'Reclose bypass')
  door.door.locked=true
  assert.throws(()=>W.changeDoor(closed,door.id,true),/Locked/)
  return {channels:{shut:flags,open:lifted},visits,inside:pair(inside),into,leave,public:shut.cells.length,interior:shut.islands.length,
    pads:frame.people,door:pair(W.hexAt(m,door)),dispatch:site.stockId}
}

function ecology(ctx,m,r){
  const {map,plan:p,stats}=compose(m,ctx.reg,ctx.make,{profile:brief.soil,seed:r.draws.ecology})
  // A finish draw changes only free packed-earth prints of one family.
  const pick=palette(ctx.reg)
  let prints=0
  for(const [k,t] of p.tiles){
    const old=map.terrain[k]
    if(!t.paint||t.cells.some(c=>c.protected)||!/^edg500[0-8]$/.test(name(ctx.reg,old)))continue
    const n=parseInt(hash([r.draws.finish,k]).slice(0,8),16)
    if(n%4)continue
    const next=pick('edg'+(5000+(n>>>2)%9))
    if(old===next)continue
    map.landscape.under[k]??=old
    map.terrain[k]=map.landscape.prints[k]=next
    if(map.landscape.under[k]===next)delete map.landscape.under[k]
    prints++
  }
  return {map,p,stats:{...stats,prints}}
}

export function delta(a,b){
  const index=m=>new Map([...Object.entries(m.terrain).map(([k,t])=>['tile/'+k,t]),
    ...m.objects.map(o=>['part/'+o.id,o]),['map/pins',m.survey.pins],['map/constraints',m.landscapeInput]])
  const old=index(a),next=index(b)
  return [...new Set([...old.keys(),...next.keys()])].sort()
    .filter(k=>JSON.stringify(old.get(k))!==JSON.stringify(next.get(k)))
    .map(k=>[b.id+'/'+k,old.get(k)??null,next.get(k)??null])
}

export function inspect(ctx,root,frame,site,r,edits=false){
  const {reg}=ctx,m=root.maps[0],fixed=site.m
  assert.equal(root.id,'gen01-'+r.id)
  assert.deepEqual({...root,maps:[]},{...X.create(root.id,fixed.title,fixed),maps:[]})
  assert.equal(root.maps.length,1)
  const {terrain,objects,landscapeInput,landscape,...meta}=m
  const signed=structuredClone(fixed)
  for(const k of ['terrain','objects','landscapeInput'])delete signed[k]
  assert.deepEqual(meta,signed,'Map or support changes')
  for(const k of fixed.landscapeInput.lock)assert.equal(m.terrain[k],fixed.terrain[k],'Locked floor '+k)
  for(const [k,v] of Object.entries(fixed.landscapeInput)){
    if(k==='lock')assert(v.every(a=>landscapeInput.lock.includes(a)),'Lock lost')
    else assert.deepEqual(landscapeInput[k],v,'Reservation drift '+k)
  }
  assert.deepEqual(objects.slice(0,fixed.objects.length),fixed.objects,'Incomplete assembly or changed anchor')
  assert(landscape?.version===1&&landscape.profile===brief.soil)
  for(const o of objects.slice(fixed.objects.length)){
    assert(o.id.startsWith('ls-')&&o.bundle===o.prefab?.instance&&o.prefab?.source?.startsWith('env-'),
      'Unknown or detached member '+o.id)
  }
  const p=plan(fixed,reg,fixed.landscapeInput)
  const paint=new Set([...p.tiles].filter(([,t])=>t.paint).map(([k])=>k))
  const {checks}=audit({m:fixed,path:p.paths[0]},root,p,true,paint,reg,edits)
  for(const k of ['forbidden','unsupported','collision','missing','graph'])assert.deepEqual(checks[k],[],k)
  if(edits){
    assert.deepEqual(checks.edits.failed,[])
    for(const o of fixed.objects){
      const copy=structuredClone(root)
      copy.maps[0].objects.find(a=>a.id===o.id).label='Independent edit'
      assert.equal(X.decode(X.encode(copy,reg),reg).maps[0].objects.find(a=>a.id===o.id).label,'Independent edit')
    }
    checks.edits.anchorLabels=fixed.objects.length
  }
  const text=X.encode(root,reg)
  const copy=X.decode(text,reg)
  assert.equal(hash(X.encode(copy,reg)),hash(text))
  const report=X.audit(copy,reg)
  assert.deepEqual(report.errors,[])
  return {sha256:hash(text),checks,warnings:report.warnings,access:access(ctx,copy.maps[0],frame,site,r)}
}

// A refusal carries the last validated value. Never modify the supplied
// project or install an unvalidated intermediate in an editor session.
export function transaction(previous,operation){
  const before=hash(previous)
  try{
    const result=operation(structuredClone(previous))
    return {ok:true,...result}
  }catch(e){
    return {ok:false,root:previous,reason:e.message.split('\n')[0],before}
  }finally{assert.equal(hash(previous),before)}
}
export function propose(ctx,r,edits=false){
  let last=ctx.base
  const stages={}
  try{
    const frame=scaffold(ctx,r)
    last=X.create('gen01-'+r.id,frame.m.title,frame.m)
    stages.empty=frame.empty
    const site=build(ctx,r,frame)
    stages.built={hash:hash(site.m),access:access(ctx,site.m,frame,site,r)}
    const {map,stats}=ecology(ctx,site.m,r)
    const root=X.create(last.id,last.title,map)
    const report=inspect(ctx,root,frame,site,r,edits)
    assert.equal(hash(ecology(ctx,map,r).map),hash(map),'Reapplication drift')
    return {ok:true,root,r,frame,site,stages,stats,report}
  }catch(e){return {ok:false,reason:e.message.split('\n')[0],root:last,r,stages,trace:e.stack}}
}

// Audit the caller's actual edits, including a missing member. The source
// ledger alone does not prove a subsequent bake left the edits untouched.
export function preserve(before,after,mask){
  const opts=before.landscapeInput,ledger=before.landscape
  const {lock,clean}=owned(before,ledger,opts)
  for(const k of opts.brushLocks||[])lock.add(k)
  const index=m=>new Map(m.objects.map(o=>[o.id,o]))
  const a=index(before),b=index(after)
  for(const g of ledger.groups){
    const keys=g.objects.flatMap(o=>footprint(before,o))
    if(clean(g)&&keys.every(k=>!lock.has(k)&&(!mask||mask.has(k))))continue
    for(const o of g.objects){
      assert.deepEqual(b.get(o.id),a.get(o.id),'Edit lost '+o.id)
      for(const pt of [o,a.get(o.id)])if(pt)for(const k of footprint(before,pt))lock.add(k)
    }
  }
  for(const k of Object.keys(before.terrain)){
    if(lock.has(k)||mask&&!mask.has(k))assert.equal(after.terrain[k],before.terrain[k],'Protected edit '+k)
  }
  if(mask)for(const id of new Set([...a.keys(),...b.keys()])){
    const old=a.get(id),next=b.get(id)
    if(JSON.stringify(old)===JSON.stringify(next))continue
    for(const o of [old,next])if(o)assert(footprint(before,o).every(k=>mask.has(k)),'Outside selection '+id)
  }
}
export function revise(ctx,receipt,previous,scope={}){
  return transaction(previous,root=>{
    const {r,frame,site}=receipt
    inspect(ctx,root,frame,site,r)
    const {points,...changes}=scope
    const next=program(r.seed,r.id,{...r.changes,...changes})
    const old=root.maps[0]
    let mask
    if(points){
      assert(!('finish' in changes),'Finish requires the full soil pass')
      const result=preview(old,ctx.reg,ctx.make,{tool:'region',action:'regenerate',points,seed:next.draws.ecology})
      assert(result.ok,'Empty or locked region')
      mask=result.mask
      root.maps[0]=result.map
    }else root.maps[0]=ecology(ctx,old,next).map
    preserve(old,root.maps[0],mask)
    const report=inspect(ctx,root,frame,site,next)
    return {root,r:next,report,diff:delta(old,root.maps[0])}
  })
}
