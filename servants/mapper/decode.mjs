// One decoder for a desktop tab, including successive F5 sessions.
// Large resize/crop completion tasks can otherwise land on the game
// thread even when createImageBitmap received an encoded Blob.
let worker,cursor=0
let off=typeof Worker==='undefined'||new URLSearchParams(globalThis.location?.search).get('decode')==='inline'
const requests=new Map()
function inline(){
  off=true
  worker?.terminate()
  worker=null
  for(const finish of [...requests.values()])finish()
}
function prepare(){
  if(!worker){
    worker=new Worker(new URL('./page-worker.mjs',import.meta.url),{type:'module'})
    worker.onerror=e=>{e.preventDefault();inline()}
    worker.onmessageerror=inline
    worker.onmessage=({data:{id,image}})=>{
      if(!image)return inline()
      const finish=requests.get(id)
      if(finish)finish(image)
      else image.close()
    }
  }
}

export function decoder(){
  const stats={pages:0,resized:0,fallback:0,high:0}
  async function bitmap(source,...args){
    if(!off&&requests.size<6){
      const id=++cursor
      const result=await new Promise(resolve=>{
        const timer=setTimeout(inline,15000)
        requests.set(id,image=>{
          clearTimeout(timer)
          requests.delete(id)
          resolve(image)
        })
        stats.high=Math.max(stats.high,requests.size)
        try{
          prepare()
          worker.postMessage({id,source,args})
        }catch{inline()}
      })
      if(result){
        if(args[0]?.resizeWidth)stats.resized++
        else stats.pages++
        return result
      }
    }
    stats.fallback++
    return createImageBitmap(source,...args)
  }
  return {bitmap,read:()=>({...stats,mode:off?'inline':'worker'})}
}
