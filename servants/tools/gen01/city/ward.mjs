import {reconcile} from '../../../mapper/environment/faces.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {frontage} from '../../../mapper/road-grids.mjs'
import * as W from '../../../mapper/world.mjs'
import {plan,pair,name} from '../../../mapper/environment/plan.mjs'
import {contact} from '../../../mapper/environment/layouts.mjs'
import {palette,noise,smooth,print} from '../../../mapper/environment/soil.mjs'
import {compose,checkGraph} from '../../../mapper/environment/compose.mjs'
import {audit} from '../../env01/qualification/audit.mjs'
import {briefs,draw} from '../settlement/place.mjs'
import {leg} from '../settlement/native.mjs'
import {lot,build,inspect,forms} from './shell.mjs'

export const cores={
  hamlet:{title:'Produce court',forms:['house','inn','lodge'],yards:2},
  mine:{title:'Weigh station',forms:['assay','salvage','exchange'],yards:0},
  caravan:{title:'Toll market',forms:['ledger','bunks','chill'],yards:0}
}
// Two complementary charters. The public counter and its approach stay
// addressable as secondary trades and the form of lodging change.
const rosters={
  hamlet:{
    center:[['inn','lodge'],['shop','barracks']],
    source:[['implement','stall'],['store','implement']],
    works:[['kitchen','mess'],['kitchen','saloon']]
  },
  mine:{
    center:[['salvage','exchange'],['dispatch','stall']],
    source:[['shop','barracks'],['store','bunks']],
    works:[['dispatch','ledger'],['kitchen','house']]
  },
  caravan:{
    center:[['bunks','chill'],['dispatch','saloon']],
    source:[['salvage','stall'],['shop','barracks']],
    works:[['inn','house'],['kitchen','lodge']]
  }
}
export const freeze=JSON.parse(readFileSync(new URL('freeze.json',import.meta.url)))
const at=(m,p)=>pair(contact(m,...p))
export function district(place,seed,id='center',program=cores[place],roads={}){
  const b=briefs[place],x=45,y=49
  const get=k=>draw(place,seed,freeze.schema+'/'+id+'/'+k)
  const streams=Object.fromEntries(['relief','water','street','lots','use','soil','weather'].map(k=>[k,get(k)]))
  const {water,relief,street,lots,use}=streams
  const sites=[-4,-2,0,2,4].map(station=>{
    const wet=smooth(water,x-6,y+station,6,3),rock=smooth(relief,x-6,y+station,6,9)
    const value=b.resource==='loam'?wet-rock:b.resource==='stone'?rock+.3*wet:1-rock+.3*noise(street,x,y+station)
    return {station,wet,rock,value}
  })
  const site=sites.sort((a,b)=>b.value-a.value)[0]
  const mid=y+site.station+(program.offset||0),road=b.terrain==='road',gap=(road?4:2)+lots%2+(program.setback||0)
  const bounds=[x-27,y-27,x+27,y+27]
  const reserved=new Set()
  for(const [direction,d]of Object.entries(roads)){
    const sign=+direction,end=sign<0?bounds[1]:bounds[3]
    // Keep the entire run and inbound lane free of lot overhangs.
    const reach=Math.ceil(d.span/4)
    for(let j=0;j<=Math.max(d.inset,Math.ceil(d.turn/2));j++){
      const c=d.turn?bounds[2]-Math.floor((d.span-d.turn)/4):x+d.offset/2
      const start=d.turn?Math.min(c-reach,x):c-reach
      for(let i=Math.floor(start);i<=Math.ceil(c+reach);i++)
        if(j<2||d.turn||Math.abs(i-c)<=1)reserved.add([i,end-j*sign].join())
    }
  }
  const tenancies=rosters[place][id][(seed+1)%2]
  program={...program,forms:[program.forms[0],...tenancies]}
  const [publicType,serviceType,annexType]=program.forms
  const width=t=>forms[t].bounds[2]-forms[t].bounds[0]+2
  const depth=t=>forms[t].bounds[3]-forms[t].bounds[1]+1
  const court=mid-1-(street%3),side=mid+(program.stagger||0)+((lots>>>3)%7-3)
  const main=lot('public',publicType,[x-gap-width(publicType),court-depth(publicType)+1])
  const service=lot('service',serviceType,[x+gap,side-forms[serviceType].offset[1]])
  assert(main.side==='front'&&service.side==='left')
  const parcels=[main,service]
  // A back alley off the loading court, a forward spur or a westward wing.
  const block=(use+Math.floor(site.wet*5))%3
  const back=service.origin[1]-3-(lots>>>8)%3
  if(annexType){
    const w=width(annexType),d=depth(annexType)
    const origins=[
      [x+gap+street%4,back-d],
      [x+gap+2+(street>>>4)%4,service.origin[1]+depth(serviceType)+4],
      [main.origin[0]-w-2,court-d+3+street%3]]
    parcels.push(lot('annex',annexType,origins[block]))
  }
  const head=[x-gap-2-(use>>>7)%2,court+6+Math.floor(site.wet*3)]
  const yards=[head[0]-2,head[1]+1]
  const bend=road?0:program.turn??((street%3)-1)
  const spine=[[x,y-11],[x,mid-5],[x+bend,mid],[x,mid+5],[x,y+11]]
  for(const l of parcels)assert(!l.cells.some(k=>reserved.has(k)),'Lot obstructs road reserve')
  return {place,seed,id,roads,bounds,title:b.title+' / '+program.title,program,x,y,streams,site,block,parcels,head,yards,spine}
}
function landmark(ctx,m,r){
  const [site,n,total]=r.program.landmark||briefs[r.place].resourcePart,src=ctx.sites[site]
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
// A canopy spanning the center hex and both flanks can conceal a walker
// even though its work cell is clear. Approach such sources from the
// foreground side of the trunk and keep the direct service path open.
const covered=({rect})=>rect.w>=3*84&&rect.h>=3*64
export function arrival(m,entry,x,y){
  if(!covered(entry))return null
  const {o}=entry
  for(let station=y+3;station<=y+9;station++){
    const c=contact(m,x,station)
    if(c.y>=o.y+32)return pair(c)
  }
  throw Error('No exposed approach to covered resource')
}

export function frame(ctx,r){
  const {reg}=ctx,{place,x,y,streams,site,parcels,spine,head,program}=r
  const b=briefs[place],pick=palette(reg)
  const base={...structuredClone(ctx.base.maps[0]),id:r.id,title:r.title,terrain:{},landscapeInput:{lock:[]}}
  const volume=new Set(parcels.flatMap(l=>l.cells)),beds=[],zones={},lock=new Set()
  const rough=(u,v)=>smooth(streams.relief,u,v,4,9)+.26*noise(streams.weather,u,v)>.67
  const edges={}
  if(Object.keys(r.roads).length){
    base.streetBounds=r.bounds
    base.roadGrids=1
    for(const s of Object.keys(r.roads))edges[s]=frontage(base,+s<0?'N':'S',r.roads[s])
  }
  // Paint beyond the walk lattice for the normal player camera.
  const extent=base.streetBounds?39:27
  for(let u=x-extent;u<=x+extent;u++)for(let v=y-extent;v<=y+extent;v++){
    const k=String([u,v]),edge=27-Math.max(Math.abs(u-x),Math.abs(v-y))
    const relief=smooth(streams.relief,u,v,6,9),n=noise(streams.weather,u,v)
    const du=head[0]-u,dv=v-head[1]
    if(b.terrain==='road'&&Math.abs(u-x)<=2){
      base.terrain[k]=ctx.donor.terrain[[42+u-x,36+(v+28)%28]]
      lock.add(k)
    }else if(program.yards&&du>=3&&du<3+program.yards*4&&(du-3)%4!==3&&dv>=0&&dv<4+Math.floor(3*site.wet)){
      base.terrain[k]=pick('gar200'+Math.floor(n*5))
      beds.push(k)
      // The bed material stays fixed. ENV01 may place rows on it.
    }else{
      const mask=+rough(u,v)+2*rough(u+1,v)+4*rough(u+1,v+1)+8*rough(u,v+1)
      base.terrain[k]=print(base,pick,u,v,mask,streams.weather)
      if(volume.has(k))continue
      const wash=smooth(streams.water,u,v,8,16)
      if(edge<=1+Math.floor(wash*4))zones[k]='keep'
      else if(edge<5+Math.floor(4*wash)||relief<.38||Math.abs(u-x)<3)zones[k]='sparse'
      else if(relief+wash*.24>(b.resource==='stone'?.75:.87))zones[k]='grove'
      else if(du>0&&dv>0&&dv<6)zones[k]='wear'
    }
  }
  base.spawn=at(base,[x,y+3])
  for(const h of landmark(ctx,base,r)){
    const k=W.address(base,W.hex(base,...h))
    assert(/^edg/.test(name(reg,base.terrain[k]))&&!volume.has(k),'Resource conflict')
    lock.add(k)
  }
  base.landscapeInput.lock=[...lock]
  const {m,units,checks}=build(ctx,base,parcels)
  const apron=arrival(m,W.compilePlay(m,reg).ids.get('resource'),x,y)
  if(apron)m.spawn=apron
  const sc=W.compilePlay(m,reg),keep=[],party=[]
  for(const {grid,landing,seats} of Object.values(edges)){
    keep.push(...grid,landing,...seats)
    party.push(...seats)
  }
  const garden=new Set(beds)
  const ground=plan(m,reg,{}).cells
  const used=new Set([...party.map(h=>sc.byHex.get(String(h))),...sc.cells.filter(c=>garden.has(W.address(m,c))||ground.get(String(pair(c)))?.type!=='play')])
  const o=sc.ids.get('resource').o
  const face=sc.cells.filter(c=>W.hexDistance(c,o)<=1&&c.y>=o.y&&!W.blocker(sc.layers.interact,c,o,o.id))
    .sort((a,b)=>b.y-a.y)[0]
  assert(face,'Resource face')
  const service=pair(face),yard=at(m,r.yards)
  const routes=[],line=(...way)=>{
    const path=[way[0]]
    for(const pt of way.slice(1)){
      const out=leg(sc,path.at(-1),pt,used)
      leg(sc,pt,path.at(-1),used)
      path.push(...out.slice(1))
    }
    routes.push(path)
  }
  const [north,upper,junction,lower,south]=spine.map(p=>at(m,p))
  line(north,upper,junction,lower,south)
  for(const s of [-1,1]){
    const e=edges[s]
    if(!e)continue
    const way=[s<0?north:south]
    if(e.design.turn)way.push(at(m,[x,y+s*21]),at(m,[x+17,y+s*22]))
    line(...way,e.landing,e.cell)
  }
  line(m.spawn,junction,checks[0].exterior)
  line(junction,checks[1].exterior)
  line(lower,service,yard)
  if(program.flow==='extract')line(service,checks[1].exterior)
  else line(yard,checks[0].exterior)
  if(program.flow==='finish')line(checks[0].exterior,checks[1].exterior)
  if(checks[2]){
    const annex=checks[2].exterior
    line([upper,lower,checks[0].exterior][r.block],annex)
    if(r.block!==2)line(annex,checks[1].exterior)
  }
  if(apron)line(m.spawn,service)
  const track=new Set(routes.flat().map(h=>W.address(m,W.hex(m,...h))))
  // Construct a worn carriageway from shared vertices, including the
  // last two rows at each mouth. Reuse the intact pavement on highways.
  const bed=new Set(track)
  for(const e of Object.values(edges))for(const h of e.grid)bed.add(W.address(m,W.hex(m,...h)))
  const worn=new Set(),edgeBand=new Set()
  for(const k of bed){
    const [u,v]=k.split(',').map(Number)
    if(!volume.has(k)&&!garden.has(k)&&!lock.has(k))
      for(const d of [[0,0],[1,0],[0,1],[1,1]])worn.add(String([u+d[0],v+d[1]]))
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)edgeBand.add(String([u+i,v+j]))
  }
  for(const k of edgeBand){
    if(volume.has(k)||garden.has(k)||lock.has(k)||!m.terrain[k])continue
    const [u,v]=k.split(',').map(Number)
    const mask=[[0,0],[1,0],[1,1],[0,1]].reduce((a,[i,j],n)=>a+(worn.has(String([u+i,v+j]))?1<<n:0),0)
    m.terrain[k]=print(m,pick,u,v,mask,streams.weather)
    zones[k]=bed.has(k)?'clear':mask?'wear':'sparse'
    lock.add(k)
  }
  // Only the procedural substrate is eligible. Respect imported lots,
  // planted ground and the donor highway before sealing the scaffold.
  if(m.streetBounds)reconcile(m,reg,k=>!volume.has(k)&&!garden.has(k)&&
    !(b.terrain==='road'&&Math.abs(Number(k.split(',')[0])-x)<=2))
  for(const k of volume){zones[k]='keep';lock.add(k)}
  m.landscapeInput={routes,work:[service,yard,...checks.map(d=>d.exterior)],keep,zones,
    sight:[[junction,upper],[lower,service]],lock:[...lock],
    paint:Object.keys(m.terrain).filter(k=>!garden.has(k)&&!lock.has(k)&&zones[k]!=='keep')}
  const p=plan(m,reg,m.landscapeInput)
  checkGraph(p,p.sc,m.landscapeInput)
  return {fixed:m,edges,units,service,party,beds,track:[...track]}
}

export function qualify(ctx,f,m){
  const {reg}=ctx,{fixed,units,party,service}=f,input=fixed.landscapeInput
  const {brushLocks=[],...current}=m.landscapeInput
  assert.deepEqual({...current,lock:input.lock},input,'Reservation drift')
  assert(brushLocks.every(k=>Object.hasOwn(fixed.terrain,k)),'Unknown brush lock')
  for(const k of input.lock)assert(m.terrain[k]===fixed.terrain[k]&&m.landscapeInput.lock.includes(k),'Lock drift '+k)
  assert.deepEqual(m.objects.slice(0,fixed.objects.length),fixed.objects,'Assembly drift')
  const p=plan(fixed,reg,input)
  const paint=new Set([...p.tiles].filter(([,t])=>t.paint).map(([k])=>k))
  const {checks}=audit({m:fixed,path:p.paths[0]},{maps:[m]},p,true,paint,reg,false)
  for(const k of ['forbidden','unsupported','collision','missing','graph'])assert.deepEqual(checks[k],[],k)
  const doors=inspect(ctx,m,units,party)
  const sc=W.compilePlay(m,reg),c=sc.byHex.get(String(service)),o=sc.ids.get('resource').o
  assert(W.hexDistance(o,c)<=1&&!W.blocker(sc.layers.interact,c,o,o.id),'Lost resource face')
  if(covered(sc.ids.get('resource'))){
    for(const path of [leg(sc,m.spawn,service),leg(sc,service,m.spawn)])
      for(const h of path)assert(sc.byHex.get(String(h)).y>o.y,'Covered resource hides approach')
  }
  return {doors,service,checks,public:sc.cells.length,paths:p.paths.map(path=>path.length),
    groups:m.landscape.groups.map(g=>g.design),lock:input.lock.length}
}

export function paint(ctx,r,f,prior=false){
  const recipe={profile:briefs[r.place].terrain,seed:r.streams.soil,...prior?{}:{context:'exposure-v1'}}
  const {map,stats}=compose(f.fixed,ctx.reg,ctx.make,recipe)
  return {map,stats,recipe}
}
