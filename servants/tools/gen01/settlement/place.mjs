import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as W from '../../../mapper/world.mjs'
import * as X from '../../../mapper/project.mjs'
import {plan,pair,name} from '../../../mapper/environment/plan.mjs'
import {contact} from '../../../mapper/environment/layouts.mjs'
import {palette,noise,smooth,print} from '../../../mapper/environment/soil.mjs'
import {compose,checkGraph} from '../../../mapper/environment/compose.mjs'
import {audit} from '../../env01/qualification/audit.mjs'
import {hash} from '../stop.mjs'
import {construct,lower,intent,inspect,leg} from './native.mjs'

const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)))
export const briefs=read('places.json'),trial=read('trial.json')
const at=(m,uv)=>pair(contact(m,...uv))
export function draw(place,seed,role){
  assert(trial.places.includes(place)&&Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff)
  return parseInt(hash([briefs.schema,place,seed,role]).slice(0,8),16)
}
const axis=45,mid=49
export function program(place,seed){
  const get=k=>draw(place,seed,k)
  const streams=Object.fromEntries(['relief','water','street','lots','use','soil','weather'].map(k=>[k,get(k)]))
  const b=briefs[place],{relief,water,street,lots,use}=streams
  // Competing sites on either bank of the travel corridor. Select the
  // productive edge first, then orient access and fit lots around it.
  const rock=(u,v)=>smooth(relief,u,v,6,9)
  const options=[]
  for(const side of [-1,1])for(const station of [-4,-2,0,2,4]){
    const u=axis+side*b.street,v=mid+station
    const wet=smooth(water,u,v,5,3),slope=rock(u,v)
    const value=b.resource==='loam'?wet-slope:b.resource==='stone'?slope+.3*wet:
      1-slope+noise(street,u,v)*.25
    options.push({side,station,value,wet,slope})
  }
  const site=options.sort((a,b)=>b.value-a.value)[0]
  const s=site.side,x=axis+(street%5-2),y=mid+site.station
  const offset=b.street+lots%2,depth=1+(lots>>>2)%3
  const west=[x-offset,y-s*depth],east=[x+offset,y+s*depth]
  // Older crossings develop a second frontage. Newer ones extend the
  // opposite wing. No reflection or rotation of finished buildings.
  const bank=use&1?s:-s
  const wing=bank>0?east:west
  const back=bank>0?7:4
  const rear=[wing[0]+bank*((lots>>>5)%4),wing[1]-back-3-(use>>>1)%3]
  if(bank<0)rear[0]-- // account for the extra tile beyond the east eave
  const head=[x+s*(b.street+1),y+9]
  const yard=[head[0]-s*2,head[1]]
  const bend=b.terrain==='road'?0:-s*(1+street%2)
  const landing=[x+bend,y+10],turn=[x-bend,y-10]
  const lotsById={depot:west,[b.wing]:east,counter:rear}
  const fronts={depot:[west[0]+2,west[1]],[b.wing]:[east[0]-2,east[1]],counter:[rear[0],rear[1]+2]}
  const junction=[x,y]
  const lines=[
    [landing,[x,y+4],junction,[x,y-5],turn],
    [junction,fronts.depot],[junction,fronts[b.wing]],
    [[x,y-5],fronts.counter],
    [landing,yard,[x,y+4]]
  ]
  // An unloading circuit or cross-dock return is determined by the
  // service side, independently of the surface and weathering draws.
  lines.push(use&2?[fronts.depot,fronts[b.wing]]:[yard,fronts[s>0?b.wing:'depot']])
  return {schema:briefs.schema,place,seed,streams,site,x,y,bank,lotsById,fronts,head,yard,landing,turn,lines,junction}
}

function landmark(ctx,m,r){
  const [site,n,total]=briefs[r.place].resourcePart,src=ctx.sites[site]
  const o=src.objects.find(a=>a.id==='survey-'+n)
  assert(o?.solid&&!o.action&&!o.container&&!o.script&&!o.contents)
  const a=W.hexAt(src,o),b=contact(m,...r.head)
  const shift=p=>({x:p.x+b.x-a.x,y:p.y+b.y-a.y})
  const pins=src.survey.pins.filter(h=>W.hexDistance(o,W.hex(src,...h))<=1)
    .map(h=>pair(W.hexAt(m,shift(W.hex(src,...h)))))
  assert.equal(pins.length,total)
  m.objects.push({...o,...shift(o),id:'resource'})
  m.survey.pins.push(...pins)
  return [pair(b),...pins]
}

export function frame(ctx,r){
  assert.deepEqual(r,program(r.place,r.seed),'Altered program')
  const {reg}=ctx,b=briefs[r.place],pick=palette(reg)
  const {x,y,streams,site}=r,s=site.side
  const m={...structuredClone(ctx.base.maps[0]),id:r.place,title:b.title,terrain:{},landscapeInput:{lock:[]}}
  const lots=Object.entries(r.lotsById).map(([id,at])=>
    lower(ctx,intent(id,draw(r.place,r.seed,'building/'+id)),at,id))
  const volume=new Set(lots.flatMap(l=>l.cells))
  assert.equal(volume.size,lots.reduce((a,l)=>a+l.cells.length,0),'Overlapping lots')
  const lock=m.landscapeInput.lock,zones={},beds=[]
  // Extend the pad past the camera footprint, including the high side
  // of the rear lot. Carry local relief through the unpainted surrounds
  // so the fixed rim contains actual substrate, not only blank EDG5.
  const rough=(u,v)=>smooth(streams.relief,u,v,4,9)+.25*noise(streams.weather,u,v)>.70
  for(let u=axis-27;u<=axis+27;u++)for(let v=mid-33;v<=mid+26;v++){
    const k=String([u,v]),edge=Math.min(27-Math.abs(u-axis),33+v-mid,26-v+mid)
    const relief=smooth(streams.relief,u,v,6,9),n=noise(streams.weather,u,v)
    const du=(u-r.head[0])*s,dv=v-r.head[1]
    if(edge<2&&relief>.6&&!volume.has(k)&&Math.abs(u-x)>4)continue
    if(b.terrain==='road'&&Math.abs(u-x)<=2){
      m.terrain[k]=ctx.donor.terrain[[42+u-x,36+(v+28)%28]]
      lock.push(k)
    }else if(b.beds&&du>=2&&du<=9&&du!==6&&dv>=-1&&dv<4+Math.floor(2*site.wet)){
      beds.push(k)
      m.terrain[k]=pick('gar200'+Math.floor(n*5))
    }else{
      const mask=+rough(u,v)+2*rough(u+1,v)+4*rough(u+1,v+1)+8*rough(u,v+1)
      m.terrain[k]=print(m,pick,u,v,mask,streams.weather)
      if(edge<=4&&!volume.has(k)){zones[k]='keep';continue}
      if(!volume.has(k)){
        if(b.resource==='stone'&&relief>.5)zones[k]='grove'
        else if(relief<.28||Math.abs(u-x)<2)zones[k]='sparse'
      }
    }
  }
  m.spawn=at(m,r.landing)
  const people=[at(m,[r.landing[0]+1,y+11]),at(m,[r.landing[0]-1,y+11])]
  const block=landmark(ctx,m,r)
  for(const h of block){
    const k=W.address(m,W.hex(m,...h))
    assert(/^edg/.test(name(reg,m.terrain[k]))&&!volume.has(k),'Incompatible resource support')
    lock.push(k)
  }
  const empty=W.compilePlay(m,reg),occupied=new Set(people.map(h=>empty.byHex.get(String(h))))
  for(const lot of lots)for(const h of lot.blockers)occupied.add(empty.byHex.get(String(h)))
  const planting=new Set(beds)
  for(const c of empty.cells){
    const k=W.address(m,c)
    if(volume.has(k)||planting.has(k))occupied.add(c)
  }
  const routes=r.lines.map(line=>{
    const path=[at(m,line[0])]
    for(const pt of line.slice(1)){
      const start=path.at(-1),end=at(m,pt)
      const out=leg(empty,start,end,occupied)
      leg(empty,end,start,occupied)
      path.push(...out.slice(1))
    }
    return path
  })
  const face=W.approach(empty,m.objects[0],empty.start,occupied,null,true)
  assert(face,"No landing at resource")
  const service=pair(face)
  routes.push(leg(empty,at(m,r.yard),service,occupied))
  m.landscapeInput.routes=routes
  m.landscapeInput.keep=people
  const built=construct(ctx,m,lots,people)
  const fixed=built.map,opts=fixed.landscapeInput
  const track=new Set(routes.flat().map(h=>W.address(m,W.hex(m,...h))))
  for(const k of track){
    assert(!volume.has(k))
    if(!lock.includes(k)){
      const [u,v]=k.split(',').map(Number)
      fixed.terrain[k]=pick('edg500'+Math.floor(noise(streams.weather,u,v,4)*8))
      zones[k]='clear'
    }
  }
  opts.zones=zones
  for(const k of volume)opts.zones[k]='keep'
  opts.lock=[...new Set([...lock,...volume,...track])]
  opts.work=[service,at(m,r.yard),...built.checks.map(c=>c.exterior)]
  opts.sight=[[at(m,r.junction),at(m,[x,y-5])]]
  opts.paint=Object.keys(m.terrain).filter(k=>!opts.lock.includes(k)&&!planting.has(k))
  const scene=W.compilePlay(fixed,reg)
  for(const h of routes.flat())assert(scene.byHex.has(String(h)),"Path cell lost "+h+" at "+W.address(m,W.hex(m,...h)))
  const p=plan(fixed,reg,opts)
  checkGraph(p,p.sc,opts)
  return {fixed,lots,people,units:built.units,service,beds,track:[...track],empty:empty.cells.length}
}

export function verify(ctx,r,f,root,edits=false){
  const {reg}=ctx,{fixed,units,people,service}=f,m=root.maps[0]
  assert.deepEqual({...root,maps:[]},{...X.create('gen01-'+r.place,fixed.title,fixed),maps:[]})
  assert.equal(root.maps.length,1)
  const input=fixed.landscapeInput
  const {brushLocks=[],...current}=m.landscapeInput
  assert.deepEqual({...current,lock:input.lock},input,'Reservation drift')
  assert(brushLocks.every(k=>Object.hasOwn(fixed.terrain,k)),'Unknown brush lock')
  for(const o of m.objects.slice(fixed.objects.length)){
    assert(o.id.startsWith('ls-')&&o.bundle===o.prefab?.instance&&o.prefab?.source?.startsWith('env-'),'Unexpected addition '+o.id)
  }
  for(const k of input.lock)assert(m.terrain[k]===fixed.terrain[k]&&m.landscapeInput.lock.includes(k),'Lock drift '+k)
  assert.deepEqual(m.objects.slice(0,fixed.objects.length),fixed.objects,'Assembly drift')
  const p=plan(fixed,reg,input)
  const paint=new Set([...p.tiles].filter(([,t])=>t.paint).map(([k])=>k))
  const {checks}=audit({m:fixed,path:p.paths[0]},root,p,true,paint,reg,edits)
  for(const k of ['forbidden','unsupported','collision','missing','graph'])assert.deepEqual(checks[k],[],k)
  if(edits)assert.deepEqual(checks.edits.failed,[])
  const doors=inspect(ctx,m,units,people)
  const unlocked=structuredClone(m)
  for(const o of unlocked.objects)if(o.door)o.door.open=true
  const full=W.compilePlay(unlocked,reg)
  for(const c of full.islands){
    const k=W.address(unlocked,c)
    assert(input.zones[k]==='keep'&&!f.lots.some(l=>l.cells.includes(k)),'Isolated usable ground '+k)
  }
  const sc=W.compilePlay(m,reg)
  const busy=new Set(people.map(h=>sc.byHex.get(String(h))))
  for(const h of [service,...doors.map(d=>d.exterior),...p.paths.map(path=>path.at(-1))]){
    leg(sc,m.spawn,h,busy)
    leg(sc,h,m.spawn,busy)
  }
  const c=sc.byHex.get(String(service)),o=sc.ids.get('resource').o
  assert(W.hexDistance(o,c)<=1&&!W.blocker(sc.layers.interact,c,o,o.id),'Lost resource face')
  return {doors,service,checks,backdrop:full.islands.length,party:people,public:sc.cells.length,paths:p.paths.map(path=>path.length),
    groups:m.landscape.groups.map(g=>g.design),lock:input.lock.length}
}

export function bake(ctx,r,f,prior=false){
  const {reg,make}=ctx
  const recipe={profile:briefs[r.place].terrain,seed:r.streams.soil,...prior?{}:{context:'exposure-v1'}}
  const {map,stats}=compose(f.fixed,reg,make,recipe)
  const root=X.create('gen01-'+r.place,map.title,map)
  const bytes=X.encode(root,reg)
  const reopened=X.decode(bytes,reg)
  assert.equal(hash(X.encode(reopened,reg)),hash(bytes))
  return {root:reopened,recipe,stats,bytes}
}
