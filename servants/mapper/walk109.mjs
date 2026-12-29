import {joinedPage,paintJoined,releaseJoined} from './actor_layers.mjs'

// The reviewed cycle covers 7/4 hexes. Sample by distance, including offscreen
// ticks. Half a native exposure separates the registration and contact origins.
export function index(distance){
  return ((Math.floor(distance*(480/7)-5.5+1e-10)%120)+120)%120
}

// Preserve the native contact clock. The approved punch extends at pose 4
// when the combat selector reaches key 5. Other actions use native time.
export function exposure(row,phase,key){
  let u=Number.isFinite(phase)?phase*row.keys:key
  if(row.block===7&&Number.isFinite(phase))u=u<5?u*4/5:4+(u-5)*7/6
  let lo=0,hi=row.times.length
  while(lo+1<hi){
    const m=(lo+hi)>>1
    if(row.times[m]<=u+1e-7)lo=m
    else hi=m
  }
  return lo
}

async function decode(page){
  const response=await fetch(new URL('../art/restored/'+page.url,import.meta.url))
  if(!response.ok)throw Error('Missing walk page '+page.url)
  const blob=await response.blob()
  if(blob.size!==page.bytes)throw Error('Truncated walk page '+page.url)
  return createImageBitmap(blob)
}

export function channel(spec,load=decode){
  const phase=new WeakMap()
  let live
  function release(images){
    for(const im of images||[])if(im){releaseJoined(im);im.close()}
  }
  // Publish the whole set on landing or use the existing registered walk.
  // Never change from a partial set to full samples in the middle of a stride.
  async function prepare(wanted){
    if(!spec||!wanted)return ()=>{release(live);live=undefined}
    if(live)return ()=>{}
    const images=[]
    let next=0,error
    async function worker(){
      while(!error&&next<spec.pages.length){
        const id=next++,page=spec.pages[id]
        try{
          const im=images[id]=await load(page)
          if(im.width!==page.width||im.height!==page.height)throw Error('Invalid walk dimensions')
          joinedPage(im)
        }catch(e){error=e}
      }
    }
    await Promise.all([worker(),worker()])
    if(error){
      release(images)
      console.warn('Using native 109 walk',error.message)
      return ()=>{release(live);live=undefined}
    }
    return ()=>{if(live!==images){release(live);live=images}}
  }
  function move(t,a,u,units){
    if(!live||t.weapon)return
    const p=phase.get(t)
    const start=(p?.a===a?p.start:p?.distance)||0
    phase.set(t,{a,start,distance:start+units*u})
  }
  function cell(t){return index(phase.get(t)?.distance||0)}
  function draw(t,d,k,x,y,ctx){
    if(!live)return false
    const [id,u,v,w,h,ox,oy]=spec.cells[d][cell(t)],a=k/2
    paintJoined(ctx,live[id],u,v,w,h,Math.round(x-ox*a),Math.round(y-oy*a),w*a,h*a)
    return true
  }
  return {prepare,move,draw,cell,loaded:()=>live?.length||0}
}
