// bake_registered.join is the only atlas format handled here. Read a page
// once at load, never the display or stencil. Keep the original as the color
// source (including for non-world tools) and one byte per texel for ground.
const masks=new WeakMap(), tiles=new Map(), limit=24*1024*1024
let serial=0,bytes=0

// plates.cpp layer() emits straight RGBA(23,15,9,113). Its blurred,
// resized coverage peaks at 116 on the reviewed pages. Compare associated
// values to tolerate the two filtering passes and premultiplied rounding.
// Include negative filter lobes only beside the matte and away from ink.
// Never remove an opaque pixel, even when its color is exactly the matte.
export function groundPlane(src,width,height){
  const out=new Uint8Array(width*height)
  const near=(i,a)=>Math.max(Math.abs(src[i]-23),Math.abs(src[i+1]-15),
                            Math.abs(src[i+2]-9))*a<=5*255
  function fringe(i){
    let support=false
    for(let y=-1;y<=1;y++){
      for(let x=-1;x<=1;x++){
        const j=i+4*(y*width+x),a=src[j+3]
        if(a>120)return false
        if(a>=16&&near(j,a))support=true
      }
    }
    return support
  }
  for(let i=0;i<src.length;i+=4){
    const a=src[i+3]
    if(!a||a>120)continue
    if(near(i,a)||(src[i]<=23&&src[i+1]<=15&&src[i+2]<=9&&fringe(i)))
      out[i>>2]=a
  }
  return out
}

export function joinedPage(image,retain=false){
  if(typeof document==='undefined'||masks.has(image))return image
  const c=document.createElement('canvas')
  const width=c.width=image.naturalWidth||image.width
  const height=c.height=image.naturalHeight||image.height
  const g=c.getContext('2d',{willReadFrequently:true})
  g.drawImage(image,0,0)
  const {data}=g.getImageData(0,0,width,height)
  // A large walk may lose its browser decode while the actor idles.
  // Reuse the existing readback surface for world tiles on that page.
  if(!retain)c.width=c.height=0
  masks.set(image,{id:++serial,width,alpha:groundPlane(data,width,height),source:retain?c:null})
  return image
}

function drop(key,item){
  bytes-=item.size
  tiles.delete(key)
  item.tile.width=item.tile.height=0
}

export function releaseJoined(image){
  const page=masks.get(image)
  if(!page)return
  if(page.source)page.source.width=page.source.height=0
  masks.delete(image)
  for(const [key,item] of tiles)if(item.id===page.id)drop(key,item)
}

// Two registered planes with transparent gutters, one cache entry. A new
// decode always gets a new ID, even for a recycled URL and source rectangle.
function planes(image,page,u,v,w,h){
  const key=[page.id,u,v,w,h].join('/')
  let item=tiles.get(key)
  if(item){
    tiles.delete(key);tiles.set(key,item)
    return item.tile
  }
  const tile=document.createElement('canvas')
  tile.width=w+4;tile.height=(h+4)*2
  const g=tile.getContext('2d')
  const pixels=g.createImageData(tile.width,tile.height)
  const out=pixels.data,pitch=tile.width*4,step=(h+4)*pitch
  for(let y=0;y<h;y++){
    let i=(v+y)*page.width+u, j=(y+2)*pitch+8
    for(let x=0;x<w;x++,i++,j+=4){
      const a=page.alpha[i]
      if(!a)continue
      out[j+3]=255
      out[j+step]=out[j+step+1]=out[j+step+2]=17
      out[j+step+3]=Math.round(.75*a)
    }
  }
  g.putImageData(pixels,0,0)
  g.beginPath();g.rect(2,2,w,h);g.clip()
  g.globalCompositeOperation='source-out'
  g.drawImage(page.source||image,u,v,w,h,2,2,w,h)
  item={id:page.id,tile,size:pixels.data.byteLength}
  while(tiles.size&&bytes+item.size>limit)drop(...tiles.entries().next().value)
  tiles.set(key,item);bytes+=item.size
  return tile
}

export function paintJoined(g,image,u,v,w,h,x,y,dw,dh){
  const page=masks.get(image),ground=globalThis.actorGround2274
  if(!page||!ground?.world(g))return g.drawImage(image,u,v,w,h,x,y,dw,dh)
  const tile=planes(image,page,u,v,w,h)
  // HTML image magnification in the game uses bilinear sampling. A canvas
  // at medium quality can use a different kernel. Keep bitmap walks native.
  const quality=g.imageSmoothingQuality
  if(image.naturalWidth&&dw>=w&&dh>=h)g.imageSmoothingQuality='low'
  try{
    ground(g,()=>g.drawImage(tile,2,h+6,w,h,x,y,dw,dh))
    g.drawImage(tile,2,2,w,h,x,y,dw,dh)
  }finally{g.imageSmoothingQuality=quality}
}
