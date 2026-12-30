// The compact drafting lattice and the survey have different floor spans.
// Change elevation about each sloping baseline. Both ends of a wall, every
// lintel and every point on the sill must remain on the original ground.
import {installation,install} from './installation.mjs'
import {ridge} from './survey/grid.mjs'
export const draftRise=194
const courses=new WeakMap()
const flat={rise:draftRise,rooms:new Set(),warnings:[]}
const mount=new Set(['backlit-window','backlit-window-side','cabin-shutter','arch-vent',
  'clinic-sign','carpenter-board','workshop-sidelights','wall-light','glass-light','blue-light','oil-light'])
const wallHeight=p=>p.height-Math.abs((p.axis==='u'?-24:48)*p.span)
const room=o=>o.group||'bay'

export function structure(map,reg,refresh=false){
  if(!map?.objects||map.survey)return flat
  const old=courses.get(map.objects)
  if(!refresh&&old&&old.reg===reg&&old.length===map.objects.length)return old
  const lids=new Map(),walls=[],sides=new Map(),rooms=new Set(),warnings=[]
  const warn=(o,text)=>warnings.push({id:o.id,code:'SHELL_PIN',text,physical:false})
  for(const o of map.objects){
    const p=reg.get(o.proto)
    if(p?.layer==='roof')lids.set(room(o),o)
    if(p?.layer==='walls')walls.push(o)
  }
  // Roof brushes and light masks share one elevation per document. On a
  // mixed or edited socket keep the entire old plane, including mounts.
  for(const o of walls){
    const p=reg.get(o.proto),id=room(o)
    if(!lids.has(id)||p.survey||wallHeight(p)<150)continue
    const leaf=o.door?.leaf&&reg.get(o.door.leaf)
    if(![194,175,168,162].includes(wallHeight(p))||o.pivot||o.offset||
       o.scale!=null&&o.scale!==1||o.door?.leaf&&(!leaf||leaf.axis!==p.axis||wallHeight(leaf)!==194)){
      warn(o,'Check wall span, jamb and leaf at the original pin. Retaining the drafting elevation.')
      continue
    }
    if(!sides.has(id))sides.set(id,new Set())
    sides.get(id).add(p.axis)
    if(wallHeight(p)===draftRise)rooms.add(id)
  }
  for(const [id,o] of lids){
    if(!rooms.has(id)||sides.get(id)?.size!==2||reg.get(o.proto)?.survey||o.nativePrint||o.pivot||o.offset||(o.scale??1)!==1)
      warn(o,'Check the roof pin, both wall axes and a full-height support. Retaining the drafting elevation.')
  }
  const result={reg,length:map.objects.length,rooms,warnings,rise:rooms.size&&!warnings.length?ridge:draftRise}
  result.places=installation(map.objects,reg,warnings)
  courses.set(map.objects,result)
  return result
}

export const ceiling=map=>map?.survey?ridge:courses.get(map?.objects)?.rise||draftRise

// y' = baseline(x) + k * (y - baseline(x)). Rect is the useful wall
// envelope. Keep the unprojected canvas for draw, clipping and inverse hit.
export function raise(e,map,reg,parent){
  const plan=structure(map,reg)
  install(e,plan.places)
  if(plan.rise===draftRise||!plan.rooms.has(parent?.group||e.group))return e
  const {o,p,rect}=e,k=plan.rise/draftRise
  if(!e.dx){
    if(o.offset&&!o.support&&!o.onRoof&&mount.has(p.id)&&o.offset[1]<0)
      rect.y+=o.offset[1]*(k-1)
    return e
  }
  const h=wallHeight(p)
  if(h<150)return e
  const b=(1-k)*e.dy/e.dx
  const c=(1-k)*o.y-b*o.x
  e.course={b,k,c,rect:{...rect},height:h*k}
  rect.y-=h*(k-1)
  rect.h+=h*(k-1)
  return e
}
export function plane(g,e){
  const a=e.course
  if(a)g.transform(1,a.b,0,a.k,0,a.c)
}
export function materialY(e,x,y){
  const a=e.course
  return a?(y-a.b*x-a.c)/a.k:y
}
