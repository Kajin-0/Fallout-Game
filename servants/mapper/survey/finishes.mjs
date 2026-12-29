// An address within a registered sheet is independent of the map object.
// A wall panel can span several different prototypes. Use only the pixels
// inside this frame's original silhouette, including its windows and joints.
export function finishes(catalog,rows,original){
  if(original)return rows
  const colors=new Map(catalog.pieces.map(p=>[p.id,p]))
  return rows.map(p=>{
    const replacement=p.reviewPaint
    const [id,align]=replacement?[replacement.id,[0,0,1,1]]:p.registration||[p.extra?.id,[0,0,1,1]]
    if(!id)return p
    const paint=replacement||(p.registration?colors.get(id):p.extra)
    if(!paint||align.length!==4||!align.every(Number.isFinite))return p
    const scale=p.layer==='terrain'||p.layer==='roof'?2:3
    const pixels=p.pixels.map(v=>v*scale)
    return {...p,pixels,thumb:paint.thumb,coat:{base:p,paint,align},
      tags:[...p.tags,'registered',id,...paint.tags]}
  })
}

export function composite(canvas,base,paint,align){
  const {width:w,height:h}=canvas
  const [x,y,u,v]=align
  const g=canvas.getContext('2d')
  g.imageSmoothingEnabled=false
  g.drawImage(base,0,0,w,h)
  g.globalCompositeOperation='source-atop'
  g.imageSmoothingEnabled=true
  g.drawImage(paint,w*x,h*y,w*u,h*v)
  g.globalCompositeOperation='source-over'
  return canvas
}
