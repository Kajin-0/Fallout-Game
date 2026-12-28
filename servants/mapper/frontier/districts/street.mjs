// Authoring only. Freeze the result into ordinary, independently editable
// project records. Street endpoints resolve once, never when playing.
import * as W from '../../world.mjs'
import * as X from '../../project.mjs'
import * as B from '../../construction.mjs'
import {ward,device,shop} from '../settlement.mjs'
import {plot,talk,leave,light,flat,look,link,hash,mix} from '../author.mjs'
import {building} from './blocks.mjs'

const surfaces={
  gravel:['loam','grit','grit','tread','crack','loam'],
  ash:['dark-loess','scree','grit','crack','grit','cement'],
  ore:['dark-loess','sand','scree','narrow-tram-channel','grit','plates'],
  pasture:['loam','grit','grit','tread','crack','loam'],
  street:['crack','loam','grit','tread','grit','dusty-boardwalk'],
  apron:['cement','plates','plates','steel-line','plates','alloy'],
  public:['cement','pavers','paved-walk','paved-walk','pavers','pink-marble'],
  garden:['loam','wild-lawn','pavers','paved-walk','pavers','cement'],
  sub:['scree','grit','tread','plates','steel-line','alloy']
}
export function street(root,reg,site,id,title,settings={}){
  const {level=0,w=3408,h=1952,surface='gravel',main=12,cross=4,half=1,avenue=1,via='both',spur='both',inside=level<0}=settings
  const b=site==='city'?plot(reg,id,title,w,h,level):ward(root,reg,site,id,title,w,h,level)
  const m=b.m
  if(site==='city')root.maps.push(m)
  m.indoor=inside
  m.lighting=true
  const [dirt,patch,lane,track,edge,path]=surfaces[surface],rng=mix(hash(id))
  b.paint((u,v)=>{
    const d=Math.abs(v-main),a=Math.abs(u-cross)
    const ok=via==='both'||via==='west'&&u<=cross||via==='east'&&u>=cross
    const cut=spur==='both'||spur==='north'&&v<=main||spur==='south'&&v>=main
    if(d<=half&&ok)return d===0?(track==='tread'&&rng()<.56?lane:track):lane
    if(a<=avenue&&cut)return a===0?lane:edge
    if((d===half+1&&ok)||(a===avenue+1&&cut))return path
    const pool=surface==='garden'||rng()<.068
    return pool?patch:dirt
  })
  function block(key,name,u,v,skin={}){
    const plan=building(reg,name,skin)
    let buildingSet
    try{buildingSet=B.instance(m,reg,plan,b.point(u,v),{id:key})}
    catch(e){throw Error(id+'/'+key+' · '+e.message)}
    for(const o of buildingSet.objects)b.sites.set(o.id,o)
    const source=buildingSet.objects.find(o=>/-(stove|gear|hob|light|doser|cold|key|counter|plant|oven|desk|panel|radio|pilot|screen|machine|lamp|stretcher|press|case|jars|meal|speaker|drive|control|music|stock|fire|maps|oven|food|burner|monitor|vat|spare|wind|lectern)$/.test(o.id))
    if(source)Object.assign(source,light(.43,181))
    return buildingSet.objects
  }
  function get(id){
    const o=b.sites.get(id)
    if(!o)throw Error(m.id+' missing fixture '+id)
    return o
  }
  // Label an existing prop, retaining its registered footprint and height.
  const story=(id,label,line,attrs)=>Object.assign(get(id),look(label,line),attrs)
  function operate(id,label,line,note,after,extra={}){
    const o=get(id),key=m.id+'-'+id
    const apply={once:key,set:{[key]:true},minutes:1,note}
    Object.assign(o,device(label,line,apply),extra)
    if(after){
      const [part,dx,dy,attrs]=after
      b.put(id+'-result',part,o.x+dx,o.y+dy,{...flat,effectFlag:key,...o.group&&{group:o.group},...attrs})
    }
    return o
  }
  // Interior and exterior placements both use the same terrain and AI grid.
  function local(key,name,role,skin,u,v,line,goods,extra={}){
    const person=m.id+'-'+key,props={...extra}
    if(goods)return b.resident(person,name,role,skin,u,v,line,{...props,...shop(...goods)})
    return b.at(person,name,role,skin,u,v,talk(root,person,line,[leave()]),props)
  }
  function finish(u=cross+.4,v=main+.35){
    b.spawn(u,v)
    return b
  }
  const lamp=(key,u,v,proto='bent-lantern')=>b.on(key,proto,u,v,{...light(.75,230),foot:[20,12]})
  return Object.assign(b,{block,get,story,operate,local,finish,lamp})
}

// Lanes are specified on the rhombic terrain grid. Marks near the edge
// avoid existing posts, triggers and occupants. Do not resolve across
// walls by taking a free cell from a different room.
export function roads(root,reg){
  const cache=new Map()
  function post(from,to,coord,caption,exitId){
    const m=X.page(root,from)
    if(!m)throw Error('Missing lane '+from)
    if(!cache.has(m))cache.set(m,W.compile(m,reg))
    const s=cache.get(m)
    const [u,v,bearing]=coord
    const pt=W.project(m,u,v)
    const posts=[...(m.actors||[]),...m.exits.map(e=>W.hex(m,...e.cell)),...m.triggers?.map(t=>W.hex(m,...t.cell))||[],s.start].filter(Boolean)
    const room=s.roofCells.get(W.address(m,pt))
    let best,rating=Infinity
    for(const c of s.cells){
      if(c.x<100||c.x>m.width-96||c.y<190||c.y>m.height-84||room!==s.roofCells.get(W.address(m,c)))continue
      const dist=Math.hypot(c.x-pt.x,(c.y-pt.y)*1.65)
      if(dist>=rating||posts.some(p=>Math.hypot(p.x-c.x,(p.y-c.y)*1.65)<144))continue
      const shade=s.groundObjects.some(e=>e.solid&&e.anchor.y>=c.y&&e.anchor.y<c.y+142&&Math.abs(e.anchor.x-c.x)<65)
      const score=dist+(shade?156:0)
      if(score<rating){best=c;rating=score}
    }
    X.ensure(best&&rating<505,from+' to '+to+' needs an approach near '+coord)
    return {map:from,id:exitId||'to-'+to,label:caption||X.page(root,to).title,cell:[best.col,best.row],bearing}
  }
  return (a,p,b,q,cost=3,opts={})=>link(root,
    post(a,b,p,opts.out,opts.leave),post(b,a,q,opts.back,opts.enter),cost)
}
export const west=[-9,12.4,2.89],east=[20,12.4,-.24],north=[4.4,1,-2.16],south=[4.4,25.5,.68]
