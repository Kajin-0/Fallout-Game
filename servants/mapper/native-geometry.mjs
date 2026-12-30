// Apply the FRM-to-world conversion once, after resolving old brush
// contacts. Never multiply native ink by an inherited collision scale.
import {views} from './native-views.mjs'
import {kitX,kitY} from './survey/grid.mjs'

const same=(a,b)=>a===b||!!(a&&b&&a.length===b.length&&a.every((v,i)=>v===b[i]))
const prints=new Map()
for(const [id,source,view,hash,pixels,contact,subject,origin,unit,pin,parts,loose,rows,pivot] of views){
  const extent=pixels.map(n=>n*unit)
  const seats=new Map(rows.map(([key,scale,offset,x,y])=>[key,{scale,offset,x,y}]))
  prints.set(id,{source,view,hash,pixels,contact,subject,origin,unit,pin,parts,loose,
    pivot,seats,w:extent[0]*2*kitX,h:extent[1]*2*kitY})
}

export function nativeView(p){
  const f=prints.get(p.id)
  if(f&&p.rgbaSHA256===f.hash&&p.orientation===f.view&&same(p.pixels,f.pixels)&&
     same(p.pivot,f.contact)&&!p.fitIssue&&!p.loop&&!p.opened&&!p.calibration?.original)return f
}

export function nativeSeat(p,o,map){
  if(p.layer!=='props'||o.pivot||o.worldFrame||o.scaleFromFrame||o.door||o.onRoof)return
  const f=nativeView(p)
  if(!f)return
  const seat=f.seats.get(map?.id+'/'+o.id)
  if(seat){
    if((o.scale??1)!==seat.scale||!same(o.offset??null,seat.offset))return
    return {frame:f,x:seat.x,y:seat.y}
  }
  // New individual placements opt in. Old mounts and fitted runs
  // never inherit an approval from an unrelated placement of this ID.
  if(f.loose&&o.designPrint&&!o.offset&&!o.support&&(o.scale??1)===1)
    return {frame:f,x:0,y:0}
}
