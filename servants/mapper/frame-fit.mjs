// Default placement uses the original floor pin. Paint may extend beyond
// the source canvas. Neither its pixels nor this transform define collision.
const tuple=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite)
export function sourcePin([w,h],[x,y]){return [Math.floor(w/2)-x,h-1-y]}

export function paintFit(size,pin,align,pixels){
  const [w,h]=size,[u,v]=pin,[left,top,width,height]=align
  const [pw,ph]=pixels
  // Cover only the measured paint extent, preserving bitmap aspect.
  const unit=Math.min(w*width/pw,h*height/ph)
  const dx=w*(left+width/2)-pw*unit/2,dy=h*(top+height/2)-ph*unit/2
  return {width:pw*unit,height:ph*unit,pivot:[(u-dx)/(pw*unit),(v-dy)/(ph*unit)]}
}
// For complete static silhouettes whose original sheet crop contains extra
// margin, fit visible centres and balance both axes with a single pixel unit.
// Never use this for an animation, an incomplete subject or a structural join.
function silhouette(r,pin){
  const [l,t,x,y]=r.visible,[a,b,c,d]=r.bounds,[w,h]=r.pixels
  const [sx,sy]=r.native.map((v,i)=>v/r.size[i])
  const unit=2/((c-a)/((x-l)*sx)+(d-b)/((y-t)*sy))
  const u=(pin[0]-(l+x)*sx/2)/unit+(a+c)/2
  const v=(pin[1]-(t+y)*sy/2)/unit+(b+d)/2
  return {width:w*unit,height:h*unit,pivot:[u/w,v/h]}
}
function bounds(b,size){
  return tuple(b,4)&&[0,1].every(i=>b[i]>=0&&b[i+2]>b[i]&&b[i+2]<=size[i])
}

export function mapPixel(point,rect,pixels,inverse=false){
  return [rect.w,rect.h].map((span,i)=>{
    const start=i?rect.y:rect.x
    return inverse?(point[i]-start)*pixels[i]/span:start+point[i]*span/pixels[i]
  })
}

export function registered(p,original=false){
  const r=p.frameFit
  if(!r||p.survey||p.layer!=='props'||p.loop)return p
  const stale=()=>({...p,calibration:null,fitIssue:'STALE_REFERENCE'})
  if(p.calibration?.original&&original&&r.ink===p.art&&r.inkHash===p.rgbaSHA256)return p
  if(r.version!==1||r.id!==p.id||r.paint!==p.rgbaSHA256||r.image!==p.art||
     r.variant!==(p.orientation??null)||!tuple(r.pixels,2)||!r.pixels.every((n,i)=>n>0&&n===p.pixels[i])||
     !tuple(r.size,2)||!tuple(r.pin,2)||!tuple(r.align,4)||!r.size.every(n=>n>0)||
     r.align[2]<=0||r.align[3]<=0||!tuple(r.offset,2)||!tuple(r.native,2)||
     !tuple(r.catalogPivot,2)||r.optical&&(!bounds(r.visible,r.size)||!bounds(r.bounds,r.pixels))||
     r.turn!==0||r.frame!==0||!sourcePin(r.size,r.offset).every((n,i)=>n===r.pin[i]))return stale()
  const [w,h]=r.native
  if(w<=0||h<=0)return stale()
  // Some authored objects were placed at a socket on the image itself
  // (a lamp bracket or a trench centre), not the survey's remote hex.
  // Locate that contact in the *source* once for both display modes.
  const contact=r.mount?.contact??r.pin
  if(r.mount&&(!r.mount.reason||!tuple(contact,2)||contact.some((n,i)=>n<0||n>r.size[i])))return stale()
  const pin=contact.map((n,i)=>n*r.native[i]/r.size[i])
  const calibration={...(r.optical?silhouette(r,pin):paintFit(r.native,pin,r.align,p.pixels)),pin,original:false}
  if(r.seats){
    if(!Array.isArray(r.seats))return stale()
    calibration.seats=new Map()
    for(const t of r.seats){
      if(!t?.id||!t.reason||!Number.isFinite(t.x)||!Number.isFinite(t.y))return stale()
      if(!calibration.seats.has(t.id))calibration.seats.set(t.id,[])
      calibration.seats.get(t.id).push(t)
    }
  }
  if(r.control)return {...p,calibration}
  if(original){
    calibration.original=true
    Object.assign(calibration,{width:w,height:h,pivot:contact.map((n,i)=>n/r.size[i])})
    return {...p,calibration,art:r.ink,thumb:r.ink,pixels:r.size,rgbaSHA256:r.inkHash}
  }
  return {...p,calibration}
}

export function exception(p,o){
  if(!p.calibration)return p.fitIssue
  if(p.frameFit.control)return p.frameFit.control
  if((o.pivot&&!o.scaleFromFrame)||p.pivot.some((n,i)=>n!==p.frameFit.catalogPivot[i]))return 'Custom pivot'
  if(o.onRoof)return 'Roof mount'
  // A fitted row can have a different pitch to a loose example. Bind
  // exceptions to the reviewed stock part, never to a class or map name.
  if(!o.scaleFromFrame&&p.calibration.seats?.has(o.id)){
    const seat=p.calibration.seats.get(o.id).find(t=>o.x===t.x&&o.y===t.y)
    if(seat)return seat.reason
  }
  if(o.scale!=null&&o.scale!==1&&!o.scaleFromFrame)return 'Existing scale'
  return null
}
