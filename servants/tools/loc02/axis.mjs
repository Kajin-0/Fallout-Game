import {face,reconcile} from '../../mapper/environment/faces.mjs'
import {name} from '../../mapper/environment/plan.mjs'
import * as W from '../../mapper/world.mjs'
import {insist} from '../../mapper/location-brief.mjs'
import {frontage} from '../../mapper/road-grids.mjs'
import {noise,palette} from '../../mapper/environment/soil.mjs'
import {field} from '../../mapper/loc02/geography.mjs'
import {corridor,prepareGround,xy} from '../../mapper/loc02/approach.mjs'
import {nativeMap,paint,pin} from '../../mapper/loc02/ground.mjs'
import {junction} from '../loc01/roads.mjs'
import {opposite,districtField} from './basin.mjs'
import {existing,allocate} from './fronts.mjs'
import {streams} from './inputs.mjs'

const key=p=>p.join()
export function floorAt(m,h){
  return W.tileAt(m,W.hex(m,...h))
}
const turn=(a,b)=>Math.sign(b[0]-a[0])+4*Math.sign(b[1]-a[1])
export function polyline(track){
  return track.filter((pt,i)=>!i||i===track.length-1||turn(track[i-1],pt)!==turn(pt,track[i+1]))
}

export function streetPlan(g,spec,w,resolve=existing,settings={}){
  const {bounds}=g
  const rng=streams(settings.seed??spec.seed,'district/'+w.id+'/')
  const m=nativeMap(w.id,g.title+' · '+w.name,bounds)
  const edges={}
  for(const link of g.links){
    if(link.from!==w.id&&link.to!==w.id)continue
    const outgoing=link.from===w.id,side=outgoing?link.side:opposite[link.side]
    const target=outgoing?link.to:link.from
    edges[side]={...frontage(m,side,link.design),target,roles:link.roles}
  }
  const geo=districtField(spec,w),nodes=field(geo,bounds,10)
  // Prewar pads follow the parcels. Reserve the raw ground before laying
  // their footprints, including where the uninhabited profile uses ruins.
  const profile={...geo.profile,pad:'none'}
  const {deposits}=prepareGround(nodes,bounds,profile,rng)
  const frame={layout:spec.layout,m,bounds,w,edges,profile,rng,nodes,deposits:deposits.map(xy)}
  const shapes=w.uses.map(id=>resolve(id,rng,spec,w))
  frame.plots=allocate(frame,shapes,rng,settings.rank)
  if(!frame.plots)return null
  frame.lines=streets(frame,settings)
  return frame
}

// All lines connect back to a junction. The diagonal rule also protects
// expansion into the service apron when either neighboring course is owned.
function streets(frame,{flat=false,connections=[]}={}){
  const {nodes,edges,m,w,plots,bounds:[l,t,r,b]}=frame
  const [x,y]=w.center
  const segment=[],corners=[]
  const at=p=>nodes.get(key(p))
  const add=(id,kind,track,cost=0)=>{
    const path=track.map(xy)
    insist(path.length&&track.every(g=>!g.lot&&!g.exclude&&!g.contaminated),'Corridor through protected soil '+id)
    const wide=['trunk','caravan','haul'].includes(kind)
    segment.push({id,kind,path,cost:+cost.toFixed(2),points:polyline(path)})
    for(const a of track){
      // Adjacent squares share the transition vertices. A narrow alley
      // leaves a quieter shoulder than either the trunk or the ore road.
      for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
        const g=nodes.get((a.u+i)+','+(a.v+j))
        if(!g||g.lot)continue
        const d=Math.hypot(i,j)
        g.path=Math.min(g.path??Infinity,d)
        if(wide)g.road=Math.min(g.road??Infinity,d)
        if(d<=(wide?2.2:1.1))g.keep=true
      }
      a.lane=kind
    }
  }
  const draw=(id,kind,start,end,filter=()=>true,bend=2)=>{
    const q=corridor(nodes,at(start),at(end),{
      pass:a=>a.edge>=0&&!a.exclude&&!a.contaminated&&!a.lot&&filter(a),
      weight:a=>flat?1:1+1.7*a.drainage+4.5*a.slope+1.3*a.rock+(a.flood?4:0),bend
    })
    insist(q,'No clear '+kind+' from '+start+' to '+end+' in '+w.id+'. Reserve a wider setback.')
    add(id,kind,q.path,q.cost)
  }
  const align=(id,kind,a,p)=>{
    const du=Math.sign(p[0]-a[0]),dv=Math.sign(p[1]-a[1])
    insist(!du||!dv,'Lane is off axis.')
    const n=Math.abs(p[0]-a[0])+Math.abs(p[1]-a[1])
    add(id,kind,Array.from({length:n+1},(_,i)=>at([a[0]+du*i,a[1]+dv*i])),n)
  }
  const hub=w.center
  m.spawn=pin(m,hub)
  // Paved crosses use only full native strips. Ends without a district
  // connection break up into a local lane or turn at a delivery yard.
  for(const side of ['N','S','W','E']){
    const e=edges[side],along='NS'.includes(side),sign='NW'.includes(side)?-1:1
    const kind=e?.roles.includes('ore')?'haul':w.pave?'trunk':e?'caravan':'lane'
    const clamp=along?(sign<0?t+3:b-3):(sign<0?l+3:r-3)
    const join=along?[x,clamp]:[clamp,y]
    const edge=e&&floorAt(m,e.landing)
    const limit=w.pave?0:2
    const main=along?g=>Math.abs(g.u-x)<=limit:g=>Math.abs(g.v-y)<=limit
    // Join at an intermediate station even on the unused side. This
    // keeps the hub continuous while allowing the grade to bend both arms.
    const half=along?[x,y+sign*7]:[x+sign*7,y]
    align('hub-'+side,kind,hub,half)
    const link=e&&!e.design.turn&&main(at(edge))?edge:join
    const serving=plots.filter(p=>(p.form.side==='left')===along&&
      Math.sign(p.lane[along?1:0]-hub[along?1:0])===sign)
    const remote=plots.some(p=>p.local&&side===(p.form.side==='left'?'W':'S'))
    if(e||remote||serving.length||w.pave){
      const station=e||remote?link:along?[x,Math.min(b-4,Math.max(t+4,y+sign*16))]:
        [Math.min(r-4,Math.max(l+4,x+sign*18)),y]
      draw('arm-'+side,kind,half,station,main)
    }
    if(!e)continue
    if(e.design.turn)corners.push({side,join,edge})
    else if(key(link)!==key(edge))draw('turn-'+side,kind,link,edge,g=>g.edge>=1)
    const lip=floorAt(m,e.cell)
    draw('exit-'+side,kind,edge,lip)
    for(const h of [...e.grid,e.landing,...e.seats]){
      const p=floorAt(m,h),g=at(p)
      insist(g&&!g.lot,'Blocked road mouth.')
      g.path=g.road=0
      g.keep=true
    }
  }
  for(const {side,join,edge} of corners){
    const boundary=side==='N'?t+3:b-3
    draw('turn-'+side,'caravan',join,edge,g=>Math.abs(g.v-boundary)<=2&&g.edge>=1)
  }
  for(const p of plots){
    const left=p.form.side==='left'
    let arrival=p.lane
    if(p.local){
      const start=left?[l+3,y]:[x,b-3]
      align('lane-'+p.id,'lane',start,p.lane)
    }else{
      // Project the threshold to the actual road, including bends.
      const candidates=segment.filter(s=>/^(hub|arm)-/.test(s.id)).flatMap(s=>s.path)
        .filter(([u,v])=>left?v===p.lane[1]&&Math.abs(u-x)<=2:u===p.lane[0]&&Math.abs(v-y)<=2)
      if(candidates.length)arrival=candidates[0]
      else align('extension-'+p.id,'lane',hub,p.lane)
    }
    align('path-'+p.id,'foot',arrival,p.apron)
    align('yard-'+p.id,'alley',p.apron,p.yard)
    if(p.service&&key(p.yard)!==key(p.service))draw('supply-'+p.id,'alley',p.yard,p.service)
  }
  // One new service path between existing loading pads. Reserve it before
  // scatter and fitting. Keep trucks out of private and contaminated lots.
  for(const {lot,other} of connections){
    const pad=id=>plots.find(p=>p.id===id)?.yard
    const from=pad(lot),to=pad(other)
    insist(from&&to&&!flat,'Missing delivery pad in '+w.id)
    const reached=corridor(nodes,at(from),at(to),{
      pass:g=>g.edge>=2&&!g.exclude&&!g.lot&&!g.contaminated,
      weight:g=>1+1.7*g.drainage+3*g.slope+(g.road<=1.5?5:g.lane?2:0),bend:1
    })
    insist(reached?.path.some(g=>!g.lane),'No independent service route in '+w.id)
    add('direct-'+lot+'-'+other,'alley',reached.path,reached.cost)
  }
  return segment
}

// The reservation and paint passes must agree on the exact ends of a road.
export function* paving({w,nodes,rng,bounds:[l,t,r,b],edges}){
  const seed=rng.get('wear')
  const [x,y]=w.center
  // Full crossing, native 7-course sections. Taper broken ends to worn
  // soil instead of extending a dead road into an unrelated map sector.
  if(w.pave)for(const g of nodes.values()){
    const {u,v,k}=g
    const print=junction(u-x+3,v-y+3)
    if(!print)continue
    const side=Math.abs(u-x)>3?(u<x?'W':'E'):v<y?'N':'S'
    const gap={W:u-l,E:r-u,N:v-t,S:b-v}[side]
    const fade=edges[side]?0:Math.ceil(7-gap+noise(seed,u,v)*2)
    if(fade>1)continue
    insist(!g.lot,'Paved through '+g.lot)
    const scar=print==='curb16'&&noise(seed,u,v,8)<.14&&Math.hypot(u-x,v-y)>5
    const id=fade>0||scar?'cmt'+(5+Math.floor(noise(seed,u,v,14)*3))+'000':print
    yield {g,k,id}
  }
}

export function surface(frame,reg){
  const {m,nodes,rng}=frame
  const seams=paint(m,reg,nodes,frame.profile,rng)
  const summaries={paved:0,curb:0,worn:0}
  const pick=palette(reg)
  for(const {g,k,id} of paving(frame)){
    m.terrain[k]=pick(id)
    g.keep=true
    g.pavement=id
    if(id.startsWith('road'))summaries.paved++
    else if(id.startsWith('curb'))summaries.curb++
    else summaries.worn++
  }
  return {seams,summaries}
}

// The underlying terrain can pass by itself and still disagree with the
// exposed soil border of a restored building. Resolve after mounting, never
// write into the donor, and retain any conflicts internal to a fixed plot.
export function settleMargins(frame,m,reg){
  const {nodes}=frame
  const free=k=>!nodes.get(k)?.lot&&!nodes.get(k)?.pavement
  const diagnose=()=>{
    let fixed=0,editable=0,known=0
    const examples=[]
    for(const g of nodes.values()){
      const first=name(reg,m.terrain[g.k])
      for(const [d,other] of [[0,(g.u+1)+','+g.v],[1,g.u+','+(g.v+1)]]){
        if(!nodes.has(other))continue
        const sign=face(first,d)*face(name(reg,m.terrain[other]),d^2)
        if(sign)known++
        if(sign>=0)continue
        if(free(g.k)||free(other))editable++
        else fixed++
        if(examples.length<5)examples.push([g.k,other])
      }
    }
    return {fixed,editable,known,examples}
  }
  const before=diagnose()
  const changed=before.editable?reconcile(m,reg,free):0
  const after=changed?diagnose():before
  insist(after.editable===0,'Unresolved soil transition at '+after.examples[0])
  return {before,changed,after}
}
