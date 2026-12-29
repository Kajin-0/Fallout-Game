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
export function mapPixel(point,rect,pixels,inverse=false){
  return [rect.w,rect.h].map((span,i)=>{
    const start=i?rect.y:rect.x
    return inverse?(point[i]-start)*pixels[i]/span:start+point[i]*span/pixels[i]
  })
}

export function registered(p,original=false){
  const r=p.frameFit
  if(!r||p.survey||p.layer!=='props'||p.loop)return p
  const stale=()=>({...p,fitIssue:'STALE_REFERENCE'})
  if(r.version!==1||r.id!==p.id||r.paint!==p.rgbaSHA256||r.image!==p.art||
     r.variant!==(p.orientation??null)||!tuple(r.pixels,2)||!r.pixels.every((n,i)=>n>0&&n===p.pixels[i])||
     !tuple(r.size,2)||!tuple(r.pin,2)||!tuple(r.align,4)||!r.size.every(n=>n>0)||
     r.align[2]<=0||r.align[3]<=0||!tuple(r.offset,2)||!tuple(r.native,2)||
     r.turn!==0||r.frame!==0||!sourcePin(r.size,r.offset).every((n,i)=>n===r.pin[i]))return stale()
  const [w,h]=r.native
  if(w<=0||h<=0)return stale()
  const pin=r.pin.map((n,i)=>n*r.native[i]/r.size[i])
  const calibration={...paintFit(r.native,pin,r.align,p.pixels),pin,original:false}
  if(r.control)return {...p,calibration}
  if(original){
    calibration.original=true
    Object.assign(calibration,{width:w,height:h,pivot:r.pin.map((n,i)=>n/r.size[i])})
    return {...p,calibration,art:r.ink,thumb:r.ink,pixels:r.size,rgbaSHA256:r.inkHash}
  }
  return {...p,calibration}
}

export function exception(p,o){
  if(!p.calibration)return p.fitIssue
  if(p.frameFit.control)return p.frameFit.control
  if(o.pivot||p.pivot.some((n,i)=>n!==p.frameFit.catalogPivot[i]))return 'Custom pivot'
  if(o.onRoof)return 'Roof mount'
  if(o.scale!=null&&o.scale!==1&&!o.scaleFromFrame)return 'Existing scale'
  return null
}
