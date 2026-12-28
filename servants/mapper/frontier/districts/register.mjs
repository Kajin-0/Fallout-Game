// Compilation runs in the editor/parent. The Servants iframe keeps its own
// untouched script definitions, conditions and instance history. A draft
// carries references and placements, never executable code.
import '../../../data/zones.js'
import '../../../data/details.js'
import * as W from '../../world.mjs'
import {ensure} from '../../project.mjs'
import {skins} from '../../content.mjs'
import {light,flat,low,repeat} from '../author.mjs'
import {posts} from '../apron.mjs'
import {street} from './street.mjs'

export const model=()=>globalThis.SERVANTS_ZONES
const slug=s=>s.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())
export const byName=(root,key)=>root.maps.find(m=>m.district===key)
export function square(root,reg,id,district,title,settings={}){
  const z=model()[district]
  const {level=0,interior=false,w=z?.width||2752,h=z?.height||1616}=settings
  const b=street(root,reg,'city',id,title,{...settings,w,h,level,inside:interior})
  if(z){
    b.m.hexY=z.gridYStart
  }
  Object.assign(b.m,{district,indoor:interior,lighting:true})
  return b
}
export function survey(b,reg){
  const m=b.m,z=model()[m.district]
  const section=(id,x,y,axis,items,attrs={})=>b.wall(id,...W.unproject(m,{x,y}),axis,items,attrs).parts
  const mass=(id,x,y,wall,n,ret,k,fields={})=>{
    const front=section(id+'-long',x,y,'u',repeat(wall,n),fields)
    const end=front.at(-1),span=reg.get(wall).span
    return section(id+'-return',end.x+96*span,end.y-24*span,'v',repeat(ret,k),fields)
  }
  // A prop may bear a script OR a tiny examination target. An authored
  // surface can be bound by ID to an existing post, room fitting or wall.
  function tag(kind,id,description){
    let o
    if(Array.isArray(description)){
      const [proto,x,y,fields]=description
      o=b.put((kind==='detail'?'see-':'at-')+slug(id),proto,x,y,{...flat,...fields})
      if(fields?.foot||fields?.solid)Object.assign(o,{solid:true,sight:!!fields.sight})
    }else o=m.objects.find(o=>o.id===description)
    ensure(o&&!o[kind],m.id+' bad '+kind+' host for '+id)
    o[kind]=id
    return o
  }
  function marks(details,fixtures={}){
    const list=globalThis.DistrictDetails.places.get(z.id)
    ensure(list.length===Object.keys(details).length,'Check detail count in '+z.id)
    for(const t of list)tag('detail',t.detail,details[t.detail])
    const work=z.zoneProps||z.targets||z.fittings||{}
    for(const id of Object.keys(work))tag('counter',id,fixtures[id])
  }
  const set=items=>items.map(o=>b.put(...o))
  const run=(id,x,y,axis,piece,n)=>section(id,x,y,axis,repeat(piece,n))
  const glow=(scale=.8)=>({scale,...light(.62,161)})
  const side=(w=48,h=26)=>({...low,foot:[w,h]})
  return Object.assign(b,{section,mass,tag,marks,set,run,glow,side})
}
export const approximate=(m,c)=>W.hexAt(m,Array.isArray(c)?{x:c[0],y:c[1]}:c)
const nearest=(cells,p,used,filter)=>{
  let best,cost=Infinity
  for(const c of cells){
    if(used?.has(c)||filter&&!filter(c))continue
    const d=(c.x-p.x)**2+((c.y-p.y)*1.55)**2
    if(d<cost){best=c;cost=d}
  }
  return best
}
export const pair=c=>[c.col,c.row]
export const pt=([x,y])=>({x,y})
export function stations(m,reg,moved={}){
  const z=model()[m.district],s=W.compile(m,reg)
  const home=nearest(s.allCells,pt(z.start),null,c=>c.near.length>=3)
  if(!s.start||s.cells.length<s.allCells.length*.7||!['outerCourtyard','processingGate'].includes(z.id))m.spawn=pair(home)
  const g=W.compile(m,reg),used=new Set([g.start,...m.exits.map(e=>g.at(W.hex(m,...e.cell)))])
  for(const t of [...Object.values(z.zoneProps||{}),...(z.exits||[])]){
    if(t.anchor)used.add(g.at(pt(t.anchor)))
    if(t.to)used.add(g.at(t))
  }
  // All original actors (including conditional and ambient actors) have
  // independent posts. Their actual inventory and legal name stay in Act I.
  for(const a of z.zoneActors||[]){
    const source={...a,...z.id==='outerCourtyard'&&posts[a.id]}
    const spot=moved[a.id]?pt(moved[a.id]):source
    const roof=g.roofCells.get(W.address(m,spot))
    const best=nearest(g.cells,spot,used,c=>c.near.length>=2&&g.roofCells.get(W.address(m,c))===roof)
      ||nearest(g.cells,spot,used,c=>c.near.length>=2)
    ensure(best,m.id+' has no public post for '+a.id)
    used.add(best)
    const record={id:'post-'+slug(a.id),script:a.id,name:a.name.replaceAll('&','and').slice(0,56),
      dir:a.dir??2,scale:Math.max(.5,Math.min(1.4,a.scale||.9)),x:best.x,y:best.y,
      ...skins.includes(a.skin)?{skin:a.skin}:{uniform:a.skin}}
    if(a.appearance)record.appearance=a.appearance
    if(source.patrol){
      const stops=source.patrol.map(v=>nearest(g.cells,pt(v),null,c=>g.roofCells.get(W.address(m,c))===roof&&c.near.length>=2))
      record.patrol=[...new Set([best,...stops.filter(Boolean)])].map(pair)
    }
    m.actors.push(record)
  }
  return g
}

export function pin(root,reg){
  const grids=new Map()
  function endpoint(from,to,old,exit,caption){
    const m=byName(root,from),so=byName(root,to)
    if(!grids.has(m))grids.set(m,W.compile(m,reg))
    const s=grids.get(m)
    const arrival=Array.isArray(old)?pt(old):s.ids.get(m.objects.find(o=>o.counter===old)?.id)?.anchor
    ensure(arrival,'Missing crossing point on '+from+' to '+to)
    const used=new Set([s.start,...m.actors.map(a=>s.at(a)),...m.exits.map(e=>s.at(W.hex(m,...e.cell)))])
    const c=nearest(s.cells,arrival,used,c=>c.near.length>1)
    ensure(c&&Math.hypot(c.x-arrival.x,c.y-arrival.y)<186,'Clear the crossing in '+from+' to '+to)
    const link={map:m.id,id:'to-'+so.id,label:caption||so.title,cell:pair(c)}
    if(exit)link.id=exit
    return link
  }
  return endpoint
}
