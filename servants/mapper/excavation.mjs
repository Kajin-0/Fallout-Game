// Cut a black bank outside a subterranean floor. The blur spans most of
// the map, so even a single fill can occupy several display intervals.
export function bankEdge(g,{width,height,boundary}){
  g.save()
  g.beginPath()
  for(const [x,y] of boundary)g.lineTo(x,y)
  g.closePath()
  g.rect(-180,-180,width+360,height+360)
  g.shadowBlur=68
  g.shadowColor='#040506'
  g.fillStyle='#09090ce6'
  g.fill('evenodd')
  g.restore()
}

// At most one speculative edge per tab. Never put the excavation ahead
// of resident or combat pages in the sprite decoder. Unsupported contexts
// and very large custom maps retain the original inline fill.
let active=false
export async function cutBank({indoor,boundary,width,height}){
  if(!indoor||!boundary||active||width*height>8*1024*1024||
     typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'||
     new URLSearchParams(location.search).get('decode')==='inline')return
  let worker
  active=true
  try{
    worker=new Worker(new URL('./edge-worker.mjs',import.meta.url),{type:'module'})
    return await new Promise(resolve=>{
      const timer=setTimeout(resolve,2500)
      const finish=image=>{clearTimeout(timer);resolve(image)}
      worker.onerror=e=>{e.preventDefault();finish()}
      worker.onmessageerror=()=>finish()
      worker.onmessage=e=>finish(e.data)
      worker.postMessage({boundary,width,height})
    })
  }catch{
    return
  }finally{
    worker?.terminate()
    active=false
  }
}
