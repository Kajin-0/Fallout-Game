import {kitX,kitY} from './grid.mjs'

const sx=2*kitX, sy=2*kitY
// The two side tests operate in source tile-screen space. Keep the
// object anchors independent of the sprite offsets and camera zoom.
// See fallout2-ce object.cc (_obj_render_object) and tile.cc (tileIsToRightOf).
export function facingPlayer(rule,origin,actor) {
  if(rule<0)return false
  const dx=(actor.x-origin.x)/sx, dy=(actor.y-origin.y)/sy
  const diagonal=dy*1.3333333333333335, front=dx<=-4*dy, right=dx>=diagonal
  switch(rule&3){
    case 1:return front&&(!(rule&4)||dx>diagonal)
    case 2:return front||right
    case 3:return front&&right
    default:return right&&(!(rule&4)||dx< -4*dy)
  }
}

function context(w,h){
  const c=document.createElement('canvas')
  c.width=w
  c.height=h
  return c.getContext('2d')
}

function maskImage(data){
  const {w,h}=data
  const g=context(w,h)
  if(data.mask){
    const values=atob(data.mask), ink=g.createImageData(w,h)
    if(values.length!==w*h)throw Error('Bad foreground mask dimensions')
    for(let i=0;i<values.length;i++){
      const intensity=values.charCodeAt(i)
      // Zero is outside the mask. Nonzero values retain intensity/128
      // of the foreground, including its own antialiased alpha.
      if(intensity)ink.data[4*i+3]=Math.round(255*(128-intensity)/128)
    }
    g.putImageData(ink,0,0)
  }else{
    // Older imports without the private intensity map.
    g.scale(w/2,h/2)
    const fade=g.createRadialGradient(1,1,.46,1,1,1)
    fade.addColorStop(0,'black')
    fade.addColorStop(1,'transparent')
    g.fillStyle=fade
    g.fillRect(0,0,2,2)
  }
  return g.canvas
}

// Keep scratch images at the *decoded* resolution. This makes unaffected
// texels sample identically, including both edges of joined narrow frames.
export function foreground(data={w:129,h:98,x:0,y:25}){
  const mask=maskImage(data), buffers=new Map()

  function buffer(width,height){
    const key=width+'x'+height
    let g=buffers.get(key)
    if(g){
      buffers.delete(key)
      g.clearRect(0,0,width,height)
    }else{
      if(buffers.size>=24)buffers.delete(buffers.keys().next().value)
      g=context(width,height)
    }
    buffers.set(key,g)
    return g
  }
  function maskPiece(e,img,paint,{actor,tile=actor,source,native=false,actorSide=false,compact=false}){
    // The authored two-times lattice has its own projected wall depth.
    // Only the survey has CE side flags and placement exceptions.
    const sx=native?2:2*kitX,sy=native?2:2*kitY
    // For a narrow free-standing fitting confine the reveal to the
    // walker's silhouette. Preserve the wider historical wall mask.
    const small=compact&&e.p.layer==='props'
    const mx=small?Math.min(sx,92/data.w):sx
    const w=data.w*mx,h=data.h*sy
    const x=actor.x+(data.x-Math.floor(data.w/2))*mx
    const y=actor.y+(data.y-data.h+1)*sy
    const placed=data.exceptions?.[source]
    const r=e.course?.rect||e.rect
    if(e.rect.x>=x+w||e.rect.y>=y+h||e.rect.x+e.rect.w<=x||e.rect.y+e.rect.h<=y)return
    const rule=placed?.[e.o.id]??data.defaults?.[e.p.id]??
      (e.p.layer==='walls'?(e.p.axis==='u'?1:0):e.p.tags?.includes('scenery')?2:-1)
    if(!native&&!actorSide&&!facingPlayer(rule,e.o,tile))return
    const g=buffer(img.width,img.height)
    paint(g,0,0,img.width,img.height)
    const u=img.width/r.w,v=img.height/r.h
    g.globalCompositeOperation='destination-out'
    if(small)g.globalAlpha=.66
    if(e.course){
      const {b,k,c}=e.course
      // Invert the wall projection so the reveal stays over the walker.
      g.save()
      g.setTransform(u,-b*v/k,0,v/k,-r.x*u,(-c/k-r.y)*v)
      g.drawImage(mask,x,y,w,h)
      g.restore()
    }else g.drawImage(mask,(x-r.x)*u,(y-r.y)*v,w*u,h*v)
    if(small)g.globalAlpha=1
    g.globalCompositeOperation='source-over'
    return g.canvas
  }
  // Roof drawing shares the decoded egg and its native bottom pivot.
  // Imports without the intensity data retain their existing soft eave.
  if(data.mask)maskPiece.egg={mask,dx:(data.x-Math.floor(data.w/2))*sx,
    dy:(data.y-data.h+1)*sy,w:data.w*sx,h:data.h*sy}
  return maskPiece
}
