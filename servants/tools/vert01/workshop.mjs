import {standing} from '../loc01/fixtures.mjs'
import assert from 'node:assert/strict'
import {hardware} from '../../mapper/vertical.mjs'
import * as W from '../../mapper/world.mjs'
import * as X from '../../mapper/project.mjs'
import {pair} from '../../mapper/environment/plan.mjs'
import {leg} from '../gen01/settlement/native.mjs'
import {hash} from '../gen01/stop.mjs'
import {draw,shell,stock} from '../gen02/modular/courses.mjs'
import {furnish,rooms} from '../gen02/modular/furnish.mjs'
import {pad,inspect} from '../gen02/library.mjs'
import {partition} from '../gen02/scan.mjs'

const origin=[38,38]
const by=(sc,c,[dx,dy])=>sc.at({x:c.x+dx,y:c.y+dy})
const key=c=>String(pair(c))
export function* seats({m,reg,d,at,keep},index,method,id,allowed,{gallery=false}={}){
  const sc=W.compilePlay(m,reg)
  const [proto,label,support,side]=hardware[method]
  const bay=d.bays[index],room=bay?rooms(sc,d)[index].cells:sc.cells
  const area=new Set(room)
  // The outdoor hatch must be in the street component, never a room.
  if(!bay&&!gallery){
    const {labels}=partition(sc)
    for(const c of room)if(labels.get(c)!==labels.get(sc.start)||W.hexDistance(c,sc.start)<3)area.delete(c)
  }
  const portals=m.objects.filter(o=>o.door)
  const score=c=>{
    if(gallery)return 0
    const [x,y]=W.unproject(m,c).map((q,i)=>q-at[i])
    const u=bay?bay.a+bay.w*(method==='ascend'?.32:.58):d.bays[0].w+1
    const v=bay?(method==='ascend'?3:1.25):d.height+2
    return Math.abs(x-u)+Math.abs(y-v)+parseInt(hash([d.seed,id,key(c)]).slice(0,4),16)/90000
  }
  const near=c=>c&&area.has(c)&&!keep.has(key(c))&&portals.every(o=>W.hexDistance(o,c)>1)
  const choices=room.filter(c=>near(c)&&(!allowed||allowed.has([c.x,c.y].join()))).map(c=>[score(c),c]).sort(([a],[b])=>a-b)
  for(const [,c]of choices){
    const body=[c,...support.map(h=>by(sc,c,h))]
    if(!body.every(near)||new Set(body).size!==body.length)continue
    const work=by(sc,c,side)
    const clear=q=>near(q)&&!body.includes(q)
    if(!clear(work)||!c.near.includes(work))continue
    const landing=work.near.find(q=>clear(q)&&W.hexDistance(q,c)>=2&&q.near.filter(clear).length>=4)
    const partner=landing?.near.find(q=>q!==work&&clear(q)&&W.hexDistance(q,c)>=2)
    if(!partner)continue
    const free=new Set([landing])
    if(bay)for(const a of free)for(const n of a.near)if(area.has(n)&&!body.includes(n))free.add(n)
    if(bay&&free.size+body.length!==area.size)continue
    yield {c,install(){
      m.objects.push({id,proto,x:c.x,y:c.y,solid:true,sight:false,label})
      m.survey.pins.push(...body.slice(1).map(pair))
      for(const p of [...body,work,landing,partner,...work.near])keep.add(key(p))
      return {id,method,work:pair(work),landing:pair(landing),partner:pair(partner),label,anchor:pair(c),
        supports:body.slice(1).map(pair)}
    }}
  }
}

// NEWR4, STWAY 11680 -> STAIR00 11886. A shaft is plumb.
// The physical fixture anchors are distinct from both arrival pads.
function stack(lib,d,lower,type){
  const reg=lib.ctx.reg
  const level=(d,at)=>({...shell(lib,pad(lib.ctx,d),d,at),reg,at,d,keep:new Set()})
  const main=type==='stairs'?[-336,128]:[0,0]
  function join(top,bottom,lane){
    const stair=!lane&&type==='stairs',id=lane?'yard-fixture':'main-fixture'
    const [x,y]=lane?[0,0]:main
    const candidates=new Map()
    for(const b of seats(bottom,lane?1:0,stair?'ascend':'up',id))
      candidates.set([b.c.x-x,b.c.y-y].join(),b)
    for(const a of seats(top,lane?-1:0,stair?'descend':'down',id,candidates)){
      const b=candidates.get([a.c.x,a.c.y].join())
      const field=lane?'lane':'main'
      top[field]=a.install()
      bottom[field]=b.install()
      return true
    }
    return false
  }
  // Straddle the facade so stock can extend beneath the service yard.
  for(const apron of [3,2,4]){
    const a=level(d,origin),b=level(lower,[origin[0],origin[1]+d.height+apron-lower.height])
    if(join(a,b,false)&&join(a,b,true))return [a,b]
  }
  throw Error('No shared shaft and safe party landing across both levels')
}

export function floor(lib,cursor,below,{serviceHatch=below}={}){
  const {m,bill,d,reg,at,keep,main,lane}=cursor
  const log=furnish(lib,cursor,d,at,keep,cursor.visible)
  if(below){
    const open=rooms(W.compilePlay(m,reg),d)
    for(const c of inspect(m,reg).faces)keep.add(String(c))
    for(const [i,r] of open.entries())standing(m,reg,r.cells,keep,'cellar-light-'+i,d.seed)
  }
  const proof=inspect(m,reg)
  m.id=below?'cellar':'street'
  m.title=below?'Packing cellar':'Winding shop'
  m.elevation=below?1:0
  m.floorRole=below?'underground':'surface'
  if(below){
    // Keep the occupied partitions. Seal the old outside sill on its native
    // phase and leave only the supported apron under the outer wall.
    const sc=W.compilePlay(m,reg)
    const interior=new Set(rooms(sc,d).flatMap(r=>r.cells.map(key)))
    const door=m.objects.find(o=>o.id==='unit-entry')
    const jambs=m.objects.filter(o=>o.id.startsWith('unit-jcd'))
    for(const o of jambs)o.proto=stock(lib,'JCS1000',bill).proto
    delete door.door
    door.proto=stock(lib,'JCS1001',bill).proto
    for(const o of [door,...jambs])Object.assign(o,{cutaway:true,group:'unit',solid:true,sight:true})
    m.spawn=main.landing
    for(const k in m.terrain){
      const [x,y]=k.split(',').map(Number)
      if(x<at[0]-1||y<at[1]-1||x>at[0]+d.width||y>at[1]+d.height)delete m.terrain[k]
    }
    m.indoor=true
    m.lighting=true
    const closed=W.compilePlay(m,reg)
    for(const c of closed.allCells)if(!interior.has(key(c)))m.survey.pins.push(pair(c))
    if(serviceHatch){
      const release=m.objects.find(o=>o.id==='unit-stock-0')
      release.label='Service hatch catch'
      release.action={verb:'Release',apply:{set:{unbarred:true},note:'The service hatch is unbarred.'}}
    }
  }else{
    const sc=W.compilePlay(m,reg)
    const start=sc.start
    const friend=start.near.find(c=>!keep.has(key(c))&&c.x<start.x)
    assert(friend,'No companion space')
    m.actors=[{id:'porter',name:'Porter',ai:'companion',skin:'Peasant',examine:'Need a hand below?',x:friend.x,y:friend.y}]
  }
  return {m,d,log,proof,main,lane}
}
export function half(a,b,route){
  const s=a[route],t=b[route],gate=route==='lane'
  return {id:route,label:s.label,to:b.m.id,target:route,cell:s.work,arrival:t.landing,minutes:0,
    vertical:{stack:1,method:s.method,fixture:s.id,party:t.partner},
    ...(gate?{when:{flags:{unbarred:true}},denied:'Barred. Release the catch in the stockroom.'}:{})}
}
function prove(section,reg){
  const {m,d,proof,main,lane}=section
  let sc=W.compilePlay(structuredClone(m),reg)
  assert.equal(partition(sc).sizes.length,d.bays.length+(m.indoor?0:1),'Closed wall breach')
  const doors=sc.map.objects.filter(o=>o.door)
  for(const o of doors)sc=W.changeDoor(sc,o.id,true)
  assert(!sc.islands.length,'Unconnected open floor')
  for(const l of [main,lane]){
    for(const p of [l.anchor,...l.supports])assert(!sc.byHex.has(String(p)),'Unsupported hardware')
    for(const p of [l.work,l.landing,l.partner,...proof.faces]){
      leg(sc,m.spawn,p)
      leg(sc,p,m.spawn)
    }
    const companion=sc.byHex.get(String(l.partner))
    leg(sc,l.landing,l.work,new Set([companion]))
  }
  const visits=proof.faces.flatMap((h,i)=>{
    const o=m.objects.filter(o=>o.fitting)[i]
    return o.examine?[{id:o.id,work:h}]:[]
  })
  return {id:m.id,plan:d,main,lane,doors:proof.links.filter(l=>doors.some(o=>o.id===l.id)),visits,faces:proof.faces,
    cells:sc.cells.length,fittings:proof.faces.length,pins:m.survey.pins.length}
}
export function generate(lib,seed,type,surface){
  assert(['stairs','ladder'].includes(type)&&Number.isSafeInteger(seed)&&seed>=0)
  const cellarSeed=parseInt(hash(['vert01/cellar',seed]).slice(0,8),16)
  if(surface)assert(surface.brief==='workshop'&&surface.seed===seed,'Workshop surface required')
  const [top,bottom]=stack(lib,surface||draw('workshop',seed),draw('shop',cellarSeed),type)
  const a=floor(lib,top,false),b=floor(lib,bottom,true)
  for(const [p,q]of [[a,b],[b,a]])p.m.exits=['main','lane'].map(r=>half(p,q,r))
  const root=X.create((surface?'plan01-':'vert01-')+type+'-'+seed,'Winding shop '+type,a.m)
  root.maps.push(b.m)
  root.hero.weapon='pistol'
  root.hero.bag.pistol=1
  const {reg}=lib.ctx
  const text=X.encode(root,reg),again=X.decode(text,reg)
  assert.equal(hash(X.encode(again,reg)),hash(text))
  const floors=[a,b].map((s,i)=>prove({...s,m:again.maps[i]},reg))
  return {root:again,text,proof:{seed,type,sha:hash(text),floors}}
}
