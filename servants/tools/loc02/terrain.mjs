import {exterior} from './exterior.mjs'
import * as X from '../../mapper/project.mjs'
import * as W from '../../mapper/world.mjs'
import {brief,insist} from '../../mapper/location-brief.mjs'
import {geology,field} from '../../mapper/loc02/geography.mjs'
import {prepareGround,approaches,xy} from '../../mapper/loc02/approach.mjs'
import {paint,nativeMap,pin,verifySeams,titleKey} from '../../mapper/loc02/ground.mjs'
import {scatter} from '../../mapper/loc02/habitat.mjs'
import {sha,streams,generation} from './inputs.mjs'

export function proveRoutes(sc,paths,excluded=new Set()){
  const reachable=new Set(sc.cells)
  return paths.map(route=>{
    let before
    const result=[]
    for(const a of route){
      const cell=sc.byHex.get(String(a))
      insist(reachable.has(cell),'Blocked approach at '+a)
      const leg=before?W.route(before,cell):[cell]
      insist(leg,'No route to '+a)
      for(const c of leg){
        insist(!excluded.has(W.address(sc.map,c)),'Route crosses a reserved floor.')
        result.push([c.col,c.row])
      }
      before=cell
    }
    return result
  })
}
export function scaffold(spec,rng){
  const bounds=[30,33,69,66]
  const geo=geology(spec.profile,rng),{profile}=geo,nodes=field(geo,bounds,9)
  const prepared=prepareGround(nodes,bounds,profile,rng,spec.exclude)
  const roads=approaches(nodes,bounds,profile,rng,prepared)
  return {bounds,profile,nodes,prepared,roads}
}

export function landscape(ctx,input){
  const {reg}=ctx,batch=ctx.batch(),spec=brief(input)
  const rng=streams(spec.seed,'terrain/')
  const {bounds,profile,nodes,prepared,roads}=scaffold(spec,rng)
  const id=titleKey(profile.id),m=nativeMap('basis',profile.label,bounds)
  const seams=paint(m,reg,nodes,profile,rng)
  verifySeams(seams)
  const noRoad=new Set(prepared.cells.filter(c=>c.contaminated||c.exclude).map(c=>c.k))
  const paths=[roads.public,roads.service].map(r=>r.path.map(p=>pin(m,p)))
  m.spawn=paths[0][0]
  if(profile.family==='underground'){
    // P13 is a floor study only. The margin is printed backing. Clip the
    // walk field at the same supports without making a surface exit.
    m.indoor=true
    const [l,t,r,b]=bounds
    m.boundary=[[l,t],[r+1,t],[r+1,b+1],[l,b+1]].map(([u,v])=>{
      const {x,y}=W.project(m,u,v)
      return [x,y]
    })
    delete m.streetBounds
    delete m.roadGrids
  }
  const opts={routes:paths,work:[pin(m,roads.lot.face)],zones:{}}
  for(const c of prepared.cells)if(c.keep)opts.zones[c.k]='clear'
  const stats=scatter(m,reg,batch.make,profile,nodes,rng,opts,spec.dressing)
  if(profile.rate)insist(stats.groups,'No supported environment groups. Check floor contacts.')
  // Keep the contacts and the routes editable as ordinary survey objects.
  const root=X.create(id+'-'+spec.seed,profile.label+' · '+spec.seed,m)
  root.hero.hour=spec.time==='day'?10:22
  root.location={version:2,generation,spec,roads,paths}
  const text=X.encode(root,reg),opened=X.decode(text,reg)
  insist(text===X.encode(opened,reg),'Project drift on reopen.')
  const report=X.audit(opened,reg)
  insist(!report.errors.length,report.errors[0]||'Audit failed.')
  const sc=W.compilePlay(opened.maps[0],reg)
  const routes=proveRoutes(sc,paths,noRoad)
  for(const o of m.objects)insist(!nodes.get(W.address(m,o))?.keep,'Protected ground occupied.')
  const fields=prepared.cells.map(c=>[c.u,c.v,...['elevation','drainage','rock','exposure','potential','fit','cost']
    .map(k=>Math.round(100*c[k])),c.substrate,+(c.keep||false)])
  const manifest={generation,spec,seeds:rng.seeds,inputs:batch.inputs(),profile,sha256:sha(text),
    bounds,fieldHash:sha(fields),roads,roadHash:sha(roads),routes,landmarks:prepared.deposits.map(xy),
    pads:prepared.pads,seams,stats,metrics:exterior(sc),reachable:sc.cells.length,protected:Object.values(opts.zones).length}
  return {spec,text,report,sha256:manifest.sha256,manifest,fields}
}
