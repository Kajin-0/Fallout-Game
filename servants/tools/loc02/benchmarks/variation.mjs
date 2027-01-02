import assert from 'node:assert/strict'
import {sha} from '../inputs.mjs'

// Physical organization is distinct from connectivity. Preserve function,
// never order, generated keys, artwork or wall finish. Use exact native
// coordinates (twice the parcel centers so even-sized lots stay exact).
const sorted=list=>list.map(JSON.stringify).sort()
export function planar(points){
  assert(points.length,'No material geometry')
  const frames=[]
  for(const swap of [true,false])for(const a of [-1,1])for(const b of [-1,1]){
    const p=points.map(([x,y,kind])=>[a*(swap?y:x),b*(swap?x:y),kind])
    const ox=Math.min(...p.map(q=>q[0])),oy=Math.min(...p.map(q=>q[1]))
    frames.push(JSON.stringify(sorted(p.map(([x,y,k])=>[x-ox,y-oy,k]))))
  }
  return sha(frames.sort()[0])
}
export function rooms(unit){
  const {program,rows}=unit.d
  const cells=rows.flatMap((r,y)=>r.flatMap((role,x)=>role==='street'||role==='court'?[]:[[x,y,0]]))
  const links=unit.links.map(g=>[g.access,...[g.from,g.to].sort()])
  return {program,area:cells.length,outline:planar(cells),routes:sha([program,sorted(links)])}
}

function surface(d){
  const kind=f=>f.berths?'dormitory':f.form.type
  const compound=d.yard?.works?.compound
  const plots=compound?[...d.front,compound.plot]:d.front
  const ruins=(d.breaches||[]).filter(r=>r.plot).map(r=>r.plot)
  const sites=planar([...plots,...ruins].map(f=>{
    const [l,t,r,b]=f.rect
    return [l+r,t+b,kind(f)]
  }))
  // Classify real access spurs, not compass headings. A side lane serves
  // more than one door when the two sites share a return street. Main
  // approaches can also share an arm. Ignore shifts along the same wall.
  const arms=new Map()
  for(const p of d.front){
    const axis=p.form.side==='left'?1:0
    const key=p.local?'outside-'+axis:axis+'/'+Math.sign(p.lane[axis]-d.center[axis])
    assert(d.lines.some(s=>s.id==='path-'+p.id),'No approach for '+p.id)
    if(!arms.has(key))arms.set(key,[])
    arms.get(key).push([kind(p),!!p.local,!!p.service])
  }
  const access=sorted([...arms.values()].map(a=>sorted(a)))
  if(compound)access.push(JSON.stringify(['secured',compound.unit.d.program]))
  const interiors=(compound?[...d.units,compound.unit]:d.units).map(rooms)
  return {sites,access:sha(access),interiors}
}
function gallery(g){
  const places=Object.values(g.rooms)
  const roles=new Map(places.map(r=>[r.id,r.purpose]))
  const graph=places.map(r=>[r.purpose,r.links.map(id=>roles.get(id)).sort()])
  // A loop with a different spur has meaning even if two stations
  // share a workplace type. Record each corridor's endpoint signatures.
  const h=new Map(places.map((r,i)=>[r.id,graph[i]]))
  const pairs=g.strokes.map(e=>sorted([h.get(e.from),h.get(e.to)]))
  return {sites:planar(places.map(r=>[...r.center,r.purpose])),routes:sha([sorted(graph),sorted(pairs)])}
}
export function variation(manifest){
  const districts=(manifest.districts||[]).map(surface)
  const levels=(manifest.below||[]).filter(d=>d.strokes&&d.rooms).map(gallery)
  assert(districts.length+levels.length>0)
  const blocks=sorted(districts.map(w=>w.sites)),works=levels.map(l=>l.sites)
  const traffic=sorted(districts.map(w=>w.access))
  const outlines=sorted(districts.flatMap(d=>d.interiors).map(r=>r.outline))
  const indoors=sorted(districts.map(d=>sorted(d.interiors.map(r=>r.routes))))
  const tunnels=levels.map(g=>g.routes)
  return {parcels:sha([blocks,works]),rooms:sha([indoors,tunnels]),streets:sha(traffic),outlines:sha(outlines),
    choices:sha([traffic,indoors,tunnels]),layouts:districts.flatMap(d=>d.interiors)}
}
export function variety(rows){
  const valid=rows.map(x=>x.variation)
  const tally=key=>new Set(valid.map(x=>x[key])).size
  const counts=Object.fromEntries(['parcels','outlines','rooms','streets','choices'].map(k=>[k,tally(k)]))
  const seen=new Map(),duplicates=[]
  for(const [i,v] of valid.entries()){
    const key=v.parcels+v.choices
    if(seen.has(key))duplicates.push({seed:rows[i].seed,prior:seen.get(key)})
    else seen.set(key,rows[i].seed)
  }
  return {draws:valid.length,...counts,duplicates}
}
