import {describe} from './world.mjs'
import {placement} from './piece-use.mjs'

// Signed separating-axis margin for convex floor prints, in authored units.
// A positive result proves separation. Never compare sprite rectangles here.
export function pinMargin(a,b){
  let gap=-Infinity
  for(const poly of [a,b]){
    for(let i=0;i<poly.length;i++){
      const p=poly[i],q=poly[(i+1)%poly.length]
      const x=q.y-p.y,y=p.x-q.x,n=Math.hypot(x,y)
      if(!n)continue
      const dot=v=>((v.x-p.x)*x+(v.y-p.y)*y)/n
      const u=a.map(dot),v=b.map(dot)
      gap=Math.max(gap,Math.min(...u)-Math.max(...v),Math.min(...v)-Math.max(...u))
    }
  }
  return gap
}

const cabinets=new Set(['green-locker','locker-with-steel-door','age-worn-locker','locker','stores-of-linens','school-linen-shelves'])
const roofErrors=new Set(['vent-stack','duct','reading-desk','clean-desk','heater-grate','ceramic-chimney','tar-vent'])
const backing=new Set(['bound-storage-tank','grey-cage','cistern'])
const sockets=new Set(['clean-desk','reading-desk','duct'])
const machineParts=new Set(['feed-bank','signal-stack'])
const mates=new Set(['feed-bank','signal-stack','feed-pipe','pipes','bound-storage-tank','rotary-pump'])
export const panels=new Set(['paired-pressure-gauges','pressure-dial-side','clinic-sign','workshop-sidelights','carpenter-board'])

function range(x,y,w){
  // Project onto the actual run, including the editor's variable span.
  const u=x-w.o.x,v=y-w.o.y
  const t=Math.min(1,Math.max(0,(u*w.dx+v*w.dy)/(w.dx*w.dx+w.dy*w.dy)))
  return Math.hypot(u-t*w.dx,v-t*w.dy)
}

// Called when inspecting or checking a native page. Reference prints have
// their own axes, pins and overlay rules. Leave them to the survey checks.
export function integrityNotes(map,reg){
  if(map.survey)return []
  const notes=[],walls=[],props=[]
  for(const o of map.objects){
    const p=reg.get(o.proto)
    if(!p||p.survey)continue
    if(p.layer==='walls')walls.push(describe(o,reg,map))
    if(p.layer==='props')props.push(o)
  }
  for(const o of props){
    const k=o.proto
    const note=(code,text,physical=false)=>notes.push({id:o.id,code,text,physical})
    if(o.onRoof&&roofErrors.has(k)){
      note('ROOF_ROLE','Check source use. This fitting has no verified roof mount. Remove it or document the alternate use.')
      continue
    }
    if(o.onRoof)continue
    const near=(p,d)=>p!==o&&!p.onRoof&&Math.hypot(o.x-p.x,o.y-p.y)<=d
    if(cabinets.has(k)){
      const a=describe(o,reg,map)
      for(const w of walls){
        if(!a.solid||!w.solid||range(o.x,o.y,w)>Math.hypot(...a.foot)+12)continue
        if(w.shapes.some(s=>a.shapes.some(q=>pinMargin(q,s)<-1))){
          note('WALL_PRINT','Cabinet footprint crosses '+w.o.id+'. Shorten the return or move the cabinet and recheck the front.',true)
          break
        }
      }
    }
    if(sockets.has(k)&&!o.bundle)note('DOCK_ROLE','Robot receptacle. Verify the docking recess or choose a desk from the office shelf.')
    if(machineParts.has(k)&&!props.some(p=>mates.has(p.proto)&&near(p,150)))
      note('MISSING_MATE','Check both connections. No nearby machine body or pipe run was found.')
    if(k==='crt'||panels.has(k)){
      const x=o.x+(o.offset?.[0]||0)
      if(!walls.some(w=>range(x,o.y,w)<=90)&&!(k==='crt'&&props.some(p=>backing.has(p.proto)&&near(p,125))))
        note('NO_BACKING','Check the wall contact and working side. The drawing has no nearby wall or verified support.')
    }
    if(k==='crt'){
      const e=describe(o,reg,map),[,,w,h]=placement.crt
      if(Math.max(Math.abs(e.rect.w/w-1),Math.abs(e.rect.h/h-1))>.15)
        note('FRAME_SCALE','Drawn '+Math.round(e.rect.w)+' × '+Math.round(e.rect.h)+' against '+w+' × '+h+' in the native grid. Check actor height and padding before resizing.')
      const other=props.find(p=>p.proto==='console-back'&&near(p,50))
      if(other)note('DOUBLE_CONSOLE','Second console '+other.id+' beneath the keyboard. Check the desk and the active target.')
    }
  }
  return notes
}
