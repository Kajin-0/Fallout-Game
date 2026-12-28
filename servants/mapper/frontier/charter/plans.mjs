// Authoring helpers only. Geometry, lights, appearances, conditions,
// clickable furniture and reciprocal exits serialize into the project.
import {cut,street} from '../districts/street.mjs'
import {flat,low,narrow,light,look,repeat,talk,leave,use} from '../author.mjs'
import {ensure,page} from '../../project.mjs'
import * as W from '../../world.mjs'

export const shade={...narrow,foot:[25,12]}
export const desk={...low,foot:[51,18],slope:-.25}
export const upright={foot:[37,19]}
export const bulk={foot:[104,39],slope:-.25}
export const bar={foot:[64,23],slope:.65}
export const bulb=(strength=.75)=>({...shade,...light(strength,210)})
export const stages={
  works:['tin','rust','cement','plates','grating-supports'],
  clean:['sockets-u','sockets','alloy','tiled','steel-line'],
  suite:['boards','boards-end','staggered-pine-boards','boards-floor','dark-wood'],
  arcade:['shutter','shutter-v','red-tiles','mortar','wine-damask'],
  marble:['stonework','cast-end','pink-marble','travertine-vein','pavers'],
  cellar:['common-brick-u','common-brick','rough-tiles','cement','terracotta'],
  adit:['long-basalt-ledge','timberless-seam','scree','pitted-marl','cinders']
}

// Large interiors have a permeable front for the camera only. The floor
// boundary is the hard stop. Cutouts and walls break the actual route.
export function interior(root,reg,site,id,title,material,level,plan,shape){
  const [u,v,w,d]=plan
  const b=street(root,reg,site,id,title,{field:true,inside:true,level,w:2480,h:1540,main:9,surface:material==='adit'?'sub':'apron'})
  const [back,side,a,z,c]=stages[material]
  const along=(proto,size)=>repeat(proto,Math.floor(size/reg.get(proto).span+.001))
  cut(b,shape||[[u,v],[u+w,v],[u+w,v+d],[u,v+d]])
  b.paint((x,y)=>x===u+1||y===v+d-2?c:x===u+w-1||y===v||material==='adit'&&(x+2*y)%5===1?z:a)
  b.wall('end',u,v,'u',along(back,w))
  b.wall('side',u,v,'v',along(side,d))
  b.wall('return',u+w,v,'v',along(side,d))
  return b
}

export function lines(root,id,summary){
  talk(root,id,summary,[leave()])
  root.dialogues[id].charter=true
  return id
}
export const part=(root,b,id,label,read,event,verb='Use')=>{
  const o=b.get(id)
  ensure(!o.door&&!o.onRoof&&!o.container&&!o.action,'Occupied prop '+b.m.id+' / '+id)
  Object.assign(o,use(label,read,lines(root,event,read),verb))
  return o
}
export function person(root,b,id,name,trade,look,u,v,description,options={}){
  return b.at(id,name,trade,look,u,v,lines(root,id,description),{examine:description,...options})
}
export function readouts(b,rows){
  for(const [id,title,line] of rows)b.story(id,title,line)
}
export function rail(b,key,x,y,n,type='tied-track'){
  for(let i=0;i<n;i++)b.on(key+'-'+i,type,x+i,y,{...flat,depth:-26})
}
export function lightSwitch(b,id,title,hint,response,proto,dx=23,dy=8,fields={}){
  b.operate(id,title,hint,response,[proto,dx,dy,fields])
}
// Add a contact to a retained page without shifting any authored cell.
// Use the room containing the marker. Keep saved entrances unoccupied.
export function retained(root,reg,id){
  const m=page(root,id)
  const get=key=>{
    const part=m.objects.find(o=>o.id===key)
    ensure(part,'No '+key+' on '+id)
    return part
  }
  let world
  function on(key,proto,u,v,fields={}){
    const {x,y}=W.project(m,u,v)
    ensure(!m.objects.some(o=>o.id===key)&&reg.get(proto),'Unexpected fixture '+key+' on '+id)
    ensure(fields.solid===false&&fields.sight===false,'Floor changes need a migration')
    const o={id:key,proto,x:Math.round(x),y:Math.round(y),...fields}
    m.objects.push(o)
    return o
  }
  function at(who,name,role,skin,u,v,dialogue,options={}){
    world??=W.compile(m,reg)
    const point=W.project(m,u,v)
    const room=p=>world.roofCells.get(W.address(m,p))
    const taken=[...m.actors,...m.exits.map(e=>W.hex(m,...e.cell)),world.start,...m.triggers.map(t=>W.hex(m,...t.cell))]
    const d=(p,q=point)=>Math.hypot(p.x-q.x,1.61*(p.y-q.y))
    const candidates=world.cells.filter(p=>room(p)===room(point)&&d(p)<180&&taken.every(q=>d(p,q)>60))
    const best=candidates.sort((a,b)=>d(a)-d(b))[0]
    ensure(best,'No free place for '+who+' in '+id)
    const scale=['Vest','Skirt','PrimitiveFemale','Vault13Female'].includes(skin)?.91:.96
    const a={id:who,name,role,skin,x:best.x,y:best.y,dir:3,ai:'idle',scale,faction:m.site,hp:28,dialogue,...options}
    m.actors.push(a)
    return a
  }
  const story=(key,title,line,fields={})=>Object.assign(get(key),look(title,line),fields)
  return {get,m,at,story,on}
}
export function restrict(exit,when,denied){
  Object.assign(exit,{when,denied})
  return exit
}

// Small interiors share survey conventions, not a generated floor plan.
// Hall, partitions, sources of light, work positions and ends of each
// passage are authored in the same coordinates as the surface buildings.
export function quarter(root,reg,site,link){
  function hall(id,title,skin,level,rectangle=[-2,5,13,8],outline){
    return tools(interior(root,reg,site,id,title,skin,level,rectangle,outline))
  }
  function lane(id,title,district){
    return tools(street(root,reg,site,id,title,{...district,field:true}))
  }
  function tools(b){
    b.talk=(...args)=>person(root,b,...args)
    b.task=(key,label,exam,verb,event=b.m.id+'-'+key)=>part(root,b,key,label,exam,event,verb)
    b.furnish=(rows)=>rows.forEach(([id,p,x,y,attrs,label,exam,verb,event])=>{
      b.on(id,p,x,y,attrs)
      if(verb)b.task(id,label,exam,verb,event)
      else if(label)b.story(id,label,exam)
    })
    return b
  }
  function way(a,from,b,to,minutes=2,options={}){
    const [out,back]=link(a,from,b,to,minutes,options)
    if(options.require)restrict(out,...options.require)
    if(options.returning)restrict(back,...options.returning)
    return [out,back]
  }
  return {lane,hall,way,amend:id=>tools(retained(root,reg,id))}
}
export const left=[-.81,9,2.86],right=[9.94,9,-.27],top=[4.15,6,-2.12],foot=[4.85,12,.65]
