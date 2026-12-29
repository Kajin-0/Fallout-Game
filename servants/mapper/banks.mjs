import {decoder} from './decode.mjs'
import {workingSet} from './resources.mjs'

// A bitmap lives with this play session. Read unscaled local pixels from
// the original source, including the first column of stationary pose banks.
// No resampling here. The regular draw path supplies any cold or larger crop.
export function neighborhood({limit=(navigator.deviceMemory<=4?144:400)*1048576}={}){
  const live=new Map(),pending=new Map(),keys=new WeakMap()
  const decodePage=decoder()
  const crops=workingSet(Math.min(80*1048576,limit/4))
  let next=0
  let total=0,peak=0,loads=0,hits=0,failed=0,evicted=0
  function lookup(im,w=0,h=0){
    const bm=live.get(im)
    if(bm&&bm.width>=w&&bm.height>=h){
      live.delete(im)
      live.set(im,bm)
      return bm
    }
  }
  function drop(im){
    const bm=live.get(im)
    if(!bm)return
    live.delete(im)
    total-=4*bm.width*bm.height
    bm.close()
  }
  async function decode(im,w,h,valid){
    const res=await fetch(im.src,{mode:'same-origin',cache:'force-cache'})
    if(!res.ok)throw Error('Local bank unavailable')
    const blob=await res.blob()
    if(!valid())return
    const bm=await decodePage.bitmap(blob,0,0,w,h)
    if(!valid()){bm.close();return}
    drop(im)
    const bytes=bm.width*bm.height*4
    while(live.size&&bytes+total>limit){
      drop(live.keys().next().value)
      evicted++
    }
    live.set(im,bm)
    if(!keys.has(im))keys.set(im,++next)
    total+=bytes
    peak=Math.max(peak,total)
    loads++
  }
  async function warm(records,valid=()=>true,frames){
    // On small caches an incoming street can evict its own earliest
    // sheets. Retain the requested pose cycles in the existing crop LRU.
    function retain(im){
      if(frames?.has(im)&&valid())for(const [u,v,w,h] of frames.get(im))cell(im,u,v,w,h)
    }
    if(typeof createImageBitmap!=='function')return
    const queue=new Map()
    for(const [im,width] of records){
      if(!im?.naturalWidth||!im.src.startsWith(location.origin+'/'))continue
      const w=Math.ceil(width||im.naturalWidth)
      if(w*im.naturalHeight*4>limit)continue
      if(!lookup(im,w,im.naturalHeight))queue.set(im,Math.max(w,queue.get(im)||0))
      else retain(im)
    }
    async function pump(){
      while(queue.size&&valid()){
        const [im,w]=queue.entries().next().value
        queue.delete(im)
        if(pending.has(im))await pending.get(im)
        if(!valid())continue
        if(lookup(im,w,im.naturalHeight)){retain(im);continue}
        const read=decode(im,w,im.naturalHeight,valid).catch(()=>{failed++}).finally(()=>pending.delete(im))
        pending.set(im,read)
        await read
        retain(im)
      }
    }
    await Promise.all([pump(),pump()])
  }
  function cell(im,u,v,w,h){
    const id=keys.get(im)
    if(!id)return false
    const key=id+'/'+u+'/'+v+'/'+w+'/'+h
    let tile=crops.read(key)
    if(!tile){
      const page=lookup(im,u+w,v+h)
      if(!page)return false
      // Medium filtering on a 4K page may rebuild a full mip chain on
      // every small draw. Copy the source rectangle 1:1 with a gutter.
      const out=document.createElement('canvas')
      out.width=w+8;out.height=h+8
      const c=out.getContext('2d')
      c.imageSmoothingEnabled=false
      c.drawImage(page,u-4,v-4,w+8,h+8,0,0,w+8,h+8)
      crops.write(key,out,4*out.width*out.height)
      tile=out
    }
    return tile
  }
  function blit(g,im,u,v,w,h,x,y,dw,dh){
    const tile=cell(im,u,v,w,h)
    if(!tile)return false
    hits++
    g.drawImage(tile,4,4,w,h,x,y,dw,dh)
    return true
  }
  return {warm,blit,bitmap:decodePage.bitmap,stats:()=>({decoder:decodePage.read(),crops:crops.stats(),total,peak,limit,loads,hits,failed,evicted,pending:pending.size})}
}
