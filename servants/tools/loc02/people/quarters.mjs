import assert from 'node:assert/strict'
import {parcel} from '../architecture/parcel.mjs'
import {xy,corridor} from '../../../mapper/loc02/approach.mjs'
import {noise} from '../../../mapper/environment/soil.mjs'
import {boundaryOf} from '../fronts.mjs'
import {polyline} from '../axis.mjs'

// Retain the native phase, gate and full individual furniture stops.
// Every occupant has a bed and a place to stand next to it.
export function bunks(lib,seed,count){
  assert(Number.isInteger(count)&&count>0&&count<=7,'Unsupported dormitory capacity')
  return parcel(lib,'shack',seed,{form:'crew-'+count})
}

const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
// Retain the existing avenues and build behind them. Price a complete
// boarding site, a front step and its path to a particular job frontage.
export function shoulder(frame,form,near,secondary=false){
  const {bounds:[l,t,r,b],nodes,w,rng}=frame
  const seed=rng.get('house/'+form.id+'/approach')
  const [u,v]=w.center,{width,height}=form
  const at=h=>nodes.get(String(h))
  const free=p=>p?.edge>=1&&!p.lot&&!p.exclude&&!p.contaminated
  const space=p=>free(p)&&!p.keep&&(!w.pave||Math.min(Math.abs(p.u-u),Math.abs(p.v-v))>3)
  const choices=[]
  for(let x=l+2;x+width<=r-1;x++)for(let y=t+2;y+height<=b-1;y++){
    const wall=[x+form.opening[0],y+height-1]
    const apron=[wall[0],wall[1]+2]
    const yard=[wall[0]+(form.opening[0]>=width/2?-2:2),apron[1]]
    if(!free(at(apron))||!free(at(yard))||!free(at([wall[0],wall[1]+1])))continue
    if(!space(at(wall))||!space(at([x,y])))continue
    const rect=[x,y,x+width-1,y+height-1],cover=boundaryOf(rect).map(k=>nodes.get(k))
    if(!cover.every(space)||secondary&&!free(at([(yard[0]+wall[0])/2,yard[1]])))continue
    // Leave the growing area unbroken by favouring existing frontage.
    const distanceFromStreet=Math.min(Math.abs(apron[0]-u),Math.abs(apron[1]-v))
    const cut=cover.reduce((s,p)=>s+p.slope+p.rock*.5+p.drainage*.5,0)/cover.length
    const rank=distance(apron,near)+3*cut+noise(seed,x,y)*2+
      (secondary?Math.abs(distanceFromStreet-6)*.7+Math.abs(distance(apron,near)-9):0)
    choices.push({x,y,wall,apron,yard,rect,cover,cut,rank})
  }
  for(const c of choices.sort((a,b)=>a.rank-b.rank)){
    const {x,y,rect,wall,apron,yard,cover,cut,rank}=c
    const blocked=new Set(cover)
    const track=corridor(nodes,at(apron),at(near),{
      pass:g=>free(g)&&!blocked.has(g),
      weight:g=>g.lane ? .6 : 1+1.4*g.slope+.3*g.rock,bend:1.7})
    if(!track)continue
    for(const g of cover)g.lot=form.id
    for(const h of [yard,[wall[0],wall[1]+1],[(yard[0]+wall[0])/2,yard[1]]])at(h).keep=true
    for(const p of track.path){
      p.lane??='foot'
      for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
        const g=at([p.u+i,p.v+j])
        if(!g||g.lot)continue
        const dist=Math.hypot(i,j)
        g.path=Math.min(g.path??Infinity,dist)
        if(dist<=1)g.keep=true
      }
    }
    const path=track.path.map(xy)
    frame.lines.push({id:'path-'+form.id,kind:'foot',cost:+track.cost.toFixed(2),path,points:polyline(path)})
    return {id:form.id,form,origin:[x+1,y+1],rect,wall,apron,yard,lane:near,local:true,
      rank,cut,gap:path.length-1,alternatives:choices.length,reason:'Room and return path within the shift district'}
  }
  if(secondary)return null
  assert.fail('No unclaimed boarding plot for '+form.id+' in '+w.id)
}

export function addBeds({layout,library,built,formOf},crew,permanent=['tenement','home']){
  // Count beds which survive the late settlement. In particular the
  // breached shed and the clinic ward cannot satisfy ordinary housing.
  const fixed=layout.plots.filter(p=>permanent.includes(p.form.type))
  const reserved=fixed.reduce((n,p)=>n+built.get(p.id).unit.d.bays
    .filter(b=>['bunks','bedroom','guest','bedding'].includes(b.role))
    .reduce((n,b)=>n+b.station.parts.filter(k=>k==='BED5'||k==='BED6').length,0),0)
  const needed=crew.length-reserved
  const number=Math.ceil(needed/7)
  for(let i=0;i<number;i++){
    const id='boarding-'+(i+1)
    const count=Math.floor(needed/number)+Number(i<needed%number)
    const anchor=layout.plots.find(p=>p.id===crew[Math.floor(i*crew.length/number)].lot)
    const b=bunks(library,layout.rng.get('house/'+id+'/fittings'),count)
    const p=shoulder(layout,formOf(id,b.unit),anchor.apron)
    p.berths=count
    built.set(id,b)
    layout.plots.push(p)
  }
}
